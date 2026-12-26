import { records, stepNames } from "../lib/product-runs";
import { Receipt } from "./Receipt";

export function RunProof({ day }: { day: number }) {
  const record = records[day - 1];
  const total = record.checks.reduce((sum, check) => sum + check.calls.length, 0);
  const filename = "day-" + day + "-verified.json";
  return <details className="prior">
    <summary>
      <strong>Inspect recorded calls</strong>
      <span>Day {day} · {total} HTTP requests</span>
    </summary>
    <div className="prior-body">
      <p className="help">Captured <time dateTime={record.at}>{record.at.slice(0, 19).replace("T", " ")} UTC</time>.
        {" "}Includes status checks and file transfers where needed. Opening this record uses no credits.</p>
      {record.checks.map((check, i) => <article key={i}>
        <h2>{stepNames[day - 1][i]}</h2>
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
