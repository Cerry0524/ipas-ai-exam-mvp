import { Text, View } from "react-native";

import { ActionButton, COLORS, Metric, Panel, ProgressBar, SectionTitle, SmallPill } from "./ui";

export function ListenPanel({
  activeUnit,
  unitIndex,
  units,
  courseProgress,
  readCount,
  speechActive,
  speechProgress,
  onPrevious,
  onNext,
  onSpeak,
  onStop,
  onMarkRead,
  onQuickQA,
}) {
  if (!activeUnit) return null;
  const remainingUnits = Math.max(0, units.length - courseProgress.listenedCount);

  return (
    <View style={{ gap: 12 }}>
      <Panel style={{ backgroundColor: COLORS.accentSoft, borderColor: "#B8D8CB" }}>
        <View style={{ flexDirection: "row", justifyContent: "space-between", gap: 10, alignItems: "center" }}>
          <SectionTitle title="走路聽課導覽" subtitle={`${activeUnit.subjectCode} · ${unitIndex + 1}/${units.length}`} />
          <SmallPill label={`${courseProgress.percent}%`} tone="accent" />
        </View>
        <ProgressBar percent={courseProgress.percent} />
        <Text selectable style={{ color: COLORS.muted, lineHeight: 20 }}>
          已聽 {courseProgress.listenedCount} 段 · 已讀 {readCount} 段 · 剩 {remainingUnits} 段
        </Text>
      </Panel>

      <Panel style={{ backgroundColor: COLORS.accent, borderColor: COLORS.accent, padding: 16 }}>
        <Text selectable style={{ color: "#D8EFE7", fontSize: 13, fontWeight: "800" }}>
          目前段落
        </Text>
        <Text selectable style={{ color: "#FFFFFF", fontSize: 22, fontWeight: "900", lineHeight: 29 }}>
          {activeUnit.title}
        </Text>
        <View style={{ alignItems: "center", paddingVertical: 8 }}>
          <ActionButton label={speechActive ? "朗讀中" : "播放"} onPress={onSpeak} active tone="dark" />
        </View>
        <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
          <Text selectable style={{ color: "#FFFFFF", fontVariant: ["tabular-nums"] }}>
            {speechProgress.elapsedLabel}
          </Text>
          <Text selectable style={{ color: "#FFFFFF", fontWeight: "900", fontVariant: ["tabular-nums"] }}>
            {speechProgress.percent}%
          </Text>
          <Text selectable style={{ color: "#FFFFFF", fontVariant: ["tabular-nums"] }}>
            {speechProgress.totalLabel}
          </Text>
        </View>
        <View style={{ height: 9, borderRadius: 999, backgroundColor: "rgba(255,255,255,0.25)", overflow: "hidden" }}>
          <View style={{ width: `${speechProgress.percent}%`, height: 9, borderRadius: 999, backgroundColor: "#FFFFFF" }} />
        </View>
        <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap" }}>
          <ActionButton label="上一段" onPress={onPrevious} disabled={unitIndex === 0} grow />
          <ActionButton label="停止" onPress={onStop} tone="warn" grow />
          <ActionButton label="下一段" onPress={onNext} disabled={unitIndex >= units.length - 1} grow />
        </View>
      </Panel>

      <Panel>
        <Text selectable style={{ color: COLORS.muted, fontSize: 13, fontWeight: "800" }}>
          本段重點
        </Text>
        <Text selectable style={{ color: COLORS.text, fontSize: 16, fontWeight: "800", lineHeight: 23 }}>
          {extractKeyPoint(activeUnit.speechText)}
        </Text>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
          <ActionButton label="標記已讀" onPress={onMarkRead} grow />
          <ActionButton label="3 題快問" onPress={onQuickQA} grow />
        </View>
      </Panel>

      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        <Metric label="課程段落" value={`${units.length}`} />
        <Metric label="目前" value={`${unitIndex + 1}`} tone="accent" />
        <Metric label="估算秒數" value={`${speechProgress.estimatedDurationSeconds}`} />
      </View>
    </View>
  );
}

function extractKeyPoint(text) {
  const normalized = String(text || "").replace(/\s+/g, " ").trim();
  if (normalized.length <= 72) return normalized;
  return `${normalized.slice(0, 72)}...`;
}
