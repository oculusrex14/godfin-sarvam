import { tracedFetch } from "./tracing";
import { products } from "./products";
import { NextResponse } from "next/server";

import {
  DOCUMENT_POLL_MS,
  DOCUMENT_POLL_TIMEOUT_MS,
  MAX_AUDIO_BYTES,
  MAX_DOCUMENT_BYTES,
  MAX_DOCUMENT_POLLS,
  MAX_JSON_BYTES,
  SARVAM_DEMO_LANGUAGES,
  SarvamDemoError,
  documentSchema,
  narrationFromRequest,
  normalizeExtraction,
  numbersPreserved,
  renderNarrationTemplate,
  validateSarvamBaseUrl,
  validatedLanguage,
  validationError,
  voiceForLanguage,
  type ExtractedInvoiceFields,
} from "./sarvam-demo-core";

const DEFAULT_BASE_URL = "https://api.sarvam.ai";
const UPSTREAM_TIMEOUT_MS = 55_000;

export type SarvamDemoSettings = {
  enabled: boolean;
  configured: boolean;
  ready: boolean;
  mode: "off" | "unconfigured" | "live";
  apiKey: string | null;
  baseUrl: string | null;
  configurationError: string | null;
};

export function getSarvamDemoSettings(): SarvamDemoSettings {
  const enabled = process.env.SARVAM_DEMO_ENABLED === "true";
  const rawKey = enabled ? (process.env.SARVAM_API_KEY || "").trim() : "";
  const apiKey =
    rawKey && !rawKey.includes("\n") && !rawKey.includes("\r")
      ? rawKey
      : "";
  let baseUrl: string | null = null;
  let configurationError: string | null = null;
  try {
    const configuredBase = validateSarvamBaseUrl(
      (process.env.SARVAM_BASE_URL || "").trim() || DEFAULT_BASE_URL,
    );
    if (configuredBase !== DEFAULT_BASE_URL) throw Error("Use https://api.sarvam.ai for the local integration.");
    baseUrl = DEFAULT_BASE_URL;
  } catch (error) {
    configurationError =
      error instanceof Error
        ? error.message
        : "The Sarvam service address is invalid.";
  }
  const configured = Boolean(apiKey);
  const ready = Boolean(enabled && configured && baseUrl);
  const mode: SarvamDemoSettings["mode"] = !enabled
    ? "off"
    : !ready
      ? "unconfigured"
      : "live";
  return {
    enabled,
    configured,
    ready,
    mode,
    apiKey: configured ? apiKey : null,
    baseUrl,
    configurationError,
  };
}

export function demoStatusPayload() {
  const settings = getSarvamDemoSettings();
  return {
    provider: "sarvam",
    enabled: settings.enabled,
    configured: settings.configured,
    ready: settings.ready,
    capabilities: Object.fromEntries(products.map(p => [p.capability, true])),
    products: products.map(p => ({ ...p, receipt: "examples/day-" + p.day + "/verified.json" })),
    models: {
      document_ai: "sarvam-vision-v1",
      speech_to_text: "saaras:v4",
      text_to_speech: "bulbul:v4-flash",
      translation: "mayura:v1",
      advisor: "sarvam-105b",
      companion: "sarvam-105b-conversations",
      renewal_vision: "gemma4",
      dictation: "dictate-v1",
      duplicate_check: "sarvam-prism",
    },
    languages: SARVAM_DEMO_LANGUAGES,
    limits: {
      document_bytes: MAX_DOCUMENT_BYTES,
      audio_bytes: MAX_AUDIO_BYTES,
    },
    edge: {
      requested_access: true,
      note: "GODFIN has requested access to evaluate Sarvam Edge for its desktop app.",
    },
    configuration_error: settings.configurationError,
  };
}

function unavailable(message: string) {
  return new SarvamDemoError(502, "SARVAM_UNAVAILABLE", message, true);
}

