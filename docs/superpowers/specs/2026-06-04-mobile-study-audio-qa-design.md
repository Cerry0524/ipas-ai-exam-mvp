# iPAS AI Mobile Study, Audio, and QA Interface Design

## Status

Approved direction from visual review: use three primary mobile pages, each with its own purpose-built panel.

## Goals

The current MVP already supports lessons, practice, staged mock tests, official timed tests, review, SQLite progress, and `expo-speech`. This design improves the product interface for mobile use:

- Make walking or commuting lesson listening usable with large controls and visible progress.
- Make focused reading and course navigation clear on a phone.
- Make QA practice, official tests, and wrong-answer review easier to enter from one test-oriented page.
- Keep the Expo Web / Android / iOS structure intact.

## Information Architecture

Replace the current five equal top-level sections with three primary mobile modes:

1. `聽課`
   - Walking-first audio guidance.
   - Large play / stop / previous / next controls.
   - Current lesson block title, key points, bookmark, and quick QA entry.
   - Progress indicators for both current spoken block and overall course listening progress.

2. `課程`
   - Reading-first course map.
   - Subject switcher for L11 / L12.
   - Course progress, official topic mapping, chapter list, read/listened state, read and speak actions.
   - Official source and exam standard information stays here as supporting reference.

3. `測驗`
   - Practice and assessment hub.
   - Quick QA, historical questions, staged mock exam, official timed exam, wrong-answer review.
   - Keeps official 50-question / 75-minute rules visible near the official test action.

## Audio Progress Model

`expo-speech` does not provide a stable real duration for TTS on every platform. MVP will estimate speech duration from text length.

The app should store and display:

- `estimatedDurationSeconds`
  - Derived from `speechText.length`.
  - Use a conservative Chinese TTS estimate, roughly 4.5 to 5.5 characters per second.
  - Clamp to a practical minimum so very short blocks still show useful progress.
- `elapsedSpeechSeconds`
  - A timer started when `Speech.speak` begins.
  - Stops when speech stops, completes, or the user switches subject/lesson.
- `speechPercent`
  - `elapsedSpeechSeconds / estimatedDurationSeconds`, capped at 100%.
- `courseListenPercent`
  - Based on listened blocks in local SQLite over total course units.
  - Can later be refined to weighted duration, but MVP may count completed blocks.

The `聽課` page should show:

- Current block time: `04:20 / 06:00`.
- Current block percent: `72%`.
- Overall course progress: `68%`.
- Support text such as `已聽 7 段 · 已讀 10 段 · 剩 18 分鐘`.

If speech is active and the user switches to `課程` or `測驗`, show a compact mini-player with current title, percent, and a stop action.

## UI Structure

### Shared Shell

- Mobile-first layout with bottom tab navigation: `聽課`, `課程`, `測驗`.
- Desktop can keep a wider two-column layout, but the primary design target is phone width.
- Use large touch targets, stable heights, and readable Traditional Chinese text.
- Avoid marketing-page styling, excessive card stacks, and decorative visuals.

### `聽課` Page

Top area:

- Subject and unit position, for example `L11 · 12/16`.
- Page title `走路聽課導覽`.
- Overall course progress bar and percent.

Player area:

- Current lesson title.
- Large central play/stop state.
- Previous, stop, next controls.
- Current segment time and percent.
- Segment progress bar.

Support area:

- Current key points.
- `加入書籤`.
- `3 題快問` or quick QA entry.

### `課程` Page

- Subject switcher.
- Course progress summary with read/listened counts.
- Chapter/unit list with selected state.
- Read and speak actions for the selected lesson.
- Official exam standards and official source list in a compact reference area.

### `測驗` Page

- Test mode tiles:
  - Quick QA / historical practice.
  - Staged mock exam.
  - Official timed exam.
  - Wrong-answer review.
- Question panel optimized for mobile:
  - One question at a time for quick QA and official mode.
  - Large answer buttons.
  - Clear selected/correct/wrong states after submit.
- Official mode preserves 50 questions and 75-minute timer.
- Wrong-answer summary groups by topic and repeated wrong count.

## State And Data Flow

Existing content JSON remains the source for course units, official questions, and exam standards.

Existing SQLite storage remains the local persistence layer:

- `attempts` for practice and exam history.
- `wrong_answers` for repeated wrong aggregation.
- `lesson_progress` for read and spoken progress.

Additional in-memory UI state:

- active primary mode: `listen`, `course`, `test`.
- current speech timer state.
- active lesson unit.
- active mini-player visibility.
- active test mode inside `測驗`.

No cloud sync, login, or speech recognition is included in this design.

## Testing Plan

Automated tests:

- Add unit tests for estimated speech duration and percent calculation.
- Keep official content tests:
  - official hosts only,
  - L11/L12 only in MVP,
  - 50 official questions per subject,
  - 75-minute official test rule.
- Keep grading and wrong-answer aggregation tests.

Manual Browser verification:

- Mobile viewport:
  - bottom tabs visible and usable,
  - `聽課` progress displays estimated time and percent,
  - speak/stop changes player state,
  - switching pages while speaking shows mini-player,
  - `課程` list can select lessons and start reading/speaking,
  - `測驗` can run quick QA and official test flow.
- Desktop viewport:
  - layout remains readable and no text overlaps.

Android verification:

- Expo Go or Android bundle should verify `expo-speech` speak/stop behavior on device/emulator.
- Pause/resume is still out of MVP scope.

## Intentional Non-Goals

- Real audio-file generation.
- Exact TTS duration from native platform APIs.
- Voice Q&A or speech recognition.
- Cloud account sync.
- iOS-specific polish beyond keeping Expo compatibility.

## Implementation Notes

The likely implementation path is to split the current large `app/index.jsx` into focused components under `src/components/`, while keeping Expo Router simple:

- `StudyShell`
- `BottomTabs`
- `ListenPanel`
- `CoursePanel`
- `TestPanel`
- `MiniSpeechPlayer`
- `ProgressBar`
- `QuestionBlock`

The current one-file screen works for MVP, but the three-mode interface will be easier to verify and extend if the page is decomposed during implementation.
