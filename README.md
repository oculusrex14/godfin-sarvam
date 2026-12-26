<a href="https://godfin.dev/sarvam-demo/day-2"><img src="public/video/godfin-sarvam-day2-film.poster.webp" alt="GODFIN × Sarvam · The ₹830 question · Watch the Day 2 film" width="100%"></a>

# GODFIN × Sarvam · Save More Money

**An annual plan promises two months free. What if you only need nine?** Give GODFIN a renewal notice. Gemma 4 reads the prices, GODFIN compares the actual term and Sarvam 105B explains why paying monthly would leave ₹830 in your pocket.

[Run the integration app](#run-the-integration-app) · [Day 2 call evidence](examples/day-2/verified.json) · [Try the interactive demo](https://godfin.dev/sarvam-integration-day2) · [Watch the film](https://godfin.dev/sarvam-demo/day-2)

## What you can verify

This repository **runs a local Next.js app with live Sarvam calls**. The UI, HTTP routes, example inputs and checks are all here. The public website separately plays prebuilt examples, so visitors never use anyone’s API credits. The full GODFIN product stays private.

| Product | Try this in the local app | Provider call | Evidence |
| --- | --- | --- | --- |
| **Token Factory · Gemma 4 31B** | [Compare plans](src/app/DayTwo.tsx) reads [this image](public/renewal.png). The open model is required for this action. | [`gemma4` · POST /v2/chat/completions](src/lib/day-2.ts) | [Two prices from the image](examples/day-2/verified.json) |
| **Sarvam 105B** | [Ask Advisor or Diallo](src/app/DayTwo.tsx) about spending or a goal. Also explains the checked plan comparison. | [`sarvam-105b` and `sarvam-105b-conversations` · POST /v2/chat/completions](src/lib/calls.ts) | [Three replies with token counts](examples/day-2/verified.json) |
| **Document AI** | [Read a bill](src/app/DayOne.tsx) and check four lines against the image. | [POST /doc-ai/v1/job/extract · status · results](src/app/api/sarvam-demo/extract/route.ts) | [₹3,170.30](examples/day-1/verified.json) |
| **Saaras v4** | [Hear a payment](src/app/DayOne.tsx) and compare it to the returned transcript. | [POST /speech-to-text](src/app/api/sarvam-demo/transcribe/route.ts) | [₹4,000 by UPI](examples/day-1/verified.json) |
| **Mayura** | [Listen in Hindi](src/app/DayOne.tsx) translates the wording. GODFIN checks the amounts. | [POST /translate](src/lib/sarvam-demo-server.ts) | [Hindi text](examples/day-1/verified.json) |
| **Bulbul v4 Flash** | Play the returned Hindi audio in the same view. | [POST /text-to-speech](src/app/api/sarvam-demo/narrate/route.ts) | [WAV size and digest](examples/day-1/verified.json) |

## Run the integration app

Use Node.js 22 or newer. Run this on your own computer.

```sh
git clone https://github.com/oculusrex14/godfin-sarvam.git
cd godfin-sarvam
npm ci
cp .env.example .env.local
npm run dev
```

Open [127.0.0.1:5312](http://127.0.0.1:5312). With calls off, try 9, 10 and 12 months. Compare the totals without a key.

**For live checks**, set `SARVAM_DEMO_ENABLED=true` and your own `SARVAM_API_KEY` in `.env.local`. Restart the server. Select a day, read the data notice, tick consent and run an action. Sarvam charges the configured account at [its published rates](https://docs.sarvam.ai/api/getting-started/pricing). The receipt under each answer shows the actual upstream requests.

From a second terminal, verify the **same HTTP routes** without clicking through the UI. Each command below makes fresh, billable calls using only supplied examples.

```sh
npm run live -- --day 2
npm run live -- --day 1
```

[The checker](scripts/live.mjs) fails on an absent call or an incorrect result. Add `--save` to replace a local receipt after success. For offline checks use `npm run verify` with the dev server stopped. CI runs without a Sarvam key.

## Follow the build

| Day | Money question | Try the app | Read more & watch | Implementation |
| --- | --- | --- | --- | --- |
| 1 · Dec 25 | Who still owes me money? | [Bills & payments](https://godfin.dev/sarvam-integration-day1) | [Day 1 · 50s](https://godfin.dev/sarvam-day1) | [Voice and documents](docs/SARVAM_INTEGRATION.md) |
| 2 · Dec 26 | Is the annual plan actually cheaper? | [Advisor & Companion](https://godfin.dev/sarvam-integration-day2) | [Day 2 · 82s](https://godfin.dev/sarvam-demo/day-2) | [105B and Gemma 4](docs/DAY_2.md) |

### Next on the roadmap

The following are planned checkpoints. Only the table under **What you can verify** lists tested integrations in this revision.

- **Dec 27 · One breath.** Dictate captures a lunch, a budget and a subscription together. Prism checks whether that subscription is already in the list.
- **Dec 28 · Ask before you cancel.** Voice Agents checks who still needs the backups. Content Studio dubs a family recap into Hindi.
- **Dec 29 · The ₹12,000 gap.** Cowork rehearses a job change across two employers. A missing tax credit stops the practice return for review.

[Five-day roadmap](https://godfin.dev/sarvam-demo) · [Review guide](docs/DEMO_GUIDE.md) · [Architecture](docs/ARCHITECTURE.md) · [Data handling](docs/PRIVACY.md) · [Security](SECURITY.md) · [License](LICENSE)

Sarvam Year-End Hackathon · Track 03. This repository contains a focused integration app, its evidence and presentation media. No private ledger, customer records, desktop application or production credentials are required.
