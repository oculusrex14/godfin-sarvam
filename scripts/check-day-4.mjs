import { pathToFileURL } from "node:url";
import { writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { setTimeout as pause } from "node:timers/promises";

function verify(ok, message) {
  if (!ok) throw new Error("Day 4 · " + message);
}

function evidence(audio) {
  const wav = Buffer.from(audio || "", "base64");
  verify(wav.length > 8000 && wav.toString("ascii", 0, 4) === "RIFF" &&
    wav.toString("ascii", 8, 12) === "WAVE" && wav.indexOf("data") >= 12,
    "Expected a playable WAV file.");
  return { wavBytes: wav.length, sha256: createHash("sha256").update(wav).digest("hex") };
}

// Both actions use the same loopback route as the buttons. Never retry a paid step.
export async function run(base, {studioOnly = false} = {}) {
  const origin = new URL(base);
  verify(["127.0.0.1", "[::1]", "localhost"].includes(origin.hostname) &&
    ["http:", "https:"].includes(origin.protocol) && !origin.username && !origin.password &&
    origin.pathname === "/" && !origin.search && !origin.hash, "Use a loopback origin.");
  const endpoint = new URL("/api/day-4", origin);
  const calls = [];
  async function post(action, receipt) {
    const response = await fetch(endpoint, {
      method: "POST", headers: { "Content-Type": "application/json" }, redirect: "error",
      body: JSON.stringify({ live: true, consent: true, action, receipt }), signal: AbortSignal.timeout(65000),
    });
    verify(response.ok, `${action} returned HTTP ${response.status}. Check setup and previous jobs before rerunning.`);
    const log = JSON.parse(response.headers.get("X-Sarvam-Calls") || "[]");
    verify(log.length && log.every(c => c.status >= 200 && c.status < 300 &&
      Number.isInteger(c.ms) && !/[?=]/.test(c.path)), "Missing or unsuccessful provider call.");
    calls.push(...log);
    return response.json();
  }

  let replyBytes;
  async function askDiallo() {
    const turn = await post("turn");
    verify(turn.kind === "voice" && turn.connected === true && turn.completed === true &&
      turn.disconnected === true && turn.inputMs === 5920 && Number.isInteger(turn.replyMs) &&
      turn.replyMs >= 250 && turn.replyMs <= 30000, "Incomplete recorded exchange.");
    const heard = turn.lines.findIndex(line => line.role === "user" && /backup|exam|family|four months|4 months/i.test(line.content));
    const reply = turn.lines.slice(heard + 1).filter(line => line.role === "bot").map(line => line.content).join(" ");
    verify(heard >= 0 && /monthly|per month|month.by.month|each month/i.test(reply) && /(?:four|4)\s+months?/i.test(reply),
      "Check the question and monthly recommendation in Voice Agents before running the dub.");
    verify(calls.length === 1 && calls[0].method === "GET" &&
      calls[0].path === "/api/app-runtime/orgs/{org}/workspaces/{workspace}/apps/{agent}/url",
      "Expected a signed Voice Agents web grant.");
    if (process.argv.includes("--save")) replyBytes = Buffer.from(turn.audio, "base64");
    return {
      route: endpoint.pathname, input: { action: "turn" }, http: 200, calls: calls.splice(0),
      output: { kind: turn.kind, lines: turn.lines, inputMs: turn.inputMs, replyMs: turn.replyMs,
        connected: turn.connected, completed: turn.completed, disconnected: turn.disconnected, ...evidence(turn.audio) },
    };
  }

  const voice = studioOnly ? null : await askDiallo();
  const job = await post("dub");
  verify(job.kind === "pending" && typeof job.receipt === "string" && job.receipt.length > 55,
    "Missing dubbing receipt. Check Content Studio.");
  for (let i = 0; i < 10; i++) {
    await pause(15000);
    const track = await post("progress", job.receipt);
    if (track.kind === "pending") continue;
    verify(track.kind === "dub" && track.language === "hi-IN" &&
      Number.isInteger(track.durationMs) && track.durationMs > 0, "Hindi export failed.");
    const dub = { kind: track.kind, language: track.language, durationMs: track.durationMs, ...evidence(track.audio) };
    verify(dub.sha256 !== voice?.output.sha256 &&
      dub.sha256 !== "29f82977e2ab05fa189f8b8e547069f26a3a4b17f74d22a4dd8880693a9d6fd5",
      "Expected a distinct Hindi export.");
    const sequence = [...new Set(calls.map(c => c.method + " " + c.path))];
    const expected = [
      "POST /dubbing/jobs", "PUT /{signed-upload}", "POST /dubbing/jobs/{id}/start",
      "GET /dubbing/jobs/{id}/live-status", "GET /dubbing/jobs/{id}/export-status", "GET /{signed-export}",
    ];
    verify(sequence.join("|") === expected.join("|"), "Dubbing requests were incomplete.");
    // Only the included fixed question and recap can reach this runner.
    if (!studioOnly && process.argv.includes("--save")) {
      await writeFile("public/day-4-reply.wav", replyBytes);
      await writeFile("public/day-4-hindi.wav", Buffer.from(track.audio, "base64"));
    }
    const result = {route: endpoint.pathname, input: {action:"dub"}, http: 200, calls, output: dub};
    return voice ? [voice, result] : [result];
  }
  throw new Error("Day 4 · Polling stopped. Check the existing job in Content Studio before rerunning.");
}

// A reviewer can run just the Content Studio action with the standard key.
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (process.argv.slice(2).join(" ") !== "--studio --confirm") {
    console.log("This check creates one paid Hindi dub. To approve, run npm run studio -- --confirm");
    process.exitCode = 1;
  } else {
    const [receipt] = await run("http://127.0.0.1:5312", {studioOnly:true});
    console.log(JSON.stringify(receipt, null, 2));
  }
}
