"use client";

import { useEffect, useState } from "react";
import { handoff, reviewSteps, type ExampleRun } from "./practice-commands";
import "./checkpoint.css";
import "./agent-desk.css";

const money = (n: number) => "₹"+n.toLocaleString("en-IN");
const captions = ["Salary", "Tax records", "Review"];
const plainSteps = ["Add both salaries", "Compare both records", "Wait for your check"];
type Mode = "match" | "hold" | "lookalike" | "corrected";
type Props = { matched: ExampleRun; missing: ExampleRun; live?: ExampleRun | null };

export default function AgentDesk({matched,missing,live}: Props) {
  const [mode, setMode] = useState<Mode>(live?.practice.scenario === "missing" ? "hold" : "match");
  const trap = mode === "lookalike";
  const hold = mode === "hold" || trap;
  const active = !trap && mode !== "corrected" && live?.practice.scenario === (hold ? "missing" : "matched");
  const run = active && live ? live : hold ? missing : matched;
  const [at, setAt] = useState(0);
  const [playing, play] = useState(false);
  const [reviewed, setReviewed] = useState(false);
  useEffect(() => {
    if (!playing || at === 3) return;
    const timer = setTimeout(() => {
      setAt(at + 1);
      if (at + 1 === 3) play(false);
    }, 1550);
    return () => clearTimeout(timer);
  }, [playing,at]);

  let data: ReturnType<typeof reviewSteps>;
  try { data = reviewSteps(run); } catch {
    return <p role="alert">The agent steps could not be verified. The practice form is locked.</p>;
  }
  const step = data.steps[at-1];
  const unlocked = at === 3 && (data.missing || reviewed);
  function restart(next: Mode) {
    setMode(next); play(false); setAt(0); setReviewed(false);
  }
  function download() {
    if (!unlocked) return;
    const text = handoff(run, reviewed, trap);
    const link = document.createElement("a");
    const url = URL.createObjectURL(new Blob([text], {type:"text/plain;charset=UTF-8"}));
    link.href = url;
    link.download = data.missing ? "GODFIN-practice-payroll-note.txt" : "GODFIN-practice-worksheet.txt";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  }
  return <section className="gf-extra gx-agent" aria-labelledby="desk-title">
    <div className="gx-intro">
      <p className="gx-label">Sarvam Cowork · {active ? "This run" : "Recorded actions"} · Practice only</p>
      <h2 id="desk-title">Which ₹12,000 belongs here?</h2>
      <p>Run the three steps. Cowork enters both salaries, checks the tax records and stops for you. Try the same amount under the wrong employer.</p>
    </div>
    <div className="gx-controls" role="group" aria-label="Practice evidence">
      <button type="button" aria-pressed={mode==="match"} onClick={()=>restart("match")}>Both credits match</button>
      <button type="button" aria-pressed={mode==="hold"} onClick={()=>restart("hold")}>Second credit missing</button>
      <button type="button" aria-pressed={trap} onClick={()=>restart("lookalike")}>Same amount, wrong job</button>
    </div>
    {(trap || mode === "corrected") && <div className="gx-trace" role="status">
      <p className="gx-label">Local example · {trap ? "Missing credit replay" : "Matching credit replay"}</p>
      <div className="gx-tickets">
        <div><small>Needed · Form 16</small><strong>₹12,000</strong><span>Job B · Oct–Dec</span></div>
        <div><small>Found · Form 26AS</small><strong>₹12,000</strong><span>{trap ? "Job A · Apr–Jun" : "Job B · Oct–Dec"}</span></div>
        <p>{at < 2 ? "Compare the employer and period before counting a credit." :
          trap ? "Already counted in Job A. ₹12,000 from Apr–Jun plus ₹69,800 from Jul–Sep makes ₹81,800. Job B is still missing." :
          "Now the record is from Job B. Check it again before adding a credit."}</p>
      </div>
    </div>}
    <div className="gx-form">
      <div className="gx-commands">
        <span className="gx-label">Agent activity</span>
        <ol>{data.steps.map((s,i)=><li key={s.command} data-state={at===i+1?"now":at>i+1?"done":"wait"}>
          <span>{at > i+1 ? "✓" : i+1}</span><div><b>{i===2 && hold ? "Hold" : captions[i]}</b>
          <small title={s.command}>{i===2 && hold ? "Ask payroll to check" : plainSteps[i]}</small></div></li>)}</ol>
        <div className="gx-controls">
          <button type="button" className="gx-dark" onClick={()=>{
            if(at===3) {restart(mode); return;}
            if(!at)setAt(1);
            play(!playing);
          }}>{at === 3 ? "Reset form" : playing ? "Pause" : at ? "Resume" : "Run the steps"}</button>
          {at < 3 && <button type="button" disabled={playing} onClick={()=>setAt(at+1)}>Step</button>}
        </div>
      </div>
      <div className="gx-draft" aria-live="polite">
        <span className="gx-label">AY 2026–27 · Practice draft</span>
        <div className="gx-fields">
          <label>Combined salary<input readOnly data-active={at===1} value={at?money(data.salary.gross):"—"}/></label>
          <label>Tax with cess<input readOnly data-active={at===1} value={at?money(data.salary.tax):"—"}/></label>
          <label>Form 16 · Job 2<input readOnly data-active={at===2} value={at>=2?"₹12,000":"—"}/></label>
          <label>Form 26AS · Job 2<input readOnly data-active={at===2} value={at<2?"—":hold?"Missing":"₹12,000"}/></label>
        </div>
        <p className="gx-caption">{at === 3 ? run.explanation : step?.caption || "The first employer’s ₹81,800 is already counted. The draft shows ₹4,000 due."}</p>
        {at === 3 && (data.missing ?
          <div className="gx-stop"><b>On hold · No credit added</b>
              <p>Ask the second employer to check the entry. Save the note below or try a corrected statement.</p>
              <button type="button" onClick={()=>restart("corrected")}>Try a corrected 26AS</button></div>
          : <div className="gx-confirm">
            <label><input type="checkbox" checked={reviewed} onChange={e=>setReviewed(e.target.checked)}/>I checked ₹12,000 in both records.</label>
            {reviewed && data.balance !== null && <p>₹93,800 withheld − ₹85,800 tax = <b>{money(data.balance)} possible refund</b>, subject to verification.</p>}
          </div>)}
      </div>
    </div>
    {mode === "corrected" && at === 0 && <p className="gx-caption" role="status">Payroll has corrected this example. Run the steps again. Your earlier checks have been cleared.</p>}
    <div className="gx-export"><p className="gx-note">Saved to this device. Filing, payment and email are off.</p>
      <button type="button" disabled={!unlocked} onClick={download}>{hold ? "Download payroll note" : "Download worksheet"}</button></div>
  </section>;
}
