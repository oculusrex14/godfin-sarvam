import { tracedFetch } from "./tracing";
import { getSarvamDemoSettings } from "./sarvam-demo-server";
import { enforceSarvamDemoLimits } from "./sarvam-demo-guard";

export class CallError extends Error {
  constructor(message: string, readonly status = 422) { super(message); }
}

// A server key never appears in the client bundle, the transcript or a proof file.
export async function approvedBody(request: Request) {
  const type = request.headers.get("content-type")?.split(";")[0].trim();
  if (type !== "application/json") throw new CallError("Expected a JSON request.", 415);
  const max = 8192;
  if (Number(request.headers.get("content-length")) > max) throw new CallError("Request too large.", 413);
  const raw = await request.text();
  if (Buffer.byteLength(raw) > max) throw new CallError("Request too large.", 413);
  const body: Record<string, unknown> | null = await Promise.resolve()
    .then(() => JSON.parse(raw)).catch(() => null);
  if (!body || Array.isArray(body) || typeof body !== "object") throw new CallError("Invalid selection.", 400);
  if (body.live !== true || body.consent !== true) throw new CallError("Please approve the example data first.", 403);
  const { ready, apiKey } = getSarvamDemoSettings();
  if (!ready || !apiKey) throw new CallError("Enable the local server and configure your own Sarvam key.", 503);
  if (await enforceSarvamDemoLimits(request, "review")) throw new CallError("Local call limit reached. Try again later.", 429);
  return { key: apiKey, body };
}

export function failure(error: unknown) {
  const safe = error instanceof CallError;
  return Response.json({ error: safe ? error.message : "The call did not finish. No result was substituted." },
    { status: safe ? error.status : 502 });
}

export async function provider<T>(key: string, path: string, init: RequestInit = {}): Promise<T> {
  if (!/^\/[a-zA-Z0-9]/.test(path) || path.includes("..") || path.includes("\\")) {
    throw new CallError("Invalid provider path.", 400);
  }
  const headers = new Headers(init.headers);
  headers.set("api-subscription-key", key);
  if (typeof init.body === "string") headers.set("content-type", "application/json");
  const start = Date.now();
  const response = await tracedFetch("https://api.sarvam.ai" + path, {
    ...init, headers, cache: "no-store", redirect: "error", signal: init.signal ?? AbortSignal.timeout(60_000),
  });
  if (!response.ok) {
    await response.body?.cancel();
    throw new CallError("Sarvam returned HTTP " + response.status + " after " + (Date.now() - start) + " ms.", 502);
  }
  return await response.json() as T;
}

type Completion = {
  model?: string;
  choices?: {message?: {content?: string}}[];
  usage?: {prompt_tokens?: number;completion_tokens?: number};
};
export async function chat(key: string, model: "sarvam-105b" | "sarvam-105b-conversations" | "gemma4",
  messages: unknown[], limit = 420) {
  const reply = await provider<Completion>(key, "/v2/chat/completions", {
    method: "POST",
    body: JSON.stringify({
      model, messages, max_tokens: limit, temperature: 0,
      ...(model === "sarvam-105b" ? { reasoning_effort: "none" } : {}),
    }),
  });
  const text = reply.choices?.[0]?.message?.content?.trim();
  if (!text) throw new CallError("The model returned no answer. Nothing was applied.", 502);
  return { text, model: reply.model || model, usage: {
    input: reply.usage?.prompt_tokens || 0, output: reply.usage?.completion_tokens || 0,
  }};
}
