/* eslint-disable @typescript-eslint/ban-ts-comment */
// @ts-nocheck
"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { api, resetDemoLedger } from "./browserLedgerApi";
import {
  DebtorDialog,
  InvoiceDialog,
  PaymentDialog,
  ScanDialog,
  SourceDialog,
  VoicePaymentDialog,
} from "./Dialogs";
import {
  AudioPlayer,
  Icon,
  LanguageSelect,
  Notice,
  Spinner,
  StatusPill,
} from "./ui";
import { dateLabel, LANGUAGES, money } from "./lib/format";
import { localISODate } from "./lib/invoiceVoice";
import { buildSampleLedger } from "./lib/sampleLedger";

function languageLabel(code) {
  const match = LANGUAGES.find(([value]) => value === code);
  return match ? match[1].split(" · ").pop() : code;
}

function initials(name) {
  return String(name || "?")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
}

type SarvamAppProps = {
  surface?: "standalone" | "app";
  tab?: "invoices" | "debtors";
  onTabChange?: (next: "invoices" | "debtors") => void;
  initialFlow?: "scan" | "voice" | "narrate" | "summary" | null;
};

export default function App({ surface = "standalone", tab: externalTab, onTabChange, initialFlow = null }: SarvamAppProps = {}) {
  const today = localISODate();
  const [invoices, setInvoices] = useState([]);
  const [invoiceSummary, setInvoiceSummary] = useState(null);
  const [debtors, setDebtors] = useState([]);
  const [debtorSummary, setDebtorSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [internalTab, setInternalTab] = useState("invoices");
  const tab = surface === "app" ? (externalTab === "debtors" ? "debtors" : "invoices") : internalTab;
  const setTab = useCallback((next) => {
    const value = next === "debtors" ? "debtors" : "invoices";
    if (surface === "app") onTabChange?.(value);
    else setInternalTab(value);
  }, [onTabChange, surface]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [debtorFilter, setDebtorFilter] = useState("");
  const [dialog, setDialog] = useState(null);
  const [narrationLanguage, setNarrationLanguage] = useState("en-IN");
  const [narration, setNarration] = useState(null);
  const [narrationBusy, setNarrationBusy] = useState(false);
  const [sourceView, setSourceView] = useState(null);
  const [sampleLoading, setSampleLoading] = useState(false);
  const [toast, setToast] = useState(null);
  const narrationRef = useRef(null);
  const narratorControlsRef = useRef(null);
  const workspaceRef = useRef(null);
  const initialFlowHandled = useRef(false);
  const lastInitialFlow = useRef(null);

  const notify = useCallback((message, tone = "success") => {
    setToast({ id: Date.now() + Math.random(), message, tone });
  }, []);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(null), 4800);
    return () => clearTimeout(timer);
  }, [toast]);

  const refreshAll = useCallback(async () => {
    const [invoiceResult, debtorResult] = await Promise.all([
      api.invoices(),
      api.debtors(),
    ]);
    setInvoices(invoiceResult.invoices || []);
    setInvoiceSummary(invoiceResult.summary || null);
    setDebtors(debtorResult.debtors || []);
    setDebtorSummary(debtorResult.summary || null);
  }, []);

  const load = useCallback(async () => {
    setLoadError("");
    setLoading(true);
    try {
      await refreshAll();
    } catch (err) {
      setLoadError(err?.message || "Could not load your ledger.");
    } finally {
      setLoading(false);
    }
  }, [refreshAll]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (narration) {
      narrationRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  }, [narration]);

  useEffect(() => {
    return () => {
      if (sourceView?.url) URL.revokeObjectURL(sourceView.url);
    };
  }, [sourceView]);

  async function manualRefresh() {
    setRefreshing(true);
    setLoadError("");
    try {
      await refreshAll();
      notify("Ledger refreshed.");
    } catch (err) {
      setLoadError(err?.message || "Could not load your ledger.");
      notify(err?.message || "Refresh failed.", "error");
    } finally {
      setRefreshing(false);
    }
  }

  function afterDebtorSaved() {
    setDialog(null);
    refreshAll()
      .then(() => notify("Debtor saved."))
      .catch((err) => notify(err?.message || "Refresh failed.", "error"));
  }

  function afterInvoiceSaved(saved, meta = {}) {
    setDialog(null);
    setTab("invoices");
    refreshAll()
      .then(() => {
        if (meta.sourceStatus === "completed") {
          notify("Invoice saved with its source preview and Document AI citations.");
        } else if (meta.fileName) {
          notify("Invoice saved with its source preview.");
        } else {
          notify("Invoice saved.");
        }
      })
      .catch((err) => notify(err?.message || "Refresh failed.", "error"));
  }

  function afterPaymentSaved(result) {
    setDialog(null);
    refreshAll()
      .then(() => {
        const amount = result?.payment?.amount_minor;
        notify(
          amount
            ? "Payment of " + money(amount, result?.invoice?.currency || "INR") + " recorded."
            : "Payment recorded.",
        );
      })
      .catch((err) => notify(err?.message || "Refresh failed.", "error"));
  }

  async function handleDeleteInvoice(invoice) {
    if (!window.confirm("Delete " + (invoice.invoice_number || "this invoice") + "? It will leave the active ledger.")) return;
    try {
      await api.deleteInvoice(invoice.id);
      await refreshAll();
      notify("Invoice deleted.");
    } catch (err) {
      notify(err?.message || "The invoice could not be deleted.", "error");
    }
  }

  async function handleUndoPayment(invoice, payment) {
    if (!window.confirm("Undo this payment of " + money(payment.amount_minor, invoice.currency) + "?")) return;
    try {
      await api.deletePayment(invoice.id, payment.id);
      await refreshAll();
      notify("Payment undone.");
    } catch (err) {
      notify(err?.message || "The payment could not be undone.", "error");
    }
  }

  async function handleArchiveDebtor(debtor) {
    if (!window.confirm("Archive " + debtor.name + "? Their paid invoice history stays in the ledger.")) return;
    try {
      await api.archiveDebtor(debtor.id);
      await refreshAll();
      notify(debtor.name + " archived.");
    } catch (err) {
      notify(err?.message || "The debtor could not be archived.", "error");
    }
  }

  async function openSource(invoice) {
    try {
      const blob = await api.invoiceSource(invoice.id);
      const url = URL.createObjectURL(blob);
      setSourceView({
        invoice,
        url,
        mime: invoice.source?.mime_type || blob.type || "application/octet-stream",
      });
    } catch (err) {
      notify(err?.message || "The source document could not be opened.", "error");
    }
  }

  async function loadSampleLedger() {
    setSampleLoading(true);
    try {
      const entries = buildSampleLedger(today);
      for (const entry of entries) {
        const debtor = await api.createDebtor(entry.debtor);
        for (const invoiceData of entry.invoices) {
          const { payments = [], ...invoicePayload } = invoiceData;
          const saved = await api.createInvoice({ ...invoicePayload, debtor_id: debtor.id });
          for (let index = 0; index < payments.length; index += 1) {
            const payment = payments[index];
            await api.createPayment(
              saved.id,
              {
                amount_minor: Math.round(payment.amount * 100),
                paid_on: payment.paid_on,
                method: payment.method,
                note: payment.note,
              },
              "sample-" + today + "-" + saved.id.slice(0, 8) + "-" + index,
            );
          }
        }
      }
      await refreshAll();
      setTab("invoices");
      notify("Example ledger loaded · 3 debtors, 3 invoices.");
    } catch (err) {
      await refreshAll().catch(() => {});
      notify(err?.message || "The example ledger could not be loaded.", "error");
    } finally {
      setSampleLoading(false);
    }
  }

  async function handleResetDemo() {
    if (!window.confirm("Reset the ledger to its three example debtors and invoices?")) return;
    try {
      resetDemoLedger();
      setNarration(null);
      setSearch("");
      setStatusFilter("all");
      setDebtorFilter("");
      await refreshAll();
      setTab("invoices");
      notify("Example ledger reset.");
    } catch (err) {
      notify(err?.message || "The ledger could not be reset.", "error");
    }
  }

  async function narrateSummary(language = narrationLanguage) {
    setNarrationBusy(true);
    try {
      const result = await api.narrateSummary(language);
      setNarration({ ...result, scope: "summary", title: "Portfolio summary", play_id: Date.now() });
    } catch (err) {
      notify(err?.message || "The portfolio narration could not be created.", "error");
    } finally {
      setNarrationBusy(false);
    }
  }

  async function narrateDebtor(debtor, language = narrationLanguage) {
    setNarrationBusy(true);
    try {
      const result = await api.narrateDebtor(debtor.id, language);
      setNarration({ ...result, scope: "debtor", title: debtor.name + " · balance summary", play_id: Date.now() });
    } catch (err) {
      notify(err?.message || "The balance narration could not be created.", "error");
    } finally {
      setNarrationBusy(false);
    }
  }

  function jumpToNarrator() {
    narratorControlsRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    narratorControlsRef.current?.querySelector("select")?.focus();
  }

  function jumpToEdge() {
    document.getElementById("sarvam-edge")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  useEffect(() => {
    if (!narration?.device_speech?.text || typeof window === "undefined" || !("speechSynthesis" in window)) return;
    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(narration.device_speech.text);
      utterance.lang = narration.device_speech.lang || "en-IN";
      window.speechSynthesis.speak(utterance);
    } catch {
      // Text narration remains available if the browser cannot speak.
    }
  }, [narration]);

  useEffect(() => {
    return () => {
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        try {
          window.speechSynthesis.cancel();
        } catch {
          // Ignore browser speech cleanup errors.
        }
      }
    };
  }, []);

  useEffect(() => {
    if (initialFlow !== lastInitialFlow.current) {
      lastInitialFlow.current = initialFlow;
      initialFlowHandled.current = false;
    }
  }, [initialFlow]);

  useEffect(() => {
    if (loading || !initialFlow || initialFlowHandled.current) return;
    initialFlowHandled.current = true;
    if (initialFlow === "scan") {
      setDialog({ type: "scan" });
      return;
    }
    if (initialFlow === "voice") {
      setDialog({ type: "voice" });
      return;
    }
    setTab("invoices");
    if (initialFlow === "summary") {
      narrateSummary("en-IN");
      return;
    }
    if (initialFlow === "narrate") {
      window.requestAnimationFrame(() => jumpToNarrator());
    }
    // The flow is intentionally handled once per navigation; state callbacks are stable enough for this one-shot action.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading, initialFlow]);

  function showDebtorInvoices(debtor) {
    setDebtorFilter(debtor.id);
    setTab("invoices");
    setSearch("");
    setStatusFilter("all");
    workspaceRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  const filteredInvoices = useMemo(() => {
    const query = search.trim().toLowerCase();
    return invoices.filter((invoice) => {
      if (debtorFilter && invoice.debtor_id !== debtorFilter) return false;
      if (statusFilter !== "all" && invoice.status !== statusFilter) return false;
      if (!query) return true;
      return [invoice.counterparty_name, invoice.invoice_number, invoice.debtor?.name, invoice.category]
        .filter(Boolean)
        .join(" ")
        .toLowerCase()
        .includes(query);
    });
  }, [debtorFilter, invoices, search, statusFilter]);

  const filteredDebtors = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return debtors;
    return debtors.filter((debtor) =>
      [debtor.name, debtor.contact, debtor.notes].filter(Boolean).join(" ").toLowerCase().includes(query),
    );
  }, [debtors, search]);

  const selectedDebtor = debtors.find((debtor) => debtor.id === debtorFilter);
  const summary = invoiceSummary || {
    invoice_count: 0,
    open_invoice_count: 0,
    total_minor: 0,
    paid_minor: 0,
    outstanding_minor: 0,
    overdue_minor: 0,
  };
  const emptyLedger = !loading && invoices.length === 0 && debtors.length === 0;

  return (
    <div className={"app-frame" + (surface === "app" ? " surface-app" : "")}>
      <main className="shell app-main" id="top">
        <section className="hero">
          <div className="hero-copy">
            <p className="eyebrow">GODFIN × SARVAM · BUILT IN INDIA, FOR INDIA</p>
            <h1>A new year money resolution, built in India.</h1>
            <p className="hero-lead">
              GODFIN and Sarvam share an India-first mission: give every Indian household tools to
              understand, manage and save their money. As the new year begins, most resolutions come
              back to saving more and worrying less. GODFIN turns that resolve into a private money
              plan you can keep, and Sarvam makes it speak, listen and understand India’s languages.
              Together, we are building for Track 03 — Save More Money.
            </p>
            <div className="hero-actions">
              {surface === "standalone" ? (
                <Link className="button primary large" href="/sarvam-integration?view=invoices&flow=scan">
                  <Icon name="scan" size={18} /> Scan a bill
                </Link>
              ) : (
                <button className="button primary large" onClick={() => setDialog({ type: "scan" })} type="button">
                  <Icon name="scan" size={18} /> Scan a bill
                </button>
              )}
              {surface === "standalone" ? (
                <a
                  className="button secondary large"
                  href="https://github.com/oculusrex14/godfin-sarvam"
                  target="_blank"
                  rel="noreferrer"
                >
                  GitHub repository <span aria-hidden="true">↗</span>
                </a>
              ) : null}
              {emptyLedger ? (
                <button className="text-button" disabled={sampleLoading} onClick={loadSampleLedger} type="button">
                  {sampleLoading ? "Loading example…" : "Load example ledger"}
                </button>
              ) : null}
            </div>
            <div className="trust-line">
              <span><Icon name="lock" size={15} /> Local-first ledger</span>
              <span><Icon name="check" size={15} /> Consent before cloud</span>
              <span><Icon name="sparkles" size={15} /> 23 languages in · 11 voices out</span>
            </div>
          </div>
          <aside className="hero-note" aria-label="Sarvam Edge on-device integration">
            <span className="eyebrow">SARVAM EDGE · ON-DEVICE</span>
            <h2>The Edge integration we are most eager to build.</h2>
            <p>
              Sarvam Edge is the on-device integration we are most interested in bringing into
              GODFIN. See below for how it would fit and why it matters for private, local-first
              money management.
            </p>
            <button className="inline-link" onClick={jumpToEdge} type="button">
              See how Edge fits <Icon name="arrow" size={15} />
            </button>
          </aside>
        </section>

        <section aria-labelledby="integrations-heading" className="integrations-section">
          <div className="section-heading">
            <div>
              <p className="eyebrow">GODFIN × SARVAM · FOUR CAPABILITIES</p>
              <h2 id="integrations-heading">Built for the job. Made better with Sarvam.</h2>
            </div>
          </div>
          <div className="integration-grid">
            <article className="integration-card">
              <div className="integration-icon"><Icon name="scan" /></div>
              <p className="eyebrow">01 · DOCUMENT AI EXTRACT</p>
              <h3>Bills become reviewed invoices.</h3>
              <p className="card-godfin"><strong>GODFIN</strong> Keeps every bill, invoice and payment in one private ledger, so you always know who owes you and what is overdue. Every field stays editable before it reaches the ledger.</p>
              <p className="card-sarvam"><strong>Sarvam</strong> Document AI reads the uploaded bill and returns structured amounts, dates, line items and page citations. It turns a bill image into a reviewable invoice draft, with nothing saved automatically.</p>
              {surface === "standalone" ? (
                <Link className="card-action" href="/sarvam-integration?view=invoices&flow=scan">
                  Scan the featured bill <Icon name="arrow" size={15} />
                </Link>
              ) : (
                <button className="card-action" onClick={() => setDialog({ type: "scan" })} type="button">
                  Scan the featured bill <Icon name="arrow" size={15} />
                </button>
              )}
            </article>
            <article className="integration-card">
              <div className="integration-icon"><Icon name="mic" /></div>
              <p className="eyebrow">02 · SAARAS V4 SPEECH TO TEXT</p>
              <h3>Speak a payment. Review a draft.</h3>
              <p className="card-godfin"><strong>GODFIN</strong> Ties every payment to the right invoice, checks the amount in integer paise and blocks overpayments. A quick voice note becomes a structured payment draft without losing control of the entry.</p>
              <p className="card-sarvam"><strong>Sarvam</strong> Saaras v4 transcribes speech across 23 languages, covering 22 Indian languages plus English, with automatic language detection and code-mixed output. GODFIN then extracts the amount and date hints for you to review.</p>
              {surface === "standalone" ? (
                <Link className="card-action" href="/sarvam-integration?view=invoices&flow=voice">
                  Transcribe a payment note <Icon name="arrow" size={15} />
                </Link>
              ) : (
                <button className="card-action" onClick={() => setDialog({ type: "voice" })} type="button">
                  Transcribe a payment note <Icon name="arrow" size={15} />
                </button>
              )}
            </article>
            <article className="integration-card">
              <div className="integration-icon"><Icon name="translate" /></div>
              <p className="eyebrow">03 · MAYURA TRANSLATE</p>
              <h3>Balances explained in your language.</h3>
              <p className="card-godfin"><strong>GODFIN</strong> Computes balances and payment history locally and turns them into a plain-language narration from a deterministic template. Every rupee, paisa and count is calculated before a word is translated.</p>
              <p className="card-sarvam"><strong>Sarvam</strong> Mayura translates only that template across 11 languages, English plus 10 Indian languages, including natural conversational styles. GODFIN inserts the local figures afterwards and verifies that every number survived translation.</p>
              {surface === "standalone" ? (
                <Link className="card-action" href="/sarvam-integration?view=invoices&flow=narrate">
                  Try a narration <Icon name="arrow" size={15} />
                </Link>
              ) : (
                <button className="card-action" onClick={jumpToNarrator} type="button">
                  Try a narration <Icon name="arrow" size={15} />
                </button>
              )}
            </article>
            <article className="integration-card">
              <div className="integration-icon"><Icon name="volume" /></div>
              <p className="eyebrow">04 · BULBUL V4 FLASH TEXT TO SPEECH</p>
              <h3>Your money, easier to hear and act on.</h3>
              <p className="card-godfin"><strong>GODFIN</strong> Turns dense rows and balances into a summary you can listen to while cooking, commuting or resting your eyes. It supports low-vision, low-literacy and limited-English users without hiding the numbers.</p>
              <p className="card-sarvam"><strong>Sarvam</strong> Bulbul v4 Flash reads the verified narration in natural voices across 11 languages. Every summary keeps a readable text alternative and replayable audio inside GODFIN.</p>
              {surface === "standalone" ? (
                <Link className="card-action" href="/sarvam-integration?view=invoices&flow=summary">
                  Hear portfolio summary <Icon name="arrow" size={15} />
                </Link>
              ) : (
                <button className="card-action" onClick={() => narrateSummary("en-IN")} type="button">
                  Hear portfolio summary <Icon name="arrow" size={15} />
                </button>
              )}
            </article>
          </div>
        </section>

        <section className="voice-pipeline" aria-labelledby="voice-heading">
          <div className="voice-pipeline-head">
            <div>
              <p className="eyebrow">ACCESSIBILITY &amp; CONVENIENCE · SARVAM VOICE STACK</p>
              <h2 id="voice-heading">A full Indic voice loop, with GODFIN in the middle.</h2>
            </div>
            <p className="voice-pipeline-lead">
              Saaras v4 understands 23 languages, Mayura translates and Bulbul v4 Flash speaks 11.
              GODFIN connects them to your local ledger so money can be heard, spoken and understood
              without losing numerical accuracy.
            </p>
          </div>
          <div className="voice-flow" role="list" aria-label="GODFIN and Sarvam voice pipeline">
            <article className="voice-flow-step" role="listitem">
              <span className="flow-number">01</span>
              <strong>Saaras v4</strong>
              <span className="flow-role">Understands speech</span>
              <p>23 languages · 22 Indian languages plus English · transcribe, translate or code-mix.</p>
            </article>
            <span className="flow-arrow" aria-hidden="true">→</span>
            <article className="voice-flow-step" role="listitem">
              <span className="flow-number">02</span>
              <strong>GODFIN core</strong>
              <span className="flow-role">Keeps the truth</span>
              <p>Local ledger · integer paise · consent gate · editable drafts · numeric verification.</p>
            </article>
            <span className="flow-arrow" aria-hidden="true">→</span>
            <article className="voice-flow-step" role="listitem">
              <span className="flow-number">03</span>
              <strong>Mayura</strong>
              <span className="flow-role">Translates meaning</span>
              <p>11 languages · translates narration templates, never your numbers.</p>
            </article>
            <span className="flow-arrow" aria-hidden="true">→</span>
            <article className="voice-flow-step" role="listitem">
              <span className="flow-number">04</span>
              <strong>Bulbul v4 Flash</strong>
              <span className="flow-role">Speaks it back</span>
              <p>11 languages · natural spoken summaries with a readable text alternative.</p>
            </article>
          </div>
          <div className="voice-details">
            <article>
              <h3>Full coverage, with a clear fallback</h3>
              <p>Saaras v4 covers 23 languages while Mayura and Bulbul cover English plus 10 Indian languages. If someone speaks a language outside the voice-output set, GODFIN keeps the editable transcript and readable text, and falls back to Hindi or English for spoken playback. Odia is normalised to <span className="mono">od-IN</span> in REST calls, and long narrations are chunked to Mayura’s 1,000-character limit sentence by sentence.</p>
            </article>
            <article>
              <h3>Why GODFIN sits in between</h3>
              <ul>
                <li><strong>Numbers are computed locally.</strong> Mayura translates the template; GODFIN places and verifies every rupee, paisa and count afterwards.</li>
                <li><strong>Nothing acts without review.</strong> Transcripts, invoices and payment drafts stay editable; a person approves every ledger change.</li>
                <li><strong>Cloud is consented.</strong> Voice and document features that use Sarvam’s hosted APIs show a clear cloud consent step before sending anything.</li>
              </ul>
            </article>
            <article>
              <h3>Accessibility &amp; convenience this unlocks</h3>
              <ul>
                <li><strong>Hear any balance.</strong> Portfolio and debtor summaries in 11 languages, with text and replayable audio.</li>
                <li><strong>Speak instead of typing.</strong> Payment notes in 23 languages become editable drafts with amount and date hints.</li>
                <li><strong>Plain-language money.</strong> Colloquial translation makes overdue notices, payouts and reminders easier to understand.</li>
                <li><strong>Built for more people.</strong> Text alternatives for every narration, keyboard controls, editable transcripts and large tap targets support low-vision, low-literacy and motor-accessibility needs.</li>
              </ul>
            </article>
          </div>
        </section>

        <section className="summary-panel" aria-labelledby="summary-heading">
          <div className="section-heading summary-heading">
            <div>
              <p className="eyebrow">YOUR LEDGER · INTEGER PAISE</p>
              <h2 id="summary-heading">Your money at a glance</h2>
            </div>
            <button aria-label="Refresh ledger" className="icon-button refresh-button" disabled={refreshing} onClick={manualRefresh} title="Refresh ledger" type="button">
              <Icon className={refreshing ? "spin" : ""} name="refresh" />
            </button>
          </div>
          <div className="metric-grid">
            <article className="metric">
              <span>Outstanding</span>
              <strong>{money(summary.outstanding_minor)}</strong>
              <small>Owed to you across open invoices</small>
            </article>
            <article className="metric metric-warn">
              <span>Overdue</span>
              <strong>{money(summary.overdue_minor)}</strong>
              <small>Open balances past their due date</small>
            </article>
            <article className="metric metric-good">
              <span>Collected</span>
              <strong>{money(summary.paid_minor)}</strong>
              <small>Payments recorded against invoices</small>
            </article>
            <article className="metric">
              <span>Open invoices</span>
              <strong>{summary.open_invoice_count}</strong>
              <small>{debtorSummary?.debtor_count || debtors.length} active debtor{debtors.length === 1 ? "" : "s"} · {summary.invoice_count} total</small>
            </article>
          </div>

          <div className="narrator" ref={narratorControlsRef}>
            <div className="narrator-copy">
              <div className="narrator-title">
                <span className="narrator-icon"><Icon name="volume" size={20} /></span>
                <div>
                  <strong>Hear your portfolio summary</strong>
                  <span>Mayura translates the template → GODFIN checks numbers → Bulbul v4 Flash speaks.</span>
                </div>
              </div>
            </div>
            <div className="narrator-controls">
              <label className="sr-only" htmlFor="narration-language">Narration language</label>
              <LanguageSelect id="narration-language" onChange={setNarrationLanguage} value={narrationLanguage} />
              <button className="button primary" disabled={narrationBusy} onClick={() => narrateSummary()} type="button">
                {narrationBusy ? <Spinner label="Creating audio…" /> : <><Icon name="volume" size={16} /> Hear summary · {languageLabel(narrationLanguage)}</>}
              </button>
            </div>
          </div>

          {narration ? (
            <div className="narration-result" ref={narrationRef} aria-live="polite">
              <div className="narration-result-head">
                <div>
                  <p className="eyebrow">SPOKEN SUMMARY</p>
                  <h3>{narration.title}</h3>
                </div>
                <div className="narration-badges">
                  {narration.translation_applied ? (
                    <span className="chip chip-accent"><Icon name="translate" size={13} /> Mayura → {languageLabel(narration.language_code)}</span>
                  ) : null}
                  {narration.voice_available ? (
                    <span className="chip"><Icon name="volume" size={13} /> Bulbul v4 Flash</span>
                  ) : narration.device_speech ? (
                    <span className="chip"><Icon name="volume" size={13} /> Device voice</span>
                  ) : null}
                  <button aria-label="Dismiss narration" className="icon-button subtle" onClick={() => setNarration(null)} type="button">
                    <Icon name="x" size={16} />
                  </button>
                </div>
              </div>
              {narration.translation_error ? <Notice tone="error">{narration.translation_error}</Notice> : null}
              {!narration.voice_available && narration.message ? <Notice tone="info">{narration.message}</Notice> : null}
              {narration.audio_error ? <Notice tone="error">Audio unavailable: {narration.audio_error}</Notice> : null}
              <div className="narration-texts">
                <div>
                  <span className="eyebrow">ENGLISH SOURCE</span>
                  <p dir="auto">{narration.text}</p>
                </div>
                {narration.translation_applied && narration.translated_text ? (
                  <div>
                    <span className="eyebrow">TRANSLATED BY MAYURA</span>
                    <p dir="auto">{narration.translated_text}</p>
                  </div>
                ) : null}
              </div>
              {narration.audio_error ? (
                <p className="form-hint">Spoken text requested in {languageLabel(narration.requested_language_code || narration.language_code)}: {narration.spoken_text}</p>
              ) : null}
              <AudioPlayer
                audioBase64={narration.audio_base64}
                audioUrl={narration.audio_url}
                autoPlay={Boolean(narration.voice_available)}
                mime={narration.mime_type}
                playId={narration.play_id || 0}
              />
              {narration.voice_available ? (
                <p className="form-hint">
                  Spoken with {narration.model} · speaker {narration.speaker} · {languageLabel(narration.language_code)}. Financial arithmetic stayed local.
                </p>
              ) : null}
            </div>
          ) : null}
        </section>

        <section className="workspace" ref={workspaceRef} aria-labelledby="workspace-heading">
          <div className="workspace-head">
            <div>
              <p className="eyebrow">YOUR LEDGER</p>
              <h2 id="workspace-heading">Invoices and debtors</h2>
            </div>
            <div className="workspace-actions">
              <button className="button secondary small" onClick={() => setDialog({ type: "scan" })} type="button">
                <Icon name="scan" size={15} /> Scan bill
              </button>
              {tab === "invoices" ? (
                <button className="button primary small" onClick={() => setDialog({ type: "invoice" })} type="button">
                  <Icon name="plus" size={15} /> New invoice
                </button>
              ) : (
                <button className="button primary small" onClick={() => setDialog({ type: "debtor" })} type="button">
                  <Icon name="plus" size={15} /> Add debtor
                </button>
              )}
              <button className="button ghost small" onClick={handleResetDemo} type="button">
                <Icon name="refresh" size={15} /> Reset example
              </button>
            </div>
          </div>

          <div className="workspace-bar">
            <div className="tabs" role="tablist" aria-label="Ledger views">
              <button aria-selected={tab === "invoices"} className={tab === "invoices" ? "active" : ""} onClick={() => { setTab("invoices"); setSearch(""); }} role="tab" type="button">
                <Icon name="file" size={16} /> Invoices <span>{invoices.length}</span>
              </button>
              <button aria-selected={tab === "debtors"} className={tab === "debtors" ? "active" : ""} onClick={() => { setTab("debtors"); setSearch(""); setDebtorFilter(""); }} role="tab" type="button">
                <Icon name="users" size={16} /> Debtors <span>{debtors.length}</span>
              </button>
            </div>
            <div className="workspace-filters">
              <label className="search-box">
                <Icon name="eye" size={16} />
                <span className="sr-only">Search {tab}</span>
                <input
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder={tab === "invoices" ? "Search invoices or debtors" : "Search debtors"}
                  value={search}
                />
              </label>
              {tab === "invoices" ? (
                <label className="filter-select">
                  <span className="sr-only">Filter invoices by status</span>
                  <select onChange={(event) => setStatusFilter(event.target.value)} value={statusFilter}>
                    <option value="all">All statuses</option>
                    <option value="unpaid">Unpaid</option>
                    <option value="partial">Part paid</option>
                    <option value="overdue">Overdue</option>
                    <option value="paid">Paid</option>
                  </select>
                </label>
              ) : null}
            </div>
          </div>

          {debtorFilter && tab === "invoices" ? (
            <div className="active-filter">
              Showing invoices for <strong>{selectedDebtor?.name || "selected debtor"}</strong>
              <button className="inline-link" onClick={() => setDebtorFilter("")} type="button">Show all invoices</button>
            </div>
          ) : null}

          {loadError ? (
            <div className="empty-panel">
              <Notice tone="error">{loadError}</Notice>
              <button className="button primary" onClick={load} type="button">Retry connection</button>
            </div>
          ) : loading ? (
            <div className="empty-panel"><Spinner label="Loading your ledger…" /></div>
          ) : emptyLedger ? (
            <div className="empty-panel empty-welcome">
              <div className="empty-icon"><Icon name="wallet" size={26} /></div>
              <h3>Start with the example ledger</h3>
              <p>Load three example debtors and invoices, then scan the featured bill, record a payment and hear the summary. Or add your own records.</p>
              <div className="empty-actions">
                <button className="button primary" disabled={sampleLoading} onClick={loadSampleLedger} type="button">
                  {sampleLoading ? "Loading example…" : "Load example ledger"}
                </button>
                <button className="button secondary" onClick={() => setDialog({ type: "scan" })} type="button">
                  <Icon name="scan" size={16} /> Scan the featured bill
                </button>
              </div>
            </div>
          ) : tab === "invoices" ? (
            filteredInvoices.length ? (
              <div className="invoice-list">
                {filteredInvoices.map((invoice) => (
                  <InvoiceCard
                    invoice={invoice}
                    key={invoice.id}
                    onDelete={handleDeleteInvoice}
                    onEdit={(item) => setDialog({ type: "invoice", invoice: item })}
                    onPayment={(item) => setDialog({ type: "payment", invoice: item })}
                    onUndoPayment={handleUndoPayment}
                    onViewSource={openSource}
                    onVoice={(item) => setDialog({ type: "voice", initialInvoiceId: item.id })}
                  />
                ))}
              </div>
            ) : (
              <div className="empty-panel compact">
                <h3>No invoices match these filters</h3>
                <p>Clear the search or status filter to see the full ledger.</p>
                <button className="button ghost" onClick={() => { setSearch(""); setStatusFilter("all"); setDebtorFilter(""); }} type="button">Clear filters</button>
              </div>
            )
          ) : filteredDebtors.length ? (
            <div className="debtor-grid">
              {filteredDebtors.map((debtor) => (
                <DebtorCard
                  debtor={debtor}
                  key={debtor.id}
                  onArchive={handleArchiveDebtor}
                  onEdit={(item) => setDialog({ type: "debtor", debtor: item })}
                  onInvoice={(item) => setDialog({ type: "invoice", debtor: item })}
                  onNarrate={(item) => narrateDebtor(item)}
                  onViewInvoices={showDebtorInvoices}
                />
              ))}
            </div>
          ) : (
            <div className="empty-panel compact">
              <h3>No debtors match this search</h3>
              <button className="button ghost" onClick={() => setSearch("")} type="button">Clear search</button>
            </div>
          )}
        </section>

        <section className="privacy-band" aria-label="Privacy and trust boundaries">
          <div>
            <p className="eyebrow">PRIVACY BY CONSTRUCTION</p>
            <h2>Private by default. Cloud on your terms.</h2>
          </div>
          <div className="privacy-points">
            <article><span>01</span><strong>Bring your own Sarvam account</strong><p>Cloud capabilities are optional and BYOK. Users can connect their own Sarvam API key or account when they want them, and keys stay server-side and never reach the browser. GODFIN is not a subscription service today; any future cloud offering remains an ongoing consideration.</p></article>
            <article><span>02</span><strong>Explicit consent before cloud</strong><p>A bill, recording or narration template reaches Sarvam’s cloud servers only after you approve that step. Manual entry and your local ledger stay available.</p></article>
            <article><span>03</span><strong>Deterministic finance rules</strong><p>Integer-paise arithmetic, overpayment guards and narration number checks stay in deterministic application code. AI cannot move money.</p></article>
          </div>
        </section>

        <section className="edge-section" id="sarvam-edge" aria-labelledby="edge-heading">
          <div className="edge-head">
            <div>
              <p className="eyebrow">PRIVACY FIRST · SARVAM EDGE</p>
              <h2 id="edge-heading">Your money stays yours. Edge brings the intelligence home.</h2>
            </div>
            <p className="edge-lead">
              GODFIN is local-first: your ledger, invoices and payments live on your computer. That is
              why Sarvam Edge stands out to us. Edge is Sarvam’s on-device AI stack for Indian
              languages, and we have requested access to evaluate it for GODFIN’s desktop app.
            </p>
          </div>
          <div className="edge-grid">
            <article className="edge-card edge-card-wide">
              <span className="eyebrow">WHY EDGE FITS GODFIN</span>
              <h3>On-device AI changes where your financial data goes.</h3>
              <p>Sarvam Edge is built to run voice, transcription, translation, synthesis and document workflows locally on phones, PCs, vehicles and embedded devices. Its full speech stack fits under 1 GB: Saaras speech recognition (about 294 MB), Mayura translation (about 334 MB) and Bulbul speech synthesis (about 60 MB). Pre-validated variants target Qualcomm, NVIDIA, Intel and Apple Silicon, with over-the-air model updates.</p>
              <p>Sarvam has also demonstrated Vision OCR reading an Odia document fully offline on a MacBook Pro. For GODFIN, that points to a clear future: bill scans, payment voice notes and spoken summaries processed on the same computer that holds the ledger, without a per-query cloud call or an upload by default.</p>
            </article>
            <div className="edge-stats">
              <article><span>On-device speech stack</span><strong>Under 1 GB</strong><small>Saaras 294 MB · Mayura 334 MB · Bulbul 60 MB</small></article>
              <article><span>Hardware variants</span><strong>4 silicon families</strong><small>Qualcomm · NVIDIA · Intel · Apple Silicon</small></article>
              <article><span>Language reach</span><strong>22+ Indian languages</strong><small>Voice, translation and document workflows</small></article>
              <article className="edge-status"><span>Our request</span><strong>Access requested</strong><small>We have asked to evaluate Sarvam Edge for GODFIN’s desktop app.</small></article>
            </div>
          </div>
          <div className="edge-fit-grid">
            <article>
              <h3>How Edge would fit into GODFIN</h3>
              <ul>
                <li><strong>Read bills locally.</strong> Vision OCR reads a bill on-device; GODFIN still shows editable fields and page citations before saving.</li>
                <li><strong>Take payment notes offline.</strong> Saaras turns a spoken note into an editable payment draft without sending the recording away.</li>
                <li><strong>Speak and translate on the same laptop.</strong> Mayura and Bulbul would let GODFIN narrate balances in Indian languages entirely on-device.</li>
              </ul>
            </article>
            <article>
              <h3>What stays the same</h3>
              <p>The ledger stays deterministic and local. Integer-paise arithmetic, overpayment guards, numeric checks and human review do not change. Hosted Sarvam APIs remain an optional, consented fallback for devices or languages Edge does not cover, and manual entry always works.</p>
              <p className="edge-links">Edge access is request-based through Sarvam. Research from Sarvam’s public pages: <a href="https://www.sarvam.ai/products/edge" rel="noreferrer" target="_blank">Sarvam Edge product overview ↗</a> and <a href="https://www.sarvam.ai/blogs/sarvam-edge" rel="noreferrer" target="_blank">Announcing Sarvam Edge ↗</a>.</p>
            </article>
          </div>
        </section>
      </main>

      {toast ? (
        <div className={"toast toast-" + toast.tone} role={toast.tone === "error" ? "alert" : "status"}>
          <Icon name={toast.tone === "error" ? "alert" : "check"} size={17} />
          <span>{toast.message}</span>
          <button aria-label="Dismiss notification" className="icon-button subtle" onClick={() => setToast(null)} type="button"><Icon name="x" size={15} /></button>
        </div>
      ) : null}

      {dialog?.type === "debtor" ? <DebtorDialog debtor={dialog.debtor} onClose={() => setDialog(null)} onSaved={afterDebtorSaved} /> : null}
      {dialog?.type === "invoice" ? <InvoiceDialog debtor={dialog.debtor} debtors={debtors} invoice={dialog.invoice} onClose={() => setDialog(null)} onSaved={(saved) => afterInvoiceSaved(saved)} today={today} /> : null}
      {dialog?.type === "payment" ? <PaymentDialog invoice={dialog.invoice} onClose={() => setDialog(null)} onSaved={afterPaymentSaved} today={today} /> : null}
      {dialog?.type === "scan" ? <ScanDialog debtors={debtors} onClose={() => setDialog(null)} onInvoiceSaved={afterInvoiceSaved} today={today} /> : null}
      {dialog?.type === "voice" ? <VoicePaymentDialog initialInvoiceId={dialog.initialInvoiceId} invoices={invoices} onClose={() => setDialog(null)} onSaved={afterPaymentSaved} today={today} /> : null}
      {sourceView ? <SourceDialog invoice={sourceView.invoice} mime={sourceView.mime} onClose={() => setSourceView(null)} url={sourceView.url} /> : null}
    </div>
  );
}

