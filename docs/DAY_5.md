# Day Five · Which tax regime costs less?

[Try the interactive demo](https://godfin.dev/sarvam-integration-day5) · [Film with English captions](https://godfin.dev/sarvam-demo/day-5) · [Step through the form](https://godfin.dev/sarvam-demo/day-5#extra)

## Two questions before you file

Take one on-time return for AY 2026–27 with ₹14,25,000 in salary. The new regime gives ₹85,800 in tax. With just the eligible rent exemption and employee PF in this example, the old regime costs more. Check the deposit receipt, then check the date **the bank approved the loan**.

| What you confirm | Old regime | Cheaper option |
| --- | ---: | --- |
| Regular deposit, April 2023 loan | ₹1,24,800 | New by ₹39,000 |
| Five-year tax saver, April 2023 loan | ₹1,01,400 | New by ₹15,600 |
| Five-year tax saver, February 2023 loan | ₹80,600 | Old by ₹5,200 |

The deposit and eligible interest are ₹1,00,000 each. The EV example assumes a qualifying bank loan. The [Income Tax Department’s deduction guide](https://www.incometax.gov.in/iec/foportal/help/individual/return-applicable-1?mobile-app=1) covers the sanction window. These are fixed examples including cess. Owning an electric car alone does not qualify.

### Watch the boxes fill in

[Compare and fill](https://godfin.dev/sarvam-integration-day5) or choose **Tax rehearsal** in the [local app](../src/app/TaxWalk.tsx). Pick **Yes, five-year tax saver**, then **February 2023**. Choose a browser or desktop layout and press **Fill**. Watch the wages add up, pause the pointer or try a missing payment. If both payments match, ₹93,800 paid less ₹80,600 tax leaves a **possible ₹13,200 refund**. The ₹5,200 saving is already included in this comparison.

To verify the live call, enable a local key and consent, then press **Run GLM-5.3 live** once. Each click makes a paid [Token Factory](https://docs.sarvam.ai/api/token-factory/models) request. [The route](../src/app/api/practice-plan/route.ts) asks for one `prepare_draft` tool call. [The field check](../src/lib/tax-plan.ts) rejects extra fields, changed amounts and a wrong stop point. [The practice screen](../src/app/form-practice.ts) clicks its own controls and types the checked amounts. Both layouts run inside the page. It cannot access another window, sign in, pay, submit or verify a return.

[Four successful requests](../examples/day-5/form-plan.json) cover each regime with the second payment present or missing. [Offline tests](../tests/practice-plan.test.ts) check the results. The hosted walkthrough replays these responses without taking a key.

## Same amount, different employer

This second exercise keeps the new regime fixed. It checks how much you already paid.

[Start at the question](https://godfin.dev/sarvam-integration-day5#check). Job B’s Form 16 shows ₹12,000 in October–December. Another ₹12,000 appears in the first employer’s April–June figures. Should you add it?

| Part of the year | Employer | Amount in this exercise | Already in the draft? |
| --- | --- | ---: | --- |
| Apr–Jun | A | ₹12,000 | Yes |
| Jul–Sep | A | ₹69,800 | Yes |
| Oct–Dec | B | ₹12,000 | No. Check the second record first. |

The first two amounts add up to ₹81,800. Reusing the earlier line would count it twice. Check the employer and period as well as the amount. [Form 16, Part A](https://incometaxindia.gov.in/forms/income-tax%20rules/103120000000007849.pdf) identifies the deductor and groups TDS by quarter. The labels A and B stand in for the employers in this exercise. They contain no real identifiers.

If Job B is missing, [the department's guidance](https://www.incometax.gov.in/iec/foportal/help/e-filing-manage-tax-credit-mismatch-faq) is to ask the deductor to check the TDS reporting. **Save payroll note** prepares a text file. It does not contact the employer. **Try a corrected 26AS** shows what to recheck if the employer corrects the record. The old approval is cleared. Only the matching case can produce a worksheet after a fresh check.

The quarter split is an extra local illustration. The two [actual agent runs](../examples/day-5/verified.json) used annual figures. The [practice screen](../src/app/AgentDesk.tsx) replays their three actions, or those of a fresh successful local request. [The checks](../src/app/practice-commands.ts) lock review if a figure, decision or step disagrees. [Offline tests](../tests/practice-commands.test.ts) cover reordered steps, changed amounts and the wrong employer.

## Try the Cowork credit check

[Open the integration app](../README.md#run-the-integration-app) · [See the two runs](../examples/day-5/verified.json)

Choose **Tax rehearsal**. **Try locally** exercises the field rules offline. **Run Cowork** uses a configured account, creates a temporary agent and returns a live decision and explanation. Each press is billable.

1. Choose **Both in 26AS**. Run locally or consent and press **Run Cowork**. Compare the two highlighted ₹12,000 entries. The credit is only staged, so TDS stays at ₹81,800.
2. Check the review box and apply to the practice draft. TDS moves to ₹93,800. The app stops before declaration. There is no portal login, filing, payment or transfer.
3. Choose **Second missing**. The case resets. The missing 26AS entry blocks the credit and any refund estimate. Ask the employer to check its TDS reporting and recheck the statement after correction.

## Evidence and arithmetic for the credit check

Indian ordinary salary only, FY 2025–26, AY 2026–27, new regime. No other income, tax credits, interest, fees or adjustments. These are fixed teaching figures. The app has no connection to taxpayer records.

- ₹8,55,000 + ₹5,70,000 = ₹14,25,000. Subtract the [annual salary deduction](https://www.incometaxindia.gov.in/income-from-salary) of ₹75,000 once, leaving ₹13,50,000.
- The [department’s slabs and cess](https://www.incometax.gov.in/iec/foportal/help/individual/return-applicable-1?mobile-app=1) yield ₹0 + ₹20,000 + ₹40,000 + ₹22,500 = ₹82,500. No surcharge or rebate. Tax is below the ₹1,50,000 excess over ₹12 lakh, so [marginal relief](https://wm.incometaxindia.gov.in/w/tax-rates-and-computation) is zero. Add 4% cess of ₹3,300 to get ₹85,800.
- The draft shows ₹85,800 − ₹81,800 = ₹4,000 due. When both Form 16 certificates agree with the corresponding 26AS lines, ₹93,800 − ₹85,800 gives a **possible ₹8,000 refund** if fully verified and eligible. This is excess withholding. The department determines the [actual refund](https://www.incometax.gov.in/iec/foportal/help/refund_status_user_manual?mobile-app=1). A [TDS mismatch](https://www.incometax.gov.in/iec/foportal/help/all-topics/e-filing-services/tax-credit-mismatch) requires reconciliation first.

## Live contract and limits

Use the shell’s server key and consent guard. The [same Sarvam key](https://docs.sarvam.ai/managed-agents/authentication) needs permission to manage private agents and sessions. No separate key, existing agent ID, connector, upload or account details. **Run Cowork** makes one JSON POST to `/api/day-5` with exactly `{"live":true,"consent":true,"scenario":"matched"}` or the scenario `"missing"`.

- [Prism Decisions](https://docs.sarvam.ai/api/token-factory/decisions-api) classifies the second line through `POST /v2/systemone`. Disagreement with either source check stops the run. Confidence is a model score, never a refund probability.
- Cowork uses [Sarvam Managed Agents REST](https://docs.sarvam.ai/managed-agents/sdks/rest-api) on `https://chat.sarvamclaw.sarvam.ai`. [API sessions require a deployed version](https://docs.sarvam.ai/managed-agents/features/versions-and-deploy). The dashboard draft playground is separate. Each live run creates a private `day5-rehearsal-*` agent, saves and activates version 1 and opens one session. All [built-in tools](https://docs.sarvam.ai/managed-agents/features/agents-and-models) are disabled.
- [Streamed requests](https://docs.sarvam.ai/managed-agents/features/streaming-and-events) invoke [client functions](https://docs.sarvam.ai/managed-agents/features/function-tools) in the server process. Only `fill_salary` → `check_tds` → `stage_credit` or `hold_credit` can run. Order, arguments and amounts are checked locally. Each batch returns results once with its idempotency key. Approval stays in the UI. No generated code or free-form commands execute.
- The route attempts to stop failed turns and delete its [session](https://docs.sarvam.ai/managed-agents/features/sessions-and-history) and agent even on errors. After interruption or a cleanup warning, check the dashboard for that run’s temporary agent and session before retrying. Deletion does not establish provider log retention.
- [Sarvam 105B](https://docs.sarvam.ai/api/token-factory/chat-completions) explains the omitted withholding through `/v2/chat/completions` with a 384-token cap. The app checks the text and derives every balance locally.

## Reproduce both Cowork branches

Run `node --import tsx --test tests/day-5.test.ts` offline. With the configured local server running, `npm run live -- --day 5` makes **two paid runs**, first matched and then missing. The [checker](../scripts/check-day-5.mjs) requires both branches to finish. Each of the [recorded cases](../examples/day-5/verified.json) includes the following calls.

| Step | Method and path | Verified response |
| --- | --- | --- |
| Prism | `POST /v2/systemone` | 200 · `omission` or `mismatch` |
| Cowork setup | `POST /v2/agents`, `POST /v2/agents/{id}/versions`, `POST /v2/agents/{id}/deploy` | 201, 201, 200 · temporary version 1 |
| Cowork session | `POST /v1/conversations`, `POST /v1/responses` | 201, 200 · tool requests stream back |
| Hand-off | `POST /v1/conversations/{id}/tool-results` three times | 200 each · `fill_salary`, `check_tds` and either `stage_credit` or `hold_credit` |
| Cleanup | `DELETE /v1/conversations/{id}` and `DELETE /v2/agents/{id}` | 204 each |
| Explanation | `POST /v2/chat/completions` | 200 · 105B names the incomplete record |

The [Cowork adapter](../src/lib/day-5-cowork.ts) uses `chat.sarvamclaw.sarvam.ai`. [Prism and 105B](../src/lib/day-5.ts) use `api.sarvam.ai`. Version activation here affects only the temporary agent. No website deployment is involved.

The [tool rules](../src/lib/day-5-case.ts) enforce order and exact amounts. Each tool acts on the in-memory practice form, with no access to a real portal. The agent cannot approve the draft. The local [review control](../src/app/DayFive.tsx) is a separate human action and stops before declaration. These examples omit other income, interest and fees and cannot determine a real refund.

Each managed turn allows up to five model calls, 320 output tokens per response and 32,000 turn tokens. The adapter accepts at most three tool calls and stops waiting after 80 seconds. A failed turn can add a stop request. Check the account for leftover sessions or agents before retrying. [Sarvam pricing](https://docs.sarvam.ai/api/getting-started/pricing).
