import assert from "node:assert/strict";
import test from "node:test";

import { buildAttemptSummary, buildScoreTrend } from "../src/domain/exam-report.js";

test("buildAttemptSummary computes counts, duration, pass status, and weak topics", () => {
  const summary = buildAttemptSummary({
    attempt: {
      startedAt: "2026-06-04T00:00:00.000Z",
      finishedAt: "2026-06-04T00:10:30.000Z",
      score: 67,
      questionResults: [
        { questionId: "q1", topicCode: "L11101", selectedOption: "A", correctOption: "A", isCorrect: true },
        { questionId: "q2", topicCode: "L11101", selectedOption: "B", correctOption: "C", isCorrect: false },
        { questionId: "q3", topicCode: "L11201", selectedOption: "未作答", correctOption: "D", isCorrect: false },
      ],
    },
    passScore: 70,
  });

  assert.deepEqual(summary, {
    score: 67,
    passed: false,
    correctCount: 1,
    wrongCount: 1,
    unansweredCount: 1,
    totalCount: 3,
    durationSeconds: 630,
    weakTopics: [
      { topicCode: "L11101", wrongCount: 1 },
      { topicCode: "L11201", wrongCount: 1 },
    ],
  });
});

test("buildScoreTrend returns chronological score values for a subject", () => {
  const trend = buildScoreTrend(
    [
      { subjectCode: "L11", score: 84, finishedAt: "2026-06-04T00:00:00Z" },
      { subjectCode: "L12", score: 90, finishedAt: "2026-06-03T00:00:00Z" },
      { subjectCode: "L11", score: 70, finishedAt: "2026-06-02T00:00:00Z" },
      { subjectCode: "L11", score: 62, finishedAt: "2026-06-01T00:00:00Z" },
    ],
    "L11",
  );

  assert.deepEqual(trend, [62, 70, 84]);
});
