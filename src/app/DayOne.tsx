"use client";
import { useState } from "react";
import Image from "next/image";
import { summary } from "@/lib/cases";
import { type Call, Receipt, run } from "./Receipt";

const steps = [
  {id:"extract", title:"Read a bill", product:"Document AI", file:"featured-bill.png", text:"Check the invoice number, four line items and total against the original image."},
  {id:"transcribe", title:"Hear a payment", product:"Saaras v4", file:"audio/featured-payment-note.mp3", text:"Listen to the original three-second note. Compare the amount and payment method with the transcript."},
  {id:"narrate", title:"Listen in Hindi", product:"Mayura + Bulbul v4 Flash", file:"", text:"₹19,656 outstanding · ₹14,160 overdue · Meera Traders owes ₹14,160 · 2 open invoices · 2 customers."},
];
type Reply = {status?:string; fields?: {invoice_number:string; total_minor:number;line_items: unknown[]};
  transcript?:string; translated_text?:string; audio_base64?:string; translation_applied?:boolean;};

export default function DayOne({allowed}:{ready:boolean;allowed:boolean}) {
  const [step,setStep] = useState(steps[0]);
  const [answer,setAnswer] = useState<{result:Reply;calls:Call[]}>();
  const [error,setError] = useState("");
  const [busy,setBusy] = useState(false);
  const url = "/sarvam-demo/" + step.file;
  async function submit() {
    if (!allowed || busy) return;
    setBusy(true); setAnswer(undefined); setError("");
    try {
      const form = new FormData();
      if (step.file) {
        const file = await fetch(url);
        if (!file.ok) throw Error("Example file missing.");
        form.set("file", await file.blob(), step.file.split("/").pop());
        form.set("consent","true");
        form.set(step.id==="extract" ? "language":"language_code","en-IN");
      }
      const data = await run<Reply>("/api/sarvam-demo/"+step.id, step.file ? form : summary);
      if (step.id==="extract" && !data.result.fields) throw Error("Could not read the document. Check the image and try again.");
      if (step.id==="narrate" && (!data.result.translation_applied || !data.result.audio_base64))
        throw Error("Hindi playback was unavailable. Check the source text.");
      setAnswer(data);
    } catch(e) { setError(e instanceof Error ? e.message : "The call failed."); }
    finally { setBusy(false); }
  }
  const fields = answer?.result.fields;
  return <section className="case" aria-label="Day 1">
    <div className="choices">{steps.map(item=><button key={item.id} disabled={busy} aria-pressed={step===item}
      onClick={()=>{setStep(item);setAnswer(undefined);setError("");}}>{item.title}</button>)}</div>
    <div className="split"><section>
      <p className="eyebrow">01 / Source</p><h2>{step.title}</h2>
      <p>{step.text}</p>
      {step.id==="extract" && <Image className="bill" src={url} width={720} height={470} unoptimized alt="Invoice INV-2026-042, ₹3,170.30" />}
      {step.id==="transcribe" && <audio aria-label="UPI payment note" controls src={url}/>}
    </section><section className="answer">
      <p className="eyebrow">02 / {step.product}</p>
      <button disabled={busy||!allowed} className="primary" onClick={submit}>{busy?"Waiting for Sarvam…":"Run "+step.product+" →"}</button>
      {error && <p className="problem" role="alert">{error}</p>}
      <div aria-live="polite">{answer && <>
        <div className="result">{fields && <><h2>₹{(fields.total_minor/100).toLocaleString("en-IN",{minimumFractionDigits:2})}</h2>
          <p>{fields.invoice_number} · {fields.line_items.length} lines</p></>}
        {answer.result.transcript}
        {answer.result.translated_text && <p lang="hi">{answer.result.translated_text}</p>}
        {answer.result.audio_base64 && <audio controls aria-label="Hindi balance" src={"data:audio/wav;base64,"+answer.result.audio_base64}/>}</div>
        <Receipt calls={answer.calls}/></>}</div>
    </section></div>
  </section>;
}
