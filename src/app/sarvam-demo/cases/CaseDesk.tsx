"use client";
import { useEffect, useState, useRef, useCallback, type ReactNode } from "react";
import {
  labels,
  samples,
  reconcile,
  money,
  validDate,
  isCase,
  readSample,
  sampleText,
  verdicts,
  type Evidence,
  type CaseId,
  type Language,
  type Finding,
  type Verdict,
} from "./records";
import { presetFor, statement } from "./review";
import { Replay, CostCheck } from "./Replay";
import "./cases.css";

const root = "https://github.com/oculusrex14/godfin-sarvam/blob/main/";
const ids = Object.keys(labels) as CaseId[];
const titles = {
  invoice: "Where did the rest of my fee go?",
  salary: "Did I earn the same salary twice?",
  upi: "Did I pay the café twice?",
  bonus: "What if I leave a day later?",
};
const hints = {
  invoice:
    "Your client says the invoice is settled. Check what reached the bank and who reported the tax.",
  salary: "One year, two jobs. Check whether the second employer included the first job in its summary.",
  upi: "Your first payment got stuck, so you tried again. Follow the references as the bank updates arrive.",
  bonus:
    "Compare your last working day with a fictional repayment clause. Review the gross amount and your take-home pay.",
};
const claims = {
  invoice: "“I see a tax entry, so the bank transfer must have arrived.”",
  salary: "“Just add both salary summaries together.”",
  upi: "“Two alerts for the same amount? Ask for a refund.”",
  bonus: "“I’ll only ever have to repay what I received.”",
};
function challenge(id: CaseId): Evidence {
  switch (id) {
    case "invoice":
      return { ...samples.invoice, cash: false, credit: "match" };
    case "salary":
      return { ...samples.salary };
    case "upi":
      return { ...samples.upi, status: "repeat", purchases: 1 };
    case "bonus":
      return { ...samples.bonus };
  }
}
function save(name: string, content: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([content], { type: "text/plain;charset=utf-8" }));
  a.download = "GODFIN-" + name + ".txt";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
function Options({ legend, children }: { legend: string; children: ReactNode }) {
  return (
    <fieldset>
      <legend>{legend}</legend>
      <div className="mc-row">{children}</div>
    </fieldset>
  );
}
function Choices({ e, change }: { e: Evidence; change: (next: Evidence) => void }) {
  const option = (label: string, on: boolean, next: Evidence) => (
    <button key={label} type="button" aria-pressed={on} onClick={() => change(next)}>
      {label}
    </button>
  );
  switch (e.id) {
    case "invoice":
      return (
        <>
          <Options legend="Bank statement">
            {option(money(e.total - e.withheld) + " arrived", e.cash, { ...e, cash: true })}
            {option("No transfer", !e.cash, { ...e, cash: false })}
          </Options>
          <Options legend="Tax statement · Form 26AS">
            {option("Missing", e.credit === "missing", { ...e, credit: "missing" })}
            {option("Wrong payer", e.credit === "wrong", { ...e, credit: "wrong" })}
            {option("Matches", e.credit === "match", { ...e, credit: "match" })}
          </Options>
        </>
      );
    case "salary":
      return (
        <>
          <Options legend="Prior salary reported by B">
            {option("Includes A", e.carry === e.first, { ...e, carry: e.first })}
            {option("Left blank", e.carry === 0, { ...e, carry: 0 })}
            {option("Conflicting figure", e.carry !== 0 && e.carry !== e.first, {
              ...e,
              carry: e.first > 5000 ? e.first - 5000 : e.first + 1,
            })}
          </Options>
          <p>
            Compare Part B of each example for FY 2025–26. Only the rows for each employer’s own pay
            count toward combined gross salary.
          </p>
        </>
      );
    case "upi":
      return (
        <>
          <Options legend="First payment · U-481">
            {option("Pending", e.status === "pending", { ...e, status: "pending", purchases: null })}
            {option("Settled", e.status === "settled", { ...e, status: "settled" })}
            {option("Bank reversed", e.status === "reversed", {
              ...e,
              status: "reversed",
              purchases: e.purchases ?? 1,
            })}
          </Options>
          {(e.status === "settled" || e.status === "reversed") && (
            <Options legend="How many purchases were there?">
              {option("One order", e.purchases === 1, { ...e, purchases: 1 })}
              {option("Two orders", e.purchases === 2, { ...e, purchases: 2 })}
            </Options>
          )}
          {e.status === "settled" && e.purchases === 1 && (
            <button className="mc-action" onClick={() => change({ ...e, status: "refund" })}>
              Merchant refund arrives →
            </button>
          )}
          {(e.status === "refund" || e.status === "reversed") && (
            <button className="mc-action" onClick={() => change({ ...e, status: "both" })}>
              A second credit arrives →
            </button>
          )}
          <Options legend="Try a misleading alert">
            {option("Same reference", e.status === "repeat", {
              ...e,
              status: "repeat",
              purchases: null,
            })}
            {option("Different shop", e.status === "other", { ...e, status: "other", purchases: null })}
          </Options>
        </>
      );
    case "bonus": {
      const dayBefore = new Date(Date.parse(e.deadline) - 86400000).toISOString().slice(0, 10);
      return (
        <>
          <Options legend="Last working day">
            {validDate(dayBefore) &&
              option("Day before", e.leave === dayBefore, { ...e, leave: dayBefore })}
            {option("Cutoff day", e.leave === e.deadline, { ...e, leave: e.deadline })}
            <input
              type="date"
              aria-label="Another last working day"
              min="2000-01-01"
              max="2099-12-31"
              value={e.leave}
              onChange={(event) => {
                if (validDate(event.target.value)) change({ ...e, leave: event.target.value });
              }}
            />
          </Options>
          <Options legend="Change the sample clause">
            {option("Repay gross", e.basis === "gross", { ...e, basis: "gross" })}
            {option("Repay net", e.basis === "net", { ...e, basis: "net" })}
          </Options>
          <blockquote>{sampleText(e).split("\n").at(-1)}</blockquote>
        </>
      );
    }
  }
}