function InvoiceCard({ invoice, onPayment, onVoice, onEdit, onDelete, onViewSource, onUndoPayment }) {
  const paidRatio = invoice.total_minor > 0 ? Math.min(100, Math.round((invoice.paid_minor * 100) / invoice.total_minor)) : 0;
  const dueText = invoice.status === "paid"
    ? "Settled in full"
    : !invoice.due_date
      ? "No due date set"
      : invoice.is_overdue
        ? "Overdue by " + invoice.days_overdue + (invoice.days_overdue === 1 ? " day" : " days") + " · due " + dateLabel(invoice.due_date)
        : "Due " + dateLabel(invoice.due_date);
  return (
    <article className={"invoice-card invoice-" + invoice.status}>
      <div className="invoice-main">
        <div className="invoice-head">
          <div className="invoice-id">
            <span className="status-pill-wrap"><StatusPill status={invoice.status} /></span>
            <h3>{invoice.invoice_number || "Untitled invoice"}</h3>
            <span className="kind-tag">{invoice.kind}</span>
            {invoice.extraction_provider === "sarvam" ? <span className="chip chip-sarvam"><Icon name="sparkles" size={13} /> Document AI</span> : null}
            {invoice.source ? <span className="chip"><Icon name="file" size={13} /> Source preview</span> : null}
          </div>
          <div className="invoice-amount">
            <span>Outstanding</span>
            <strong>{money(invoice.outstanding_minor, invoice.currency)}</strong>
            <small>of {money(invoice.total_minor, invoice.currency)} total</small>
          </div>
        </div>

        <div className="invoice-facts">
          <span><Icon name="users" size={15} /> <strong>{invoice.debtor?.name || "Debtor"}</strong></span>
          <span><Icon name="file" size={15} /> issued by {invoice.counterparty_name}</span>
          <span className={invoice.is_overdue ? "fact-warn" : ""}><Icon name="check" size={15} /> {dueText}</span>
        </div>

        <div className="payment-progress">
          <div className="progress-copy">
            <span>{money(invoice.paid_minor, invoice.currency)} collected</span>
            <span>{paidRatio}%</span>
          </div>
          <div className="progress-track">
            <progress aria-label={paidRatio + "% collected"} className="progress-bar" max="100" value={paidRatio} />
          </div>
        </div>

        <div className="invoice-actions">
          {invoice.outstanding_minor > 0 ? (
            <>
              <button className="button primary small" onClick={() => onPayment(invoice)} type="button">
                <Icon name="wallet" size={15} /> Record payment
              </button>
              <button className="button secondary small" onClick={() => onVoice(invoice)} type="button">
                <Icon name="mic" size={15} /> Voice note
              </button>
            </>
          ) : null}
          {invoice.source ? (
            <button className="button ghost small" onClick={() => onViewSource(invoice)} type="button">
              <Icon name="eye" size={15} /> View original
            </button>
          ) : null}
          <button className="button ghost small" onClick={() => onEdit(invoice)} type="button">
            <Icon name="edit" size={15} /> Edit
          </button>
          <button aria-label={"Delete " + (invoice.invoice_number || "invoice")} className="icon-button subtle danger" onClick={() => onDelete(invoice)} title="Delete invoice" type="button">
            <Icon name="trash" size={16} />
          </button>
        </div>
      </div>

      <details className="invoice-details">
        <summary>
          <span>Lines, payments and notes <small>{invoice.lines?.length || 0} line{invoice.lines?.length === 1 ? "" : "s"} · {invoice.payments?.length || 0} payment{invoice.payments?.length === 1 ? "" : "s"}</small></span>
          <span className="summary-toggle">Open details</span>
        </summary>
        <div className="invoice-details-body">
          {invoice.lines?.length ? (
            <div className="detail-block">
              <h4>Line items</h4>
              <div className="table-like">
                {invoice.lines.map((line) => (
                  <div className="table-row" key={line.id}>
                    <span>{line.description}{line.quantity ? <small> · qty {line.quantity}</small> : null}</span>
                    <strong>{money(line.amount_minor, invoice.currency)}</strong>
                  </div>
                ))}
              </div>
            </div>
          ) : null}
          {invoice.payments?.length ? (
            <div className="detail-block">
              <h4>Payments received</h4>
              <div className="table-like">
                {invoice.payments.map((payment) => (
                  <div className="table-row payment-row" key={payment.id}>
                    <span><strong>{dateLabel(payment.paid_on)}</strong>{payment.method ? " · " + payment.method : ""}{payment.note ? " · " + payment.note : ""}</span>
                    <span className="payment-row-right">
                      <strong>{money(payment.amount_minor, invoice.currency)}</strong>
                      <button className="text-button danger-link" onClick={() => onUndoPayment(invoice, payment)} type="button">Undo</button>
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ) : null}
          <div className="detail-grid">
            {invoice.category ? <p><span>Category</span><strong>{invoice.category}</strong></p> : null}
            {invoice.issue_date ? <p><span>Invoice date</span><strong>{dateLabel(invoice.issue_date)}</strong></p> : null}
            {invoice.source ? <p><span>Source file</span><strong>{invoice.source.filename}</strong></p> : null}
            {invoice.extraction_job_id ? <p><span>Document AI job</span><strong className="mono">{invoice.extraction_job_id}</strong></p> : null}
          </div>
          {invoice.notes ? <p className="invoice-note">{invoice.notes}</p> : null}
        </div>
      </details>
    </article>
  );
}

function DebtorCard({ debtor, onInvoice, onNarrate, onEdit, onArchive, onViewInvoices }) {
  const canArchive = debtor.outstanding_minor === 0;
  return (
    <article className="debtor-card">
      <div className="debtor-head">
        <span className="avatar">{initials(debtor.name)}</span>
        <div>
          <h3>{debtor.name}</h3>
          <p>{debtor.contact || "No contact saved"}</p>
        </div>
        <span className={"debtor-dot" + (debtor.overdue_minor > 0 ? " is-overdue" : "")} title={debtor.overdue_minor > 0 ? "Has overdue balance" : "No overdue balance"} />
      </div>
      <div className="debtor-stats">
        <div><span>Outstanding</span><strong>{money(debtor.outstanding_minor)}</strong></div>
        <div><span>Overdue</span><strong className={debtor.overdue_minor > 0 ? "text-warn" : ""}>{money(debtor.overdue_minor)}</strong></div>
        <div><span>Open invoices</span><strong>{debtor.open_invoice_count}</strong></div>
      </div>
      <div className="debtor-actions">
        <button className="button primary small" onClick={() => onInvoice(debtor)} type="button"><Icon name="plus" size={15} /> Add invoice</button>
        <button className="button secondary small" onClick={() => onNarrate(debtor)} type="button"><Icon name="volume" size={15} /> Hear balance</button>
        <button className="button ghost small" onClick={() => onViewInvoices(debtor)} type="button">View invoices</button>
        <button aria-label={"Edit " + debtor.name} className="icon-button subtle" onClick={() => onEdit(debtor)} type="button"><Icon name="edit" size={16} /></button>
        <button
          aria-label={"Archive " + debtor.name}
          className="icon-button subtle danger"
          disabled={!canArchive}
          onClick={() => onArchive(debtor)}
          title={canArchive ? "Archive debtor" : "Settle open invoices before archiving"}
          type="button"
        >
          <Icon name="trash" size={16} />
        </button>
      </div>
      {debtor.last_paid_on ? <p className="debtor-foot">Last payment recorded {dateLabel(debtor.last_paid_on)}</p> : null}
    </article>
  );
}
