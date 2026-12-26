# Day 2 · Diallo and the ₹830 question

[Watch the 82-second film](../public/video/godfin-sarvam-day2-film.mp4) · [English captions](../public/video/godfin-sarvam-day2-film.en.vtt) · [Eight recorded replies](../examples/day-2/answers.json) · [Runnable example](../examples/day-2/token-factory.mjs)

What if GODFIN could explain a renewal while you were checking your budget? The July household pays about ₹830 a month for cloud storage. There’s no recent usage check. A useful assistant can ask the owner to check that plan before 12 September and show what a year on pause would mean. It cannot infer that the files are disposable.

The film uses “this month” throughout. The example behind it is July 2026. The short lines on screen condense the saved responses. You can compare the full text and supporting figures in the walkthrough.

## What you can try

[Open Advisor](https://godfin.dev/sarvam-integration-day2), [talk to Diallo](https://godfin.dev/sarvam-integration-day2/dashboard?companion=chat) or [check subscriptions](https://godfin.dev/sarvam-integration-day2/subscriptions). Pick a question and open **Check the figures** to see its evidence. No provider account is needed. [Watch the film and read about Day 2](https://godfin.dev/sarvam-demo/day-2).

| Experience | What you can ask | Recorded model |
| --- | --- | --- |
| Advisor | Where did the money go? Are the budgets on track? Which habit deserves attention? Where could I save? | `sarvam-105b` |
| Companion | Ask Diallo for a check-in, progress towards a goal or a review of regular payments. | `sarvam-105b-conversations` |
| Subscriptions | How much do confirmed plans cost? Which renewal warrants a check? | `sarvam-105b` |

These replies were recorded through Sarvam Token Factory for a fixed July 2026 household. The wording is preserved. Only the question, response, model, next step, evidence, workflow and example ID are included. The film uses an instrumental score, motion graphics and sound effects.

## Try the model boundary

Use Node.js 22 or later. The script runs from the repository root without installing packages.

```bash
node examples/day-2/token-factory.mjs --list
node examples/day-2/token-factory.mjs where-money-went
node examples/day-2/token-factory.mjs goal
node examples/day-2/token-factory.mjs audit
```

Replay is the default even when an API key is present. For a **new, billable** request, review the question’s `evidence` in [answers.json](../examples/day-2/answers.json), supply your own `SARVAM_API_KEY` through your shell or secret manager, and run one command with `--live`.

```bash
node examples/day-2/token-factory.mjs save-more --live
```

To try a different model, choose a supported ID from the [Token Factory catalogue](https://docs.sarvam.ai/api/token-factory). This example uses `gemma4`.

```bash
node examples/day-2/token-factory.mjs save-more --live --model=gemma4
```

A live invocation sends one POST to `https://api.sarvam.ai/v2/chat/completions`. The subscription key is a request header. The body contains the selected model, short system instructions, the question and just that example’s displayed figures. The script sets `reasoning_effort` to `none` only on the Sarvam 105B base model. It has a timeout, rejects redirects and prints a plain-text answer. No response is automatically saved.

The small request illustrates the integration. The original recording session used a broader household summary. A fresh response can differ in coverage and wording. For example, a renewal date missing from a question’s evidence should prompt a request for more context.

## Sarvam at the heart of GODFIN’s AI

```mermaid
flowchart LR
  A["GODFIN computes the figures"] --> B{"Approve these fields?"}
  B -->|Yes| C["Sarvam 105B on Token Factory"]
  B -->|No| D["Stay in GODFIN"]
  C --> E["Advisor · budgets and renewals"]
  C --> F["Companion · quick check-ins"]
  E --> G["Review the answer and figures"]
  F --> G
  G --> H["You decide what to do"]
```

This is the proposed experience for a connected account. In the walkthrough, selecting a question reads a saved reply locally. There is no control path from an answer to a payment or cancellation.

### Check the arithmetic

| Scope | Inputs | Cross-check |
| --- | --- | --- |
| July cash flow | ₹44,000 income, ₹10,000 dining, ₹1,000 entertainment | ₹33,000 left, 75% of income |
| Category budgets | ₹12,000 food limit, ₹1,500 entertainment limit | ₹2,000 + ₹500 left across those categories |
| Emergency fund | ₹8,000 out of ₹50,000 | 16% saved, ₹42,000 to go |
| Confirmed plans | ₹1,000 course, $10 storage valued at ₹830 for the example | ≈ ₹1,830/month, ≈ ₹21,960/year |
| Possible pause | 12 payments of about ₹830 | ≈ ₹9,960 if the plan can be paused for the full year |
| Earlier habits | Six flexible purchases of ₹500 or less from January to June | ₹1,860 in that period, separate from July |

The subscription screen excludes the unconfirmed streaming and power estimates. The 75% figure describes July cash flow. Category balances are spending limits and cannot be added to that cash flow again.

## Why open weights matter here

A local-first money app benefits from a stable interface between its own calculations and the model that describes them. A user could choose a hosted provider, a private inference server operated by their organisation or, on capable hardware, a local runtime. Keeping the data contract small makes each choice easier to evaluate.

1. **Start with a field list.** GODFIN computes balances and chooses period-specific facts. Display the dates, currency and values for approval. Omit bank statements, authentication material, personal identifiers and account numbers.
2. **Keep the provider replaceable.** A hosted adapter can call Token Factory. A self-hosted adapter can serve compatible weights behind the same request and response contract. Pin the exact model revision, check its licence, and test the tokenizer and chat template. Keep secrets and connection settings outside the UI.
3. **Check what comes back.** Compare amounts, dates, currency and periods against approved facts. Recompute ratios locally. If evidence is missing, show the figures and ask the user to clarify. Present suggestions as text. Never execute generated commands or treat model output as consent.
4. **Evaluate before shipping.** Repeat these eight questions with missing fields, changed months and mixed-language prompts. Measure number accuracy, time to first token, peak memory, throughput and cost. Inspect logs, telemetry, network egress and retention for every deployment.
5. **Keep offline use viable.** Evaluate the target hardware before choosing an open model. A 105B model needs substantial resources. Validate model size, quantisation, context memory and hardware before offering a local option. Retain ordinary GODFIN reports whenever a model is unavailable.

This project demonstrates hosted recordings and an optional CLI call. Self-hosted inference is a design option. The desktop product remains independent of the hackathon.

## Reproduce the checks

```bash
node --test tests/token-factory.test.mjs
npm run verify
```

The tests check all eight replays without external requests, confirm the scoped payload and API key header using an in-process transport, and verify the captions and film. See [Sarvam 105B](https://docs.sarvam.ai/api/token-factory/models/sarvam-105b) and the [Day 1 integration notes](SARVAM_INTEGRATION.md).
