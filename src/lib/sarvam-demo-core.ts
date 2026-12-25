export const SARVAM_DEMO_LANGUAGES = [
  "bn-IN",
  "en-IN",
  "gu-IN",
  "hi-IN",
  "kn-IN",
  "ml-IN",
  "mr-IN",
  "od-IN",
  "pa-IN",
  "ta-IN",
  "te-IN",
] as const;

export type SarvamDemoLanguage = (typeof SARVAM_DEMO_LANGUAGES)[number];

export const MAX_DOCUMENT_BYTES = 4 * 1024 * 1024;
export const MAX_AUDIO_BYTES = 4 * 1024 * 1024;
export const MAX_JSON_BYTES = 8 * 1024 * 1024;
export const MAX_DOCUMENT_POLLS = 75;
export const DOCUMENT_POLL_MS = 600;
export const DOCUMENT_POLL_TIMEOUT_MS = 50_000;

export class SarvamDemoError extends Error {
  readonly status: number;
  readonly code: string;
  readonly retriable: boolean;

  constructor(
    status: number,
    code: string,
    message: string,
    retriable = false,
  ) {
    super(message);
    this.name = "SarvamDemoError";
    this.status = status;
    this.code = code;
    this.retriable = retriable;
  }
}

export function validationError(message: string): SarvamDemoError {
  return new SarvamDemoError(422, "VALIDATION_ERROR", message);
}

export function isSupportedLanguage(
  value: string,
): value is SarvamDemoLanguage {
  return (SARVAM_DEMO_LANGUAGES as readonly string[]).includes(value);
}

export function validatedLanguage(
  value: string,
  allowIndicAuto = false,
): string {
  const code = value.trim();
  if (
    isSupportedLanguage(code) ||
    (allowIndicAuto && (code === "indic" || code === "en-IN"))
  ) {
    return code;
  }
  throw validationError("Choose one of the supported Indian languages.");
}

export function voiceForLanguage(languageCode: string): {
  model: string;
  speaker: string;
} {
  const speakers: Record<string, string> = {
    "en-IN": "sarang_en_narration",
    "hi-IN": "ishita_hi_banking",
    "bn-IN": "roopa_bn_conversational",
    "gu-IN": "pooja_gu_customer",
    "kn-IN": "chaitra_kn_narration",
    "ml-IN": "sreejith_ml_customer",
    "mr-IN": "neha_mr_narration",
    "od-IN": "ipsita_or_customer",
    "pa-IN": "harpreet_pa_narration",
    "ta-IN": "meenakshi_ta_narration",
    "te-IN": "kavitha_te_narration",
  };
  return {
    model: "bulbul:v4-flash",
    speaker: speakers[languageCode] || speakers["en-IN"],
  };
}

function isLoopback(url: URL): boolean {
  return ["127.0.0.1", "localhost", "::1", "[::1]"].includes(url.hostname);
}

export function validateSarvamBaseUrl(raw: string): string {
  const trimmed = raw.trim().replace(/\/+$/, "");
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new SarvamDemoError(
      500,
      "SARVAM_CONFIG_INVALID",
      "The Sarvam service address is invalid.",
    );
  }
  if (
    parsed.username ||
    parsed.password ||
    parsed.search ||
    parsed.hash ||
    (parsed.pathname !== "/" && parsed.pathname !== "")
  ) {
    throw new SarvamDemoError(
      500,
      "SARVAM_CONFIG_INVALID",
      "The Sarvam service address contains unsupported parts.",
    );
  }
  if (
    parsed.protocol !== "https:" &&
    !(parsed.protocol === "http:" && isLoopback(parsed))
  ) {
    throw new SarvamDemoError(
      500,
      "SARVAM_CONFIG_INVALID",
      "Sarvam requests must use HTTPS, except for loopback test fixtures.",
    );
  }
  return trimmed;
}

