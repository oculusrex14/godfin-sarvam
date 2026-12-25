/* eslint-disable @typescript-eslint/ban-ts-comment */
// @ts-nocheck
"use client";

import {
  buildDebtorNarration,
  buildSummaryNarration,
  localISODate,
} from "@/lib/sarvam-demo-core";

import { buildSampleLedger } from "./lib/sampleLedger";
import {
  deviceNarration,
  prebuilt,
  prebuiltDebtorNarration,
  prebuiltSummaryNarration,
} from "./lib/prebuilt";

const STORAGE_KEY = "godfin-sarvam-demo-ledger-v2";
const KINDS = ["invoice", "bill", "receipt"];
const CURRENCIES = ["INR", "USD", "EUR", "GBP"];

export class LedgerApiError extends Error {
  constructor(message, status = 422, code = "VALIDATION_ERROR") {
    super(message);
    this.name = "LedgerApiError";
    this.status = status;
    this.code = code;
  }
}

let ledger = null;
const pendingSources = new Map();
const sourceBlobs = new Map();

function randomId() {
  return (
    globalThis.crypto?.randomUUID?.() ||
    "id-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2)
  );
}

function today() {
  return localISODate();
}

function now() {
  return new Date().toISOString();
}

function isIsoDate(value) {
  return (
    typeof value === "string" &&
    /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    !Number.isNaN(Date.parse(value + "T00:00:00Z"))
  );
}

function cleanText(value, max = 1000, required = false) {
  if (value === undefined || value === null) {
    if (required) throw new LedgerApiError("This field is required.");
    return null;
  }
  const trimmed = String(value).trim();
  if (!trimmed) {
    if (required) throw new LedgerApiError("This field is required.");
    return null;
  }
  if (trimmed.length > max) {
    throw new LedgerApiError("A field is longer than the allowed limit.");
  }
  return trimmed;
}

function toMinor(value) {
  if (typeof value === "number") {
    if (!Number.isFinite(value) || value < 0 || value > 1_000_000_000_000) {
      return null;
    }
    return Math.round(value * 100);
  }
  if (typeof value === "string") {
    const cleaned = value.replaceAll(",", "").trim();
    if (!cleaned) return null;
    const parsed = Number(cleaned);
    if (!Number.isFinite(parsed) || parsed < 0 || parsed > 1_000_000_000_000) {
      return null;
    }
    return Math.round(parsed * 100);
  }
  return null;
}

function minorField(object, minorName, displayName) {
  if (object[minorName] !== undefined && object[minorName] !== null) {
    const value = Number(object[minorName]);
    if (Number.isInteger(value) && value >= 0 && value <= 100_000_000_000_000) {
      return value;
    }
    throw new LedgerApiError(minorName + " must be a non-negative integer.");
  }
  if (object[displayName] !== undefined && object[displayName] !== null) {
    const value = toMinor(object[displayName]);
    if (value === null) {
      throw new LedgerApiError(displayName + " must be a non-negative amount.");
    }
    return value;
  }
  return undefined;
}

function flattenInvoice(invoice) {
  return {
    ...invoice,
    subtotal: invoice.subtotal_minor / 100,
    tax: invoice.tax_minor / 100,
    total: invoice.total_minor / 100,
    paid: invoice.paid_minor / 100,
    outstanding: invoice.outstanding_minor / 100,
    lines: invoice.lines.map((line) => ({
      ...line,
      unit_amount:
        line.unit_amount_minor === null ? null : line.unit_amount_minor / 100,
      tax: line.tax_minor === null ? null : line.tax_minor / 100,
      amount: line.amount_minor / 100,
    })),
    payments: invoice.payments.map((payment) => ({
      ...payment,
      amount: payment.amount_minor / 100,
    })),
  };
}

