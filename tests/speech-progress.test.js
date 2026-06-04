import assert from "node:assert/strict";
import test from "node:test";

import {
  estimateSpeechDurationSeconds,
  formatClock,
  getCourseListenProgress,
  getSpeechProgress,
} from "../src/domain/speech-progress.js";

test("estimateSpeechDurationSeconds estimates Chinese TTS duration with a useful minimum", () => {
  assert.equal(estimateSpeechDurationSeconds("短文"), 12);
  assert.equal(estimateSpeechDurationSeconds("測".repeat(110)), 22);
});

test("getSpeechProgress clamps elapsed seconds and returns percent metadata", () => {
  const progress = getSpeechProgress({ text: "測".repeat(100), elapsedSeconds: 99 });

  assert.deepEqual(progress, {
    elapsedSeconds: 20,
    estimatedDurationSeconds: 20,
    percent: 100,
    elapsedLabel: "0:20",
    totalLabel: "0:20",
  });
});

test("formatClock formats minutes and seconds", () => {
  assert.equal(formatClock(0), "0:00");
  assert.equal(formatClock(75), "1:15");
});

test("getCourseListenProgress counts spoken units for course progress", () => {
  const units = [{ id: "u1" }, { id: "u2" }, { id: "u3" }];
  const lessonProgress = {
    u1: { spokenAt: "2026-06-04T00:00:00Z" },
    u3: { readAt: "2026-06-04T00:00:00Z" },
  };

  assert.deepEqual(getCourseListenProgress(units, lessonProgress), {
    listenedCount: 1,
    totalCount: 3,
    percent: 33,
  });
});
