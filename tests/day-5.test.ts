import assert from "node:assert/strict";
import test from "node:test";
import { applyReview, evidence, localExample, perform, start, type Scenario } from "../src/lib/day-5-case";
import { operateCowork } from "../src/lib/day-5-cowork";
import { readCase, readDecision, readExplanation } from "../src/lib/day-5";

test("Day 5 combines pay before taking one deduction and adding cess", () => {
  const e = evidence("matched");
  assert.deepEqual([e.first.salary, e.second.salary, e.gross, e.deduction, e.taxable],
    [855000, 570000, 1425000, 75000, 1350000]);
  assert.deepEqual(e.slabs.map(s => s.tax), [0, 20000, 40000, 22500]);
  assert.deepEqual([e.slabTax, e.cess, e.tax], [82500, 3300, 85800]);
  assert.deepEqual([e.form16, e.form26as, e.draft, e.gap, e.due, e.possibleRefund],
    [93800, 93800, 81800, 12000, 4000, 8000]);
});

test("Day 5 requires a separate local review and cannot double-count or declare", () => {
  const p = localExample("matched");
  assert.deepEqual([p.status, p.tds, p.proposed], ["review", 81800, 12000]);
  assert.throws(() => applyReview(p, false));
  assert.throws(() => applyReview({ ...p, proposed: 24000 }, true));
  const done = applyReview(p, true);
  assert.deepEqual([done.status, done.tds, done.proposed], ["declaration", 93800, null]);
  assert.throws(() => applyReview(done, true));
  for (const name of ["declare", "submit", "pay", "email", "stage_credit"]) {
    assert.throws(() => perform(done, name, {}));
  }
});

test("Day 5 stops when 26AS lacks the second line even if Form 16 shows it", () => {
  const e = evidence("missing");
  assert.deepEqual([e.form16, e.form26as, e.second.form26as, e.possibleRefund], [93800, 81800, null, null]);
  const p = localExample("missing");
  assert.deepEqual([p.status, p.tds, p.proposed], ["stopped", 81800, null]);
  assert.throws(() => applyReview(p, true));
  assert.throws(() => perform({ ...p, status: "checked" }, "stage_credit", { amount: 12000 }));
});

test("Day 5 rejects illegal actions, inputs, fabricated figures and Prism disagreement", () => {
  const before = start("matched");
  assert.throws(() => perform(before, "check_tds", {}));
  assert.throws(() => perform(before, "fill_salary", { deduction: 150000 }));
  const checked = perform(perform(before, "fill_salary", {}), "check_tds", {});
  for (const args of [null, [], { amount: 12001 }, { amount: "12000" }, { amount: 12000, confirm: true }]) {
    assert.throws(() => perform(checked, "stage_credit", args));
  }
  const body = { live: true, consent: true, scenario: "matched" };
  assert.equal(readCase(body), "matched");
  for (const override of [{ scenario: "other" }, { prompt: "declare" }, { live: false }, { consent: 1 }]) {
    assert.throws(() => readCase({ ...body, ...override }));
  }
  const credit = { type: "choice", choice: "omission", confidence: 0.91 };
  const reply = { model: "sarvam-prism", answers: { credit } };
  assert.equal(readDecision(reply, "matched").confidence, 0.91);
  assert.throws(() => readDecision(reply, "missing"));
  assert.throws(() => readDecision({ ...reply, answers: { credit: { ...credit, confidence: 101 } } }, "matched"));
});

test("Day 5 accepts a plain explanation about the right record and rejects advice and promises", () => {
  const draft = "The draft misses ₹12,000 withheld by the second employer.";
  const hold = "The statement lacks the ₹12,000 the second job withheld.";
  assert.equal(readExplanation(draft.replace("₹12,000", "₹12000"), "matched"), draft);
  assert.equal(readExplanation(hold, "missing"), hold);
  assert.throws(() => readExplanation(draft, "missing"));
  for (const line of [
    draft + " A refund is guaranteed.", draft.replace("₹12,000", "₹24,000"),
    draft + " Get the cash back.", draft + " Pay now.", draft + " File immediately.",
  ]) {
    assert.throws(() => readExplanation(line, "matched"));
  }
});

