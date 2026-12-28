import { records, stepNames } from "../lib/product-runs";
import voices from "../../examples/day-4/owner-voice.json";
import payments from "../../examples/day-4/payments.json";
import reviews from "../../examples/day-4/review.json";
import { Receipt } from "./Receipt";

export function RunProof({ day }: { day: number }) {
  const base = records[day - 1];
  const additions = day === 4 ? [
    ...Object.values(reviews).map(r => ({...r,label:r.input.scene === "invoice" ? "Meera’s reply" : "Sauda · the quote"})),
    ...payments.map(r => ({...r,label:r.output.scenario === "matched" ? "Prism · credit found" : "Prism · no match"})),
    ...voices.map(r => ({...r,label:r.output.who+" · "+r.input.line})),
  ] : [];
  const record = {...base, checks:[...base.checks, ...additions]};
  const total = record.checks.reduce((sum, check) => sum + check.calls.length, 0);
  const filename = "day-" + day + "-verified.json";
  return <details className="prior">
    <summary>
      <strong>Inspect recorded calls</strong>
      <span>Day {day} · {total} HTTP requests</span>
    </summary>
    <div className="prior-body">
      <p className="help">Captured <time dateTime={record.at}>{record.at.slice(0, 19).replace("T", " ")} UTC</time>{day === 4 ? "" : "."}
        {day === 4 && " for the family example. The calls below include separate dates for the later conversations."}
        {" "}Includes status checks and file transfers where needed. Opening this record uses no credits.</p>
      {record.checks.map((check, i) => <article key={i}>
        <h2>{stepNames[day - 1][i] ?? additions[i-base.checks.length]?.label}</h2>
        {i >= base.checks.length && <small>{additions[i-base.checks.length].at.slice(0,19).replace("T"," ")} UTC</small>}
        <code>App · POST {check.route} · {check.http}</code>
        <Receipt calls={check.calls} />
        <details className="prior-output">
          <summary>Inspect returned data</summary>
          <pre>{JSON.stringify(check.output, null, 2)}</pre>
        </details>
      </article>)}
      <a download={filename} href={"data:application/json;charset=utf-8," + encodeURIComponent(JSON.stringify(record, null, 2) + "\n")}>
        Download Day {day} evidence ↓
      </a>
    </div>
  </details>;
}
