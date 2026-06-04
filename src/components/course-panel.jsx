import { Pressable, Text, View } from "react-native";

import { ActionButton, COLORS, Metric, Panel, ProgressBar, SectionTitle, SubjectSwitch } from "./ui";

export function CoursePanel({
  subjects,
  subjectCode,
  onSubjectChange,
  activeSubject,
  standard,
  units,
  activeUnit,
  unitIndex,
  setUnitIndex,
  lessonProgress,
  courseProgress,
  sourceManifest,
  onSpeak,
  onMarkRead,
}) {
  if (!activeUnit) return null;
  const readCount = units.filter((unit) => Boolean(lessonProgress[unit.id]?.readAt)).length;

  return (
    <View style={{ gap: 12 }}>
      <Panel>
        <SectionTitle title="課程與考綱" subtitle="坐下閱讀時，用章節清單對照官方範圍；需要時可直接朗讀目前段落。" />
        <SubjectSwitch subjects={subjects} value={subjectCode} onChange={onSubjectChange} />
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
          <Metric label="課程" value={`${units.length}`} />
          <Metric label="已讀" value={`${readCount}`} tone="accent" />
          <Metric label="已聽" value={`${courseProgress.listenedCount}`} />
        </View>
        <ProgressBar percent={courseProgress.percent} />
        <Text selectable style={{ color: COLORS.muted, lineHeight: 20 }}>
          {activeSubject.code} {activeSubject.name} · 每科 {standard.questionCount} 題 · {standard.minutes} 分鐘
        </Text>
      </Panel>

      <Panel>
        <View style={{ gap: 6 }}>
          <Text selectable style={{ color: COLORS.text, fontSize: 20, fontWeight: "900", lineHeight: 26 }}>
            {activeUnit.title}
          </Text>
          <Text selectable style={{ color: COLORS.muted, lineHeight: 20 }}>
            {activeUnit.topicCode} · 來源頁 {activeUnit.sourceRef.page} · {lessonProgress[activeUnit.id]?.readAt ? "已讀" : "未讀"} · {lessonProgress[activeUnit.id]?.spokenAt ? "已聽" : "未聽"}
          </Text>
        </View>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
          <ActionButton label="朗讀本段" onPress={onSpeak} grow />
          <ActionButton label="標記已讀" onPress={onMarkRead} grow />
        </View>
        <Text selectable style={{ color: COLORS.text, fontSize: 16, lineHeight: 26 }}>
          {stripMarkdown(activeUnit.bodyMarkdown)}
        </Text>
      </Panel>

      <Panel>
        <Text selectable style={{ color: COLORS.text, fontSize: 18, fontWeight: "900" }}>
          章節清單
        </Text>
        <View style={{ gap: 7 }}>
          {units.map((unit, index) => {
            const selected = index === unitIndex;
            const progress = lessonProgress[unit.id];
            return (
              <Pressable
                accessibilityRole="button"
                key={unit.id}
                onPress={() => setUnitIndex(index)}
                style={{
                  minHeight: 46,
                  borderRadius: 8,
                  padding: 11,
                  backgroundColor: selected ? COLORS.accentSoft : COLORS.inkSoft,
                  borderWidth: 1,
                  borderColor: selected ? COLORS.accent : COLORS.line,
                  gap: 3,
                }}
              >
                <Text selectable style={{ color: COLORS.text, fontWeight: selected ? "900" : "700", lineHeight: 20 }}>
                  {index + 1}. {unit.title}
                </Text>
                <Text selectable style={{ color: COLORS.muted, fontSize: 12 }}>
                  {unit.topicCode} · {progress?.readAt ? "已讀" : "未讀"} · {progress?.spokenAt ? "已聽" : "未聽"}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </Panel>

      <Panel>
        <Text selectable style={{ color: COLORS.text, fontSize: 18, fontWeight: "900" }}>
          官方標準與來源
        </Text>
        <Text selectable style={{ color: COLORS.muted, lineHeight: 20 }}>
          初級每科單選 50 題、75 分鐘。通過規則：兩科平均 70 且單科不低於 60，或分科報考每科達 70。
        </Text>
        {sourceManifest.map((source) => (
          <Text selectable key={source.id} style={{ color: COLORS.muted, lineHeight: 20 }}>
            {source.kind} · {source.title} · {source.pageCount} 頁
          </Text>
        ))}
      </Panel>
    </View>
  );
}

function stripMarkdown(markdown) {
  return String(markdown || "").replace(/^#+\s*/gm, "").replace(/\*\*/g, "").trim();
}
