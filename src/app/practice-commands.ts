export type PracticeStep = Readonly<{
  command: "fill_salary" | "check_tds" | "stage_credit" | "hold_credit";
  field: "salary" | "records" | "review" | "hold";
  highlight: string;
  caption: string;
  stop: boolean;
}>;

const CUES = {
  fill_salary: ["salary", "salary-field", "Fill the salary field in the practice form."],
  check_tds: ["records", "tds-records", "Open and check the practice TDS records."],
  stage_credit: ["review", "credit-review", "Review the staged credit in the practice form."],
  hold_credit: ["hold", "missing-credit", "Credit is missing. Stop and hold."],
} as const;
const RECORDED = Object.freeze({
  matched: Object.freeze(["fill_salary", "check_tds", "stage_credit"] as const),
  missing: Object.freeze(["fill_salary", "check_tds", "hold_credit"] as const),
});
const makeSteps = (commands: readonly (keyof typeof CUES)[]): readonly PracticeStep[] =>
  Object.freeze(commands.map((command) => {
    const [field, highlight, caption] = CUES[command];
    return Object.freeze({ command, field, highlight, caption, stop: command === "hold_credit" });
  }));
const STEPS: Readonly<Record<"matched" | "missing", readonly PracticeStep[]>> = Object.freeze({
  matched: makeSteps(RECORDED.matched),
  missing: makeSteps(RECORDED.missing),
});

export function verifiedSteps(
  scenario: "matched" | "missing",
  actions: readonly string[],
): readonly PracticeStep[] {
  if (scenario !== "matched" && scenario !== "missing") throw new TypeError("Invalid scenario");
  if (!Array.isArray(actions)) throw new TypeError("Actions must be an array");
  const recorded: readonly string[] = RECORDED[scenario];
  if (actions.length !== recorded.length || recorded.some((command, index) => actions[index] !== command))
    throw new RangeError("Actions must match the exact recorded sequence");
  return STEPS[scenario];
}

export type ExampleRun = {
  practice: {
    scenario: string; status: string; actions: readonly string[];
    salary: null | { gross: number; deduction: number; taxable: number; tax: number };
    tds: number; proposed: number | null;
  };
  decision: { choice: string };
  explanation: string;
};

export function reviewSteps(run: ExampleRun) {
  const { scenario, actions, salary, tds, proposed, status } = run.practice;
  if (scenario !== "matched" && scenario !== "missing") throw new Error("Unsupported case");
  const steps = verifiedSteps(scenario, actions);
  const missing = scenario === "missing";
  if (status !== (missing ? "stopped" : "review") || proposed !== (missing ? null : 12000)
      || tds !== 81800 || run.decision.choice !== (missing ? "mismatch" : "omission")
      || !salary || salary.gross !== 1425000 || salary.taxable !== 1350000 ||
      salary.deduction !== 75000 || salary.tax !== 85800) throw new Error("Practice amounts or records do not match");
  const balance = missing ? null : tds + (proposed ?? 0) - salary.tax;
  return { steps, missing, salary, tds, proposed, balance };
}

export function handoff(run: ExampleRun, reviewed: boolean, wrongJob = false) {
  const { missing, tds, proposed, balance } = reviewSteps(run);
  const heading = "GODFIN | Practice only | AY 2026–27 | No filing or payment\n";
  if (wrongJob && !missing) throw new Error("An unrelated employer cannot supply the missing credit");
  if (missing) return heading + "\nFor payroll review · Employer B\nMy Form 16 for FY 2025–26 shows INR 12,000 withheld, but that entry is missing in Form 26AS." +
    (wrongJob ? " I am checking October to December. The April to June entry is for my previous job." : "") +
    " Could you check the TDS return and let me know when I can check my statement again?\n\nNo credit was added. No message was sent.";
  if (reviewed !== true || proposed === null || balance === null) throw new Error("Check both records first");
  return heading + "\nReview worksheet\nTwo salaries total INR 14,25,000. The practice calculation includes one standard deduction of INR 75,000.\nTax with cess: INR 85,800.\nInitial TDS: INR " + tds.toLocaleString("en-IN") +
    ".\nSecond TDS checked in Form 16 and Form 26AS: INR " + proposed.toLocaleString("en-IN") +
    ".\nTDS after review: INR " + (tds+proposed).toLocaleString("en-IN") +
    ".\nPossible refund subject to verification: INR " + balance.toLocaleString("en-IN") + ".\nStop before declaration. This is not a return.";
}
