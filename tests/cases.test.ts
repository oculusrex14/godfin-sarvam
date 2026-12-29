import test from "node:test";
import assert from "node:assert/strict";
import {
  samples,
  reconcile,
  readSample,
  sampleText,
  isCase,
  validDate,
  type CaseId,
  type Upi,
} from "../src/app/sarvam-demo/cases/records";
import {
  statement,
  presets,
  presetFor,
  checkPrism,
  criteria,
  prismInput,
} from "../src/app/sarvam-demo/cases/review";
import { verifyReplay } from "../src/app/sarvam-demo/cases/Replay";
import { POST } from "../src/app/api/case-review/route";

test("Cash and withholding require independent evidence", () => {
  for (const cash of [true, false])
    for (const credit of ["match", "wrong", "missing"] as const) {
      const f = reconcile({ ...samples.invoice, cash, credit });
      assert.equal(f.paid, cash ? 90000 : 0);
      assert.equal(f.verdict, !cash ? "cash" : credit === "match" ? "clear" : "proof");
      assert.equal(Boolean(f.draft), !(cash && credit === "match"));
      assert.equal(f.saved ?? 0, 0);
      assert.equal(f.recovered ?? 0, 0);
    }
  for (const lang of ["kn", "hi", "en"] as const) {
    const line = reconcile(samples.invoice, lang).draft!;
    assert.match(line, /GF-205/);
    assert.match(line, /16A/);
  }
});

test("The prior employer line only cancels if the salary agrees", () => {
  for (const carry of [0, 855000])
    assert.match(reconcile({ ...samples.salary, carry }).title, /14,25,000/);
  assert.equal(reconcile({ ...samples.salary, carry: 850000 }).verdict, "review");
  assert.match(verifyReplay(true), /Blocked/);
  assert.match(verifyReplay(false), /Accepted/);
});

test("Only two distinct settled transfers for one order produce a draft", () => {
  const statuses: Upi["status"][] = [
    "settled",
    "pending",
    "repeat",
    "other",
    "reversed",
    "refund",
    "both",
  ];
  for (const status of statuses)
    for (const purchases of [1, 2, null] as const) {
      const e = { ...samples.upi, status, purchases };
      const f = reconcile(e);
      const duplicate = status === "settled" && purchases === 1;
      assert.equal(f.possible ?? 0, duplicate ? 895 : 0);
      assert.equal(statement(e, f).includes("Draft only"), duplicate);
      assert.equal(f.saved ?? 0, 0);
      if (status === "both" || (["refund", "reversed"].includes(status) && purchases !== 1))
        assert.equal(f.verdict, "review");
      if (["refund", "reversed"].includes(status) && purchases === 1) {
        assert.equal(f.recovered, 895);
        assert.equal(f.paid, 895);
      }
    }
});

test("The cutoff is exclusive, even across February, and the agreement controls gross vs net", () => {
  const e = { ...samples.bonus, deadline: "2028-03-01", leave: "2028-02-29" };
  assert.match(reconcile(e).title, /2,00,000/);
  assert.match(reconcile({ ...e, basis: "net" }).title, /1,60,000/);
  assert.equal(reconcile({ ...e, leave: e.deadline }).verdict, "keep");
  assert.equal(validDate("2027-02-29"), false);
});

test("Only complete sample files with valid labels, dates and whole rupees load", () => {
  for (const id of Object.keys(samples) as CaseId[]) {
    const original = sampleText(samples[id]);
    assert.equal(sampleText(readSample(id, original.replaceAll("\n", "\r\n"))), original);
    for (const bad of [
      original + "\nAdditional terms",
      original.replace("INR ", "INR -"),
      original.replace("INR ", "INR 0."),
      original.slice(2),
    ])
      assert.throws(() => readSample(id, bad));
  }
  assert.throws(() =>
    readSample("bonus", sampleText(samples.bonus).replace("2027-02-01", "2027-02-29")),
  );
  assert.throws(() => readSample("invoice", sampleText(samples.invoice).replace("100000", "5000")));
  assert.equal(isCase("__proto__"), false);
});

test("Only named fictional cases reach the model. Its prompt excludes the verdict.", () => {
  for (const [key, e] of Object.entries(presets)) {
    assert.equal(presetFor(e), key);
    const prompt = prismInput(key)!;
    assert.equal(prompt.expected, reconcile(e).verdict);
    assert.ok(!Object.hasOwn(prompt.body.state, "verdict"));
  }
  assert.equal(presetFor({ ...samples.invoice, total: 121212 }), undefined);
  assert.equal(prismInput("__proto__"), null);
});
const scores = Object.fromEntries(
  Object.keys(criteria).map((k) => [k, k === "proof" ? 0.95 : k === "review" ? 0.05 : 0]),
);
const response = (probabilities = scores) => ({
  model: "sarvam-prism",
  answers: { decision: { type: "choice", choice: "proof", probabilities } },
});

test("Hold for disagreement, low confidence and malformed probabilities", () => {
  assert.ok(checkPrism(response(), "proof")?.agrees);
  assert.equal(checkPrism(response(), "cash")?.agrees, false);
  assert.equal(checkPrism(response({ ...scores, proof: 0.6, review: 0.4 }), "proof")?.agrees, false);
  for (const r of [
    null,
    {},
    response({ ...scores, proof: 1.1 }),
    response({ ...scores, other: 0 }),
    response({ ...scores, proof: 0, review: 1 }),
  ])
    assert.equal(checkPrism(r, "proof"), null);
});

test("Guarded route rejects arbitrary input, traces a stubbed provider and never leaks the key", async (t) => {
  const call = (fields: object) =>
    POST(
      new Request("http://localhost/api/case-review", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(fields),
      }),
    );
  const approved = { consent: true, live: true, preset: "invoice" };
  const env = process.env;
  process.env = {
    ...env,
    SARVAM_DEMO_ENABLED: "true",
    SARVAM_API_KEY: "stub-only",
    SARVAM_BASE_URL: "",
  };
  t.after(() => {
    process.env = env;
  });
  const mock = t.mock.method(globalThis, "fetch", async (url: string, init: RequestInit) => {
    assert.equal(url, "https://api.sarvam.ai/v2/systemone");
    assert.deepEqual(JSON.parse(String(init.body)), prismInput("invoice")!.body);
    return Response.json(response());
  });
  assert.equal((await call({ ...approved, consent: false })).status, 403);
  assert.equal((await call({ ...approved, text: "no" })).status, 400);
  assert.equal((await call({ ...approved, preset: "constructor" })).status, 400);
  assert.equal(mock.mock.callCount(), 0);
  const r = await call(approved);
  assert.equal(r.status, 200);
  assert.match(r.headers.get("X-Sarvam-Calls")!, /sarvam-prism/);
  const raw = await r.text();
  assert.ok(JSON.parse(raw).agrees);
  assert.doesNotMatch(raw, /stub-only/);
  assert.equal(mock.mock.callCount(), 1);
});