export function documentSchema() {
  return {
    type: "object",
    properties: {
      document_type: {
        type: "string",
        enum: ["invoice", "bill", "receipt"],
        description: "The type of document shown on the page",
      },
      counterparty_name: {
        type: "string",
        description:
          "Seller or vendor name, or the customer billed when the user issued the invoice",
      },
      debtor_name: {
        type: "string",
        description:
          "Customer or person who owes payment on an invoice issued by the user",
      },
      invoice_number: {
        type: "string",
        description: "Invoice, bill or receipt number",
      },
      issue_date: {
        type: "string",
        description: "Document date in YYYY-MM-DD format",
      },
      due_date: {
        type: "string",
        description: "Payment due date in YYYY-MM-DD format when shown",
      },
      currency: {
        type: "string",
        enum: ["INR", "USD", "EUR", "GBP"],
        description:
          "Currency printed on the document; use INR when no currency is printed",
      },
      subtotal: { type: "number", description: "Amount before tax" },
      tax: { type: "number", description: "Total tax or GST amount" },
      total_amount: {
        type: "number",
        description: "Final amount payable or paid including tax",
      },
      line_items: {
        type: "array",
        items: {
          type: "object",
          properties: {
            description: { type: "string" },
            quantity: { type: "number" },
            amount: { type: "number" },
          },
          required: ["description", "amount"],
        },
      },
    },
    required: ["counterparty_name", "total_amount"],
  };
}

export function sniffDocumentMime(bytes: Uint8Array): string | null {
  if (
    bytes.length >= 3 &&
    bytes[0] === 0xff &&
    bytes[1] === 0xd8 &&
    bytes[2] === 0xff
  ) {
    return "image/jpeg";
  }
  if (
    bytes.length >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return "image/png";
  }
  if (
    bytes.length >= 12 &&
    String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" &&
    String.fromCharCode(...bytes.slice(8, 12)) === "WEBP"
  ) {
    return "image/webp";
  }
  if (
    bytes.length >= 5 &&
    String.fromCharCode(...bytes.slice(0, 5)) === "%PDF-"
  ) {
    return "application/pdf";
  }
  return null;
}

export function normalizeAudioMime(
  rawMime: string,
  filename: string,
): string | null {
  const mime = rawMime.split(";")[0]?.trim().toLowerCase() || "";
  const allowed = new Set([
    "audio/webm",
    "audio/wav",
    "audio/x-wav",
    "audio/mpeg",
    "audio/mp4",
    "audio/ogg",
    "audio/flac",
    "audio/aac",
    "audio/amr",
    "audio/x-ms-wma",
  ]);
  if (allowed.has(mime)) return mime;
  if (mime && mime !== "application/octet-stream") return null;
  const extension = filename.split(".").pop()?.toLowerCase() || "";
  const byExtension: Record<string, string> = {
    webm: "audio/webm",
    wav: "audio/wav",
    mp3: "audio/mpeg",
    m4a: "audio/mp4",
    mp4: "audio/mp4",
    ogg: "audio/ogg",
    opus: "audio/ogg",
    flac: "audio/flac",
    aac: "audio/aac",
    amr: "audio/amr",
    wma: "audio/x-ms-wma",
  };
  return byExtension[extension] || null;
}

function normalizedDigits(text: string): string {
  return Array.from(text)
    .map((character) => {
      const code = character.codePointAt(0) || 0;
      const ranges: Array<[number, number]> = [
        [0x0966, 0x096f],
        [0x09e6, 0x09ef],
        [0x0a66, 0x0a6f],
        [0x0ae6, 0x0aef],
        [0x0b66, 0x0b6f],
        [0x0be6, 0x0bef],
        [0x0c66, 0x0c6f],
        [0x0ce6, 0x0cef],
        [0x0d66, 0x0d6f],
      ];
      for (const [start, end] of ranges) {
        if (code >= start && code <= end) {
          return String.fromCharCode("0".charCodeAt(0) + (code - start));
        }
      }
      return character;
    })
    .join("");
}

function numericTokens(text: string): string[] {
  return (
    normalizedDigits(text).match(/\d+(?:,\d{2,3})*(?:\.\d+)?/g) || []
  )
    .map((token) => token.replaceAll(",", ""))
    .sort();
}

export function numbersPreserved(
  source: string,
  translated: string,
): boolean {
  const left = numericTokens(source);
  const right = numericTokens(translated);
  return (
    left.length === right.length &&
    left.every((value, index) => value === right[index])
  );
}

export function rupeeNumber(minor: number): string {
  const raw = String(Math.trunc(minor / 100));
  if (raw.length <= 3) return raw;
  const split = raw.length - 3;
  const head = raw.slice(0, split);
  const chunks: string[] = [];
  for (let index = head.length; index > 0; index -= 2) {
    chunks.unshift(head.slice(Math.max(0, index - 2), index));
  }
  return chunks.join(",") + "," + raw.slice(split);
}

export function renderNarrationTemplate(
  template: string,
  values: Array<[string, string]>,
): string {
  let output = template;
  for (const [key, value] of values) {
    output = output.replaceAll("{{" + key + "}}", value);
  }
  return output;
}

