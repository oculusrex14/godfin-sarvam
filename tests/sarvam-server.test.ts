import assert from "node:assert/strict";
import test from "node:test";

import {
  extractInvoiceDocument,
  getSarvamDemoSettings,
  narrateFromRequest,
  synthesizeSpeech,
  transcribeAudio,
  translateText,
} from "../src/lib/sarvam-demo-server";

type FetchCall = { url: string; init?: RequestInit };

const originalFetch = globalThis.fetch;
const originalEnv = {
  key: process.env.SARVAM_API_KEY,
  base: process.env.SARVAM_BASE_URL,
  enabled: process.env.SARVAM_DEMO_ENABLED,
};

function configure() {
  process.env.SARVAM_API_KEY = "test-key";
  process.env.SARVAM_BASE_URL = "https://api.sarvam.ai";
  process.env.SARVAM_DEMO_ENABLED = "true";
}

function restore() {
  globalThis.fetch = originalFetch;
  for (const [name, value] of [
    ["SARVAM_API_KEY", originalEnv.key],
    ["SARVAM_BASE_URL", originalEnv.base],
    ["SARVAM_DEMO_ENABLED", originalEnv.enabled],
  ] as const) {
    if (value === undefined) delete process.env[name];
    else process.env[name] = value;
  }
}

function jsonResponse(value: unknown, status = 200): Response {
  return new Response(JSON.stringify(value), {
    status,
    headers: { "content-type": "application/json" },
  });
}

function installFetch(
  handler: (url: string, init?: RequestInit) => Promise<Response> | Response,
): FetchCall[] {
  const calls: FetchCall[] = [];
  globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
    const url = typeof input === "string" ? input : input instanceof URL ? input.toString() : input.url;
    calls.push({ url, init });
    return handler(url, init);
  }) as typeof fetch;
  return calls;
}

test("settings report live only when a key and valid HTTPS base URL are present", () => {
  try {
    delete process.env.SARVAM_API_KEY;
    process.env.SARVAM_BASE_URL = "https://api.sarvam.ai";
    process.env.SARVAM_DEMO_ENABLED = "true";
    const missing = getSarvamDemoSettings();
    assert.equal(missing.configured, false);
    assert.equal(missing.ready, false);
    assert.equal(missing.mode, "unconfigured");

    configure();
    delete process.env.SARVAM_DEMO_ENABLED;
    const disabled = getSarvamDemoSettings();
    assert.equal(disabled.ready, false);
    assert.equal(disabled.apiKey, null);
    assert.equal(disabled.mode, "off");

    process.env.SARVAM_DEMO_ENABLED = "true";
    const live = getSarvamDemoSettings();
    assert.equal(live.ready, true);
    assert.equal(live.mode, "live");
  } finally {
    restore();
  }
});

test("Document AI extraction submits the schema, polls no further past completed, and normalizes fields", async () => {
  configure();
  try {
    const calls = installFetch((url) => {
      if (url.endsWith("/doc-ai/v1/job/extract")) {
        return jsonResponse({ job_id: "job-123", status: "completed" });
      }
      if (url.endsWith("/doc-ai/v1/job/job-123/results")) {
        return jsonResponse({
          result: {
            document_type: "invoice",
            counterparty_name: "Sharma General Store",
            invoice_number: "INV-24",
            issue_date: "2026-12-22",
            currency: "INR",
            subtotal: "2873.00",
            tax: "297.30",
            total_amount: "3170.30",
            line_items: [
              { description: "Packaging design", quantity: 1, amount: 2873 },
            ],
          },
          annotations: { total_amount: { confidence: 0.98, sources: [{ page_num: 1 }] } },
          usage: { pages: 1 },
        });
      }
      throw new Error(`unexpected URL ${url}`);
    });

    const bytes = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x37]);
    const result = await extractInvoiceDocument({
      filename: "bill.pdf",
      mime: "application/pdf",
      bytes,
      language: "indic",
      mode: "basic",
    });

    assert.equal(result.job_id, "job-123");
    assert.equal(calls.length, 2);
    assert.equal(calls[0].url, "https://api.sarvam.ai/doc-ai/v1/job/extract");
    assert.equal(calls[0].init?.method, "POST");
    const headers = new Headers(calls[0].init?.headers);
    assert.equal(headers.get("api-subscription-key"), "test-key");
    assert.ok(headers.get("idempotency-key"));
    assert.ok(calls[0].init?.body instanceof FormData);
    const form = calls[0].init?.body as FormData;
    assert.equal(form.get("language"), "indic");
    assert.equal(form.get("mode"), "basic");
    assert.equal(form.get("auto_orient"), "true");
    assert.match(String(form.get("schema")), /total_amount/);
  } finally {
    restore();
  }
});

