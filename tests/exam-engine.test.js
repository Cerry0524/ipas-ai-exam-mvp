import assert from "node:assert/strict";
import test from "node:test";

import {
  buildTimedExam,
  gradeQuestion,
  summarizeWrongAnswers,
} from "../src/domain/exam-engine.js";

const question = (id, answer = "B", topicCode = "L11101") => ({
  id,
  level: "L1",
  subjectCode: "L11",
  topicCode,
  questionText: `Question ${id}`,
  options: { A: "A", B: "B", C: "C", D: "D" },
  answer,
  explanation: "Official answer explanation.",
  sourceRef: { sourceFile: "official.pdf", sourceUrl: "https://www.ipas.org.tw/example.pdf", page: 1 },
  examMode: "official",
});

test("buildTimedExam creates a junior official exam with 50 questions and 75 minutes", () => {
  const questions = Array.from({ length: 60 }, (_, index) => question(`q-${index + 1}`));

  const exam = buildTimedExam({
    mode: "official",
    subjectCode: "L11",
    questions,
    now: new Date("2026-06-04T00:00:00.000Z"),
  });

  assert.equal(exam.subjectCode, "L11");
  assert.equal(exam.durationSeconds, 75 * 60);
  assert.equal(exam.questions.length, 50);
  assert.deepEqual(
    exam.questions.map((item) => item.id),
    questions.slice(0, 50).map((item) => item.id),
  );
});

test("gradeQuestion grades single-choice answers and returns score metadata", () => {
  const result = gradeQuestion(question("q-1", "C"), "A");

  assert.equal(result.questionId, "q-1");
  assert.equal(result.selectedOption, "A");
  assert.equal(result.correctOption, "C");
  assert.equal(result.isCorrect, false);
  assert.equal(result.score, 0);
});

test("summarizeWrongAnswers groups repeated wrong answers by question and topic", () => {
  const answers = [
    { questionId: "q-1", topicCode: "L11101", isCorrect: false, selectedOption: "A", answeredAt: "2026-06-01T00:00:00.000Z" },
    { questionId: "q-1", topicCode: "L11101", isCorrect: false, selectedOption: "D", answeredAt: "2026-06-02T00:00:00.000Z" },
    { questionId: "q-2", topicCode: "L11201", isCorrect: true, selectedOption: "B", answeredAt: "2026-06-03T00:00:00.000Z" },
  ];

  const summary = summarizeWrongAnswers(answers);

  assert.deepEqual(summary, [
    {
      questionId: "q-1",
      topicCode: "L11101",
      wrongCount: 2,
      lastWrongAt: "2026-06-02T00:00:00.000Z",
      lastSelectedOption: "D",
    },
  ]);
}
);
