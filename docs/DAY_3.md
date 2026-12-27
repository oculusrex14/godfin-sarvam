# One breath · Day 3

“I paid two hundred and eighty rupees for lunch. Set my food budget to twelve thousand rupees and add cloud storage at eight hundred and thirty rupees a month.”

[Play the note](../public/day-3-note.wav) · [Open the UI code](../src/app/DayThree.tsx) · [See the actual requests and results](../examples/day-3/verified.json)

The existing ₹830 entry represents a receipt already recorded from Gmail. The [Prism request](../src/lib/day-3.ts) compares two storage records. It has no mailbox access. An extra entry inflates the yearly total by ₹9,960. If a bank actually shows two debits, check both payments before treating either one as a duplicate.

## Try it

[Run the local app](../README.md#run-the-integration-app). Choose **One breath**. Select lunch and the budget. The ₹280 meal takes food spending from ₹10,000 to ₹10,280. That leaves ₹1,720 of ₹12,000. Removing the budget hides the balance. Storage is already listed, so adding it again would overstate a year’s expenses by ₹9,960. Only the preview changes.

With a local key, read the notice and approve the clip. Press **Run** or run `npm run live -- --day 3` in another terminal. Both reach [POST /api/day-3](../src/app/api/day-3/route.ts). Each run makes up to three paid calls.

| Order | [App code](../src/lib/day-3.ts) | What to check |
| --- | --- | --- |
| 1 | [Dictate](https://docs.sarvam.ai/api-reference/dictate/clip) · `POST /v2/dictate` with `dictate-v1` | A bundled English Bulbul recording becomes the 10.96-second transcript shown in the receipt. |
| 2 | [Sarvam 105B](https://docs.sarvam.ai/api/token-factory/chat-completions) · `POST /v2/chat/completions` | The model returns three structured drafts. The server validates the amounts and item types. |
| 3 | [Prism Decisions](https://docs.sarvam.ai/api-reference/decisions/systemone) · `POST /v2/systemone` | A choice between duplicate, conflicting and distinct entries. The returned choice and confidence are visible. A local rule independently holds the matching charge for review. |

Only the bundled example is accepted. There is no automatic retry. The [live checker](../scripts/check-day-3.mjs) requires a correct preview and a duplicate decision. The [offline tests](../tests/day-3.test.ts) cover rejection paths without using credits.

## Can the same ₹830 go further?

[Ask Gemma 4 what matters](../src/app/OfferCheck.tsx) sends a fixed question through [the interview route](../src/app/api/plan-interview/route.ts). Compare [the returned questions](../examples/day-3/interview.json) with the controls. Set storage to 80 GB. Choose files only, then full backup. The monthly difference moves from ₹681 to ₹611 because the ₹149 option cannot back up the whole phone. Changing an answer uses no credits. The four recorded cases have model picks. Other combinations use the same local checks.

Open **One breath** and choose a requirement. [The saved check](../examples/day-3/offers.json) is separate from the original three requests. For a fresh run, configure your key per the [README](../README.md), consent and use **Refresh prices with Gemma 4**. This costs one model call once both price lists are available.

1. [The route](../src/app/api/compare-storage/route.ts) accepts only the live and consent flags. It cannot accept a URL or a personal query.
2. [The reader](../src/lib/price-check.ts) checks the [Apple India](https://www.apple.com/in/icloud/) and [Microsoft India](https://www.microsoft.com/en-in/microsoft-365/onedrive/onedrive-plans-and-pricing) pages with no credentials or redirects. Only the three public offers and four fixed needs go to Gemma 4 through Token Factory. No page markup, browsing history or account details go to the model.
3. Gemma recommends capacities. [Local rules](../src/lib/storage.ts) independently verify the figures, storage fit and iPhone constraint. If either site changes format or the model disagrees, the refresh stops. The prior sheet retains its date.
4. Verify current terms, storage headroom, tax and any migration cost before switching. The example compares individual monthly prices for India. The ₹830 reference is a teaching example. No account is changed.

[Film](../public/video/godfin-sarvam-day3-film.mp4) · [Captions](../public/video/godfin-sarvam-day3-film.en.vtt) · [Checks](../tests/storage.test.ts)
