<p align="center">
  <a href="https://raw.githubusercontent.com/oculusrex14/godfin-sarvam/main/public/video/godfin-sarvam-day2-film.mp4">
    <img src="public/video/godfin-sarvam-day2-film.poster.webp" alt="Watch the Day 2 film. Diallo and the ₹830 question, with Sarvam 105B on Token Factory." width="100%">
  </a>
</p>

<h1 align="center">GODFIN × Sarvam</h1>

<p align="center">
  <strong>What could you save this month?</strong><br>
  Follow a bill into the ledger, ask about spending and spot a renewal worth checking.
</p>

<p align="center">
  <a href="https://godfin.dev/sarvam-integration-day1"><strong>Try Day 1 · Bills &amp; voice →</strong></a>
  &nbsp; · &nbsp;
  <a href="https://godfin.dev/sarvam-integration-day2"><strong>Try Day 2 · Advisor &amp; Companion →</strong></a><br>
  <a href="https://godfin.dev/sarvam-demo">Explore the five-day roadmap</a>
</p>

<p align="center">
  <a href="https://github.com/oculusrex14/godfin-sarvam/actions/workflows/ci.yml"><img src="https://github.com/oculusrex14/godfin-sarvam/actions/workflows/ci.yml/badge.svg" alt="CI status"></a>
  <img alt="Sarvam Year-End Hackathon 2026" src="https://img.shields.io/badge/Sarvam_Year--End_Hackathon-2026-0b2427">
  <img alt="Track 03 · Save More Money" src="https://img.shields.io/badge/Track_03-Save_More_Money-cefa68">
</p>

## Day 2 · The ₹830 question

