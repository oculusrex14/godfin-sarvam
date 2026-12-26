import { readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import assert from "node:assert/strict";
import { test, type TestContext } from "node:test";
import { POST } from "../src/app/api/day-4/route";
import { dayFour, openReceipt, seal, storageUrl } from "../src/lib/day-4";
import { approvedAudio, readWave, replyWav } from "../src/lib/day-4-audio";
import { agentConfig, agentUrl, fixedTurn } from "../src/lib/day-4-session";
import { traceRoute, tracedFetch } from "../src/lib/tracing";
import { safeLine, webSession } from "../src/lib/day-4-voice";

const consent = { live: true, consent: true };
const signal = new AbortController().signal;
const key = "offline-test-only";

test("both example outputs match the live receipt byte for byte", async () => {
  const { checks } = JSON.parse(await readFile("examples/day-4/verified.json", "utf8"));
  for (const [i, name] of ["reply", "hindi"].entries()) {
    const bytes = await readFile("public/day-4-" + name + ".wav");
    const {output} = checks[i];
    assert.equal(createHash("sha256").update(bytes).digest("hex"), output.sha256);
    assert.equal(bytes.length, output.wavBytes);
    assert.ok(Math.abs(readWave(bytes, false).seconds * 1000 - (output.replyMs || output.durationMs)) < 1);
  }
});

test("the two approved WAVs have different roles and valid 16 kHz chunks", async () => {
  const question = await approvedAudio("turn");
  const memo = await approvedAudio("dub");
  assert.equal(question.pcm.length / 32, 5920);
  assert.equal(memo.pcm.length / 32, 8320);
  assert.deepEqual(readWave(replyWav(question.pcm)).pcm, question.pcm);
  assert.throws(() => readWave(question.wav.subarray(0, 52)));
  assert.throws(() => readWave(replyWav(Buffer.alloc(32000))));
  assert.throws(() => readWave(replyWav(Buffer.alloc(32000 * 16, 1))));
});

test("consent, action allowlist and ID validation precede provider access", async () => {
  const result = await POST(new Request("http://localhost/api/day-4", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ live: true, consent: false, action: "turn" }),
  }));
  assert.equal(result.status, 403);
  for (const body of [{ action: "turn", prompt: "override" }, { action: "outbound" },
    { action: "dub", url: "https://example.org" }, { action: "connect", agent_id: "override" }]) {
    await assert.rejects(dayFour(key, { ...consent, ...body }, signal));
  }
  assert.throws(() => agentConfig({ SARVAM_ORG_ID: "org", SARVAM_WORKSPACE_ID: "ws", SARVAM_AGENT_ID: "../escape" }));
  assert.equal(safeLine("Call 1234567890 or a@example.org"), "Call [redacted] or [redacted]");
});

test("a workspace grant is scoped to the committed agent, never an arbitrary socket", async t => {
  const config = agentConfig({ SARVAM_ORG_ID: "org", SARVAM_WORKSPACE_ID: "ws",
    SARVAM_AGENT_ID: "diallo", SARVAM_AGENT_VERSION: "3" });
  let url = "wss://apps.sarvam.ai/session?token=abc%2Bd";
  t.mock.method(globalThis, "fetch", async (target: string, init: RequestInit) => {
    assert.equal(target, "https://apps.sarvam.ai/api/app-runtime/orgs/org/workspaces/ws/apps/diallo/url?interaction_type=call&version=3");
    assert.equal(new Headers(init.headers).get("X-API-Key"), key);
    assert.equal(init.redirect, "error");
    return Response.json({ url, reference_id: "private-reference" });
  });
  const socket = await agentUrl(key, signal, config);
  assert.ok(socket.startsWith(url + "&"));
  assert.equal(new URL(socket).searchParams.get("interaction_type"), "call");
  assert.doesNotMatch(socket, /offline-test-only|private-reference/);
  url = "wss://apps.sarvam.ai.untrusted.example/session?sig=unsafe";
  await assert.rejects(agentUrl(key, signal, config), /Could not open Diallo/);
});

