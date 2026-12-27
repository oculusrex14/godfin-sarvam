"use client";
import { useState } from "react";
import { Receipt, run, type Call } from "./Receipt";
import StorageChoices from "./StorageChoices";
import type { OfferSheet } from "@/lib/storage";
import offer from "../../examples/day-3/offers.json";

export default function OfferCheck({ allowed }: { allowed: boolean }) {
  const [sheet, setSheet] = useState<OfferSheet>(offer.output);
  const [calls, setCalls] = useState<Call[]>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function refresh() {
    if (!allowed || busy) return;
    setBusy(true);
    setError("");
    try {
      const result = await run<OfferSheet>("/api/compare-storage", {live:true,consent:true});
      setSheet(result.result);
      setCalls(result.calls);
    } catch {
      setError("Refresh failed. The last checked prices are still shown. Use the official links to check today’s offers.");
    } finally { setBusy(false); }
  }
  return <StorageChoices sheet={sheet}>
    <div className="gx-live">
      <small>Refresh fetches Apple and Microsoft India, then sends only public plan details and four fixed requirements to Gemma. Your selection stays here.</small>
      <button className="gx-dark" type="button" disabled={!allowed || busy} onClick={refresh}>
        {busy ? "Reading both price lists…" : "Refresh prices with Gemma 4"}
      </button>
      {error && <p role="alert">{error}</p>}
      <Receipt calls={calls}/>
    </div>
  </StorageChoices>;
}