function ImportSample({ id, load }: { id: CaseId; load: (e: Evidence) => void }) {
  const [message, setMessage] = useState("");
  const version = useRef(0);
  return (
    <details className="mc-file">
      <summary>Try a sample file</summary>
      <p>
        Download the template, edit the whole rupees or dates and load the .txt here. Keep the labels.
        Use fictional data only. Files stay in this tab.
      </p>
      <button onClick={() => save(id + "-sample", sampleText(samples[id]))}>Download sample</button>
      <label>
        Load a sample · TXT up to 4 KB
        <input
          type="file"
          accept=".txt,text/plain"
          onChange={async (event) => {
            const input = event.currentTarget,
              file = input.files?.[0],
              run = ++version.current;
            input.value = "";
            if (!file) return;
            if (!/\.txt$/i.test(file.name) || file.size > 4096)
              return setMessage("Choose a .txt sample up to 4 KB.");
            try {
              const data = readSample(id, await file.text());
              if (version.current === run) {
                load(data);
                setMessage("Sample loaded. Other controls reset for this case.");
              }
            } catch {
              setMessage("Couldn’t read the sample. Check the template and amounts. Nothing changed.");
            }
          }}
        />
      </label>
      <p role="status">{message}</p>
    </details>
  );
}

function Draft({
  f,
  language,
  setLanguage,
}: {
  f: Finding;
  language: Language;
  setLanguage: (lang: Language) => void;
}) {
  const [problem, setProblem] = useState(false);
  const active = useRef(false);
  useEffect(
    () => () => {
      if (active.current) window.speechSynthesis?.cancel();
    },
    [],
  );
  if (!f.draft) return null;
  function speak() {
    const voice = window.speechSynthesis
      ?.getVoices()
      .find((v) => v.localService && v.lang.startsWith(language));
    if (!voice) return setProblem(true);
    const line = new SpeechSynthesisUtterance(f.draft);
    line.lang = voice.lang;
    line.voice = voice;
    line.onerror = () => setProblem(true);
    line.onend = () => {
      active.current = false;
    };
    active.current = true;
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(line);
  }
  return (
    <div className="mc-draft">
      <h3>
        {f.verdict === "proof" ? "Diallo’s certificate request" : "Your follow-up"}{" "}
        <small>Draft only</small>
      </h3>
      {f.verdict === "proof" && (
        <div className="mc-row">
          {(["en", "hi", "kn"] as const).map((lang, i) => (
            <button key={lang} aria-pressed={language === lang} onClick={() => setLanguage(lang)}>
              {["English", "हिन्दी", "ಕನ್ನಡ"][i]}
            </button>
          ))}
        </div>
      )}
      <p lang={f.verdict === "proof" ? language : "en"}>{f.draft}</p>
      <div className="mc-row">
        {f.verdict === "proof" && <button onClick={speak}>Listen · device voice</button>}
        <button onClick={() => save("draft", f.draft!)}>Save draft ↓</button>
      </div>
      {problem && (
        <p role="status">This voice isn’t available on your device. You can read or save the draft.</p>
      )}
    </div>
  );
}

