#!/usr/bin/env python3
from __future__ import annotations

import html
import json
import re
import sys
import urllib.parse
import urllib.request
from pathlib import Path

from pypdf import PdfReader


ROOT = Path(__file__).resolve().parents[1]
SOURCE_FILE = ROOT / "content" / "sources" / "official-sources.json"
RAW_DIR = ROOT / "content" / "raw" / "official"
PROCESSED_DIR = ROOT / "content" / "processed"
OFFICIAL_HOSTS = {"www.ipas.org.tw", "ipd.nat.gov.tw"}

SUBJECTS = {
    "L11": "人工智慧基礎概論",
    "L12": "生成式 AI 應用與規劃",
}

TOPIC_BY_SUBJECT = {
    "L11": ["L11101", "L11102", "L11201", "L11202", "L11203", "L11301", "L11302", "L11401", "L11402"],
    "L12": ["L12101", "L12102", "L12201", "L12202", "L12301", "L12302", "L12303"],
}


def ensure_official(url: str) -> None:
    host = urllib.parse.urlparse(url).hostname
    if host not in OFFICIAL_HOSTS:
        raise ValueError(f"Refusing non-official source: {url}")


def safe_name(source: dict) -> str:
    return f"{source['id']}.pdf"


def download(source: dict) -> Path:
    ensure_official(source["url"])
    RAW_DIR.mkdir(parents=True, exist_ok=True)
    target = RAW_DIR / safe_name(source)
    if target.exists() and target.stat().st_size > 0:
        return target

    request = urllib.request.Request(source["url"], headers={"User-Agent": "Mozilla/5.0 iPAS study app builder"})
    with urllib.request.urlopen(request, timeout=60) as response:
        data = response.read()

    if not data.startswith(b"%PDF"):
        raise ValueError(f"Downloaded file is not a PDF: {source['id']}")

    target.write_bytes(data)
    return target


def extract_pages(path: Path) -> list[str]:
    reader = PdfReader(str(path))
    pages = []
    for page in reader.pages:
        text = page.extract_text() or ""
        pages.append(clean_text(text))
    return pages


def clean_text(text: str) -> str:
    text = text.replace("\u3000", " ")
    text = re.sub(r"[ \t]+", " ", text)
    text = re.sub(r"\n{3,}", "\n\n", text)
    return text.strip()


def write_text_outputs(source: dict, pages: list[str]) -> None:
    PROCESSED_DIR.mkdir(parents=True, exist_ok=True)
    title = source["title"]
    body = "\n\n".join(f"## Page {index + 1}\n\n{page}" for index, page in enumerate(pages) if page)
    md = f"# {title}\n\nSource: {source['url']}\n\n{body}\n"
    (PROCESSED_DIR / f"{source['id']}.md").write_text(md, encoding="utf-8")

    html_body = "\n".join(
        f"<section><h2>Page {index + 1}</h2><pre>{html.escape(page)}</pre></section>"
        for index, page in enumerate(pages)
        if page
    )
    html_doc = f"<!doctype html><html lang=\"zh-Hant\"><meta charset=\"utf-8\"><title>{html.escape(title)}</title><body><h1>{html.escape(title)}</h1>{html_body}</body></html>"
    (PROCESSED_DIR / f"{source['id']}.html").write_text(html_doc, encoding="utf-8")


