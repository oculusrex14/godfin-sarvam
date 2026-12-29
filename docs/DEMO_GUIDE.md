# GODFIN × Sarvam · Film guide

This guide covers all five films. Start on the [five-day roadmap](https://godfin.dev/sarvam-demo) or open the [GODFIN dashboard](https://godfin.dev/demo) to explore on your own.

## [Day 1 · Bills and payments](https://godfin.dev/sarvam-integration-day1)

[Film version · 50s](https://godfin.dev/sarvam-day1) · [English captions](../public/video/godfin-sarvam-film.en.vtt) · [Recorded results](../examples/day-1/outputs.json)

- [Scan a bill](https://godfin.dev/sarvam-integration-day1?view=invoices&flow=scan). Compare the four lines with the ₹3,170.30 total from Document AI.
- [Play the payment note](https://godfin.dev/sarvam-integration-day1?view=invoices&flow=voice). Did Saaras hear ₹4,000?
- [Hear a summary](https://godfin.dev/sarvam-integration-day1?view=invoices&flow=summary). Choose a language and check the amounts.

## [Day 2 · Advisor and Companion](https://godfin.dev/sarvam-integration-day2)

[Film version · 92s](https://godfin.dev/sarvam-demo/day-2) · [English captions](../public/video/godfin-sarvam-day2-film.en.vtt) · [Eight answers](../examples/day-2/answers.json)

- Ask **Advisor** a spending question and expand **Check the figures**.
- Open [Companion](https://godfin.dev/sarvam-integration-day2/dashboard?companion=chat) and ask Diallo how much you have saved for emergencies.
- Check the ₹830 storage plan in [Subscriptions](https://godfin.dev/sarvam-integration-day2/subscriptions). Find out who still uses it before cancelling.

## Day 3 · One note, three drafts

[Film version · 112s](https://godfin.dev/sarvam-demo/day-3) · [English captions](../public/video/godfin-sarvam-day3-film.en.vtt) · [Recorded results](../examples/day-3/verified.json)

[Play the note](https://godfin.dev/sarvam-integration-day3) and select lunch and the food budget. You have ₹1,720 left. Clear lunch and the balance returns to ₹2,000. Check the existing ₹830 storage entry. Adding it twice would overstate yearly spending by ₹9,960.

## [Day 4 · Can Diallo ask for me?](https://godfin.dev/sarvam-integration-day4)

[Film version · Listen for three decisions](https://godfin.dev/sarvam-demo/day-4) · [English captions](../public/video/godfin-sarvam-day4-film.en.vtt) · [Day 4 guide](DAY_4.md)

The website plays recordings and uses fixed bank examples. It makes no phone calls, opens no inbox and verifies no real payment. No real person’s voice was cloned.

1. **Meera’s bill.** Confirm Meera on GF-104 and approve the fictional owner’s cloned voice. Listen for Diallo’s AI introduction and request for consent in Kannada. Read the transcript in Kannada and English. Meera says she paid ₹5,000 of ₹10,000. Prism checks her reply against the bill.
2. **Try both bank examples.** GODFIN would recognise bank alerts synced from Gmail. [A verified incoming payment of ₹5,000 from Meera](../examples/day-4/payments.json#L2-L46) for GF-104, reference ending **4821**, reduces the balance to **₹5,000** once. [No match](../examples/day-4/payments.json#L47-L82) leaves **₹10,000** open. Check your bank, then approve one callback if needed. [Listen for the request for a transfer reference](../public/calls/follow-up.wav). Diallo asks without blame. There are no repeated calls or automatic debits.
3. **[Sauda](https://godfin.dev/sarvam-integration-day4#sauda)** means “a bargain” in Hindi. Listen for the price of 100 boxes with delivery, packing and tax. The seller cuts ₹600. At ₹9,900 the offer beats the other supplier by ₹100.
4. **[Family plan](https://godfin.dev/sarvam-demo/day-4#extra).** Listen to the [English answer](../public/day-4-reply.wav), then the [separate Hindi memo](../public/day-4-hindi.wav). Four months of backups cost ₹3,320. That’s ₹4,980 less than the ₹8,300 annual plan if four months are enough.

## [Day 5 · Two questions before you file](https://godfin.dev/sarvam-integration-day5)

[Film version · 3 min 10s](https://godfin.dev/sarvam-demo/day-5) · [English captions](../public/video/godfin-sarvam-day5-film.en.vtt) · [Recorded results](../examples/day-5/verified.json)

Choose the five-year deposit and February 2023. The old regime now costs ₹5,200 less in this example. Try April and compare. [Fill a practice return](https://godfin.dev/sarvam-integration-day5) in either layout. Pause on any field. [Run GLM-5.3 with a local key](DAY_5.md#watch-the-boxes-fill-in) for a fresh proposal.

### A separate check on the second job

[Compare two ₹12,000 entries](https://godfin.dev/sarvam-integration-day5#check). Pick **Hold it** or **Count it**. Check the employer and save the note. Try a corrected 26AS. Once both records match, approve the change and save the review sheet.

In the [local app](../README.md#run-the-integration-app), choose **Tax rehearsal → Both in 26AS → Try locally**. Check the ₹12,000 entry. Choose **Second missing** and watch the credit stay on hold. **Run Cowork** makes a paid request with [these permissions](DAY_5.md#live-contract-and-limits).

## On your machine

[Run the integration app](../README.md#run-the-integration-app). Saved examples need no key. New requests require your own key and consent and can incur charges.

- **Days 1–3.** Compare [the bill and spoken balance](../examples/day-1/verified.json) with the originals. Try **Run both models** for the renewal or ask Diallo about your emergency fund. [Compare the answers](../examples/day-2/verified.json). For the voice note, choose **One breath** and select **Run**.
- **Day 4.** In **Voice companion**, pick a line, approve the example voice separately and select **Hear Diallo**. [Compare the recordings](../examples/day-4/owner-voice.json). Try **Run with a credit** and **Run with no match** to compare the balances.
- **Family plan.** Expand **Hear the saved outputs** to listen for free. Follow [the setup guide](DAY_4.md) for **Run recorded turn** and **Run Hindi dub**. [Inspect both results](../examples/day-4/verified.json).
