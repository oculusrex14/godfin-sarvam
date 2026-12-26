import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, statSync } from "node:fs";
import { ask, requestFor } from "../examples/day-2/token-factory.mjs";

const load = file => new URL("../" + file, import.meta.url);
const dataset = JSON.parse(readFileSync(load("examples/day-2/answers.json"), "utf8"));
const never = () => assert.fail("No network request should have been made");

test("Day 2 has exactly eight distinct, key-free replays in three workflows", async () => {
  assert.deepEqual(dataset.map(row => row.workflow).sort(), [
    "advisor", "advisor", "advisor", "advisor", "companion", "companion", "companion", "subscriptions",
  ]);
  assert.equal(new Set(dataset.map(r => r.id)).size, 8);
  for (const row of dataset) {
    assert.deepEqual(Object.keys(row).sort(), ["answer", "evidence", "id", "model", "next_step", "question", "workflow"]);
    assert.ok(row.answer.length > 60 && row.evidence.length >= 3);
    assert.equal(row.model, row.workflow === "companion" ? "sarvam-105b-conversations" : "sarvam-105b");
    for (const item of row.evidence) assert.deepEqual(Object.keys(item).sort(), ["label", "value"]);
    assert.equal(await ask(row.id, { key: "present-but-unused", send: never }), row.answer);
    const body = requestFor(row.id);
    assert.equal(body.model, row.model);
    assert.deepEqual(JSON.parse(body.messages[1].content), { question: row.question, figures: row.evidence });
    assert.equal(JSON.stringify(body).includes(row.answer), false);
  }
  assert.doesNotMatch(JSON.stringify(dataset), /response_id|usage_id|tax filing|api-key|https?:|@/i);
});

test("The July figures and the conditional renewal amount agree", async () => {
  const money = n => "₹" + n.toLocaleString("en-IN");
  assert.ok((await ask("where-money-went")).includes(money(44_000 - 11_000)));
  assert.ok((await ask("budget-behaviour")).includes(money(2_000 + 500)));
  assert.ok((await ask("goal")).includes(money(50_000 - 8_000)));
  const answer = await ask("audit");
  for (const n of [1_000 + 830, 1_830 * 12, 830 * 12]) assert.ok(answer.includes(money(n)));
  assert.match(answer, /no usage check recorded/);
});

test("Only an explicitly requested model call reaches the fixed Token Factory endpoint", async () => {
  for (const opts of [{ live: true }, { model: "gemma4" }, { model: "bad/id", live: true, key: "test" }]) {
    await assert.rejects(ask("goal", { send: never, ...opts }), /SARVAM_API_KEY|requires --live|Invalid Token/);
  }
  await assert.rejects(ask("unknown", { live: true, key: "test", send: never }), /Choose an ID/);
  let calls = 0;
  const send = async (url, options) => {
    calls++;
    assert.equal(url, "https://api.sarvam.ai/v2/chat/completions");
    assert.equal(options.method, "POST");
    assert.equal(options.redirect, "error");
    assert.equal(options.headers["api-subscription-key"], "local-test-only");
    assert.doesNotMatch(options.body, /local-test-only|response_id|next_step/);
    const payload = JSON.parse(options.body);
    assert.equal(payload.model, "gemma4");
    assert.equal("reasoning_effort" in payload, false);
    return Response.json({ choices: [{ message: { content: "  A result  " } }] });
  };
  const reply = await ask("goal", { send, model: "gemma4", key: "local-test-only", live: true });
  assert.equal(reply, "A result");
  assert.equal(calls, 1);
});

test("Provider failures reveal neither the body nor keys", async () => {
  const call = response => ask("goal", { live: true, key: "local-test-only", send: async () => response });
  await assert.rejects(call(new Response("sensitive message", { status: 429 })), { message: "Token Factory returned HTTP 429." });
  await assert.rejects(call(Response.json({ choices: [] })), /no answer/);
});

test("The local Day 2 page ships the film with English captions and no live client", () => {
  const prefix = "public/video/godfin-sarvam-day2-film.";
  const caption = readFileSync(load(prefix + "en.vtt"), "utf8");
  assert.match(caption, /^WEBVTT/);
  assert.match(caption, /Diallo/);
  assert.match(caption, /₹9,960/);
  assert.match(caption, /Token Factory/);
  assert.doesNotMatch(caption, /tax filing/);
  assert.ok(statSync(load(prefix + "poster.webp")).size > 10000);
  assert.equal(readFileSync(load(prefix + "mp4")).subarray(4, 8).toString(), "ftyp");
  for (const file of ["page.tsx", "questions.tsx"]) {
    const source = readFileSync(load("src/app/sarvam-demo/day-2/" + file), "utf8");
    assert.doesNotMatch(source, /SARVAM_API_KEY|fetch\(|token-factory\.mjs|tax filing|\/demo-app\//i);
  }
});
