import Link from "next/link";

import { GodfinLogo } from "./godfin-logo";

const repoUrl = "https://github.com/oculusrex14/godfin-sarvam";
const liveUrl = "https://godfin.dev/sarvam-demo";

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="shell">
        <div className="footer-grid">
          <div className="footer-intro">
            <Link aria-label="GODFIN × Sarvam demo home" href="/">
              <GodfinLogo />
            </Link>
            <p>Built in India, for India’s languages. Collect a payment, check a budget and review the next renewal.</p>
            <small>Explore the recorded Sarvam responses without connecting an account.</small>
          </div>
          <nav aria-label="Demo">
            <strong>Demo</strong>
            <Link href="/">Overview</Link>
            <Link href="/sarvam-day1#film">Day 1 film</Link>
            <Link href="/sarvam-demo/day-2#day-2-film">Day 2 film</Link>
            <Link href="/sarvam-integration">Try the app</Link>
          </nav>
          <nav aria-label="Project">
            <strong>Project</strong>
            <a href={repoUrl} rel="noreferrer" target="_blank">GitHub repository ↗</a>
            <a href={liveUrl} rel="noreferrer" target="_blank">Read more about the integrations ↗</a>
            <a href="https://godfin.dev" rel="noreferrer" target="_blank">godfin.dev ↗</a>
          </nav>
          <nav aria-label="Sarvam">
            <strong>Sarvam</strong>
            <a href="https://www.sarvam.ai/products/edge" rel="noreferrer" target="_blank">Sarvam Edge ↗</a>
            <a href="https://docs.sarvam.ai" rel="noreferrer" target="_blank">Developer docs ↗</a>
            <span>Access to Edge requested</span>
          </nav>
        </div>
        <div className="footer-bottom">
          <span>© {new Date().getFullYear()} GODFIN</span>
          <span>GODFIN × Sarvam Year-End Hackathon · 25–30 December 2026</span>
          <a href="https://www.sarvam.ai/year-end-hackathon" rel="noreferrer" target="_blank">Hackathon ↗</a>
        </div>
      </div>
    </footer>
  );
}
