import * as Speech from "expo-speech";

export async function speakLessonBlock(text, onDone) {
  await Speech.stop();
  Speech.speak(text, {
    language: "zh-TW",
    rate: 0.92,
    pitch: 1,
    onDone,
    onStopped: onDone,
  });
}

export function stopSpeech() {
  return Speech.stop();
}
