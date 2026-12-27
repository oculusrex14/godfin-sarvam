"use client";

import OfferCheck from "./OfferCheck";
import { Receipt, type Call } from "./Receipt";
import { useRef, useState } from "react";
import type { DayThreeResult } from "@/lib/day-3";
import { note, preview, savedDrafts } from "@/lib/day-3-preview";

const money = (value: number) => `₹${value.toLocaleString("en-IN")}`;
const initial = { lunch: true, budget: true, reviewed: false };
const labels = { duplicate: "Duplicate", conflict: "Conflicting terms", distinct: "Separate charge" };

export default function DayThree({ ready, allowed }: { ready: boolean; allowed: boolean }) {
  const [calls, setCalls] = useState<Call[]>([]);
  const [result, setResult] = useState<DayThreeResult | null>(null);
  const [review, setReview] = useState(initial);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const pending = useRef(false);
  const drafts = result?.drafts ?? savedDrafts;
  const totals = preview(drafts, review.lunch, review.budget);

  async function run() {
    if (!ready || !allowed || pending.current || result) return;
    pending.current = true;
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/day-3", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ live: true, consent: true }),
        redirect: "error",
        signal: AbortSignal.timeout(190_000),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(typeof data?.error === "string" ? data.error : "The run failed. Check server access before retrying.");
        return;
      }
      if (data?.live !== true || data.previewOnly !== true || !data.capture?.transcript ||
          !data.drafts?.lunch || !data.drafts.budget || !data.drafts.storage ||
          data.prism?.model !== "sarvam-prism" || data.preview?.storageStatus !== "held") {
        setError("The live result was incomplete. The saved example is still visible.");
        return;
      }
      setCalls(JSON.parse(response.headers.get("X-Sarvam-Calls") || "[]"));
      setResult(data);
      setReview(initial);
    } catch {
      setError("The run could not be confirmed. Check the connection and credits before retrying.");
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  return (
    <section className="d3" aria-label="One breath">
      <header className="d3-heading">
        <div>
          <p className="d3-kicker">Track 03 · Save More Money</p>
          <h2>One breath</h2>
          <p>Tell GODFIN about lunch, your budget and a bill. Check what it heard before you save.</p>
        </div>
        <span className="d3-status" role="status">
          {result ? "Live result" : busy ? "Running · Showing saved example" : "Saved example"}
        </span>
      </header>

      <div className="d3-grid">
        <div className="d3-note">
          <p className="d3-kicker">Recorded note · Bulbul</p>
          <audio controls preload="none" src="/day-3-note.wav" aria-label="Play the recorded note" aria-describedby="d3-script" />
          <blockquote id="d3-script">“{note}”</blockquote>
          {result ? (
            <div className="d3-transcript">
              <strong>Sarvam Dictate · Raw transcript</strong>
              <p>{result.capture.transcript}</p>
              <small>{result.capture.model} · {result.capture.seconds.toFixed(1)} s</small>
            </div>
          ) : (
            <>
              <p className="d3-muted">Sarvam Dictate transcribes this clip. Each run uses up to three paid requests.</p>
              <div className="d3-run">
                <button type="button" onClick={run} disabled={!allowed || !ready || busy}>
                  {busy ? "Running…" : error ? "Retry run" : "Run"}
                </button>
                <small>{!ready ? "Server key required" : !allowed ? "Consent required for this note" : "Preview only"}</small>
              </div>
              {error && <p className="d3-error" role="alert">{error}</p>}
            </>
          )}
        </div>

        <div className="d3-balance" aria-live="polite" aria-atomic="true">
          <p className="d3-kicker">Food · Local preview</p>
          <div>
            <p className="d3-total">{money(totals.remaining ?? totals.spent)}</p>
            <p>{totals.limit === null ? "spent · budget excluded" : `left of ${money(totals.limit)}`}</p>
          </div>
          {totals.limit !== null && (
            <div className="d3-bar" aria-hidden="true">
              <span style={{ width: `${100 * totals.spentBefore / totals.limit}%` }} />
              <span style={{ width: `${100 * (totals.spent - totals.spentBefore) / totals.limit}%` }} />
            </div>
          )}
          <dl>
            <div><dt>Spent before</dt><dd>{money(totals.spentBefore)}</dd></div>
            <div><dt>Lunch</dt><dd>{review.lunch ? `+ ${money(drafts.lunch.rupees)}` : "Excluded"}</dd></div>
            <div><dt>Preview spend</dt><dd>{money(totals.spent)}</dd></div>
          </dl>
        </div>
      </div>

      <section className="d3-review" aria-label="Review drafts">
        <h3>Three drafts <span>· sarvam-105b</span></h3>
        <p className="d3-muted">
          {result ? "Extracted from the Dictate transcript." : "On Run, sarvam-105b extracts the drafts from the transcript."}{" "}
          Select what to preview. Nothing is written to your accounts.
        </p>
        <div className="d3-options">
          {(["lunch", "budget"] as const).map((key) => (
            <label className="d3-option" key={key}>
              <input type="checkbox" checked={review[key]}
                onChange={() => setReview((r) => ({ ...r, [key]: !r[key] }))} />
              <span>{key === "lunch" ? "Lunch expense" : "Food budget"}</span>
              <strong>{money(drafts[key].rupees)}</strong>
            </label>
          ))}
        </div>

        <div className="d3-hold">
          <div className="d3-heading">
            <strong>Cloud storage · {money(drafts.storage.rupees)}/month</strong>
            <span className="d3-status">On hold</span>
          </div>
          <p>
            <strong>Sarvam Prism Decisions</strong>
            {result ? ` · ${labels[result.prism.choice]} · ${(result.prism.probability * 100).toFixed(1)}% probability`
              : " will compare this draft with the existing charge."}
          </p>
          <p>
            <strong>Gmail receipt · Cloud storage · {money(totals.storageMonthly)}/month</strong><br/>
            GODFIN has already recorded this bill. This example uses just the entry, with no inbox access.
            The exact match stays on hold. Counting it twice would overstate yearly costs by{" "}
            <strong>{money(totals.annualOverstatement)}</strong>.
          </p>
          <p>Two entries can describe one payment. If your bank shows two debits, check both before removing either.</p>
          <label className="d3-checked">
            <input type="checkbox" checked={review.reviewed}
              onChange={() => setReview((r) => ({ ...r, reviewed: !r.reviewed }))} />
            {review.reviewed ? "Storage reviewed · Still on hold" : "Mark storage as reviewed"}
          </label>
        </div>
      </section>
      <Receipt calls={calls}/>
      <OfferCheck allowed={allowed}/>
    </section>
  );
}
