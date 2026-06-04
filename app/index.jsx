import { useEffect, useMemo, useState } from "react";
import { Pressable, ScrollView, Text, useWindowDimensions, View } from "react-native";

import { buildTimedExam, gradeAttempt } from "../src/domain/exam-engine";
import {
  getCourseUnits,
  getExamStandard,
  getQuestionById,
  getQuestions,
  sourceManifest,
  SUBJECTS,
} from "../src/data/content";
import { speakLessonBlock, stopSpeech } from "../src/services/speech-player";
import { useStudyStore } from "../src/services/study-store";

const SECTIONS = [
  { id: "lessons", label: "教學課程" },
  { id: "practice", label: "歷史考題練習" },
  { id: "stage", label: "階段模擬測驗" },
  { id: "official", label: "正式計時測驗" },
  { id: "review", label: "回顧常錯題" },
];

const COLORS = {
  background: "#F7F2E8",
  surface: "#FFFFFF",
  text: "#24211C",
  muted: "#746F66",
  line: "#DDD5C8",
  accent: "#216E5A",
  accentSoft: "#DDEFE7",
  warn: "#B8553C",
  warnSoft: "#F7E2D9",
  inkSoft: "#F3EFE6",
};

export default function HomeScreen() {
  const { width } = useWindowDimensions();
  const isWide = width >= 760;
  const store = useStudyStore();
  const [activeSection, setActiveSection] = useState("lessons");
  const [subjectCode, setSubjectCode] = useState("L11");
  const [unitIndex, setUnitIndex] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState({});
  const [lastResult, setLastResult] = useState(null);
  const [speakingUnitId, setSpeakingUnitId] = useState(null);
  const [examStartedAt, setExamStartedAt] = useState(() => new Date());
  const [remainingSeconds, setRemainingSeconds] = useState(75 * 60);

  const units = useMemo(() => getCourseUnits(subjectCode), [subjectCode]);
  const allQuestions = useMemo(() => getQuestions(subjectCode), [subjectCode]);
  const standard = getExamStandard(subjectCode);
  const activeSubject = SUBJECTS.find((subject) => subject.code === subjectCode);
  const activeUnit = units[unitIndex] || units[0];

  const activeExam = useMemo(() => {
    const base = buildTimedExam({
      mode: activeSection === "official" ? "official" : activeSection,
      subjectCode,
      questions: allQuestions,
      now: examStartedAt,
    });
    if (activeSection === "stage") return { ...base, questions: base.questions.slice(0, 20), durationSeconds: 0 };
    if (activeSection === "practice") return { ...base, questions: base.questions.slice(0, 10), durationSeconds: 0 };
    return base;
  }, [activeSection, allQuestions, examStartedAt, subjectCode]);

  useEffect(() => {
    setSelectedAnswers({});
    setLastResult(null);
    setUnitIndex(0);
    setExamStartedAt(new Date());
    setRemainingSeconds(75 * 60);
    stopSpeech();
    setSpeakingUnitId(null);
  }, [activeSection, subjectCode]);

  useEffect(() => {
    if (activeSection !== "official") return;
    const timer = setInterval(() => {
      setRemainingSeconds((value) => Math.max(0, value - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [activeSection, examStartedAt]);

  useEffect(() => {
    if (activeSection === "official" && remainingSeconds === 0 && !lastResult) {
      submitAttempt();
    }
  }, [activeSection, remainingSeconds, lastResult]);

  async function playCurrentLesson() {
    if (!activeUnit) return;
    setSpeakingUnitId(activeUnit.id);
    await store.markLessonSpoken(activeUnit.id);
    await speakLessonBlock(activeUnit.speechText, () => setSpeakingUnitId(null));
  }

  async function submitAttempt() {
    const finishedAt = new Date().toISOString();
    const attempt = gradeAttempt({
      exam: activeExam,
      selectedOptions: selectedAnswers,
      finishedAt,
    });
    await store.saveAttempt(attempt);
    setLastResult(attempt);
  }

  function restartExam() {
    setSelectedAnswers({});
    setLastResult(null);
    setExamStartedAt(new Date());
    setRemainingSeconds(75 * 60);
  }

  return (
    <ScrollView contentInsetAdjustmentBehavior="automatic" style={{ backgroundColor: COLORS.background }} contentContainerStyle={{ padding: 18, gap: 14 }}>
      <View style={{ gap: 12 }}>
        <Text selectable style={{ color: COLORS.muted, fontSize: 14 }}>
          官方來源已同步 {sourceManifest.length} 份 PDF，MVP 先支援初級兩科。SQLite：{store.ready ? "可用" : "初始化中"}
        </Text>

        <SegmentedControl options={SUBJECTS.map((subject) => ({ id: subject.code, label: subject.shortName }))} value={subjectCode} onChange={setSubjectCode} />
        <SegmentedControl options={SECTIONS} value={activeSection} onChange={setActiveSection} />

        <View style={{ flexDirection: isWide ? "row" : "column", gap: 14 }}>
          <View style={{ flex: isWide ? 0.9 : undefined, gap: 12 }}>
            <SummaryPanel subject={activeSubject} standard={standard} unitCount={units.length} questionCount={allQuestions.length} attempts={store.attempts} />
            {activeSection === "review" ? (
              <ReviewPanel attempts={store.attempts} wrongAnswers={store.wrongAnswers} />
            ) : (
              <SourcePanel />
            )}
          </View>

          <View style={{ flex: 1.6, gap: 12 }}>
            {activeSection === "lessons" && (
              <LessonPanel
                units={units}
                unitIndex={unitIndex}
                setUnitIndex={setUnitIndex}
                activeUnit={activeUnit}
                progress={store.lessonProgress}
                speakingUnitId={speakingUnitId}
                onMarkRead={() => activeUnit && store.markLessonRead(activeUnit.id)}
                onSpeak={playCurrentLesson}
                onStop={async () => {
                  await stopSpeech();
                  setSpeakingUnitId(null);
                }}
              />
            )}
            {["practice", "stage", "official"].includes(activeSection) && (
              <ExamPanel
                section={activeSection}
                subject={activeSubject}
                exam={activeExam}
                selectedAnswers={selectedAnswers}
                setSelectedAnswers={setSelectedAnswers}
                result={lastResult}
                remainingSeconds={remainingSeconds}
                onSubmit={submitAttempt}
                onRestart={restartExam}
              />
            )}
          </View>
        </View>
      </View>
    </ScrollView>
  );
}

function SegmentedControl({ options, value, onChange }) {
  return (
    <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
      {options.map((option) => {
        const selected = option.id === value;
        return (
          <Pressable
            key={option.id}
            accessibilityRole="button"
            onPress={() => onChange(option.id)}
            style={{
              minHeight: 42,
              paddingHorizontal: 14,
              paddingVertical: 10,
              borderRadius: 8,
              borderWidth: 1,
              borderColor: selected ? COLORS.accent : COLORS.line,
              backgroundColor: selected ? COLORS.accent : COLORS.surface,
              justifyContent: "center",
            }}
          >
            <Text selectable style={{ color: selected ? "#FFFFFF" : COLORS.text, fontWeight: "700" }}>
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

function Panel({ children }) {
  return (
    <View
      style={{
        backgroundColor: COLORS.surface,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: COLORS.line,
        padding: 14,
        gap: 12,
      }}
    >
      {children}
    </View>
  );
}

function SummaryPanel({ subject, standard, unitCount, questionCount, attempts }) {
  const latest = attempts.find((attempt) => attempt.subjectCode === subject.code);
  return (
    <Panel>
      <Text selectable style={{ fontSize: 22, fontWeight: "800", color: COLORS.text }}>
        {subject.code} {subject.name}
      </Text>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        <Metric label="課程" value={`${unitCount}`} />
        <Metric label="題目" value={`${questionCount}`} />
        <Metric label="正式時間" value={`${standard.minutes} 分`} />
        <Metric label="最新成績" value={latest ? `${latest.score}` : "--"} />
      </View>
      <Text selectable style={{ color: COLORS.muted, lineHeight: 21 }}>
        初級每科單選 50 題、75 分鐘。通過規則：兩科平均 70 且單科不低於 60，或分科報考每科達 70。
      </Text>
    </Panel>
  );
}

function Metric({ label, value }) {
  return (
    <View style={{ minWidth: 92, backgroundColor: COLORS.inkSoft, borderRadius: 8, padding: 10, gap: 4 }}>
      <Text selectable style={{ color: COLORS.muted, fontSize: 12 }}>
        {label}
      </Text>
      <Text selectable style={{ color: COLORS.text, fontSize: 20, fontWeight: "800", fontVariant: ["tabular-nums"] }}>
        {value}
      </Text>
    </View>
  );
}

function SourcePanel() {
  return (
    <Panel>
      <Text selectable style={{ fontSize: 17, fontWeight: "800", color: COLORS.text }}>
        官方來源
      </Text>
      {sourceManifest.map((source) => (
        <Text selectable key={source.id} style={{ color: COLORS.muted, lineHeight: 20 }}>
          {source.kind} · {source.title} · {source.pageCount} 頁
        </Text>
      ))}
    </Panel>
  );
}

function LessonPanel({ units, unitIndex, setUnitIndex, activeUnit, progress, speakingUnitId, onMarkRead, onSpeak, onStop }) {
  if (!activeUnit) return null;
  const activeProgress = progress[activeUnit.id];

  return (
    <Panel>
      <View style={{ gap: 8 }}>
        <Text selectable style={{ fontSize: 20, fontWeight: "800", color: COLORS.text }}>
          {activeUnit.title}
        </Text>
        <Text selectable style={{ color: COLORS.muted }}>
          {activeUnit.topicCode} · 來源頁 {activeUnit.sourceRef.page} · {activeProgress?.readAt ? "已讀" : "未讀"}
        </Text>
      </View>

      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        <ActionButton label="朗讀" onPress={onSpeak} active={speakingUnitId === activeUnit.id} />
        <ActionButton label="停止" onPress={onStop} tone="warn" />
        <ActionButton label="標記已讀" onPress={onMarkRead} />
        <ActionButton label="上一段" onPress={() => setUnitIndex(Math.max(0, unitIndex - 1))} disabled={unitIndex === 0} />
        <ActionButton label="下一段" onPress={() => setUnitIndex(Math.min(units.length - 1, unitIndex + 1))} disabled={unitIndex >= units.length - 1} />
      </View>

      <Text selectable style={{ color: COLORS.text, fontSize: 16, lineHeight: 26 }}>
        {stripMarkdown(activeUnit.bodyMarkdown)}
      </Text>

      <View style={{ gap: 6 }}>
        {units.map((unit, index) => (
          <Pressable
            key={unit.id}
            accessibilityRole="button"
            onPress={() => setUnitIndex(index)}
            style={{
              minHeight: 40,
              borderRadius: 8,
              padding: 10,
              backgroundColor: index === unitIndex ? COLORS.accentSoft : COLORS.inkSoft,
              borderWidth: 1,
              borderColor: index === unitIndex ? COLORS.accent : COLORS.line,
            }}
          >
            <Text selectable style={{ color: COLORS.text, fontWeight: index === unitIndex ? "800" : "500" }}>
              {index + 1}. {unit.title}
            </Text>
          </Pressable>
        ))}
      </View>
    </Panel>
  );
}

function ExamPanel({ section, subject, exam, selectedAnswers, setSelectedAnswers, result, remainingSeconds, onSubmit, onRestart }) {
  const answeredCount = Object.keys(selectedAnswers).length;
  const title = section === "official" ? "正式計時測驗" : section === "stage" ? "階段模擬測驗" : "歷史考題練習";

  return (
    <Panel>
      <View style={{ gap: 6 }}>
        <Text selectable style={{ fontSize: 20, fontWeight: "800", color: COLORS.text }}>
          {title} · {subject.code}
        </Text>
        <Text selectable style={{ color: COLORS.muted }}>
          {exam.questions.length} 題 · 已答 {answeredCount} 題 {section === "official" ? `· 剩餘 ${formatDuration(remainingSeconds)}` : ""}
        </Text>
      </View>

      {result ? (
        <View style={{ backgroundColor: result.score >= 70 ? COLORS.accentSoft : COLORS.warnSoft, borderRadius: 8, padding: 12, gap: 6 }}>
          <Text selectable style={{ fontSize: 18, fontWeight: "800", color: COLORS.text }}>
            成績 {result.score}
          </Text>
          <Text selectable style={{ color: COLORS.muted }}>
            錯題 {result.questionResults.filter((item) => !item.isCorrect).length} 題，已寫入歷史與常錯題統計。
          </Text>
          <ActionButton label="重新開始" onPress={onRestart} />
        </View>
      ) : (
        <ActionButton label={section === "official" ? "交卷" : "完成並紀錄"} onPress={onSubmit} disabled={answeredCount === 0} />
      )}

      <View style={{ gap: 10 }}>
        {exam.questions.map((question, index) => (
          <QuestionBlock
            key={question.id}
            index={index}
            question={question}
            selected={selectedAnswers[question.id]}
            locked={Boolean(result)}
            onSelect={(option) =>
              setSelectedAnswers((current) => ({
                ...current,
                [question.id]: option,
              }))
            }
          />
        ))}
      </View>
    </Panel>
  );
}

function QuestionBlock({ index, question, selected, locked, onSelect }) {
  return (
    <View style={{ borderWidth: 1, borderColor: COLORS.line, borderRadius: 8, padding: 12, gap: 10, backgroundColor: COLORS.surface }}>
      <Text selectable style={{ color: COLORS.text, fontWeight: "800", lineHeight: 22 }}>
        {index + 1}. {question.questionText}
      </Text>
      {Object.entries(question.options).map(([option, label]) => {
        const isSelected = selected === option;
        const isCorrect = locked && question.answer === option;
        return (
          <Pressable
            key={option}
            accessibilityRole="button"
            accessibilityLabel={`第 ${index + 1} 題選項 ${option}`}
            onPress={() => !locked && onSelect(option)}
            style={{
              minHeight: 42,
              padding: 10,
              borderRadius: 8,
              borderWidth: 1,
              borderColor: isCorrect ? COLORS.accent : isSelected ? COLORS.warn : COLORS.line,
              backgroundColor: isCorrect ? COLORS.accentSoft : isSelected ? COLORS.warnSoft : COLORS.inkSoft,
              justifyContent: "center",
            }}
          >
            <Text selectable style={{ color: COLORS.text, lineHeight: 20 }}>
              {option}. {label}
            </Text>
          </Pressable>
        );
      })}
      {locked ? (
        <Text selectable style={{ color: COLORS.muted, lineHeight: 20 }}>
          正解 {question.answer} · {question.explanation}
        </Text>
      ) : null}
    </View>
  );
}

function ReviewPanel({ attempts, wrongAnswers }) {
  return (
    <Panel>
      <Text selectable style={{ fontSize: 18, fontWeight: "800", color: COLORS.text }}>
        歷史與常錯題
      </Text>
      {attempts.length === 0 ? (
        <Text selectable style={{ color: COLORS.muted }}>
          尚未完成任何練習或測驗。
        </Text>
      ) : (
        attempts.map((attempt) => (
          <Text selectable key={attempt.id} style={{ color: COLORS.muted, lineHeight: 20 }}>
            {attempt.subjectCode} · {attempt.mode} · {attempt.score} 分 · {new Date(attempt.finishedAt).toLocaleString()}
          </Text>
        ))
      )}
      <View style={{ height: 1, backgroundColor: COLORS.line }} />
      {wrongAnswers.length === 0 ? (
        <Text selectable style={{ color: COLORS.muted }}>
          目前沒有常錯題紀錄。
        </Text>
      ) : (
        wrongAnswers.map((wrong) => {
          const question = getQuestionById(wrong.questionId);
          return (
            <View key={wrong.questionId} style={{ gap: 4 }}>
              <Text selectable style={{ color: COLORS.text, fontWeight: "800" }}>
                {wrong.topicCode} · 錯 {wrong.wrongCount} 次 · 上次選 {wrong.lastSelectedOption}
              </Text>
              <Text selectable style={{ color: COLORS.muted, lineHeight: 20 }}>
                {question?.questionText || wrong.questionId}
              </Text>
            </View>
          );
        })
      )}
    </Panel>
  );
}

function ActionButton({ label, onPress, disabled = false, active = false, tone = "accent" }) {
  const color = tone === "warn" ? COLORS.warn : COLORS.accent;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={disabled ? undefined : onPress}
      style={{
        minHeight: 42,
        paddingHorizontal: 14,
        paddingVertical: 10,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: disabled ? COLORS.line : color,
        backgroundColor: active ? color : disabled ? COLORS.inkSoft : COLORS.surface,
        justifyContent: "center",
        opacity: disabled ? 0.55 : 1,
      }}
    >
      <Text selectable style={{ color: active ? "#FFFFFF" : disabled ? COLORS.muted : color, fontWeight: "800" }}>
        {label}
      </Text>
    </Pressable>
  );
}

function formatDuration(totalSeconds) {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

function stripMarkdown(markdown) {
  return markdown.replace(/^#+\s*/gm, "").replace(/\*\*/g, "").trim();
}