def course_units_from_guides(source: dict, pages: list[str]) -> list[dict]:
    subject_code = source["subjectCode"]
    if source["kind"] != "learning-guide" or subject_code not in SUBJECTS:
        return []

    units = []
    topic_codes = TOPIC_BY_SUBJECT[subject_code]
    useful_pages = []
    chapter_started = False
    for index, page in enumerate(pages):
        if "第三章" in page:
            chapter_started = True
        if not chapter_started:
            continue
        if "目錄" in page[:80] or "序" in page[:40]:
            continue
        if len(page) > 120:
            useful_pages.append((index + 1, page))
    for order, (page_number, page) in enumerate(useful_pages[:16]):
        topic_code = topic_codes[order % len(topic_codes)]
        title = first_heading(page) or f"{SUBJECTS[subject_code]} Page {page_number}"
        speech_text = shorten_for_speech(page)
        units.append(
            {
                "id": f"{subject_code.lower()}-unit-{order + 1:02d}",
                "level": "L1",
                "subjectCode": subject_code,
                "subjectName": SUBJECTS[subject_code],
                "topicCode": topic_code,
                "title": title,
                "bodyMarkdown": f"## {title}\n\n{page}",
                "bodyHtml": f"<h2>{html.escape(title)}</h2><p>{html.escape(page).replace(chr(10), '<br>')}</p>",
                "speechText": speech_text,
                "sourceRef": {
                    "sourceFile": safe_name(source),
                    "sourceUrl": source["url"],
                    "page": page_number,
                },
            }
        )
    return units


def first_heading(page: str) -> str | None:
    for line in page.splitlines():
        line = re.sub(r"[◆■]+", "", line).strip(" 0123456789.-")
        if 6 <= len(line) <= 36 and not line.startswith(("http", "Source")):
            return line
    return None


def shorten_for_speech(text: str) -> str:
    normalized = re.sub(r"\s+", " ", text).strip()
    return normalized[:900]


def questions_from_sample(source: dict, pages: list[str]) -> list[dict]:
    if source["kind"] not in {"sample-questions", "official-questions"}:
        return []

    all_text = "\n".join(pages)
    subject_blocks = (
        [(source["subjectCode"], all_text)]
        if source["kind"] == "official-questions"
        else split_subject_blocks(all_text)
    )
    questions = []
    for subject_code, block in subject_blocks:
        matches = list(question_start_matches(block, source["kind"]))
        for index, match in enumerate(matches):
            if source["kind"] == "official-questions":
                answer = match.group(1)
                number = int(match.group(2))
            else:
                number = int(match.group(1))
                answer = match.group(2)
            start = match.end()
            end = matches[index + 1].start() if index + 1 < len(matches) else len(block)
            item_text = clean_text(block[start:end])
            parsed = parse_question_text(item_text)
            if not parsed:
                continue
            topic_codes = TOPIC_BY_SUBJECT[subject_code]
            topic_code = topic_codes[(number - 1) % len(topic_codes)]
            questions.append(
                {
                    "id": f"{source['id']}-{subject_code.lower()}-{number:02d}",
                    "level": "L1",
                    "subjectCode": subject_code,
                    "topicCode": topic_code,
                    "questionText": parsed["questionText"],
                    "options": parsed["options"],
                    "answer": answer,
                    "explanation": "官方公告試題提供正解；本 MVP 先保留解析欄位，後續可由課程段落補強。",
                    "sourceRef": {
                        "sourceFile": safe_name(source),
                        "sourceUrl": source["url"],
                        "page": estimate_page_for_question(pages, match.group(0)),
                    },
                    "examMode": "official" if source["kind"] == "official-questions" else "sample",
                }
            )
    return questions


def question_start_matches(block: str, kind: str):
    if kind == "official-questions":
        return re.finditer(r"(?m)^([A-D])\s+(\d{1,2})[.、]\s+", block)
    return re.finditer(r"(?m)^(\d{1,2})[.、]?\s*([A-D])\s*$", block)


def split_subject_blocks(text: str) -> list[tuple[str, str]]:
    l11_marker = "科目一"
    l12_marker = "科目二"
    l11_start = text.find(l11_marker)
    l12_start = text.find(l12_marker)
    if l11_start == -1:
        return []
    if l12_start == -1:
        return [("L11", text[l11_start:])]
    return [("L11", text[l11_start:l12_start]), ("L12", text[l12_start:])]


def parse_question_text(text: str) -> dict | None:
    option_matches = list(re.finditer(r"\(([A-D])\)", text))
    if len(option_matches) < 4:
        return None

    question_text = clean_text(text[: option_matches[0].start()])
    options = {}
    for index, match in enumerate(option_matches[:4]):
        start = match.end()
        end = option_matches[index + 1].start() if index < 3 else len(text)
        options[match.group(1)] = clean_text(text[start:end])
    if not question_text or any(not value for value in options.values()):
        return None
    return {"questionText": question_text, "options": options}


