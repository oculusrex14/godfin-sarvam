import { CallError, provider } from "./calls";
import questions from "../../examples/day-2/answers.json";

type Dictation = {
  model?: string; text?: string; transcript?: string; degraded?: unknown;
  usage?: { audio_duration_s?: number };
};
export function checkQuestion(clip: Dictation) {
  const target = questions.find(q => q.id === "save-more");
  const normal = (s: string) => s.toLowerCase().replace(/[,.?!]/g, "").replace(/\s+/g, " ").trim();
  if (!target || !clip || !/^dictate-v1(?:-\d{4}-\d{2}-\d{2})?$/.test(clip.model ?? "") ||
      clip.degraded !== null || typeof clip.text !== "string" || typeof clip.transcript !== "string" ||
      !clip.transcript.trim() || clip.transcript.length > 240 || clip.text.length > 160 ||
      !clip.usage?.audio_duration_s || !(clip.usage.audio_duration_s > 0 && clip.usage.audio_duration_s < 7) ||
      normal(clip.text) !== normal(target.question)) {
    throw new CallError("The cleaned question does not match the recording. Review the wording before asking Advisor.", 502);
  }
  return { raw: clip.transcript, clean: clip.text, model: clip.model, seconds: clip.usage.audio_duration_s,
    questionId: target.id };
}

// This route can use only the short, bundled example. No microphone or uploaded data.
export async function dictateQuestion(key: string, bytes: Uint8Array) {
  const form = new FormData();
  form.set("file", new Blob([new Uint8Array(bytes)], { type: "audio/wav" }), "advisor-question.wav");
  form.set("model", "dictate-v1");
  form.set("language_code", "en-IN");
  form.set("mode", "transcribe");
  form.set("style", JSON.stringify({ preset: "clean" }));
  return checkQuestion(await provider<Dictation>(key, "/v2/dictate", { method: "POST", body: form }));
}
