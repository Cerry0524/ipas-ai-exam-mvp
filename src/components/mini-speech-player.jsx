import { Text, View } from "react-native";

import { ActionButton, COLORS, ProgressBar } from "./ui";

export function MiniSpeechPlayer({ active, title, progress, onStop, onOpen }) {
  if (!active) return null;

  return (
    <View
      style={{
        borderRadius: 8,
        borderWidth: 1,
        borderColor: COLORS.accent,
        backgroundColor: COLORS.accentSoft,
        padding: 12,
        gap: 9,
      }}
    >
      <View style={{ flexDirection: "row", justifyContent: "space-between", gap: 12 }}>
        <View style={{ flex: 1, gap: 3 }}>
          <Text selectable style={{ color: COLORS.accentDark, fontWeight: "900" }}>
            正在朗讀
          </Text>
          <Text selectable numberOfLines={1} style={{ color: COLORS.text }}>
            {title}
          </Text>
        </View>
        <Text selectable style={{ color: COLORS.accentDark, fontWeight: "900", fontVariant: ["tabular-nums"] }}>
          {progress.percent}%
        </Text>
      </View>
      <ProgressBar percent={progress.percent} />
      <View style={{ flexDirection: "row", gap: 8 }}>
        <ActionButton label="回聽課" onPress={onOpen} grow />
        <ActionButton label="停止" onPress={onStop} tone="warn" grow />
      </View>
    </View>
  );
}
