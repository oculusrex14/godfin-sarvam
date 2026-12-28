import assert from "node:assert/strict";
import test, { type TestContext } from "node:test";
import { POST } from "../src/app/api/payment-check/route";

const selection = { live: true, consent: true, scenario: "matched" };
function paymentReply(choice: string, matched: number, missing = 1 - matched) {
  return { model: "sarvam-prism", answers: { credit: { type: "choice", choice, probabilities: { matched, missing } } } };
}

// Exercise the handler and its receipt entirely in memory.
function paymentRequest(t: TestContext) {
  const env = process.env, original = globalThis.fetch;
  t.after(() => { process.env = env; globalThis.fetch = original; });
  process.env = { NODE_ENV:"test", SARVAM_DEMO_ENABLED: "true", SARVAM_API_KEY: "offline" };
  return async (body: object, reply?: object) => {
    const sent: Request[] = [];
    globalThis.fetch = async (url, init) => {
      sent.push(new Request(url, init));
      return Response.json(reply ?? {});
    };
    const response = await POST(new Request("http://127.0.0.1:5312/api/payment-check", {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
    }));
    const calls = JSON.parse(response.headers.get("X-Sarvam-Calls")!);
    const output = await response.json();
    assert.equal(sent.length, reply ? 1 : 0);
    assert.equal(calls.length, sent.length);
    if (reply) {
      assert.equal(sent[0].url, "https://api.sarvam.ai/v2/systemone");
      const input = await sent[0].json();
      if (response.ok) {
        assert.deepEqual(input.state, { invoice: output.invoice, source: output.source, credits: output.credits });
        assert.equal(response.headers.get("Cache-Control"), "no-store");
      }
      assert.equal(input.questions.credit.type, "choice");
      assert.deepEqual(Object.keys(input.questions.credit.criteria), ["matched", "missing"]);
      assert.ok(Number.isInteger(calls[0].ms) && calls[0].ms >= 0);
      assert.deepEqual(calls[0], { method: "POST", path: "/v2/systemone", model: "sarvam-prism", status: 200, ms: calls[0].ms });
    }
    return { status: response.status, output };
  };
}

test("Only an approved fixed choice with a key can reach Prism", async t => {
  const send = paymentRequest(t);
  for (const patch of [{ live: false }, { consent: "true" }]) {
    assert.equal((await send({ ...selection, ...patch })).status, 403);
  }
  for (const patch of [{ scenario: "other" }, { scenario: ["matched"] }, { credits: [] }, { text: "custom" }]) {
    assert.equal((await send({ ...selection, ...patch })).status, 422);
  }
  delete process.env.SARVAM_API_KEY;
  assert.equal((await send(selection)).status, 503);
});

test("Repeating a match counts the verified incoming credit once", async t => {
  const send = paymentRequest(t);
  const reply = paymentReply("matched", .8);
  const { status, output } = await send(selection, reply);
  assert.equal(status, 200);
  assert.deepEqual(output.invoice, { id: "GF-104", customer: "Meera", openINR: 10000, reportedINR: 5000 });
  assert.match(output.source, /bank alerts synced to Gmail/);
  assert.deepEqual(output.credits, [{
    direction: "incoming", verified: true, payer: "Meera", amountINR: 5000, invoiceId: "GF-104", referenceEnding: "4821",
  }]);
  assert.deepEqual([output.balanceINR, output.status, output.contacted], [5000, "matched", false]);
  assert.deepEqual((await send(selection, reply)).output, output);
});

test("Absent evidence, disagreement or a weak match leaves the payment open for the owner", async t => {
  const send = paymentRequest(t);
  for (const [scenario, choice, score] of [
    ["missing", "missing", .01], ["missing", "matched", .99],
    ["matched", "missing", .01], ["matched", "matched", .799],
  ] as const) {
    const { status, output } = await send({ ...selection, scenario }, paymentReply(choice, score));
    assert.equal(status, 200);
    assert.equal(output.credits.length, scenario === "missing" ? 0 : 1);
    assert.deepEqual([output.balanceINR, output.status, output.contacted], [10000, "hold", false]);
    assert.match(output.nextStep, /unconfirmed.*owner must check the bank first.*approve one callback.*Meera.*transfer reference/);
  }
});

test("Invalid Prism answers never produce a new balance", async t => {
  const send = paymentRequest(t);
  for (const reply of [{}, paymentReply("other", .99), paymentReply("matched", .1),
    paymentReply("matched", 1.1), paymentReply("matched", .9, .6)]) {
    const { status, output } = await send(selection, reply);
    assert.equal(status, 502);
    assert.equal(output.balanceINR, undefined);
  }
});