function computeInvoice(rawInvoice, debtor) {
  const payments = rawInvoice.payments || [];
  const paidMinor = payments.reduce(
    (sum, payment) => sum + payment.amount_minor,
    0,
  );
  const outstandingMinor = Math.max(0, rawInvoice.total_minor - paidMinor);
  const todayIso = today();
  const dueDate = rawInvoice.due_date || null;
  const overdue =
    outstandingMinor > 0 && dueDate !== null && dueDate < todayIso;
  let daysOverdue = 0;
  if (overdue) {
    daysOverdue = Math.max(
      0,
      Math.floor(
        (Date.parse(todayIso + "T00:00:00Z") -
          Date.parse(dueDate + "T00:00:00Z")) /
          86_400_000,
      ),
    );
  }
  const status =
    outstandingMinor === 0
      ? "paid"
      : overdue
        ? "overdue"
        : paidMinor > 0
          ? "partial"
          : "unpaid";
  return {
    id: rawInvoice.id,
    kind: rawInvoice.kind,
    debtor_id: rawInvoice.debtor_id,
    debtor: debtor
      ? { id: debtor.id, name: debtor.name, contact: debtor.contact }
      : null,
    counterparty_name: rawInvoice.counterparty_name,
    invoice_number: rawInvoice.invoice_number,
    issue_date: rawInvoice.issue_date,
    due_date: rawInvoice.due_date,
    currency: rawInvoice.currency,
    subtotal_minor: rawInvoice.subtotal_minor,
    tax_minor: rawInvoice.tax_minor,
    total_minor: rawInvoice.total_minor,
    paid_minor: paidMinor,
    outstanding_minor: outstandingMinor,
    status,
    is_overdue: overdue,
    days_overdue: daysOverdue,
    category: rawInvoice.category,
    notes: rawInvoice.notes,
    source_file_id: rawInvoice.source_file_id,
    source: rawInvoice.source,
    extraction_provider: rawInvoice.extraction_provider,
    extraction_job_id: rawInvoice.extraction_job_id,
    extraction: rawInvoice.extraction,
    lines: rawInvoice.lines || [],
    payments,
    created_at: rawInvoice.created_at,
    updated_at: rawInvoice.updated_at,
    version: rawInvoice.version,
  };
}

function debtorFromRaw(debtor) {
  const invoices = ledger.invoices
    .filter((invoice) => invoice.debtor_id === debtor.id)
    .map((invoice) => computeInvoice(invoice, debtor));
  const totalInvoicedMinor = invoices.reduce(
    (sum, invoice) => sum + invoice.total_minor,
    0,
  );
  const totalPaidMinor = invoices.reduce(
    (sum, invoice) => sum + invoice.paid_minor,
    0,
  );
  const outstandingMinor = invoices.reduce(
    (sum, invoice) => sum + invoice.outstanding_minor,
    0,
  );
  const overdueMinor = invoices.reduce(
    (sum, invoice) =>
      invoice.is_overdue ? sum + invoice.outstanding_minor : sum,
    0,
  );
  const openInvoiceCount = invoices.filter(
    (invoice) => invoice.outstanding_minor > 0,
  ).length;
  const paidDates = invoices
    .flatMap((invoice) => invoice.payments.map((payment) => payment.paid_on))
    .filter(Boolean)
    .sort();
  const lastPaidOn = paidDates.length ? paidDates[paidDates.length - 1] : null;
  return {
    id: debtor.id,
    name: debtor.name,
    contact: debtor.contact,
    notes: debtor.notes,
    archived_at: debtor.archived_at || null,
    created_at: debtor.created_at,
    updated_at: debtor.updated_at,
    invoice_count: invoices.length,
    open_invoice_count: openInvoiceCount,
    total_invoiced_minor: totalInvoicedMinor,
    total_paid_minor: totalPaidMinor,
    outstanding_minor: outstandingMinor,
    overdue_minor: overdueMinor,
    last_paid_on: lastPaidOn,
    invoices: [],
  };
}

function invoiceSummary(invoices) {
  const totalMinor = invoices.reduce(
    (sum, invoice) => sum + invoice.total_minor,
    0,
  );
  const paidMinor = invoices.reduce(
    (sum, invoice) => sum + invoice.paid_minor,
    0,
  );
  const outstandingMinor = invoices.reduce(
    (sum, invoice) => sum + invoice.outstanding_minor,
    0,
  );
  const overdueMinor = invoices.reduce(
    (sum, invoice) =>
      invoice.is_overdue ? sum + invoice.outstanding_minor : sum,
    0,
  );
  return {
    invoice_count: invoices.length,
    open_invoice_count: invoices.filter(
      (invoice) => invoice.outstanding_minor > 0,
    ).length,
    total_minor: totalMinor,
    paid_minor: paidMinor,
    outstanding_minor: outstandingMinor,
    overdue_minor: overdueMinor,
  };
}

