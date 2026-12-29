# Track 03 · Save More Money

[Setup and results](../README.md) · [Film guide](DEMO_GUIDE.md) · [Privacy](PRIVACY.md)

The saved results below are free to read. Each new run uses your own key and incurs charges.

| Day | Open the code | Try it locally | Saved results |
| --- | --- | --- | --- |
| 1 | [Invoice, payment and Hindi balance](../src/app/DayOne.tsx) | `npm run live -- --day 1` | [Document AI, Saaras, Mayura, Bulbul](../examples/day-1/verified.json) |
| 2 | [Advisor, Companion and renewal comparison](../src/app/DayTwo.tsx) | `npm run live -- --day 2` | [Sarvam 105B, Token Factory using Gemma 4](../examples/day-2/verified.json) |
| 3 | [One note, three drafts](../src/app/DayThree.tsx) | `npm run live -- --day 3` | [Dictate and Prism Decisions](../examples/day-3/verified.json) |
| 4 | [Meera’s bill](../src/app/PaymentCheck.tsx) | Choose **Run with a credit** or **Run with no match** | [Two Prism decisions](../examples/day-4/payments.json) |
| 4 | [Diallo’s voice](../src/app/api/voice-copy/route.ts) | Choose a line, approve the voice and select **Hear Diallo** | [Voice Cloning and Bulbul](../examples/day-4/owner-voice.json) |
| 4 | [A family storage decision](../src/app/DayFour.tsx) | `npm run live -- --day 4` | [Voice Agents and Content Studio](../examples/day-4/verified.json) |
| 5 | [Compare and fill](../src/app/TaxWalk.tsx) | In **Tax rehearsal** answer the two questions, then **Run GLM-5.3 live** with an enabled key and consent | [Token Factory · four checked tool calls](../examples/day-5/form-plan.json) |
| 5 | [A two-employer tax rehearsal](../src/app/DayFive.tsx) | `npm run live -- --day 5` | [Cowork, Prism and 105B](../examples/day-5/verified.json) |

## Verify the tax rehearsal

**Fill the form** · [Try both layouts](https://godfin.dev/sarvam-integration-day5) → [one GLM-5.3 request](../src/app/api/practice-plan/route.ts) → [compare returned fields](../src/lib/tax-plan.ts) → [watch the clicks and keystrokes](../src/app/form-practice.ts). [The receipts](../examples/day-5/form-plan.json) show the exact values and where to stop. The website uses these recorded results. Run the local app to see a fresh call.

**Check a missing credit**

[Open the app](../src/app/DayFive.tsx) → [server route](../src/app/api/day-5/route.ts) → [Prism and 105B](../src/lib/day-5.ts) → [Cowork tool calls](../src/lib/day-5-cowork.ts) → [receipts for both outcomes](../examples/day-5/verified.json). Each run returns three actions and shows cleanup. [Step through them](https://godfin.dev/sarvam-demo/day-5#extra) without spending credits. [Try the same amount under a different employer](https://godfin.dev/sarvam-integration-day5#check). This last comparison uses local example rows with the recorded hold and review outcomes. [Read the checks and limits](DAY_5.md).

## Check the Kannada conversations

[Try Meera’s bill](https://godfin.dev/sarvam-integration-day4) · [Try Sauda](https://godfin.dev/sarvam-integration-day4#sauda) · [Open the local app code](../src/app/DialloCalls.tsx) · [Read the guide](DAY_4.md)

The website plays recordings and uses fixed bank examples. It cannot call anyone, open Gmail or verify real payments. The local app produced the following results with Sarvam.

1. **Hear the request.** Dictate hears “Mira”. Check Meera on GF-104. [Review both clips](../src/app/api/call-review/route.ts) and [inspect the eight requests](../examples/day-4/review.json). Prism flags the difference between the ₹10,000 bill and Meera’s ₹5,000 claim.
2. **Check the bank examples.** [The app](../src/app/api/payment-check/route.ts) asked Prism about each case. [Both returned HTTP 200](../examples/day-4/payments.json). [GODFIN counts the credit once](../src/lib/payment-check.ts) when the example shows a verified incoming payment of ₹5,000 from Meera for GF-104 with reference ending **4821**. That leaves **₹5,000** due. No match leaves **₹10,000** open. Only after checking the bank can the owner approve a single [callback for the transfer reference](../public/calls/follow-up.wav).
3. **Hear the approved voice.** Pick a line, approve the fictional owner’s voice separately and select [Hear Diallo](../src/app/api/voice-copy/route.ts). [The request](../src/lib/owner-voice.ts) sends the approved clip and a fixed line to [Sarvam Voice Cloning](https://docs.sarvam.ai/api-reference/voice-cloning/clone). [Check the returned audio](../examples/day-4/owner-voice.json) against the [English preview](../public/calls/diallo.wav) and [Kannada greeting](../public/calls/kannada.wav). No permanent voice is created.
4. **Compare the words.** [Voice Agents practice chats](../examples/day-4/conversations.json) supplied dialogue. We adapted the follow-up and wrote the callback. Bulbul speaks the replies. [Translate and play a turn](../src/app/api/call-line/route.ts) and [inspect the original translations](../examples/day-4/voices.json). Sauda means “a bargain” in Hindi. The final ₹9,900 quote is ₹100 below the other supplier.

[The household example](../examples/day-4/household.json) includes a second Hindi dub about two storage payments.

## Three extra checks

- **Content Studio alone** runs with the standard key. [Open the app action](../src/app/DayFour.tsx#L175-L192), [see the dubbing job](../src/lib/day-4.ts#L69-L117), [inspect every step](../examples/day-4/verified.json#L49-L125), then compare [English](../public/day-4-recap.wav) and [Hindi](../public/day-4-hindi.wav). [Run just the dub](DAY_4.md#check-content-studio-without-a-voice-agents-account) with `npm run studio -- --confirm`.
- **Ask by voice** sends a short question to [Dictate](../src/lib/voice-question.ts). Check the [two versions](../examples/day-2/dictate.json) before running Advisor.
- **Ask Gemma 4 what matters** returns [two questions](../examples/day-3/interview.json). Then [compare prices](../examples/day-3/offers.json) for the plans that meet the stated need.

## Inspect a run

1. Pick a row in the [11-product table](../README.md#what-you-can-verify). Compare the [app action](../src/app/CallPanel.tsx) with the recorded inputs, requests, response codes, timings and results.
2. Run `node --test tests/verified-calls.test.mjs` offline. Run `npm run verify` for the full suite, including file boundaries and WAV hashes.
3. To repeat a paid run, configure local keys and choose one command. The [Day 4 family conversation](DAY_4.md) needs a Voice Agents key. The payment and voice clip checks use the standard key. [Day 5](DAY_5.md) needs permission to create and remove temporary Cowork resources. The app lists each request below the result using `X-Sarvam-Calls`.

The records show requests to `api.sarvam.ai`, `apps.sarvam.ai` for voice sessions and `chat.sarvamclaw.sarvam.ai` for Cowork. The app omits credentials, signed links, private identifiers and raw audio. Results can vary.
