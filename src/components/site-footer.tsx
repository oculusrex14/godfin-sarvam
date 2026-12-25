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
            <p>Built in India, for India’s languages. A private receivables workflow for Track 03 — Save More Money.</p>
            <small>Bundled outputs from real Sarvam calls keep the hosted demo credit-safe. Live API routes use a server-side key.</small>
          </div>
          <nav aria-label="Demo">
            <strong>Demo</strong>
            <Link href="/">Overview</Link>
            <Link href="/#film">The film</Link>
            <Link href="/sarvam-integration?view=invoices&flow=scan">Sarvam workflow</Link>
          </nav>
          <nav aria-label="Project">
            <strong>Project</strong>
            <a href={repoUrl} rel="noreferrer" target="_blank">GitHub repository ↗</a>
            <a href={liveUrl} rel="noreferrer" target="_blank">Live judge page ↗</a>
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
