import { CallError, chat } from "./calls";
import { compareStorage, needs, sources, type Prices } from "./storage";

const unavailable = () => new CallError("Both official price lists must be readable and agree with Gemma. Check the source links before comparing.", 502);

async function page(url: string) {
  const response = await fetch(url, { redirect: "error", credentials: "omit", cache: "no-store",
    headers: { "Accept-Language": "en-IN,en;q=0.9" }, signal: AbortSignal.timeout(18_000) });
  if (!response.ok || !response.body || !response.headers.get("content-type")?.includes("text/html")) throw unavailable();
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > 1_500_000) throw unavailable();
      chunks.push(value);
    }
  } finally {
    await reader.cancel();
  }
  return Buffer.concat(chunks).toString("utf8");
}

// Only the fixed product labels, capacities, periods and rupee amounts can reach the model.
export function monthlyQuotes(apple: string, microsoft: string) {
  const words = (s: string) => s.replace(/<(script|style|svg)\b[^>]*>[\s\S]*?<\/\1>/gi," ")
    .replace(/<[^>]*>/g," ").replace(/&nbsp;/g," ").replace(/\s+/g," ");
  function one(text: string, pattern: RegExp) {
    const values = new Set(Array.from(text.matchAll(pattern), m => Number(m[1])));
    if (values.size !== 1 || ![...values][0]) throw unavailable();
    return [...values][0];
  }
  const icloud = words(apple);
  const basic = words(microsoft).match(/Microsoft 365 Basic.{0,1100}?100 GB of cloud storage/i)?.[0];
  if (!basic) throw unavailable();
  return {
    apple50: one(icloud, /\b50\s?GB ₹\s?(\d{1,5})\s?\/month\b/gi),
    apple200: one(icloud, /\b200\s?GB ₹\s?(\d{1,5})\s?\/month\b/gi),
    microsoft100: one(basic, /₹\s?(\d{1,5})(?:\.00)? per month\b/gi),
  };
}

export function verifyPrices(raw: string, quotes: Prices) {
  let value: Prices & { picks: number[] };
  try { value = JSON.parse(raw.replace(/^```(?:json)?\s*|\s*```$/gi, "")); } catch { throw unavailable(); }
  if (!value || Object.keys(value).length !== 4 || (Object.keys(quotes) as (keyof Prices)[])
    .some(k => !Number.isSafeInteger(value[k]) || value[k] !== quotes[k])) throw unavailable();
  const picks = value.picks;
  if (!Array.isArray(picks) || picks.length !== needs.length ||
    needs.some(({gb, iphone}, i) => picks[i] !== (compareStorage(quotes, gb, iphone).best?.gb ?? 0))) throw unavailable();
  return { prices: quotes, picks };
}

export async function checkPrices(key: string) {
  const pages = await Promise.all([page(sources.apple), page(sources.microsoft)]);
  const q = monthlyQuotes(pages[0], pages[1]);
  const result = await chat(key, "gemma4", [
    { role: "system", content: "Read the official India offers. Return only a JSON object with these four keys: apple50, microsoft100, apple200 (integer monthly rupees), picks (an array of four integers). For each requirement pick the lowest-priced plan with enough capacity below 830 rupees per month. Each pick is its capacity in GB, or 0 if no match. Only iCloud+ supports iPhone device backup. All three store files." },
    { role: "user", content: "Microsoft 365 Basic 100 GB ₹"+q.microsoft100+" per month, iCloud+ 200 GB ₹"+q.apple200+"/month, iCloud+ 50 GB ₹"+q.apple50+"/month. Requirements in order: ordinary files 40 GB, ordinary files 80 GB, ordinary files 160 GB, iPhone device backup 80 GB." },
  ], 120);
  if (result.model !== "gemma4") throw unavailable();
  return { checked: new Date().toISOString(), ...verifyPrices(result.text, q),
    model: result.model, usage: result.usage, sources };
}
