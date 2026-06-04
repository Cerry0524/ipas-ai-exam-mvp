import { Pressable, Text, View } from "react-native";

import { buildAttemptSummary, buildScoreTrend } from "../domain/exam-report";
import { formatClock } from "../domain/speech-progress";
import { ActionButton, COLORS, Metric, Panel, ProgressBar, SectionTitle, SmallPill } from "./ui";

const MODE_LABELS = {
  quick: "快速 QA",
  stage: "階段模擬",
  official: "正式測驗",
};

export function TestPanel({
  activeSubject,
  testMode,
  setTestMode,
  exam,
  selectedAnswers,
  setSelectedAnswers,
  currentQuestionIndex,
  setCurrentQuestionIndex,
  result,
  remainingSeconds,
  onSubmit,
  onRestart,
  attempts,
  wrongAnswers,
  getQuestionById,
}) {
  if (testMode === "hub") {
    return (
      <TestHub
        activeSubject={activeSubject}
        attempts={attempts}
        wrongAnswers={wrongAnswers}
        onStart={setTestMode}
      />
    );
  }

  if (testMode === "history") {
    return (
      <HistoryReport
        activeSubject={activeSubject}
        attempts={attempts}
        wrongAnswers={wrongAnswers}
        getQuestionById={getQuestionById}
        onBack={() => setTestMode("hub")}
      />
    );
  }

  return (
    <ActiveTest
      activeSubject={activeSubject}
      testMode={testMode}
      exam={exam}
      selectedAnswers={selectedAnswers}
      setSelectedAnswers={setSelectedAnswers}
      currentQuestionIndex={currentQuestionIndex}
      setCurrentQuestionIndex={setCurrentQuestionIndex}
      result={result}
      remainingSeconds={remainingSeconds}
      onSubmit={onSubmit}
      onRestart={onRestart}
      onBack={() => setTestMode("hub")}
      getQuestionById={getQuestionById}
    />
  );
}

function TestHub({ activeSubject, attempts, wrongAnswers, onStart }) {
  const subjectAttempts = attempts.filter((attempt) => attempt.subjectCode === activeSubject.code);
  const trend = buildScoreTrend(attempts, activeSubject.code);
  const latest = subjectAttempts[0];

  return (
    <View style={{ gap: 12 }}>
      <Panel>
        <SectionTitle title="QA 與測驗" subtitle={`${activeSubject.code} ${activeSubject.name} · 練習、正式測驗與錯題回顧都集中在這裡。`} />
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
          <Metric label="最新成績" value={latest ? `${latest.score}` : "--"} tone={latest?.score >= 70 ? "accent" : "neutral"} />
          <Metric label="常錯題" value={`${wrongAnswers.length}`} tone={wrongAnswers.length ? "warn" : "neutral"} />
          <Metric label="作答紀錄" value={`${subjectAttempts.length}`} />
        </View>
      </Panel>

      <View style={{ gap: 10 }}>
        <ModeTile title="快速 QA" meta="3 題 · 不計時" description="走路聽完一段後快速確認有沒有聽懂。" onPress={() => onStart("quick")} />
        <ModeTile title="階段模擬" meta="20 題 · 不計時" description="依目前題庫組一份短測，適合一章念完後使用。" onPress={() => onStart("stage")} />
        <ModeTile title="正式測驗" meta="50 題 · 75 分鐘" description="依官方單科測驗規格練習，顯示總題數、題號、已答與倒數。" onPress={() => onStart("official")} tone="accent" />
        <ModeTile title="歷史成果" meta="趨勢 · 錯題" description="查看最近成績、常錯主題與歷史作答報告。" onPress={() => onStart("history")} />
      </View>

      <Panel>
        <Text selectable style={{ color: COLORS.text, fontSize: 18, fontWeight: "900" }}>
          最近成績趨勢
        </Text>
        <TrendBars trend={trend} />
        <Text selectable style={{ color: COLORS.muted, lineHeight: 20 }}>
          {trend.length ? `最近 ${trend.length} 次：${trend.join(" → ")}` : "尚未有足夠測驗紀錄。"}
        </Text>
      </Panel>
    </View>
  );
}

