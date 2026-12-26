# Sarvam API examples

The public code demonstrates the Sarvam calls in this release. The interactive examples run on [godfin.dev](https://godfin.dev/sarvam-demo). The website and desktop builds are separate from this project.

## Day 1 · Documents, speech and translation

| Call | Input | Result |
| --- | --- | --- |
| [Document AI](../src/app/api/sarvam-demo/extract/route.ts) | Consented document and a field schema | Structured fields, line items and page citations |
| [Saaras v4](../src/app/api/sarvam-demo/transcribe/route.ts) | Consented audio clip and optional language code | Transcript |
| [Mayura and Bulbul](../src/app/api/sarvam-demo/narrate/route.ts) | Language, narration scope and figures | English reference, translated text where available and audio |
| [Status](../src/app/api/sarvam-demo/status/route.ts) | No input | Configuration state and capabilities |

The [server adapter](../src/lib/sarvam-demo-server.ts) makes bounded requests and keeps the subscription key on the server. [Schema and language helpers](../src/lib/sarvam-demo-core.ts) normalize responses and check that translated numbers match the source. The [guard](../src/lib/sarvam-demo-guard.ts) limits local API use per process. The handlers return data without writing financial records.

The [Day 1 outputs](../examples/day-1/outputs.json) include a bill, a transcript and narration examples. The included recordings allow review without a key. See [request shapes and safeguards](SARVAM_INTEGRATION.md).

## Day 2 · Token Factory

[DayTwo](../src/app/DayTwo.tsx) sends a selected ID or term to [POST /api/day-2](../src/app/api/day-2/route.ts). [The handler](../src/lib/day-2.ts) selects the evidence for Sarvam 105B or its conversations variant. For a renewal, Gemma 4 reads the supplied image first. Local code validates the prices and computes the totals before 105B explains them. Each new call leaves a [redacted trace](../examples/day-2/verified.json). See the [Day 2 guide](DAY_2.md).

## Day 3 · Dictate and Prism Decisions

[One breath](../src/app/DayThree.tsx) sends a consent flag to [POST /api/day-3](../src/app/api/day-3/route.ts). [The handler](../src/lib/day-3.ts) passes the bundled note to Dictate, the transcript to 105B and the candidate and existing entries to Prism. The app calculates the food balance and leaves the duplicate on hold. See the [Day 3 guide](DAY_3.md).

## Day 4 · Voice Agents and Content Studio

[Voice companion](../src/app/DayFour.tsx) sends the selected action to [POST /api/day-4](../src/app/api/day-4/route.ts). A distinct workspace key signs a short web call. The fixed test checks both transcript roles and requires an audible, completed reply. The mic option connects from the browser. A separate dubbing job uses the general key and the approved English clip. Its opaque receipt polls the same job for a Hindi export. See the [Day 4 guide](DAY_4.md).

## Day 5 · Cowork, Prism and 105B

[Tax rehearsal](../src/app/DayFive.tsx) sends a scenario ID to [POST /api/day-5](../src/app/api/day-5/route.ts). [Prism](../src/lib/day-5.ts) classifies the discrepancy. [Cowork](../src/lib/day-5-cowork.ts) operates three constrained tools against a fixed practice return. [Local checks](../src/lib/day-5-case.ts) reject the wrong order or amount and require human review. Sarvam 105B names the missing record. See the [Day 5 guide](DAY_5.md).

## Verification

Run `npm ci` and `npm run verify`. Tests exercise the request shapes with a local responder, check the recorded numbers and media, and verify that only the approved files are tracked. Live Sarvam access is unnecessary.
