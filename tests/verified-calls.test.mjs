import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

function day(n, count) {
  const path = new URL("../examples/day-" + n + "/verified.json", import.meta.url);
  const {at, day, checks} = JSON.parse(readFileSync(path, "utf8"));
  assert.equal(day, n);
  assert.ok(Number.isFinite(Date.parse(at)));
  assert.equal(checks.length, count);
  for (const c of checks) {
    assert.equal(c.http, 200);
    assert.ok(n === 1 ? c.route.startsWith("/api/sarvam-demo/") : c.route === "/api/day-" + n);
    assert.ok(c.calls.length > 0);
    for (const r of c.calls) {
      assert.ok(r.status >= 200 && r.status < 300);
      assert.ok(Number.isInteger(r.ms) && r.ms >= 0);
      assert.match(r.path, /^\/[\w/{}-]+$/);
      assert.doesNotMatch(r.path, /redacted|unknown/i);
    }
  }
  return checks;
}

test("1–4 · Document AI, Saaras, Mayura and Bulbul returned a bill, transcript and Hindi audio", () => {
  const [bill, speech, balance] = day(1, 3);
  assert.equal(bill.calls[0].path, "/doc-ai/v1/job/extract");
  assert.equal(bill.calls.at(-1).path, "/doc-ai/v1/job/{id}/results");
  assert.equal(bill.output.total_minor, 317030);
  assert.equal(bill.output.lines, 4);
  assert.equal(speech.calls[0].model, "saaras:v4");
  assert.ok(speech.output.transcript.length > 10);
  assert.deepEqual(balance.calls.map(c => c.model), ["mayura:v1", "bulbul:v4-flash"]);
  assert.equal(balance.output.language_code, "hi-IN");
  assert.ok(balance.output.wavBytes > 16000);
});

test("5–6 · Sarvam 105B and a separate open model on Token Factory both took part", () => {
  const [advisor, companion, plan] = day(2, 3);
  assert.equal(advisor.calls[0].model, "sarvam-105b");
  assert.equal(companion.calls[0].model, "sarvam-105b-conversations");
  assert.deepEqual(plan.calls.map(c => c.model), ["gemma4", "sarvam-105b"]);
  assert.ok(plan.output.vision.usage.input > 0 && plan.output.result.usage.output > 0);
  assert.equal(plan.output.math.difference, 830);
});

test("7–8 · Dictate, 105B and Prism held an existing charge", () => {
  const [note] = day(3, 1);
  assert.deepEqual(note.calls.map(c => c.model), ["dictate-v1", "sarvam-105b", "sarvam-prism"]);
  assert.equal(note.output.prism.choice, "duplicate");
  assert.equal(note.output.preview.remaining, 1720);
  assert.equal(note.output.preview.storageStatus, "held");
});

test("9–10 · Voice Agents completed a turn and Content Studio exported Hindi", () => {
  const [voice, dub] = day(4, 2);
  assert.match(voice.calls[0].path, /app-runtime.*\/url$/);
  assert.ok(voice.output.connected && voice.output.completed && voice.output.disconnected);
  for (const role of ["user","bot"]) assert.ok(voice.output.lines.some(line => line.role === role));
  assert.equal(dub.calls[0].path, "/dubbing/jobs");
  assert.equal(dub.calls.at(-1).path, "/{signed-export}");
  assert.equal(dub.output.language, "hi-IN");
});

test("11 · Cowork stopped at review on a match and held the unconfirmed credit", () => {
  const [yes,no] = day(5, 2);
  for (const c of [yes,no]) {
    assert.equal(c.output.cleanup, "deleted");
    assert.equal(c.calls.filter(r => r.path.endsWith("/tool-results")).length, 3);
    assert.equal(c.calls.filter(r => r.method === "DELETE").length, 2);
    assert.equal(c.output.practice.tds, 81800);
    assert.equal(c.output.practice.salary.tax, 85800);
  }
  assert.equal(yes.output.practice.proposed, 12000);
  assert.equal(yes.output.practice.status, "review");
  assert.equal(no.output.practice.proposed, null);
  assert.equal(no.output.practice.status, "stopped");
});
