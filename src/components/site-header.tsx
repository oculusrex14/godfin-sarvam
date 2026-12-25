"use client";

import Link from "next/link";
import { useRef } from "react";

import { GodfinLogo } from "./godfin-logo";

const repoUrl = "https://github.com/oculusrex14/godfin-sarvam";

export function SiteHeader() {
  const menu = useRef<HTMLDetailsElement>(null);

  function closeMenu() {
    if (menu.current) menu.current.open = false;
  }

  return (
    <header className="site-header">
      <div className="shell nav-row">
        <Link className="brand-lockup" aria-label="GODFIN × Sarvam demo home" href="/">
          <GodfinLogo />
          <span className="brand-times" aria-hidden="true">×</span>
          <span className="brand-partner">Sarvam</span>
        </Link>
        <nav className="desktop-nav" aria-label="Primary navigation">
          <Link href="/#top">The demo</Link>
          <Link href="/#integrations-heading">Sarvam in GODFIN</Link>
          <Link href="/#voice-heading">Voice pipeline</Link>
          <Link href="/#sarvam-edge">Edge</Link>
          <a href={repoUrl} rel="noreferrer" target="_blank">GitHub ↗</a>
        </nav>
        <div className="nav-actions">
          <Link className="nav-demo" href="/sarvam-integration?view=invoices&flow=scan">
            Try the workflow
          </Link>
          <details className="mobile-nav" ref={menu}>
            <summary aria-label="Menu">
              <span />
              <span />
            </summary>
            <nav aria-label="Mobile navigation" onClick={closeMenu}>
              <Link href="/#top">The demo</Link>
              <Link href="/#integrations-heading">Sarvam in GODFIN</Link>
              <Link href="/#voice-heading">Voice pipeline</Link>
              <Link href="/#sarvam-edge">Edge</Link>
              <a href={repoUrl} rel="noreferrer" target="_blank">GitHub ↗</a>
              <Link href="/sarvam-integration?view=invoices&flow=scan">Try the workflow</Link>
            </nav>
          </details>
        </div>
      </div>
    </header>
  );
}
