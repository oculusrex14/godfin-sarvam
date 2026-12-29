# How GODFIN uses Sarvam

Start with [the interactive examples](https://godfin.dev/sarvam-demo). The local app lets you compare saved results with fresh requests.

## Day 1 · Documents, speech and translation

| Call | Input | Result |
| --- | --- | --- |
| [Document AI](../src/app/api/sarvam-demo/extract/route.ts) | Approved document and fields to read | Bill details, line items and page references |
| [Saaras v4](../src/app/api/sarvam-demo/transcribe/route.ts) | Approved audio clip and optional language code | Transcript |
| [Mayura and Bulbul](../src/app/api/sarvam-demo/narrate/route.ts) | Language, type of summary and figures | English reference, translated text where available and audio |
| [Status](../src/app/api/sarvam-demo/status/route.ts) | No input | Available actions |

The [server](../src/lib/sarvam-demo-server.ts) keeps the key private. The app [checks translated numbers](../src/lib/sarvam-demo-core.ts) against the original and [limits repeated requests](../src/lib/sarvam-demo-guard.ts). These actions leave financial records unchanged.

The [Day 1 outputs](../examples/day-1/outputs.json) include a bill, a transcript and narration examples. The included recordings allow review without a key. See [what each request sends](SARVAM_INTEGRATION.md).

## Day 2 · Token Factory

[Advisor and Diallo](../src/app/DayTwo.tsx) send your [chosen question or term](../src/app/api/day-2/route.ts) to the app. For a renewal, Gemma 4 reads the price image. [The app](../src/lib/day-2.ts) checks both prices and calculates the totals. Sarvam 105B explains the difference. [See the results](../examples/day-2/verified.json) or [try Day 2](DAY_2.md).

## Day 3 · Dictate and Prism Decisions

[One breath](../src/app/DayThree.tsx) sends [the approved note](../src/app/api/day-3/route.ts) to Dictate. [Sarvam 105B](../src/lib/day-3.ts) splits it into three drafts. Prism compares the storage charge with the existing entry. The app calculates the food balance and holds the duplicate for review. See the [Day 3 guide](DAY_3.md).

## Day 4 · What changes the bill?

[Try the recorded conversations](https://godfin.dev/sarvam-integration-day4) or follow the [Day 4 guide](DAY_4.md). The website plays saved audio and shows fixed examples. The [local app](../src/app/DialloCalls.tsx) can request fresh results with consent. Neither places a phone call, reads Gmail or verifies a real transfer.

| Question | What the local app checks | Evidence |
| --- | --- | --- |
| Who should Diallo ask? | [Dictate](../src/app/api/call-review/route.ts) hears “Mira”. The owner checks Meera on GF-104. [Saaras and Mayura](../src/lib/call-review.ts) transcribe and translate her Kannada reply. Prism compares her ₹5,000 claim with the ₹10,000 bill. | [Request, reply and decision](../examples/day-4/review.json) |
| Did the money arrive? | [The payment route](../src/app/api/payment-check/route.ts) sends one bank example to Prism. [GODFIN checks the credit](../src/lib/payment-check.ts) and calculates the balance from the original invoice each time. | [Both outcomes](../examples/day-4/payments.json) |
| Whose voice do you hear? | With separate approval, [Hear Diallo](../src/app/api/voice-copy/route.ts) sends [one fixed line and the fictional owner’s sample](../src/lib/owner-voice.ts) to Sarvam Voice Cloning. Bulbul speaks the replies. | [Audio results](../examples/day-4/owner-voice.json) |
| What did the seller agree to? | In [Sauda](https://godfin.dev/sarvam-integration-day4#sauda), compare the delivered quotes. [Translate and hear a practice line](../src/app/api/call-line/route.ts) or try [web practice](../src/app/api/diallo-session/route.ts) with a separate Kannada agent. | [Kannada text](../examples/day-4/conversations.json) · [English captions](../examples/day-4/captions.json) |

**How the call would work.** After you confirm Meera and approve the fictional owner’s voice, Diallo leads the call in Kannada. It identifies itself as AI and asks permission to talk and keep a transcript. GODFIN recognises bank alerts synced from Gmail. If a verified incoming payment of ₹5,000 matches Meera, GF-104 and reference ending **4821**, GODFIN automatically counts it once. **₹5,000 remains due.** No match leaves **₹10,000** open. Only after the owner checks the bank and approves one callback can Diallo ask for the transfer reference. There is no automatic debit.

**Family plan.** [Voice companion](../src/app/DayFour.tsx) uses [the Day 4 route](../src/app/api/day-4/route.ts) for two separate actions. The Voice Agents session returns an English reply. Content Studio dubs a separate English memo into Hindi. [Compare the results](../examples/day-4/verified.json). The [household check](../src/app/api/family-overlap/route.ts) compares two payments and can request a second Hindi dub.

## Day 5 · Token Factory, Cowork, Prism and 105B

[TaxWalk](../src/app/TaxWalk.tsx) sends a fixed case ID after consent. [POST /api/practice-plan](../src/app/api/practice-plan/route.ts) requests one GLM-5.3 tool response. [A field check](../src/lib/tax-plan.ts) validates the numbers and stop point on both sides. [The practice form](../src/app/form-practice.ts) only acts on its own page. The old and new comparisons are fixed figures. The other tax action below has its own route.

[Tax rehearsal](../src/app/DayFive.tsx) sends a scenario ID to [POST /api/day-5](../src/app/api/day-5/route.ts). [Prism](../src/lib/day-5.ts) classifies the discrepancy. [Cowork](../src/lib/day-5-cowork.ts) operates three constrained tools against a fixed practice return. [Local checks](../src/lib/day-5-case.ts) reject the wrong order or amount and require human review. Sarvam 105B names the missing record. See the [Day 5 guide](DAY_5.md).

## Verification

Run `npm ci` and `npm run verify`. The offline tests check requests, recorded amounts, media and the list of public files. They need no Sarvam key.