function appendMoney(
  templateParts: string[],
  values: Array<[string, string]>,
  key: string,
  minor: number,
) {
  const rupeesKey = key + "_rupees";
  templateParts.push("{{" + rupeesKey + "}} rupees");
  values.push([rupeesKey, rupeeNumber(minor)]);
  const paise = minor % 100;
  if (paise > 0) {
    const paiseKey = key + "_paise";
    templateParts.push(" and ", "{{" + paiseKey + "}} paise");
    values.push([paiseKey, String(paise)]);
  }
}

export type SummaryNarrationData = {
  outstanding_minor: number;
  overdue_minor: number;
  open_invoice_count: number;
  owing_debtor_count: number;
  top_debtor_name?: string;
  top_debtor_outstanding_minor?: number;
};

export type DebtorNarrationData = {
  name: string;
  outstanding_minor: number;
  overdue_minor: number;
  open_invoice_count: number;
  total_paid_minor: number;
  last_paid_on?: string;
};

export function buildSummaryNarration(data: SummaryNarrationData) {
  const values: Array<[string, string]> = [];
  if (data.outstanding_minor <= 0) {
    const template = "No outstanding money from customers is recorded.";
    return { template, values, english: template };
  }
  const templateParts = ["Outstanding money from customers: "];
  appendMoney(
    templateParts,
    values,
    "total",
    data.outstanding_minor,
  );
  templateParts.push(".");
  if (data.overdue_minor > 0) {
    templateParts.push(" Amount that is past its due date: ");
    appendMoney(templateParts, values, "overdue", data.overdue_minor);
    templateParts.push(".");
  }
  if (
    data.top_debtor_name &&
    (data.top_debtor_outstanding_minor || 0) > 0
  ) {
    templateParts.push(" {{top_name}} owes ");
    appendMoney(
      templateParts,
      values,
      "top",
      data.top_debtor_outstanding_minor || 0,
    );
    templateParts.push(".");
    values.push(["top_name", data.top_debtor_name]);
  }
  templateParts.push(
    " Open invoices: {{open_count}}. Customers who owe money: {{debtor_count}}.",
  );
  values.push(["open_count", String(data.open_invoice_count)]);
  values.push(["debtor_count", String(data.owing_debtor_count)]);
  const template = templateParts.join("");
  return {
    template,
    values,
    english: renderNarrationTemplate(template, values),
  };
}

function narrationDate(value: string | undefined): string | undefined {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  const [year, month, day] = value.split("-").map(Number);
  const months = [
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December",
  ];
  return `${day} ${months[month - 1]} ${year}`;
}

