# GODFIN × Sarvam · Save More Money

**Track 03 · Sarvam Year-End Hackathon**

[Try the app](https://godfin.dev/sarvam-integration) · [Read more about the integrations](https://godfin.dev/sarvam-demo) · [Public repository](https://github.com/oculusrex14/godfin-sarvam)

## What we built

GODFIN helps people collect what they’re owed and decide what they can save. Day 1 turns a bill or a spoken payment note into a ledger entry you can review. Day 2 lets Advisor and Diallo explain a month of spending, check a savings goal and point out a recurring cost worth investigating.

| Checkpoint | Walkthrough | Code and evidence |
| --- | --- | --- |
| Day 1 · Receivables in your language | [50-second film](../public/video/godfin-sarvam-film.mp4) · [Captions](../public/video/godfin-sarvam-film.en.vtt) | [Document AI, Saaras, Mayura and Bulbul](SARVAM_INTEGRATION.md) · [API client](../src/lib/sarvam-demo-server.ts) |
| Day 2 · The ₹830 question | [82-second film](../public/video/godfin-sarvam-day2-film.mp4) · [Captions](../public/video/godfin-sarvam-day2-film.en.vtt) | [Token Factory and Sarvam 105B](DAY_2.md) · [CLI](../examples/day-2/token-factory.mjs) · [Eight recorded answers](../examples/day-2/answers.json) |

## The savings example

Two confirmed plans cost about ₹1,830 a month. The course has recent activity. The ₹830 storage plan has no usage check. If the household confirms it can safely pause the plan, twelve months at that price could save about ₹9,960. GODFIN makes the calculation visible and leaves the decision to the household.

## Reproduction

Use Node.js 22 or newer. Run `npm ci` and `npm run verify`, then `npm run dev`. The [walkthrough guide](DEMO_GUIDE.md) covers both checkpoints. Run `node examples/day-2/token-factory.mjs audit` for an offline example without installing dependencies.

Browser interactions use recorded outputs. New hosted requests require a key. The public repository is self-contained and includes no customer records or private application runtime. Days 3–5 are planned work. Sarvam Edge access has been requested.
