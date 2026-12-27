<a href="https://godfin.dev/sarvam-demo/day-3"><img src="public/video/godfin-sarvam-day3-film.poster.webp" alt="GODFIN × Sarvam · Day 3 · One breath. Three decisions." width="100%"></a>

# GODFIN × Sarvam · Save More Money

**“I already paid for storage. Why is it here twice?”**

You say you spent ₹280 on lunch, want a ₹12,000 food budget and pay ₹830 for storage. GODFIN shows ₹1,720 left for food. It also spots the ₹830 receipt already on file. One payment, one entry. That fixes the total. To actually spend less, tell Gemma 4 what you need the storage for.

[Run all 11 integrations](#run-the-integration-app) · [Check the calls and results](docs/SUBMISSION.md) · [Try the interactive demo](https://godfin.dev/sarvam-integration-day3) · [Read more and watch Day 3](https://godfin.dev/sarvam-demo/day-3)

## One payment, four days

| Day | What the person does | What GODFIN does with Sarvam |
| --- | --- | --- |
| [1 · Get the balance right](https://godfin.dev/sarvam-day1) | Scan the bill and say how much came in. | Document AI reads the bill. Saaras hears the payment. GODFIN subtracts it and checks the balance before Mayura and Bulbul read it back. |
| [2 · Ask in your own words](https://godfin.dev/sarvam-integration-day2) | “Um, where can I save more, uh, without making life harder?” | [Dictate returns both versions](examples/day-2/dictate.json). Check the question, then ask Advisor. Sarvam 105B points to a renewal worth checking. |
| [3 · Say what to do](https://godfin.dev/sarvam-integration-day3) | Record lunch, set a limit and add a plan in one go. | 105B separates the actions. Prism compares the plan with a saved entry from a Gmail receipt. You decide what to keep. The example has no inbox access. |
| [4 · Let Diallo speak](docs/DAY_4.md) | Find out who still needs the family plan. | Voice Agents asks a follow-up. Content Studio turns an approved English memo into Hindi so everyone can weigh in. See the two planned conversations below. |

## Verify Content Studio on its own

**“Can we cancel storage?”** Someone still needs the backups until exams. Four monthly payments cost ₹3,320. The family can hear why paying ₹8,300 today might be premature.

[Listen in English](public/day-4-recap.wav) → [Hear the Hindi export](public/day-4-hindi.wav) · [10 successful requests](examples/day-4/verified.json#L49-L125) · [File checks](tests/day-4.test.ts)

The [Run Hindi dub button](src/app/DayFour.tsx#L172-L189) calls the [Day 4 route](src/app/api/day-4/route.ts). It creates a [Content Studio dubbing job](https://docs.sarvam.ai/creative/api/dubbing/overview), [uploads, starts, checks and fetches the audio](src/lib/day-4.ts#L69-L117). The export uses Ishita’s preset voice. This is separate from the Voice Agents conversation.

With the [local server running](#run-the-integration-app) and your standard key enabled, select **Voice companion → Run Hindi dub** or run `npm run studio -- --confirm` once in a second terminal. Either action creates one paid job. The [standalone check](scripts/check-day-4.mjs) prints the calls, duration and SHA-256. No Voice Agents key is needed for this action.

## What you can verify

All **11 Sarvam products** run from this repository’s [Next.js interface](src/app/CallPanel.tsx) through the [app’s own server routes](src/app/api). Choose a tab to inspect a recorded request or run it with your own credentials. The [five core records](examples) cover 54 successful HTTP operations, including polls, transfers and cleanup, plus a two-way voice session. Additional runs show [Dictate cleaning a question](examples/day-2/dictate.json), [Gemma asking what matters](examples/day-3/interview.json) and [the price check](examples/day-3/offers.json).

The [GODFIN website](https://godfin.dev/sarvam-demo) showcases Days 1–3 with prebuilt examples. All five workflows run in this app. No private ledger, desktop source or shared API key is needed.

| Product | Try this in the local app | Provider call | Evidence |
| --- | --- | --- | --- |
| **Dictate** | [One breath](src/app/DayThree.tsx) turns a [10.96-second note](public/day-3-note.wav) into a transcript. 105B splits it into three drafts. | [POST /v2/dictate](src/lib/day-3.ts) | [What the speaker said](examples/day-3/verified.json) |
| **Prism Decisions** | Compare the proposed cloud storage charge with the existing ₹830 entry. | [POST /v2/systemone](src/lib/day-3.ts) | [Duplicate held for review](examples/day-3/verified.json) |
| **Voice Agents** | [Voice companion](src/app/DayFour.tsx) sends a fixed question or opens the mic with permission. | [GET a signed grant](src/lib/day-4-session.ts) → [bidirectional web call](src/lib/day-4-voice.ts) | [Transcript and timings](examples/day-4/verified.json) · [Reply](public/day-4-reply.wav) |
| **Content Studio · Dubbing** | Approve the separate English family memo and listen to the Hindi version. | [POST /dubbing/jobs · upload · start · poll · export](src/lib/day-4.ts) | [Job sequence](examples/day-4/verified.json) · [Hindi WAV](public/day-4-hindi.wav) |
| **Cowork · Managed Agents** | [Tax rehearsal](src/app/DayFive.tsx) fills a practice return, checks two records and stages or holds a credit. | [Agent version · conversation · responses · three tool results · cleanup](src/lib/day-5-cowork.ts) | [Both cases, including cleanup](examples/day-5/verified.json) |
| **Token Factory · Gemma 4 31B** | [Compare plans](src/app/DayTwo.tsx) reads [this image](public/renewal.png). The open model is required for this action. | [`gemma4` · POST /v2/chat/completions](src/lib/day-2.ts) | [Two prices from the image](examples/day-2/verified.json) |
| **Sarvam 105B** | [Ask Advisor or Diallo](src/app/DayTwo.tsx) about spending or a goal. Also explains the checked plan comparison. | [`sarvam-105b` and `sarvam-105b-conversations` · POST /v2/chat/completions](src/lib/calls.ts) | [Three replies with token counts](examples/day-2/verified.json) |
| **Document AI** | [Read a bill](src/app/DayOne.tsx) and check four lines against the image. | [POST /doc-ai/v1/job/extract · status · results](src/app/api/sarvam-demo/extract/route.ts) | [₹3,170.30](examples/day-1/verified.json) |
| **Saaras v4** | [Hear a payment](src/app/DayOne.tsx) and compare it to the returned transcript. | [POST /speech-to-text](src/app/api/sarvam-demo/transcribe/route.ts) | [₹4,000 by UPI](examples/day-1/verified.json) |
| **Mayura** | [Listen in Hindi](src/app/DayOne.tsx) translates the wording. GODFIN checks the amounts. | [POST /translate](src/lib/sarvam-demo-server.ts) | [Hindi text](examples/day-1/verified.json) |
| **Bulbul v4 Flash** | Play the returned Hindi audio in the same view. | [POST /text-to-speech](src/app/api/sarvam-demo/narrate/route.ts) | [WAV size and digest](examples/day-1/verified.json) |

### The next two conversations · Day 4 design

**A payment reminder.** “Diallo, ask when I can expect the balance.” Start with Day 1’s ledger, clean up the request like Day 2 and review the proposed action like Day 3. Confirm the person, invoice and language. Diallo would introduce itself as an AI assistant, check permission to talk and keep a transcript, then ask when payment is possible and whether anything is wrong. A Kannada reply would appear alongside the English translation.

If GODFIN shows ₹10,000 due and the customer says only ₹5,000 remains, Diallo should stop and flag the difference. Check the original words, translation and payment reference before changing anything. A promise to pay is never a payment.

**A vendor negotiation.** “Ask for a better rate, delivery included.” At ₹95 each for 100 units, ₹800 delivery and ₹200 packing make the quote ₹10,500. The previous delivered price was ₹10,000. Diallo would ask in Kannada if ₹89 a unit is possible with the same extras. That brings the total to ₹9,900. Review both languages, fees and the ₹100 difference before accepting anything.

[How the calls would work](docs/DAY_4.md#two-conversations-to-build) · [What works today](examples/day-4/verified.json). The current web agent runs a family conversation. Phone follow-ups, live translated bargaining and a consented personal voice are proposed extensions. No one is dialled from this repository.

### Check a cheaper alternative

[Gemma asks](src/lib/plan-interview.ts) how much space you use and whether you need a full phone backup. The storage plan costs ₹830/month. For 80 GB of files, the lowest qualifying plan in [our three-offer check](examples/day-3/offers.json) cost ₹149. For an 80 GB iPhone device backup the ₹149 option cannot do the job. The qualifying plan cost ₹219. [Try both requirements](https://godfin.dev/sarvam-demo/day-3#extra).

In **One breath**, [Refresh prices with Gemma 4](src/app/OfferCheck.tsx) reads two official India price lists through [the app route](src/app/api/compare-storage/route.ts). [Gemma proposes a plan for each need](src/lib/price-check.ts). [GODFIN checks the monthly amounts and compatibility locally](src/lib/storage.ts). Only the three listed offers are compared.

## Inspect a run without a key

After starting the app, choose a day and open **Inspect recorded calls**. Expand **Inspect returned data** to check the selected output, or download that day’s JSON. This panel only reads the [saved records](src/lib/product-runs.ts). Fresh results appear under the live action that requested them.

[Local status](http://127.0.0.1:5312/api/sarvam-demo/status) lists the products in this build. Each entry points to a matching provider request and receipt. The [offline test](tests/product-runs.test.ts) checks each match. The status page makes no provider requests.

[Check the 11-product evidence](tests/verified-calls.test.mjs) with `node --test tests/verified-calls.test.mjs`. This offline test checks recorded results. To reproduce the requests with your own keys, follow the steps below.

## Run the integration app

Use Node.js 22 or newer. Run this on your own computer.

```sh
git clone https://github.com/oculusrex14/godfin-sarvam.git
cd godfin-sarvam
npm ci
cp .env.example .env.local
npm run dev
```

Open [127.0.0.1:5312](http://127.0.0.1:5312). Choose **Tax rehearsal** and expand **Inspect recorded calls**. Select **Try locally** to test the matching and missing entries without credentials.

**For live checks**, set `SARVAM_DEMO_ENABLED=true` and your own `SARVAM_API_KEY` in `.env.local`. Restart the server. Select a day, read the data notice, tick consent and run an action. Sarvam charges the configured account at [its published rates](https://docs.sarvam.ai/api/getting-started/pricing). The receipt under each answer shows the actual upstream requests.

From a second terminal, verify the **same HTTP routes** without clicking through the UI. Each command below makes fresh, billable calls using only supplied examples.

```sh
npm run live -- --day 1
npm run live -- --day 2
npm run live -- --day 3
npm run live -- --day 4
npm run live -- --day 5
```

**The Day 4 voice session needs a second credential.** Follow [Voice Agents setup](docs/DAY_4.md) before running its command. The saved reply and Hindi memo can be played with calls off.

**Day 5 creates temporary Cowork resources.** The live command runs two cases. Each creates a private agent version, opens a session, runs three tools and removes the session and agent. [Review the limits and cleanup](docs/DAY_5.md) first.

[The checker](scripts/live.mjs) fails on an absent call or an incorrect result. Add `--save` to replace a local receipt after success. For offline checks use `npm run verify` with the dev server stopped. CI runs without a Sarvam key.

## Follow the build

| Day | Money question | Try the app | Film or call evidence | Implementation |
| --- | --- | --- | --- | --- |
| 1 · Dec 25 | Who still owes me money? | [Bills & payments](https://godfin.dev/sarvam-integration-day1) | [Day 1 · 50s](https://godfin.dev/sarvam-day1) | [Voice and documents](docs/SARVAM_INTEGRATION.md) |
| 2 · Dec 26 | Is the annual plan actually cheaper? | [Advisor & Companion](https://godfin.dev/sarvam-integration-day2) | [Day 2 · 92s](https://godfin.dev/sarvam-demo/day-2) | [105B and Gemma 4](docs/DAY_2.md) |
| 3 · Dec 27 | Did I count storage twice? | [One breath](https://godfin.dev/sarvam-integration-day3) | [Day 3 · 112s](https://godfin.dev/sarvam-demo/day-3) | [Dictate → 105B → Prism](src/lib/day-3.ts) |
| 4 · Local | Who still needs these backups? | [Local · Voice companion](docs/DAY_4.md) | [Inspect the voice turn and Hindi dub](examples/day-4/verified.json) | [Voice and Hindi dub](src/lib/day-4.ts) |
| 5 · Local | Why does the draft still say ₹4,000 due? | [Local · Tax rehearsal](docs/DAY_5.md) | [Compare both tax runs](examples/day-5/verified.json) | [Cowork, Prism and 105B](src/lib/day-5.ts) |

[Five-day roadmap](https://godfin.dev/sarvam-demo) · [Review guide](docs/DEMO_GUIDE.md) · [Architecture](docs/ARCHITECTURE.md) · [Data handling](docs/PRIVACY.md) · [Security](SECURITY.md) · [License](LICENSE)

Sarvam Year-End Hackathon · Track 03. This repository contains a focused integration app, its evidence and presentation media. No private ledger, customer records, desktop application or production credentials are required.
