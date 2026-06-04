# Mobile Study Audio and QA Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the approved three-mode mobile interface (`聽課` / `課程` / `測驗`) with estimated speech progress, mini-player, exam-in-progress state, summary, review, and history trend reports.

**Architecture:** Keep Expo Router as a single `app/index.jsx` route, but move reusable logic and UI into focused files under `src/domain/` and `src/components/`. Domain helpers compute speech progress and exam reports; components render the shell, panels, progress bars, question UI, and reports.

**Tech Stack:** Expo Router, React Native, `expo-speech`, `expo-sqlite`, Node test runner.

---

## File Structure

- Create `src/domain/speech-progress.js`
  - Estimates TTS duration from `speechText.length`.
  - Computes percent and formatted elapsed/total time.
  - Computes course listening progress from `lesson_progress`.

- Create `src/domain/exam-report.js`
  - Builds attempt summary: score, correct/wrong/unanswered counts, duration, pass status, weak topics.
  - Builds historical trend data from attempts.

- Create `tests/speech-progress.test.js`
  - Verifies duration estimation, percent clamping, formatted time, and course progress.

- Create `tests/exam-report.test.js`
  - Verifies summary counts, weak-topic aggregation, pass status, and trend values.

- Create `src/components/ui.js`
  - Shared colors, `Panel`, `Metric`, `ActionButton`, `ProgressBar`, `BottomTabs`, `SubjectSwitch`.

- Create `src/components/listen-panel.jsx`
  - Walking-first player screen with course progress, segment progress, previous/stop/next, key points, bookmark, and quick QA.

- Create `src/components/course-panel.jsx`
  - Reading-first chapter list, progress summary, selected lesson reader, official references.

- Create `src/components/test-panel.jsx`
  - Test hub, question mode, timed exam status, summary, review, and history report.

- Create `src/components/mini-speech-player.jsx`
  - Compact player shown outside `聽課` while speech is active.

- Modify `src/services/speech-player.js`
  - Preserve `speakLessonBlock` and `stopSpeech`; UI timer stays in React state.

- Replace `app/index.jsx`
  - Compose the three-mode shell.
  - Own shared state: subject, active unit, active tab, speech timer, selected test mode.

---

## Task 1: Speech Progress Domain

**Files:**
- Create: `src/domain/speech-progress.js`
- Test: `tests/speech-progress.test.js`

- [ ] **Step 1: Write failing speech-progress tests**

```js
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
  const lessonProgress = { u1: { spokenAt: "2026-06-04T00:00:00Z" }, u3: { readAt: "2026-06-04T00:00:00Z" } };
  assert.deepEqual(getCourseListenProgress(units, lessonProgress), {
    listenedCount: 1,
    totalCount: 3,
    percent: 33,
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test`

Expected: fails because `src/domain/speech-progress.js` does not exist.

- [ ] **Step 3: Implement speech-progress helpers**

Create `src/domain/speech-progress.js` with:

```js
const CHARS_PER_SECOND = 5;
const MIN_DURATION_SECONDS = 12;

export function estimateSpeechDurationSeconds(text) {
  const length = String(text || "").replace(/\s+/g, "").length;
  return Math.max(MIN_DURATION_SECONDS, Math.ceil(length / CHARS_PER_SECOND));
}

export function formatClock(totalSeconds) {
  const safeSeconds = Math.max(0, Math.floor(totalSeconds || 0));
  const minutes = Math.floor(safeSeconds / 60);
  const seconds = safeSeconds % 60;
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

export function getSpeechProgress({ text, elapsedSeconds }) {
  const estimatedDurationSeconds = estimateSpeechDurationSeconds(text);
  const safeElapsed = Math.min(Math.max(0, Math.floor(elapsedSeconds || 0)), estimatedDurationSeconds);
  const percent = estimatedDurationSeconds === 0 ? 0 : Math.round((safeElapsed / estimatedDurationSeconds) * 100);
  return {
    elapsedSeconds: safeElapsed,
    estimatedDurationSeconds,
    percent,
    elapsedLabel: formatClock(safeElapsed),
    totalLabel: formatClock(estimatedDurationSeconds),
  };
}

export function getCourseListenProgress(units, lessonProgress) {
  const totalCount = units.length;
  const listenedCount = units.filter((unit) => Boolean(lessonProgress[unit.id]?.spokenAt)).length;
  const percent = totalCount === 0 ? 0 : Math.round((listenedCount / totalCount) * 100);
  return { listenedCount, totalCount, percent };
}
```

- [ ] **Step 4: Run tests**

Run: `npm test`

Expected: all tests pass.

---

## Task 2: Exam Report Domain

