# Sarvam integration evidence

The [film guide](DEMO_GUIDE.md) pairs each example with its recorded result. Use the [request list](SUBMISSION.md) to find the code and checks.

## Day 5 · Two questions before you file

[Try the tax example](https://godfin.dev/sarvam-integration-day5). See [four form drafts](../examples/day-5/form-plan.json) and [both checks for the missing credit](../examples/day-5/verified.json). The [Day 5 guide](DAY_5.md) explains the figures.

## Day 4 · Diallo speaks Kannada

[Hear Meera’s reply](https://godfin.dev/sarvam-integration-day4) or [try Sauda](https://godfin.dev/sarvam-integration-day4#sauda). The website plays recordings and uses fixed bank examples. It makes no phone calls, reads no Gmail and verifies no real payment.

| Local action | What Sarvam returns | What to compare |
| --- | --- | --- |
| [Review the conversation](../src/app/api/call-review/route.ts) | Dictate cleans the request. Saaras transcribes the Kannada reply. Mayura translates it. Prism flags the difference between the claim and the bill. | [Meera’s reply and the seller’s quote](../examples/day-4/review.json) |
| [Check a payment](../src/app/api/payment-check/route.ts) | Prism compares Meera’s claim with one of two bank examples. [GODFIN calculates](../src/lib/payment-check.ts) the remaining balance. | [₹5,000 due with one matching credit or ₹10,000 with no match](../examples/day-4/payments.json) |
| [Hear Diallo](../src/app/api/voice-copy/route.ts) | [Voice Cloning](https://docs.sarvam.ai/api-reference/voice-cloning/clone) returns audio for a fixed line after separate approval to use the [fictional owner’s voice](../src/lib/owner-voice.ts). Bulbul voices the replies. | [English and Kannada results](../examples/day-4/owner-voice.json) |
| [Hear the family plan](../src/app/api/day-4/route.ts) | The Voice Agents session returns an English reply. Content Studio dubs a separate memo into Hindi. | [Both recorded results](../examples/day-4/verified.json) |

The [Day 4 guide](DAY_4.md) explains the one-time callback, the practice conversations and how to try a new recording.

## Day 3 · One note, three drafts

[Play the note](../public/day-3-note.wav). Dictate transcribes it, Sarvam 105B separates the three requests and Prism spots a possible duplicate. [Compare the records](../examples/day-3/verified.json) or [try Day 3](DAY_3.md).

## Day 2 · Token Factory and Sarvam 105B

[Advisor and Diallo](../src/app/DayTwo.tsx) send your [chosen question or term](../src/app/api/day-2/route.ts) to the app. For a renewal, Gemma 4 reads the price image. [The app](../src/lib/day-2.ts) checks both prices and calculates the totals. Sarvam 105B explains the difference. [See the results](../examples/day-2/verified.json) or [try Day 2](DAY_2.md).

## Day 1 · API examples

[Try the hosted examples](https://godfin.dev/sarvam-integration-day1) or [watch the Day 1 film](https://godfin.dev/sarvam-day1). Visitors can review the saved extraction, payment transcript and spoken balances without using an API key.

The local routes below demonstrate requests to Sarvam. Enable them explicitly and supply your own key to make a new request. They return data to the caller. The hosted GODFIN interface and ledger run separately.

## Models at a glance

| Capability | Sarvam model | Endpoint | Adapter function |
|---|---|---|---|
| Document AI Extract | `sarvam-vision-v1` as reported by the status payload | `POST /doc-ai/v1/job/extract`, `GET /doc-ai/v1/job/{job_id}/status`, `GET /doc-ai/v1/job/{job_id}/results` | `extractInvoiceDocument` in `src/lib/sarvam-demo-server.ts` |
| Speech to text | `saaras:v4` | `POST /speech-to-text` multipart with `mode=transcribe` | `transcribeAudio` in `src/lib/sarvam-demo-server.ts` |
| Translation | `mayura:v1` | `POST /translate` JSON with `mode=formal` | `translateText` in `src/lib/sarvam-demo-server.ts` |
| Text to speech | `bulbul:v4-flash` | `POST /text-to-speech` JSON | `synthesizeSpeech` in `src/lib/sarvam-demo-server.ts` |

Day 1 requests use `api-subscription-key` on the server and `Accept-Encoding: identity` for uncompressed responses. They use HTTPS outside local tests, reject redirects and time out after 55 seconds.

## 1. Document AI Extract

### Product purpose

GODFIN keeps bills, invoices and payments in one private ledger so a small business owner knows who owes them and what is overdue. Document AI reduces manual entry by turning a photographed or downloaded bill into a structured draft.

### Demo experience

The featured bill is a GST tax invoice from Sharma General Store to Verma Sweets & Namkeen. The bundled Document AI result contains the vendor and buyer, invoice number, issue and due dates, currency, subtotal, tax, a ₹3,170.30 total, 4 line items and page citations.

The UI opens a review form after consent. It shows confidence and page references beside fields and keeps every value editable. Nothing reaches the ledger until the visitor chooses **Save invoice to ledger**.

### Server request

`POST /api/sarvam-demo/extract` accepts multipart form data.

| Field | Required | Notes |
|---|---|---|
| `file` | Yes | JPEG, PNG, WebP or PDF, up to 4 MiB. File bytes are checked for a matching magic number. |
| `consent` | Yes for automatic reading | Server returns `422 CONSENT_REQUIRED` when it is absent. |
| `language` | No | Defaults to `indic` for auto-detection. |
| `mode` | No | `basic` or `advanced`, defaults to `basic`. |
| `run_extraction` | No | Set to `false` to skip cloud extraction and continue with manual entry. |

The adapter sends a schema for document type, counterparty, debtor, invoice number, dates, currency, subtotal, tax, total and line items. The form parts are `file`, `schema`, `language`, `mode` and `auto_orient`. The request includes an `Idempotency-Key` header.

Polling stops at `completed`, `partially_completed`, `failed` or `rejected`, with a 75-poll and 50-second ceiling. Results are normalized and size-capped before returning. If Document AI cannot read the fields, the app offers manual entry.

### Code path

- [API handler](../src/app/api/sarvam-demo/extract/route.ts)
- [Sarvam adapter](../src/lib/sarvam-demo-server.ts) · `extractInvoiceDocument`
- [Normalization and schema](../src/lib/sarvam-demo-core.ts) · `normalizeExtraction`, `documentSchema`

## 2. Saaras v4 speech to text

### Product purpose

A payment note should take seconds to record while still becoming an accurate ledger entry. GODFIN maps speech to the right invoice, checks the amount in integer paise and blocks overpayments. Saaras v4 creates the transcript, and GODFIN extracts amount and date hints as suggestions for review.

### Demo experience

The featured three-second note says "Received 4000 rupees today by UPI." Saaras v4 returns that transcript. GODFIN detects ₹4,000.00 and today's date, prefillable into the payment draft. The visitor can edit every field before choosing **Record reviewed payment**.

### Server request

`POST /api/sarvam-demo/transcribe` accepts multipart form data.

| Field | Required | Notes |
|---|---|---|
| `file` | Yes | Audio up to 4 MiB. WebM, WAV, MP3, M4A/MP4, OGG/Opus, FLAC, AAC, AMR and WMA are accepted. |
| `consent` | Yes | Returns `422 CONSENT_REQUIRED` without it. |
| `language_code` | No | When provided, one of the 11 shared language codes. Omit it for Saaras v4 automatic detection across its broader 23-language range. |

The adapter sends multipart fields `file`, optional `language_code`, `model=saaras:v4` and `mode=transcribe` to `/speech-to-text`. Responses are read as bounded JSON and returned as an editable transcript.

### Code path

- [API handler](../src/app/api/sarvam-demo/transcribe/route.ts)
- [Sarvam adapter](../src/lib/sarvam-demo-server.ts) · `transcribeAudio`

## 3. Mayura Translate

### Why GODFIN translates a template

Direct sentence translation can change a digit or drop a figure. GODFIN avoids that risk by splitting the job.

1. The ledger computes all balances in integer minor units.
2. A deterministic English template is built with named placeholders such as `{{total_rupees}}`, `{{overdue_rupees}}`, `{{open_count}}` and `{{top_name}}`.
3. Mayura translates only that template into the requested language with `model=mayura:v1` and `mode=formal`.
4. GODFIN inserts the locally computed values after translation.
5. A numeric guard compares the English reference with the rendered translation. It normalizes Indic digits, removes grouping commas and rejects missing, extra or changed figures or leftover placeholders.
6. If any number changes or Mayura fails, GODFIN reads the English version and explains why.

### Server request

`POST /api/sarvam-demo/narrate` receives JSON with `scope` set to `summary` or `debtor`, a `language_code` and a `data` object containing integer minor-unit values. English skips Mayura and goes directly to speech. Other languages send a template of no more than 1,000 characters to `/translate`.

Example response fields include `text`, `spoken_text`, `translated_text`, `translation_applied`, `language_code`, `requested_language_code`, `model`, `speaker`, `audio_base64`, `mime_type`, `provider` and any `translation_error`.

### Code path

- [Templates and guard](../src/lib/sarvam-demo-core.ts) · `buildSummaryNarration`, `buildDebtorNarration`, `numbersPreserved`, `renderNarrationTemplate`
- [Translation call](../src/lib/sarvam-demo-server.ts) · `translateText`, `narrateFromRequest`
- [API handler](../src/app/api/sarvam-demo/narrate/route.ts)

## 4. Bulbul v4 Flash

### Product purpose

Bulbul makes dense balance tables easier to hear for low-vision, low-literacy and limited-English users, and more convenient for anyone cooking, commuting or resting their eyes. GODFIN keeps a readable text alternative and replayable audio for every summary.

### Supported voices

The Day 1 balance summaries use `bulbul:v4-flash`. The adapter selects a speaker per language and sends a 22,050 Hz sample rate with preprocessing enabled.

| Language | Code | Speaker |
|---|---|---|
| English | `en-IN` | `sarang_en_narration` |
| Hindi | `hi-IN` | `ishita_hi_banking` |
| Bengali | `bn-IN` | `roopa_bn_conversational` |
| Gujarati | `gu-IN` | `pooja_gu_customer` |
| Kannada | `kn-IN` | `chaitra_kn_narration` |
| Malayalam | `ml-IN` | `sreejith_ml_customer` |
| Marathi | `mr-IN` | `neha_mr_narration` |
| Odia | `od-IN` | `ipsita_or_customer` |
| Punjabi | `pa-IN` | `harpreet_pa_narration` |
| Tamil | `ta-IN` | `meenakshi_ta_narration` |
| Telugu | `te-IN` | `kavitha_te_narration` |

The 11 shared codes cover English plus 10 Indian languages. Saaras v4 can understand a wider 23-language range. When a transcript comes from outside the voice set, GODFIN keeps the readable transcript and falls back to English or Hindi for speech. Odia is `od-IN` in REST calls for Mayura and Bulbul.

The speech text is capped at 2,500 characters and the returned base64 audio at 16 MiB. If Bulbul fails, the text summary and any translation still return with an audio error and an accessible fallback.

### Code path

- [Adapter and encoder](../src/lib/sarvam-demo-server.ts) · `synthesizeSpeech`, `narrateFromRequest`
- [Voice map](../src/lib/sarvam-demo-core.ts) · `voiceForLanguage`

## Bundled walkthrough outputs

`examples/day-1/outputs.json` records the verified outputs used by the hosted demo. The manifest covers

- 1 featured bill extraction with 4 line items and citations
- 1 featured Saaras v4 transcript plus its payment-note recording
- 11 portfolio summaries in English and 10 Indian languages
- 3 debtor narrations with translated variants
- 3 updated portfolio summaries for ledger states after saving the bill, recording a payment or both
- 2 debtor narrations updated after payment

`npm run verify:prebuilt` checks that every manifest path exists in `public/` and that the bill, 20 audio clips, film, captions and poster are present. The browser plays the saved examples without using Sarvam credits.

## Error and safety map

| Situation | Behaviour |
|---|---|
| Missing or invalid key | Status reports `off` unless explicitly enabled. With the flag on and no key, it reports `unconfigured`. Live routes return a clear configuration error. |
| Consent missing | HTTP 422 `CONSENT_REQUIRED`. Nothing goes to Sarvam. |
| Wrong file type or oversized upload | HTTP 422 validation error before the adapter call. |
| Sarvam 401 or 403 | HTTP 502 `SARVAM_AUTH_FAILED`. |
| Sarvam 402 or 429 | HTTP 429 `SARVAM_RATE_OR_QUOTA_LIMITED`, retriable. |
| Document AI timeout | Retriable bounded error with manual-entry path still available. |
| Translation changes a number | English audio fallback and an explanatory `translation_error`. |
| TTS failure | Text and translation remain visible with `audio_error`. |
| Too many live requests | HTTP 429 from the in-memory per-instance guard. |

## Tests

`tests/sarvam-server.test.ts` uses a local responder injected into `fetch` to verify outbound URLs, headers, multipart fields, model choices, speaker selection, number guarding and fallback. `tests/sarvam-demo.test.ts` verifies deterministic narration, document normalisation, URL validation, manifest integrity, media assets and the film package.

The bundled outputs came from Sarvam. For a new request, set `SARVAM_DEMO_ENABLED=true` and supply your own `SARVAM_API_KEY` in `.env.local`.