function ModeTile({ title, meta, description, onPress, tone = "neutral" }) {
  const accent = tone === "accent";
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={{
        minHeight: 92,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: accent ? COLORS.accent : COLORS.line,
        backgroundColor: accent ? COLORS.accentSoft : COLORS.surface,
        padding: 14,
        gap: 7,
      }}
    >
      <View style={{ flexDirection: "row", justifyContent: "space-between", gap: 10 }}>
        <Text selectable style={{ color: COLORS.text, fontSize: 18, fontWeight: "900" }}>
          {title}
        </Text>
        <SmallPill label={meta} tone={accent ? "accent" : "neutral"} />
      </View>
      <Text selectable style={{ color: COLORS.muted, lineHeight: 20 }}>
        {description}
      </Text>
    </Pressable>
  );
}

function ActiveTest({
  activeSubject,
  testMode,
  exam,
  selectedAnswers,
  setSelectedAnswers,
  currentQuestionIndex,
  setCurrentQuestionIndex,
  result,
  remainingSeconds,
  onSubmit,
  onRestart,
  onBack,
  getQuestionById,
}) {
  const answeredCount = Object.keys(selectedAnswers).length;
  const totalCount = exam.questions.length;
  const unansweredCount = Math.max(0, totalCount - answeredCount);
  const currentQuestion = exam.questions[currentQuestionIndex] || exam.questions[0];
  const progressPercent = totalCount === 0 ? 0 : Math.round(((currentQuestionIndex + 1) / totalCount) * 100);

  if (result) {
    return (
      <ResultReport
        result={result}
        testMode={testMode}
        onRestart={onRestart}
        onBack={onBack}
        getQuestionById={getQuestionById}
      />
    );
  }

  return (
    <View style={{ gap: 12 }}>
      <Panel>
        <View style={{ flexDirection: "row", justifyContent: "space-between", gap: 10, alignItems: "center" }}>
          <SectionTitle title={`${MODE_LABELS[testMode]} · ${activeSubject.code}`} subtitle={`第 ${currentQuestionIndex + 1} / ${totalCount} 題 · 已答 ${answeredCount} · 未答 ${unansweredCount}`} />
          {testMode === "official" ? <SmallPill label={formatClock(remainingSeconds)} tone="warn" /> : null}
        </View>
        <ProgressBar percent={progressPercent} />
        <Text selectable style={{ color: COLORS.muted, lineHeight: 20 }}>
          {testMode === "official" ? "正式測驗保留 50 題與 75 分鐘倒數。" : "此模式不強制正式時間。"}
        </Text>
      </Panel>

      <QuestionBlock
        index={currentQuestionIndex}
        question={currentQuestion}
        selected={selectedAnswers[currentQuestion?.id]}
        locked={false}
        onSelect={(option) =>
          setSelectedAnswers((current) => ({
            ...current,
            [currentQuestion.id]: option,
          }))
        }
      />

      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        <ActionButton label="上一題" onPress={() => setCurrentQuestionIndex(Math.max(0, currentQuestionIndex - 1))} disabled={currentQuestionIndex === 0} grow />
        <ActionButton label="下一題" onPress={() => setCurrentQuestionIndex(Math.min(totalCount - 1, currentQuestionIndex + 1))} disabled={currentQuestionIndex >= totalCount - 1} grow />
        <ActionButton label={`交卷${unansweredCount ? `（未答 ${unansweredCount}）` : ""}`} onPress={onSubmit} tone="dark" grow />
      </View>
      <ActionButton label="回測驗首頁" onPress={onBack} />
    </View>
  );
}

