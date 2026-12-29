"use client";

import TaxWalk from "./TaxWalk";
import AgentDesk from "./AgentDesk";
import recording from "../../examples/day-5/verified.json";
import { useState } from "react";
import { Receipt, type Call } from "./Receipt";
import {
  applyReview, evidence, localExample, start,
  type Action, type LiveResult, type Practice, type Scenario,
} from "../lib/day-5-case";

const rupees = (n: number) => "₹" + n.toLocaleString("en-IN");
const toolNames: Record<Action, string> = {
  fill_salary: "Combined both salaries and took one deduction",
  check_tds: "Compared each credit with both records",
  stage_credit: "Set aside ₹12,000 for your review",
  hold_credit: "Left the second credit out",
};

function TaxBreakdown({ data }: { data: ReturnType<typeof evidence> }) {
  return (
    <details className="d5-tax">
      <summary>How the tax comes to {rupees(data.tax)}</summary>
      <p>{rupees(data.gross)} gross less one {rupees(data.deduction)} standard deduction gives {rupees(data.taxable)} taxable salary.</p>
      <dl>
        {data.slabs.map(({ rate, slice, tax }, index) => (
          <div key={rate}><dt>{index === 0 ? "First" : "Next"} {rupees(slice)} × {rate}%</dt><dd>{rupees(tax)}</dd></div>
        ))}
        <div><dt>Slab tax</dt><dd>{rupees(data.slabTax)}</dd></div>
        <div><dt>Health and education cess · 4%</dt><dd>{rupees(data.cess)}</dd></div>
        <div><dt>Tax including cess</dt><dd>{rupees(data.tax)}</dd></div>
      </dl>
      <p>No rebate, marginal relief or surcharge applies here. This example excludes interest, fees and other income.</p>
    </details>
  );
}

function PracticeFields({ practice }: { practice: Practice }) {
  const { salary, tds, status } = practice;
  const fields = [
    ["Gross pay", salary?.gross], ["Standard deduction", salary?.deduction],
    ["Taxable salary", salary?.taxable], ["Tax with cess", salary?.tax],
    ["TDS counted", tds], ["Second credit staged", practice.proposed],
  ] as const;
  return (
    <section>
      <h3>Practice return</h3>
      <div className="d5-fields">
        {fields.map(([label, value]) => (
          <label key={label}>{label}<input readOnly value={value == null ? "—" : rupees(value)} /></label>
        ))}
      </div>
      <p className="d5-lock">{status === "declaration" ? "Stopped before declaration" : "Declaration locked"} · No filing or payment</p>
    </section>
  );
}

