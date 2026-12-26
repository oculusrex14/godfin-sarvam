# Data handling

## Hosted examples

The [Day 1](https://godfin.dev/sarvam-integration-day1) and [Day 2](https://godfin.dev/sarvam-integration-day2) examples use recorded outputs. Visitors can review the results without supplying a bank account, uploading a real bill or making a provider request. The financial figures come from fixed examples. Day 1 includes a publicly documented [invoice image](../public/sarvam-demo/featured-bill-SOURCE.txt).

## Opt-in requests

| Entry | Default | What a new request sends |
| --- | --- | --- |
| Day 1 API | Disabled | A selected file after consent, a voice note after consent, or supplied narration data |
| Day 2 CLI | Offline replay | One example question and the evidence fields shown for that question |

A Day 1 server request requires `SARVAM_DEMO_ENABLED=true` and a key. The Day 2 CLI requires `--live` and a key. A new request reaches Sarvam’s hosted services and may incur charges. Keep credentials in the local environment. Use the provided examples for evaluation.

The included per-process limits are intended for local testing. Protect any separately hosted instance with authentication, durable rate limits and a spending cap before enabling paid requests. Never publish a configured environment file.

## Public material

The repository contains Sarvam API examples, selected outputs and the media needed to evaluate them. It excludes the GODFIN application, stored customer data, private capture receipts and production configuration. The [public scope test](../tests/public-scope.test.mjs) checks the file list and selected output fields. [Sarvam Edge](SARVAM_EDGE.md) is a proposed on-device option.
