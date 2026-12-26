# Architecture

## Overview

This repository is a single Next.js 15 App Router application. It avoids GODFIN's private desktop shell, bank-statement engine, accounts, billing and unrelated product surfaces.

```text
App Router
  /                                  same landing experience as /sarvam-demo
  /sarvam-demo                       five-day roadmap
  /sarvam-day1                       film, receivables, language tools and Edge section
  /sarvam-demo/day-2                 film and eight recorded AI answers
  /sarvam-integration?view=…&flow=…  app-style walkthrough, deep links open each dialog
  /api/sarvam-demo/status            configuration and capability status
  /api/sarvam-demo/extract           live Document AI adapter
  /api/sarvam-demo/transcribe        live Saaras v4 adapter
  /api/sarvam-demo/narrate           live Mayura plus Bulbul narration
```

## Day 2 · Advisor and Companion

The [Day 2 page](../src/app/sarvam-demo/day-2/page.tsx) supplies the film, captions and context. Its [question picker](../src/app/sarvam-demo/day-2/questions.tsx) reads only the eight [recorded replies](../examples/day-2/answers.json). It never reads the Day 1 ledger, imports the desktop app, asks for credentials or calls a model.

The separate [Token Factory example](../examples/day-2/token-factory.mjs) runs under Node.js. It replays a selected answer by default. Only an explicit `--live` command with a key sends a question and its evidence to `POST /v2/chat/completions`. The request omits the recorded reply and next step. A reply has no path to a write operation. See [Day 2](DAY_2.md) for the model selection and local inference design.

## Day 1 · Browser layer

`src/components/sarvam-demo/App.tsx` is the main client surface. It loads the example ledger from `browserLedgerApi.ts`, filters invoices and debtors, opens review dialogs and manages narration playback.

`browserLedgerApi.ts` persists no server session. It keeps the ledger in `localStorage` under `godfin-sarvam-demo-ledger-v2`, creates sample debtors and invoices on first load, and handles payments, undo, archive guards and deletion with integer minor units. Source previews use in-memory blobs for the current browser session.

`src/components/sarvam-demo/Dialogs.tsx` contains the shared dialog entry points.

- **ScanDialog** loads the featured bill, requests consent and displays the prebuilt Document AI result as an editable invoice form.
- **VoicePaymentDialog** plays the featured note, requests consent and reveals the prebuilt Saaras transcript with editable payment fields.
- **InvoiceDialog**, **PaymentDialog**, **DebtorDialog** and **SourceDialog** cover manual ledger operations and source preview.

`src/components/sarvam-integration/SarvamIntegrationPreview.tsx` places the walkthrough inside the GODFIN app-style chrome and reads `view` and `flow` query parameters. It is a presentation shell. Links outside the Sarvam workflow point to the live GODFIN site.

## Styling and media

`src/app/sarvam-demo/sarvam-demo.css` contains the page layout, responsive spacing, film player, cards, ledger, privacy band and Edge section. `src/app/sarvam-integration/sarvam-integration.css` adds the dark app-style navigation and walkthrough shell.

The 50-second film is a poster-first native `<video>` element with MP4 and WebM sources plus an English WebVTT caption track. The same files live in `public/video/` and are served directly by Next.js.

## Sarvam server layer

`src/lib/sarvam-demo-core.ts` is shared by the browser ledger and server routes. It provides language codes, voice selection, the Document AI schema, upload sniffing, URL validation, deterministic narration templates and the numeric guard.

`src/lib/sarvam-demo-server.ts` is the live adapter. It reads `SARVAM_API_KEY`, `SARVAM_BASE_URL` and `SARVAM_DEMO_ENABLED` on the server, calls Sarvam with bounded timeouts and response sizes, normalises results and maps upstream failures into safe JSON errors.

`src/lib/sarvam-demo-guard.ts` keeps a per-instance in-memory limit for each live bucket. It is suitable for a hackathon deployment and documented as such. A production deployment sharing one key should add a durable rate-limit store at the platform or application layer.

## Request flow

### Hosted walkthrough

```mermaid
sequenceDiagram
  participant Visitor
  participant UI as GODFIN UI
  participant Store as Browser ledger
  participant Media as Bundled Sarvam outputs
  Visitor->>UI: Scan bill, play voice note or hear summary
  UI->>Media: Read verified bill, audio or manifest
  Media-->>UI: Structured fields, transcripts or audio
  Visitor->>UI: Review and approve
  UI->>Store: Save invoice or partial payment
  Store-->>UI: Updated totals and debtor state
```

### Live API route with BYOK

```mermaid
sequenceDiagram
  participant Client
  participant Route as Next.js route handler
  participant Guard as Validation and rate guard
  participant Sarvam as Sarvam APIs
  Client->>Route: File, consent and ledger data
  Route->>Guard: Size, type, consent and limit checks
  Guard->>Sarvam: Server-side request with API key
  Sarvam-->>Guard: Structured JSON or audio
  Guard-->>Route: Normalized result
  Route-->>Client: Reviewable draft or audio payload
```

## Data model

The browser ledger mirrors the small subset needed for the demo.

- **Debtor.** Name, optional contact and notes, archive timestamp.
- **Invoice.** Invoice or bill number, counterparty, issue and due dates, currency, integer subtotal, tax, total, paid and outstanding amounts, optional line items and payments, and optional source or extraction metadata.
- **Payment.** Integer amount, ISO date, method, optional note and idempotency key.

Invoice status is derived from the totals. A payment cannot exceed the outstanding balance. Archiving a debtor with an open balance is refused. Reset restores the three-debtor example.

## Security and trust boundaries

| Boundary | Control |
|---|---|
| Browser to Sarvam | The hosted browser makes no Sarvam call. It reads bundled assets only. |
| Server to Sarvam | The key lives only in server environment variables. Remote base URLs must be HTTPS. Redirects are disabled. |
| Uploads | Size caps, declared MIME checks and magic-byte sniffing happen before any live upstream request. |
| Consent | Scan and transcription routes reject missing consent with HTTP 422. |
| Output | JSON and audio responses are bounded. UI fields remain editable and never auto-save. |
| Finance math | Integer minor units, overpayment rejection, payment replay safety and narration number checks are ordinary deterministic functions. |
| Browser data | Demo state stays in `localStorage`. No GODFIN account, server database or customer vault is included. |

See [PRIVACY.md](PRIVACY.md) for the visitor-facing boundary explanation.