export default function DayFive({ ready, allowed }: { ready: boolean; allowed: boolean }) {
  const [practice, setPractice] = useState(() => start("matched"));
  const [calls, setCalls] = useState<Call[]>([]);
  const [live, setLive] = useState<LiveResult | null>(null);
  const [confirmed, setConfirmed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const { scenario, status, actions } = practice;
  const data = evidence(scenario);
  const { first, second, gap, possibleRefund } = data;
  const applied = status === "declaration";
  const mode = busy ? "Checking with Sarvam…" : live ? "Live Sarvam result"
    : actions.length ? "Local example · no API calls" : "Fixed example · no run yet";

  function reset(next: Scenario) {
    setPractice(start(next));
    setLive(null);
    setCalls([]);
    setError("");
    setConfirmed(false);
  }

  async function run() {
    if (!ready || !allowed || busy) return;
    reset(scenario);
    setBusy(true);
    try {
      const response = await fetch("/api/day-5", {
        method: "POST", redirect: "error", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ live: true, consent: true, scenario }),
      });
      const result: LiveResult & { error?: string } = await response.json();
      setCalls(JSON.parse(response.headers.get("X-Sarvam-Calls") || "[]"));
      if (!response.ok) {
        setError(typeof result.error === "string" ? result.error : "The live check stopped. The draft is unchanged.");
        return;
      }
      if (result.source !== "live" || result.practice.scenario !== scenario
          || result.practice.status !== (scenario === "matched" ? "review" : "stopped")) throw new Error();
      setPractice(result.practice);
      setLive(result);
    } catch {
      setError("No complete result came back. Check the temporary agent in Sarvam before retrying.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
    <TaxWalk ready={ready} allowed={allowed} />
    <section className="d5" id="credit-exercise" aria-label="Day Five tax rehearsal">
      <header className="d5-header">
        <div>
          <p>Separate exercise · AY 2026–27 · New regime</p>
          <h2>The {rupees(gap)} gap</h2>
          <p>Two jobs in one year. The draft counts both salaries but only the first employer’s tax deducted at source (TDS).</p>
        </div>
        <div className="d5-ticket">
          <span>Original draft</span>
          <strong>{rupees(data.due)} due</strong>
          <span>{rupees(data.tax)} tax − {rupees(data.draft)} TDS</span>
        </div>
      </header>

      <div className="d5-paper">
        <div className="d5-row">
          <h3>Trace the second credit</h3>
          <div className="d5-switch" role="group" aria-label="Form 26AS evidence">
            {(["matched", "missing"] as const).map((s) => (
              <button type="button" key={s} disabled={busy} aria-pressed={s === scenario}
                onClick={() => { if (scenario !== s) reset(s); }}>
                {s === "matched" ? "Both in 26AS" : "Second missing"}
              </button>
            ))}
          </div>
        </div>
        <p className="d5-note">Each Form 16 shows what an employer deducted. Form 26AS shows the credits on record for the year.</p>
        <table aria-label="Salary and tax records in rupees">
          <thead><tr><th scope="col">Source line</th><th scope="col">First job</th><th scope="col">Second job</th><th scope="col">Total</th></tr></thead>
          <tbody>
            <tr><th scope="row">Gross pay</th><td>{rupees(first.salary)}</td><td>{rupees(second.salary)}</td><td>{rupees(data.gross)}</td></tr>
            <tr><th scope="row">Form 16 TDS</th><td>{rupees(first.form16)}</td><td className="d5-match">{rupees(second.form16)}</td><td>{rupees(data.form16)}</td></tr>
            <tr><th scope="row">Form 26AS</th><td>{rupees(first.form26as)}</td>
              <td className={second.form26as === null ? "d5-hold" : "d5-match"}>{second.form26as === null ? "Missing" : rupees(second.form26as)}</td>
              <td>{rupees(data.form26as)}</td></tr>
            <tr><th scope="row">Draft TDS</th><td>{rupees(first.draft)}</td><td className="d5-hold">Omitted</td><td>{rupees(data.draft)}</td></tr>
          </tbody>
        </table>
        <TaxBreakdown data={data} />
        {scenario === "missing" && <p className="d5-stop">STOP · Form 26AS lacks the second credit. Leave it out and ask the second employer to check its TDS return. Recheck Form 26AS after correction.</p>}
        <div className="d5-controls">
          <button type="button" className="d5-primary" onClick={run} disabled={!ready || !allowed || busy}>
            {busy ? "Running…" : error ? "Retry Cowork" : "Run Cowork"}
          </button>
          <button type="button" disabled={busy} onClick={() => { reset(scenario); setPractice(localExample(scenario)); }}>Try locally</button>
          {(actions.length > 0 || error) && <button type="button" onClick={() => reset(scenario)}>Reset</button>}
          <span role="status">{mode}</span>
        </div>
        <p className="d5-note">
          {!ready ? "Live access is off. " : !allowed ? "Consent is needed for a live run. " : ""}
          A live run uses credits and a temporary Sarvam agent. Only these fixed figures go to Sarvam. No portal access.
        </p>
        {error && <p role="alert" className="d5-stop">{error}</p>}
      </div>

      <div className="d5-work">
        <PracticeFields practice={practice} />
        <section>
          <h3>{live ? "Cowork actions" : actions.length ? "Local actions" : "Allowed actions"}</h3>
          {actions.length ? (
            <ol className="d5-list">
              {actions.map((name) => <li key={name}>{toolNames[name]}<code>{name}</code></li>)}
            </ol>
          ) : <p>Load the pay, compare TDS, then stage a matching credit or stop. Only you can apply a staged change here.</p>}
          {live && <>
            <p className="d5-decision"><strong>Prism Decisions</strong> · {live.decision.choice === "omission" ? "Draft omission" : "Records disagree"} · {(live.decision.confidence * 100).toFixed(1)}% confidence</p>
            <p><strong>Sarvam 105B</strong><br />{live.explanation}</p>
            <small>Temporary session and agent deleted</small>
          </>}
        </section>
      </div>

      <div aria-live="polite">
        {status === "stopped" && <p className="d5-stop">Credit held · TDS stays at {rupees(practice.tds)}. The {rupees(data.due)} draft balance remains unresolved.</p>}
        {(status === "review" || applied) && possibleRefund !== null && (
          <section className="d5-review">
            <h3>{applied ? "Practice change applied" : "Review the proposed change"}</h3>
            <div className="d5-balance">
              <span>{rupees(data.draft)} + {rupees(gap)} = {rupees(data.form26as)} TDS<br />
                {rupees(data.form26as)} − {rupees(data.tax)} tax = {rupees(possibleRefund)}</span>
              <strong>{rupees(possibleRefund)} possible refund</strong>
            </div>
            <p>Of the tax already withheld, {rupees(data.due)} covers the draft shortfall. The remaining {rupees(possibleRefund)} could be refunded only if all figures are verified and the credit is eligible. It is money already paid from salary.</p>
            {applied ? <p><strong>Stopped before declaration.</strong> Nothing was filed, sent to the department or paid.</p> : <>
              <label className="d5-check"><input type="checkbox" checked={confirmed} onChange={(event) => setConfirmed(event.target.checked)} />
                I checked the second {rupees(gap)} in both Form 16 and Form 26AS.
              </label>
              <button type="button" className="d5-primary" disabled={!confirmed}
                onClick={() => setPractice(applyReview(practice, confirmed))}>Apply to practice draft</button>
            </>}
          </section>
        )}
      </div>

      <Receipt calls={calls} />
      <AgentDesk key={live ? "live-" + live.practice.scenario : "recorded"} live={live}
        matched={recording.checks[0].output} missing={recording.checks[1].output} />
      <footer>Income Tax Department · <a href="https://www.incometax.gov.in/iec/foportal/help/individual/return-applicable-1?mobile-app=1">Slabs and cess</a>
        {" · "}<a href="https://www.incometaxindia.gov.in/income-from-salary">Salary deduction</a>
        {" · "}<a href="https://www.incometax.gov.in/iec/foportal/help/all-topics/e-filing-services/tax-credit-mismatch">Missing TDS</a>
      </footer>
    </section>
    </>
  );
}
