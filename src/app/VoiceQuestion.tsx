"use client";
import { useState } from "react";
import clip from "../../examples/day-2/dictate.json";
import { Receipt, run, type Call } from "./Receipt";

export default function VoiceQuestion({allowed, onAsk}:{allowed:boolean; onAsk:(id:string)=>void}) {
  const [shown, show] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [live, setLive] = useState<{result:typeof clip.output; calls:Call[]}>();
  const words = live?.result ?? clip.output;
  async function transcribe() {
    if (!allowed || busy) return;
    setBusy(true); setError(""); setLive(undefined); show(false);
    try {
      setLive(await run<typeof clip.output>("/api/day-2/dictate",{live:true,consent:true}));
      show(true);
    } catch { setError("Couldn’t verify the words. You can still compare the recorded result."); }
    finally { setBusy(false); }
  }
  return <section aria-label="Ask by voice" className="split">
    <div>
      <p className="eyebrow">01 / Speak naturally · {words.seconds} seconds</p>
      <h2>“{words.raw}”</h2>
      <audio controls preload="none" src="/advisor-question.wav" aria-label="Listen to the question"
        onEnded={()=>show(true)}/>
      <button type="button" className="primary" disabled={busy}
        onClick={()=>show(!shown)}>{shown ? "Hide clean question" : "Show clean question"}</button>
    </div>
    <div className="answer">
      <p className="eyebrow">02 / Sarvam Dictate · {live ? "Live result" : "Recorded result"}</p>
      <div aria-live="polite">
        {shown ? <><h2>“{words.clean}”</h2><p className="help">Check the words first. Only this question and the matching figures go to Advisor when you run 105B.</p>
          <button type="button" className="primary" disabled={busy} onClick={()=>onAsk(words.questionId)}>Use in Advisor →</button></> :
        <p>Pause, hesitate, say “um”. Hear the recording, then see what Advisor gets.</p>}
      </div>
      <p><button type="button" className="primary" disabled={!allowed || busy} onClick={transcribe}>
        {busy ? "Listening…" : "Run Dictate on this recording"}</button></p>
      {error && <p className="problem" role="alert">{error}</p>}
      {live && <Receipt calls={live.calls}/>}
    </div>
  </section>;
}