function ModelReview({ e, ready }: { e: Evidence; ready: boolean }) {
  const [consent, setConsent] = useState(false);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");
  const preset = presetFor(e);
  async function run() {
    if (!consent || !preset || pending) return;
    setPending(true);
    try {
      const r = await fetch("/api/case-review", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ preset, live: true, consent: true }),
      });
      const result = await r.json();
      if (!r.ok) throw Error();
      setMessage(
        "Prism chose “" +
          verdicts[result.choice as Verdict] +
          "” (" +
          (100 * result.probability).toFixed(1) +
          "%). " +
          (result.agrees ? "Consistent with the records." : "Hold for manual review.") +
          " No action taken. " +
          (r.headers.get("X-Sarvam-Calls") || ""),
      );
    } catch {
      setMessage("Prism could not verify this case. No answer substituted.");
    } finally {
      setPending(false);
      setConsent(false);
    }
  }
  return (
    <details className="mc-file">
      <summary>Independent review with Sarvam Prism</summary>
      {!ready ? (
        <p>Calls are off. See the README for local setup.</p>
      ) : !preset ? (
        <p>Only built-in cases can be sent. Reset this case to try a live review.</p>
      ) : (
        <>
          <label>
            <input
              type="checkbox"
              checked={consent}
              disabled={pending}
              onChange={(ev) => setConsent(ev.target.checked)}
            />{" "}
            Send this fixed example to Sarvam for one paid check.
          </label>
          <button disabled={!consent || pending} onClick={run}>
            {pending ? "Checking…" : "Ask Prism"}
          </button>
          <p role="status">{message}</p>
        </>
      )}
    </details>
  );
}

const receipts = {
  invoice: ["Day 4 · Prism checked Meera’s bank evidence", "day-4/payments.json"],
  salary: ["Day 5 · GLM-5.3 proposed the original salary draft", "day-5/form-plan.json"],
  upi: ["Day 4 · Prism checked payment references", "day-4/payments.json"],
  bonus: ["Day 5 · GLM-5.3 prepared a salary draft", "day-5/form-plan.json"],
};

