/* eslint-disable @typescript-eslint/ban-ts-comment */
// @ts-nocheck
"use client";

import { useMemo, useState } from "react";
import { citation, fromMinor, money, toMinor } from "./lib/format";
import { localISODate } from "./lib/invoiceVoice";
import { Icon, Notice } from "./ui";

function Citation({ annotations, field }) {
  const text = citation(annotations, field);
  return text ? <small className="citation">Document AI · {text}</small> : null;
}

export default function InvoiceForm({
  initial,
  debtors,
  mode,
  annotations,
  onSubmit,
  onCancel,
  submitLabel,
  busy = false,
}) {
  const existingDebtors = debtors.filter((debtor) => !debtor.archived_at);
  const initialMatchedDebtor =
    initial?.debtor_id ||
    existingDebtors.find(
      (debtor) =>
        initial?.debtor_name &&
        debtor.name.trim().toLowerCase() === initial.debtor_name.trim().toLowerCase(),
    )?.id;
  const [kind, setKind] = useState(initial?.kind || "invoice");
  const [debtorChoice, setDebtorChoice] = useState(initialMatchedDebtor || "__new");
  const [debtorName, setDebtorName] = useState(initial?.debtor_name || "");
  const [debtorContact, setDebtorContact] = useState(initial?.debtor_contact || "");
  const [counterpartyName, setCounterpartyName] = useState(initial?.counterparty_name || "");
  const [invoiceNumber, setInvoiceNumber] = useState(initial?.invoice_number || "");
  const [issueDate, setIssueDate] = useState(initial?.issue_date || localISODate());
  const [dueDate, setDueDate] = useState(initial?.due_date || "");
  const [currency, setCurrency] = useState(initial?.currency || "INR");
  const [subtotal, setSubtotal] = useState(initial?.subtotal ?? "");
  const [tax, setTax] = useState(initial?.tax ?? "");
  const [category, setCategory] = useState(initial?.category || "");
  const [notes, setNotes] = useState(initial?.notes || "");
  const [lines, setLines] = useState(
    (initial?.lines || []).map((line) => ({
      description: line.description || "",
      quantity: line.quantity ? String(line.quantity) : "1",
      amount: line.amount ?? fromMinor(line.amount_minor),
    })),
  );
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const subtotalMinor = toMinor(subtotal);
  const taxMinor = toMinor(tax);
  const totalMinor =
    subtotalMinor !== null && taxMinor !== null ? subtotalMinor + taxMinor : null;
  const totalText = totalMinor === null ? "—" : money(totalMinor, currency);
  const editingDebtor = mode === "edit";

  const sourceNote = useMemo(() => {
    if (!initial?.source_file_id) return "";
    if (initial.extraction_provider === "sarvam") {
      return "Document AI extracted these fields with citations. Review and edit every field before saving; the original bill stays attached to the invoice.";
    }
    return "Automatic reading was off or unavailable. Enter the fields manually; the original bill stays attached to the invoice.";
  }, [initial?.extraction_provider, initial?.source_file_id]);

  function updateLine(index, key, value) {
    setLines((current) =>
      current.map((line, position) => (position === index ? { ...line, [key]: value } : line)),
    );
  }

  function addLine() {
    setLines((current) => [...current, { description: "", quantity: "1", amount: "" }]);
  }

  function removeLine(index) {
    setLines((current) => current.filter((_, position) => position !== index));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    if (!editingDebtor && debtorChoice === "__new" && !debtorName.trim()) {
      setError("Enter the debtor's name or choose an existing debtor.");
      return;
    }
    if (!counterpartyName.trim()) {
      setError("Enter the business or person that issued this invoice.");
      return;
    }
    if (!issueDate) {
      setError("Choose the invoice date.");
      return;
    }
    if (dueDate && dueDate < issueDate) {
      setError("The due date cannot be earlier than the invoice date.");
      return;
    }
    if (subtotalMinor === null || taxMinor === null || totalMinor === null || totalMinor <= 0) {
      setError("Enter a non-negative subtotal and tax amount. Their total must be greater than zero.");
      return;
    }
    const cleanedLines = [];
    for (let index = 0; index < lines.length; index += 1) {
      const line = lines[index];
      if (!line.description.trim() && !String(line.amount).trim()) continue;
      const amountMinor = toMinor(line.amount);
      if (!line.description.trim()) {
        setError("Line " + (index + 1) + " needs a description.");
        return;
      }
      if (amountMinor === null) {
        setError("Line " + (index + 1) + " needs a valid non-negative amount.");
        return;
      }
      const quantity = Number(line.quantity);
      cleanedLines.push({
        description: line.description.trim(),
        quantity: Number.isFinite(quantity) && quantity > 0 ? quantity : undefined,
        amount: amountMinor / 100,
      });
    }
    const payload = {
      kind,
      counterparty_name: counterpartyName.trim(),
      invoice_number: invoiceNumber.trim() || null,
      issue_date: issueDate,
      due_date: dueDate || null,
      currency,
      subtotal_minor: subtotalMinor,
      tax_minor: taxMinor,
      total_minor: totalMinor,
      category: category.trim() || null,
      notes: notes.trim() || null,
      lines: cleanedLines,
    };
    if (mode === "edit") {
      payload.version = initial.version;
    } else if (!editingDebtor) {
      if (debtorChoice === "__new") {
        payload.debtor_name = debtorName.trim();
        payload.debtor_contact = debtorContact.trim() || null;
      } else {
        payload.debtor_id = debtorChoice;
      }
    } else {
      payload.debtor_id = initial.debtor_id;
    }
    if (initial?.source_file_id) {
      payload.source_file_id = initial.source_file_id;
      if (initial.extraction_provider) payload.extraction_provider = initial.extraction_provider;
      if (initial.extraction_job_id) payload.extraction_job_id = initial.extraction_job_id;
      if (annotations || initial.extraction) {
        payload.extraction = annotations
          ? { fields: initial.extraction_fields || {}, annotations }
          : initial.extraction;
      }
    }
    setSaving(true);
    try {
      await onSubmit(payload);
    } catch (err) {
      setError(err?.message || "The invoice could not be saved.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="invoice-form" onSubmit={handleSubmit}>
      {sourceNote ? (
        <Notice tone="info">
          <strong>Source attached</strong>
          <p>{sourceNote}</p>
        </Notice>
      ) : null}
      {error ? <Notice tone="error">{error}</Notice> : null}

      <div className="form-grid form-grid-2">
        <label className="field">
          <span>Debtor</span>
          {editingDebtor ? (
            <input disabled value={initial.debtor_name || "Selected debtor"} />
          ) : (
            <select
              onChange={(event) => setDebtorChoice(event.target.value)}
              value={debtorChoice}
            >
              {existingDebtors.map((debtor) => (
                <option key={debtor.id} value={debtor.id}>
                  {debtor.name}
                </option>
              ))}
              <option value="__new">+ Add a new debtor</option>
            </select>
          )}
          <Citation annotations={annotations} field="debtor_name" />
        </label>

        {debtorChoice === "__new" && !editingDebtor ? (
          <>
            <label className="field">
              <span>New debtor name</span>
              <input
                autoComplete="off"
                maxLength={160}
                onChange={(event) => setDebtorName(event.target.value)}
                placeholder="e.g. Meera Traders"
                required
                value={debtorName}
              />
              <Citation annotations={annotations} field="debtor_name" />
            </label>
            <label className="field">
              <span>Debtor contact <small>optional</small></span>
              <input
                maxLength={200}
                onChange={(event) => setDebtorContact(event.target.value)}
                placeholder="Email or phone"
                value={debtorContact}
              />
            </label>
          </>
        ) : null}

        <label className="field">
          <span>Issued by</span>
          <input
            maxLength={200}
            onChange={(event) => setCounterpartyName(event.target.value)}
            placeholder="Your business or studio name"
            required
            value={counterpartyName}
          />
          <Citation annotations={annotations} field="counterparty_name" />
        </label>

        <label className="field">
          <span>Document type</span>
          <select onChange={(event) => setKind(event.target.value)} value={kind}>
            <option value="invoice">Invoice</option>
            <option value="bill">Bill</option>
            <option value="receipt">Receipt</option>
          </select>
        </label>

        <label className="field">
          <span>Invoice number</span>
          <input
            maxLength={80}
            onChange={(event) => setInvoiceNumber(event.target.value)}
            placeholder="INV-1042"
            value={invoiceNumber}
          />
          <Citation annotations={annotations} field="invoice_number" />
        </label>

        <label className="field">
          <span>Invoice date</span>
          <input
            onChange={(event) => setIssueDate(event.target.value)}
            required
            type="date"
            value={issueDate}
          />
          <Citation annotations={annotations} field="issue_date" />
        </label>

        <label className="field">
          <span>Due date <small>optional</small></span>
          <input onChange={(event) => setDueDate(event.target.value)} type="date" value={dueDate} />
          <Citation annotations={annotations} field="due_date" />
        </label>
      </div>

      <div className="money-grid">
        <label className="field">
          <span>Currency</span>
          <select onChange={(event) => setCurrency(event.target.value)} value={currency}>
            {["INR", "USD", "EUR", "GBP"].map((code) => (
              <option key={code} value={code}>{code}</option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>Subtotal</span>
          <input
            inputMode="decimal"
            min="0"
            onChange={(event) => setSubtotal(event.target.value)}
            placeholder="0.00"
            step="0.01"
            type="number"
            value={subtotal}
          />
          <Citation annotations={annotations} field="subtotal" />
        </label>
        <label className="field">
          <span>Tax / GST</span>
          <input
            inputMode="decimal"
            min="0"
            onChange={(event) => setTax(event.target.value)}
            placeholder="0.00"
            step="0.01"
            type="number"
            value={tax}
          />
          <Citation annotations={annotations} field="tax" />
        </label>
        <div className="total-preview" aria-live="polite">
          <span>Total due</span>
          <strong>{totalText}</strong>
          <Citation annotations={annotations} field="total_amount" />
        </div>
      </div>

      <details className="line-items">
        <summary>
          <span>Line items <small>{lines.length || "none"}</small></span>
          <span className="line-summary-hint">Optional · extracted items are kept</span>
        </summary>
        <div className="line-items-body">
          {lines.map((line, index) => (
            <div className="line-row" key={index}>
              <label className="field line-description">
                <span className="sr-only">Description for line {index + 1}</span>
                <input
                  maxLength={500}
                  onChange={(event) => updateLine(index, "description", event.target.value)}
                  placeholder="Description"
                  value={line.description}
                />
              </label>
              <label className="field line-qty">
                <span className="sr-only">Quantity for line {index + 1}</span>
                <input
                  min="0"
                  onChange={(event) => updateLine(index, "quantity", event.target.value)}
                  placeholder="Qty"
                  step="any"
                  type="number"
                  value={line.quantity}
                />
              </label>
              <label className="field line-amount">
                <span className="sr-only">Amount for line {index + 1}</span>
                <input
                  min="0"
                  onChange={(event) => updateLine(index, "amount", event.target.value)}
                  placeholder="Amount"
                  step="0.01"
                  type="number"
                  value={line.amount}
                />
              </label>
              <button
                aria-label={"Remove line " + (index + 1)}
                className="icon-button subtle"
                onClick={() => removeLine(index)}
                type="button"
              >
                <Icon name="x" size={16} />
              </button>
            </div>
          ))}
          <button className="button ghost small" onClick={addLine} type="button">
            <Icon name="plus" size={15} /> Add line item
          </button>
        </div>
      </details>

      <div className="form-grid form-grid-2">
        <label className="field">
          <span>Category <small>optional</small></span>
          <input
            maxLength={80}
            onChange={(event) => setCategory(event.target.value)}
            placeholder="Design services"
            value={category}
          />
        </label>
        <label className="field">
          <span>Notes <small>optional</small></span>
          <input
            maxLength={1000}
            onChange={(event) => setNotes(event.target.value)}
            placeholder="Payment terms or a short reminder"
            value={notes}
          />
        </label>
      </div>

      <div className="form-actions">
        <button className="button ghost" onClick={onCancel} type="button">Cancel</button>
        <button className="button primary" disabled={busy || saving} type="submit">
          {busy || saving ? "Saving…" : submitLabel}
        </button>
      </div>
    </form>
  );
}
