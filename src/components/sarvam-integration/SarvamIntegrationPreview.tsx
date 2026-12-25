"use client";

import {
  ArrowRight,
  Info,
  ReceiptText,
  Sparkles,
  Users,
  type LucideIcon,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useCallback, useState } from "react";

import SarvamDemo from "@/components/sarvam-demo/App";

import "@/app/sarvam-integration/sarvam-integration.css";

export type PreviewView = "debtors" | "invoices";
export type PreviewFlow = "scan" | "voice" | "narrate" | "summary" | null;

type PreviewNavigationItem = {
  view: PreviewView;
  label: string;
  href: string;
  icon: LucideIcon;
};

const PREVIEW_NAV_ITEMS: PreviewNavigationItem[] = [
  { view: "invoices", label: "Invoice library", href: "/sarvam-integration", icon: ReceiptText },
  { view: "debtors", label: "Debtors", href: "/sarvam-integration?view=debtors", icon: Users },
];

function hardNavigate(event: React.MouseEvent<HTMLAnchorElement>, href: string) {
  if (
    event.button !== 0 ||
    event.metaKey ||
    event.ctrlKey ||
    event.shiftKey ||
    event.altKey
  ) {
    return;
  }
  event.preventDefault();
  window.location.assign(href);
}

function Brand() {
  return (
    <Link
      className="sap-brand"
      href="/"
      aria-label="GODFIN home"
      onClick={(event) => hardNavigate(event, "/")}
    >
      <Image src="/dial.webp" alt="" width={38} height={38} unoptimized />
      <span aria-hidden="true">
        GOD<span className="sap-brand-fin">FIN</span>
      </span>
    </Link>
  );
}

function NavLinks({ currentView }: { currentView: PreviewView }) {
  return (
    <div className="sap-nav-group">
      <div className="sap-nav-label">Sarvam preview</div>
      {PREVIEW_NAV_ITEMS.map(({ view, label, href, icon: Icon }) => (
        <a
          aria-current={currentView === view ? "page" : undefined}
          className="sap-nav-item"
          href={href}
          key={view}
        >
          <Icon size={16} aria-hidden="true" />
          <span>{label}</span>
        </a>
      ))}
    </div>
  );
}

export default function SarvamIntegrationPreview({
  initialView,
  initialFlow = null,
}: {
  initialView: PreviewView;
  initialFlow?: PreviewFlow;
}) {
  const [view, setView] = useState<PreviewView>(initialView);

  const changeView = useCallback(
    (next: PreviewView, event?: React.MouseEvent<HTMLAnchorElement>) => {
      if (
        event &&
        (event.button !== 0 ||
          event.metaKey ||
          event.ctrlKey ||
          event.shiftKey ||
          event.altKey)
      ) {
        return;
      }
      event?.preventDefault();
      setView(next);
      const url = new URL(window.location.href);
      if (next === "debtors") url.searchParams.set("view", "debtors");
      else url.searchParams.delete("view");
      url.searchParams.delete("flow");
      window.history.replaceState(null, "", `${url.pathname}${url.search}${url.hash}`);
    },
    [],
  );

  return (
    <div className="sarvam-demo-root sarvam-integration-page">
      <div className="sap-shell">
        <a className="sap-skip" href="#top">Skip to preview content</a>

        <aside className="sap-rail" aria-label="GODFIN app navigation preview">
          <Brand />
          <nav className="sap-nav" aria-label="Sarvam preview sections">
            <NavLinks currentView={view} />
          </nav>
          <p className="sap-rail-foot">
            Sarvam preview
            <span>Planned release · not yet in the app</span>
          </p>
        </aside>

        <div className="sap-main-wrap">
          <div className="sap-mobilebar">
            <Brand />
            <details className="sap-mobile-menu">
              <summary aria-label="Open navigation menu">
                <span className="sap-menu-lines" aria-hidden="true"><i/><i/><i/></span>
              </summary>
              <nav aria-label="Mobile Sarvam preview sections">
                <NavLinks currentView={view} />
              </nav>
            </details>
          </div>

          <div className="sap-main">
            <div
              className="sap-disclosure"
              role="note"
              aria-label="Preview disclosure"
            >
              <span className="sap-disclosure-icon" aria-hidden="true">
                <Info size={18} />
              </span>
              <div className="sap-disclosure-copy">
                <strong>New features preview · planned release</strong>
                <p>
                  These Sarvam features are not yet integrated in the GODFIN app.
                  They are planned for a future release. This preview uses the
                  built-in example ledger in your browser.
                </p>
              </div>
              <Link className="sap-disclosure-link" href="/sarvam-demo">
                Read more about the integrations <ArrowRight size={15} aria-hidden="true" />
              </Link>
            </div>

            <div className="sap-page-head">
              <div>
                <p className="sap-section-kicker">INSIGHTS</p>
                <h1>Net Worth</h1>
                <p>Assets and liabilities in your vault</p>
              </div>
              <span className="sap-preview-pill">
                <Sparkles size={14} aria-hidden="true" /> Sarvam preview
              </span>
            </div>

            <nav className="sap-networth-tabs" aria-label="Net Worth sections">
              <Link
                href="/sarvam-integration?view=debtors"
                aria-current={view === "debtors" ? "page" : undefined}
                onClick={(event) => changeView("debtors", event)}
              >
                <Users size={15} aria-hidden="true" /> Debtors
              </Link>
              <Link
                href="/sarvam-integration"
                aria-current={view === "invoices" ? "page" : undefined}
                onClick={(event) => changeView("invoices", event)}
              >
                <ReceiptText size={15} aria-hidden="true" /> Invoice library
              </Link>
            </nav>

            <div className="sap-preview-note">
              <span className="sap-preview-dot" aria-hidden="true" />
              <p>
                <strong>Try the planned workflow:</strong> read the featured bill with
                Document AI, transcribe a payment note with Saaras v4, record or undo
                a partial payment, then hear a translated portfolio summary. Switch
                between the invoice library and debtor balances from the preview
                navigation.
              </p>
            </div>

            <div className="sap-embed">
              <SarvamDemo
                initialFlow={initialFlow}
                surface="app"
                tab={view}
                onTabChange={(next: PreviewView) => changeView(next)}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