export function buildDebtorNarration(data: DebtorNarrationData) {
  const values: Array<[string, string]> = [["name", data.name]];
  if (data.outstanding_minor <= 0) {
    const template = "{{name}} has no outstanding balance.";
    return {
      template,
      values,
      english: renderNarrationTemplate(template, values),
    };
  }
  const templateParts = ["{{name}} owes "];
  appendMoney(
    templateParts,
    values,
    "outstanding",
    data.outstanding_minor,
  );
  templateParts.push(
    " across ",
    "{{open_count}}",
    " open invoice",
    data.open_invoice_count === 1 ? "" : "s",
    ".",
  );
  values.push(["open_count", String(data.open_invoice_count)]);
  if (data.overdue_minor > 0) {
    templateParts.push(" ");
    appendMoney(templateParts, values, "overdue", data.overdue_minor);
    templateParts.push(" is overdue.");
  }
  if (data.total_paid_minor > 0) {
    templateParts.push(" Payments received total ");
    appendMoney(templateParts, values, "paid", data.total_paid_minor);
    templateParts.push(".");
  } else {
    templateParts.push(" No payments have been recorded yet.");
  }
  if (data.last_paid_on) {
    templateParts.push(
      " The last payment recorded was on {{last_paid_on}}.",
    );
    values.push(["last_paid_on", narrationDate(data.last_paid_on) || data.last_paid_on]);
  }
  const template = templateParts.join("");
  return {
    template,
    values,
    english: renderNarrationTemplate(template, values),
  };
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function safeName(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (
    !trimmed ||
    trimmed.length > 160 ||
    trimmed.includes("{{") ||
    trimmed.includes("}}")
  ) {
    return null;
  }
  return trimmed;
}

function readNonNegativeInteger(
  record: Record<string, unknown>,
  key: string,
  max = 100_000_000_000_000,
): number {
  const value = record[key];
  if (
    typeof value !== "number" ||
    !Number.isInteger(value) ||
    value < 0 ||
    value > max
  ) {
    throw validationError(
      key + " must be a non-negative integer within the supported range.",
    );
  }
  return value;
}

function readIsoDate(value: unknown): string | undefined {
  if (value === undefined || value === null || value === "") {
    return undefined;
  }
  if (
    typeof value !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(value) ||
    Number.isNaN(Date.parse(value + "T00:00:00Z"))
  ) {
    throw validationError("last_paid_on must be an ISO date.");
  }
  return value;
}

export function narrationFromRequest(body: unknown): {
  template: string;
  values: Array<[string, string]>;
  english: string;
  languageCode: string;
} {
  const request = asRecord(body);
  if (!request) {
    throw validationError("Request body must be a JSON object.");
  }
  const languageCode = validatedLanguage(
    typeof request.language_code === "string"
      ? request.language_code
      : "en-IN",
  );
  const data = asRecord(request.data);
  if (!data) {
    throw validationError("data must be an object.");
  }
  if (request.scope === "summary") {
    const summary: SummaryNarrationData = {
      outstanding_minor: readNonNegativeInteger(data, "outstanding_minor"),
      overdue_minor: readNonNegativeInteger(data, "overdue_minor"),
      open_invoice_count: readNonNegativeInteger(
        data,
        "open_invoice_count",
        1_000_000,
      ),
      owing_debtor_count: readNonNegativeInteger(
        data,
        "owing_debtor_count",
        1_000_000,
      ),
    };
    if (
      data.top_debtor_name !== undefined &&
      data.top_debtor_name !== null &&
      data.top_debtor_name !== ""
    ) {
      const name = safeName(data.top_debtor_name);
      if (!name) {
        throw validationError(
          "top_debtor_name must be plain text up to 160 characters.",
        );
      }
      summary.top_debtor_name = name;
      summary.top_debtor_outstanding_minor = readNonNegativeInteger(
        data,
        "top_debtor_outstanding_minor",
      );
    }
    return {
      ...buildSummaryNarration(summary),
      languageCode,
    };
  }
  if (request.scope === "debtor") {
    const name = safeName(data.name);
    if (!name) {
      throw validationError(
        "Debtor name must be plain text up to 160 characters.",
      );
    }
    const debtor: DebtorNarrationData = {
      name,
      outstanding_minor: readNonNegativeInteger(data, "outstanding_minor"),
      overdue_minor: readNonNegativeInteger(data, "overdue_minor"),
      open_invoice_count: readNonNegativeInteger(
        data,
        "open_invoice_count",
        1_000_000,
      ),
      total_paid_minor: readNonNegativeInteger(data, "total_paid_minor"),
      last_paid_on: readIsoDate(data.last_paid_on),
    };
    return {
      ...buildDebtorNarration(debtor),
      languageCode,
    };
  }
  throw validationError("scope must be summary or debtor.");
}

const CURRENCIES = ["INR", "USD", "EUR", "GBP"];
const KINDS = ["invoice", "bill", "receipt"];

function moneyValue(value: unknown): number | null {
  if (typeof value === "number") {
    if (!Number.isFinite(value) || value < 0 || value > 1_000_000_000_000) {
      return null;
    }
    return Math.round(value * 100);
  }
  if (typeof value === "string") {
    const match = value.match(/-?[0-9]+(?:,[0-9]{2,3})*(?:\.[0-9]{1,2})?/);
    if (!match) return null;
    const parsed = Number(match[0].replaceAll(",", ""));
    if (!Number.isFinite(parsed) || parsed < 0 || parsed > 1_000_000_000_000) {
      return null;
    }
    return Math.round(parsed * 100);
  }
  return null;
}

function textValue(value: unknown, max = 500): string | null {
  if (typeof value === "string") {
    const trimmed = value.trim();
    return trimmed ? trimmed.slice(0, max) : null;
  }
  if (typeof value === "number" && Number.isFinite(value)) {
    return String(value);
  }
  return null;
}

function normalizedDocumentDate(value: unknown): string | null {
  const raw = textValue(value, 80);
  if (!raw) return null;
  const iso = raw.match(/^(\d{4})[-/](\d{2})[-/](\d{2})$/);
  if (iso) {
    const candidate = iso[1] + "-" + iso[2] + "-" + iso[3];
    return Number.isNaN(Date.parse(candidate + "T00:00:00Z"))
      ? null
      : candidate;
  }
  const dmy = raw.match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{4})$/);
  if (dmy) {
    const candidate =
      dmy[3] + "-" + dmy[2].padStart(2, "0") + "-" + dmy[1].padStart(2, "0");
    return Number.isNaN(Date.parse(candidate + "T00:00:00Z"))
      ? null
      : candidate;
  }
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed.toISOString().slice(0, 10);
}