function upstreamError(status?: number): SarvamDemoError {
  if (status === 401 || status === 403) {
    return new SarvamDemoError(
      502,
      "SARVAM_AUTH_FAILED",
      "Sarvam rejected the configured API key.",
    );
  }
  if (status === 402 || status === 429) {
    return new SarvamDemoError(
      429,
      "SARVAM_RATE_OR_QUOTA_LIMITED",
      "Sarvam rate or credit limits were reached. Try again shortly.",
      true,
    );
  }
  if (status === 400 || status === 422) {
    return new SarvamDemoError(
      422,
      "SARVAM_REJECTED_REQUEST",
      "Sarvam could not read one of the supplied fields or files.",
    );
  }
  return unavailable("Sarvam could not complete the request. Try again.");
}

export function demoErrorResponse(error: unknown): NextResponse {
  if (error instanceof SarvamDemoError) {
    return NextResponse.json(
      {
        error: {
          code: error.code,
          message: error.message,
          retriable: error.retriable,
        },
      },
      {
        status: error.status,
        headers: { "Cache-Control": "no-store" },
      },
    );
  }
  return NextResponse.json(
    {
      error: {
        code: "SARVAM_DEMO_FAILED",
        message: "The demo could not complete that request. Try again.",
        retriable: true,
      },
    },
    { status: 500, headers: { "Cache-Control": "no-store" } },
  );
}

function requireConfiguration(settings: SarvamDemoSettings): {
  apiKey: string;
  baseUrl: string;
} {
  if (!settings.enabled) {
    throw new SarvamDemoError(
      503,
      "SARVAM_DISABLED",
      "The hosted Sarvam demo is disabled.",
    );
  }
  if (!settings.configured) {
    throw new SarvamDemoError(
      503,
      "SARVAM_NOT_CONFIGURED",
      "The hosted Sarvam demo is not configured on this deployment yet.",
    );
  }
  if (!settings.baseUrl || !settings.apiKey) {
    throw new SarvamDemoError(
      503,
      "SARVAM_CONFIG_INVALID",
      settings.configurationError ||
        "The Sarvam service configuration is invalid.",
    );
  }
  return { apiKey: settings.apiKey, baseUrl: settings.baseUrl };
}

function subscriptionHeaders(apiKey: string): Headers {
  const headers = new Headers();
  headers.set("api-subscription-key", apiKey);
  return headers;
}

async function sarvamFetch(
  settings: SarvamDemoSettings,
  path: string,
  init: RequestInit,
): Promise<Response> {
  const { apiKey, baseUrl } = requireConfiguration(settings);
  const headers = subscriptionHeaders(apiKey);
  headers.set("Accept-Encoding", "identity");
  for (const [key, value] of new Headers(init.headers || {}).entries()) {
    headers.set(key, value);
  }
  try {
    return await tracedFetch(baseUrl + path, {
      ...init,
      headers,
      redirect: "manual",
      cache: "no-store",
      signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
    });
  } catch {
    throw unavailable("Sarvam could not be reached. Try again shortly.");
  }
}

