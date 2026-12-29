import { deepEqual, equal, match, ok, throws } from "node:assert/strict";
import { test } from "node:test";
import { verifiedSteps, reviewSteps, handoff } from "../src/app/practice-commands";
import records from "../examples/day-5/verified.json";

const matched = ["fill_salary", "check_tds", "stage_credit"] as const;
const missing = ["fill_salary", "check_tds", "hold_credit"] as const;

test("matched recording returns fixed frozen steps", () => {
  const steps = verifiedSteps("matched", matched);
  equal(steps.length, 3);
  deepEqual(steps.map(({ command, field, highlight, stop }) => [command, field, highlight, stop]), [
    ["fill_salary", "salary", "salary-field", false],
    ["check_tds", "records", "tds-records", false],
    ["stage_credit", "review", "credit-review", false],
  ]);
  ok(Object.isFrozen(steps) && steps.every(Object.isFrozen));
  deepEqual(steps, verifiedSteps("matched", [...matched]));
});
test("missing-credit recording is accepted and ends with a stop", () => {
  const steps = verifiedSteps("missing", missing), last = steps.at(-1);
  deepEqual(steps.map(({ command, field, stop }) => [command, field, stop]), [
    ["fill_salary", "salary", false], ["check_tds", "records", false], ["hold_credit", "hold", true],
  ]);
  ok(last);
  match(last.highlight, /^missing-credit$/);
  match(last.caption, /missing.*stop/i);
});
test("malformed runtime input is rejected", () => {
  for (const scenario of [undefined, null, "", "Matched", 1, {}, []])
    throws(() => verifiedSteps(scenario as "matched", matched), TypeError);
  for (const actions of [undefined, null, "fill_salary", {}, new Set(matched)])
    throws(() => verifiedSteps("matched", actions as unknown as readonly string[]), TypeError);
  for (const actions of [[undefined, "check_tds", "stage_credit"], [1, "check_tds", "stage_credit"], new Array(3)])
    throws(() => verifiedSteps("matched", actions as unknown as readonly string[]), RangeError);
});
test("sequence deviations and mismatches are rejected", () => {
  const invalidForMatched = [[], ["fill_salary"], ["fill_salary", "check_tds"], ["check_tds", "fill_salary", "stage_credit"], ["fill_salary", "fill_salary", "stage_credit"], ["fill_salary", "check_tds", "invent_credit"], [...matched, "hold_credit"], missing];
  for (const actions of invalidForMatched) throws(() => verifiedSteps("matched", actions), RangeError);
  for (const actions of [matched, ["fill_salary", "check_tds"], ["fill_salary", "check_tds", "invent_credit"], [...missing, "extra"]])
    throws(() => verifiedSteps("missing", actions), RangeError);
});

test("review required before an example worksheet can be generated",()=>{
  const [checked, hold] = records.checks.map(x=>x.output);
  equal(reviewSteps(checked).balance,8000);
  throws(()=>handoff(checked,false));
  match(handoff(checked,true),/INR 8,000/);
  equal(reviewSteps(hold).balance,null);
  const note = handoff(hold,false);
  match(note,/No credit was added/);
  equal(note.includes("refund"),false);
  equal(note.includes("8,000"),false);
  for (const patch of [{status:"declaration"},{tds:0},{proposed:12001},{salary:null}]) {
    throws(()=>handoff({...checked,practice:{...checked.practice,...patch}},true));
  }
  throws(()=>handoff({...checked,decision:hold.decision},true));
});

test("a repeated number from the first job cannot unlock a worksheet", () => {
  const [matchRun, heldRun] = records.checks.map(x => x.output);
  const note = handoff(heldRun, true, true);
  match(note, /previous job/);
  match(note, /October to December/);
  match(note, /No message was sent/);
  equal(/refund|93,800|8,000/i.test(note), false);
  throws(() => handoff(matchRun, true, true), /unrelated employer/);
  throws(() => handoff(matchRun, false, false), /Check both records/);
  equal(reviewSteps(heldRun).tds, 81800);
  equal(reviewSteps(heldRun).balance, null);
  equal(reviewSteps(matchRun).balance, 8000);
});
