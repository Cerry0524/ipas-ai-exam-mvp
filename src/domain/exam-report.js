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
