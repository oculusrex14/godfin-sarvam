import Link from "next/link";
import { demoMetadata } from "@/lib/demo-metadata";
import "./checkpoints.css";

export const metadata = demoMetadata;

const days = [
  ["Get paid in your language", "Read a bill with Document AI, record payments with Saaras and hear the balance with Mayura and Bulbul.", "/sarvam-day1"],
  ["Ask Advisor. Meet Diallo.", "Sarvam 105B on Token Factory explains a spending month, checks a goal and spots a renewal to review.", "/sarvam-demo/day-2"],
  ["One voice note, three actions", "Use Dictate and 105B to draft a transaction, a budget and a subscription. Prism flags decisions for review."],
  ["Give your Companion a voice", "Use Sarvam Voice Agents for a two-way conversation with Diallo and the other Companions."],
  ["An agent for tax filing", "Explore computer use with Cowork, Token Factory and Prism to prepare a return, flag discrepancies and request approval before filing."],
];

export default function SarvamDemoPage() {
  return (
    <div className="shell checkpoints" id="top">
      <p className="checkpoint-kicker">GODFIN × Sarvam · Track 03 · Save More Money</p>
      <h1>Five days of building for India.</h1>
      <p className="checkpoint-lead">Start with a bill. Follow the money into the monthly budget. Then ask what you could keep.</p>
      <ol className="checkpoint-route">
        {days.map(([title, copy, url], i) => <li key={title} id={i === 0 ? "film" : "day-" + (i + 1)}>
          <span className="checkpoint-number" aria-hidden="true">0{i + 1}</span>
          {i < 4 && <svg aria-hidden="true" viewBox="0 0 64 100" preserveAspectRatio="none"><path d="M32 0 C70 32 -6 68 32 100" /></svg>}
          <div>
            <small className="checkpoint-kicker">Day {i + 1} · {url ? "Explore" : "Planned"}</small>
            <h2>{url ? <Link href={url}>{title} →</Link> : title}</h2>
            <p>{copy}</p>
          </div>
        </li>)}
      </ol>
    </div>
  );
}
