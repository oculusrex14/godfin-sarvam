"use client";
import { useState } from "react";
import payments from "../../../../examples/day-4/payments.json";
import requests from "../../../../examples/day-5/form-plan.json";
import review from "../../../../examples/day-4/review.json";
import { checkedDraft } from "@/lib/tax-plan";
import { money, type CaseId } from "./records";

export function verifyReplay(tamper: boolean) {
  const run = requests.new;
  const proposal = { ...run.output.draft };
  if (tamper) proposal.gross += 855000;
  try {
    checkedDraft("new", proposal);
    return "Accepted for review · " + money(proposal.gross) + " matches the fixed salary records.";
  } catch {
    return "Blocked · " + money(proposal.gross) + " counts Job A twice. No fields filled.";
  }
}

export function Replay({ id }: { id: CaseId }) {
  const [alter, setAlter] = useState(false);
  const isTax = id === "salary" || id === "bonus";
  const run = payments[0];
  const data = run.output;
  const present =
    !alter &&
    data.credits.some(
      (c) =>
        c.verified &&
        c.direction === "incoming" &&
        c.invoiceId === data.invoice.id &&
        c.payer === data.invoice.customer &&
        c.amountINR === data.invoice.reportedINR &&
        c.referenceEnding === "4821",
    );
  return (
    <div className="mc-replay">
      <small>Recorded Sarvam run · {isTax ? "Day 5" : "Day 4"}</small>
      <h3>
        {isTax ? "Can an altered draft slip through?" : "Can a model verdict replace a bank record?"}
      </h3>
      <p>
        {isTax
          ? "GLM-5.3 returned a gross salary of " +
            money(requests.new.output.draft.gross) +
            " on Token Factory. Try adding Job A again to the saved response."
          : "Prism matched Meera’s " +
            money(data.invoice.reportedINR) +
            " transfer with " +
            (data.prism.probability * 100).toFixed(1) +
            "% confidence. Remove the supporting credit but keep the original prediction."}
      </p>
      <div className="mc-row">
        <button aria-pressed={!alter} onClick={() => setAlter(false)}>
          Original record
        </button>
        <button aria-pressed={alter} onClick={() => setAlter(true)}>
          {isTax ? "Count A twice" : "Remove credit"}
        </button>
      </div>
      <strong role="status">
        {isTax
          ? verifyReplay(alter)
          : present
            ? "Reference 4821 matches · " + money(data.balanceINR) + " remains due."
            : "Blocked · " + money(data.invoice.openINR) + " stays open. The saved prediction is stale."}
      </strong>
      <p>
        {isTax ? "GLM-5.3" : "Sarvam Prism"} · HTTP {isTax ? requests.new.http : run.http} ·{" "}
        {isTax ? requests.new.calls[0].ms : run.calls[0].ms} ms · No new request
      </p>
    </div>
  );
}

export function CostCheck() {
  const [fee, setFee] = useState(false);
  const [bought, setBought] = useState(false);
  const cost = 9900 + (fee ? 150 : 0),
    gap = 10000 - cost;
  return (
    <details>
      <summary>See a saving instead</summary>
      <p>
        Separate Day 4 example · The seller cut ₹10,500 to ₹9,900 for 100 boxes. The next delivered offer
        is ₹10,000. Prism asked for clarification on the quote. Compare the written terms.
      </p>
      <blockquote lang="kn">{review.quote.output.transcript}</blockquote>
      <div className="mc-row">
        <button
          aria-pressed={fee}
          onClick={() => {
            setFee(!fee);
            setBought(false);
          }}
        >
          {fee ? "Remove extra delivery" : "Add ₹150 delivery"}
        </button>
        <button aria-pressed={bought} onClick={() => setBought(!bought)}>
          {bought ? "Clear example receipt" : "Add example receipt"}
        </button>
      </div>
      <p role="status">
        {money(cost)} delivered · {money(Math.abs(gap))} {gap > 0 ? "less" : "more"} than the
        alternative. <strong>Saved {money(bought ? Math.max(0, gap) : 0)}</strong>{" "}
        {bought ? "with this example receipt." : "without a purchase."}
      </p>
      <a href="https://godfin.dev/sarvam-integration-day4#sauda">Hear the negotiation ↗</a>
    </details>
  );
}
