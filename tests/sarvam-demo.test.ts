import assert from "node:assert/strict";
import { existsSync, readFileSync, statSync } from "node:fs";
import test from "node:test";
import { fileURLToPath } from "node:url";

import {
  buildDebtorNarration,
  buildSummaryNarration,
  narrationFromRequest,
  normalizeExtraction,
  numbersPreserved,
  renderNarrationTemplate,
  validateSarvamBaseUrl,
} from "../src/lib/sarvam-demo-core";

test("summary narration is deterministic and keeps Indian grouping plus paise", () => {
  const narration = buildSummaryNarration({
    outstanding_minor: 1_350_050,
    overdue_minor: 50,
    open_invoice_count: 2,
    owing_debtor_count: 2,
    top_debtor_name: "Meera Traders",
    top_debtor_outstanding_minor: 1_250_050,
  });
  assert.equal(
    narration.english,
    "Outstanding money from customers: 13,500 rupees and 50 paise. Amount that is past its due date: 0 rupees and 50 paise. Meera Traders owes 12,500 rupees and 50 paise. Open invoices: 2. Customers who owe money: 2.",
  );
  assert.ok(narration.template.includes("{{total_rupees}}"));
});

test("debtor narration includes partial payments and the last paid date", () => {
  const narration = buildDebtorNarration({
    name: "Meera Traders",
    outstanding_minor: 125_000,
    overdue_minor: 25_000,
    open_invoice_count: 1,
    total_paid_minor: 25_000,
    last_paid_on: "2026-12-20",
  });
  assert.ok(narration.english.includes("Meera Traders owes 1,250 rupees"));
  assert.ok(narration.english.includes("250 rupees is overdue."));
  assert.ok(narration.english.includes("Payments received total 250 rupees."));
  assert.ok(narration.english.includes("20 December 2026"));
});

test("number guard normalizes Indic digits and rejects changed or missing figures", () => {
  assert.equal(numbersPreserved("You are owed 1,250 rupees", "आपको १२५० रुपये मिलने हैं"), true);
  assert.equal(numbersPreserved("You are owed 1,250 rupees", "आपको 1,205 रुपये मिलने हैं"), false);
  assert.equal(numbersPreserved("2 invoices, 250 rupees", "2 बिल, 250 रुपये, 1 नोट"), false);
  const translated = "आपको {{total_rupees}} रुपये मिलने हैं";
  assert.ok(
    numbersPreserved(
      "You are owed 1,250 rupees.",
      renderNarrationTemplate(translated, [["total_rupees", "1,250"]]),
    ),
  );
});

test("narration request validation rejects template injection in names", () => {
  assert.throws(
    () =>
      narrationFromRequest({
        scope: "debtor",
        language_code: "hi-IN",
        data: {
          name: "Meera {{top_name}}",
          outstanding_minor: 100,
          overdue_minor: 0,
          open_invoice_count: 1,
          total_paid_minor: 0,
        },
      }),
    /Debtor name must be plain text/,
  );
  const parsed = narrationFromRequest({
    scope: "debtor",
    language_code: "ta-IN",
    data: {
      name: "Meera Traders",
      outstanding_minor: 118_000,
      overdue_minor: 0,
      open_invoice_count: 1,
      total_paid_minor: 0,
    },
  });
  assert.equal(parsed.languageCode, "ta-IN");
  assert.ok(parsed.english.includes("1,180 rupees"));
});

test("Document AI normalization maps dates, currency, lines and citations", () => {
  const normalized = normalizeExtraction({
    result: {
      document_type: "invoice",
      counterparty_name: "Aster Design Studio",
      debtor_name: "Meera Traders",
      invoice_number: "GODFIN-DEMO-1042",
      issue_date: "18/12/2026",
      due_date: "2026-12-20",
      currency: "INR",
      subtotal: "INR 12,000.00",
      tax: 2160,
      total_amount: 14160,
      line_items: [
        { description: "Brand identity sprint", quantity: 1, amount: 12000 },
      ],
    },
    annotations: {
      total_amount: {
        confidence: 0.96,
        sources: [{ page_num: 1, bbox: [1, 2, 3, 4] }],
      },
    },
    usage: { pages: 1 },
  });
  assert.ok(normalized);
  assert.equal(normalized.fields.issue_date, "2026-12-18");
  assert.equal(normalized.fields.total_minor, 1_416_000);
  assert.equal(normalized.fields.line_items[0].amount_minor, 1_200_000);
  assert.deepEqual(
    (normalized.annotations as { total_amount: { confidence: number } })
      .total_amount.confidence,
    0.96,
  );
});

