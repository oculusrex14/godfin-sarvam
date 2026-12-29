# Four money checks · Day 5

[Open in a browser](https://godfin.dev/sarvam-demo/cases) · [Run the integration app](../README.md#run-the-integration-app) · [Original tax walkthrough](DAY_5.md)

Use the controls on the left or above the result. The decision, supporting records, calculation, amounts and follow-up are recomputed together. Reset restores the built-in example. Open a case by its link to start fresh. A link identifies the case only. It never contains a file, edited amount or message.

## What to test

### 1. [Freelance invoice](https://godfin.dev/sarvam-demo/cases#invoice)

For this FY 2025–26 illustration, GF-205 totals ₹1,00,000. The client reports ₹10,000 of tax withheld. We take this amount from the sample note. The app does not choose a rate or determine whether TDS applies.

| Bank transfer | Matching tax record | Remaining evidence needed |
| --- | --- | --- |
| ₹90,000 | Missing | Ask for the certificate and a check of the tax entry. Keep ₹10,000 unresolved. |
| ₹90,000 | ₹10,000 from another payer | The amount alone cannot identify a payer. Keep the same hold. |
| ₹90,000 | ₹10,000 from Nila | The two records cover the example. Remove the draft. |
| Missing | ₹10,000 from Nila | Ask for the ₹90,000 transfer reference. |
| Missing | Missing or wrong payer | Keep ₹1,00,000 unresolved. Request both records. |

The English, Hindi and Kannada certificate requests are written templates. **Listen** uses an installed local voice if available. **Save draft** creates a text file. No phone or email service receives the message. The example distinguishes the [Form 16A certificate from the tax statement](https://www.incometax.gov.in/iec/foportal/help/individual-business-profession) and illustrates a [tax credit mismatch](https://www.incometax.gov.in/iec/foportal/help/all-topics/e-filing-services/tax-credit-mismatch).

### 2. [Two employers](https://godfin.dev/sarvam-demo/cases#salary)

Each row names the employer and period. Job A paid ₹8,55,000. Job B paid ₹5,70,000 and reports A’s salary in a separate prior-employer row. Their own salary rows add up to ₹14,25,000. **Left blank** removes that carry-over. **Conflicting figure** requires payroll review. No tax difference is inferred from an inflated salary. These are simplified [Form 16 Part B](https://incometaxindia.gov.in/forms/income-tax%20rules/103120000000007849.pdf?page=2#page=2) examples. The [filing rehearsal](DAY_5.md) handles the separate tax comparison.

### 3. [UPI retry](https://godfin.dev/sarvam-demo/cases#upi)

U-481 is pending and U-502 has settled. Change the first transfer to **Settled**. Confirm one order to see a draft for ₹895 or two orders to clear the suspicion. The merchant, order, reference and settlement status all matter. Test **Same reference** and **Different shop**.

Try a merchant refund or a bank reversal. Either removes the current draft. Add a second credit to trigger manual review. Any downloaded copy remains on your device. The demo does not initiate a dispute, contact a merchant or monitor your bank.

### 4. [Joining bonus](https://godfin.dev/sarvam-demo/cases#bonus)

Read the sample clause. It uses the **last working day** and an exclusive cutoff of 1 February 2027. Compare 31 January with 1 February. Switch between gross repayment (₹2,00,000) and net repayment (₹1,60,000). The example assumes a single full repayment, no proration and no automatic tax recovery. A different contract requires separate review.

## How to try a file

Open **Try a sample file → Download sample**. For example, change the joining bonus in a copy of the agreement and keep the labels exactly as shown.

```text
Joining agreement | Sample
Joining bonus INR 300000.
Net amount received INR 240000.
If your last working day is before 2027-02-01, repay the gross bonus in full. Otherwise nothing is due.
```

Load the .txt file under **Joining bonus**, then select **Day before**. Check for ₹3,00,000 due and a ₹60,000 gap. Change the date in the file to 2027-02-29 to see rejection. A rejected file leaves the last valid example in place.

- The reader accepts complete UTF-8 sample templates up to 4 KB. Use whole rupees up to eight digits, without commas, and ISO dates from 2000 through 2099. Preserve the fixture names and reference IDs. Free-form contracts, PDFs and bank exports are outside this reader.
- Loaded records remain in browser memory. No file content enters the review API. **Challenge the AI** explicitly loads a built-in counterexample. Reset or switch cases to clear changes. Downloads are plain text and remain yours to delete.
- **Net paid** tracks the settled cash leg shown in each example. **Potential recovery** requires a supported duplicate. **Recovered** tracks a returned payment. **Saved** measures a lower like-for-like cost. These independent examples do not form a portfolio total.

## Sarvam and the decision boundary

[CaseDesk](../src/app/sarvam-demo/cases/CaseDesk.tsx) renders the result of [reconcile](../src/app/sarvam-demo/cases/records.ts). [Replay](../src/app/sarvam-demo/cases/Replay.tsx) uses separate saved examples. In the invoice and UPI panels, remove a credit from the [Prism payment example](../examples/day-4/payments.json). In salary and bonus, change the [GLM-5.3 proposal](../examples/day-5/form-plan.json) and observe [the same validator used by the practice form](../src/lib/tax-plan.ts). The altered examples are deliberate tests. The recorded output files stay intact.

The separate price exercise uses [Sauda’s Kannada reply](../examples/day-4/review.json) and a hypothetical receipt. ₹9,900 against a comparable delivered price of ₹10,000 saves ₹100 only with the example receipt. Adding ₹150 of delivery clears the receipt and makes the quote more expensive.

### Optional live review on localhost

1. [Start the local app](../README.md#run-the-integration-app) and configure your own key for live calls. Open [the local cases](http://127.0.0.1:5312/sarvam-demo/cases). Reset a case if you previously loaded a file.
2. Expand **Independent review with Sarvam Prism**. Approve one paid check, then choose **Ask Prism**. The app sends a preset name and two consent flags to [the guarded route](../src/app/api/case-review/route.ts). The server rejects extra fields and unknown presets. It builds the records and criteria from [the server-owned list](../src/app/sarvam-demo/cases/review.ts).
3. The server requests one choice from `sarvam-prism` via `POST /v2/systemone`. It checks the model, labels, winning choice, probability range and sum. A different choice or probability below 80% requires manual review. An invalid response fails closed. The result cannot update the ledger.
4. Inspect the returned choice, probability and `X-Sarvam-Calls` trace. The trace records request metadata. A failed call never triggers a simulated success. The hosted site omits this route.

Run `node --import tsx --test tests/cases.test.ts` after installing dependencies. [The tests](../tests/cases.test.ts) exercise the local rules, archived salary replay, consent and route contract with a stubbed network response. Use `npm run verify` for lint, type checks, all tests, media verification and the production build.
