"use client";

import {
  AlertCircle,
  ArrowLeftRight,
  ArrowRight,
  BookOpen,
  Bot,
  CalendarDays,
  ChartNoAxesCombined,
  CreditCard,
  DollarSign,
  FileText,
  Info,
  LayoutDashboard,
  ReceiptText,
  Scale,
  Settings,
  Shield,
  Sparkles,
  Target,
  Upload,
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

type NavItem = {
  label: string;
  href: string;
  icon: LucideIcon;
  current?: boolean;
};

const NAV_GROUPS: Array<{ label: string; items: NavItem[] }> = [
  {
    label: "Daily",
    items: [
      { label: "Dashboard", href: "https://godfin.dev/demo-app/index.html", icon: LayoutDashboard },
      { label: "Transactions", href: "https://godfin.dev/demo-app/transactions", icon: ArrowLeftRight },
      { label: "Review", href: "https://godfin.dev/demo-app/review", icon: AlertCircle },
      { label: "Upload", href: "https://godfin.dev/demo-app/upload", icon: Upload },
    ],
  },
  {
    label: "Plan",
    items: [
      { label: "Budget", href: "https://godfin.dev/demo-app/budget", icon: Target },
      { label: "Subscriptions", href: "https://godfin.dev/demo-app/subscriptions", icon: CreditCard },
      { label: "Income", href: "https://godfin.dev/demo-app/income", icon: DollarSign },
      { label: "Outlook", href: "https://godfin.dev/demo-app/outlook", icon: ChartNoAxesCombined },
    ],
  },
  {
    label: "Insights",
    items: [
      { label: "Reports", href: "https://godfin.dev/demo-app/reports", icon: FileText },
      { label: "Cash Flow", href: "https://godfin.dev/demo-app/cash-flow", icon: CalendarDays },
      { label: "Net Worth", href: "/sarvam-integration", icon: Scale, current: true },
      { label: "Behavior Insights", href: "https://godfin.dev/demo-app/behavior-insights", icon: Sparkles },
      { label: "Advisor", href: "https://godfin.dev/demo-app/advisor", icon: Bot },
      { label: "Learn", href: "https://godfin.dev/demo-app/learn", icon: BookOpen },
    ],
  },
];

const SYSTEM_NAV: NavItem[] = [
  { label: "Settings", href: "https://godfin.dev/demo-app/settings", icon: Settings },
  { label: "Audit", href: "https://godfin.dev/demo-app/audit", icon: Shield },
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

function NavLinks({ includeSystem = false }: { includeSystem?: boolean }) {
  return (
    <>
      {NAV_GROUPS.map((group) => (
        <div className="sap-nav-group" key={group.label}>
          <div className="sap-nav-label">{group.label}</div>
          {group.items.map(({ label, href, icon: Icon, current }) => (
            current ? (
              <Link
                className="sap-nav-item"
                href={href}
                key={label}
                aria-current="page"
              >
                <Icon size={16} aria-hidden="true" />
                <span>{label}</span>
              </Link>
            ) : (
              <a className="sap-nav-item" href={href} key={label}>
                <Icon size={16} aria-hidden="true" />
                <span>{label}</span>
              </a>
            )
          ))}
        </div>
      ))}
      {includeSystem ? (
        <div className="sap-nav-group">
          <div className="sap-nav-label">System</div>
          {SYSTEM_NAV.map(({ label, href, icon: Icon }) => (
            <a className="sap-nav-item" href={href} key={label}>
              <Icon size={16} aria-hidden="true" />
              <span>{label}</span>
            </a>
          ))}
        </div>
      ) : null}
    </>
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
          <nav className="sap-nav" aria-label="GODFIN app sections">
            <NavLinks />
          </nav>
          <nav className="sap-system-nav" aria-label="GODFIN system sections">
            {SYSTEM_NAV.map(({ label, href, icon: Icon }) => (
              <a className="sap-nav-item" href={href} key={label}>
                <Icon size={16} aria-hidden="true" />
                <span>{label}</span>
              </a>
            ))}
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
              <nav aria-label="Mobile GODFIN app sections">
                <NavLinks includeSystem />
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
              <a className="sap-disclosure-link" href="https://godfin.dev/demo">
                Open unchanged app demo <ArrowRight size={15} aria-hidden="true" />
              </a>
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
              <a href="https://godfin.dev/demo-app/net-worth">
                <Scale size={15} aria-hidden="true" /> Overview
              </a>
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
                a partial payment, then hear a translated portfolio summary. Other
                sidebar destinations open the existing app demo.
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