async function boundedJson(
  response: Response,
  limit = MAX_JSON_BYTES,
): Promise<unknown> {
  if (!response.ok) throw upstreamError(response.status);
  const declared = Number(response.headers.get("content-length") || "0");
  if (Number.isFinite(declared) && declared > limit) {
    throw unavailable("The Sarvam response exceeded the safe size limit.");
  }
  const buffer = await response.arrayBuffer();
  if (buffer.byteLength > limit) {
    throw unavailable("The Sarvam response exceeded the safe size limit.");
  }
  try {
    return JSON.parse(new TextDecoder().decode(buffer));
  } catch {
    throw unavailable("Sarvam returned an unreadable response.");
  }
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function sleep(milliseconds: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

function safeFilename(raw: string): string {
  const name = raw
    .split(/[\\/]/)
    .pop()
    ?.replace(/[\u0000-\u001f\u007f]/g, "")
    .slice(0, 140)
    .trim();
  return name || "upload";
}

export async function extractInvoiceDocument(options: {
  filename: string;
  mime: string;
  bytes: Uint8Array;
  language: string;
  mode: string;
}) {
  const settings = getSarvamDemoSettings();
  requireConfiguration(settings);
  const language = validatedLanguage(options.language, true);
  if (!["basic", "advanced"].includes(options.mode)) {
    throw validationError("Document AI mode must be basic or advanced.");
  }
  const form = new FormData();
  const copy = options.bytes.slice().buffer as ArrayBuffer;
  form.append(
    "file",
    new Blob([copy], { type: options.mime }),
    safeFilename(options.filename),
  );
  form.append("schema", JSON.stringify(documentSchema()));
  form.append("language", language);
  form.append("mode", options.mode);
  form.append("auto_orient", "true");
  const response = await sarvamFetch(settings, "/doc-ai/v1/job/extract", {
    method: "POST",
    headers: { "Idempotency-Key": crypto.randomUUID() },
    body: form,
  });
  const created = asRecord(await boundedJson(response));
  const jobId = created?.job_id;
  if (
    typeof jobId !== "string" ||
    jobId.length === 0 ||
    jobId.length > 200
  ) {
    throw unavailable("Sarvam Document AI did not return a job ID.");
  }
  let status =
    typeof created?.status === "string" ? created.status : "pending";
  const started = Date.now();
  let polls = 0;
  while (
    !["completed", "partially_completed", "failed", "rejected"].includes(
      status,
    )
  ) {
    if (
      polls >= MAX_DOCUMENT_POLLS ||
      Date.now() - started > DOCUMENT_POLL_TIMEOUT_MS
    ) {
      throw unavailable(
        "Sarvam Document AI took too long to read this document. Try again.",
      );
    }
    await sleep(DOCUMENT_POLL_MS);
    polls += 1;
    const statusResponse = await sarvamFetch(
      settings,
      "/doc-ai/v1/job/" + encodeURIComponent(jobId) + "/status",
      { method: "GET" },
    );
    const body = asRecord(await boundedJson(statusResponse));
    status =
      typeof body?.status === "string" ? body.status : "pending";
  }
  if (!["completed", "partially_completed"].includes(status)) {
    throw unavailable(
      "Sarvam Document AI could not finish reading this document.",
    );
  }
  const resultsResponse = await sarvamFetch(
    settings,
    "/doc-ai/v1/job/" + encodeURIComponent(jobId) + "/results",
    { method: "GET" },
  );
  const results = await boundedJson(resultsResponse);
  return { job_id: jobId, status, results };
}

export function normalizeScannedDocument(results: unknown): {
  fields: ExtractedInvoiceFields;
  annotations: unknown;
  usage: unknown;
} {
  const normalized = normalizeExtraction(results);
  if (!normalized) {
    throw unavailable(
      "Sarvam returned a result without structured fields. Enter them manually.",
    );
  }
  if (JSON.stringify(normalized).length > 300_000) {
    throw unavailable(
      "The extraction detail was too large to review safely. Enter the fields manually.",
    );
  }
  return normalized;
}

export async function transcribeAudio(options: {
  filename: string;
  mime: string;
  bytes: Uint8Array;
  languageCode: string | null;
}) {
  const settings = getSarvamDemoSettings();
  requireConfiguration(settings);
  if (
    options.bytes.length === 0 ||
    options.bytes.length > MAX_AUDIO_BYTES
  ) {
    throw validationError(
      "The recording must be non-empty and no larger than 4 MB.",
    );
  }
  const form = new FormData();
  form.append(
    "file",
    new Blob([options.bytes.slice().buffer as ArrayBuffer], {
      type: options.mime,
    }),
    safeFilename(options.filename),
  );
  if (options.languageCode) {
    form.append(
      "language_code",
      validatedLanguage(options.languageCode),
    );
  }
  form.append("model", "saaras:v4");
  form.append("mode", "transcribe");
  const response = await sarvamFetch(settings, "/speech-to-text", {
    method: "POST",
    body: form,
  });
  const body = asRecord(await boundedJson(response));
  const textValue =
    typeof body?.text === "string"
      ? body.text
      : typeof body?.transcript === "string"
        ? body.transcript
        : "";
  const text = textValue.trim();
  return {
    text,
    transcript:
      typeof body?.transcript === "string" ? body.transcript : text,
    language_code: body?.language_code ?? null,
    model: "saaras:v4",
    degraded: body?.degraded ?? false,
    provider: "sarvam",
  };
}

export async function synthesizeSpeech(
  text: string,
  languageCode: string,
) {
  const settings = getSarvamDemoSettings();
  requireConfiguration(settings);
  const cleaned = text.trim();
  if (!cleaned || Array.from(cleaned).length > 2500) {
    throw validationError(
      "The narration text must be between 1 and 2,500 characters.",
    );
  }
  const language = validatedLanguage(languageCode);
  const voice = voiceForLanguage(language);
  const response = await sarvamFetch(settings, "/text-to-speech", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      text: cleaned,
      language_code: language,
      model: voice.model,
      speaker: voice.speaker,
      speech_sample_rate: 22050,
      enable_preprocessing: true,
    }),
  });
  const body = asRecord(await boundedJson(response));
  const audios = body?.audios;
  const audio =
    Array.isArray(audios) && typeof audios[0] === "string"
      ? audios[0]
      : null;
  if (!audio || audio.length > 16 * 1024 * 1024) {
    throw unavailable("Sarvam did not return playable audio.");
  }
  return {
    audio_base64: audio,
    mime_type: "audio/wav",
    language_code: language,
    model: voice.model,
    speaker: voice.speaker,
    provider: "sarvam",
  };
}