test("base URL validation blocks credentials, query strings and plain remote HTTP", () => {
  assert.equal(
    validateSarvamBaseUrl("https://api.sarvam.ai/"),
    "https://api.sarvam.ai",
  );
  assert.equal(
    validateSarvamBaseUrl("http://127.0.0.1:8787/"),
    "http://127.0.0.1:8787",
  );
  assert.throws(
    () => validateSarvamBaseUrl("http://api.sarvam.ai"),
    /must use HTTPS/,
  );
  assert.throws(
    () => validateSarvamBaseUrl("https://user:pass@api.sarvam.ai"),
    /unsupported parts/,
  );
  assert.throws(
    () => validateSarvamBaseUrl("https://api.sarvam.ai?next=http://x"),
    /unsupported parts/,
  );
});

test("prebuilt Sarvam manifest is consistent and every embedded audio asset exists", () => {
  type TestNarration = {
    model?: string;
    english?: string;
    translation_applied?: boolean;
    audio_url?: string;
    audioUrl?: string;
    language_code?: string;
  };
  type TestManifest = {
    provider?: string;
    featuredBill: {
      fields: { currency?: string; total_minor?: number; line_items: unknown[] };
      jobId?: string;
      annotations: Record<string, unknown>;
    };
    featuredVoiceNote: { transcript?: string; model?: string; audioUrl?: string };
    narrations: {
      summary: Record<string, TestNarration>;
      summaryVariants: Array<{ entries: Record<string, TestNarration> }>;
      debtors: Record<string, Record<string, TestNarration>>;
      debtorVariants: Record<string, Record<string, TestNarration[]>>;
    };
  };
  const manifest = JSON.parse(
    readFileSync(
      new URL("../src/components/sarvam-demo/data/sarvam-prebuilt.json", import.meta.url),
      "utf8",
    ),
  ) as TestManifest;
  assert.equal(manifest.provider, "sarvam");
  assert.equal(manifest.featuredBill.fields.currency, "INR");
  assert.equal(manifest.featuredBill.fields.total_minor, 317_030);
  assert.equal(manifest.featuredBill.fields.line_items.length, 4);
  assert.ok(manifest.featuredBill.jobId);
  assert.ok(manifest.featuredBill.annotations.total_amount);
  assert.match(manifest.featuredVoiceNote.transcript || "", /4000 rupees today by UPI/);
  assert.equal(manifest.featuredVoiceNote.model, "saaras:v4");

  const summaryEnglish = manifest.narrations.summary["en-IN"].english;
  assert.equal(summaryEnglish, buildSummaryNarration({
    outstanding_minor: 1_965_600,
    overdue_minor: 1_416_000,
    open_invoice_count: 2,
    owing_debtor_count: 2,
    top_debtor_name: "Meera Traders",
    top_debtor_outstanding_minor: 1_416_000,
  }).english);

  const entries: Array<[string, TestNarration]> = [
    ...Object.entries(manifest.narrations.summary),
    ...Object.values(manifest.narrations.debtors).flatMap((group) => Object.entries(group)),
    ...manifest.narrations.summaryVariants.flatMap((variant) => Object.entries(variant.entries)),
    ...Object.values(manifest.narrations.debtorVariants).flatMap((group) =>
      Object.values(group).flatMap((items) =>
        items.map((entry): [string, TestNarration] => [entry.language_code || "en-IN", entry]),
      ),
    ),
  ];
  for (const [language, entry] of entries) {
    assert.equal(entry.model, "bulbul:v4-flash");
    if (language !== "en-IN" && entry.english) {
      assert.equal(entry.translation_applied, true);
    }
    const audioPath = fileURLToPath(
      new URL("../public" + (entry.audio_url || entry.audioUrl || ""), import.meta.url),
    );
    assert.ok(existsSync(audioPath), `missing audio asset ${audioPath}`);
    assert.ok(statSync(audioPath).size > 20_000, `audio asset too small ${audioPath}`);
  }

  const voiceAudioPath = fileURLToPath(
    new URL("../public" + (manifest.featuredVoiceNote.audioUrl || ""), import.meta.url),
  );
  assert.ok(existsSync(voiceAudioPath));
  assert.ok(statSync(voiceAudioPath).size > 20_000);

  assert.equal(manifest.provider, "sarvam");
  assert.equal(manifest.featuredVoiceNote.model, "saaras:v4");
});


test("film, captions, poster and font assets are present for the embedded page", () => {
  const assets = [
    "../public/video/godfin-sarvam-film.mp4",
    "../public/video/godfin-sarvam-film.webm",
    "../public/video/godfin-sarvam-film.poster.webp",
    "../public/video/godfin-sarvam-film.en.vtt",
    "../public/fonts/manrope.woff2",
  ];
  for (const relative of assets) {
    const path = fileURLToPath(new URL(relative, import.meta.url));
    assert.ok(existsSync(path), `missing asset ${path}`);
    assert.ok(statSync(path).size > 100, `asset too small ${path}`);
  }
  const captions = readFileSync(
    fileURLToPath(new URL("../public/video/godfin-sarvam-film.en.vtt", import.meta.url)),
    "utf8",
  );
  assert.match(captions, /^WEBVTT/);
  assert.match(captions, /Customers owe you/);
});
