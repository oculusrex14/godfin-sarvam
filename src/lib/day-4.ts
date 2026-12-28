import { createCipheriv, createDecipheriv, createHmac, randomBytes } from "node:crypto";
import { CallError, provider } from "@/lib/calls";
import { approvedAudio, readWave } from "./day-4-audio";
import { recordCall } from "@/lib/tracing";
import { agentUrl, fixedTurn } from "./day-4-session";

export const dubRequest = {
  src_lang: "en-IN", target_langs: ["hi-IN"], export_options: ["audio"],
  num_speakers: 1, voice_cloning: false, voice_id: "ishita", editor_flow: false,
  job_name: "Diallo family review",
} as const;

// An opaque, time-limited receipt works across instances without exposing a job ID.
const receiptKey = (key: string) => createHmac("sha256", key).update("day-4/dub/v1").digest();
const validId = /^[\w-]{1,128}$/;

export function seal(key: string, id: string) {
  if (!validId.test(id)) throw new CallError("Invalid dubbing response.", 502);
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", receiptKey(key), iv);
  const data = cipher.update(`${Date.now() + 1800000}/${id}`);
  return Buffer.concat([iv, data, cipher.final(), cipher.getAuthTag()]).toString("base64url");
}

export function openReceipt(key: string, value: unknown) {
  try {
    if (typeof value !== "string" || !/^[\w-]{56,256}$/.test(value)) throw new Error();
    const bytes = Buffer.from(value, "base64url");
    const cipher = createDecipheriv("aes-256-gcm", receiptKey(key), bytes.subarray(0, 12));
    cipher.setAuthTag(bytes.subarray(-16));
    const data = Buffer.concat([cipher.update(bytes.subarray(12, -16)), cipher.final()]);
    const [expiry, id] = data.toString().split("/");
    if (Number(expiry) > Date.now() && validId.test(id)) return id;
  } catch { /* Never include the receipt or the provider's response in an error. */ }
  throw new CallError("This status link is invalid or expired. Check Content Studio before starting another dub.", 410);
}

export function storageUrl(candidate: string) {
  const url = URL.parse(candidate);
  if (!url || url.protocol !== "https:" || url.port || url.hash || url.username || url.password ||
      !url.search || !((url.hostname === "saas-prod-studio-app.s3.amazonaws.com" && url.searchParams.has("X-Amz-Signature")) ||
      (url.hostname === "api.sarvam.ai" && url.pathname.startsWith("/dubbing/")) ||
      /^[a-z0-9]{3,24}\.blob\.core\.windows\.net$/.test(url.hostname))) {
    throw new CallError("Unrecognised Content Studio storage link.", 502);
  }
  return url;
}

async function transfer(link: string, signal: AbortSignal, body?: Buffer) {
  try {
    const start = Date.now();
    const destination = storageUrl(link);
    const headers = new Headers({"Content-Type":"audio/wav"});
    if (destination.hostname.endsWith(".blob.core.windows.net")) headers.set("x-ms-blob-type", "BlockBlob");
    const result = await fetch(destination, {
      cache: "no-store", redirect: "error", credentials: "omit",
      signal: AbortSignal.any([signal, AbortSignal.timeout(15000)]),
      ...(body && {
        method: "PUT", body: new Uint8Array(body),
        headers,
      }),
    });
    recordCall({method:body ? "PUT" : "GET", path:body ? "/{signed-upload}" : "/{signed-export}", status:result.status, ms:Date.now()-start});
    if (result.ok) return result;
  } catch { /* Signed URLs must not appear in logs or errors. */ }
  throw new CallError(body ? "Could not upload the English memo." : "Could not retrieve the Hindi export.", 502);
}

export async function startDub(key: string, wav: Buffer, signal: AbortSignal) {
  const { data } = await provider<{ data: { job_id: string; upload_url: string } }>(key, "/dubbing/jobs", {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(dubRequest),
  });
  if (!data?.job_id || !data.upload_url) throw new CallError("Content Studio did not issue an upload.", 502);
  const receipt = seal(key, data.job_id);
  await transfer(data.upload_url, signal, wav);
  if (signal.aborted) throw new CallError("Upload stopped.");
  await provider(key, `/dubbing/jobs/${data.job_id}/start`, { method: "POST" });
  return { kind: "pending" as const, receipt, stage: "queued" };
}

type Export = {
  target_language: string; export_type: string; status: string; is_stale?: boolean; download_url?: string;
};

async function progress(key: string, receipt: unknown, signal: AbortSignal) {
  const path = "/dubbing/jobs/" + openReceipt(key, receipt);
  const { data } = await provider<{ data: { status: string } }>(key, path + "/live-status");
  if (["queued", "processing", "in_progress", "not_started"].includes(data.status)) {
    return { kind: "pending" as const, stage: data.status === "queued" ? "queued" : "dubbing" };
  }
  const failed = { kind: "failed" as const };
  if (!["completed", "partial_failure"].includes(data.status)) return failed;
  const exports = await provider<{ data: { exports: Export[] } }>(key, path + "/export-status");
  const track = exports.data.exports.find(e =>
    e.target_language === "hi-IN" && e.export_type === "audio" && !e.is_stale);
  if (track?.status === "failed" || track?.status === "deleted") return failed;
  if (track?.status !== "completed" || !track.download_url) {
    return { kind: "pending" as const, stage: "exporting" };
  }
  const response = await transfer(track.download_url, signal);
  const reader = response.body?.getReader();
  if (!reader) throw new CallError("Empty Hindi export.", 502);
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    if ((size += value.length) > 3_000_000) {
      await reader.cancel();
      throw new CallError("Hindi export exceeds the playback limit.", 502);
    }
    chunks.push(value);
  }
  const wav = Buffer.concat(chunks);
  const { seconds } = readWave(wav, false);
  return { kind: "dub" as const, language: "hi-IN", durationMs: Math.round(seconds * 1000),
    audio: wav.toString("base64") };
}

export async function dayFour(key: string, body: Record<string, unknown>, signal: AbortSignal) {
  const { action } = body;
  const fields = ["live", "consent", "action"];
  if (action === "progress") fields.push("receipt");
  if (body.live !== true || body.consent !== true || Object.keys(body).some(s => !fields.includes(s))) {
    throw new CallError("Only the approved Day 4 inputs are accepted.");
  }
  if (action === "progress") return progress(key, body.receipt, signal);
  const voiceKey = process.env.SARVAM_VOICE_API_KEY?.trim();
  if ((action === "connect" || action === "turn") && !voiceKey) {
    throw new CallError("Set a Voice Agents key from Settings → API Key in the Voice Agents workspace.", 503);
  }
  if (action === "connect") return { kind: "connect" as const, url: await agentUrl(voiceKey!, signal) };
  if (action !== "turn" && action !== "dub") throw new CallError("Choose a Day 4 action.");
  const { wav, pcm } = await approvedAudio(action);
  if (action === "dub") return startDub(key, wav, signal);
  return fixedTurn(await agentUrl(voiceKey!, signal), pcm, signal);
}