function serializedInvoices() {
  const debtorMap = new Map(ledger.debtors.map((debtor) => [debtor.id, debtor]));
  return ledger.invoices
    .map((invoice) =>
      computeInvoice(invoice, debtorMap.get(invoice.debtor_id)),
    )
    .sort((left, right) =>
      right.issue_date.localeCompare(left.issue_date) ||
      right.created_at.localeCompare(left.created_at) ||
      right.id.localeCompare(left.id),
    );
}

function activeDebtors() {
  return ledger.debtors
    .filter((debtor) => !debtor.archived_at)
    .map(debtorFromRaw)
    .sort((left, right) => left.name.localeCompare(right.name));
}

function persist() {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(ledger));
  } catch {
    // Private browsing can reject localStorage; the in-memory ledger still works.
  }
}

function buildInitialLedger() {
  const entries = buildSampleLedger(today());
  const debtors = [];
  const invoices = [];
  entries.forEach((entry, debtorIndex) => {
    const debtorId = "sample-debtor-" + (debtorIndex + 1);
    const createdAt = now();
    debtors.push({
      id: debtorId,
      name: entry.debtor.name,
      contact: entry.debtor.contact || null,
      notes: null,
      archived_at: null,
      created_at: createdAt,
      updated_at: createdAt,
    });
    for (const invoiceData of entry.invoices) {
      const invoiceId =
        "sample-invoice-" + (invoiceData.invoice_number || randomId());
      const subtotalMinor = Math.round((invoiceData.subtotal || 0) * 100);
      const taxMinor = Math.round((invoiceData.tax || 0) * 100);
      const payments = (invoiceData.payments || []).map((payment, index) => ({
        id: "sample-payment-" + invoiceId + "-" + index,
        invoice_id: invoiceId,
        amount_minor: Math.round(payment.amount * 100),
        paid_on: payment.paid_on,
        method: payment.method || null,
        note: payment.note || null,
        idempotency_key: "sample-" + invoiceId + "-" + index,
        created_at: createdAt,
      }));
      invoices.push({
        id: invoiceId,
        kind: invoiceData.kind || "invoice",
        debtor_id: debtorId,
        counterparty_name: invoiceData.counterparty_name || "Aster Design Studio",
        invoice_number: invoiceData.invoice_number || null,
        issue_date: invoiceData.issue_date,
        due_date: invoiceData.due_date || null,
        currency: invoiceData.currency || "INR",
        subtotal_minor: subtotalMinor,
        tax_minor: taxMinor,
        total_minor: subtotalMinor + taxMinor,
        category: invoiceData.category || null,
        notes: invoiceData.notes || null,
        source_file_id: null,
        source: null,
        extraction_provider: null,
        extraction_job_id: null,
        extraction: null,
        lines: (invoiceData.lines || []).map((line, index) => ({
          id: invoiceId + "-line-" + index,
          position: index,
          description: line.description,
          quantity: line.quantity || null,
          unit_amount_minor: null,
          tax_minor: null,
          amount_minor: Math.round(line.amount * 100),
        })),
        payments,
        created_at: createdAt,
        updated_at: createdAt,
        version: 1,
      });
    }
  });
  return { version: 1, debtors, invoices };
}

function ensureLoaded() {
  if (ledger) return ledger;
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (stored) {
      const parsed = JSON.parse(stored);
      if (
        parsed &&
        parsed.version === 1 &&
        Array.isArray(parsed.debtors) &&
        Array.isArray(parsed.invoices)
      ) {
        ledger = parsed;
        return ledger;
      }
    }
  } catch {
    // Fall through to fresh example data.
  }
  ledger = buildInitialLedger();
  persist();
  return ledger;
}

