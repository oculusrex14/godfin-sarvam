/* eslint-disable @typescript-eslint/ban-ts-comment */
// @ts-nocheck
// Lightweight, editable hints extracted from a Saaras v4 transcript.
// The payment form still requires a person to review and submit every field.
export function parseVoicePayment(text, today = new Date().toISOString().slice(0, 10)) {
  const source = String(text || "").trim();
  const patterns = [
    /(?:₹|rs\.?|inr|rupees?)\s*([0-9][0-9,]*(?:\.[0-9]{1,2})?)/i,
    /(?:paid|received|pay|owes)\s+([0-9][0-9,]*(?:\.[0-9]{1,2})?)/i,
  ];
  let amount = null;
  for (const pattern of patterns) {
    const match = source.match(pattern);
    if (match) {
      const parsed = Number(match[1].replaceAll(",", ""));
      if (Number.isFinite(parsed) && parsed > 0) {
        amount = parsed.toFixed(2);
        break;
      }
    }
  }
  let date = null;
  const iso = source.match(/\b(20[0-9]{2}-[0-9]{2}-[0-9]{2})\b/);
  if (iso) {
    date = iso[1];
  } else if (/\byesterday\b/i.test(source)) {
    const parsed = new Date(today + "T00:00:00Z");
    if (!Number.isNaN(parsed.getTime())) {
      parsed.setUTCDate(parsed.getUTCDate() - 1);
      date = parsed.toISOString().slice(0, 10);
    }
  } else if (/\btoday\b/i.test(source)) {
    date = today;
  }
  return { amount, date, note: source };
}

export function localISODate(date = new Date()) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

export function shiftISODate(isoDate, days) {
  const parsed = new Date(isoDate + "T00:00:00Z");
  if (Number.isNaN(parsed.getTime())) return isoDate;
  parsed.setUTCDate(parsed.getUTCDate() + days);
  return parsed.toISOString().slice(0, 10);
}
