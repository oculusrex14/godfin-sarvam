"use client";
import { useState } from "react";
import { Receipt, run, type Call } from "./Receipt";
import StorageChoices from "./StorageChoices";
import type { OfferSheet } from "@/lib/storage";
import interview from "../../examples/day-3/interview.json";
import offer from "../../examples/day-3/offers.json";

export default function OfferCheck({ allowed }: { allowed: boolean }) {
  const [prompts, setPrompts] = useState(interview.output);
  const [sheet, setSheet] = useState<OfferSheet>(offer.output);
  const [calls, setCalls] = useState<Call[]>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function refresh(ask = false) {
    if (!allowed || busy) return;
    setBusy(true);
    setError(""); setCalls([]);
    try {
      if (ask) {
        const next = await run<typeof interview.output>("/api/plan-interview", {live:true,consent:true});
        setPrompts(next.result);
        setCalls(next.calls);
        return;
      }
      const result = await run<OfferSheet>("/api/compare-storage", {live:true,consent:true});
      setSheet(result.result);
      setCalls(result.calls);
    } catch {
      setError(ask ? "Couldn’t verify both questions. The last pair is still shown." : "Refresh failed. The last checked prices are still shown. Use the official links to check today’s offers.");
    } finally { setBusy(false); }
  }
  return <StorageChoices sheet={sheet} prompts={prompts}>
    <div className="gx-live">
      <small>Ask sends only the fixed ₹830 question. Refresh fetches Apple and Microsoft India, then sends only public plan details and four fixed requirements to Gemma. Your selection stays here.</small>
      <button className="gx-dark" type="button" disabled={!allowed || busy} onClick={()=>refresh(true)}>Ask Gemma 4 what matters</button>
      <button className="gx-dark" type="button" disabled={!allowed || busy} onClick={()=>refresh()}>
        {busy ? "Checking with Gemma…" : "Refresh prices with Gemma 4"}
      </button>
      {error && <p role="alert">{error}</p>}
      <Receipt calls={calls}/>
    </div>
  </StorageChoices>;
}
