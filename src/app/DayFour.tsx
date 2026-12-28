"use client";

import DialloCalls from "./DialloCalls";
import FamilyCheck from "./FamilyCheck";
import { useEffect, useRef, useState } from "react";
import type { dayFour } from "@/lib/day-4";
import type { Line } from "@/lib/day-4-voice";
import { talk } from "./day-4-mic";
import { Receipt, type Call } from "./Receipt";

type Action = "connect" | "turn" | "dub" | "progress";
type Result = Awaited<ReturnType<typeof dayFour>>;
const memo = "We still need those backups for four months. Keep the monthly plan for now and check with everyone before deleting any files.";

async function request(action: Action, signal: AbortSignal, log: (calls: Call[]) => void, receipt?: string): Promise<Result> {
  const response = await fetch("/api/day-4", {
    method: "POST", redirect: "error", headers: { "Content-Type": "application/json" }, signal,
    body: JSON.stringify({ live: true, consent: true, action, receipt }),
  });
  const data = await response.json();
  log(JSON.parse(response.headers.get("X-Sarvam-Calls") || "[]"));
  if (!response.ok) {
    throw Object.assign(new Error(data.error || "The request failed. Try again."), { status: response.status });
  }
  return data;
}

export default function DayFour({ ready, allowed }: { ready: boolean; allowed: boolean }) {
  const active = useRef<AbortController | null>(null);
  const [busy, setBusy] = useState<Action | null>(null);
  const [calls, setCalls] = useState<Call[]>([]);
  const [lines, setLines] = useState<Line[]>([]);
  const [voice, setVoice] = useState("");
  const [reply, setReply] = useState("");
  const [dub, setDub] = useState("");
  const [hindi, setHindi] = useState("");
  const [receipt, setReceipt] = useState("");
  const [error, setError] = useState("");
  const permitted = ready && allowed;
  const [practising, setPractising] = useState(false);
  const locked = !permitted || !!busy || practising;
  const calling = busy === "connect" || busy === "turn";

  useEffect(() => {
    const stop = () => active.current?.abort();
    const hidden = () => { if (document.hidden) stop(); };
    window.addEventListener("pagehide", stop);
    document.addEventListener("visibilitychange", hidden);
    return () => {
      stop();
      window.removeEventListener("pagehide", stop);
      document.removeEventListener("visibilitychange", hidden);
    };
  }, [permitted]);

  async function run(action: Action) {
    if (locked || active.current) return;
    const controller = new AbortController();
    active.current = controller;
    const { signal } = controller;
    const isCall = action === "connect" || action === "turn";
    setError("");
    setBusy(action);
    if (action !== "progress") setCalls([]);
    const log = (rows: Call[]) => setCalls(previous => previous.concat(rows));
    if (isCall) {
      setReply("");
      setLines([]);
    }
    try {
      if (action === "connect") {
        await talk(controller, async () => {
          const grant = await request("connect", signal, log);
          if (grant.kind !== "connect") throw new Error("No voice connection was issued.");
          return grant.url;
        }, setVoice, entry => setLines(previous => [...previous.slice(-19), entry]));
      } else if (action === "turn") {
        setVoice("Sending the recorded question in a new web session · Mic off.");
        const result = await request("turn", signal, log);
        if (result.kind !== "voice") throw new Error("No spoken reply was verified.");
        setLines(result.lines);
        setReply(result.audio);
        setVoice("Recorded turn · Diallo replied in this session. Disconnected.");
      } else {
        let ticket = receipt;
        if (!ticket) {
          setHindi("");
          setDub("Sending the English memo to Content Studio…");
          const job = await request("dub", signal, log);
          if (job.kind !== "pending" || !("receipt" in job)) throw new Error("No status receipt was issued.");
          ticket = job.receipt;
          setReceipt(ticket);
          setDub("Memo submitted. Waiting for the Hindi track…");
        }
        for (let i = 0; i < 6; i++) {
          if (i || action === "dub") {
            await new Promise<void>(resolve => {
              const timer = window.setTimeout(resolve, 15000);
              signal.addEventListener("abort", () => { clearTimeout(timer); resolve(); }, { once: true });
            });
          }
          signal.throwIfAborted();
          const result = await request("progress", signal, log, ticket);
          if (result.kind === "dub") {
            setReceipt("");
            setHindi(result.audio);
            setDub("Hindi audio · Returned by Content Studio for this memo.");
            return;
          }
          if (result.kind !== "pending") {
            setReceipt("");
            throw new Error("The dub failed. Check Content Studio before starting a new paid job.");
          }
          setDub(result.stage === "exporting" ? "Rendering the Hindi WAV…" : "Dubbing in progress…");
        }
        setDub("Still processing. Check the same job again in a minute.");
      }
    } catch (cause) {
      if (!signal.aborted) {
        if (cause instanceof Error && "status" in cause && cause.status === 410) setReceipt("");
        if (isCall) setVoice("Disconnected · Mic off.");
        else setDub("Check the job in Content Studio before submitting again.");
        setError(cause instanceof Error && cause.name === "Error"
          ? cause.message : "Connection interrupted. Check the last run before retrying.");
      }
    } finally {
      if (signal.aborted) {
        if (isCall) setVoice(action === "connect" ? "Disconnected · Mic off." : "Stopped waiting for the recorded turn.");
        else setDub("Status checks paused. A submitted job may still finish.");
      }
      active.current = null;
      setBusy(null);
    }
  }

  return (
    <section className="d4" aria-label="Talk to Diallo">
      <DialloCalls allowed={permitted && !busy} onActive={setPractising}/>
      <div className="d4-plan">
        <div>
          <p className="d4-kicker">Family cloud storage</p>
          <h2>Ask before you cancel.</h2>
          <p>One person still needs backups until exams end in four months. Skip the annual purchase,
            keep every file and review the plan together then.</p>
        </div>
        <dl className="d4-cost">
          <div><dt>Annual offer</dt><dd>₹8,300</dd></div>
          <div><dt>₹830 × 4 months</dt><dd>₹3,320</dd></div>
          <div><dt>Difference</dt><dd>₹4,980</dd></div>
        </dl>
      </div>
      <div className="d4-grid">
        <article>
          <p className="d4-kicker">Sarvam Voice Agents</p>
          <h3>Talk it through with Diallo</h3>
          <div className="d4-input">
            <p>Saved question · 5.92 s</p>
            <blockquote>“My family needs these backups until exams in four months. Should we pay for a whole year?”</blockquote>
            <audio controls preload="none" src="/day-4-question.wav" aria-label="Play the saved question" />
          </div>
          <p>Read the question aloud or send the recording. The mic shares live audio with Sarvam for up to
            45 seconds. Leave out names and account details.</p>
          <div className="d4-controls">
            <button type="button" disabled={locked} onClick={() => run("connect")}>Run with mic</button>
            <button type="button" className="d4-outline" disabled={locked} onClick={() => run("turn")}>Run recorded turn</button>
            {calling && <button type="button" className="d4-stop" onClick={() => active.current?.abort()}>Disconnect</button>}
          </div>
          <p className="d4-status" role="status">{voice || "Mic off · Each run opens one paid web call. A separate Voice Agents key is required."}</p>
          {!!lines.length && <ol className="d4-lines" aria-label="Session transcript" aria-live="polite">
            {lines.map(({ role, content }, i) => (
              <li key={i}><strong>{role === "bot" ? "Diallo" : reply ? "Recording" : "You"}</strong> {content}</li>
            ))}
          </ol>}
          {reply && <audio controls aria-label="Play Diallo’s spoken response" src={"data:audio/wav;base64," + reply} />}
        </article>
        <article>
          <p className="d4-kicker">Content Studio Dubbing</p>
          <h3>Hear the memo in Hindi</h3>
          <div className="d4-input">
            <p>Saved English memo · 8.32 s</p>
            <blockquote>“{memo}”</blockquote>
            <audio controls preload="none" src="/day-4-recap.wav" aria-label="Play the saved English memo" />
          </div>
          <p>Send only the saved English memo for a single Hindi dub with Ishita’s preset voice.
            The call stays separate. Listen here before sharing.</p>
          <div className="d4-controls">
            <button type="button" disabled={locked} onClick={() => run(receipt ? "progress" : "dub")}>
              {receipt ? "Check this dub" : hindi ? "Run a new paid dub" : "Run Hindi dub"}
            </button>
          </div>
          <p className="d4-status" role="status">{dub || "One paid job · Status checks reuse the same job."}</p>
          {hindi && <audio controls lang="hi" aria-label="Play the Hindi family memo" src={"data:audio/wav;base64," + hindi} />}
        </article>
      </div>
      {error && <p className="d4-error" role="alert">{error}</p>}
      <details className="receipt">
        <summary>Hear the saved outputs · No call required</summary>
        <div className="d4-grid">
          <article>
            <h3>Diallo’s answer</h3>
            <p>Four months cost ₹3,320. That’s ₹4,980 less than paying for the year. Check again after exams.</p>
            <audio controls preload="none" aria-label="Saved Voice Agents reply" src="/day-4-reply.wav" />
          </article>
          <article>
            <h3>Hindi recap</h3>
            <p lang="hi">हमें वो बैकअप चार महीने और चाहिए। अभी मंथली प्लान रखिए और कोई फ़ाइल डिलीट करने से पहले सबसे पूछ लें।</p>
            <audio controls preload="none" lang="hi" aria-label="Saved Content Studio dub" src="/day-4-hindi.wav" />
          </article>
        </div>
      </details>
      <Receipt calls={calls} />
      <FamilyCheck allowed={!locked}/>
      <p className="d4-note">This review cannot buy or cancel a plan, change a backup or delete a file.</p>
    </section>
  );
}
