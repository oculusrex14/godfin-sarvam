import Link from "next/link";
import Questions from "./questions";
import "../checkpoints.css";

export const metadata = {
  title: "Day 2 · Diallo and the ₹830 question | GODFIN × Sarvam",
  description: "Explore eight recorded answers from Sarvam 105B on Token Factory.",
};

export default function DayTwo() {
  return (
    <div className="shell checkpoints">
      <nav className="checkpoint-nav" aria-label="Checkpoints">
        <Link href="/sarvam-demo">← Five-day roadmap</Link>
        <Link href="/sarvam-day1">Watch Day 1</Link>
      </nav>
      <p className="checkpoint-kicker">Day 2 · Sarvam 105B on Token Factory</p>
      <h1>Diallo and the ₹830 question.</h1>
      <p className="checkpoint-lead">
        Which renewal deserves another look? Watch GODFIN’s Advisor and Companion find the answer.
        Then <a href="#questions">try the eight recorded questions</a>.
      </p>
      <video controls playsInline preload="none" id="day-2-film" aria-label="Diallo and the ₹830 question"
        width={1280} height={720} poster="/video/godfin-sarvam-day2-film.poster.webp">
        <source src="/video/godfin-sarvam-day2-film.mp4" type="video/mp4" />
        <track kind="captions" label="English" srcLang="en" src="/video/godfin-sarvam-day2-film.en.vtt" />
        <a href="/video/godfin-sarvam-day2-film.mp4">Download the film</a>
      </video>
      <section aria-labelledby="pipeline">
        <h2 id="pipeline">Sarvam at the heart of GODFIN’s AI</h2>
        <ol className="checkpoint-flow">
          <li>GODFIN<small>Figures you approve</small></li>
          <li>Sarvam 105B<small>Token Factory</small></li>
          <li>Advisor and Companion<small>Answers you can check</small></li>
        </ol>
        <p>GODFIN calculates the totals. You choose the context. Token Factory lets you select a supported open-weight model. We used Sarvam 105B for Advisor and subscription reviews, and Sarvam 105B Conversations for Diallo.</p>
      </section>
      <section id="questions" aria-labelledby="ask-title">
        <h2 id="ask-title">Ask about July 2026</h2>
        <p>Pick a question to replay the original response and inspect the figures. Everything here runs from saved examples. No API key, bank connection or account changes.</p>
        <Questions />
      </section>
      <section aria-labelledby="what-if">
        <h2 id="what-if">What could you keep?</h2>
        <p>The online course has two recent uses. The cloud storage plan has no recorded usage check. Review it before 12 September. If you can pause it for a year, ₹830 × 12 means about <strong>₹9,960</strong> in potential savings.</p>
        <p><a href="https://github.com/oculusrex14/godfin-sarvam/blob/main/docs/DAY_2.md">See the API example and open-weight design ↗</a></p>
      </section>
    </div>
  );
}
