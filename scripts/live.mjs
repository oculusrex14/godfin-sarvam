import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import { summary } from "../src/lib/cases.ts";

// Exercise the HTTP routes used by the app. No key or provider client belongs in this runner.
const args = process.argv.slice(2);
const base = "http://127.0.0.1:5312";
const [flag, day, save] = args;
if (flag !== "--day" || !["1", "2", "3", "4", "5"].includes(day) || args.length > 3 || (save && save !== "--save")) {
  console.log("Paid check: npm run live -- --day 2  (choose a day from the README). Add --save to replace that day's local receipt.");
  process.exit(args.length ? 1 : 0);
}
const health = await fetch(base + "/api/sarvam-demo/status", { redirect: "error" });
if (!health.ok || !(await health.json()).ready) throw Error("Enable the key on the local review app first.");

const sha = bytes => createHash("sha256").update(bytes).digest("hex");
async function post(route, input, payload) {
  const multipart = payload instanceof FormData;
  const response = await fetch(base + route, {
    method: "POST", redirect: "error", signal: AbortSignal.timeout(125_000),
    ...multipart ? {body: payload} : {headers: {"Content-Type": "application/json"}, body: JSON.stringify(payload)},
  });
  const calls = JSON.parse(response.headers.get("X-Sarvam-Calls") || "[]");
  if (!response.ok || !calls.length || calls.some(c => c.status < 200 || c.status >= 300 || c.path.includes("redacted"))) {
    throw Error(route + " failed the live check. HTTP " + response.status + ", calls " + JSON.stringify(calls));
  }
  const output = await response.json();
  return { route, input, http: response.status, calls, output };
}
async function upload(action, file, type) {
  const bytes = await readFile("public/sarvam-demo/" + file);
  const data = new FormData();
  data.append("file", new Blob([bytes], {type}), file.split("/").at(-1));
  data.append("consent", "true");
  data.append(action === "extract" ? "language" : "language_code", "en-IN");
  return post("/api/sarvam-demo/" + action, {file, sha256: sha(bytes), language: "en-IN"}, data);
}

async function dayOne() {
  const bill = await upload("extract", "featured-bill.png", "image/png");
  assert.equal(bill.output.status, "completed");
  assert.equal(bill.output.fields?.total_minor, 317030);
  const {invoice_number, currency, total_minor, line_items} = bill.output.fields;
  bill.output = {invoice_number, currency, total_minor, lines: line_items.length};
  const note = await upload("transcribe", "audio/featured-payment-note.mp3", "audio/mpeg");
  assert.match(note.output.transcript, /4,?000|four thousand/i);
  assert.equal(note.output.model, "saaras:v4");
  const audio = await post("/api/sarvam-demo/narrate", summary, summary);
  assert.equal(audio.output.translation_applied, true);
  assert.equal(audio.output.voice_available, true);
  assert.equal(audio.output.model, "bulbul:v4-flash");
  assert.deepEqual(audio.calls.map(c => c.model), ["mayura:v1", "bulbul:v4-flash"]);
  const { spoken_text, language_code, audio_base64 } = audio.output;
  const wav = Buffer.from(audio_base64, "base64");
  assert.equal(wav.subarray(0, 4).toString(), "RIFF");
  assert.ok(wav.length > 44_100);
  audio.output = { spoken_text, language_code, wavBytes: wav.length, sha256: sha(wav) };
  return [bill, note, audio];
}

async function dayTwo() {
  const ask = async input => post("/api/day-2", input, { ...input, live: true, consent: true });
  const advisor = await ask({action: "ask", id: "where-money-went"});
  assert.equal(advisor.output.result.model, "sarvam-105b");
  assert.match(advisor.output.result.text, /33,?000/);
  const companion = await ask({action: "ask", id: "goal"});
  assert.equal(companion.output.result.model, "sarvam-105b-conversations");
  assert.match(companion.output.result.text, /42,?000/);
  const renewal = await ask({action: "renewal", months: 9});
  renewal.input.imageSha256 = sha(await readFile("public/renewal.png"));
  assert.deepEqual(renewal.calls.map(c => c.model), ["gemma4", "sarvam-105b"]);
  assert.equal(renewal.output.vision.model, "gemma4");
  assert.equal(renewal.output.math.cost, 7470);
  assert.equal(renewal.output.math.difference, 830);
  assert.match(renewal.output.result.text, /830/);
  return [advisor, companion, renewal];
}

const at = new Date().toISOString();
const checks = await (day === "1" ? dayOne() : day === "2" ? dayTwo() :
  day === "3" ? (await import("./check-day-3.mjs")).run(base) :
  day === "4" ? (await import("./check-day-4.mjs")).run(base) :
  (await import("./check-day-5.mjs")).run(base));
const receipt = JSON.stringify({ day: Number(day), at, checks }, null, 2) + "\n";
assert.doesNotMatch(receipt, /"(?:job_id|request_id|response_id|access_token|api_key|audio_base64)"\s*:|https?:\/\/|\/Users\/|[a-z0-9+/]{128,}/i);
if (save) await writeFile("examples/day-" + day + "/verified.json", receipt);
console.log(receipt.trimEnd());
