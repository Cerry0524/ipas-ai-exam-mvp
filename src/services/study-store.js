import { useCallback, useEffect, useState } from "react";
import { openDatabaseAsync } from "expo-sqlite";

const DATABASE_NAME = "ipas-ai-study.db";

export function useStudyStore() {
  const [db, setDb] = useState(null);
  const [ready, setReady] = useState(false);
  const [attempts, setAttempts] = useState([]);
  const [wrongAnswers, setWrongAnswers] = useState([]);
  const [lessonProgress, setLessonProgress] = useState({});

  useEffect(() => {
    let mounted = true;

    async function init() {
      const database = await openDatabaseAsync(DATABASE_NAME);
      await database.execAsync(`
        PRAGMA journal_mode = WAL;
        CREATE TABLE IF NOT EXISTS attempts (
          id TEXT PRIMARY KEY NOT NULL,
          mode TEXT NOT NULL,
          subjectCode TEXT NOT NULL,
          startedAt TEXT NOT NULL,
          finishedAt TEXT NOT NULL,
          durationSeconds INTEGER NOT NULL,
          score INTEGER NOT NULL,
          questionResults TEXT NOT NULL
        );
        CREATE TABLE IF NOT EXISTS wrong_answers (
          questionId TEXT PRIMARY KEY NOT NULL,
          topicCode TEXT NOT NULL,
          wrongCount INTEGER NOT NULL,
          lastWrongAt TEXT NOT NULL,
          lastSelectedOption TEXT NOT NULL
        );
        CREATE TABLE IF NOT EXISTS lesson_progress (
          unitId TEXT PRIMARY KEY NOT NULL,
          readAt TEXT,
          spokenAt TEXT
        );
      `);
      if (mounted) {
        setDb(database);
        setReady(true);
      }
    }

    init().catch((error) => {
      console.error("SQLite init failed", error);
      if (mounted) setReady(true);
    });

    return () => {
      mounted = false;
    };
  }, []);

  const refresh = useCallback(async () => {
    if (!db) return;
    const attemptRows = await db.getAllAsync("SELECT * FROM attempts ORDER BY finishedAt DESC LIMIT 20");
    const wrongRows = await db.getAllAsync("SELECT * FROM wrong_answers ORDER BY wrongCount DESC, lastWrongAt DESC");
    const progressRows = await db.getAllAsync("SELECT * FROM lesson_progress");
    setAttempts(
      attemptRows.map((row) => ({
        ...row,
        questionResults: JSON.parse(row.questionResults),
      })),
    );
    setWrongAnswers(wrongRows);
    setLessonProgress(Object.fromEntries(progressRows.map((row) => [row.unitId, row])));
  }, [db]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const saveAttempt = useCallback(
    async (attempt) => {
      if (!db) return;
      await db.runAsync(
        "INSERT OR REPLACE INTO attempts (id, mode, subjectCode, startedAt, finishedAt, durationSeconds, score, questionResults) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
        attempt.id,
        attempt.mode,
        attempt.subjectCode,
        attempt.startedAt,
        attempt.finishedAt,
        attempt.durationSeconds,
        attempt.score,
        JSON.stringify(attempt.questionResults),
      );

      for (const result of attempt.questionResults) {
        if (result.isCorrect) continue;
        const existing = await db.getFirstAsync("SELECT * FROM wrong_answers WHERE questionId = ?", result.questionId);
        await db.runAsync(
          "INSERT OR REPLACE INTO wrong_answers (questionId, topicCode, wrongCount, lastWrongAt, lastSelectedOption) VALUES (?, ?, ?, ?, ?)",
          result.questionId,
          result.topicCode,
          (existing?.wrongCount || 0) + 1,
          result.answeredAt,
          result.selectedOption,
        );
      }
      await refresh();
    },
    [db, refresh],
  );

  const markLesson = useCallback(
    async (unitId, field) => {
      if (!db) return;
      const now = new Date().toISOString();
      const current = await db.getFirstAsync("SELECT * FROM lesson_progress WHERE unitId = ?", unitId);
      await db.runAsync(
        "INSERT OR REPLACE INTO lesson_progress (unitId, readAt, spokenAt) VALUES (?, ?, ?)",
        unitId,
        field === "readAt" ? now : current?.readAt || null,
        field === "spokenAt" ? now : current?.spokenAt || null,
      );
      await refresh();
    },
    [db, refresh],
  );

  return {
    ready,
    attempts,
    wrongAnswers,
    lessonProgress,
    saveAttempt,
    markLessonRead: (unitId) => markLesson(unitId, "readAt"),
    markLessonSpoken: (unitId) => markLesson(unitId, "spokenAt"),
  };
}
