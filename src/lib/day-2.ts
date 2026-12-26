import { readFile } from "node:fs/promises";
import { join } from "node:path";
import questions from "../../examples/day-2/answers.json";
import { CallError, chat } from "./calls";
import { compareOffer } from "./cases";

// The browser can select an example. It cannot supply prompts, model IDs, images or totals.
export async function askAdvisor(key: string, id: unknown) {
  const item = questions.find(q => q.id === id);
  if (!item) throw new CallError("Choose a listed question.");
  const { workflow, question, evidence } = item;
  const companion = workflow === "companion";
  const result = await chat(key, companion ? "sarvam-105b-conversations" : "sarvam-105b", [
    {role:"system", content:[
      companion ? "You are Diallo, GODFIN’s warm, concise money companion." : "You are GODFIN’s spending advisor.",
      "Answer this household in English using only the July 2026 figures provided. Use ₹ and numerals.",
      "Speak plainly, directly to the person, in at most two sentences. Lead with an amount. Avoid jargon, markdown, generic warnings, and any figures absent from the evidence.",
      id === "goal" ? "Mention progress, remaining gap and deadline. End by asking which payday they would like to set aside money on." :
      evidence.some(e => e.value.includes("no usage check")) ? "Ask who still uses the storage before changing plans. No usage check means unknown. Do not suggest deleting files or cancelling anything." :
      "Point out one specific number worth checking. Discuss only the supplied figures. Never guarantee savings.",
    ].join(" ")},
    {role:"user", content:JSON.stringify({question, evidence})},
  ]);
  return { workflow, question, evidence, result };
}

export async function readRenewal(key: string) {
  const png = await readFile(join(process.cwd(), "public", "renewal.png"));
  const vision = await chat(key, "gemma4", [{
    role:"user", content:[
      {type:"text", text:'Read the two prices in the attached renewal notice. Return only JSON with numeric keys "monthly" and "annual" in rupees. No markdown, no calculations.'},
      {type:"image_url", image_url:{url:"data:image/png;base64," + png.toString("base64")}},
    ],
  }], 160);
  let prices;
  try { prices = JSON.parse(vision.text.replace(/^```(?:json)?\s*|\s*```$/gi,"")); }
  catch { throw new CallError("The notice was unreadable. Review the original.", 502); }
  // This is a test document with known prices. A failed read must never become advice.
  if (prices?.monthly !== 830 || prices.annual !== 8300)
    throw new CallError("The figures do not match the notice. Compare both prices manually.", 502);
  return { vision, monthly: prices.monthly as number, annual: prices.annual as number };
}

export async function reviewRenewal(key: string, months: unknown) {
  if (typeof months !== "number" || !Number.isInteger(months) || months < 1 || months > 12)
    throw new CallError("Choose a whole number of months from 1 to 12.");
  const { vision, monthly, annual } = await readRenewal(key);
  const math = compareOffer(months, monthly, annual);
  const result = await chat(key, "sarvam-105b", [
    {role:"system",content:"You are GODFIN’s Advisor. Explain the supplied comparison in two short English sentences. Start with the cheaper plan or a tie, the amount of the difference in rupees and the selected duration. Explain when the annual plan breaks even. Use numerals and ₹. Never assume a plan was cancelled or that files are safe to delete."},
    {role:"user",content:JSON.stringify({ question:"I only need storage for the selected months. Which offer costs less?", currency:"INR", ...math })},
  ], 240);
  return { workflow:"renewal", vision, math, result };
}
