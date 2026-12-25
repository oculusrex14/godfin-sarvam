<p align="center">
  <a href="https://godfin.dev/sarvam-demo">
    <img src="assets/banner.png" alt="GODFIN × Sarvam — A new year money resolution, built in India. Sarvam Year-End Hackathon 2026, Track 03 — Save More Money." width="100%">
  </a>
</p>

<h1 align="center">GODFIN × Sarvam</h1>

<p align="center">
  <strong>Know who owes you. Get it collected, in India's languages.</strong><br>
  A privacy-first receivables workflow for freelancers, studios and small businesses.
</p>

<p align="center">
  <a href="https://godfin.dev/sarvam-integration"><img alt="Try the app" src="https://img.shields.io/badge/Try_the_app-godfin.dev%2Fsarvam--integration-0b2427?style=for-the-badge&labelColor=008173&logo=googlechrome&logoColor=white"></a>
  <a href="https://github.com/oculusrex14/godfin-sarvam/actions/workflows/ci.yml"><img alt="CI status" src="https://github.com/oculusrex14/godfin-sarvam/actions/workflows/ci.yml/badge.svg"></a>
  <img alt="Sarvam Year-End Hackathon 2026" src="https://img.shields.io/badge/Sarvam_Year--End_Hackathon-2026-cefa68?style=for-the-badge&labelColor=0b2427">
  <img alt="Track 03" src="https://img.shields.io/badge/Track_03-Save_More_Money-0b2427?style=for-the-badge">
</p>

<p align="center">
  <a href="https://godfin.dev/sarvam-integration"><strong>Try the app →</strong></a>
  &nbsp;·&nbsp;
  <a href="https://godfin.dev/sarvam-demo"><strong>Read more about the integrations →</strong></a>
  &nbsp;·&nbsp;
  <a href="#the-film"><strong>Watch the 50-second film ↓</strong></a>
  &nbsp;·&nbsp;
  <a href="docs/SARVAM_INTEGRATION.md"><strong>Sarvam integration evidence →</strong></a>
</p>

---

## The short version

GODFIN is a local-first personal finance product built in India. This hackathon edition isolates one complete money-in workflow, who owes you, how much is overdue and how to get paid. It connects a private invoice ledger to four Sarvam capabilities, Document AI Extract, Saaras v4 speech to text, Mayura Translate and Bulbul v4 Flash text to speech.

It fits **Track 03 — Save More Money** because unpaid receivables are trapped savings for freelancers and small studios. The demo helps them recover that money faster, understand it in their own language and stay in control of every change.

The hosted demo uses verified Sarvam outputs bundled into the page, so visitors consume **zero Sarvam credits**. The repository also includes the server-side integration code that calls Sarvam live when a deployer supplies their own API key.

## What is inside the demo

- **A film at the top of the page.** The 50-second product film plays in a native accessible video player with English captions.
- **A real receivables ledger.** Three example debtors, invoices, partial payments, payment undo, archive guards and integer-paise arithmetic run in the browser.
- **Document AI review.** A featured GST bill from the internet becomes 4 line items, ₹3,170.30 in total, vendor, buyer, dates and page citations. Every field remains editable before saving.
- **Voice payment review.** A featured payment note is transcribed by Saaras v4 into "Received 4000 rupees today by UPI." GODFIN suggests amount and date hints for human review.
- **Accessible narration.** Portfolio and debtor balances are spoken in English plus 10 Indian languages with Mayura template translation, local number insertion, a numeric guard and Bulbul v4 Flash audio.
- **A privacy section and an Edge thesis.** The page explains BYOK cloud access, explicit consent, deterministic money rules and why GODFIN has requested access to Sarvam Edge for on-device processing.

## The film

<a href="https://godfin.dev/sarvam-demo#film">
  <img src="public/video/godfin-sarvam-film.poster.webp" alt="Watch the 50-second GODFIN × Sarvam film" width="100%">
</a>

<p align="center">
  <a href="https://godfin.dev/sarvam-demo#film"><strong>▶ Watch the film on the demo page</strong></a>
  &nbsp;·&nbsp;
  <a href="public/video/godfin-sarvam-film.mp4">MP4</a>
  &nbsp;·&nbsp;
  <a href="public/video/godfin-sarvam-film.webm">WebM</a>
  &nbsp;·&nbsp;
  <a href="public/video/godfin-sarvam-film.en.vtt">English captions</a>
