import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { CallError, provider } from "./calls";
import original from "../../examples/day-4/conversations.json";

// The owner and both people they speak to are fictional. Only these fixed lines
// and our own approved actor clip can leave this local example.
const scripts = {
  hello: "ನಮಸ್ಕಾರ. ನಾನು ಗಾಡ್‌ಫಿನ್‌ನ ಎಐ ಸಹಾಯಕ ಡಯಾಲೋ. ನಿಮ್ಮ ಜೊತೆ ಮಾತಾಡಬಹುದಾ? ಈ ಮಾತುಕತೆಯನ್ನು ಬರೆದಿಟ್ಟುಕೊಳ್ಳಬಹುದಾ?",
  bill: "ಮೀರಾ, ಹತ್ತು ಸಾವಿರ ರೂಪಾಯಿಯ ಬಿಲ್ ನಿಮಗೆ ಸಿಕ್ಕಿದೆಯಾ? ಬಾಕಿ ಹಣ ಯಾವಾಗ ಕಳಿಸಬಹುದು?",
  wait: "ಸರಿ ಮೀರಾ, ಧನ್ಯವಾದಗಳು. ಐದು ಸಾವಿರ ರೂಪಾಯಿ ಬಂದಿದೆಯೇ ಎಂದು ಪರಿಶೀಲಿಸುತ್ತೇನೆ. ಈಗ ಮತ್ತೆ ಹಣ ಕಳಿಸಬೇಡಿ.",
  boxes: original.quote[2],
  sauda: original.quote[4],
  thanks: original.quote[6],
  again: "ನಮಸ್ಕಾರ. ನಾನು ಗಾಡ್‌ಫಿನ್‌ನ ಎಐ ಸಹಾಯಕ ಡಯಾಲೋ. ಮತ್ತೊಮ್ಮೆ ಮಾತನಾಡಲು ಮತ್ತು ಮಾತುಕತೆಯನ್ನು ಬರೆದಿಡಲು ನಿಮ್ಮ ಅನುಮತಿ ಇದೆಯಾ?",
  yes: "ಹೌದು, ನಾನು ಮೀರಾ. ಹೇಳಿ, ಬರೆದಿಟ್ಟುಕೊಳ್ಳಿ.",
  reference: "ಮೀರಾ, ನಮ್ಮ ಖಾತೆಗೆ ಇನ್ನೂ ಐದು ಸಾವಿರ ರೂಪಾಯಿ ಬಂದಿಲ್ಲ. ದಯವಿಟ್ಟು ಆ ಪಾವತಿಯ ರೆಫರೆನ್ಸ್ ನಂಬರ್ ಕಳಿಸುತ್ತೀರಾ?",
  response: "ಸರಿ, ನಾನು ಬ್ಯಾಂಕ್‌ನಲ್ಲಿ ವಿಚಾರಿಸಿ ರೆಫರೆನ್ಸ್ ನಂಬರ್ ಕಳಿಸುತ್ತೇನೆ.",
  preview: "Hi, I'm Diallo, Godfin's AI assistant. May I ask about the bill?",
} as const;

export async function voiceCopy(key: string, line: unknown) {
  if (typeof line !== "string" || !Object.hasOwn(scripts, line)) {
    throw new CallError("Choose a line from the example.");
  }
  const text = scripts[line as keyof typeof scripts];
  // The customer uses a preset. Diallo alone can use the owner's approved voice.
  const customer = line === "yes" || line === "response";
  let audio: string | undefined;
  if (customer) {
    const answer = await provider<{audios?:string[]}>(key, "/text-to-speech", {
      method: "POST", body: JSON.stringify({ model:"bulbul:v4-flash", speaker:"sahana_kn_customer",
        language_code:"kn-IN", text, speech_sample_rate:22050, enable_preprocessing:true, pace:1.02 }),
    });
    audio = answer.audios?.[0];
  } else {
    const file = await readFile(join(process.cwd(),"public","calls","quote.wav"));
    if (createHash("sha256").update(file).digest("hex") !== "a43b9722d4987a0ba891d81437fecf15ff8b62d208bfcb1aa1b21339f49d9078") {
      throw new CallError("The approved voice clip changed. No audio sent.");
    }
    const body = new FormData();
    body.set("ref_audio",new Blob([new Uint8Array(file)],{type:"audio/wav"}),"owner.wav");
    body.set("language_code",line === "preview" ? "en-IN" : "kn-IN");
    body.set("text",text);
    if (line === "hello" || line === "bill") body.set("pace","1.1");
    body.set("output_audio_codec","wav");
    body.set("speech_sample_rate","22050");
    const out = await provider<{audio_b64?:string}>(key, "/voices/clone", {method:"POST",body});
    audio = out.audio_b64;
  }
  if (!audio || typeof audio !== "string" || audio.length > 2400000) throw new CallError("No voice returned.",502);
  const wav = Buffer.from(audio,"base64");
  if (wav.length < 4000 || wav.toString("ascii",0,4)!=="RIFF" || wav.toString("ascii",8,12)!=="WAVE") {
    throw new CallError("Voice response was not a playable WAV.",502);
  }
  return { who: customer ? "Meera" : "Diallo", text, audio, contacted:false };
}
