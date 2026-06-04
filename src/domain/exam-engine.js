export const JUNIOR_EXAM_DURATION_SECONDS = 75 * 60;
export const OFFICIAL_EXAM_QUESTION_COUNT = 50;

export function buildTimedExam({ mode, subjectCode, questions, now = new Date() }) {
  const subjectQuestions = questions.filter((question) => question.subjectCode === subjectCode);
  const selectedQuestions =
    mode === "official"
      ? subjectQuestions.slice(0, OFFICIAL_EXAM_QUESTION_COUNT)
      : subjectQuestions;

  return {
    id: `${mode}-${subjectCode}-${now.toISOString()}`,
    mode,
    subjectCode,
    startedAt: now.toISOString(),
    durationSeconds: mode === "official" ? JUNIOR_EXAM_DURATION_SECONDS : 0,
    questions: selectedQuestions,
  };
}

export function gradeQuestion(question, selectedOption, answeredAt = new Date().toISOString()) {
  const normalizedSelection = String(selectedOption || "").trim().toUpperCase();
  const correctOption = String(question.answer || "").trim().toUpperCase();
  const isCorrect = normalizedSelection === correctOption;

  return {
    questionId: question.id,
    topicCode: question.topicCode,
    selectedOption: normalizedSelection || "未作答",
    correctOption,
    isCorrect,
    score: isCorrect ? 1 : 0,
    answeredAt,
  };
}

export function gradeAttempt({ exam, selectedOptions, finishedAt = new Date().toISOString() }) {
  const questionResults = exam.questions.map((question) =>
    gradeQuestion(question, selectedOptions[question.id], finishedAt),
  );
  const correctCount = questionResults.filter((result) => result.isCorrect).length;
  const score = exam.questions.length === 0 ? 0 : Math.round((correctCount / exam.questions.length) * 100);

  return {
    id: exam.id,
    mode: exam.mode,
    subjectCode: exam.subjectCode,
    startedAt: exam.startedAt,
    finishedAt,
    durationSeconds: exam.durationSeconds,
    score,
    questionResults,
  };
}

export function summarizeWrongAnswers(questionResults) {
  const grouped = new Map();

  for (const result of questionResults) {
    if (result.isCorrect) continue;

    const current = grouped.get(result.questionId) || {
      questionId: result.questionId,
      topicCode: result.topicCode,
      wrongCount: 0,
      lastWrongAt: "",
      lastSelectedOption: "",
    };

    current.wrongCount += 1;
    if (!current.lastWrongAt || result.answeredAt >= current.lastWrongAt) {
      current.lastWrongAt = result.answeredAt;
      current.lastSelectedOption = result.selectedOption;
    }

    grouped.set(result.questionId, current);
  }

  return Array.from(grouped.values()).sort((a, b) => b.wrongCount - a.wrongCount || a.questionId.localeCompare(b.questionId));
}