test("trace shows the dubbing action and hides the job and signed query", async t => {
  t.mock.method(globalThis, "fetch", async () => Response.json({ ok: true }));
  const traced = traceRoute(async () => tracedFetch("https://api.sarvam.ai/dubbing/jobs/privateRef/export-status?sig=SECRET", {}));
  const result = await traced(new Request("http://localhost"));
  const log = result.headers.get("X-Sarvam-Calls") || "";
  assert.doesNotMatch(log, /privateRef|sig|SECRET/);
  assert.equal(JSON.parse(log)[0].path, "/dubbing/jobs/{id}/export-status");
});

test("accept only provider storage and reject redirects disguised as hosts", () => {
  assert.equal(storageUrl("https://bucket.blob.core.windows.net/a?sig=s").protocol, "https:");
  assert.equal(storageUrl("https://saas-prod-studio-app.s3.amazonaws.com/memo?X-Amz-Signature=a").protocol, "https:");
  assert.throws(() => storageUrl("https://saas-prod-studio-app.s3.amazonaws.com/memo?other=a"));
  for (const url of ["http://bucket.blob.core.windows.net/a?sig=s",
    "https://bucket.blob.core.windows.net.bad.example/a?sig=s", "https://api.sarvam.ai/other?sig=s",
    "https://api.sarvam.ai@127.0.0.1/dubbing/a?sig=s", "https://api.sarvam.ai/dubbing/a"]) {
    assert.throws(() => storageUrl(url));
  }
});

test("job receipt hides the ID, is scoped to its key, authenticated and expires", t => {
  t.mock.timers.enable({ apis: ["Date"], now: 1800000000000 });
  const receipt = seal(key, "dub_private");
  assert.equal(openReceipt(key, receipt), "dub_private");
  assert.ok(!receipt.includes("dub_private"));
  assert.throws(() => openReceipt("other", receipt));
  assert.throws(() => openReceipt(key, (receipt[0] === "A" ? "B" : "A") + receipt.slice(1)));
  assert.throws(() => seal(key, "../other"));
  t.mock.timers.tick(1800001);
  assert.throws(() => openReceipt(key, receipt));
});

test("a completed job still waits for the current Hindi audio export, without a second start", async t => {
  const { wav } = await approvedAudio("dub");
  const output = replyWav(Buffer.alloc(32000, 5));
  const paths: string[] = [];
  const signed = "https://bucket.blob.core.windows.net/dub?sig=private";
  let exporting = true;
  t.mock.method(globalThis, "fetch", async (input: string | URL, init: RequestInit) => {
    const url = new URL(input);
    const headers = new Headers(init.headers);
    assert.equal(init.redirect, "error");
    paths.push(url.pathname);
    if (url.hostname === "bucket.blob.core.windows.net") {
      assert.equal(headers.has("api-subscription-key"), false);
      if (init.method === "PUT") {
        assert.equal(headers.get("x-ms-blob-type"), "BlockBlob");
        assert.deepEqual(Buffer.from(init.body as Uint8Array), wav);
        return new Response(null);
      }
      return new Response(new Uint8Array(output));
    }
    assert.equal(headers.get("api-subscription-key"), key);
    if (url.pathname.endsWith("/jobs")) {
      const body = JSON.parse(String(init.body));
      assert.deepEqual(body.target_langs, ["hi-IN"]);
      assert.deepEqual(body.export_options, ["audio"]);
      assert.equal(body.editor_flow, false);
      assert.equal(body.voice_cloning, false);
      return Response.json({ data: { job_id: "dub_private", upload_url: signed } });
    }
    if (url.pathname.endsWith("/export-status")) {
      const audio = { export_type: "audio", target_language: "hi-IN", status: "completed", download_url: signed };
      return Response.json({ data: { exports: [
        { ...audio, is_stale: true }, { ...audio, target_language: "ta-IN" },
        { ...audio, status: exporting ? "in_progress" : "completed" },
      ] } });
    }
    return Response.json({ data: { status: "completed" } });
  });
  const job = await dayFour(key, { ...consent, action: "dub" }, signal);
  assert.ok("receipt" in job);
  const body = { ...consent, action: "progress", receipt: job.receipt };
  assert.deepEqual(await dayFour(key, body, signal), { kind: "pending", stage: "exporting" });
  exporting = false;
  const final = await dayFour(key, body, signal);
  assert.ok(final.kind === "dub");
  assert.equal(final.audio, output.toString("base64"));
  assert.doesNotMatch(JSON.stringify([job, final]), /sig=|dub_private|blob\.core/);
  assert.equal(paths.filter(p => p.endsWith("/start")).length, 1);
  assert.equal(paths.filter(p => p.endsWith("/jobs")).length, 1);
});

