# Day 2 · The ₹830 question

[Run locally](../README.md#run-the-integration-app) · [Live HTTP evidence](../examples/day-2/verified.json) · [Try the app](https://godfin.dev/sarvam-integration-day2) · [Watch the film](https://godfin.dev/sarvam-demo/day-2) · [Captions](../public/video/godfin-sarvam-day2-film.en.vtt)

## Ask by voice

Open **Advisor & Diallo → Ask by voice**. [Listen to the 6.2-second question](../public/advisor-question.wav). The [Dictate route](../src/app/api/day-2/dictate/route.ts) sends only that clip to [Dictate with the clean preset](../src/lib/voice-question.ts). It returned [the original words and the clean question](../examples/day-2/dictate.json). Hear “um” and “uh” disappear from the text. The recording is unchanged.

Review the wording. **Use in Advisor** selects the corresponding savings question. **Run Sarvam 105B** makes a separate request with the checked question and the matching figures. If the wording changes the meaning or the transcription is degraded, the route stops. No microphone or automatic send.

## Give the annual offer a fair test

Select **Compare plans** and set the length of use. The slider compares two printed prices without a network call. **Run both models** then sends the [renewal notice](../public/renewal.png) to [Gemma 4 31B](https://docs.sarvam.ai/api/token-factory/models/gemma-4-31b) on Token Factory. Its job is to read the image. The route rejects a malformed answer, a price mismatch or an invalid term. Only a verified pair enters the comparison. [Sarvam 105B](https://docs.sarvam.ai/api/token-factory/models/sarvam-105b) receives the resulting numbers and explains the trade-off.

| Use | Monthly total | Annual upfront | Lower cost |
| --- | ---: | ---: | --- |
| 4 months | ₹3,320 | ₹8,300 | Monthly by ₹4,980 |
| 9 months | ₹7,470 | ₹8,300 | Monthly by ₹830 |
| 10 months | ₹8,300 | ₹8,300 | Equal |
| 12 months | ₹9,960 | ₹8,300 | Annual by ₹1,660 |

This assumes a full upfront fee with no pro-rata refund and a monthly plan that can end after the selected term. The original subscription example uses a $10 charge converted to approximately ₹830. The comparison exercise uses a separate fixed rupee offer.

## Follow a question through the app

1. [DayTwo](../src/app/DayTwo.tsx) displays the facts for the chosen question. Advisor covers spending, budgets and habits. Diallo covers a quick check-in, emergency fund progress and renewals.
2. [POST /api/day-2](../src/app/api/day-2/route.ts) accepts a known question ID or an integer term from 1 to 12 after explicit consent. The server selects the model, facts and image.
3. [askAdvisor and reviewRenewal](../src/lib/day-2.ts) build the requests. Only the question and its evidence are read from the [eight cases](../examples/day-2/answers.json). The saved answer and next step stay out of the model input.
4. [chat](../src/lib/calls.ts) sends [POST /v2/chat/completions](https://docs.sarvam.ai/api/token-factory/chat-completions) with a server key. Advisor uses `sarvam-105b`. Diallo uses `sarvam-105b-conversations`. The image step uses `gemma4` every time. The two 105B variants represent one product.
5. The UI renders fresh text, returned model ID and a [request-scoped receipt](../src/lib/tracing.ts). It clears the answer when the question or term changes. No cancellation or transfer is available.

## Reproduce the evidence

Start the configured [local app](../README.md#run-the-integration-app), then run `npm run live -- --day 2`. The [runner](../scripts/live.mjs) calls the app three times. It checks the ₹33,000 left after spending, the ₹42,000 emergency-fund gap and both model calls behind the nine-month comparison. Wording and timings vary. [The recorded run](../examples/day-2/verified.json) includes exact text and usage for comparison. [Offline tests](../tests/day-2.test.ts) cover all eight selections, concurrent receipts, an incorrect image result and the unavailable service.

The website plays a separate prebuilt experience with July 2026 example numbers. The [film](../public/video/godfin-sarvam-day2-film.mp4) uses month-neutral captions. The optional [command-line explorer](../examples/day-2/token-factory.mjs) remains available for reading old answers offline. The evidence above comes from the app routes.

## Where open weights could fit

A self-hosted model could sit behind the same small evidence interface. Keep amounts, currency conversion and dates deterministic. Run the eight questions and renewal image through the candidate before switching. Measure price-reading accuracy, unsupported claims, latency and memory at the target quantisation. A 105B deployment requires substantial compute. This release uses hosted inference and makes no claim of running those weights on a laptop.
