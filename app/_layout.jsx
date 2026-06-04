import { Stack } from "expo-router";

export default function RootLayout() {
  return (
    <Stack
      screenOptions={{
        headerLargeTitle: true,
        headerShadowVisible: false,
        contentStyle: { backgroundColor: "#F7F2E8" },
      }}
    >
      <Stack.Screen name="index" options={{ title: "iPAS AI 初級備考" }} />
    </Stack>
  );
}
