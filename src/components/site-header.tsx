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
          <Link href="/sarvam-demo">Roadmap</Link>
          <Link href="/sarvam-day1">Day 1 · Bills</Link>
          <Link href="/sarvam-demo/day-2">Day 2 · AI</Link>
          <Link href="/sarvam-day1#sarvam-edge">Edge</Link>
          <a href={repoUrl} rel="noreferrer" target="_blank">GitHub ↗</a>
        </nav>
        <div className="nav-actions">
          <Link className="nav-demo" href="/sarvam-integration">
            Try the app
          </Link>
          <details className="mobile-nav" ref={menu}>
            <summary aria-label="Menu">
              <span />
              <span />
            </summary>
            <nav aria-label="Mobile navigation" onClick={closeMenu}>
              <Link href="/sarvam-demo">Roadmap</Link>
              <Link href="/sarvam-day1">Day 1 · Bills</Link>
              <Link href="/sarvam-demo/day-2">Day 2 · AI</Link>
              <Link href="/sarvam-day1#sarvam-edge">Edge</Link>
              <a href={repoUrl} rel="noreferrer" target="_blank">GitHub ↗</a>
              <Link href="/sarvam-integration">Try the app</Link>
            </nav>
          </details>
        </div>
      </div>
    </header>
  );
}
