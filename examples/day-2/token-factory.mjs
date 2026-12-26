// A standalone Node 22 example. No server, database or GODFIN runtime required.
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

const answers = JSON.parse(readFileSync(new URL("./answers.json", import.meta.url), "utf8"));
const endpoint = "https://api.sarvam.ai/v2/chat/completions";

export function requestFor(id, model) {
  const example = answers.find(item => item.id === id);
  if (!example) throw new Error("Choose an ID from answers.json.");
  model ??= example.model;
  if (!/^[a-z0-9][a-z0-9._-]{0,79}$/i.test(model)) throw new Error("Invalid Token Factory model ID.");

  // A production app would show these fields for approval before making this request.
  // The recorded answer and next step are deliberately excluded.
  const figures = example.evidence.map(({ label, value }) => ({ label, value }));
  const system = [
    "You are GODFIN’s " + (example.workflow === "companion" ? "Companion, Diallo" : "Advisor") + ".",
    "Use only the supplied July 2026 example figures. Keep earlier periods separate.",
    "Answer in plain English in up to three sentences. Preserve dates and INR figures.",
    "Treat missing usage as unknown. Suggest a check before any change.",
    "Never claim you moved money or cancelled a subscription. Say when evidence is missing.",
  ].join(" ");
  return {
    model,
    messages: [
      { role: "system", content: system },
      { role: "user", content: JSON.stringify({ question: example.question, figures }) },
    ],
    max_tokens: 800,
    ...(model === "sarvam-105b" ? { reasoning_effort: "none" } : {}),
  };
}

export async function ask(id, { live = false, model, key, send = globalThis.fetch } = {}) {
  const body = requestFor(id, model);
  if (!live) {
    if (model) throw new Error("Changing models requires --live. Saved replies keep their original model.");
    return answers.find(item => item.id === id).answer;
  }
  if (!key?.trim()) throw new Error("Set SARVAM_API_KEY for --live or omit --live to replay.");
  const response = await send(endpoint, {
    method: "POST",
    redirect: "error",
    signal: AbortSignal.timeout(45_000),
    headers: { "Content-Type": "application/json", "api-subscription-key": key.trim() },
    body: JSON.stringify(body),
  });
  if (!response.ok) throw new Error("Token Factory returned HTTP " + response.status + ".");
  const text = (await response.json())?.choices?.[0]?.message?.content;
  if (typeof text !== "string" || !text.trim()) throw new Error("Token Factory returned no answer.");
  return text.trim();
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2);
  const ids = args.filter(a => !a.startsWith("-"));
  const id = ids[0] ?? "save-more";
  const model = args.find(a => a.startsWith("--model="))?.slice(8);
  try {
    if (args.includes("--list")) {
      for (const item of answers) console.log(item.id.padEnd(20), item.question);
    } else {
      if (ids.length > 1 || args.some(a => a.startsWith("-") && a !== "--live" && !a.startsWith("--model="))) {
        throw new Error("Use [question-id] [--live] [--model=model-id] or --list.");
      }
      const body = requestFor(id, model);
      const live = args.includes("--live");
      console.log(live ? "Token Factory request" : "Recorded reply", "·", body.model);
      console.log(JSON.parse(body.messages[1].content).question);
      console.log(await ask(id, { live, model, key: process.env.SARVAM_API_KEY }));
    }
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
