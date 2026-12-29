# Data handling

## Hosted trial at [godfin.dev/try](https://godfin.dev/try)

The household and tax case use fictional records. Explore without a key to edit the sample ledger or listen to recordings. The microphone is optional. Use made-up details, avoid other people’s voices and never upload a real financial document.

Live actions can use Sarvam credits. Your browser sends the key in a request header to GODFIN’s trial server, which uses it for requests to Sarvam. Depending on the action, input can include a recording, editable transcript, question, selected text, image, practice records or workspace identifiers. Diallo uses your spoken question to select a supported explanation. The tax calculation runs in the app.

The app holds your key in tab memory. **Manage key → Remove key** clears it. **Reset** or reload clears the key and the temporary household. These actions cannot undo a provider charge, delete a completed dub or erase data already received by the provider. Check the provider account before retrying an interrupted paid job. A Voice Agents test uses one web session with your own configured agent. No outbound phone call is placed.

## Hosted recorded examples

The website uses saved results and example figures. [Day 1](https://godfin.dev/sarvam-integration-day1) includes a [public sample invoice](../public/sarvam-demo/featured-bill-SOURCE.txt). [Day 2](https://godfin.dev/sarvam-integration-day2) uses prepared questions. Day 3 uses a saved receipt.

[Day 4](https://godfin.dev/sarvam-integration-day4) plays recordings and shows two fixed bank examples. The contact and voice approvals are part of the story. The website makes no phone calls and has no access to Gmail or a bank. It cannot verify a real payment. No real person’s voice was cloned.

Day 5 uses fixed figures in both tax layouts. They stay inside the page, with no access to your desktop or tax account.

## Opt-in requests in the local integration app

| Entry | Default | What a new request sends |
| --- | --- | --- |
| Day 1 API | Disabled | A selected file after consent, a voice note after consent, or supplied narration data |
| Day 2 app | Disabled | A chosen example question with selected figures, or a printed renewal offer followed by a numeric comparison |
| Day 3 app | Disabled | One supplied voice note, its transcript and the two storage entries for comparison |
| Day 4 · Conversations | Disabled | The two supplied clips and figures for one conversation, or a selected practice line for translation and speech. A web session can send microphone audio. English captions require a separate choice to translate each completed Kannada turn. |
| Day 4 · [Hear Diallo](../src/app/api/voice-copy/route.ts) | Separate approval | The [fictional owner’s recording](../public/calls/quote.wav) and a fixed English or Kannada line. The app accepts no personal voice upload or custom text. It creates no permanent voice. |
| Day 4 · [Payment check](../src/app/api/payment-check/route.ts) | Disabled | Invoice GF-104, Meera’s reported amount and either one sample credit or an empty list go to Prism. No email, bank account or contact list is connected. |
| Day 4 · Family plan | Disabled | Voice Agents receives an approved question or microphone audio. Content Studio receives a separate English memo for the Hindi dub. |
| Storage offers | Disabled | Fixed requests to Apple and Microsoft India, then three public offers and four fixed requirements to Gemma 4. No personal query or chosen size. |
| Household check | Disabled | Two fixed plan summaries to Prism. On a likely overlap, one approved Bulbul question to Content Studio. Sharing decisions stay local. |
| Day 5 · GLM-5.3 | Disabled | One of four fixed salary, deduction and tax payment examples. Only the local app can request a new proposal. No documents or screen capture. |
| Day 5 · Cowork | Disabled | One of two fixed salary and TDS comparisons. A temporary agent uses three local tools. No real documents, portal, tax ID or bank details. |
| Optional Day 2 CLI | Offline replay | One approved question and its figures when invoked with `--live` |

In the local app, live requests require `SARVAM_DEMO_ENABLED=true` and your own key. The app asks for consent before sending anything to Sarvam. Running a day’s command sends that day’s included examples.

Run the app only on your own computer. Keep your key private. Repeated clicks can incur charges. Revoke any exposed key.

Clearing the Kannada transcript removes it from the screen. Downloads and any copy held by the provider are separate. Use only the example details. The app sends no reminders, moves no money and places no orders.

## Public material

This repository contains the integration app, examples, recordings and selected results. It excludes customer records and private credentials. The [public scope test](../tests/public-scope.test.mjs) checks the file list and selected output fields. [Sarvam Edge](SARVAM_EDGE.md) is a proposed on-device option.

## Practice tax files

The credit check uses fixed figures. Downloads are plain text prepared on your device. No mail client opens. The exercise accepts no taxpayer ID, attachments, bank details or login credentials. A live Cowork run can only ask for the three [practice actions](DAY_5.md#live-contract-and-limits). Nothing signs, submits or pays. Keep any saved files in a location you control.
