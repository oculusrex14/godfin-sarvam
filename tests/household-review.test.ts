import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { approvedAudio } from "../src/lib/day-4-audio";
import { POST } from "../src/app/api/family-overlap/route";
import receipt from "../examples/day-4/household.json";
import { test } from "node:test";
import { match, strictEqual } from "node:assert/strict";
import {
  ANNUAL_AVOIDABLE_INR,
  MONTHLY_EACH_INR,
  reviewHouseholdBackup,
  type ReviewFacts,
} from "../src/lib/household-review";
const ready: ReviewFacts = {
  advisory: "overlap",
  billing: "separate-paid-accounts",
  familySharing: true,
  capacityForBoth: true,
  filesSafe: true,
  bothAgree: true,
};
test("confirmed overlap earns savings only when every gate passes", () => {
  const result = reviewHouseholdBackup(ready);
  strictEqual(MONTHLY_EACH_INR, 830);
  strictEqual(result.decision, "confirmed-overlap");
  strictEqual(result.annualAvoidableInr, ANNUAL_AVOIDABLE_INR);
  strictEqual(result.annualAvoidableInr, 9_960);
  strictEqual(result.autoCancel, false);
  match(result.memo, /keep both copies safe/i);
});
test("missing or unconfirmed evidence fails closed", () => {
  const gaps: Partial<ReviewFacts>[] = [
    { advisory: "unclear" },
    { billing: "unknown" },
    { familySharing: false },
    { capacityForBoth: false },
    { filesSafe: false },
    { bothAgree: false },
  ];
  for (const gap of gaps) {
    const result = reviewHouseholdBackup({ ...ready, ...gap });
    strictEqual(result.decision, "insufficient-evidence", JSON.stringify(gap));
    strictEqual(result.annualAvoidableInr, 0);
    strictEqual(result.autoCancel, false);
  }
});

test("different needs and same debit are never counted as savings", () => {
  const different = reviewHouseholdBackup({ ...ready, advisory: "different" });
  strictEqual(different.decision, "different-needs");
  strictEqual(different.annualAvoidableInr, 0);

  const sameDebit = reviewHouseholdBackup({ ...ready, billing: "same-debit" });
  strictEqual(sameDebit.decision, "same-debit");
  strictEqual(sameDebit.annualAvoidableInr, 0);
  strictEqual(sameDebit.autoCancel, false);
  match(sameDebit.memo, /duplicate lines/i);
});

test("the checked family question and Hindi response are distinct from the voice call", async () => {
  const {wav} = await approvedAudio("household");
  strictEqual(wav.length > 250000,true);
  const hash = createHash("sha256").update(readFileSync("public/family-dub.wav")).digest("hex");
  strictEqual(hash,receipt.output.sha256);
  strictEqual(receipt.output.advisory, "overlap");
  strictEqual(receipt.output.confidence >= .8, true);
  strictEqual(receipt.calls[0].path, "/v2/systemone");
  strictEqual(receipt.calls[0].model,"sarvam-prism");
  strictEqual(receipt.calls[1].path,"/dubbing/jobs");
  strictEqual(receipt.calls.every(c=>c.status>=200 && c.status<300),true);
});

test("no consent means no Prism check and no dubbing",async()=>{
  const response = await POST(new Request("http://localhost/api/family-overlap", {
    method: "POST", headers:{"Content-Type":"application/json"},body: JSON.stringify({live:true,consent:false}),
  }));
  strictEqual(response.status,403);
  strictEqual(response.headers.get("X-Sarvam-Calls"),"[]");
});
