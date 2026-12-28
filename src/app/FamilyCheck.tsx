"use client";
import { useRef, useState } from "react";
import { run, Receipt, type Call } from "./Receipt";
import FamilyReview from "./FamilyReview";
import type { PrismAdvisory } from "@/lib/household-review";
import saved from "../../examples/day-4/household.json";

type Start = { advisory: PrismAdvisory; dub: { receipt: string } | null };
type Output = { kind: "dub"; audio: string } | { kind: "pending" | "failed" };

export default function FamilyCheck({ allowed }: { allowed: boolean }) {
  const [advice, setAdvice] = useState<PrismAdvisory>(saved.output.advisory as PrismAdvisory);
  const [hindi, setHindi] = useState("/family-dub.wav");
  const [busy, setBusy] = useState(false);
  const [calls, setCalls] = useState<Call[]>([]);
  const [message, setMessage] = useState("Saved comparison and family note");
  const pending = useRef("");
  const done = useRef(false);
  const running = useRef(false);
  async function check() {
    if (!allowed || running.current || done.current) return;
    running.current = true;
    setBusy(true);
    try {
      if (!pending.current) {
        setMessage("Checking the two example bills with Prism…");
        const first = await run<Start>("/api/family-overlap", { live: true, consent: true });
        setCalls(first.calls);
        setAdvice(first.result.advisory);
        if (!first.result.dub) {
          done.current = true;
          setMessage("No clear overlap. No recording was uploaded.");
          return;
        }
        pending.current = first.result.dub.receipt;
      }
      setMessage("Content Studio is dubbing the question. The saved Hindi version stays available.");
      for (let i=0; i<18; i++) {
        await new Promise(resolve => setTimeout(resolve, 5000));
        const response = await run<Output>("/api/day-4", {
          live:true, consent:true, action:"progress", receipt:pending.current,
        });
        setCalls(old => [...old,...response.calls]);
        if (response.result.kind === "pending") continue;
        pending.current = "";
        done.current = true;
        if (response.result.kind === "failed") throw Error();
        if (response.result.kind === "dub") {
          setHindi("data:audio/wav;base64," + response.result.audio);
          setMessage("Live check complete. Play the new Hindi question beside the English original.");
          return;
        }
      }
      setMessage("The same dub is still processing. Check again without starting a new job.");
    } catch {
      if (!pending.current) done.current = true;
      setMessage("The live result is incomplete. Check Content Studio before starting another job.");
    } finally {
      running.current = false;
      setBusy(false);
    }
  }
  return <FamilyReview advisory={advice} english="/family-source.wav" hindi={hindi}>
    <div className="gx-live">
      <small>Send the two fixed plan summaries to Prism. Only if it finds a likely overlap, send the separate English question to Content Studio. This uses paid calls. Both checkboxes stay local.</small>
      <button type="button" className="gx-dark" onClick={check} disabled={!allowed || busy || done.current}>
        {busy ? "Checking…" : pending.current ? "Check the same job" : "Run Prism + Hindi dub"}
      </button>
      <small role="status">{message}</small>
      <Receipt calls={calls}/>
    </div>
  </FamilyReview>;
}