export async function translateText(
  text: string,
  sourceLanguageCode: string,
  targetLanguageCode: string,
): Promise<string> {
  const settings = getSarvamDemoSettings();
  requireConfiguration(settings);
  const input = text.trim();
  if (!input || Array.from(input).length > 1000) {
    throw validationError(
      "Translation text must be between 1 and 1,000 characters.",
    );
  }
  const target = validatedLanguage(targetLanguageCode);
  const source =
    sourceLanguageCode === "auto"
      ? "auto"
      : validatedLanguage(sourceLanguageCode);
  if (source === target) return input;
  const response = await sarvamFetch(settings, "/translate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      input,
      source_language_code: source,
      target_language_code: target,
      model: "mayura:v1",
      mode: "formal",
    }),
  });
  const body = asRecord(await boundedJson(response));
  const translated =
    typeof body?.translated_text === "string"
      ? body.translated_text.trim()
      : "";
  if (!translated) {
    throw unavailable("Sarvam returned an empty translation.");
  }
  return translated;
}

function messageFromError(error: unknown): string {
  return error instanceof Error
    ? error.message
    : "Sarvam could not complete that step.";
}

export async function narrateFromRequest(body: unknown) {
  const request = narrationFromRequest(body);
  const settings = getSarvamDemoSettings();
  const payload: Record<string, unknown> = {
    text: request.english,
    spoken_text: request.english,
    language_code: request.languageCode,
    requested_language_code: request.languageCode,
    provider: "none",
    voice_available: false,
    audio_base64: null,
    mime_type: null,
    translation_applied: false,
  };
  if (!settings.ready) {
    payload.message = settings.configurationError
      ? "Voice narration is unavailable because the Sarvam service address is invalid."
      : "Voice narration is not configured on this deployment yet. The text summary is ready to read.";
    return payload;
  }
  let spoken = request.english;
  let ttsLanguage = request.languageCode;
  let translationError: string | null = null;
  if (ttsLanguage !== "en-IN") {
    try {
      const translatedTemplate = await translateText(
        request.template,
        "en-IN",
        request.languageCode,
      );
      const candidate = renderNarrationTemplate(
        translatedTemplate,
        request.values,
      );
      if (
        candidate.includes("{{") ||
        !numbersPreserved(request.english, candidate)
      ) {
        translationError =
          "The translated wording changed a number, so GODFIN kept the English audio.";
        ttsLanguage = "en-IN";
      } else {
        payload.translated_text = candidate;
        payload.translation_applied = true;
        spoken = candidate;
      }
    } catch (error) {
      translationError = messageFromError(error);
      ttsLanguage = "en-IN";
    }
  }
  payload.spoken_text = spoken;
  try {
    const audio = await synthesizeSpeech(spoken, ttsLanguage);
    payload.audio_base64 = audio.audio_base64;
    payload.mime_type = audio.mime_type;
    payload.provider = "sarvam";
    payload.model = audio.model;
    payload.speaker = audio.speaker;
    payload.voice_available = true;
    payload.language_code = ttsLanguage;
  } catch (error) {
    payload.audio_error = messageFromError(error);
    payload.provider = "sarvam";
    payload.language_code = ttsLanguage;
  }
  if (translationError) payload.translation_error = translationError;
  return payload;
}

export { safeFilename };
