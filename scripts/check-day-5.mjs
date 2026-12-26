import assert from "node:assert/strict";

export async function run(base) {
  const url = new URL(base);
  assert.ok(url.protocol === "http:" && ["127.0.0.1", "[::1]", "localhost"].includes(url.hostname)
    && !url.username && !url.password && !url.search && !url.hash && url.pathname === "/",
  "Day Five requires a loopback HTTP origin");

  const checks = [];
  // Run cases sequentially. A second agent starts only after the first cleanup was confirmed.
  for (const scenario of ["matched", "missing"]) {
    const route = "/api/day-5";
    const response = await fetch(new URL(route, url), {
      method: "POST", redirect: "error", signal: AbortSignal.timeout(240000),
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ live: true, consent: true, scenario }),
    });
    assert.ok(response.ok, "Day Five " + scenario + " returned HTTP " + response.status);
    const result = await response.json();
    const calls = JSON.parse(response.headers.get("X-Sarvam-Calls") || "[]");
    assert.ok(calls.every(x => x.status >= 200 && x.status < 300 && Number.isInteger(x.ms)));
    assert.deepEqual(calls.map(c => c.method + " " + c.path), [
      "POST /v2/systemone", "POST /v2/agents", "POST /v2/agents/{id}/versions",
      "POST /v2/agents/{id}/deploy", "POST /v1/conversations", "POST /v1/responses",
      ...Array(3).fill("POST /v1/conversations/{id}/tool-results"),
      "DELETE /v1/conversations/{id}", "DELETE /v2/agents/{id}", "POST /v2/chat/completions",
    ]);
    assert.equal(calls[0].model, "sarvam-prism");
    assert.equal(calls.at(-1).model, "sarvam-105b");
    const p = result.practice;
    const matched = scenario === "matched";
    assert.ok(result.source === "live" && result.cleanup === "deleted", "Live cleanup was not confirmed");
    assert.equal(result.decision?.choice, matched ? "omission" : "mismatch");
    assert.ok(Number.isFinite(result.decision.confidence)
      && result.decision.confidence >= 0 && result.decision.confidence <= 1);
    assert.ok(result.model === "sarvam-105b" && typeof result.explanation === "string"
      && result.explanation.includes("₹12,000") && !/refund|guarantee/i.test(result.explanation));
    assert.equal(p.scenario, scenario);
    assert.equal(p.status, matched ? "review" : "stopped");
    assert.deepEqual(p.actions, ["fill_salary", "check_tds", matched ? "stage_credit" : "hold_credit"]);
    assert.deepEqual(p.salary, {gross: 1425000, deduction: 75000, taxable: 1350000, tax: 85800});
    assert.equal(p.tds, 81800);
    assert.equal(p.salary.tax - p.tds, 4000);
    assert.equal(p.proposed, matched ? 12000 : null);
    if (matched) assert.equal(p.tds + p.proposed - p.salary.tax, 8000);
    checks.push({route, input: {scenario}, http: response.status, calls, output: result});
  }
  return checks;
}