**Files:**
- Create: `src/domain/exam-report.js`
- Test: `tests/exam-report.test.js`

- [ ] **Step 1: Write failing exam-report tests**

```js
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
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test`

Expected: fails because `src/domain/exam-report.js` does not exist.

- [ ] **Step 3: Implement exam-report helpers**

Create `src/domain/exam-report.js` with:

```js
export function buildAttemptSummary({ attempt, passScore = 70 }) {
  const results = attempt.questionResults || [];
  const totalCount = results.length;
  const correctCount = results.filter((result) => result.isCorrect).length;
  const unansweredCount = results.filter((result) => result.selectedOption === "未作答").length;
  const wrongCount = totalCount - correctCount - unansweredCount;
  const durationSeconds = Math.max(0, Math.round((new Date(attempt.finishedAt) - new Date(attempt.startedAt)) / 1000));
  const weakTopics = summarizeWeakTopics(results);

  return {
    score: attempt.score,
    passed: attempt.score >= passScore,
    correctCount,
    wrongCount,
    unansweredCount,
    totalCount,
    durationSeconds,
    weakTopics,
  };
}

export function summarizeWeakTopics(results) {
  const grouped = new Map();
  for (const result of results) {
    if (result.isCorrect) continue;
    grouped.set(result.topicCode, (grouped.get(result.topicCode) || 0) + 1);
  }
  return Array.from(grouped.entries())
    .map(([topicCode, wrongCount]) => ({ topicCode, wrongCount }))
    .sort((a, b) => b.wrongCount - a.wrongCount || a.topicCode.localeCompare(b.topicCode));
}

export function buildScoreTrend(attempts, subjectCode, limit = 4) {
  return attempts
    .filter((attempt) => attempt.subjectCode === subjectCode)
    .sort((a, b) => new Date(a.finishedAt) - new Date(b.finishedAt))
    .slice(-limit)
    .map((attempt) => attempt.score);
}
```

- [ ] **Step 4: Run tests**

Run: `npm test`

Expected: all tests pass.

---

## Task 3: Three-Mode UI Components

**Files:**
- Create: `src/components/ui.js`
- Create: `src/components/mini-speech-player.jsx`
- Create: `src/components/listen-panel.jsx`
- Create: `src/components/course-panel.jsx`
- Create: `src/components/test-panel.jsx`
- Modify: `app/index.jsx`

- [ ] **Step 1: Create shared UI primitives**

Create reusable `Panel`, `Metric`, `ProgressBar`, `ActionButton`, `BottomTabs`, and `SubjectSwitch` in `src/components/ui.js`.

- [ ] **Step 2: Create `ListenPanel`**

Implement the walking-first page with course progress, segment percent, timer labels, previous/stop/next, read/bookmark action, and quick QA callback.

- [ ] **Step 3: Create `CoursePanel`**

Implement subject switch, progress summary, selected lesson reader, official standard/source reference, and lesson list.

- [ ] **Step 4: Create `TestPanel`**

Implement test mode tiles, one-question-at-a-time question flow, official timer status, summary, review, and history report.

- [ ] **Step 5: Replace `app/index.jsx`**

Compose three tabs, shared state, speech timer, mini-player, and test mode transitions.

- [ ] **Step 6: Run app tests**

Run: `npm test`

Expected: all tests pass.

---

## Task 4: Browser And Bundle Verification

**Files:**
- Modify as needed based on verification.

- [ ] **Step 1: Export Web bundle**

Run: `CI=1 npx expo export --platform web --output-dir dist --clear`

Expected: export succeeds.

- [ ] **Step 2: Verify mobile UI in Browser**

Open `http://127.0.0.1:8083`, reload, and verify:

- bottom tabs: `聽課`, `課程`, `測驗`;
- `聽課` shows estimated time and percent;
- speak/stop changes player state;
- switching page while speaking shows mini-player;
- `課程` selects a lesson;
- `測驗` shows total count, current question, answered count, timer, summary, review, and history report.

- [ ] **Step 3: Verify Android/iOS bundles**

Run:

```bash
CI=1 npx expo export --platform android --output-dir /private/tmp/ipas-ai-android-export --clear
CI=1 npx expo export --platform ios --output-dir /private/tmp/ipas-ai-ios-export --clear
```

Expected: both exports succeed.

---

## Self-Review

- Spec coverage: Three tabs, estimated speech progress, mini-player, test process, summary, review, history trend, and mobile verification are covered.
- Placeholder scan: No TBD/TODO steps are left; code-bearing domain tasks include exact tests and implementation.
- Type consistency: `listen`, `course`, `test`, `questionResults`, `selectedOption`, `topicCode`, and progress helper names match the current codebase and spec.
