# Judge walkthrough

## Day 2 · The ₹830 question

[Watch the 82-second film](../public/video/godfin-sarvam-day2-film.mp4) or open [Day 2](http://localhost:3000/sarvam-demo/day-2) after starting the project locally.

1. Choose **Advisor** and ask about spending. Open **Check the figures** to trace the ₹33,000 left to ₹44,000 income and ₹11,000 spending.
2. Choose **Companion** and check the emergency fund. ₹8,000 towards ₹50,000 equals 16%.
3. Open the subscription review. The course has two recent uses. The storage plan has no recorded usage check. Ask what you would need to verify before pausing it.
4. Compare the [eight replies](../examples/day-2/answers.json) with the film. The recording uses shorter on-screen lines. The interactive page keeps the original replies.

Read the [Day 2 integration guide](DAY_2.md) to try the API separately or replay the examples offline.

## Day 1 · One-minute path

1. [Read more about the integrations](https://godfin.dev/sarvam-demo) or watch the [50-second Day 1 film](../public/video/godfin-sarvam-film.mp4).
2. Choose **Try the app** or **Scan a bill** to open the interactive demo at [godfin.dev/sarvam-integration](https://godfin.dev/sarvam-integration), or open the scan flow directly.
3. Confirm the featured bill is uploaded, tick the consent box and choose **Send to Sarvam Document AI**.
4. Review the 4 line items, ₹3,170.30 total, vendor, buyer and page citations. Save the invoice to the example ledger.
5. Open the voice payment flow, tick consent and choose **Transcribe with Saaras v4**. Check the transcript and amount hint, then record the reviewed payment.
6. Choose a language and press **Hear summary**, or use **Read more about the integrations** to return to the landing page first. Listen to the Bulbul v4 Flash playback and check that the numbers match the ledger.
7. Visit the Edge section to see why GODFIN has requested access to Sarvam's on-device stack.

## Direct links

| Step | Link |
|---|---|
| Try the app | [Open the interactive demo](https://godfin.dev/sarvam-integration) |
| Film and landing page | [Read more about the integrations](https://godfin.dev/sarvam-demo) |
| Scan featured bill | [Open Document AI flow](https://godfin.dev/sarvam-integration?view=invoices&flow=scan) |
| Transcribe payment note | [Open Saaras flow](https://godfin.dev/sarvam-integration?view=invoices&flow=voice) |
| Hear portfolio summary | [Open narration flow](https://godfin.dev/sarvam-integration?view=invoices&flow=summary) |
| Jump to narration controls | [Open landing at narration](https://godfin.dev/sarvam-integration?view=invoices&flow=narrate) |
| Browse debtors | [Open debtor view](https://godfin.dev/sarvam-integration?view=debtors) |

## Two-minute path with manual controls

After saving the featured bill, open **Invoices and debtors** below the summary. Switch between **Invoices** and **Debtors**, search for a debtor and filter by status. Open **Details** on an invoice to see its line items and payments. Record or undo a partial payment. Then choose a narration language and compare the readable 11-language coverage with the number totals in the ledger.

The initial ledger has three example debtors and three invoices. **Reset example** returns it to the starting state.

## What the judges should notice

- The bill is not saved automatically after Document AI extraction. Human review is required.
- Saaras v4 returns text. GODFIN does not submit the payment until the reviewed form is accepted.
- Mayura translates the sentence template while GODFIN computes and verifies amounts afterwards.
- Bulbul v4 Flash narration always has a readable text alternative.
- The film and hosted walkthrough use verified bundled outputs. Visitors do not spend Sarvam credits.
- The public repository contains the live server adapters, request tests and consent handling for all four Sarvam models.
- Sarvam Edge is documented as a proposed on-device fit with access requested. It is not claimed as shipped.

## Local reproduction

```bash
npm ci
npm run verify
npm run dev
```

Open `http://localhost:3000`. To exercise live routes, add your own server-side key to `.env.local` as described in the README.
