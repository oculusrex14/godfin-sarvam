# One breath · Day 3

“I paid two hundred and eighty rupees for lunch. Set my food budget to twelve thousand rupees and add cloud storage at eight hundred and thirty rupees a month.”

[Play the note](../public/day-3-note.wav) · [Open the UI code](../src/app/DayThree.tsx) · [See the actual requests and results](../examples/day-3/verified.json)

## Try it

[Run the local app](../README.md#run-the-integration-app). Choose **One breath**. Select lunch and the budget. The ₹280 meal takes food spending from ₹10,000 to ₹10,280. That leaves ₹1,720 of ₹12,000. Removing the budget hides the balance. Storage is already listed, so adding it again would overstate a year’s expenses by ₹9,960. Only the preview changes.

With a local key, read the notice and approve the clip. Press **Run** or run `npm run live -- --day 3` in another terminal. Both reach [POST /api/day-3](../src/app/api/day-3/route.ts). Each run makes up to three paid calls.

| Order | [App code](../src/lib/day-3.ts) | What to check |
| --- | --- | --- |
| 1 | [Dictate](https://docs.sarvam.ai/api-reference/dictate/clip) · `POST /v2/dictate` with `dictate-v1` | A bundled English Bulbul recording becomes the 10.96-second transcript shown in the receipt. |
| 2 | [Sarvam 105B](https://docs.sarvam.ai/api/token-factory/chat-completions) · `POST /v2/chat/completions` | The model returns three structured drafts. The server validates the amounts and item types. |
| 3 | [Prism Decisions](https://docs.sarvam.ai/api-reference/decisions/systemone) · `POST /v2/systemone` | A choice between duplicate, conflicting and distinct entries. The returned choice and confidence are visible. A local rule independently holds the matching charge for review. |

Only the bundled example is accepted. There is no automatic retry. The [live checker](../scripts/check-day-3.mjs) requires a correct preview and a duplicate decision. The [offline tests](../tests/day-3.test.ts) cover rejection paths without using credits.
