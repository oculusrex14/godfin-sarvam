import { recordCall } from "@/lib/tracing";
import { randomBytes } from "node:crypto";
import { CallError } from "@/lib/calls";
import { hasSpeechLevel, replyWav } from "./day-4-audio";
import { webSession, type Line } from "./day-4-voice";

export function agentConfig(env: Readonly<Record<string, string | undefined>>) {
  const { SARVAM_ORG_ID: org, SARVAM_WORKSPACE_ID: workspace, SARVAM_AGENT_ID: app,
    SARVAM_AGENT_VERSION: version } = env;
  if (![org, workspace, app].every(s => s && /^[\w-]{1,128}$/.test(s)) ||
    (version && !/^[1-9]\d{0,8}$/.test(version))) {
    throw new CallError("Configure the organisation, workspace and committed Diallo agent on the server.", 503);
  }
  return { org, workspace, app, version };
}

export async function agentUrl(key: string, signal: AbortSignal, config = agentConfig(process.env)) {
  const { org, workspace, app, version } = config;
  const path = `orgs/${org}/workspaces/${workspace}/apps/${app}/url?interaction_type=call`;
  const url = "https://apps.sarvam.ai/api/app-runtime/" + path + (version ? "&version=" + version : "");
  try {
    const start = Date.now();
    const result = await fetch(url, {
      headers: { "X-API-Key": key }, redirect: "error", cache: "no-store",
      signal: AbortSignal.any([signal, AbortSignal.timeout(8000)]),
    });
    recordCall({method:"GET",path:"/api/app-runtime/orgs/{org}/workspaces/{workspace}/apps/{agent}/url",status:result.status,ms:Date.now()-start});
    if (!result.ok) throw new Error();
    const grant: { url?: string; reference_id?: string } = await result.json();
    if (!grant.url || !grant.reference_id || grant.url.includes(key)) throw new Error();
    const endpoint = new URL(grant.url);
    if (endpoint.protocol !== "wss:" || !endpoint.hostname.endsWith(".sarvam.ai") ||
        endpoint.port || endpoint.hash || endpoint.username || endpoint.password) throw new Error();
    // Preserve the provider's signature byte for byte.
    const query = new URLSearchParams({
      user_identifier: "diallo-" + randomBytes(8).toString("hex"), user_identifier_type: "custom",
      input_sample_rate: "16000", output_sample_rate: "16000", interaction_type: "call",
    });
    return grant.url + (endpoint.search ? "&" : "?") + query;
  } catch {
    throw new CallError("Could not open Diallo. Check the workspace key, agent ID and committed version.", 502);
  }
}

export async function fixedTurn(url: string, input: Buffer, signal: AbortSignal) {
  const quiet = Buffer.alloc(640); // 20 ms of 16 kHz PCM16
  let ticker: ReturnType<typeof setInterval> | undefined;
  let offset = 0, greetingEnds = 0, replyBytes = 0;
  let greetingDone = false;
  let heard = false, answered = false, completedAt = 0;
  const lines: Line[] = [];
  const reply: Buffer[] = [];
  const failed = new CallError("No complete spoken exchange was verified. Check Diallo’s greeting and call log before retrying.", 502);
  try {
    const end = await webSession(url, signal, {
      connected(send, finish) {
        greetingEnds = Date.now() + 4500;
        ticker = setInterval(() => {
          if (completedAt && answered && replyBytes && Date.now() - completedAt > 600) return finish();
          if (Date.now() < greetingEnds || offset >= input.length) return send(quiet);
          const frame = Buffer.alloc(quiet.length);
          offset += input.copy(frame, 0, offset, offset + frame.length);
          send(frame);
        }, 20);
      },
      line(line) {
        if (lines.length < 20) lines.push(line);
        if (line.role === "user" && offset > 0) heard = true;
        if (line.role === "bot" && heard && offset >= input.length) answered = true;
      },
      interrupt() {
        reply.length = replyBytes = 0;
        completedAt = 0;
        answered = false;
      },
      audio(chunk, final) {
        if (!offset) {
          if (final) greetingDone = true;
          if (!greetingDone && hasSpeechLevel(Buffer.from(chunk))) {
            greetingEnds = Math.max(greetingEnds, Date.now() + 600);
          }
        } else if (offset >= input.length) {
          // Silence after the final packet should never re-open a completed turn.
          if (completedAt && !final && !hasSpeechLevel(Buffer.from(chunk))) return;
          if (chunk.length) {
            if (replyBytes + chunk.length > 960_000) throw failed;
            reply.push(Buffer.from(chunk));
            replyBytes += chunk.length;
          }
          completedAt = final ? Date.now() : 0;
        }
      },
    });
    const pcm = Buffer.concat(reply);
    if (signal.aborted || end !== "disconnected" || !answered || !completedAt ||
        replyBytes < 8000 || !hasSpeechLevel(pcm)) throw failed;
    return {
      kind: "voice" as const, lines, audio: replyWav(pcm).toString("base64"),
      inputMs: Math.round(input.length / 32), replyMs: Math.round(replyBytes / 32),
      connected: true, completed: true, disconnected: true,
    };
  } catch {
    throw failed;
  } finally {
    clearInterval(ticker);
  }
}