export default function CaseDesk({
  local = false,
  ready = false,
}: {
  local?: boolean;
  ready?: boolean;
}) {
  const [e, setEvidence] = useState<Evidence>(samples.invoice);
  const [lang, setLanguage] = useState<Language>("en");
  const [claim, setClaim] = useState(false);
  const [custom, setCustom] = useState(false);
  const [reset, setReset] = useState(0);
  const id = e.id,
    index = ids.indexOf(id);
  const change = useCallback((next: Evidence) => {
    setEvidence(next);
    setLanguage("en");
    setClaim(false);
  }, []);
  const start = useCallback(
    (next: CaseId) => {
      change(samples[next]);
      setReset((n) => n + 1);
      setCustom(false);
    },
    [change],
  );
  useEffect(() => {
    function readHash() {
      const hash = location.hash.slice(1);
      start(isCase(hash) ? hash : "invoice");
    }
    readHash();
    window.addEventListener("hashchange", readHash);
    return () => window.removeEventListener("hashchange", readHash);
  }, [start]);
  const f = reconcile(e, lang);
  const snapshot = JSON.stringify(e);
  const link = receipts[id];
  return (
    <div className="mc">
      <div className="mc-head">
        <a href={local ? "/" : "/sarvam-integration-day5"}>
          ← {local ? "Integration app" : "Day 5 walkthrough"}
        </a>
        <span>GODFIN × Sarvam &nbsp; / &nbsp; 05</span>
      </div>
      <h1>Follow the money.</h1>
      <p className="mc-intro">
        Four cases. Change a record and see what still holds. All amounts are fictional.
      </p>
      <nav aria-label="Money checks">
        {ids.map((k, i) => (
          <a key={k} href={"#" + k} aria-current={id === k ? "page" : undefined}>
            <span>0{i + 1}</span>
            {labels[k]}
          </a>
        ))}
      </nav>
      <section className="mc-case" aria-label={labels[id]}>
        <div className="mc-input">
          <div className="mc-top">
            <small>Case 0{index + 1} / 04</small>
            <button className="mc-reset" onClick={() => start(id)}>
              Reset case ↻
            </button>
          </div>
          <h2>{titles[id]}</h2>
          <p>{hints[id]}</p>
          <Choices e={e} change={change} />
          <button
            className="mc-challenge"
            aria-pressed={claim}
            onClick={() => {
              start(id);
              setEvidence(challenge(id));
              setClaim(true);
            }}
          >
            Challenge the AI <span aria-hidden="true">↗</span>
            <em>Test a misleading claim with sample records</em>
          </button>
          <button
            className="mc-mobile"
            onClick={() => document.getElementById("finding")?.scrollIntoView()}
          >
            View result · {verdicts[f.verdict]} ↓
          </button>
          <ImportSample
            key={reset}
            id={id}
            load={(v) => {
              change(v);
              setCustom(true);
            }}
          />
        </div>
        <div className="mc-result" id="finding">
          <div
            className={"mc-verdict " + (f.verdict === "clear" || f.verdict === "keep" ? "mc-pass" : "")}
            role="status"
          >
            <small>
              <i />
              {verdicts[f.verdict]}
            </small>
            {claim && (
              <p className="mc-claim">
                Test claim rejected &nbsp; {claims[id]}{" "}
                <button onClick={() => document.getElementById("replay")?.scrollIntoView()}>
                  Challenge a recorded model ↓
                </button>
              </p>
            )}
            <h2>{f.title}</h2>
            <p>{f.detail}</p>
          </div>
          <div className="mc-paper">
            <h3>
              Show the work <small>{custom ? "Loaded sample" : "Example"}</small>
            </h3>
            <dl>
              {f.source.map(([k, v]) => (
                <div key={k}>
                  <dt>{k}</dt>
                  <dd>{v}</dd>
                </div>
              ))}
            </dl>
            <p className="mc-math">{f.math}</p>
            <button className="mc-save" onClick={() => save(id + "-review", statement(e, f))}>
              Save worksheet ↓
            </button>
          </div>
          <Draft key={snapshot + lang} f={f} language={lang} setLanguage={setLanguage} />
        </div>
      </section>
      <div className="mc-ledger">
        <h3>What counts as savings?</h3>
        <dl>
          {[
            ["Saved", f.saved],
            ["Recovered", f.recovered],
            ["Potential recovery", f.possible],
            ["Net paid", f.paid],
          ].map(([k, v]) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd>{money(Number(v || 0))}</dd>
            </div>
          ))}
        </dl>
        <p>
          Only this example is counted. Salary and tax credits stay separate. A reversal returns your own
          money. {id === "bonus" ? "A future repayment is a cost to plan for." : ""}
        </p>
        <CostCheck key={reset} />
      </div>
      <div className="mc-info" id="replay">
        <h3>Behind this check</h3>
        <p>
          Local rules calculate each amount. Challenges use written test claims. The linked Sarvam
          example is a separate recorded run. {local ? "" : "This page makes no paid calls."}
        </p>
        <Replay key={reset} id={id} />
        <a href={root + "examples/" + link[1]}>{link[0]} ↗</a>
        {local &&
          (!custom ? (
            <ModelReview key={snapshot + reset} e={e} ready={ready} />
          ) : (
            <p>File mode · Live checks disabled until reset.</p>
          ))}
        <p>
          For practice only. Nothing is sent to a client, employer or bank. Confirm records and terms
          before acting.
        </p>
      </div>
      <div className="mc-end">
        <a href={root + "docs/CASES.md"}>Code &amp; test guide ↗</a>
        <a href={"#" + ids[(index + 1) % ids.length]} onClick={() => window.scrollTo(0, 0)}>
          Next · {labels[ids[(index + 1) % ids.length]]} →
        </a>
      </div>
    </div>
  );
}