</p>

The 50-second film shows Document AI reviewing the featured GST bill, Saaras v4 turning a payment note into a reviewed ₹4,000 UPI payment, and Mayura plus Bulbul narrating the remaining ₹14,160 balance in Hindi. It is rendered for the web at 1280 × 720, 30 fps.

## Screens in action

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

## Sarvam in the product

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

## The end-to-end flow

```mermaid
flowchart LR
  subgraph Browser["GODFIN web demo"]
    UI["Invoices · review dialogs · ledger"]
    Store["Browser-local ledger"]
    Assets["Verified bundled Sarvam outputs"]
    Film["50-second film"]
  end

  subgraph Server["Optional live API routes"]
    API["/api/sarvam-demo/*"]
    Guard["Consent · type · size · rate limit"]
    Adapter["Sarvam server adapter"]
  end

  Sarvam["Sarvam APIs"]

  UI --> Store
  UI -. hosted demo path .-> Assets
  Film --> UI
  UI -. BYOK or self-hosted path .-> API
  API --> Guard --> Adapter --> Sarvam
  Sarvam --> Adapter --> Guard --> UI
```

The browser-local ledger and the live API adapter share the same contracts. Whatever path a deployer chooses, the ledger only changes after a person reviews and approves an invoice or payment.

## See each flow on the live page

