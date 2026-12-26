# Privacy and responsible demo boundaries

GODFIN's full product is local-first. This public demo keeps that principle visible while using hosted Sarvam APIs only where consent is explicit.

## Day 2 · A fixed household

The questions, answers and supporting figures are public examples. The walkthrough reads them locally. It cannot access a visitor’s ledger or make a payment. The annual estimate uses twelve months at the rounded ₹830 rate. Usage is unknown. A person would need to check files, backups and dependencies before making a change.

Running the [CLI](../examples/day-2/token-factory.mjs) with `--live` and your own key sends a question and selected example figures to Token Factory. That optional command can consume credits. The key stays in the process environment. No key is needed for browser playback or offline replay.

## Day 1 · What stays in the browser

- The example ledger of three debtors and three invoices.
- Invoices, bills, payments and narration settings the visitor edits.
- Source bill preview data, kept in memory for the current session.

The browser sends no ledger data to a GODFIN server. Resetting the example clears the local state and restores the bundled starting point.

## What is bundled

The film, featured bill, 20 audio clips and structured extraction manifest are static files. They were generated from real Sarvam calls and ship with the repository. The hosted judge page reads these files directly, so exploring it does not spend the deployer's Sarvam credits or send a visitor's data to the cloud.

## What happens in live API routes

Live routes exist for deployers who connect their own Sarvam account. They run only when `SARVAM_API_KEY` is configured server-side.

- A document sent to `/api/sarvam-demo/extract` is forwarded to Sarvam Document AI after explicit consent.
- A recording sent to `/api/sarvam-demo/transcribe` is forwarded to Saaras v4 after explicit consent.
- A narration request sends the English template to Mayura and the verified text to Bulbul when a language other than English is selected.

The key is never sent to the browser. The server returns no raw upstream error body and logs only a generic message.

## Limits in this repository

- This is a single-user hackathon demo. It has no accounts, roles, billing, recovery or multi-tenant isolation.
- The server-side rate guard is held in memory per instance. A public deployment with a shared key should add durable limits in front of the API.
- Browser `localStorage` is not a secure vault. Real GODFIN customer data stays outside this public repository.
- Uploaded documents and audio in the demo are processed only for the current live request. The demo does not implement long-term retention controls for a production service.
- Real financial records and real API keys should never be committed or shown in a recording.

## Consent copy

The scan and voice dialogs explain that the cloud step sends the bill or recording to Sarvam servers and that this is not on-device processing. The privacy and Edge sections explain that GODFIN has requested access to Sarvam Edge for future on-device processing.
