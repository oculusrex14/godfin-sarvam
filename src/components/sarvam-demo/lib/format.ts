/* eslint-disable @typescript-eslint/ban-ts-comment */
// @ts-nocheck
export const LANGUAGES = [
  ["en-IN", "English"],
  ["hi-IN", "हिन्दी · Hindi"],
  ["ta-IN", "தமிழ் · Tamil"],
  ["te-IN", "తెలుగు · Telugu"],
  ["bn-IN", "বাংলা · Bengali"],
  ["mr-IN", "मराठी · Marathi"],
  ["gu-IN", "ગુજરાતી · Gujarati"],
  ["kn-IN", "ಕನ್ನಡ · Kannada"],
  ["ml-IN", "മലയാളം · Malayalam"],
  ["pa-IN", "ਪੰਜਾਬੀ · Punjabi"],
  ["od-IN", "ଓଡ଼ିଆ · Odia"],
];

export const DOCUMENT_LANGUAGES = [
  ["indic", "Auto-detect Indic script"],
  ...LANGUAGES,
];

export const STATUS_LABELS = {
  unpaid: "Unpaid",
  partial: "Part paid",
  overdue: "Overdue",
  paid: "Paid",
};

export function money(minor, currency = "INR") {
  if (minor === null || minor === undefined || !Number.isFinite(Number(minor))) return "—";
  return new Intl.NumberFormat(currency === "INR" ? "en-IN" : "en-US", {
    style: "currency",
    currency,
    maximumFractionDigits: 2,
  }).format(Number(minor) / 100);
}

export function toMinor(value) {
  const raw = String(value ?? "").replaceAll(",", "").trim();
  if (!raw) return null;
  const parsed = Number(raw);
  if (!Number.isFinite(parsed) || parsed < 0) return null;
  return Math.round(parsed * 100);
}

export function fromMinor(minor) {
  if (minor === null || minor === undefined) return "";
  return (Number(minor) / 100).toFixed(2);
}

export function dateLabel(iso) {
  if (!iso) return "No due date";
  const parsed = new Date(iso + "T00:00:00Z");
  if (Number.isNaN(parsed.getTime())) return iso;
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(parsed);
}

export function citation(annotations, key) {
  let item = annotations?.[key];
  if (Array.isArray(item)) item = item[0];
  if (!item || typeof item !== "object") return "";
  const confidence = Number(item.confidence);
  const page = item.sources?.[0]?.page_num || item.page_num;
  const parts = [];
  if (Number.isFinite(confidence)) {
    const percent = confidence <= 1 ? Math.round(confidence * 100) : Math.round(confidence);
    parts.push(percent + "% confidence");
  }
  if (page) parts.push("page " + page);
  return parts.join(" · ");
}

export function normalizeScanMoney(fields) {
  let subtotalMinor = fields?.subtotal_minor ?? null;
  let taxMinor = fields?.tax_minor ?? null;
  let totalMinor = fields?.total_minor ?? null;
  if (totalMinor === null && subtotalMinor !== null) {
    totalMinor = subtotalMinor + (taxMinor ?? 0);
  }
  if (totalMinor !== null) {
    if (subtotalMinor === null && taxMinor !== null && taxMinor <= totalMinor) {
      subtotalMinor = totalMinor - taxMinor;
    }
    if (subtotalMinor === null) subtotalMinor = totalMinor;
    if (taxMinor === null) taxMinor = Math.max(0, totalMinor - subtotalMinor);
    if (subtotalMinor + taxMinor !== totalMinor) {
      if (taxMinor <= totalMinor) {
        subtotalMinor = totalMinor - taxMinor;
      } else {
        taxMinor = totalMinor;
        subtotalMinor = 0;
      }
    }
  }
  return {
    subtotal: fromMinor(subtotalMinor ?? 0),
    tax: fromMinor(taxMinor ?? 0),
  };
}

export function lineItemsForForm(lines = []) {
  return lines.map((line) => {
    const amountMinor =
      line.amount_minor ?? (Number.isFinite(Number(line.amount)) ? Math.round(Number(line.amount) * 100) : null);
    return {
      description: line.description || "",
      quantity: line.quantity ? String(line.quantity) : "1",
      amount: fromMinor(amountMinor),
    };
  });
}
