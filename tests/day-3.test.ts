import assert from "node:assert/strict";
import test from "node:test";
import { runDayThree } from "../src/lib/day-3";
import { existingStorage, note, preview, savedDrafts } from "../src/lib/day-3-preview";

function wave(seconds = 1) {
  const b = Buffer.alloc(44 + seconds * 32000);
  b.write("RIFF");
  b.writeUInt32LE(b.length - 8, 4);
  b.write("WAVEfmt ", 8);
  b.writeUInt32LE(16, 16);
  b.writeUInt16LE(1, 20);
  b.writeUInt16LE(1, 22);
  b.writeUInt32LE(16000, 24);
  b.writeUInt32LE(32000, 28);
  b.writeUInt16LE(2, 32);
  b.writeUInt16LE(16, 34);
  b.write("data", 36);
  b.writeUInt32LE(b.length - 44, 40);
  return b;
}

const clip = {
  model: "dictate-v1-2026-11-04", text: "Finished wording", transcript: note,
  degraded: null, usage: { audio_duration_s: 1 }, request_id: "omit-this",
};
const content = JSON.stringify({ drafts: Object.values(savedDrafts).reverse() });
const answer = {
  type: "choice", choice: "duplicate", confidence: 0.85,
  probabilities: { duplicate: 0.94, conflict: 0.05, distinct: 0.01 },
};

// Every request passes through this in-memory transport.
function fixture(options: { audio?: Buffer; capture?: unknown; text?: string; decision?: unknown; status?: number } = {}) {
  const paths: string[] = [];
  const run = () => runDayThree("offline", options.audio ?? wave(), async (key, path, init) => {
    paths.push(path);
    assert.equal(key, "offline");
    assert.equal(init.method, "POST");
    if (path === "/v2/dictate") {
      assert.ok(init.body instanceof FormData);
      assert.equal(init.body.get("language_code"), "en-IN");
      assert.equal(init.body.get("model"), "dictate-v1");
      assert.equal(init.body.get("mode"), "transcribe");
      const file = init.body.get("file");
      assert.ok(file instanceof Blob);
      assert.equal(file.type, "audio/wav");
      assert.equal(file.size, wave().length);
      if (options.status) throw new Error(`Dictate returned HTTP ${options.status}`);
      return options.capture ?? clip;
    }
    const body = JSON.parse(String(init.body));
    if (path === "/v2/chat/completions") {
      assert.equal(body.model, "sarvam-105b");
      assert.equal(body.messages[1].content, clip.transcript);
      assert.equal(body.response_format.json_schema.strict, true);
      assert.equal(body.reasoning_effort, null);
      return { model: body.model, choices: [{ finish_reason: "stop", message: { content: options.text ?? content } }] };
    }
    assert.equal(path, "/v2/systemone");
    assert.deepEqual(Object.keys(body).sort(), ["model", "questions", "state"]);
    assert.equal(body.model, "sarvam-prism");
    assert.deepEqual(body.state, { existing: existingStorage, proposed: savedDrafts.storage });
    assert.equal(body.questions.storage.type, "choice");
    return { model: body.model, answers: { storage: options.decision ?? answer }, request_id: "omit-this" };
  });
  return { paths, run };
}

test("one clip, one structured extraction and one Decisions call, with no provider IDs", async () => {
  const { run, paths } = fixture();
  const result = await run();
  assert.deepEqual(paths, ["/v2/dictate", "/v2/chat/completions", "/v2/systemone"]);
  assert.deepEqual(result.drafts, savedDrafts);
  assert.equal(result.prism.probability, 0.94);
  assert.equal(result.previewOnly, true);
  assert.doesNotMatch(JSON.stringify(result), /omit-this|offline/);
  assert.deepEqual(result.preview, {
    spentBefore: 10000, spent: 10280, limit: 12000, remaining: 1720,
    storageStatus: "held", storageMonthly: 830, annualOverstatement: 9960,
  });
});

test("lunch and budget toggle independently, with no implied prior budget", () => {
  assert.equal(preview(savedDrafts, false).remaining, 2000);
  assert.equal(preview(savedDrafts, true, false).spent, 10280);
  assert.equal(preview(savedDrafts, true, false).remaining, null);
  assert.equal(preview(savedDrafts, false, false).spent, 10000);
});

test("a malformed, stereo or overlong recording stops before upload", async () => {
  const stereo = wave();
  stereo.writeUInt16LE(2, 22);
  for (const audio of [Buffer.from("invalid"), stereo, wave(31)]) {
    const { paths, run } = fixture({ audio });
    await assert.rejects(run, /WAV/);
    assert.equal(paths.length, 0);
  }
});

test("empty, degraded and refused Dictate clips stop without retries", async () => {
  for (const problem of [{ capture: { ...clip, transcript: " " } }, { capture: { ...clip, degraded: "timeout" } }, { status: 429 }]) {
    const { paths, run } = fixture(problem);
    await assert.rejects(run, /Dictate/);
    assert.equal(paths.length, 1);
  }
});

test("invalid JSON, repeated actions and wrong amounts never reach Prism", async () => {
  for (const text of ["{", content.replace("expense", "monthly"), content.replace("280", "2800")]) {
    const { paths, run } = fixture({ text });
    await assert.rejects(run, /drafts/);
    assert.equal(paths.length, 2);
  }
});

test("an invalid decision fails closed and a valid disagreement stays visible and held", async () => {
  await assert.rejects(fixture({ decision: { ...answer, choice: "conflict" } }).run, /Prism/);
  await assert.rejects(fixture({ decision: { type: "noul", noul: 1 } }).run, /Prism/);
  const result = await fixture({ decision: { ...answer, choice: "distinct", probabilities: {
    duplicate: 0.03, conflict: 0.01, distinct: 0.96,
  } } }).run();
  assert.equal(result.prism.choice, "distinct");
  assert.equal(result.preview.storageStatus, "held");
  assert.equal(result.preview.storageMonthly, 830);
});