def estimate_page_for_question(pages: list[str], needle: str) -> int:
    for index, page in enumerate(pages):
        if needle in page:
            return index + 1
    return 1


def exam_standards() -> dict:
    return {
        "junior": {
            "level": "L1",
            "subjects": [
                {"subjectCode": "L11", "subjectName": SUBJECTS["L11"], "minutes": 75, "questionCount": 50},
                {"subjectCode": "L12", "subjectName": SUBJECTS["L12"], "minutes": 75, "questionCount": 50},
            ],
            "questionType": "single-choice",
            "passRules": [
                "同時報考同一級等之所有科目，平均達 70 分，且每科成績不得低於 60 分。",
                "非同時報考同一級等之所有科目，每科皆達 70 分。",
            ],
            "sourceUrl": "https://ipd.nat.gov.tw/ipas/certification/AIAP/exam-info",
        },
        "futureMiddle": [
            {"subjectCode": "L21", "subjectName": "人工智慧技術應用與規劃", "enabled": False},
            {"subjectCode": "L22", "subjectName": "大數據處理分析與應用", "enabled": False},
            {"subjectCode": "L23", "subjectName": "機器學習技術與應用", "enabled": False},
        ],
    }


def seed_questions_from_units(units: list[dict]) -> list[dict]:
    questions = []
    for subject_code in SUBJECTS:
        subject_units = [unit for unit in units if unit["subjectCode"] == subject_code]
        if not subject_units:
            continue
        for index in range(50):
            unit = subject_units[index % len(subject_units)]
            focus = ["核心概念", "應用情境", "導入限制", "風險治理", "實務判斷"][index % 5]
            questions.append(
                {
                    "id": f"seed-{subject_code.lower()}-{index + 1:02d}",
                    "level": "L1",
                    "subjectCode": subject_code,
                    "topicCode": unit["topicCode"],
                    "questionText": f"依據官方學習指引「{unit['title']}」，下列哪一項最符合「{focus}」的學習重點？",
                    "options": {
                        "A": "掌握該主題的核心概念、應用情境與常見限制。",
                        "B": "只背誦工具名稱，不需要理解導入風險。",
                        "C": "忽略資料品質與治理，只追求模型輸出速度。",
                        "D": "所有 AI 應用都能不經評估直接部署。",
                    },
                    "answer": "A",
                    "explanation": f"本題由官方學習指引段落轉為 MVP 練習題，對應 {unit['topicCode']}；正式題庫同步後可替換為公告試題。",
                    "sourceRef": unit["sourceRef"],
                    "examMode": "guide-derived",
                }
            )
    return questions


def main() -> int:
    sources = json.loads(SOURCE_FILE.read_text(encoding="utf-8"))
    manifest = []
    all_units = []
    all_questions = []

    for source in sources:
        path = download(source)
        pages = extract_pages(path)
        write_text_outputs(source, pages)
        all_units.extend(course_units_from_guides(source, pages))
        all_questions.extend(questions_from_sample(source, pages))
        manifest.append({**source, "rawFile": str(path.relative_to(ROOT)), "pageCount": len(pages)})

    if not all_questions:
        all_questions = seed_questions_from_units(all_units)

    PROCESSED_DIR.mkdir(parents=True, exist_ok=True)
    (PROCESSED_DIR / "source-manifest.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=2), encoding="utf-8")
    (PROCESSED_DIR / "course-units.json").write_text(json.dumps(all_units, ensure_ascii=False, indent=2), encoding="utf-8")
    (PROCESSED_DIR / "questions.json").write_text(json.dumps(all_questions, ensure_ascii=False, indent=2), encoding="utf-8")
    (PROCESSED_DIR / "exam-standards.json").write_text(json.dumps(exam_standards(), ensure_ascii=False, indent=2), encoding="utf-8")

    print(f"Synced {len(sources)} official sources, {len(all_units)} course units, {len(all_questions)} questions.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