export function QuestionBlock({ index, question, selected, locked, onSelect }) {
  if (!question) return null;

  return (
    <Panel>
      <View style={{ gap: 5 }}>
        <Text selectable style={{ color: COLORS.muted, fontSize: 12, fontWeight: "800" }}>
          {question.topicCode} · {question.examMode === "official" ? "官方公告試題" : "練習題"}
        </Text>
        <Text selectable style={{ color: COLORS.text, fontSize: 17, fontWeight: "900", lineHeight: 25 }}>
          {index + 1}. {question.questionText}
        </Text>
      </View>
      {Object.entries(question.options).map(([option, label]) => {
        const isSelected = selected === option;
        const isCorrect = locked && question.answer === option;
        const isWrongSelection = locked && isSelected && !isCorrect;
        return (
          <Pressable
            key={option}
            accessibilityRole="button"
            accessibilityLabel={`第 ${index + 1} 題選項 ${option}`}
            onPress={() => !locked && onSelect(option)}
            style={{
              minHeight: 48,
              padding: 11,
              borderRadius: 8,
              borderWidth: 1,
              borderColor: isCorrect ? COLORS.accent : isWrongSelection ? COLORS.warn : isSelected ? COLORS.accent : COLORS.line,
              backgroundColor: isCorrect ? COLORS.accentSoft : isWrongSelection ? COLORS.warnSoft : isSelected ? COLORS.accentSoft : COLORS.inkSoft,
              justifyContent: "center",
            }}
          >
            <Text selectable style={{ color: COLORS.text, lineHeight: 21 }}>
              {option}. {label}
            </Text>
          </Pressable>
        );
      })}
      {locked ? (
        <Text selectable style={{ color: COLORS.muted, lineHeight: 20 }}>
          你的答案 {selected || "未作答"} · 正解 {question.answer} · {question.explanation}
        </Text>
      ) : null}
    </Panel>
  );
}

function ResultReport({ result, testMode, onRestart, onBack, getQuestionById }) {
  const summary = buildAttemptSummary({ attempt: result, passScore: 70 });
  const reviewResults = result.questionResults.filter((item) => !item.isCorrect);

  return (
    <View style={{ gap: 12 }}>
      <Panel style={{ backgroundColor: summary.passed ? COLORS.accentSoft : COLORS.warnSoft }}>
        <SectionTitle title={`成績 ${summary.score} 分`} subtitle={`${MODE_LABELS[testMode]}完成 · ${summary.passed ? "達單科 70 分門檻" : "未達單科 70 分門檻"}`} />
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
          <Metric label="正確" value={`${summary.correctCount}/${summary.totalCount}`} tone="accent" />
          <Metric label="錯題" value={`${summary.wrongCount}`} tone={summary.wrongCount ? "warn" : "neutral"} />
          <Metric label="未答" value={`${summary.unansweredCount}`} />
          <Metric label="用時" value={formatClock(summary.durationSeconds)} />
        </View>
        <Text selectable style={{ color: COLORS.muted, lineHeight: 20 }}>
          正式聯合通過規則仍需兩科平均 70 且單科不低於 60；分科報考每科達 70。
        </Text>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
          <ActionButton label="再考一次" onPress={onRestart} grow />
          <ActionButton label="回測驗首頁" onPress={onBack} grow />
        </View>
      </Panel>

      <Panel>
        <Text selectable style={{ color: COLORS.text, fontSize: 18, fontWeight: "900" }}>
          弱點主題
        </Text>
        {summary.weakTopics.length ? (
          summary.weakTopics.map((topic) => (
            <Text selectable key={topic.topicCode} style={{ color: COLORS.muted, lineHeight: 20 }}>
              {topic.topicCode} · 錯 {topic.wrongCount} 題
            </Text>
          ))
        ) : (
          <Text selectable style={{ color: COLORS.muted }}>
            沒有錯題。
          </Text>
        )}
      </Panel>

      <Panel>
        <Text selectable style={{ color: COLORS.text, fontSize: 18, fontWeight: "900" }}>
          錯題 Review
        </Text>
        {reviewResults.length ? (
          reviewResults.map((item, index) => {
            const question = getQuestionById(item.questionId);
            return (
              <QuestionBlock
                key={item.questionId}
                index={index}
                question={question}
                selected={item.selectedOption === "未作答" ? undefined : item.selectedOption}
                locked
                onSelect={() => {}}
              />
            );
          })
        ) : (
          <Text selectable style={{ color: COLORS.muted }}>
            這次沒有錯題，漂亮。
          </Text>
        )}
      </Panel>
    </View>
  );
}

