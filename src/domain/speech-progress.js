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