function resolveDebtor(payload) {
  const debtorId = cleanText(payload.debtor_id, 120);
  if (debtorId) {
    const existing = ledger.debtors.find((debtor) => debtor.id === debtorId);
    if (!existing || existing.archived_at) {
      throw new LedgerApiError(
        "Choose a saved debtor or add a new debtor name.",
      );
    }
    return existing;
  }
  const name = cleanText(payload.debtor_name, 160, true);
  const existing = ledger.debtors.find(
    (debtor) =>
      !debtor.archived_at &&
      debtor.name.trim().toLowerCase() === name.toLowerCase(),
  );
  if (existing) {
    const contact = cleanText(payload.debtor_contact, 200);
    if (contact) {
      existing.contact = contact;
      existing.updated_at = now();
    }
    return existing;
  }
  const createdAt = now();
  const debtor = {
    id: randomId(),
    name,
    contact: cleanText(payload.debtor_contact, 200),
    notes: null,
    archived_at: null,
    created_at: createdAt,
    updated_at: createdAt,
  };
  ledger.debtors.push(debtor);
  return debtor;
}

function parseAmounts(payload, existing = null) {
  const subtotalGiven = minorField(payload, "subtotal_minor", "subtotal");
  const taxGiven = minorField(payload, "tax_minor", "tax");
  let totalGiven = minorField(payload, "total_minor", "total");
  if (
    totalGiven === undefined &&
    subtotalGiven === undefined &&
    taxGiven === undefined &&
    existing
  ) {
    totalGiven = existing.total_minor;
  }
  const totalMinor =
    totalGiven ??
    (subtotalGiven !== undefined || taxGiven !== undefined
      ? (subtotalGiven || 0) + (taxGiven || 0)
      : undefined);
  if (totalMinor === undefined) {
    throw new LedgerApiError("Enter the invoice total.");
  }
  if (totalMinor <= 0) {
    throw new LedgerApiError("The invoice total must be greater than zero.");
  }
  let subtotalMinor;
  let taxMinor;
  if (subtotalGiven !== undefined && taxGiven !== undefined) {
    subtotalMinor = subtotalGiven;
    taxMinor = taxGiven;
  } else if (subtotalGiven !== undefined && subtotalGiven <= totalMinor) {
    subtotalMinor = subtotalGiven;
    taxMinor = totalMinor - subtotalGiven;
  } else if (taxGiven !== undefined && taxGiven <= totalMinor) {
    subtotalMinor = totalMinor - taxGiven;
    taxMinor = taxGiven;
  } else if (!existing) {
    subtotalMinor = totalMinor;
    taxMinor = 0;
  } else if (totalMinor === existing.total_minor) {
    subtotalMinor = existing.subtotal_minor;
    taxMinor = existing.tax_minor;
  } else {
    subtotalMinor = totalMinor;
    taxMinor = 0;
  }
  if (subtotalMinor < 0 || taxMinor < 0) {
    throw new LedgerApiError(
      "Subtotal and tax cannot be greater than the invoice total.",
    );
  }
  if (subtotalMinor + taxMinor !== totalMinor) {
    throw new LedgerApiError(
      "subtotal plus tax must equal the invoice total.",
    );
  }
  return { subtotalMinor, taxMinor, totalMinor };
}

function parseLines(lines) {
  if (lines === undefined) return undefined;
  if (!Array.isArray(lines)) {
    throw new LedgerApiError("lines must be an array.");
  }
  if (lines.length > 100) {
    throw new LedgerApiError("An invoice can include at most 100 line items.");
  }
  return lines.map((line, index) => {
    if (!line || typeof line !== "object") {
      throw new LedgerApiError("Each line item must be an object.");
    }
    const description = cleanText(line.description, 500, true);
    const amountMinor =
      minorField(line, "amount_minor", "amount") ??
      minorField(line, "total_minor", "total") ??
      0;
    const quantityValue = Number(line.quantity);
    const quantity =
      Number.isFinite(quantityValue) && quantityValue > 0
        ? quantityValue
        : null;
    const unitMinor = minorField(line, "unit_amount_minor", "unit_amount");
    const taxMinor = minorField(line, "tax_minor", "tax");
    return {
      id: randomId(),
      position: index,
      description,
      quantity,
      unit_amount_minor: unitMinor === undefined ? null : unitMinor,
      tax_minor: taxMinor === undefined ? null : taxMinor,
      amount_minor: amountMinor,
    };
  });
}