function HistoryReport({ activeSubject, attempts, wrongAnswers, getQuestionById, onBack }) {
  const subjectAttempts = attempts.filter((attempt) => attempt.subjectCode === activeSubject.code);
  const trend = buildScoreTrend(attempts, activeSubject.code);

  return (
    <View style={{ gap: 12 }}>
      <Panel>
        <SectionTitle title="歷史成果 Report" subtitle={`${activeSubject.code} · 最近成績、作答紀錄與常錯主題。`} />
        <TrendBars trend={trend} />
        <Text selectable style={{ color: COLORS.muted, lineHeight: 20 }}>
          {trend.length ? `最近 ${trend.length} 次：${trend.join(" → ")}` : "尚未有測驗趨勢資料。"}
        </Text>
        <ActionButton label="回測驗首頁" onPress={onBack} />
      </Panel>

      <Panel>
        <Text selectable style={{ color: COLORS.text, fontSize: 18, fontWeight: "900" }}>
          歷史測驗
        </Text>
        {subjectAttempts.length ? (
          subjectAttempts.map((attempt) => {
            const summary = buildAttemptSummary({ attempt });
            return (
              <View key={attempt.id} style={{ borderWidth: 1, borderColor: COLORS.line, borderRadius: 8, padding: 11, gap: 4 }}>
                <Text selectable style={{ color: COLORS.text, fontWeight: "900" }}>
                  {attempt.mode} · {attempt.score} 分 · {summary.wrongCount + summary.unansweredCount} 題需回顧
                </Text>
                <Text selectable style={{ color: COLORS.muted, lineHeight: 20 }}>
                  {new Date(attempt.finishedAt).toLocaleString()} · 用時 {formatClock(summary.durationSeconds)}
                </Text>
              </View>
            );
          })
        ) : (
          <Text selectable style={{ color: COLORS.muted }}>
            尚未完成此科測驗。
          </Text>
        )}
      </Panel>

      <Panel>
        <Text selectable style={{ color: COLORS.text, fontSize: 18, fontWeight: "900" }}>
          常錯主題與題目
        </Text>
        {wrongAnswers.length ? (
          wrongAnswers.map((wrong) => {
            const question = getQuestionById(wrong.questionId);
            return (
              <View key={wrong.questionId} style={{ gap: 4 }}>
                <Text selectable style={{ color: COLORS.text, fontWeight: "900" }}>
                  {wrong.topicCode} · 錯 {wrong.wrongCount} 次 · 上次選 {wrong.lastSelectedOption}
                </Text>
                <Text selectable style={{ color: COLORS.muted, lineHeight: 20 }}>
                  {question?.questionText || wrong.questionId}
                </Text>
              </View>
            );
          })
        ) : (
          <Text selectable style={{ color: COLORS.muted }}>
            目前沒有常錯題紀錄。
          </Text>
        )}
      </Panel>
    </View>
  );
}

function TrendBars({ trend }) {
  if (!trend.length) {
    return <ProgressBar percent={0} />;
  }

  return (
    <View style={{ flexDirection: "row", alignItems: "flex-end", gap: 7, height: 82, paddingTop: 8 }}>
      {trend.map((score, index) => (
        <View key={`${score}-${index}`} style={{ alignItems: "center", gap: 4 }}>
          <View
            style={{
              width: 28,
              height: Math.max(12, Math.round(score * 0.72)),
              borderRadius: 7,
              backgroundColor: score >= 70 ? COLORS.accent : COLORS.warn,
            }}
          />
          <Text selectable style={{ color: COLORS.muted, fontSize: 11, fontVariant: ["tabular-nums"] }}>
            {score}
          </Text>
        </View>
      ))}
    </View>
  );
}
