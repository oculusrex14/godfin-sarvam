import assert from "node:assert/strict";

export async function run(base) {
  assert.ok(typeof base === "string" && /^https?:\/\/(?:127\.0\.0\.1|localhost|\[::1\])(?::\d{1,5})?\/?$/i.test(base),
    "Day 3 checks require a loopback origin.");
  const response = await fetch(new URL("/api/day-3", base), {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ live: true, consent: true }),
    redirect: "error", credentials: "omit", signal: AbortSignal.timeout(190_000),
  });
  assert.ok(response.ok, `Day 3 failed with HTTP ${response.status}.`);
  const data = await response.json();
  const { capture, model, drafts, prism, preview } = data;
  assert.ok(data.live === true && data.previewOnly === true, "Expected a live preview.");
  assert.ok(/^dictate-v1(?:-\d{4}-\d{2}-\d{2})?$/.test(capture?.model) &&
    typeof capture.transcript === "string" && /lunch/i.test(capture.transcript) &&
    /budget/i.test(capture.transcript) && /storage/i.test(capture.transcript) &&
    Number.isFinite(capture.seconds) && capture.seconds > 0 && capture.seconds <= 30, "Check Dictate evidence.");
  assert.ok(model === "sarvam-105b" && Object.keys(drafts).length === 3 &&
    drafts.lunch?.kind === "expense" && drafts.lunch.rupees === 280 &&
    drafts.budget?.kind === "budget" && drafts.budget.rupees === 12000 &&
    drafts.storage?.kind === "monthly" && drafts.storage.rupees === 830, "Check the three drafts.");
  assert.ok(prism?.model === "sarvam-prism" && prism.choice === "duplicate" &&
    Number.isFinite(prism.probability) && prism.probability > 0 && prism.probability <= 1, "Check the Prism choice.");
  assert.ok(preview?.spentBefore === 10000 && preview.spent === 10280 && preview.limit === 12000 &&
    preview.remaining === 1720 && preview.storageMonthly === 830 && preview.storageStatus === "held" &&
    preview.annualOverstatement === 9960, "Check local totals and the storage hold.");

  const calls = JSON.parse(response.headers.get("X-Sarvam-Calls") || "[]");
  assert.deepEqual(calls.map(c=>c.path), ["/v2/dictate","/v2/chat/completions","/v2/systemone"]);
  assert.deepEqual(calls.map(c=>c.model), ["dictate-v1","sarvam-105b","sarvam-prism"]);
  assert.ok(calls.every(c=>c.status===200));
  return [{route:"/api/day-3", http:response.status, input:{file:"day-3-note.wav"}, calls,
    output:{capture,model,drafts,prism,preview}}];
}
