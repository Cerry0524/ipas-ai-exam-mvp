import { useEffect, useMemo, useState } from "react";
import { ScrollView, Text, useWindowDimensions, View } from "react-native";

import { CoursePanel } from "../src/components/course-panel";
import { ListenPanel } from "../src/components/listen-panel";
import { MiniSpeechPlayer } from "../src/components/mini-speech-player";
import { TestPanel } from "../src/components/test-panel";
import { BottomTabs, COLORS } from "../src/components/ui";
import {
  getCourseUnits,
  getExamStandard,
  getQuestionById,
  getQuestions,
  sourceManifest,
  SUBJECTS,
} from "../src/data/content";
import { buildTimedExam, gradeAttempt } from "../src/domain/exam-engine";
import { getCourseListenProgress, getSpeechProgress } from "../src/domain/speech-progress";
import { speakLessonBlock, stopSpeech } from "../src/services/speech-player";
import { useStudyStore } from "../src/services/study-store";

const PRIMARY_TABS = [
  { id: "listen", label: "聽課" },
  { id: "course", label: "課程" },
  { id: "test", label: "測驗" },
];

export default function HomeScreen() {
  const { width } = useWindowDimensions();
  const isWide = width >= 860;
  const store = useStudyStore();
  const [activeTab, setActiveTab] = useState("listen");
  const [subjectCode, setSubjectCode] = useState("L11");
  const [unitIndex, setUnitIndex] = useState(0);
  const [testMode, setTestMode] = useState("hub");
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState({});
  const [lastResult, setLastResult] = useState(null);
  const [examStartedAt, setExamStartedAt] = useState(() => new Date());
  const [remainingSeconds, setRemainingSeconds] = useState(75 * 60);
  const [speechState, setSpeechState] = useState({
    active: false,
    unitId: null,
    title: "",
    text: "",
    elapsedSeconds: 0,
  });

  const units = useMemo(() => getCourseUnits(subjectCode), [subjectCode]);
  const allQuestions = useMemo(() => getQuestions(subjectCode), [subjectCode]);
  const standard = getExamStandard(subjectCode);
  const activeSubject = SUBJECTS.find((subject) => subject.code === subjectCode);
  const activeUnit = units[unitIndex] || units[0];
  const readCount = units.filter((unit) => Boolean(store.lessonProgress[unit.id]?.readAt)).length;
  const courseProgress = getCourseListenProgress(units, store.lessonProgress);
  const speechProgress = getSpeechProgress({
    text: speechState.text || activeUnit?.speechText || "",
    elapsedSeconds: speechState.elapsedSeconds,
  });

  const activeExam = useMemo(() => {
    const mode = testMode === "official" ? "official" : testMode;
    const base = buildTimedExam({
      mode,
      subjectCode,
      questions: allQuestions,
      now: examStartedAt,
    });
    if (testMode === "quick") return { ...base, questions: base.questions.slice(0, 3), durationSeconds: 0 };
    if (testMode === "stage") return { ...base, questions: base.questions.slice(0, 20), durationSeconds: 0 };
    return base;
  }, [allQuestions, examStartedAt, subjectCode, testMode]);

  useEffect(() => {
    setUnitIndex(0);
    setTestMode("hub");
    resetTestState();
    stopCurrentSpeech();
  }, [subjectCode]);

  useEffect(() => {
    if (!["quick", "stage", "official"].includes(testMode)) return;
    resetTestState();
  }, [testMode]);

  useEffect(() => {
    if (!speechState.active) return;
    const timer = setInterval(() => {
      setSpeechState((current) => ({
        ...current,
        elapsedSeconds: current.elapsedSeconds + 1,
      }));
    }, 1000);
    return () => clearInterval(timer);
  }, [speechState.active]);

  useEffect(() => {
    if (speechState.active && speechProgress.percent >= 100) {
      setSpeechState((current) => ({ ...current, active: false }));
    }
  }, [speechProgress.percent, speechState.active]);

  useEffect(() => {
    if (testMode !== "official" || lastResult) return;
    const timer = setInterval(() => {
      setRemainingSeconds((value) => Math.max(0, value - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [testMode, examStartedAt, lastResult]);

  useEffect(() => {
    if (testMode === "official" && remainingSeconds === 0 && !lastResult) {
      submitAttempt();
    }
  }, [testMode, remainingSeconds, lastResult]);

  function resetTestState() {
    setSelectedAnswers({});
    setLastResult(null);
    setCurrentQuestionIndex(0);
    setExamStartedAt(new Date());
    setRemainingSeconds(75 * 60);
  }

  async function playLesson(unit = activeUnit) {
    if (!unit) return;
    setSpeechState({
      active: true,
      unitId: unit.id,
      title: unit.title,
      text: unit.speechText,
      elapsedSeconds: 0,
    });
    await store.markLessonSpoken(unit.id);
    await speakLessonBlock(unit.speechText, () => {
      setSpeechState((current) => (current.unitId === unit.id ? { ...current, active: false } : current));
    });
  }

  async function stopCurrentSpeech() {
    await stopSpeech();
    setSpeechState((current) => ({ ...current, active: false }));
  }

  async function submitAttempt() {
    const finishedAt = new Date().toISOString();
    const attempt = gradeAttempt({
      exam: activeExam,
      selectedOptions: selectedAnswers,
      finishedAt,
    });
    await store.saveAttempt(attempt);
    setLastResult(attempt);
  }

  function startQuickQA() {
    setActiveTab("test");
    setTestMode("quick");
  }

  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      style={{ backgroundColor: COLORS.background }}
      contentContainerStyle={{ padding: 16, paddingBottom: 28, gap: 12, alignItems: "center" }}
    >
      <View style={{ width: "100%", maxWidth: isWide ? 1100 : 620, gap: 12 }}>
        <View style={{ gap: 5 }}>
          <Text selectable style={{ color: COLORS.text, fontSize: 24, fontWeight: "900", lineHeight: 30 }}>
            iPAS AI 初級備考
          </Text>
          <Text selectable style={{ color: COLORS.muted, lineHeight: 20 }}>
            官方來源 {sourceManifest.length} 份 PDF · 初級 L11 / L12 · SQLite：{store.ready ? "可用" : "初始化中"}
          </Text>
        </View>

        <BottomTabs tabs={PRIMARY_TABS} value={activeTab} onChange={setActiveTab} />

        <MiniSpeechPlayer
          active={activeTab !== "listen" && speechState.active}
          title={speechState.title}
          progress={speechProgress}
          onStop={stopCurrentSpeech}
          onOpen={() => setActiveTab("listen")}
        />

        {activeTab === "listen" ? (
          <ListenPanel
            activeUnit={activeUnit}
            unitIndex={unitIndex}
            units={units}
            courseProgress={courseProgress}
            readCount={readCount}
            speechActive={speechState.active}
            speechProgress={speechProgress}
            onPrevious={() => setUnitIndex(Math.max(0, unitIndex - 1))}
            onNext={() => setUnitIndex(Math.min(units.length - 1, unitIndex + 1))}
            onSpeak={() => playLesson(activeUnit)}
            onStop={stopCurrentSpeech}
            onMarkRead={() => activeUnit && store.markLessonRead(activeUnit.id)}
            onQuickQA={startQuickQA}
          />
        ) : null}

        {activeTab === "course" ? (
          <CoursePanel
            subjects={SUBJECTS}
            subjectCode={subjectCode}
            onSubjectChange={setSubjectCode}
            activeSubject={activeSubject}
            standard={standard}
            units={units}
            activeUnit={activeUnit}
            unitIndex={unitIndex}
            setUnitIndex={setUnitIndex}
            lessonProgress={store.lessonProgress}
            courseProgress={courseProgress}
            sourceManifest={sourceManifest}
            onSpeak={() => playLesson(activeUnit)}
            onMarkRead={() => activeUnit && store.markLessonRead(activeUnit.id)}
          />
        ) : null}

        {activeTab === "test" ? (
          <TestPanel
            activeSubject={activeSubject}
            testMode={testMode}
            setTestMode={setTestMode}
            exam={activeExam}
            selectedAnswers={selectedAnswers}
            setSelectedAnswers={setSelectedAnswers}
            currentQuestionIndex={currentQuestionIndex}
            setCurrentQuestionIndex={setCurrentQuestionIndex}
            result={lastResult}
            remainingSeconds={remainingSeconds}
            onSubmit={submitAttempt}
            onRestart={resetTestState}
            attempts={store.attempts}
            wrongAnswers={store.wrongAnswers}
            getQuestionById={getQuestionById}
          />
        ) : null}
      </View>
    </ScrollView>
  );
}