[**Try the app →**](https://godfin.dev/sarvam-integration-day2) · [Read more about Day 2](https://godfin.dev/sarvam-demo/day-2) · [Token Factory guide](docs/DAY_2.md)

Two subscriptions cost this household about ₹1,830 a month. The ₹1,000 course has two recent uses. The ₹830 storage plan has no usage record. **Does anyone still need that storage?** Diallo can point out the gap. You decide whether to pause the plan. At the same price, a year on pause could save about **₹9,960**.

[**▶ Watch Day 2 · 82 seconds**](https://raw.githubusercontent.com/oculusrex14/godfin-sarvam/main/public/video/godfin-sarvam-day2-film.mp4) &nbsp; · &nbsp; [English captions](public/video/godfin-sarvam-day2-film.en.vtt) &nbsp; · &nbsp; [Read the recorded answers](examples/day-2/answers.json)

| In the film | Ask GODFIN | Check the result |
| --- | --- | --- |
| 00:30 · Advisor | Where did my money go this month? | ₹44,000 income less ₹11,000 spending leaves ₹33,000, or 75% of income. |
| 00:42 · Budgets | How much room do I have? | ₹2,000 for dining and ₹500 for entertainment remain within the two budgets. |
| 00:48 · Companion | How’s my emergency fund going? | ₹8,000 saved towards ₹50,000 puts the goal at 16%. |
| 00:53 · Renewals | Where can I save more? | Check storage usage before the 12 September renewal. |

### Sarvam at the heart of GODFIN’s AI

GODFIN supplies the question and the figures it needs. Sarvam 105B on Token Factory explains them. Advisor shows the arithmetic and Diallo offers a shorter check-in. The film shortens replies for readability. The walkthrough preserves all eight original answers and their supporting figures.

```mermaid
flowchart LR
  A["GODFIN · selected figures"] --> B["Token Factory · Sarvam 105B"]
  B --> C["Advisor"]
  B --> D["Diallo"]
  C --> E["Check the figures"]
  D --> E
  E --> F["You decide"]
```

Replay an example with Node.js 22 or later. The default command works offline without a key.

```bash
node examples/day-2/token-factory.mjs --list
node examples/day-2/token-factory.mjs goal
node examples/day-2/token-factory.mjs audit
```

The [standalone example](examples/day-2/token-factory.mjs) also supports a single paid request with your own key and an explicit `--live` flag. The [Day 2 guide](docs/DAY_2.md) explains the two recorded models, how to select another available model, and the trade-offs in self-hosting open weights.

## Day 1 · Get paid in your language

[**Try the app →**](https://godfin.dev/sarvam-integration-day1) · [Read more about Day 1](https://godfin.dev/sarvam-day1) · [Recorded API results](examples/day-1/outputs.json)

<a href="https://raw.githubusercontent.com/oculusrex14/godfin-sarvam/main/public/video/godfin-sarvam-film.mp4">
  <img src="assets/banner.png" alt="Day 1. Turn a bill, a voice note and an outstanding balance into a reviewed payment workflow." width="100%">
</a>

[**▶ Watch Day 1 · 50 seconds**](https://raw.githubusercontent.com/oculusrex14/godfin-sarvam/main/public/video/godfin-sarvam-film.mp4) &nbsp; · &nbsp; [English captions](public/video/godfin-sarvam-film.en.vtt) &nbsp; · &nbsp; [Integration evidence](docs/SARVAM_INTEGRATION.md)

| Try a workflow | What to look for |
| --- | --- |
| [Scan the featured bill](https://godfin.dev/sarvam-integration-day1?view=invoices&flow=scan) | Check the four line items and the ₹3,170.30 total against Document AI’s page references. |
| [Log a payment](https://godfin.dev/sarvam-integration-day1?view=invoices&flow=voice) | Review the ₹4,000 UPI payment that Saaras v4 transcribed from a voice note. |
| [Hear a balance](https://godfin.dev/sarvam-integration-day1?view=invoices&flow=summary) | Mayura translates the explanation. Bulbul reads the verified balance aloud. |

<details>
<summary><strong>See the Day 1 screens</strong></summary>

<table>
  <tr>
    <td width="50%">
      <strong>Document AI review</strong><br>
      <img src="assets/screenshot-scan-review.webp" alt="Document AI review with editable invoice fields and citations" width="100%">
      <br><sub>Every extracted field and citation remains editable before saving.</sub>
    </td>
    <td width="50%">
      <strong>Saaras v4 voice payment</strong><br>
      <img src="assets/screenshot-voice-review.webp" alt="Saaras v4 transcript and editable payment draft" width="100%">
      <br><sub>The transcript and amount hints become a payment draft after review.</sub>
    </td>
  </tr>
  <tr>
    <td width="50%">
      <strong>Mayura plus Bulbul narration</strong><br>
      <img src="assets/screenshot-narration.webp" alt="Portfolio summary with Bulbul v4 Flash audio" width="100%">
      <br><sub>Banking balances stay deterministic while the language stays human.</sub>
    </td>
    <td width="50%">
      <strong>Mobile film and landing</strong><br>
      <img src="assets/screenshot-mobile.webp" alt="Mobile view of the GODFIN × Sarvam film and landing page" width="100%">
      <br><sub>The film, ledger and dialogs are designed for 390 px screens.</sub>
    </td>
  </tr>
</table>

</details>

<details>
<summary><strong>Day 1 models, endpoints and language coverage</strong></summary>

| Sarvam capability | What it does here | Live request | Code |
|---|---|---|---|
| **Document AI Extract** | Reads a featured GST bill into structured invoice fields, 4 line items, subtotal, tax, total, dates and page citations. Nothing saves without review. | `POST /doc-ai/v1/job/extract`, then status and results polling | [`extractInvoiceDocument`](src/lib/sarvam-demo-server.ts), [`extract/route.ts`](src/app/api/sarvam-demo/extract/route.ts) |
| **Saaras v4** | Converts a spoken payment note into an editable transcript. GODFIN parses amount and date hints, then asks for review. Automatic detection covers Saaras v4's 23-language range. | `POST /speech-to-text`, multipart with `model=saaras:v4` and `mode=transcribe` | [`transcribeAudio`](src/lib/sarvam-demo-server.ts), [`transcribe/route.ts`](src/app/api/sarvam-demo/transcribe/route.ts) |
| **Mayura Translate** | Translates only the deterministic narration template into 11 languages. Local values are inserted afterwards and compared for missing or changed figures. | `POST /translate`, `model=mayura:v1` | [`translateText`](src/lib/sarvam-demo-server.ts), [`narrateFromRequest`](src/lib/sarvam-demo-server.ts) |
| **Bulbul v4 Flash** | Speaks the verified narration in natural voices across English plus 10 Indian languages. Every clip has a readable text alternative and replayable audio. | `POST /text-to-speech`, `model=bulbul:v4-flash` | [`synthesizeSpeech`](src/lib/sarvam-demo-server.ts), [`narrate/route.ts`](src/app/api/sarvam-demo/narrate/route.ts) |

The exact request shapes, model names, language rules, failure paths and guardrails are documented in [docs/SARVAM_INTEGRATION.md](docs/SARVAM_INTEGRATION.md).

### Language coverage

| Stage | Coverage |
|---|---|
| Saaras v4 speech understanding | 23 languages, all 22 scheduled Indian languages plus English. Leaving the language field empty enables automatic detection. |
| Mayura Translate and Bulbul v4 Flash output | English plus 10 Indian languages, Bengali, Gujarati, Hindi, Kannada, Malayalam, Marathi, Odia, Punjabi, Tamil and Telugu. |
| Fallback | Saaras transcripts remain readable and editable for every supported language. Spoken output falls back to English for languages outside the voice set. |

</details>

## Run the integration examples

The app runs at [godfin.dev](https://godfin.dev). This repository contains Sarvam request handlers, a Token Factory CLI, recorded results, tests and the two films. Use Node.js 22 or later to run the API examples locally.

```bash
git clone https://github.com/oculusrex14/godfin-sarvam.git
cd godfin-sarvam
npm ci
npm run dev
```

Check [the API index](http://localhost:3000/) and [Day 1 status](http://localhost:3000/api/sarvam-demo/status). Live calls are off by default. For Day 2, run `npm run day2 -- goal` to replay a saved answer without a key.

<details>
<summary><strong>Optional Day 1 live API setup</strong></summary>

Use your own key for server requests. These can consume credits. Keep these routes local when experimenting.

```bash
cp .env.example .env.local
```

Add your own key to `.env.local`.

```dotenv
SARVAM_DEMO_ENABLED=true
SARVAM_API_KEY=your_server_side_key
SARVAM_BASE_URL=https://api.sarvam.ai
```

Restart the server. The routes below now make real requests to Sarvam when called. Keep the hosted walkthrough credit-safe by leaving `SARVAM_API_KEY` unset on public deployments.

| Route | Method | Input |
|---|---|---|
| `/api/sarvam-demo/status` | `GET` | Returns configured capabilities, models, languages and limits. |
| `/api/sarvam-demo/extract` | `POST` | Multipart form with `file`, `consent=true`, optional `language` and `mode`. JPEG, PNG, WebP or PDF. |
| `/api/sarvam-demo/transcribe` | `POST` | Multipart form with `file`, `consent=true` and optional `language_code`. |
| `/api/sarvam-demo/narrate` | `POST` | JSON with `language_code`, `scope` and a ledger `data` object. |

Example narration request once the server is running with a key.

```bash
curl -sS -X POST http://localhost:3000/api/sarvam-demo/narrate \
  -H 'content-type: application/json' \
  -d '{"scope":"summary","language_code":"hi-IN","data":{"outstanding_minor":1965600,"overdue_minor":1416000,"open_invoice_count":2,"owing_debtor_count":2,"top_debtor_name":"Meera Traders","top_debtor_outstanding_minor":1416000}}'
```

The live routes apply bounded upload sizes, file type checks, timeouts, response limits and a server-side rate guard. The guard is in memory for each instance. A public deployment with a shared key should add a durable store or platform rate limit.

</details>

## What stays private

- The desktop app, browser interface, ledger implementation and customer records stay outside this integration repository.
- The Day 1 ledger stays in the browser. The Day 2 questions use a fixed example household and never change the ledger, transfer money or cancel a plan.
- GODFIN has requested [Sarvam Edge access](docs/SARVAM_EDGE.md) to explore on-device processing. The current recorded outputs came from hosted models.

Run `npm run verify` for lint, type checks, tests, bundled media checks and the production build. Start with the [walkthrough](docs/DEMO_GUIDE.md), [architecture](docs/ARCHITECTURE.md), [privacy notes](docs/PRIVACY.md) or [submission overview](docs/SUBMISSION.md).

---

<p align="center">
  <strong>Built in India, for India.</strong><br>
  <a href="https://godfin.dev/sarvam-integration-day1">Try Day 1</a> ·
  <a href="https://godfin.dev/sarvam-integration-day2">Try Day 2</a> ·
  <a href="https://godfin.dev/sarvam-demo">Read more about the integrations</a> ·
  <a href="LICENSE">PolyForm Noncommercial 1.0.0</a> ·
  <a href="THIRD_PARTY_NOTICES.md">Credits</a>
</p>