export type ExtractedInvoiceFields = {
  kind: string;
  counterparty_name: string | null;
  debtor_name: string | null;
  invoice_number: string | null;
  issue_date: string | null;
  due_date: string | null;
  currency: string;
  subtotal_minor: number | null;
  tax_minor: number | null;
  total_minor: number | null;
  subtotal: number | null;
  tax: number | null;
  total: number | null;
  line_items: Array<{
    description: string;
    quantity: number | null;
    amount_minor: number;
    amount: number;
  }>;
};

export function normalizeExtraction(results: unknown): {
  fields: ExtractedInvoiceFields;
  annotations: unknown;
  usage: unknown;
} | null {
  const resultsRecord = asRecord(results);
  if (!resultsRecord) return null;
  const nestedData = asRecord(resultsRecord.data);
  const result =
    asRecord(resultsRecord.result) ||
    (nestedData ? asRecord(nestedData.result) : null) ||
    (["counterparty_name", "total_amount", "debtor_name"].some(
      (key) => key in resultsRecord,
    )
      ? resultsRecord
      : null);
  if (!result) return null;

  const rawKind = (
    textValue(result.document_type, 40) || "bill"
  ).toLowerCase();
  const kind = KINDS.includes(rawKind) ? rawKind : "bill";
  const debtorName = textValue(result.debtor_name, 160);
  const counterpartyName =
    textValue(result.counterparty_name, 200) || debtorName;
  const rawCurrency = (
    textValue(result.currency, 8) || "INR"
  ).toUpperCase();
  const currency = CURRENCIES.includes(rawCurrency) ? rawCurrency : "INR";
  const subtotalMinor = moneyValue(result.subtotal);
  const taxMinor = moneyValue(result.tax);
  let totalMinor = moneyValue(result.total_amount);
  if (totalMinor === null) {
    if (subtotalMinor !== null && taxMinor !== null) {
      totalMinor = subtotalMinor + taxMinor;
    } else if (subtotalMinor !== null) {
      totalMinor = subtotalMinor;
    }
  }
  const rawLines = Array.isArray(result.line_items)
    ? result.line_items.slice(0, 100)
    : [];
  const lineItems = rawLines.flatMap((item) => {
    const line = asRecord(item);
    if (!line) return [];
    const description = textValue(line.description, 500);
    if (!description) return [];
    const amountMinor =
      moneyValue(line.amount) ?? moneyValue(line.total) ?? 0;
    const quantity =
      typeof line.quantity === "number" &&
      Number.isFinite(line.quantity) &&
      line.quantity > 0
        ? line.quantity
        : null;
    return [
      {
        description,
        quantity,
        amount_minor: amountMinor,
        amount: amountMinor / 100,
      },
    ];
  });
  let annotations: unknown =
    resultsRecord.annotations ??
    result.annotations ??
    ({} as Record<string, unknown>);
  try {
    if (JSON.stringify(annotations).length > 300_000) {
      annotations = { truncated: true };
    }
  } catch {
    annotations = { truncated: true };
  }
  return {
    fields: {
      kind,
      counterparty_name: counterpartyName,
      debtor_name: debtorName,
      invoice_number: textValue(result.invoice_number, 80),
      issue_date: normalizedDocumentDate(result.issue_date),
      due_date: normalizedDocumentDate(result.due_date),
      currency,
      subtotal_minor: subtotalMinor,
      tax_minor: taxMinor,
      total_minor: totalMinor,
      subtotal: subtotalMinor === null ? null : subtotalMinor / 100,
      tax: taxMinor === null ? null : taxMinor / 100,
      total: totalMinor === null ? null : totalMinor / 100,
      line_items: lineItems,
    },
    annotations,
    usage: resultsRecord.usage ?? null,
  };
}

export function localISODate(date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

export function shiftISODate(isoDate: string, days: number): string {
  const parsed = new Date(isoDate + "T00:00:00Z");
  if (Number.isNaN(parsed.getTime())) return isoDate;
  parsed.setUTCDate(parsed.getUTCDate() + days);
  return parsed.toISOString().slice(0, 10);
}