// Local protocol events only. No WebSocket or HTTP connection leaves the test process.
function channel(t: TestContext) {
  t.mock.timers.enable({ apis: ["Date", "setTimeout", "setInterval"], now: 1800000000000 });
  const sent: string[] = [];
  class Socket {
    readyState = 1;
    bufferedAmount = 0;
    onopen = () => {};
    onmessage: (message: { data: string }) => void = () => {};
    send(payload: string) { sent.push(JSON.parse(payload).type); }
    close() { this.readyState = 3; }
  }
  const socket = new Socket();
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, "WebSocket");
  Object.defineProperty(globalThis, "WebSocket", { configurable: true, value: class { constructor() { return socket; } } });
  t.after(() => { if (descriptor) Object.defineProperty(globalThis, "WebSocket", descriptor); });
  const emit = (type: string, fields = {}) => socket.onmessage({ data: JSON.stringify({ type, ...fields }) });
  return { socket, emit, sent };
}

test("a greeting alone never qualifies as an exchange", async t => {
  const { socket, emit } = channel(t);
  const turn = fixedTurn("wss://example.invalid", Buffer.alloc(640), signal);
  socket.onopen();
  emit("server.action.interaction_connected");
  emit("server.event.transcription", { role: "bot", content: "Hello" });
  emit("server.action.interaction_end");
  await assert.rejects(turn, /No complete spoken exchange/);
  assert.equal(socket.readyState, 3);
});

test("a turn needs acknowledgement, input, both transcripts and completed reply audio", async t => {
  const { pcm } = await approvedAudio("turn");
  const { socket, emit, sent } = channel(t);
  const turn = fixedTurn("wss://example.invalid", pcm, signal);
  socket.onopen();
  assert.deepEqual(sent, ["client.action.interaction_start"]);
  emit("server.media.audio_chunk", { sample_rate: 8000, status: "pending", audio_base64: Buffer.alloc(1600).toString("base64") });
  t.mock.timers.tick(60);
  assert.ok(sent.includes("client.media.audio_chunk"));
  emit("server.action.interaction_connected");
  emit("server.system.ping", { event_id: 9 });
  t.mock.timers.tick(11000);
  emit("server.event.transcription", { role: "user", content: "Do we need a year?" });
  emit("server.event.transcription", { role: "bot", content: "Keep monthly for four months." });
  emit("server.media.audio_chunk", { audio_base64: Buffer.alloc(16000, 5).toString("base64"), status: "pending" });
  emit("server.media.audio_chunk", { status: "completed" });
  emit("server.media.audio_chunk", { sample_rate: 16000, status: "pending", audio_base64: Buffer.alloc(3200).toString("base64") });
  t.mock.timers.tick(700);
  const result = await turn;
  assert.equal(result.replyMs, 500);
  assert.equal(result.lines.length, 2);
  assert.ok(sent.includes("client.system.pong"));
  assert.ok(sent.includes("client.media.audio_chunk"));
  assert.equal(sent.at(-1), "client.action.interaction_end");
  assert.equal(socket.readyState, 3);
});

test("the session stops at 45 seconds even without a greeting", async t => {
  const { socket, sent } = channel(t);
  const session = webSession("wss://example.invalid", signal, {
    connected() {}, audio() {}, line() {}, interrupt() {},
  });
  socket.onopen();
  t.mock.timers.tick(45000);
  assert.equal(await session, "limit");
  assert.deepEqual(sent, ["client.action.interaction_start"]);
  assert.equal(socket.readyState, 3);
});

test("disconnect stops audio even if the capture callback fires late", async t => {
  const { socket, emit, sent } = channel(t);
  const controller = new AbortController();
  let push: (pcm: Uint8Array) => void = () => {};
  const session = webSession("wss://example.invalid", controller.signal, {
    connected: send => { push = send; }, audio() {}, line() {}, interrupt() {},
  });
  socket.onopen();
  emit("server.action.interaction_connected");
  controller.abort();
  push(new Uint8Array(640));
  assert.equal(await session, "disconnected");
  assert.ok(!sent.includes("client.media.audio_chunk"));
  assert.equal(socket.readyState, 3);
});
