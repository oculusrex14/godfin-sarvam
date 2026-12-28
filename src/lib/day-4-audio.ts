import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { CallError } from "@/lib/calls";

// Pin the consented recordings. Never accept media or a path from a request.
const inputs = {
  household: ["family-source.wav", "12cb18a817bb931c708fed2cccf218da51b5291a092fec529f1c4567c5756b3a"],
  turn: ["day-4-question.wav", "40884328eacbb7931fa590826c08120b8ea4861b59a8164d15238769169ba05e"],
  dub: ["day-4-recap.wav", "29f82977e2ab05fa189f8b8e547069f26a3a4b17f74d22a4dd8880693a9d6fd5"],
} as const;

export async function approvedAudio(action: keyof typeof inputs) {
  const [file, digest] = inputs[action];
  const wav = await readFile(join(process.cwd(), "public", file)).catch(() => null);
  if (!wav || createHash("sha256").update(wav).digest("hex") !== digest) {
    throw new CallError(`Restore the approved ${file} before running this step.`, 503);
  }
  return { wav, pcm: readWave(wav).pcm };
}

export function readWave(wav: Buffer, source = true) {
  const bad = new CallError(source
    ? "Supply the English memo as 1–15 seconds of audible mono PCM16 WAV."
    : "The Hindi export did not contain usable WAV audio.", source ? 422 : 502);
  if (wav.toString("ascii", 0, 4) !== "RIFF" || wav.toString("ascii", 8, 12) !== "WAVE") throw bad;
  let rate = 0, align = 0, pcm: Buffer | undefined;
  for (let i = 12; i + 8 <= wav.length;) {
    const name = wav.toString("ascii", i, i + 4);
    const length = wav.readUInt32LE(i + 4);
    i += 8;
    if (i + length > wav.length) throw bad;
    if (name === "fmt ") {
      if (length < 16 || rate) throw bad;
      const format = wav.readUInt16LE(i);
      const channels = wav.readUInt16LE(i + 2);
      rate = wav.readUInt32LE(i + 4);
      align = wav.readUInt16LE(i + 12);
      const bits = wav.readUInt16LE(i + 14);
      if (rate < 8000 || rate > 48000 || ![1, 2].includes(channels) || align !== channels * bits / 8 ||
        ![16, 24, 32].includes(bits) || ![1, 3, 65534].includes(format) ||
        (source && (format !== 1 || channels !== 1 || bits !== 16 || rate !== 16000))) throw bad;
    } else if (name === "data") {
      if (pcm) throw bad;
      pcm = wav.subarray(i, i + length);
    }
    i += length + length % 2;
  }
  if (!pcm || !rate || pcm.length % align) throw bad;
  const seconds = pcm.length / (rate * align);
  if (seconds < (source ? 1 : 0.25) || seconds > (source ? 15 : 45)) throw bad;
  if (!pcm.some(n => n !== 0)) throw bad;
  if (source && !hasSpeechLevel(pcm)) throw bad;
  return { pcm, rate, seconds };
}

export function hasSpeechLevel(pcm: Buffer) {
  let count = 0;
  for (let i = 0; i + 1 < pcm.length; i += 2) {
    if (Math.abs(pcm.readInt16LE(i)) > 300 && ++count > 320) return true;
  }
  return false;
}

export function replyWav(pcm: Buffer) {
  const h = Buffer.alloc(44);
  h.write("RIFF");
  h.writeUInt32LE(36 + pcm.length, 4);
  h.write("WAVEfmt ", 8);
  h.writeUInt32LE(16, 16);
  h.writeUInt16LE(1, 20);
  h.writeUInt16LE(1, 22);
  h.writeUInt32LE(16000, 24);
  h.writeUInt32LE(32000, 28);
  h.writeUInt16LE(2, 32);
  h.writeUInt16LE(16, 34);
  h.write("data", 36);
  h.writeUInt32LE(pcm.length, 40);
  return Buffer.concat([h, pcm]);
}
