import { CallError } from "./calls";
import { agentConfig } from "./day-4-session";
import { safeLine } from "./day-4-voice";

type Settings = Readonly<Record<string, string | undefined>>;

// This web rehearsal has its own prompt and version. Never fall back to the family agent.
export function practiceSettings(env: Settings) {
  const key = env.SARVAM_VOICE_API_KEY?.trim();
  if (!key || !env.SARVAM_PRACTICE_AGENT_ID || !env.SARVAM_PRACTICE_AGENT_VERSION ||
      env.SARVAM_PRACTICE_AGENT_ID === env.SARVAM_AGENT_ID) {
    throw new CallError("Configure a separate Kannada practice agent and a committed version.", 503);
  }
  return { key, config: agentConfig({
    SARVAM_ORG_ID: env.SARVAM_ORG_ID, SARVAM_WORKSPACE_ID: env.SARVAM_WORKSPACE_ID,
    SARVAM_AGENT_ID: env.SARVAM_PRACTICE_AGENT_ID, SARVAM_AGENT_VERSION: env.SARVAM_PRACTICE_AGENT_VERSION,
  }) };
}

export function localPractice(request: Request) {
  const url = new URL(request.url);
  const origin = request.headers.get("origin");
  // Next may represent a 127.0.0.1 request internally as localhost.
  // Check the actual Host against the browser's Origin and require both hosts to be loopback.
  const host = request.headers.get("host") ?? url.host;
  if (process.env.VERCEL || !["localhost", "127.0.0.1", "[::1]"].includes(url.hostname) ||
      !/^(?:localhost|127\.0\.0\.1|\[::1\])(?::\d{1,5})?$/.test(host) ||
      (origin && origin !== "http://" + host && origin !== "https://" + host)) {
    throw new CallError("Run this rehearsal on your own computer.", 403);
  }
}

export function practiceLine(value: unknown) {
  if (typeof value !== "string" || !/[\u0c80-\u0cff]/.test(value) || value.length > 500 ||
      safeLine(value) !== value || /[@:/<>\[\]{}]|\d{6,}|[೦-೯]{6,}/u.test(value)) {
    throw new CallError("Translation skipped. Please use a short Kannada practice line without personal details.");
  }
  return value;
}
