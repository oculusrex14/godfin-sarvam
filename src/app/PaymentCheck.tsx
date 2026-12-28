"use client";

import { useEffect, useState } from "react";
import type { PaymentResult, PaymentScenario } from "@/lib/payment-check";
import { type Call, Receipt, run } from "./Receipt";

export default function PaymentCheck({ allowed, onActive }: { allowed: boolean; onActive: (active: boolean) => void }) {
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const [receipt, setReceipt] = useState<{ result: PaymentResult; calls: Call[] }>();
  const result = receipt?.result;

  useEffect(() => {
    if (!busy) return;
    onActive(true);
    return () => onActive(false);
  }, [busy, onActive]);

  async function runCheck(scenario: PaymentScenario) {
    if (!allowed || busy) return;
    setBusy(true);
    setFailed(false);
    setReceipt(undefined);
    try {
      setReceipt(await run<PaymentResult>("/api/payment-check", { live: true, consent: true, scenario }));
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }

  return <article aria-label="Invoice payment check">
    <p className="d4-kicker">Sarvam Prism · Invoice GF-104</p>
    <h3>Does the bank alert match?</h3>
    <div className="d4-input">
      <p>Meera says she paid ₹5,000 of ₹10,000.</p>
      Prism checks sample bank alerts synced to Gmail. Try one verified ₹5,000 credit from Meera for GF-104
      with a bank reference ending in 4821. A missing alert leaves the payment unconfirmed.
    </div>
    <p className="d4-status">Each run uses one paid request with your key. No private mail is read. No one is called.</p>
    <div className="d4-controls">
      <button type="button" disabled={!allowed || busy} onClick={() => runCheck("matched")}>Run with a credit</button>
      <button type="button" className="d4-outline" disabled={!allowed || busy} onClick={() => runCheck("missing")}>Run with no match</button>
    </div>
    <div role="status">
      {busy && "Checking the example with Prism…"}
      {failed && "The check was inconclusive. Keep ₹10,000 open and check the bank first."}
      {result && <div className="d4-input">
        <p>{result.credits.length ? "Bank reference ending in " + result.credits[0].referenceEnding : "No matching credit"}
          {" · "}Prism chose “{result.prism.choice === "matched" ? "match" : "no match"}” · {(result.prism.probability * 100).toFixed(1)}% model score</p>
        <strong>₹{result.balanceINR.toLocaleString("en-IN")} open. </strong>
        {result.scenario !== result.prism.choice && "Prism and the evidence disagree. "}
        {result.nextStep}
      </div>}
    </div>
    {receipt && <Receipt calls={receipt.calls}/>}
  </article>;
}
