"use client";
import VoiceQuestion from "./VoiceQuestion";
import Image from "next/image";
import { useState } from "react";
import questions from "../../examples/day-2/answers.json";
import { compareOffer, inr } from "@/lib/cases";
import { run, Receipt, type Call } from "./Receipt";

type Answer = {
  result: {model:string; text:string};
  vision?: {model:string; text:string};
  math?: ReturnType<typeof compareOffer>;
};
const tabs = [
  ["voice","Ask by voice"], ["renewal", "Compare plans"], ["advisor","Ask Advisor"], ["companion","Ask Diallo"], ["subscriptions","Audit renewals"]
];

export default function DayTwo({allowed}:{ready:boolean;allowed:boolean}) {
  const [tab, setTab] = useState("renewal");
  const [id, setId] = useState("");
  const [months, setMonths] = useState(9);
  const [busy, setBusy] = useState(false);
  const [answer, setAnswer] = useState<{result: Answer; calls:Call[]}>();
  const [error, setError] = useState("");
  const rows = questions.filter(q => q.workflow === tab);
  const current = rows.find(q => q.id === id) ?? rows[0];
  const renewal = tab === "renewal";
  const math = compareOffer(months);
  function reset() { setAnswer(undefined); setError(""); }
  async function ask() {
    if (!allowed || busy) return;
    setBusy(true); reset();
    try {
      const input = renewal ? {action:"renewal", months} : {action:"ask", id:current.id};
      setAnswer(await run<Answer>("/api/day-2", {...input, live:true, consent:true}));
    } catch(e) { setError(e instanceof Error ? e.message : "Provider unavailable."); }
    finally { setBusy(false); }
  }
  return <section className="case" aria-label="Day 2">
    <div className="choices">{tabs.map(([key,label]) =>
      <button key={key} disabled={busy} aria-pressed={tab===key}
        onClick={()=>{setTab(key); reset();}}>{label}</button>)}</div>
    {tab==="voice" ? <VoiceQuestion allowed={allowed && !busy} onAsk={question=>{
      reset(); setId(question); setTab("advisor");
    }}/> : <div className="split">
      <section>
        <p className="eyebrow">01 / {renewal ? "The renewal notice" : "Your question"}</p>
        {renewal ? <>
          <Image src="/renewal.png" unoptimized width={880} height={460} className="notice"
            alt="Cloud storage renewal offer. ₹830 a month or ₹8,300 a year."/>
          <label className="months">How long do you need it? <b>{months} {months===1?"month":"months"}</b>
            <input disabled={busy} type="range" min="1" max="12" value={months}
              onChange={e=>{setMonths(+e.target.value);reset();}} /></label>
        </> : <>
          <label className="select">Choose an example
            <select disabled={busy} value={current.id} onChange={e=>{setId(e.target.value);reset();}}>
              {rows.map(q=><option key={q.id} value={q.id}>{q.question}</option>)}
            </select>
          </label>
          <h2>{current.question}</h2>
          <dl>{current.evidence.map(({label,value})=>
            <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
        </>}
      </section>
      <section className="answer">
        <p className="eyebrow">02 / {renewal ? "Token Factory · Gemma 4 + Sarvam 105B" : "Sarvam 105B"}</p>
        {renewal ? <>
          <h2>{math.choice==="tie" ? "Same price either way." :
            (math.choice==="annual" ? "Annual" : "Monthly") + " costs " + inr(math.difference) + " less."}</h2>
          <dl className="bars">{[["Monthly × "+months,math.cost],["Annual",math.annual]].map(([plan,n])=>
            <div key={plan}><dt>{plan}</dt><dd>{inr(+n)}</dd><span style={{width:(+n/9960*100)+"%"}}/></div>)}</dl>
          <p className="help">This comparison uses the printed amounts. Run the check to have Gemma read both prices and 105B explain the result.</p>
        </> : <>
          <h2>{tab==="companion" ? "A quick check-in with Diallo." : "An answer you can check."}</h2>
          {!answer && <details className="help"><summary>See recorded reply</summary><p>{current.answer}</p><p>{current.next_step}</p></details>}
          <p className="help">Only the selected question and its figures go to the model. Compare the reply with the numbers in the table.</p>
        </>}
        <button className="primary" disabled={!allowed||busy} onClick={ask}>
          {busy ? "Waiting for Sarvam…" : renewal ? "Run both models →" : "Run Sarvam 105B →"}</button>
        {error && <p className="problem" role="alert">{error}</p>}
        <div aria-live="polite">{answer && <>
          <div className="result"><p className="eyebrow">{answer.result.result.model}</p>
            <p>{answer.result.result.text}</p>
            {answer.result.vision && <code>Gemma 4 &nbsp; {answer.result.vision.text}</code>}
          </div><Receipt calls={answer.calls}/>
        </>}</div>
      </section>
    </div>}
  </section>;
}
