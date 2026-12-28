import { CallError, provider } from "./calls";
import conversations from "../../examples/day-4/conversations.json";

export type Scene = keyof typeof conversations;
export function scene(value:unknown): Scene {
  if (value === "quote" || value === "invoice") return value;
  throw new CallError("Choose a practice conversation.");
}
export function lineFor(id:Scene, index:unknown) {
  if (typeof index !== "number" || !Number.isInteger(index) || !conversations[id]?.[index]) {
    throw new CallError("Choose one of the recorded lines.");
  }
  const agent = index % 2 === 0;
  return {
    text:conversations[id][index], who:agent ? "Diallo" : id==="invoice" ? "Meera" : "Vendor",
    speaker:agent ? "darshan_kn_customer" : id==="invoice" ? "sahana_kn_customer" : "chetan_kn_conversation",
  };
}

export async function translateLine(key:string, input:string) {
  const result = await provider<{translated_text?:string}>(key,"/translate",{method:"POST", body:JSON.stringify({
    model:"mayura:v1", source_language_code:"kn-IN", target_language_code:"en-IN", input, mode:"formal",
  })});
  if (!result.translated_text?.trim() || result.translated_text.length>950) throw new CallError("Check the original Kannada line.",502);
  return result.translated_text.trim();
}

// Read back one original practice turn. The recording is speech generated from the transcript.
export async function hearLine(key:string, id:Scene, index:unknown) {
  const entry = lineFor(id,index);
  const translation = await translateLine(key,entry.text);
  const result = await provider<{audios?:string[]}>(key,"/text-to-speech",{method:"POST", body:JSON.stringify({
    model:"bulbul:v4-flash",text:entry.text, language_code:"kn-IN", speaker:entry.speaker,
    speech_sample_rate:22050, enable_preprocessing:true, pace:1.02,
  })});
  const audio=result.audios?.[0];
  if (typeof audio!=="string" || audio.length>3_200_000) throw new CallError("No audio for this line.",502);
  const bytes=Buffer.from(audio,"base64");
  if (bytes.length<4000 || bytes.toString("ascii",0,4)!=="RIFF" || bytes.toString("ascii",8,12)!=="WAVE") {
    throw new CallError("No playable recording returned.",502);
  }
  return {who:entry.who, speaker:entry.speaker, translation, audio};
}
