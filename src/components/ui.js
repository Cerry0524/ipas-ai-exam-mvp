import { Pressable, Text, View } from "react-native";

export const COLORS = {
  background: "#F6F1E7",
  surface: "#FFFFFF",
  text: "#24211C",
  muted: "#746F66",
  line: "#DDD5C8",
  accent: "#216E5A",
  accentDark: "#164D42",
  accentSoft: "#DDEFE7",
  warn: "#B8553C",
  warnSoft: "#F7E2D9",
  inkSoft: "#F3EFE6",
  coolSoft: "#EEF2F6",
};

export function Panel({ children, style }) {
  return (
    <View
      style={[
        {
          backgroundColor: COLORS.surface,
          borderRadius: 8,
          borderWidth: 1,
          borderColor: COLORS.line,
          padding: 14,
          gap: 12,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}

export function SectionTitle({ title, subtitle }) {
  return (
    <View style={{ gap: 5 }}>
      <Text selectable style={{ color: COLORS.text, fontSize: 22, fontWeight: "900", lineHeight: 28 }}>
        {title}
      </Text>
      {subtitle ? (
        <Text selectable style={{ color: COLORS.muted, lineHeight: 20 }}>
          {subtitle}
        </Text>
      ) : null}
    </View>
  );
}

export function ActionButton({ label, onPress, disabled = false, active = false, tone = "accent", grow = false }) {
  const color = tone === "warn" ? COLORS.warn : tone === "dark" ? COLORS.text : COLORS.accent;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={disabled ? undefined : onPress}
      style={{
        flexGrow: grow ? 1 : 0,
        minHeight: 46,
        paddingHorizontal: 14,
        paddingVertical: 11,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: disabled ? COLORS.line : color,
        backgroundColor: active ? color : disabled ? COLORS.inkSoft : COLORS.surface,
        justifyContent: "center",
        alignItems: "center",
        opacity: disabled ? 0.55 : 1,
      }}
    >
      <Text selectable style={{ color: active ? "#FFFFFF" : disabled ? COLORS.muted : color, fontWeight: "900" }}>
        {label}
      </Text>
    </Pressable>
  );
}

export function Metric({ label, value, tone = "neutral" }) {
  const backgroundColor = tone === "accent" ? COLORS.accentSoft : tone === "warn" ? COLORS.warnSoft : COLORS.inkSoft;
  return (
    <View style={{ minWidth: 92, flexGrow: 1, backgroundColor, borderRadius: 8, padding: 10, gap: 4 }}>
      <Text selectable style={{ color: COLORS.muted, fontSize: 12 }}>
        {label}
      </Text>
      <Text selectable style={{ color: COLORS.text, fontSize: 20, fontWeight: "900", fontVariant: ["tabular-nums"] }}>
        {value}
      </Text>
    </View>
  );
}

export function ProgressBar({ percent, color = COLORS.accent }) {
  const safePercent = Math.max(0, Math.min(100, Math.round(percent || 0)));
  return (
    <View style={{ height: 9, borderRadius: 999, backgroundColor: COLORS.line, overflow: "hidden" }}>
      <View style={{ width: `${safePercent}%`, height: 9, borderRadius: 999, backgroundColor: color }} />
    </View>
  );
}

export function BottomTabs({ tabs, value, onChange }) {
  return (
    <View
      style={{
        flexDirection: "row",
        gap: 8,
        padding: 7,
        borderRadius: 8,
        backgroundColor: COLORS.text,
      }}
    >
      {tabs.map((tab) => {
        const selected = tab.id === value;
        return (
          <Pressable
            accessibilityRole="button"
            key={tab.id}
            onPress={() => onChange(tab.id)}
            style={{
              flex: 1,
              minHeight: 44,
              borderRadius: 8,
              justifyContent: "center",
              alignItems: "center",
              backgroundColor: selected ? COLORS.surface : "transparent",
            }}
          >
            <Text selectable style={{ color: selected ? COLORS.text : "#FFFFFF", fontWeight: "900" }}>
              {tab.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function SubjectSwitch({ subjects, value, onChange }) {
  return (
    <View style={{ flexDirection: "row", gap: 8 }}>
      {subjects.map((subject) => {
        const selected = subject.code === value;
        return (
          <Pressable
            accessibilityRole="button"
            key={subject.code}
            onPress={() => onChange(subject.code)}
            style={{
              flex: 1,
              minHeight: 44,
              borderRadius: 8,
              borderWidth: 1,
              borderColor: selected ? COLORS.accent : COLORS.line,
              backgroundColor: selected ? COLORS.accent : COLORS.surface,
              justifyContent: "center",
              alignItems: "center",
              paddingHorizontal: 10,
            }}
          >
            <Text selectable style={{ color: selected ? "#FFFFFF" : COLORS.text, fontWeight: "900" }}>
              {subject.shortName}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function SmallPill({ label, tone = "neutral" }) {
  const backgroundColor = tone === "warn" ? COLORS.warnSoft : tone === "accent" ? COLORS.accentSoft : COLORS.inkSoft;
  const color = tone === "warn" ? COLORS.warn : tone === "accent" ? COLORS.accent : COLORS.muted;
  return (
    <View style={{ borderRadius: 999, backgroundColor, paddingHorizontal: 10, paddingVertical: 5 }}>
      <Text selectable style={{ color, fontSize: 12, fontWeight: "900" }}>
        {label}
      </Text>
    </View>
  );
}
