# GODFIN × Sarvam · Save More Money

[**Try GODFIN with Diallo**](https://godfin.dev/try) · [Watch the five-day film · 4:31](https://godfin.dev/video/godfin-sarvam-walkthrough.mp4) · [English captions](https://godfin.dev/video/godfin-sarvam-walkthrough.en.vtt) · [Run the integration app locally](#run-the-integration-app)

Say **“I paid 280 rupees for lunch.”** Review the draft, add it and see what is left for food. GODFIN uses Sarvam to understand the input. The ledger calculates how the decision changes your budget and net worth.

## Try the household in one minute

1. Open [the trial](https://godfin.dev/try). Enter your own [Sarvam key](https://dashboard.sarvam.ai/) for live requests or choose **Explore without a key**. No GODFIN account is required. Use fictional data.
2. With a key, choose **Speak an expense**. Record the sentence above, stop and select **Transcribe audio**. Dictate returns editable text. Select **Review drafts** for a Sarvam 105B proposal. Check ₹280, Debit, Food & Dining and the example savings account before choosing **Add Transaction**.
3. Check the July household. Spending goes from ₹11,000 to ₹11,280. That leaves ₹32,720 from ₹44,000 income. Food has ₹1,720 left from ₹12,000 and net worth moves from ₹88,300 to ₹88,020.
4. Open **Tax guidance**. Choose **5-year tax saver** and **February 2023**. Ask “Which regime costs less?” by voice or select the question. With a key, **Hear answer** plays Diallo’s explanation. Open the slab breakdown to verify why the old regime costs ₹5,200 less in this particular educational case.

### Follow the film

| Start | What to watch for |
| --- | --- |
| 0:30 · Invoices | Hear the Hindi total, check a bill and see how a ₹4,000 payment changes the balance. |
| 1:05 · Ask Diallo | Drag the renewal slider through the ten-month tie. See how much you could set aside at four months. |
| 1:53 · Voice entry | Review the lunch draft, check the remaining food budget and catch a duplicate subscription. |
| 2:32 · Sauda | Listen to the Kannada rehearsal. Compare both delivered prices to see what switching would save. |
| 3:11 · Tax guidance | Change the loan date and check both employers’ credits. The possible refund already includes the regime difference. |

The film uses animated reconstructions of the interface, sample records and recorded voice examples. The supplier exchange is a rehearsal. In the trial you can record your own expense, check the draft and try the same decisions yourself.

**Without a key**, choose **Add a sample by hand** and edit the ₹120 café entry. Or open **Sarvam review** for the recorded lunch note. Try four months of storage at ₹830 versus the ₹8,300 annual offer. If you can stop after month four, paying monthly costs ₹4,980 less. At ten months they tie. Plan the difference toward a goal, then decide whether to record a sample deposit.

**Five-day lab** lets you try the invoice, payment note, translation, renewal image, duplicate check, voice session, Hindi dub and practice tax tools. Live actions send your key and the selected input through GODFIN to Sarvam and can use credits. Some tools need extra provider access. Voice Agents needs your committed agent and workspace details. The supplier conversation is a replay. No phone call, payment or filing takes place. [Data handling and reset](docs/PRIVACY.md)

The hosted trial uses GODFIN’s dashboard and a tab-local sample ledger. This repository contains the standalone integration app, runnable examples and recorded results. Follow the setup below to reproduce the individual Sarvam calls locally.

## Four more ways to test GODFIN

**A client says your ₹1,00,000 invoice is paid. Your bank shows ₹90,000. Should you chase the other ₹10,000?**

[**Try the four money checks →**](https://godfin.dev/sarvam-demo/cases) · [Five-day roadmap](https://godfin.dev/sarvam-demo) · [Day 5 film](https://godfin.dev/sarvam-demo/day-5#film) · [Run locally](#run-the-integration-app) · [11 Sarvam products](#what-you-can-verify)

GODFIN checks what each record can prove. A bank entry can confirm cash. A tax entry can support withholding. Neither one establishes both. Try changing one piece of evidence at a time. The four cases work without a key, sign-up or personal paperwork.

## Try it in 60 seconds

1. Open the [freelance invoice](https://godfin.dev/sarvam-demo/cases#invoice). The client reports ₹10,000 withheld as tax deducted at source (TDS). Try **Wrong payer**. The amount matches but the client does not. Diallo prepares a polite Form 16A request in English, Hindi or Kannada.
2. Select **Matches**. The draft disappears. Now choose **No transfer**. The matching tax entry stays, but the bank can’t confirm ₹90,000. The follow-up changes to a transfer-reference request.
3. Under **Behind this check**, choose **Remove credit**. A real recorded Sarvam Prism prediction stays on screen, while the evidence that supported it disappears. GODFIN blocks the deduction from that separate Day 4 invoice.

## Four cases you can change

| Open a case | Try this | What to look for |
| --- | --- | --- |
| [01 · Freelance invoice](https://godfin.dev/sarvam-demo/cases#invoice) | Toggle cash and TDS independently. | A matching tax credit alone never closes the invoice. Save the appropriate draft without contacting anyone. |
| [02 · Two Form 16s](https://godfin.dev/sarvam-demo/cases#salary) | Compare **Includes A**, **Left blank** and **Conflicting figure**. | ₹8,55,000 + ₹5,70,000 = ₹14,25,000. Adding the first job twice would show ₹22,80,000. Conflicting amounts stop the calculation. |
| [03 · Double UPI](https://godfin.dev/sarvam-demo/cases#upi) | Choose **Settled → One order → Bank reversed**. | Two distinct ₹895 payments can justify a draft. A linked reversal withdraws it. Try a repeated alert, a different shop or two credits. |
| [04 · Joining bonus](https://godfin.dev/sarvam-demo/cases#bonus) | Compare **Day before** with **Cutoff day**, then switch from gross to net. | Under this fictional agreement, receiving ₹1,60,000 and repaying ₹2,00,000 creates a ₹40,000 cash gap. The exact cutoff changes the result. |

**Challenge the AI** loads a deliberately misleading claim and a fixed counterexample. **Show the work** lists the underlying rows and arithmetic. **Save worksheet** downloads the current decision and any draft. **See a saving instead** compares two delivered quotes from Day 4. A ₹600 negotiation only beats the next offer by ₹100. Add ₹150 delivery and even that advantage disappears.

### What runs where

- **Public website** · The four cases run deterministic checks in the browser. The separate replay panels use [recorded Prism results](examples/day-4/payments.json) and [GLM-5.3 tool calls](examples/day-5/form-plan.json). You can deliberately remove a credit or alter a salary and see the checks catch it. These four hosted cases use recorded results. The separate [trial](https://godfin.dev/try) supports live requests.
- **Local app** · Open [the same four cases](http://127.0.0.1:5312/sarvam-demo/cases) after setup. With a local key, expand **Independent review with Sarvam Prism**, approve one built-in example and choose **Ask Prism**. The [server](src/app/api/case-review/route.ts) reconstructs that example, sends one paid classification request and compares it with the rule-based result. Low confidence or disagreement calls for manual review. No model can move money or send a message.
- **Files and privacy** · Under **Try a sample file**, download a synthetic text template, change a whole-rupee amount or date and load it back. Only the supplied .txt format up to 4 KB is supported. Files stay in the tab. Use fictional data only. A local device voice can read the three certificate drafts when available. Nothing is filed, paid or sent to a contact.

[Case rules, test matrix and privacy boundaries](docs/CASES.md) · [Calculation code](src/app/sarvam-demo/cases/records.ts) · [Automated cases](tests/cases.test.ts) · [Setup](#run-the-integration-app)

## Day 5 · I changed jobs. Which tax option costs less?

<a href="https://godfin.dev/sarvam-demo/day-5#film"><img src="public/video/godfin-sarvam-day5-film.poster.webp" alt="GODFIN × Sarvam · Day 5 · Two questions before you file. Watch the film." width="100%"></a>

In this on-time salary example, the new regime looks cheaper. GODFIN finds a deposit you already recorded and asks two questions. Is it a five-year tax saver? When did the bank approve the electric car loan? Choose the **five-year tax saver** and **February 2023**. The old regime costs **₹5,200 less** in this example. Try April and the answer changes.

[Try the interactive demo](https://godfin.dev/sarvam-integration-day5) · [Watch Day 5](https://godfin.dev/sarvam-demo/day-5#film) · [Run the app](#run-the-integration-app) · [Check Content Studio](#verify-content-studio-on-its-own) · [See the results](docs/SUBMISSION.md)

### Follow the pointer

1. **You sign in yourself.** Pick the browser or desktop layout in this practice return.
2. **[GLM-5.3 on Token Factory](src/app/api/practice-plan/route.ts)** proposes which figures go where. GODFIN checks them against the example, then [clicks the tabs and fills the fields](src/app/form-practice.ts). You can pause at any time.
3. **One payment is missing?** The draft stops. Once both records agree, review what was filled. Nothing signs in, pays or files for you.

[Run the local screen](src/app/TaxWalk.tsx) · [Four successful model responses](examples/day-5/form-plan.json) · [How to check the numbers](docs/DAY_5.md)

### Same amount, wrong job

The separate **new-regime** exercise keeps tax fixed at ₹85,800. A missing salary tax payment makes it look like you owe ₹4,000. Confirm the right entry and the draft shows a possible ₹8,000 refund. That is money already paid. The ₹5,200 above is a change in the tax itself.

[Try the two entries](https://godfin.dev/sarvam-integration-day5#check). An April–June entry for ₹12,000 looks promising until you check the employer. It belongs to Job A. It’s already part of the ₹81,800. You need the October–December credit from Job B.

1. **Both records match.** Cowork stages the missing line. Check your Form 16 and Form 26AS, approve the change in the practice draft and save the worksheet.
2. **No entry for Job B.** Prism flags the discrepancy. Cowork leaves the credit out and GODFIN helps you ask payroll to check. A corrected example starts a fresh review.
3. **The amounts are identical.** The [local exercise](src/app/AgentDesk.tsx) reuses both results so you can practise checking which employer paid.

[See both API runs](examples/day-5/verified.json) · [Watch the agent steps](https://godfin.dev/sarvam-demo/day-5#extra) · [Follow the tool calls](src/lib/day-5-cowork.ts) · [Check the figures and official sources](docs/DAY_5.md)

## Day 4 · Three conversations you can check

### 1 · Did Meera’s ₹5,000 arrive?

[Listen to the request](public/calls/invoice.wav). Dictate hears “Mira”. You confirm **Meera** on invoice **GF-104** and approve the [fictional owner’s cloned voice](public/calls/diallo.wav).

Diallo would handle the phone conversation in Kannada. It [introduces itself as an AI assistant](public/calls/kannada.wav) and asks permission to talk and keep a transcript. You can read the transcript in Kannada and English. [Meera says she sent ₹5,000](public/calls/meera.wav). [Prism checks her reply](examples/day-4/review.json) against the ₹10,000 bill. GODFIN recognises bank alerts synced from Gmail.

| What the bank shows | What happens to the bill |
| --- | --- |
| [One verified incoming payment of ₹5,000](examples/day-4/payments.json#L2-L46) from Meera for GF-104, reference ending **4821** | GODFIN automatically subtracts it once. **₹5,000 is still due.** No callback. |
| [No matching credit](examples/day-4/payments.json#L47-L82) | **₹10,000 stays open.** Check your bank first. If you still cannot find the payment, you can approve [one callback](public/calls/follow-up.wav). |

On the approved callback, Diallo asks Meera for the transfer reference without blaming her. No repeated calls or automatic debits.

**On the website**, you hear recordings and try fixed bank examples. No one is called. The demo cannot access Gmail, connect to a bank or verify a real payment. No real person’s voice was cloned.

### 2 · Sauda

[Sauda](https://godfin.dev/sarvam-integration-day4#sauda) means “a bargain” in Hindi. [Ask for a better price](public/calls/quote.wav) on 100 boxes for a college event. Diallo negotiates in Kannada. [The seller agrees to ₹9,900](public/calls/vendor.wav) including tax. That covers ₹89 a box, ₹800 delivery and ₹200 packing. The price drops by ₹600 and beats the other supplier by **₹100**. Ask for the total in writing. No order is placed.

### 3 · Keep the family backups

The family needs storage until exams. If four months are enough, four payments of ₹830 total **₹3,320**. That’s ₹4,980 less than ₹8,300 for a year. [Hear the family question in Hindi](https://godfin.dev/sarvam-demo/day-4#extra). Two ₹830 entries could be one debit shown twice, separate work backups or two plans the family could share. [Check the plans](src/app/FamilyCheck.tsx) and [compare the results](examples/day-4/household.json) before cancelling anything.

### Hear Diallo in the local app

In **Voice companion**, choose a line, approve the example voice separately and select **Hear Diallo**. This paid [voice request](src/app/api/voice-copy/route.ts) returns a new recording of that line. [Listen to the results](docs/DAY_4.md#phone-calls-and-personal-voices) or [inspect the voice records](examples/day-4/owner-voice.json). No permanent voice is created.

We adapted the bill conversation from [Voice Agents practice chats](examples/day-4/conversations.json) and wrote the callback. Sarvam Voice Cloning produced Diallo’s lines and Bulbul voiced the replies.

In the [local app](src/app/DialloCalls.tsx), [check each pair of clips](src/app/api/call-review/route.ts), [translate and read a turn](src/app/api/call-line/route.ts) or start [web practice](src/app/api/diallo-session/route.ts). Compare the [original translations](examples/day-4/voices.json) with the [checked captions](examples/day-4/captions.json). One translation missed ₹10,000.

## How the five days fit together

| Day | What the person does | What GODFIN does with Sarvam |
| --- | --- | --- |
| [1 · Get the balance right](https://godfin.dev/sarvam-day1) | Scan the bill and say how much came in. | Document AI reads the bill. Saaras hears the payment. GODFIN subtracts it and checks the balance before Mayura and Bulbul read it back. |
| [2 · Ask in your own words](https://godfin.dev/sarvam-integration-day2) | “Um, where can I save more, uh, without making life harder?” | [Dictate returns both versions](examples/day-2/dictate.json). Check the question, then ask Advisor. Sarvam 105B points to a renewal worth checking. |
| [3 · Say what to do](https://godfin.dev/sarvam-integration-day3) | Record lunch, set a limit and add a plan in one go. | 105B separates the actions. Prism compares the plan with a saved entry from a Gmail receipt. You decide what to keep. The example has no inbox access. |
| [4 · Ask on my behalf](https://godfin.dev/sarvam-integration-day4) | “Meera says she paid half. Did it arrive?” | Hear Diallo ask in Kannada. Compare the transcript with the bill and [try both bank examples](examples/day-4/payments.json). |
| [5 · Compare and fill](https://godfin.dev/sarvam-integration-day5) | “Which option is cheaper?” | GLM-5.3 suggests the form entries. In the separate credit check, Prism compares the records, Cowork stages or holds the credit and 105B explains why. |

[Follow the Day 4 conversation](docs/DAY_4.md) or [try both tax examples](docs/DAY_5.md).

## Verify Content Studio on its own

Hear the [English reply from Voice Agents](examples/day-4/verified.json). Content Studio dubs a separate approved memo into Hindi using Ishita’s preset voice.

[Listen in English](public/day-4-recap.wav) → [Hear the Hindi export](public/day-4-hindi.wav) · [10 successful requests](examples/day-4/verified.json#L49-L125) · [File checks](tests/day-4.test.ts)

With the [local app running](#run-the-integration-app) and your standard key enabled, choose **Voice companion** and [Run Hindi dub](src/app/DayFour.tsx#L175-L192) or run `npm run studio -- --confirm` once. Either starts one paid [Content Studio job](https://docs.sarvam.ai/creative/api/dubbing/overview). The [Day 4 route](src/app/api/day-4/route.ts) uses [this code](src/lib/day-4.ts#L69-L117) to upload the memo and fetch the result. The [standalone check](scripts/check-day-4.mjs) works without a Voice Agents key.

## What you can verify

The [five main records](examples) cover **11 products** and 54 successful requests, including status checks and file transfers. See the [local app](src/app/CallPanel.tsx) and [its requests](src/app/api). The [voice results](examples/day-4/owner-voice.json) and [payment checks](examples/day-4/payments.json) have their own records, as do [Dictate’s cleaned question](examples/day-2/dictate.json), [Gemma’s questions](examples/day-3/interview.json) and [the price check](examples/day-3/offers.json).

Explore all five days on the [GODFIN website](https://godfin.dev/sarvam-demo) without a key. [Try the two Kannada conversations](https://godfin.dev/sarvam-integration-day4) or [hear the Hindi memo](https://godfin.dev/sarvam-demo/day-4#extra).

| Product | Try this in the local app | Provider call | Evidence |
| --- | --- | --- | --- |
| **Dictate** | [One breath](src/app/DayThree.tsx) turns a [10.96-second note](public/day-3-note.wav) into a transcript. 105B splits it into three drafts. | [POST /v2/dictate](src/lib/day-3.ts) | [What the speaker said](examples/day-3/verified.json) |
| **Prism Decisions** | Check a storage charge or compare Meera’s payment with the bank example. | [POST /v2/systemone](src/lib/day-3.ts) · [Payment check](src/app/api/payment-check/route.ts) | [Storage](examples/day-3/verified.json) · [Both balances](examples/day-4/payments.json) |
| **Voice Agents** | [Voice companion](src/app/DayFour.tsx) sends a fixed question or opens the mic with permission. | [Request access](src/lib/day-4-session.ts) · [Two-way web conversation](src/lib/day-4-voice.ts) | [Transcript and timings](examples/day-4/verified.json) · [Reply](public/day-4-reply.wav) |
| **Content Studio · Dubbing** | Approve the separate English family memo and listen to the Hindi version. | [POST /dubbing/jobs](src/lib/day-4.ts) | [Job sequence](examples/day-4/verified.json) · [Hindi WAV](public/day-4-hindi.wav) |
| **Cowork · Managed Agents** | [Tax rehearsal](src/app/DayFive.tsx) fills a practice return, checks two records and stages or holds a credit. | [Three actions and cleanup](src/lib/day-5-cowork.ts) | [Both cases, including cleanup](examples/day-5/verified.json) |
| **Token Factory · Gemma 4 31B and GLM-5.3** | [Compare plans](src/app/DayTwo.tsx) reads [this image](public/renewal.png). [GLM-5.3](src/app/TaxWalk.tsx) maps the salary records to practice fields. | [`gemma4` · POST /v2/chat/completions](src/lib/day-2.ts) · [`glm5.3` tool request](src/app/api/practice-plan/route.ts) | [Two prices from the image](examples/day-2/verified.json) · [Four drafts](examples/day-5/form-plan.json) |
| **Sarvam 105B** | [Ask Advisor or Diallo](src/app/DayTwo.tsx) about spending or a goal. Also explains the checked plan comparison. | [`sarvam-105b` and `sarvam-105b-conversations` · POST /v2/chat/completions](src/lib/calls.ts) | [Three replies with token counts](examples/day-2/verified.json) |
| **Document AI** | [Read a bill](src/app/DayOne.tsx) and check four lines against the image. | [POST /doc-ai/v1/job/extract · status · results](src/app/api/sarvam-demo/extract/route.ts) | [₹3,170.30](examples/day-1/verified.json) |
| **Saaras v4** | [Hear a payment](src/app/DayOne.tsx) and compare it to the returned transcript. | [POST /speech-to-text](src/app/api/sarvam-demo/transcribe/route.ts) | [₹4,000 by UPI](examples/day-1/verified.json) |
| **Mayura** | [Listen in Hindi](src/app/DayOne.tsx) translates the wording. GODFIN checks the amounts. | [POST /translate](src/lib/sarvam-demo-server.ts) | [Hindi text](examples/day-1/verified.json) |
| **Bulbul v4 Flash** | Play the returned Hindi audio in the same view. | [POST /text-to-speech](src/app/api/sarvam-demo/narrate/route.ts) | [WAV size and digest](examples/day-1/verified.json) |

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

Open [127.0.0.1:5312](http://127.0.0.1:5312). Choose **Voice companion** to play the two requests. Choose **Tax rehearsal**, answer two questions and click **Fill** for a recorded draft. With the server key enabled and consent checked, **Run GLM-5.3 live** makes one paid model request. The separate **Try locally** and **Run Cowork** buttons check the employer credits.

### Verify the four cases offline

From the repository root, after `npm ci`, run the focused tests or the full local CI sequence. Neither requires a paid provider request.

```sh
node --import tsx --test tests/cases.test.ts
npm run verify
```

The focused suite covers the six invoice combinations, three salary states, payment status and purchase combinations, the date cutoff, sample parsing, response tampering and the route’s consent checks. It substitutes a test response for Prism. The live provider path requires a separate opt-in.

### Optional live calls

**For live checks**, set `SARVAM_DEMO_ENABLED=true` and your own `SARVAM_API_KEY` in `.env.local`. Restart the server. Select a day, read the data notice, tick consent and run an action. Sarvam charges the configured account at [its published rates](https://docs.sarvam.ai/api/getting-started/pricing). Each result lists the requests sent to Sarvam.

You can also run one command in a second terminal. Each command sends the supplied examples to Sarvam and incurs charges.

```sh
npm run live -- --day 1
npm run live -- --day 2
npm run live -- --day 3
npm run live -- --day 4
npm run live -- --day 5
```

**The Day 4 command runs the English family conversation and the Hindi dub.** Follow [Voice Agents setup](docs/DAY_4.md) for the second key. **Hear Diallo** and the two payment checks are separate actions in the app. Each uses the standard key and costs one request.

**The Day 5 command and Run Cowork create temporary resources.** The live command runs two cases. Each creates a private agent version, opens a session, runs three tools and removes the session and agent. [Review the limits and cleanup](docs/DAY_5.md) first.

[The checker](scripts/live.mjs) fails on an absent call or an incorrect result. Add `--save` to replace a local receipt after success. For offline checks use `npm run verify` with the dev server stopped. CI runs without a Sarvam key.

## Films and examples

| Day | Money question | Try the app | Film or call evidence | Implementation |
| --- | --- | --- | --- | --- |
| 1 · Dec 25 | Who still owes me money? | [Bills & payments](https://godfin.dev/sarvam-integration-day1) | [Day 1 · 50s](https://godfin.dev/sarvam-day1) | [Voice and documents](docs/SARVAM_INTEGRATION.md) |
| 2 · Dec 26 | Is the annual plan actually cheaper? | [Advisor & Companion](https://godfin.dev/sarvam-integration-day2) | [Day 2 · 92s](https://godfin.dev/sarvam-demo/day-2) | [105B and Gemma 4](docs/DAY_2.md) |
| 3 · Dec 27 | Did I count storage twice? | [One breath](https://godfin.dev/sarvam-integration-day3) | [Day 3 · 112s](https://godfin.dev/sarvam-demo/day-3) | [Dictate → 105B → Prism](src/lib/day-3.ts) |
| 4 · Dec 28 | Could you ask for me? | [Meera](https://godfin.dev/sarvam-integration-day4) · [Sauda](https://godfin.dev/sarvam-integration-day4#sauda) | [Day 4 · Watch the film](https://godfin.dev/sarvam-demo/day-4) | [Diallo and the payment check](docs/DAY_4.md) |
| 5 · Dec 29 | Which tax regime costs less? | [Compare and fill](https://godfin.dev/sarvam-integration-day5) | [Day 5 · 3 min 10s](https://godfin.dev/sarvam-demo/day-5) | [Token Factory, Cowork, Prism and 105B](docs/DAY_5.md) |

[Five-day roadmap](https://godfin.dev/sarvam-demo) · [Film guide](docs/DEMO_GUIDE.md) · [Architecture](docs/ARCHITECTURE.md) · [Data handling](docs/PRIVACY.md) · [Security](SECURITY.md) · [License](LICENSE)

Sarvam Year-End Hackathon · Track 03 · Save More Money
