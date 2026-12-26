# Try the Sarvam examples

Start from the [five-day roadmap](https://godfin.dev/sarvam-demo) or open a day below. Use the arrows in the app to switch between available days. The [ordinary GODFIN demo](https://godfin.dev/demo) starts on the dashboard with no guided example selected.

## [Day 1 · Bills and payments](https://godfin.dev/sarvam-integration-day1)

[Watch the film and read about Day 1](https://godfin.dev/sarvam-day1) · [View the recorded results](../examples/day-1/outputs.json)

- [Scan a bill](https://godfin.dev/sarvam-integration-day1?view=invoices&flow=scan). Inspect the Document AI result, four line items and ₹3,170.30 total.
- [Play the payment note](https://godfin.dev/sarvam-integration-day1?view=invoices&flow=voice). Compare the clip with the Saaras v4 transcript.
- [Hear a summary](https://godfin.dev/sarvam-integration-day1?view=invoices&flow=summary). Choose an available language and compare the audio with the original figures.

## [Day 2 · Advisor and Companion](https://godfin.dev/sarvam-integration-day2)

[Watch the film and read about Day 2](https://godfin.dev/sarvam-demo/day-2) · [Read all eight answers](../examples/day-2/answers.json)

- **Advisor** starts with questions about income, spending and budgets. Pick one and expand **Check the figures**.
- [Companion](https://godfin.dev/sarvam-integration-day2/dashboard?companion=chat) opens Diallo. Check how much of the emergency fund has been saved.
- [Subscriptions](https://godfin.dev/sarvam-integration-day2/subscriptions) shows why an ₹830 storage plan is worth checking before the next renewal. Missing usage information does not mean a plan is unused.

## On your machine

[Run the integration app](../README.md#run-the-integration-app). Choose a day, read the data notice, and approve the supplied inputs. Select **Run both models** for the renewal comparison or **Ask Diallo → How is my emergency fund going?** for a Companion check. Compare the output with the [Day 2 receipt](../examples/day-2/verified.json). [Day 1](../examples/day-1/verified.json) covers the bill, note and Hindi balance. Each live check uses credits. The website walkthroughs above use saved results.