function payloadStatusFields(payload) {
  return {
    extraction_provider:
      cleanText(payload.extraction_provider, 40, false) || null,
    extraction_job_id:
      cleanText(payload.extraction_job_id, 160, false) || null,
    extraction:
      payload.extraction && typeof payload.extraction === "object"
        ? payload.extraction
        : null,
  };
}

function findInvoice(invoiceId) {
  const invoice = ledger.invoices.find((item) => item.id === invoiceId);
  if (!invoice) throw new LedgerApiError("Invoice not found.", 404, "NOT_FOUND");
  return invoice;
}

function findDebtor(debtorId) {
  const debtor = ledger.debtors.find((item) => item.id === debtorId);
  if (!debtor) throw new LedgerApiError("Debtor not found.", 404, "NOT_FOUND");
  return debtor;
}

function serializeInvoiceById(invoiceId) {
  const invoice = findInvoice(invoiceId);
  const debtor = ledger.debtors.find((item) => item.id === invoice.debtor_id);
  return flattenInvoice(computeInvoice(invoice, debtor));
}

function invalidatePendingSource(sourceId) {
  if (sourceId) pendingSources.delete(sourceId);
}

export const api = {
  async invoices() {
    ensureLoaded();
    const invoices = serializedInvoices().map(flattenInvoice);
    return { invoices, summary: invoiceSummary(invoices) };
  },

  async debtors() {
    ensureLoaded();
    const debtors = activeDebtors();
    const summary = {
      debtor_count: debtors.length,
      open_invoice_count: debtors.reduce(
        (sum, debtor) => sum + debtor.open_invoice_count,
        0,
      ),
      total_outstanding_minor: debtors.reduce(
        (sum, debtor) => sum + debtor.outstanding_minor,
        0,
      ),
      overdue_minor: debtors.reduce(
        (sum, debtor) => sum + debtor.overdue_minor,
        0,
      ),
    };
    return { debtors, summary };
  },

  async createDebtor(payload) {
    ensureLoaded();
    const name = cleanText(payload.name, 160, true);
    const duplicate = ledger.debtors.find(
      (debtor) =>
        !debtor.archived_at &&
        debtor.name.trim().toLowerCase() === name.toLowerCase(),
    );
    if (duplicate) {
      throw new LedgerApiError(
        "A debtor with that name already exists. Open the existing debtor instead.",
        409,
        "DEBTOR_ALREADY_EXISTS",
      );
    }
    const createdAt = now();
    const debtor = {
      id: randomId(),
      name,
      contact: cleanText(payload.contact, 200),
      notes: cleanText(payload.notes, 1000),
      archived_at: null,
      created_at: createdAt,
      updated_at: createdAt,
    };
    ledger.debtors.push(debtor);
    persist();
    return debtorFromRaw(debtor);
  },

  async updateDebtor(debtorId, payload) {
    ensureLoaded();
    const debtor = findDebtor(debtorId);
    if (debtor.archived_at) {
      throw new LedgerApiError("That debtor is archived.", 409, "DEBTOR_ARCHIVED");
    }
    if (payload.name !== undefined) {
      const name = cleanText(payload.name, 160, true);
      const duplicate = ledger.debtors.find(
        (item) =>
          item.id !== debtorId &&
          !item.archived_at &&
          item.name.trim().toLowerCase() === name.toLowerCase(),
      );
      if (duplicate) {
        throw new LedgerApiError(
          "A debtor with that name already exists. Open the existing debtor instead.",
          409,
          "DEBTOR_ALREADY_EXISTS",
        );
      }
      debtor.name = name;
    }
    if ("contact" in payload) {
      debtor.contact = cleanText(payload.contact, 200);
    }
    if ("notes" in payload) {
      debtor.notes = cleanText(payload.notes, 1000);
    }
    debtor.updated_at = now();
    persist();
    return debtorFromRaw(debtor);
  },

  async archiveDebtor(debtorId) {
    ensureLoaded();
    const debtor = findDebtor(debtorId);
    if (debtor.archived_at) return { success: true, debtor_id: debtorId };
    const view = debtorFromRaw(debtor);
    if (view.outstanding_minor > 0) {
      throw new LedgerApiError(
        "Settle the open invoices before archiving this debtor.",
        409,
        "DEBTOR_HAS_OUTSTANDING",
      );
    }
    debtor.archived_at = now();
    debtor.updated_at = now();
    persist();
    return { success: true, debtor_id: debtorId };
  },

  async createInvoice(payload) {
    ensureLoaded();
    const kind = cleanText(payload.kind, 20) || "invoice";
    if (!KINDS.includes(kind.toLowerCase())) {
      throw new LedgerApiError("kind must be invoice, bill or receipt.");
    }
    const updatedKind = kind.toLowerCase();
    const debtor = resolveDebtor(payload);
    const counterpartyName = cleanText(
      payload.counterparty_name,
      200,
      false,
    ) || debtor.name;
    const issueDate = cleanText(payload.issue_date, 10) || today();
    if (!isIsoDate(issueDate)) {
      throw new LedgerApiError("issue_date must be a valid date.");
    }
    const dueDate = cleanText(payload.due_date, 10);
    if (dueDate && (!isIsoDate(dueDate) || dueDate < issueDate)) {
      throw new LedgerApiError(
        "The due date cannot be before the invoice date.",
      );
    }
    const currency = (cleanText(payload.currency, 8) || "INR").toUpperCase();
    if (!CURRENCIES.includes(currency)) {
      throw new LedgerApiError("Currency must be INR, USD, EUR or GBP.");
    }
    const { subtotalMinor, taxMinor, totalMinor } = parseAmounts(payload);
    const lines = parseLines(payload.lines) || [];
    const statusFields = payloadStatusFields(payload);
    const createdAt = now();
    const invoiceId = randomId();
    let sourceMeta = null;
    if (payload.source_file_id) {
      const pending = pendingSources.get(payload.source_file_id);
      if (!pending) {
        throw new LedgerApiError("The scanned document could not be found.");
      }
      sourceMeta = {
        id: payload.source_file_id,
        filename: pending.filename,
        mime_type: pending.mime,
        size_bytes: pending.size,
        created_at: pending.created_at,
        url: pending.url || null,
      };
      sourceBlobs.set(invoiceId, pending);
      pendingSources.delete(payload.source_file_id);
    } else if (payload.source_file_id) {
      throw new LedgerApiError("The scanned document could not be found.");
    }
    const invoice = {
      id: invoiceId,
      kind: updatedKind,
      debtor_id: debtor.id,
      counterparty_name: counterpartyName,
      invoice_number: cleanText(payload.invoice_number, 80),
      issue_date: issueDate,
      due_date: dueDate,
      currency,
      subtotal_minor: subtotalMinor,
      tax_minor: taxMinor,
      total_minor: totalMinor,
      category: cleanText(payload.category, 80),
      notes: cleanText(payload.notes, 1000),
      source_file_id: payload.source_file_id || null,
      source: sourceMeta,
      extraction_provider: statusFields.extraction_provider,
      extraction_job_id: statusFields.extraction_job_id,
      extraction: statusFields.extraction,
      lines,
      payments: [],
      created_at: createdAt,
      updated_at: createdAt,
      version: 1,
    };
    ledger.invoices.push(invoice);
    persist();
    return serializeInvoiceById(invoiceId);
  },

  async updateInvoice(invoiceId, payload) {
    ensureLoaded();
    const invoice = findInvoice(invoiceId);
    if (
      payload.version !== undefined &&
      Number(payload.version) !== invoice.version
    ) {
      throw new LedgerApiError(
        "This invoice changed since you loaded it. Refresh and try again.",
        409,
        "INVOICE_VERSION_STALE",
      );
    }
    const { subtotalMinor, taxMinor, totalMinor } = parseAmounts(
      payload,
      invoice,
    );
    const paidMinor = (invoice.payments || []).reduce(
      (sum, payment) => sum + payment.amount_minor,
      0,
    );
    if (totalMinor < paidMinor) {
      throw new LedgerApiError(
        "The invoice total cannot be less than the payments already recorded.",
      );
    }
    if (payload.counterparty_name !== undefined) {
      invoice.counterparty_name =
        cleanText(payload.counterparty_name, 200, false) ||
        invoice.counterparty_name;
    }
    if ("invoice_number" in payload) {
      invoice.invoice_number = cleanText(payload.invoice_number, 80);
    }
    if (payload.issue_date !== undefined) {
      const issueDate = cleanText(payload.issue_date, 10) || invoice.issue_date;
      if (!isIsoDate(issueDate)) {
        throw new LedgerApiError("issue_date must be a valid date.");
      }
      invoice.issue_date = issueDate;
    }
    if ("due_date" in payload) {
      invoice.due_date = cleanText(payload.due_date, 10);
    }
    if (
      invoice.due_date &&
      (!isIsoDate(invoice.due_date) ||
        invoice.due_date < invoice.issue_date)
    ) {
      throw new LedgerApiError(
        "The due date cannot be before the invoice date.",
      );
    }
    if (payload.currency !== undefined) {
      const currency = (
        cleanText(payload.currency, 8) || "INR"
      ).toUpperCase();
      if (!CURRENCIES.includes(currency)) {
        throw new LedgerApiError("Currency must be INR, USD, EUR or GBP.");
      }
      invoice.currency = currency;
    }
    if ("category" in payload) {
      invoice.category = cleanText(payload.category, 80);
    }
    if ("notes" in payload) {
      invoice.notes = cleanText(payload.notes, 1000);
    }
    if ("lines" in payload) {
      invoice.lines = parseLines(payload.lines) || [];
    }
    invoice.subtotal_minor = subtotalMinor;
    invoice.tax_minor = taxMinor;
    invoice.total_minor = totalMinor;
    invoice.updated_at = now();
    invoice.version += 1;
    persist();
    return serializeInvoiceById(invoiceId);
  },

  async deleteInvoice(invoiceId) {
    ensureLoaded();
    const invoice = findInvoice(invoiceId);
    if ((invoice.payments || []).length > 0) {
      throw new LedgerApiError(
        "Undo the recorded payments before deleting this invoice.",
        409,
        "INVOICE_HAS_PAYMENTS",
      );
    }
    ledger.invoices = ledger.invoices.filter((item) => item.id !== invoiceId);
    sourceBlobs.delete(invoiceId);
    persist();
    return {
      success: true,
      invoice_id: invoiceId,
      deleted_at: now(),
    };
  },

  async invoiceSource(invoiceId) {
    ensureLoaded();
    const invoice = findInvoice(invoiceId);
    const source = sourceBlobs.get(invoiceId);
    if (!source) {
      if (invoice.source?.url) {
        const response = await fetch(invoice.source.url, { cache: "no-store" });
        if (response.ok) return response.blob();
      }
      throw new LedgerApiError(
        "The source preview is not available for this invoice.",
        404,
        "SOURCE_PREVIEW_UNAVAILABLE",
      );
    }
    return source.blob;
  },

  async createPayment(invoiceId, payload, idempotencyKey) {
    ensureLoaded();
    const invoice = findInvoice(invoiceId);
    const payments = invoice.payments || [];
    if (idempotencyKey) {
      const replay = payments.find(
        (payment) => payment.idempotency_key === idempotencyKey,
      );
      if (replay) {
        return {
          invoice: serializeInvoiceById(invoiceId),
          payment: flattenInvoice({
            ...computeInvoice(invoice, null),
            payments: [replay],
          }).payments[0],
          idempotent_replay: true,
        };
      }
    }
    const amountMinor =
      minorField(payload, "amount_minor", "amount") ??
      null;
    if (amountMinor === null || amountMinor <= 0) {
      throw new LedgerApiError(
        "The payment amount must be greater than zero.",
      );
    }
    const paidMinor = payments.reduce(
      (sum, payment) => sum + payment.amount_minor,
      0,
    );
    const outstandingMinor = Math.max(0, invoice.total_minor - paidMinor);
    if (outstandingMinor <= 0) {
      throw new LedgerApiError(
        "This invoice is already paid in full.",
        409,
        "INVOICE_ALREADY_PAID",
      );
    }
    if (amountMinor > outstandingMinor) {
      throw new LedgerApiError(
        "The payment cannot exceed the amount still outstanding on this invoice.",
      );
    }
    const paidOn = cleanText(payload.paid_on, 10) || today();
    if (!isIsoDate(paidOn)) {
      throw new LedgerApiError("paid_on must be a valid date.");
    }
    if (paidOn > today()) {
      throw new LedgerApiError("The payment date cannot be in the future.");
    }
    const payment = {
      id: randomId(),
      invoice_id: invoiceId,
      amount_minor: amountMinor,
      paid_on: paidOn,
      method: cleanText(payload.method, 40),
      note: cleanText(payload.note, 300),
      idempotency_key: idempotencyKey || null,
      created_at: now(),
    };
    invoice.payments = [...payments, payment];
    invoice.updated_at = now();
    persist();
    return {
      invoice: serializeInvoiceById(invoiceId),
      payment: { ...payment, amount: payment.amount_minor / 100 },
      idempotent_replay: false,
    };
  },

  async deletePayment(invoiceId, paymentId) {
    ensureLoaded();
    const invoice = findInvoice(invoiceId);
    const payments = invoice.payments || [];
    if (!payments.some((payment) => payment.id === paymentId)) {
      throw new LedgerApiError("Payment not found.", 404, "NOT_FOUND");
    }
    invoice.payments = payments.filter((payment) => payment.id !== paymentId);
    invoice.updated_at = now();
    persist();
    return {
      success: true,
      payment_id: paymentId,
      invoice: serializeInvoiceById(invoiceId),
    };
  },

  registerFeaturedBillScan(file) {
    const sourceId = "source-" + randomId();
    pendingSources.set(sourceId, {
      blob: file,
      filename: prebuilt.featuredBill.filename,
      mime: prebuilt.featuredBill.mimeType,
      size: file.size,
      created_at: now(),
      url: prebuilt.featuredBill.assetPath,
    });
    return {
      status: prebuilt.featuredBill.status,
      provider: "sarvam",
      job_id: prebuilt.featuredBill.jobId,
      fields: prebuilt.featuredBill.fields,
      annotations: prebuilt.featuredBill.annotations,
      usage: prebuilt.featuredBill.usage,
      source_file_id: sourceId,
      prebuilt: true,
    };
  },

  async transcribeFeaturedVoiceNote() {
    const note = prebuilt.featuredVoiceNote;
    return {
      text: note.transcript,
      transcript: note.transcript,
      language_code: note.languageCode,
      model: note.model,
      degraded: false,
      provider: "sarvam",
      prebuilt: true,
    };
  },

  async narrateSummary(languageCode) {
    ensureLoaded();
    const invoices = serializedInvoices();
    const summary = invoiceSummary(invoices);
    const debtors = activeDebtors();
    const owing = debtors.filter((debtor) => debtor.outstanding_minor > 0);
    const top = owing.reduce(
      (largest, debtor) =>
        !largest || debtor.outstanding_minor > largest.outstanding_minor
          ? debtor
          : largest,
      null,
    );
    const narration = buildSummaryNarration({
      outstanding_minor: summary.outstanding_minor,
      overdue_minor: summary.overdue_minor,
      open_invoice_count: summary.open_invoice_count,
      owing_debtor_count: owing.length,
      ...(top
        ? {
            top_debtor_name: top.name,
            top_debtor_outstanding_minor: top.outstanding_minor,
          }
        : {}),
    });
    const prepared = prebuiltSummaryNarration(languageCode, narration.english);
    if (prepared) return prepared;
    return deviceNarration(
      narration.english,
      languageCode,
      "This balance changed after the featured example, so the updated summary is read with your device voice.",
    );
  },

  async narrateDebtor(debtorId, languageCode) {
    ensureLoaded();
    const rawDebtor = findDebtor(debtorId);
    const debtor = debtorFromRaw(rawDebtor);
    const narration = buildDebtorNarration({
      name: debtor.name,
      outstanding_minor: debtor.outstanding_minor,
      overdue_minor: debtor.overdue_minor,
      open_invoice_count: debtor.open_invoice_count,
      total_paid_minor: debtor.total_paid_minor,
      ...(debtor.last_paid_on ? { last_paid_on: debtor.last_paid_on } : {}),
    });
    const prepared = prebuiltDebtorNarration(
      debtor.name,
      languageCode,
      narration.english,
    );
    if (prepared) return prepared;
    return deviceNarration(
      narration.english,
      languageCode,
      "This balance changed after the featured example, so the updated summary is read with your device voice.",
    );
  },
};

export function resetDemoLedger() {
  pendingSources.clear();
  sourceBlobs.clear();
  ledger = buildInitialLedger();
  persist();
}

export { invalidatePendingSource };
