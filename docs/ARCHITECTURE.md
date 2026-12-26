# Sarvam API examples

The public code demonstrates the provider calls behind two checkpoints. The interactive examples run on [godfin.dev](https://godfin.dev/sarvam-demo). The website and desktop builds are separate from this project.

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

The [Node client](../examples/day-2/token-factory.mjs) loads [eight questions](../examples/day-2/answers.json). By default it reads the saved answer. An explicit `--live` request supplies a question and its selected figures to a supported model on Token Factory. The caller provides the key. Responses are printed as text and cannot run actions.

See the [integration guide](DAY_2.md) for the two models, proposed open-weight deployment and evidence checks.

## Verification

Run `npm ci` and `npm run verify`. Tests exercise the request shapes with a local responder, check the recorded numbers and media, and verify that only the approved files are tracked. Live Sarvam access is unnecessary.
