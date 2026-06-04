import courseUnits from "../../content/processed/course-units.json";
import examStandards from "../../content/processed/exam-standards.json";
import questions from "../../content/processed/questions.json";
import sourceManifest from "../../content/processed/source-manifest.json";

export const SUBJECTS = [
  { code: "L11", name: "人工智慧基礎概論", shortName: "AI 基礎" },
  { code: "L12", name: "生成式 AI 應用與規劃", shortName: "生成式 AI" },
];

export function getCourseUnits(subjectCode) {
  return courseUnits.filter((unit) => unit.subjectCode === subjectCode);
}

export function getQuestions(subjectCode) {
  return questions.filter((question) => question.subjectCode === subjectCode);
}

export function getQuestionById(questionId) {
  return questions.find((question) => question.id === questionId);
}

export function getExamStandard(subjectCode) {
  return examStandards.junior.subjects.find((subject) => subject.subjectCode === subjectCode);
}

export { courseUnits, examStandards, questions, sourceManifest };
