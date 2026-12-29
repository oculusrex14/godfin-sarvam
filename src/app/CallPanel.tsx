"use client";
import { useState } from "react";
import { RunProof } from "./RunProof";
import DayOne from "./DayOne";
import DayTwo from "./DayTwo";

import DayThree from "./DayThree";

import DayFour from "./DayFour";

import DayFive from "./DayFive";

const days = [
  { label: "Receivables", title: "Who still owes you?", share: "the example bill, UPI note or balance summary", Screen: DayOne },
  { label: "Advisor & Diallo", title: "Where can I save a little more?", share: "the example recording, selected question and figures, or the renewal offer and term", Screen: DayTwo },
  { label: "One breath", title: "Say it once. Count it once.", share: "the sample recording and storage entries, the plan question, or public prices and example requirements", Screen: DayThree },
  { label: "Voice companion", title: "Could you ask for me?", share: "the selected example audio, fictional bank alerts, figures, transcript, microphone audio or family memo", Screen: DayFour },
  { label: "Tax rehearsal", title: "Can you pay less tax?", share: "the example salaries, selected regime, deductions and tax credits for this practice return", Screen: DayFive },
];

export default function CallPanel({ready}: {ready:boolean}) {
  const [day, setDay] = useState(5);
  const [consent, setConsent] = useState(false);
  const { Screen, title, share } = days[day-1];
  return <>
    <header className="mast"><div className="wrap brandline">
      <div className="logo"><span aria-hidden="true" className="dial">G</span>GODFIN <i>×</i> <strong>sarvam</strong></div>
      <span className={"status" + (ready ? " on" : "")}>{ready ? "Local key ready" : "Calls off"}</span>
    </div></header>
    <main>
      <div className="intro"><div className="wrap">
        <p className="eyebrow">Save more money &nbsp; / &nbsp; Local integration app</p>
        <h1>{title}</h1>
        <nav aria-label="Day">{days.map(({label}, i) => <button key={label} type="button"
          aria-current={day === i+1 ? "page" : undefined}
          onClick={() => { if (day !== i+1) {setConsent(false); setDay(i+1);} }}>
          <span>0{i+1}</span>{label}</button>)}</nav>
      </div></div>
      <div className="wrap desk">
        {ready ? <label className="gate"><input type="checkbox" checked={consent} onChange={e=>setConsent(e.target.checked)} />
          <span>I agree to send {share} to Sarvam. <small>Only the run buttons use my API credits.</small></span></label> :
          <details className="gate setup"><summary>Live calls are off. Set up your own key to run this example.</summary>
            <p>Copy <code>.env.example</code> to <code>.env.local</code>, set <code>SARVAM_API_KEY</code> and <code>SARVAM_DEMO_ENABLED=true</code>, then restart <code>npm run dev</code>. Keep the file private.</p></details>}
        {day===5 && <a href="/sarvam-demo/cases">Try four money checks · Invoices, salary, UPI and joining bonuses →</a>}
        <RunProof key={"proof-" + day} day={day} />
        <Screen key={day} ready={ready} allowed={ready && consent} />
      </div>
    </main>
    <footer className="wrap foot">No bank connection. No changes to an account.
      <a href="https://github.com/oculusrex14/godfin-sarvam#readme" target="_blank" rel="noreferrer">Code &amp; run instructions ↗</a></footer>
  </>;
}
