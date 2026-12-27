# Track 03 · Save More Money

[Setup and verified product table](../README.md) · [Walkthrough](DEMO_GUIDE.md) · [Privacy](PRIVACY.md)

| Day | Open the code | Reproduce from a second terminal | Inspect the returned evidence |
| --- | --- | --- | --- |
| 1 | [Invoice, payment and Hindi balance](../src/app/DayOne.tsx) | `npm run live -- --day 1` | [Document AI, Saaras, Mayura, Bulbul](../examples/day-1/verified.json) |
| 2 | [Advisor, Companion and renewal comparison](../src/app/DayTwo.tsx) | `npm run live -- --day 2` | [Sarvam 105B, Token Factory using Gemma 4](../examples/day-2/verified.json) |
| 3 | [One note, three drafts](../src/app/DayThree.tsx) | `npm run live -- --day 3` | [Dictate and Prism Decisions](../examples/day-3/verified.json) |
| 4 | [A family storage decision](../src/app/DayFour.tsx) | `npm run live -- --day 4` | [Voice Agents and Content Studio](../examples/day-4/verified.json) |
| 5 | [A two-employer tax rehearsal](../src/app/DayFive.tsx) | `npm run live -- --day 5` | [Cowork, Prism and 105B](../examples/day-5/verified.json) |

## Three extra checks

- **Content Studio alone** runs with the standard key. [Open the app action](../src/app/DayFour.tsx#L172-L189), [see the dubbing job](../src/lib/day-4.ts#L69-L117), [inspect every step](../examples/day-4/verified.json#L49-L125), then compare [English](../public/day-4-recap.wav) and [Hindi](../public/day-4-hindi.wav). [Run just the dub](DAY_4.md#check-content-studio-without-a-voice-agents-account) with `npm run studio -- --confirm`.
- **Ask by voice** sends a short question to [Dictate](../src/lib/voice-question.ts). Check the [two versions](../examples/day-2/dictate.json) before running Advisor.
- **Ask Gemma 4 what matters** returns [two questions](../examples/day-3/interview.json). Then [compare prices](../examples/day-3/offers.json) for the plans that meet the stated need.

## Inspect a run

1. Start with the [11-product table](../README.md#what-you-can-verify). Follow the button to its handler and check the matching receipt above. The receipt gives the application route, input selection, upstream request paths, HTTP statuses, elapsed milliseconds and selected results.
2. Run `node --test tests/verified-calls.test.mjs` offline. Run `npm run verify` for the full suite, including file boundaries and WAV hashes.
3. To repeat a paid run, configure local keys and choose one command. [Day 4](DAY_4.md) requires a separate Voice Agents key. [Day 5](DAY_5.md) needs permission to create and remove temporary Cowork resources. The app shows a request log under the result, populated from its `X-Sarvam-Calls` response header.

`api.sarvam.ai` handles regular requests. Voice grants use `apps.sarvam.ai` and a signed web socket. Dubbing transfer paths are placeholders for signed storage URLs. Cowork uses `chat.sarvamclaw.sarvam.ai`. Braces replace private identifiers. The two 105B variants count as one product. Token Factory uses the separate Gemma 4 open model to read a renewal image.

These commands use a configured local server and incur charges. A reviewer can also follow the buttons from [the app shell](../src/app/CallPanel.tsx). The hosted examples are safe to explore without a key.

The receipts are application-generated records of successful runs. They omit credentials, signed URLs, provider identifiers and raw audio. They are reproducible with independent keys and are not certificates from the provider.
