# Data handling

## Hosted examples

The [Day 1](https://godfin.dev/sarvam-integration-day1) and [Day 2](https://godfin.dev/sarvam-integration-day2) examples use recorded outputs. Visitors can review the results without supplying a bank account, uploading a real bill or making a provider request. The financial figures come from fixed examples. Day 1 includes a publicly documented [invoice image](../public/sarvam-demo/featured-bill-SOURCE.txt).

## Opt-in requests

| Entry | Default | What a new request sends |
| --- | --- | --- |
| Day 1 API | Disabled | A selected file after consent, a voice note after consent, or supplied narration data |
| Day 2 app | Disabled | A chosen example question with selected figures, or a printed renewal offer followed by a numeric comparison |
| Day 3 app | Disabled | One supplied voice note, its transcript and the two storage entries for comparison |
| Day 4 app | Disabled | A fixed question or microphone audio goes to a web voice agent. Only the separately approved English memo goes to Dubbing. |
| Day 5 app | Disabled | One of two fixed salary and TDS comparisons. An ephemeral managed agent uses three local tools. No real documents, portal, tax ID or bank details. |
| Optional Day 2 CLI | Offline replay | One approved question and its figures when invoked with `--live` |

Local app calls require `SARVAM_DEMO_ENABLED=true` and your own server-side key. Use only the included examples. The browser shows a consent step before running the app's paid actions. The command-line checker explicitly sends those examples when you choose a day. The interactive demos hosted on godfin.dev use saved outputs independently.

Only test on loopback. The per-process limits protect against repeated clicks. They provide no authentication or billing guarantee. Revoke the key if exposed.

## Public material

The repository contains Sarvam API examples, selected outputs and the media needed to evaluate them. It excludes the GODFIN application, stored customer data, private capture receipts and production configuration. The [public scope test](../tests/public-scope.test.mjs) checks the file list and selected output fields. [Sarvam Edge](SARVAM_EDGE.md) is a proposed on-device option.
