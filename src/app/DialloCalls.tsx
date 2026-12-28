"use client";

import PaymentCheck from "./PaymentCheck";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Scene } from "@/lib/call-lines";
import type { Line } from "@/lib/day-4-voice";
import { talk } from "./day-4-mic";
import { type Call, Receipt } from "./Receipt";
import scripts from "../../examples/day-4/conversations.json";
import captions from "../../examples/day-4/captions.json";
import checks from "../../examples/day-4/review.json";
import readings from "../../examples/day-4/voices.json";
import "./diallo.css";

type Review = typeof checks.invoice.output;
type Turn = Line & { english?: string };
type Reading = { audio: string; translation: string };
type Props = { allowed: boolean; onActive: (value: boolean) => void };

export default function DialloCalls(props: Props) {
  const [id, choose] = useState<Scene>("invoice");
  return <section className="diallo-calls" aria-label="Diallo practice conversations">
    <div className="d4-controls" role="group" aria-label="Pick an example">
      {(["invoice","quote"] as const).map((key,i) => <button key={key} type="button"
        aria-pressed={key === id} className={key === id ? "" : "d4-outline"}
        onClick={() => choose(key)}>{i ? "Sauda · Bargain in Kannada" : "Follow up on a bill"}</button>)}
    </div>
    <Practice key={id} id={id} {...props}/>
  </section>;
}

