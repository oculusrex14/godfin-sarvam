# GODFIN × Sarvam · Track 03 · Save More Money

[Follow the build](https://godfin.dev/sarvam-demo) · [Try the full GODFIN demo](https://godfin.dev/demo)

| Checkpoint | Try it | Film and API evidence |
| --- | --- | --- |
| [Day 1 · Receivables](https://godfin.dev/sarvam-day1) | [Bills and payments](https://godfin.dev/sarvam-integration-day1) | [50-second film](../public/video/godfin-sarvam-film.mp4) · [Document AI, Saaras, Mayura and Bulbul](SARVAM_INTEGRATION.md) · [API calls](../src/lib/sarvam-demo-server.ts) |
| [Day 2 · The ₹830 question](https://godfin.dev/sarvam-demo/day-2) | [Advisor and Companion](https://godfin.dev/sarvam-integration-day2) | [82-second film](../public/video/godfin-sarvam-day2-film.mp4) · [Token Factory and Sarvam 105B](DAY_2.md) · [CLI](../examples/day-2/token-factory.mjs) |

Two confirmed plans cost about ₹1,830 a month. The online course has recent activity. The ₹830 storage plan has no usage check. If the household can pause it for a full year at that price, it could keep about ₹9,960.

## Reproduction

Run `node examples/day-2/token-factory.mjs audit` with Node.js 22 or later for a recorded reply. For the full test suite, run `npm ci` and `npm run verify`. See the [guide](DEMO_GUIDE.md) for both interactive examples. Browser playback does not need a key. A new API call requires explicit opt-in.

Days 3–5 are planned. GODFIN has requested access to Sarvam Edge.
