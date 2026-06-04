import assert from "node:assert/strict";
import test from "node:test";

import courseUnits from "../content/processed/course-units.json" with { type: "json" };
import examStandards from "../content/processed/exam-standards.json" with { type: "json" };
import questions from "../content/processed/questions.json" with { type: "json" };
import sourceManifest from "../content/processed/source-manifest.json" with { type: "json" };

test("official content manifest only contains iPAS official hosts", () => {
  const hosts = sourceManifest.map((source) => new URL(source.url).hostname);
  const kinds = [...new Set(sourceManifest.map((source) => source.kind))].sort();

  assert.equal(hosts.length, 6);
  assert.deepEqual([...new Set(hosts)].sort(), ["www.ipas.org.tw"]);
  assert.deepEqual(kinds, ["exam-brief", "learning-guide", "official-questions", "scope-reference"]);
});

test("MVP exposes junior two-subject course content and hides middle placeholders", () => {
  const subjects = [...new Set(courseUnits.map((unit) => unit.subjectCode))].sort();

  assert.deepEqual(subjects, ["L11", "L12"]);
  assert.equal(examStandards.futureMiddle.every((subject) => subject.enabled === false), true);
});

test("junior question bank has enough questions for official timed exams", () => {
  const l11Questions = questions.filter((question) => question.subjectCode === "L11");
  const l12Questions = questions.filter((question) => question.subjectCode === "L12");

  assert.equal(l11Questions.length, 50);
  assert.equal(l12Questions.length, 50);
  assert.equal(questions.every((question) => question.examMode === "official"), true);
  assert.equal(l11Questions.every((question) => question.sourceRef.sourceFile === "junior-l11-official-11501.pdf"), true);
  assert.equal(l12Questions.every((question) => question.sourceRef.sourceFile === "junior-l12-official-11501.pdf"), true);
  assert.equal(questions.every((question) => ["A", "B", "C", "D"].includes(question.answer)), true);
  assert.equal(examStandards.junior.subjects.every((subject) => subject.questionCount === 50), true);
  assert.equal(examStandards.junior.subjects.every((subject) => subject.minutes === 75), true);
});
