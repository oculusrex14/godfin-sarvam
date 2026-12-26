import { strict as assert } from "node:assert";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { records, stepNames } from "../src/lib/product-runs";
import { demoStatusPayload } from "../src/lib/sarvam-demo-server";

test("the status list is backed by successful requests from this release", () => {
  const { products, capabilities } = demoStatusPayload();
  const expected = [4, 2, 2, 2, 1].slice(0, records.length);
  assert.deepEqual(records.map(d => products.filter(p => p.day === d.day).length), expected);
  assert.equal(new Set(products.map(p => p.name)).size, products.length);
  assert.equal(Object.keys(capabilities).length, products.length);
  for (const p of products) {
    assert.equal(capabilities[p.capability], true);
    const record = records[p.day - 1];
    assert.equal(record.day, p.day);
    assert.deepEqual(record, JSON.parse(readFileSync(p.receipt, "utf8")));
    assert.ok(record.checks.some(c => c.http === 200 && c.calls.some(call =>
      call.method === p.method && call.path === p.path && call.status >= 200 && call.status < 300 &&
      (!p.model || p.model === call.model)
    )), p.name);
  }
});

test("each visible action has a labelled, exportable record", () => {
  assert.equal(records.length, stepNames.length);
  const panel = readFileSync("src/app/CallPanel.tsx", "utf8");
  assert.equal(panel.match(/Screen: Day/g)?.length, records.length);
  assert.match(panel, /<RunProof /);
  for (const [i, record] of records.entries()) {
    assert.equal(record.day, i + 1);
    assert.equal(record.checks.length, stepNames[i].length);
    for (const c of record.checks) {
      assert.ok(c.route.startsWith("/api/"));
      assert.ok(c.output && c.calls.length);
      assert.ok(c.calls.every(r => r.status >= 200 && r.status < 300 && r.ms >= 0));
    }
  }
});