function pause(n: number, name: string, args: unknown = {}) {
  const calls = [{ toolCallId: "tool_" + n, name, arguments: args }];
  return "data: " + JSON.stringify({ type: "data-function-call-request", data: { requestId: "req_" + n, calls } })
    + "\r\n\r\ndata: [DONE]\r\n";
}

function exercise(scenario: Scenario, streams: string[], failCleanup = false) {
  const paths: string[] = [];
  const posts: Array<{ path: string; body: string; key: string | null }> = [];
  const send: typeof fetch = async (input, init) => {
    const { origin, pathname } = new URL(String(input));
    if (origin !== "https://chat.sarvamclaw.sarvam.ai" || init?.redirect !== "error") throw new Error();
    const headers = new Headers(init.headers);
    if (headers.get("X-Panja-Origin") !== "managed_agents" || headers.get("Authorization") !== "Bearer test") throw new Error();
    paths.push(init.method + " " + pathname);
    if (init.method === "DELETE") return new Response(null, { status: failCleanup ? 500 : 204 });
    posts.push({ path: pathname, body: String(init.body), key: headers.get("Idempotency-Key") });
    if (pathname === "/v2/agents") return Response.json({ id: "agent_local" });
    if (pathname === "/v1/conversations") return Response.json({ id: "session_local" });
    if (pathname === "/v1/responses" || pathname.endsWith("/tool-results")) return new Response(streams.shift());
    return Response.json({});
  };
  const choice = scenario === "matched" ? "omission" : "mismatch";
  return { paths, posts, result: operateCowork("test", scenario, { choice, confidence: 0.93 }, undefined, send) };
}

const end = 'data: {"type":"finish","finishReason":"stop"}\n\ndata: [DONE]\n';
const cleanup = ["DELETE /v1/conversations/session_local", "DELETE /v2/agents/agent_local"];

for (const scenario of ["matched", "missing"] as const) {
  test("Day 5 handles three real-protocol pauses offline and cleans up · " + scenario, async () => {
    const { paths, posts, result } = exercise(scenario, [
      pause(1, "fill_salary"), pause(2, "check_tds"),
      scenario === "matched" ? pause(3, "stage_credit", '{"amount":12000}') : pause(3, "hold_credit"), end,
    ]);
    const state = await result;
    assert.deepEqual(state, localExample(scenario));
    assert.doesNotMatch(JSON.stringify(state), /agent_local|session_local|tool_|req_/);
    assert.deepEqual(paths.slice(-2), cleanup);
    assert.equal(paths.length, 10);
    const settings = JSON.parse(posts[0].body).settings;
    assert.ok(Object.values(settings.builtin_tools).every(value => value === false));
    assert.equal(settings.limits.max_turns, 5);
    const replies = posts.filter(post => post.path.endsWith("/tool-results"));
    assert.deepEqual(replies.map(post => post.key), ["req_1", "req_2", "req_3"]);
    assert.equal(JSON.parse(JSON.parse(replies[0].body).results[0].output).tax, 85800);
    assert.equal(JSON.parse(JSON.parse(replies[2].body).results[0].output).tds, 81800);
  });
}

test("Day 5 stops and cleans up after truncation, repeats, unsafe requests or a mismatched write", async () => {
  for (const streams of [
    [end], ["data: [DONE]"], [pause(1, "pay")], [pause(1, "fill_salary"), pause(1, "check_tds")],
    [pause(1, "fill_salary"), pause(2, "check_tds"), pause(3, "stage_credit", { amount: 12000 })],
    ['data: {"type":"data-turn-limit"}\n' + end],
  ]) {
    const { paths, result } = exercise("missing", streams);
    await assert.rejects(result, /Cowork stopped/);
    assert.deepEqual(paths.slice(-3), ["POST /v1/conversations/session_local/stop", ...cleanup]);
  }
  const failed = exercise("missing", [end], true);
  await assert.rejects(failed.result, /Cleanup was incomplete/);
  assert.deepEqual(failed.paths.slice(-2), cleanup);
});