function Practice({ id, allowed, onActive }: Props & { id: Scene }) {
  const bill = id === "invoice";
  const who = bill ? "Meera" : "Vendor";
  const demo = checks[id];
  const [at, setAt] = useState(bill ? 3 : 5);
  const [result, setResult] = useState<Review>();
  const [reading, setReading] = useState<Reading>();
  const [log, setLog] = useState<Call[]>([]);
  const [lines, setLines] = useState<Turn[]>([]);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [translate, setTranslate] = useState(false);
  const [busy, setBusy] = useState(false);
  const active = useRef<AbortController | null>(null);
  const [checking, setChecking] = useState(false);
  const [permission, setPermission] = useState(false);
  const [copy, setCopy] = useState("");
  const [line, setLine] = useState(bill ? "hello" : "sauda");
  const markChecking = useCallback((running: boolean) => {
    setChecking(running);
    onActive(running);
  }, [onActive]);
  const disabled = !allowed || busy || checking;
  const shown = result ?? demo.output;
  const raw = readings.find(row => row.input.index === at && (!at || row.input.scene === id));
  const transcript = lines.map(l => (l.role === "bot" ? "Diallo" : "You") + "\n" + l.content +
    (l.english ? "\n" + l.english : "")).join("\n\n");

  useEffect(() => {
    const stop = () => active.current?.abort();
    if (!allowed) { setLines([]); setPermission(false); }
    const hidden = () => { if (document.hidden) stop(); };
    document.addEventListener("visibilitychange", hidden);
    window.addEventListener("pagehide", stop);
    return () => {
      stop();
      onActive(false);
      window.removeEventListener("pagehide", stop);
      document.removeEventListener("visibilitychange", hidden);
    };
  }, [allowed, onActive]);

  async function go(mode: "review" | "line" | "mic" | "copy") {
    if (disabled || active.current || (mode === "copy" && !permission)) return;
    const controller = new AbortController();
    const { signal } = controller;
    active.current = controller;
    onActive(true);
    setBusy(true); setLog([]); setError(""); setStatus("Waiting for Sarvam…");
    async function send<T>(route: string, selection: Record<string,unknown>): Promise<T> {
      signal.throwIfAborted();
      const response = await fetch("/api/" + route, {method:"POST", redirect:"error", signal,
        headers:{"Content-Type":"application/json"},body:JSON.stringify({live:true,consent:true,...selection})});
      const data = await response.json();
      const proof: Call[] = JSON.parse(response.headers.get("X-Sarvam-Calls") || "[]");
      signal.throwIfAborted();
      setLog(prev => prev.concat(proof));
      if (!response.ok) throw Error(data.error || "No result returned.");
      if (!proof.length) throw Error("Missing provider receipt.");
      return data;
    }
    try {
      if (mode === "copy") {
        setCopy("");
        const r = await send<{audio:string}>("voice-copy",{line,allowExampleVoice:true});
        setCopy(r.audio);
        setStatus("Your new line is ready to play.");
      } else if (mode === "review") {
        setResult(undefined);
        setResult(await send<Review>("call-review",{scene:id}));
        setStatus("Four requests complete. Compare the reply with the original below.");
      } else if (mode === "line") {
        setReading(undefined);
        setReading(await send<Reading>("call-line",{scene:id,index:at}));
        setStatus("Translation and voice are ready. Check the numbers in both languages.");
      } else {
        setLines([]);
        let i = 0;
        const pending: Promise<void>[] = [];
        await talk(controller, async () =>
          (await send<{url:string}>("diallo-session",{action:"connect"})).url, setStatus, line => {
          const index = i++;
          setLines(prev => prev.concat(line));
          if (!translate || !/[\u0c80-\u0cff]/.test(line.content)) return;
          const attach = (english:string) => {
            if (!signal.aborted) setLines(prev => prev.map((l,k) => k === index ? {...l,english} : l));
          };
          pending.push(send<{translation:string}>("diallo-session",{action:"translate",line:line.content})
            .then(r => attach(r.translation)).catch(() => attach("Translation unavailable. Keep the original.")));
        });
        await Promise.all(pending);
      }
    } catch (cause) {
      if (!signal.aborted) {
        setStatus("Stopped. No contact was called.");
        setError(cause instanceof Error && cause.name === "Error" ? cause.message : "Connection interrupted.");
      }
    } finally {
      if (signal.aborted) setStatus("Stopped · Mic off");
      controller.abort();
      active.current = null;
      setBusy(false);
      onActive(false);
    }
  }

  return <>
    <div className="d4-plan">
      <div>
        <p className="d4-kicker">{bill ? "Invoice GF-104" : "100 identical boxes · Tax included"}</p>
        <h2>{bill ? "She says she paid half." : "What’s the price at the door?"}</h2>
        <p>{bill ? "Meera says she sent ₹5,000 yesterday. See what happens when a bank alert matches, or when nothing turns up."
          : "₹89 each sounds good. Add delivery and packing before comparing it with a second supplier."}</p>
      </div>
      <dl className="d4-cost">
        {(bill ? [["Invoice","₹10,000"],["Reported paid","₹5,000"],["Before checking","₹10,000"]]
          : [["Opening total","₹10,500"],["Another supplier","₹10,000"],["New quote","₹9,900"]])
          .map(([k,v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
      </dl>
    </div>
    <div className="d4-grid">
      <article>
        <p className="d4-kicker">1 · Your request in English</p>
        <h3>{bill ? "Check who to ask." : "Include delivery."}</h3>
        <audio controls preload="none" src={"/calls/"+id+".wav"} aria-label="Hear your request with pauses"/>
        <div className="d4-input"><p>Dictate heard</p>{shown.task.original}<p>After cleanup</p>{shown.task.clean}</div>
        <p>{bill ? "Dictate heard “Mira”. Check the name on Meera’s invoice. A spoken name alone cannot select a contact."
          : "Compare the same quantity, delivery, packing and taxes. Keep the other supplier’s price private."}</p>
        <div className="d4-controls">
          <button type="button" disabled={disabled} onClick={() => go("review")}>Run both clips · 4 calls</button>
        </div>
        <p>Dictate cleans your request. Saaras hears the reply, Mayura translates it and Prism suggests the next check.</p>
      </article>
      <article>
        <p className="d4-kicker">{result ? "New result" : "Recorded result"} · 2 · {who} in Kannada</p>
        <h3>{bill ? "Did the credit arrive?" : "Ask for a written total."}</h3>
        <audio controls preload="none" src={bill ? "/calls/meera.wav" : "/calls/vendor.wav"} aria-label="Hear the reply in Kannada"/>
        <div className="d4-input"><p>Saaras</p><span lang="kn">{shown.transcript}</span><p>Mayura</p>{shown.translation}</div>
        <p><b>Prism · {shown.advice.choice} · {(shown.advice.probability*100).toFixed(1)}% model score.</b>{" "}
          {!shown.amountsPresent ? "Check the original. The translated amounts differ." :
            bill ? "The amount is disputed. A promise or payment claim is not a receipt." :
              "₹8,900 + ₹800 + ₹200 = ₹9,900. That’s ₹600 off the opening quote, but only ₹100 below the other supplier."}</p>
        <p><b>No one was called. Nothing was paid or ordered.</b></p>
      </article>
    </div>
    <div className="d4-grid">
      <article>
        <p className="d4-kicker">Content Studio · Voice cloning</p>
        <h3>Same voice, two languages.</h3>
        <p>Diallo speaks for the owner and introduces itself as an AI assistant.
          Compare this fictional owner’s request with Diallo’s Kannada greeting.</p>
        <audio controls preload="none" aria-label="Original example voice in English" src="/calls/quote.wav"/>
        <audio controls preload="none" aria-label="Diallo in the same voice in Kannada" src="/calls/kannada.wav"/>
        <p><label>Pick a line{" "}
          <select value={line} disabled={busy} onChange={e=>{ setLine(e.target.value);setCopy(""); }}>
            <option value="preview">Introduce Diallo in English</option>
            <option value="hello">Ask permission in Kannada</option>
            {bill ? <>
              <option value="bill">Ask when Meera can pay</option>
              <option value="reference">Ask for a transfer reference</option>
            </> : <option value="sauda">Sauda · Ask for ₹89 a box</option>}
          </select>
        </label></p>
        <label><input type="checkbox" checked={permission} disabled={disabled}
          onChange={e=>setPermission(e.target.checked)} /> I approve sending the example voice to Sarvam
          to speak this line. One paid call. No voice is added to the library.</label>
        <div className="d4-controls"><button type="button" disabled={disabled || !permission}
          onClick={()=>go("copy")}>Hear Diallo</button></div>
        {copy && <audio controls aria-label="New cloned voice result" src={"data:audio/wav;base64,"+copy}/>}
      </article>
      {bill ? <PaymentCheck allowed={allowed && !busy} onActive={markChecking}/> :
        <article><p className="d4-kicker">Sauda · A bargain</p>
          <h3>Compare the delivered prices.</h3>
          <p>100 boxes at ₹89 each, plus ₹800 for delivery and ₹200 for packing. That makes ₹9,900 including tax.</p>
          <p>The seller cut ₹600. The other quote was ₹10,000 delivered, so the difference is ₹100.</p>
          <a href="https://godfin.dev/sarvam-integration-day4#sauda">Listen to Sauda →</a>
        </article>}
    </div>
    <div className="diallo-bench">
      <details>
        <summary>Read both sides · Generate a line with Mayura and Bulbul</summary>
        <p>Sarvam Voice Agents practice chat with a fictional {bill ? "customer" : "seller"}. The English captions were checked separately. Pick a turn to hear it aloud.</p>
        <ol className="diallo-turns">{scripts[id].map((kn,index) =>
          <li key={index}><button type="button" className="d4-outline" disabled={busy} aria-pressed={at===index}
            onClick={() => {setAt(index); setReading(undefined);}}>
            <strong>{index+1} · {index%2 ? who : "Diallo"}</strong>
            <span lang="kn">{kn}</span>{captions[id][index]}</button></li>)}</ol>
        <p><strong>{reading ? "New" : "Recorded"} translation · Line {at+1}</strong> {reading?.translation ?? raw?.output.translation}</p>
        {bill && at===4 && <p>Look for ₹10,000 in the last line. The original has it. The recorded translation dropped it.</p>}
        <div className="d4-controls"><button type="button" disabled={disabled} onClick={() => go("line")}>Run line {at+1} · 2 calls</button></div>
        {reading && <audio controls aria-label="New Bulbul reply" src={"data:audio/wav;base64,"+reading.audio}/>}
      </details>
      <details>
        <summary>Practise with Diallo · Web microphone and English captions</summary>
        <p>Configure a separate Kannada voice agent using the Day 4 guide. Play the {bill ? "customer" : "vendor"} yourself.
          Use the example details only. You can disconnect at any time. This is a paid, 45-second web session with no phone connection.</p>
        <p lang="kn">{scripts[id][1]}</p>
        <label><input type="checkbox" disabled={busy} checked={translate} onChange={e => setTranslate(e.target.checked)}/>
          Send each completed Kannada turn to Mayura for English captions. Each turn uses credits. Check names and figures.</label>
        <div className="d4-controls">
          <button type="button" disabled={disabled} onClick={() => go("mic")}>Run web call</button>
          {!!lines.length && !busy && <><button type="button" className="d4-outline" onClick={() => setLines([])}>Clear transcript</button>
            <a href={"data:text/plain;charset=utf-8,"+encodeURIComponent(transcript)} download="diallo-practice.txt">Save transcript</a></>}
        </div>
        <ol className="d4-lines" aria-live="polite">{lines.map((l,i) =>
          <li key={i}><strong>{l.role==="bot" ? "Diallo" : "You"}</strong> {l.content}{l.english && <div>{l.english}</div>}</li>)}</ol>
      </details>
      <div role="status">{status} {busy && <button type="button" className="d4-stop" onClick={() => active.current?.abort()}>Stop</button>}</div>
      {error && <p role="alert">{error}</p>}
      <Receipt calls={log}/>
      <details><summary>Inspect the recorded {bill ? "invoice" : "quote"} requests</summary><Receipt calls={demo.calls}/></details>
    </div>
  </>;
}