| Flow | Direct link |
|---|---|
| Try the app | [Open the integration preview](https://godfin.dev/sarvam-integration) |
| Scan a bill with Document AI | [Open the featured bill workflow](https://godfin.dev/sarvam-integration?view=invoices&flow=scan) |
| Speak a payment note with Saaras v4 | [Open the voice payment workflow](https://godfin.dev/sarvam-integration?view=invoices&flow=voice) |
| Hear a translated summary | [Open the portfolio narration workflow](https://godfin.dev/sarvam-integration?view=invoices&flow=summary) |
| Review debtors and balances | [Open the debtor view](https://godfin.dev/sarvam-integration?view=debtors) |
| Read more about the integrations | [Open the landing page and film](https://godfin.dev/sarvam-demo) |

## Privacy, consent and credit safety

- **Zero visitor credit use.** The hosted page plays bundled outputs that were generated by real Sarvam calls. A visitor never triggers a paid call by clicking around the demo.
- **BYOK for live routes.** The repository includes the real server code for Document AI, Saaras, Mayura and Bulbul. Deployers can add their own `SARVAM_API_KEY` server-side to enable the live API routes.
- **Consent gates are visible.** The scan and voice dialogs explain clearly that the cloud step sends a bill or recording to Sarvam servers. On-device processing is discussed separately as the Sarvam Edge proposal.
- **Keys stay server-side.** No Sarvam key is exposed through a `NEXT_PUBLIC_` variable or sent to the browser.
- **Deterministic money rules.** Ledger arithmetic, overpayment checks, undo, archive guards and narration number checks are ordinary application code. Sarvam outputs stay proposals until reviewed.
- **Local browser data.** The demo keeps its ledger and source preview in the visitor's browser session. No account, customer data, billing system or desktop vault is included in this public repository.
- **Sarvam Edge access has been requested.** GODFIN has asked to evaluate Edge for on-device document and voice processing. No Edge code is bundled here.

## Run it locally

Requirements are Node.js 22 or newer and npm.

```bash
git clone https://github.com/oculusrex14/godfin-sarvam.git
cd godfin-sarvam
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) for the landing page and film, and [http://localhost:3000/sarvam-integration](http://localhost:3000/sarvam-integration) to try the app. The prebuilt judge walkthrough works without any environment variables.

### Enable live Sarvam API routes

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

### Deploy your own

This repository deploys as a standard Next.js 15 application on Vercel or any Node.js 22 host.

1. Import `oculusrex14/godfin-sarvam` into Vercel, or run `vercel --prod` from the project root.
2. Set `NEXT_PUBLIC_SITE_URL` to the production origin, for example `https://your-domain.example`.
3. Leave `SARVAM_API_KEY` unset for a credit-safe public walkthrough. The film, bill, audio and review workflows remain fully available.
4. To enable the live API routes, add your own key and `SARVAM_DEMO_ENABLED=true` server-side, then add durable rate limiting for public traffic.

The landing page and film are live at [godfin.dev/sarvam-demo](https://godfin.dev/sarvam-demo), and the interactive workflow is live at [godfin.dev/sarvam-integration](https://godfin.dev/sarvam-integration). Both are served from the GODFIN production website.

## Verify

```bash
npm run verify
```

The command runs lint, TypeScript, unit and contract tests, prebuilt media checks and a production Next.js build. The tests cover

- Document AI request shape, authentication header, response normalization, dates, lines and citations
- Saaras v4 multipart transcription and language code mapping
- Mayura template translation and Bulbul v4 Flash model and speaker selection
- number preservation across Indic digits and English fallback when a translation drifts
- prebuilt manifest integrity and every audio, bill, film, caption, poster and font asset
- deterministic ledger narration templates and template injection rejection

## Project structure

```text
src/
  app/
    page.tsx                         Landing page, film and demo
    sarvam-demo/                     Standalone /sarvam-demo route and scoped styles
    sarvam-integration/              App-style walkthrough route
    api/sarvam-demo/                 Live Sarvam-backed route handlers
  components/
    sarvam-demo/                     Ledger UI, dialogs, forms, prebuilt manifest
    sarvam-integration/              Deep-linkable walkthrough shell
  lib/
    sarvam-demo-core.ts              Narration templates, numeric guard, validation
    sarvam-demo-server.ts            Real Sarvam API client
    sarvam-demo-guard.ts             Server-side rate guard
public/
  video/                             Film MP4, WebM, poster and captions
  sarvam-demo/                       Featured bill and verified audio clips
  fonts/                             Manrope font and its licence
assets/                              Banner, social card and README screenshots
docs/                                Integration evidence, architecture, guide and checklist
tests/                               Node test suites
scripts/                             Asset verification
```

## Sarvam Edge

GODFIN is local-first, so the Edge integration matters to us. Sarvam Edge is Sarvam's on-device stack for Indian languages. Its speech stack is positioned under 1 GB and its variants target Qualcomm, NVIDIA, Intel and Apple Silicon. Vision OCR has been shown reading an Odia document offline on a laptop.

For GODFIN, Edge would mean that bill scans, payment voice notes and spoken balances could be processed on the same computer that holds the ledger. That is why **we have requested access to evaluate Sarvam Edge for GODFIN's desktop app**. The current demo uses the hosted Sarvam APIs and describes Edge as the next privacy step. Read more in [docs/SARVAM_EDGE.md](docs/SARVAM_EDGE.md).

## Hackathon context

| Item | Status |
|---|---|
| Event | Sarvam Year-End Hackathon · 25–30 December 2026 |
| Main track | **Track 03 — Save More Money** |
| Public repository | This clean, self-contained repository |
| Try the app | [godfin.dev/sarvam-integration](https://godfin.dev/sarvam-integration) |
| Landing page and film | [godfin.dev/sarvam-demo](https://godfin.dev/sarvam-demo) |
| Film | 50 seconds, English captions, bundled in the page and repository |
| Actual Sarvam API calls | Yes. Server adapters and tests cover all four models. Hosted visitors use verified bundled outputs to protect credits. |
| Sarvam Edge | Access requested. Proposed on-device fit, no claim of implementation. |
| Licence | PolyForm Noncommercial 1.0.0. See [LICENSE](LICENSE) and [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md). |

More detail lives in [docs/SUBMISSION.md](docs/SUBMISSION.md), [docs/DEMO_GUIDE.md](docs/DEMO_GUIDE.md) and [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

---

<p align="center">
  <strong>Built in India, for India's languages.</strong><br>
  <a href="https://godfin.dev/sarvam-integration">Try the app</a> ·
  <a href="https://godfin.dev/sarvam-demo">Read more about the integrations</a> ·
  <a href="https://godfin.dev">godfin.dev</a> · <a href="https://github.com/oculusrex14/godfin-sarvam">GitHub</a> · <a href="https://www.sarvam.ai/year-end-hackathon">Sarvam Year-End Hackathon</a>
</p>
