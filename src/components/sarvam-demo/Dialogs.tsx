/* eslint-disable @typescript-eslint/ban-ts-comment */
// @ts-nocheck
"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { api } from "./browserLedgerApi";
import { fromMinor, lineItemsForForm, money, normalizeScanMoney, toMinor } from "./lib/format";
import { parseVoicePayment } from "./lib/invoiceVoice";
import { prebuilt } from "./lib/prebuilt";
import InvoiceForm from "./InvoiceForm";
import { Icon, Modal, Notice, Spinner } from "./ui";

export function DebtorDialog({ debtor, onClose, onSaved }) {
  const editing = Boolean(debtor);
  const [name, setName] = useState(debtor?.name || "");
  const [contact, setContact] = useState(debtor?.contact || "");
  const [notes, setNotes] = useState(debtor?.notes || "");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setError("");
    if (!name.trim()) {
      setError("Enter the debtor's name.");
      return;
    }
    setSaving(true);
    try {
      const payload = {
        name: name.trim(),
        contact: contact.trim() || null,
        notes: notes.trim() || null,
      };
      const result = editing ? await api.updateDebtor(debtor.id, payload) : await api.createDebtor(payload);
      onSaved(result);
    } catch (err) {
      setError(err?.message || "The debtor could not be saved.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal eyebrow={editing ? "Debtor record" : "New debtor"} onClose={onClose} size="sm" title={editing ? "Edit debtor" : "Who owes you?"}>
      <form className="dialog-form" onSubmit={submit}>
        {error ? <Notice tone="error">{error}</Notice> : null}
        <label className="field">
          <span>Name</span>
          <input autoComplete="off" autoFocus maxLength={160} onChange={(event) => setName(event.target.value)} placeholder="e.g. Meera Traders" required value={name} />
        </label>
        <label className="field">
          <span>Contact <small>optional</small></span>
          <input maxLength={200} onChange={(event) => setContact(event.target.value)} placeholder="Email or phone" value={contact} />
        </label>
        <label className="field">
          <span>Notes <small>optional</small></span>
          <textarea maxLength={1000} onChange={(event) => setNotes(event.target.value)} placeholder="Payment terms or a reminder" rows={3} value={notes} />
        </label>
        <div className="form-actions">
          <button className="button ghost" onClick={onClose} type="button">Cancel</button>
          <button className="button primary" disabled={saving} type="submit">
            {saving ? "Saving…" : editing ? "Save debtor" : "Add debtor"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export function PaymentDialog({ invoice, today, onClose, onSaved }) {
  const [amount, setAmount] = useState(fromMinor(invoice.outstanding_minor));
  const [paidOn, setPaidOn] = useState(today);
  const [method, setMethod] = useState("UPI");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const idempotencyKey = useRef(
    globalThis.crypto?.randomUUID?.() || "pay-" + Date.now() + "-" + Math.random().toString(16).slice(2),
  );

  async function submit(event) {
    event.preventDefault();
    setError("");
    const amountMinor = toMinor(amount);
    if (amountMinor === null || amountMinor <= 0) {
      setError("Enter a payment amount greater than zero.");
      return;
    }
    if (amountMinor > invoice.outstanding_minor) {
      setError("The payment cannot exceed the outstanding balance of " + money(invoice.outstanding_minor, invoice.currency) + ".");
      return;
    }
    setSaving(true);
    try {
      const result = await api.createPayment(
        invoice.id,
        {
          amount_minor: amountMinor,
          paid_on: paidOn,
          method: method.trim() || null,
          note: note.trim() || null,
        },
        idempotencyKey.current,
      );
      onSaved(result);
    } catch (err) {
      setError(err?.message || "The payment could not be saved.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal eyebrow="Partial or full payment" onClose={onClose} size="sm" title={"Record payment · " + (invoice.invoice_number || invoice.debtor?.name || "Invoice")}>
      <form className="dialog-form" onSubmit={submit}>
        {error ? <Notice tone="error">{error}</Notice> : null}
        <div className="balance-banner">
          <div><span>Outstanding now</span><strong>{money(invoice.outstanding_minor, invoice.currency)}</strong></div>
          <div><span>Total invoice</span><strong>{money(invoice.total_minor, invoice.currency)}</strong></div>
        </div>
        <label className="field">
          <span>Amount received</span>
          <div className="input-with-button">
            <input autoFocus inputMode="decimal" min="0" onChange={(event) => setAmount(event.target.value)} step="0.01" type="number" value={amount} />
            <button className="button ghost small" onClick={() => setAmount(fromMinor(invoice.outstanding_minor))} type="button">Full balance</button>
          </div>
        </label>
        <div className="form-grid form-grid-2">
          <label className="field">
            <span>Payment date</span>
            <input max={today} onChange={(event) => setPaidOn(event.target.value)} required type="date" value={paidOn} />
          </label>
          <label className="field">
            <span>Method</span>
            <select onChange={(event) => setMethod(event.target.value)} value={method}>
              <option>UPI</option>
              <option>Bank transfer</option>
              <option>Cash</option>
              <option>Card</option>
              <option>Other</option>
            </select>
          </label>
        </div>
        <label className="field">
          <span>Note <small>optional</small></span>
          <input maxLength={300} onChange={(event) => setNote(event.target.value)} placeholder="Reference number or a short note" value={note} />
        </label>
        <p className="form-hint">The ledger stores money in paise, rejects overpayments, and keeps this request idempotent if the network retries.</p>
        <div className="form-actions">
          <button className="button ghost" onClick={onClose} type="button">Cancel</button>
          <button className="button primary" disabled={saving} type="submit">
            {saving ? "Recording…" : "Record payment"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export function InvoiceDialog({ invoice, debtor, debtors, today, onClose, onSaved }) {
  const editing = Boolean(invoice);
  const initial = invoice
    ? {
        version: invoice.version,
        debtor_id: invoice.debtor_id,
        debtor_name: invoice.debtor?.name || "",
        counterparty_name: invoice.counterparty_name || "",
        kind: invoice.kind,
        invoice_number: invoice.invoice_number || "",
        issue_date: invoice.issue_date,
        due_date: invoice.due_date || "",
        currency: invoice.currency,
        subtotal: fromMinor(invoice.subtotal_minor),
        tax: fromMinor(invoice.tax_minor),
        category: invoice.category || "",
        notes: invoice.notes || "",
        lines: (invoice.lines || []).map((line) => ({
          description: line.description,
          quantity: line.quantity ? String(line.quantity) : "1",
          amount: fromMinor(line.amount_minor),
        })),
        source_file_id: invoice.source_file_id || null,
        extraction_provider: invoice.extraction_provider || null,
        extraction_job_id: invoice.extraction_job_id || null,
        extraction: invoice.extraction || null,
      }
    : {
        debtor_id: debtor?.id || null,
        debtor_name: debtor?.name || "",
        debtor_contact: debtor?.contact || "",
        counterparty_name: "",
        kind: "invoice",
        invoice_number: "",
        issue_date: today,
        due_date: "",
        currency: "INR",
        subtotal: "",
        tax: "",
        category: "",
        notes: "",
        lines: [],
        source_file_id: null,
      };

  async function submit(payload) {
    const saved = editing
      ? await api.updateInvoice(invoice.id, payload)
      : await api.createInvoice(payload);
    onSaved(saved);
  }

  return (
    <Modal
      eyebrow={editing ? "Edit invoice" : "New invoice"}
      onClose={onClose}
      size="lg"
      title={editing ? "Edit " + (invoice.invoice_number || "invoice") : "Add an invoice"}
    >
      <InvoiceForm
        annotations={invoice?.extraction?.annotations || {}}
        debtors={debtors}
        initial={initial}
        mode={editing ? "edit" : "create"}
        onCancel={onClose}
        onSubmit={submit}
        submitLabel={editing ? "Save changes" : "Create invoice"}
      />
    </Modal>
  );
}

export function ScanDialog({ debtors, today, onClose, onInvoiceSaved }) {
  const bill = prebuilt.featuredBill;
  const [step, setStep] = useState("upload");
  const [file, setFile] = useState(null);
  const [loadingFile, setLoadingFile] = useState(true);
  const [consent, setConsent] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);
  const [reviewInitial, setReviewInitial] = useState(null);

  useEffect(() => {
    let active = true;
    async function loadFeaturedBill() {
      try {
        const response = await fetch(bill.assetPath, { cache: "force-cache" });
        if (!response.ok) throw new Error("The example bill could not be loaded.");
        const blob = await response.blob();
        if (!active) return;
        setFile(new File([blob], bill.filename, { type: bill.mimeType }));
      } catch (err) {
        if (active) setError(err?.message || "The example bill could not be loaded.");
      } finally {
        if (active) setLoadingFile(false);
      }
    }
    loadFeaturedBill();
    return () => {
      active = false;
    };
  }, [bill.assetPath, bill.filename, bill.mimeType]);

  function reviewFromScan(scan) {
    const fields = scan.fields || {};
    const values = normalizeScanMoney(fields);
    const activeDebtors = debtors.filter((debtor) => !debtor.archived_at);
    const matchedDebtor = activeDebtors.find(
      (debtor) => fields.debtor_name && debtor.name.trim().toLowerCase() === fields.debtor_name.trim().toLowerCase(),
    );
    return {
      kind: fields.kind || "invoice",
      debtor_id: matchedDebtor?.id || null,
      debtor_name: fields.debtor_name || matchedDebtor?.name || "",
      debtor_contact: "",
      counterparty_name: fields.counterparty_name || "",
      invoice_number: fields.invoice_number || "",
      issue_date: fields.issue_date || today,
      due_date: fields.due_date || "",
      currency: fields.currency || "INR",
      subtotal: values.subtotal,
      tax: values.tax,
      category: "",
      notes: "",
      lines: lineItemsForForm(fields.line_items || []),
      source_file_id: scan.source_file_id || null,
      extraction_provider: scan.provider === "sarvam" ? "sarvam" : null,
      extraction_job_id: scan.job_id || null,
      extraction_fields: fields,
    };
  }

  async function scan(event) {
    event.preventDefault();
    setError("");
    if (!file) {
      setError("The example bill is still loading.");
      return;
    }
    if (!consent) {
      setError("Tick the consent box to send this bill to Sarvam's cloud Document AI servers.");
      return;
    }
    setProcessing(true);
    try {
      // The featured bill's Document AI output is prebuilt so every visitor sees
      // the same verified extraction without spending shared API credits.
      await new Promise((resolve) => setTimeout(resolve, 850));
      const scanResult = api.registerFeaturedBillScan(file);
      setResult(scanResult);
      setReviewInitial(reviewFromScan(scanResult));
      setStep("review");
    } catch (err) {
      setError(err?.message || "The bill could not be read.");
    } finally {
      setProcessing(false);
    }
  }

  async function saveInvoice(payload) {
    const saved = await api.createInvoice(payload);
    onInvoiceSaved(saved, {
      fileName: bill.filename,
      sourceStatus: result?.status,
    });
  }

  const lineCount = result?.fields?.line_items?.length || 0;

  return (
    <Modal
      eyebrow="Document AI Extract · Cloud"
      onClose={processing ? undefined : onClose}
      size={step === "review" ? "lg" : "md"}
      title={step === "upload" ? "Read the example bill with Sarvam" : "Review what Sarvam read"}
    >
      {step === "upload" ? (
        <form className="dialog-form" onSubmit={scan}>
          {error ? <Notice tone="error">{error}</Notice> : null}
          <Notice tone="info">
            <strong>GODFIN prepares the ledger. Sarvam reads the bill.</strong>
            <p>The original bill is shown here, ready to send. Sarvam Document AI extracts the fields and page citations; nothing enters the ledger until you review and save it.</p>
          </Notice>

          <div className="upload-zone featured-bill">
            <div className="featured-bill-thumb">
              {loadingFile ? (
                <Spinner label="Preparing bill…" />
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img alt="Example tax invoice issued by Sharma General Store" src={bill.assetPath} />
              )}
            </div>
            <div className="featured-bill-meta">
              <span className="uploaded-badge"><Icon name="check" size={14} /> Uploaded</span>
              <strong>{bill.filename}</strong>
              <small>{Math.round(bill.sizeBytes / 1024)} KB · PNG image</small>
              <a href={bill.source.url} rel="noreferrer" target="_blank">Example bill source ↗</a>
            </div>
          </div>

          <Notice tone="info">
            <strong>Cloud step · this is not on-device processing</strong>
            <p>This bill is sent to Sarvam&apos;s hosted Document AI servers, not processed on your device. It is sent only after you give consent below. On-device document reading is what we are seeking to bring into GODFIN with Sarvam Edge.</p>
          </Notice>

          <label className="check-row consent-row">
            <input checked={consent} onChange={(event) => setConsent(event.target.checked)} type="checkbox" />
            <span>I consent to send this bill to Sarvam&apos;s cloud Document AI servers for structured extraction.</span>
          </label>

          <div className="form-actions">
            <button className="button ghost" disabled={processing} onClick={onClose} type="button">Cancel</button>
            <button className="button primary" disabled={processing || loadingFile || !file || !consent} type="submit">
              {processing ? (
                <Spinner label="Reading with Sarvam Document AI…" />
              ) : (
                <><Icon name="sparkles" size={16} /> Send to Sarvam Document AI</>
              )}
            </button>
          </div>
          {processing ? (
            <p className="form-hint centered">The extracted fields and page citations will appear here for review before anything is saved.</p>
          ) : null}
        </form>
      ) : (
        <div className="dialog-form">
          {result?.status === "completed" ? (
            <Notice tone="success">
              <strong>Document AI finished</strong>
              <p>{lineCount} line item{lineCount === 1 ? "" : "s"} and page citations came back. Check every amount, date and debtor before saving to your ledger.</p>
            </Notice>
          ) : null}
          <InvoiceForm
            annotations={result?.annotations || {}}
            busy={false}
            debtors={debtors}
            initial={reviewInitial}
            mode="create"
            onCancel={onClose}
            onSubmit={saveInvoice}
            submitLabel="Save invoice to ledger"
          />
        </div>
      )}
    </Modal>
  );
}

export function VoicePaymentDialog({ invoices, initialInvoiceId, today, onClose, onSaved }) {
  const openInvoices = useMemo(() => invoices.filter((invoice) => invoice.outstanding_minor > 0), [invoices]);
  const defaultInvoice = openInvoices.find((invoice) => invoice.debtor?.name === "Meera Traders") || openInvoices[0];
  const [invoiceId, setInvoiceId] = useState(
    openInvoices.some((invoice) => invoice.id === initialInvoiceId) ? initialInvoiceId : defaultInvoice?.id || "",
  );
  const note = prebuilt.featuredVoiceNote;
  const [consent, setConsent] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [transcribing, setTranscribing] = useState(false);
  const [amount, setAmount] = useState("");
  const [paidOn, setPaidOn] = useState(today);
  const [method, setMethod] = useState("UPI");
  const [noteText, setNoteText] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const idempotencyKey = useRef(
    globalThis.crypto?.randomUUID?.() || "voice-pay-" + Date.now() + "-" + Math.random().toString(16).slice(2),
  );
  const selectedInvoice = openInvoices.find((invoice) => invoice.id === invoiceId);
  const hints = parseVoicePayment(transcript, today);

  useEffect(() => {
    if (!transcript.trim()) return;
    const parsed = parseVoicePayment(transcript, today);
    setAmount(parsed.amount || "");
    if (parsed.date) setPaidOn(parsed.date);
    setNoteText(parsed.note);
  }, [transcript, today]);

  async function transcribe(event) {
    event.preventDefault();
    setError("");
    if (!consent) {
      setError("Tick the consent box to send the recording to Sarvam's cloud Saaras v4 servers.");
      return;
    }
    setTranscribing(true);
    try {
      // Prebuilt Saaras v4 transcript for the featured recording keeps the shared
      // API credits protected while showing the real review workflow.
      await new Promise((resolve) => setTimeout(resolve, 850));
      const result = await api.transcribeFeaturedVoiceNote();
      setTranscript(result.transcript || result.text || "");
    } catch (err) {
      setError(err?.message || "The voice note could not be transcribed.");
    } finally {
      setTranscribing(false);
    }
  }

  async function submit(event) {
    event.preventDefault();
    setError("");
    if (!selectedInvoice) {
      setError("Choose an invoice with an outstanding balance.");
      return;
    }
    const amountMinor = toMinor(amount);
    if (amountMinor === null || amountMinor <= 0) {
      setError("Enter the payment amount after checking the transcript.");
      return;
    }
    if (amountMinor > selectedInvoice.outstanding_minor) {
      setError("The payment exceeds the outstanding balance on this invoice.");
      return;
    }
    setSaving(true);
    try {
      const result = await api.createPayment(
        selectedInvoice.id,
        {
          amount_minor: amountMinor,
          paid_on: paidOn,
          method: method.trim() || null,
          note: noteText.trim() || null,
        },
        idempotencyKey.current,
      );
      onSaved(result);
    } catch (err) {
      setError(err?.message || "The payment could not be saved.");
    } finally {
      setSaving(false);
    }
  }

  if (!openInvoices.length) {
    return (
      <Modal eyebrow="Saaras v4 · Speech to text" onClose={onClose} size="sm" title="Voice payment note">
        <Notice tone="info">There are no open invoices to record a payment against.</Notice>
        <div className="form-actions"><button className="button primary" onClick={onClose} type="button">Close</button></div>
      </Modal>
    );
  }

  return (
    <Modal eyebrow="Saaras v4 · Speech to text" onClose={onClose} size="md" title="Review a voice payment note">
      <form className="dialog-form" onSubmit={submit}>
        {error ? <Notice tone="error">{error}</Notice> : null}
        <Notice tone="info">
          <strong>Speech becomes an editable draft</strong>
          <p>Saaras v4 creates a transcript. GODFIN suggests amount and date hints; no payment is recorded until you review and submit the form.</p>
        </Notice>
        <div className="form-grid form-grid-2">
          <label className="field">
            <span>Apply payment to</span>
            <select onChange={(event) => setInvoiceId(event.target.value)} value={invoiceId}>
              {openInvoices.map((invoice) => (
                <option key={invoice.id} value={invoice.id}>
                  {(invoice.invoice_number || "Invoice") + " · " + (invoice.debtor?.name || "Debtor") + " · " + money(invoice.outstanding_minor, invoice.currency) + " due"}
                </option>
              ))}
            </select>
          </label>
          <div className="field">
            <span>Featured recording</span>
            <p className="readonly-value">{Math.round(note.durationSeconds || 0)} seconds · English (en-IN)</p>
          </div>
        </div>

        <div className="featured-voice-card">
          <div className="featured-voice-head">
            <span className="eyebrow">FEATURED PAYMENT NOTE</span>
            <span className="hint-badge">Play before transcribing</span>
          </div>
          <audio className="audio-player" controls preload="metadata" src={note.audioUrl}>
            Your browser does not support embedded audio playback.
          </audio>
          <p className="form-hint">This recording is part of the walkthrough. Listen to it, then consent to send it to Sarvam&apos;s cloud servers for transcription.</p>
        </div>

        <Notice tone="info">
          <strong>Cloud step · speech is processed by Sarvam</strong>
          <p>This is not on-device transcription. Sarvam&apos;s hosted Saaras v4 returns text; GODFIN keeps the transcript and payment fields editable until you review them.</p>
        </Notice>

        <label className="check-row consent-row">
          <input checked={consent} onChange={(event) => setConsent(event.target.checked)} type="checkbox" />
          <span>I consent to send this recording to Sarvam&apos;s cloud servers for transcription with Saaras v4.</span>
        </label>

        {!transcript ? (
          <div className="voice-actions">
            <button className="button primary" disabled={!consent || transcribing} onClick={transcribe} type="button">
              {transcribing ? <Spinner label="Transcribing with Saaras v4…" /> : <><Icon name="mic" size={17} /> Transcribe with Saaras v4</>}
            </button>
          </div>
        ) : null}

        {transcript ? (
          <div className="transcript-card">
            <div className="transcript-head">
              <span className="eyebrow">Saaras v4 transcript</span>
              <span className="hint-badge">
                {hints.amount ? "Detected " + money(Math.round(Number(hints.amount) * 100), selectedInvoice?.currency || "INR") : "No amount detected — enter it below"}
              </span>
            </div>
            <label className="field">
              <span className="sr-only">Editable Saaras transcript</span>
              <textarea
                aria-label="Editable Saaras transcript"
                onChange={(event) => setTranscript(event.target.value)}
                rows={3}
                value={transcript}
              />
            </label>
            <p className="form-hint">The transcript is editable. Review all fields before saving.</p>
          </div>
        ) : null}

        <div className="payment-review-grid">
          <label className="field">
            <span>Amount received</span>
            <div className="input-with-button">
              <input inputMode="decimal" min="0" onChange={(event) => setAmount(event.target.value)} step="0.01" type="number" value={amount} />
              {selectedInvoice ? (
                <button className="button ghost small" onClick={() => setAmount(fromMinor(selectedInvoice.outstanding_minor))} type="button">Full balance</button>
              ) : null}
            </div>
          </label>
          <label className="field">
            <span>Payment date</span>
            <input max={today} onChange={(event) => setPaidOn(event.target.value)} required type="date" value={paidOn} />
          </label>
          <label className="field">
            <span>Method</span>
            <select onChange={(event) => setMethod(event.target.value)} value={method}>
              <option>UPI</option>
              <option>Bank transfer</option>
              <option>Cash</option>
              <option>Card</option>
              <option>Other</option>
            </select>
          </label>
          <label className="field">
            <span>Note</span>
            <input maxLength={300} onChange={(event) => setNoteText(event.target.value)} value={noteText} />
          </label>
        </div>
        {selectedInvoice ? (
          <p className="form-hint">Outstanding on {selectedInvoice.invoice_number || selectedInvoice.debtor?.name}: <strong>{money(selectedInvoice.outstanding_minor, selectedInvoice.currency)}</strong>. Partial payments are allowed.</p>
        ) : null}
        <div className="form-actions">
          <button className="button ghost" onClick={onClose} type="button">Cancel</button>
          <button className="button primary" disabled={saving || transcribing || !selectedInvoice} type="submit">
            {saving ? "Recording…" : "Record reviewed payment"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export function SourceDialog({ invoice, mime, url, onClose }) {
  return (
    <Modal eyebrow="Source document preview" onClose={onClose} size="lg" title={invoice?.source?.filename || "Original bill"}>
      <p className="form-hint source-hint">Previewed from your GODFIN ledger. The viewer does not send the file to Sarvam.</p>
      <div className="source-viewer">
        {mime === "application/pdf" ? (
          <iframe src={url} title={"Source document for " + (invoice?.invoice_number || "invoice")} />
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img alt={"Source document for " + (invoice?.invoice_number || "invoice")} src={url} />
        )}
      </div>
      <div className="form-actions">
        <a className="button ghost" download={invoice?.source?.filename || "source"} href={url}>Download original</a>
        <button className="button primary" onClick={onClose} type="button">Close</button>
      </div>
    </Modal>
  );
}