test("Saaras v4 transcription sends the recording as multipart form data", async () => {
  configure();
  try {
    const calls = installFetch(() =>
      jsonResponse({
        text: "Received 4000 rupees today by UPI.",
        language_code: "en-IN",
      }),
    );
    const result = await transcribeAudio({
      filename: "note.wav",
      mime: "audio/wav",
      bytes: new Uint8Array([1, 2, 3, 4]),
      languageCode: "en-IN",
    });
    assert.equal(result.transcript, "Received 4000 rupees today by UPI.");
    assert.equal(result.model, "saaras:v4");
    assert.equal(calls[0].url, "https://api.sarvam.ai/speech-to-text");
    const form = calls[0].init?.body as FormData;
    assert.equal(form.get("model"), "saaras:v4");
    assert.equal(form.get("mode"), "transcribe");
    assert.equal(form.get("language_code"), "en-IN");
  } finally {
    restore();
  }
});

test("Mayura and Bulbul narration keeps model and speaker choices for every language", async () => {
  configure();
  try {
    const calls = installFetch((url) => {
      if (url.endsWith("/translate")) {
        return jsonResponse({
          translated_text:
            "ग्राहकों से बकाया राशि: {{total_rupees}} रुपये। देय तिथि बीत चुकी राशि: {{overdue_rupees}} रुपये। खुले बिल: {{open_count}}। बकाया वाले ग्राहक: {{debtor_count}}।",
        });
      }
      if (url.endsWith("/text-to-speech")) {
        return jsonResponse({ audios: ["UklGRg=="] });
      }
      throw new Error(`unexpected URL ${url}`);
    });

    const translation = await translateText(
      "Outstanding money from customers: {{total_rupees}} rupees. Open invoices: {{open_count}}.",
      "en-IN",
      "hi-IN",
    );
    assert.match(translation, /ग्राहकों/);
    const translationBody = JSON.parse(String(calls[0].init?.body));
    assert.equal(translationBody.model, "mayura:v1");
    assert.equal(translationBody.target_language_code, "hi-IN");

    const audio = await synthesizeSpeech("Outstanding money from customers: 12,500 rupees.", "hi-IN");
    assert.equal(audio.model, "bulbul:v4-flash");
    assert.equal(audio.speaker, "ishita_hi_banking");
    assert.equal(audio.provider, "sarvam");
    const speechBody = JSON.parse(String(calls[1].init?.body));
    assert.equal(speechBody.model, "bulbul:v4-flash");
    assert.equal(speechBody.language_code, "hi-IN");
    assert.equal(speechBody.speech_sample_rate, 22050);
  } finally {
    restore();
  }
});

test("narration guards numbers and falls back to English when translation drifts", async () => {
  configure();
  try {
    const calls = installFetch((url) => {
      if (url.endsWith("/translate")) {
        return jsonResponse({
          translated_text:
            "ग्राहकों से बकाया राशि: {{total_rupees}} रुपये। देय तिथि बीत चुकी राशि: {{overdue_rupees}} रुपये। खुले बिल: {{open_count}}। बकाया वाले ग्राहक: {{debtor_count}}।",
        });
      }
      if (url.endsWith("/text-to-speech")) {
        return jsonResponse({ audios: ["UklGRg=="] });
      }
      throw new Error(`unexpected URL ${url}`);
    });

    const good = await narrateFromRequest({
      scope: "summary",
      language_code: "hi-IN",
      data: {
        outstanding_minor: 1_416_000,
        overdue_minor: 1_416_000,
        open_invoice_count: 2,
        owing_debtor_count: 2,
      },
    });
    assert.equal(good.translation_applied, true);
    assert.equal(good.voice_available, true);
    assert.equal(good.language_code, "hi-IN");
    assert.match(String(good.spoken_text), /14,160/);
    assert.ok(calls.some((call) => call.url.endsWith("/translate")));
    assert.ok(calls.some((call) => call.url.endsWith("/text-to-speech")));

    installFetch((url) => {
      if (url.endsWith("/translate")) {
        return jsonResponse({
          translated_text:
            "ग्राहकों से बकाया राशि: {{total_rupees}} रुपये। देय तिथि बीत चुकी राशि: {{overdue_rupees}} रुपये। खुले बिल: {{open_count}}। बकाया वाले ग्राहक: 7।",
        });
      }
      if (url.endsWith("/text-to-speech")) {
        return jsonResponse({ audios: ["UklGRg=="] });
      }
      throw new Error(`unexpected URL ${url}`);
    });

    const fallback = await narrateFromRequest({
      scope: "summary",
      language_code: "hi-IN",
      data: {
        outstanding_minor: 1_416_000,
        overdue_minor: 1_416_000,
        open_invoice_count: 2,
        owing_debtor_count: 2,
      },
    });
    assert.equal(fallback.translation_applied, false);
    assert.equal(fallback.language_code, "en-IN");
    assert.match(String(fallback.translation_error), /changed a number/);
  } finally {
    restore();
  }
});
