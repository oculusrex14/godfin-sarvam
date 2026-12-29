import { reconcile, samples, type Evidence, type Finding, type Verdict } from "./records";

// Only server-owned examples are eligible for the optional model call.
export const presets: Record<string, Evidence> = {
  ...samples,
  taxOnly: { ...samples.invoice, credit: "match", cash: false },
  wrongPayer: { ...samples.invoice, credit: "wrong" },
  settledInvoice: { ...samples.invoice, credit: "match" },
  noCarry: { ...samples.salary, carry: 0 },
  conflictingPay: { ...samples.salary, carry: 850000 },
  oneOrder: { ...samples.upi, status: "settled", purchases: 1 },
  twoOrders: { ...samples.upi, status: "settled", purchases: 2 },
  reversal: { ...samples.upi, status: "reversed", purchases: 1 },
  laterExit: { ...samples.bonus, leave: samples.bonus.deadline },
};
export function presetFor(e: Evidence) {
  return Object.keys(presets).find((key) => {
    const p = presets[key];
    return (
      p.id === e.id &&
      Object.entries(p).every(([k, v]) => Object.entries(e).some(([n, x]) => k === n && x === v))
    );
  });
}

export const criteria: Record<Verdict, string> = {
  proof: "Invoice cash received but tax proof is missing or from another payer.",
  cash: "The invoice bank transfer is unconfirmed, even if the tax record exists.",
  review: "Conflicting records or a missing decision require manual review.",
  clear:
    "Records agree after excluding a repeated salary, matching payments or accounting for a return.",
  wait: "A transfer remains pending.",
  refund: "Two distinct payments settled for one purchase without a credit.",
  repay: "Last working day is before the repayment cutoff.",
  keep: "Last working day is on or after the cutoff.",
};

export function checkPrism(raw: unknown, expected: Verdict) {
  const r = raw as {
    model?: string;
    answers?: { decision?: { type?: string; choice?: string; probabilities?: Record<string, number> } };
  };
  const answer = r?.answers?.decision;
  const scores = answer?.probabilities;
  const choice = answer?.choice;
  if (
    r?.model !== "sarvam-prism" ||
    answer?.type !== "choice" ||
    !choice ||
    !Object.hasOwn(criteria, choice) ||
    !scores ||
    Object.keys(scores).length !== Object.keys(criteria).length
  )
    return null;
  const values = Object.keys(criteria).map((k) => scores[k]);
  if (
    values.some((x) => !Number.isFinite(x) || x < 0 || x > 1) ||
    Math.abs(values.reduce((a, b) => a + b, 0) - 1) > 0.001 ||
    scores[choice] !== Math.max(...values)
  )
    return null;
  return {
    choice: choice as Verdict,
    probability: scores[choice],
    agrees: choice === expected && scores[choice] >= 0.8,
  };
}

export function prismInput(name: string) {
  if (!Object.hasOwn(presets, name)) return null;
  const evidence = presets[name];
  const result = reconcile(evidence);
  return {
    expected: result.verdict,
    body: {
      model: "sarvam-prism",
      state: {
        example: evidence.id,
        records: Object.fromEntries(result.source),
        ...(evidence.id === "upi" ? { purchases: evidence.purchases } : {}),
      },
      questions: {
        decision: {
          type: "choice",
          instructions:
            "Select the next step from the evidence only. Never treat a claim as proof. A prior salary in B can repeat A only if equal. Never initiate a transaction.",
          criteria,
        },
      },
    },
  };
}

export function statement(e: Evidence, f: Finding) {
  return [
    "GODFIN · Practice worksheet · " + e.id,
    "Fictional records only. No action taken.",
    ...f.source.map(([k, v]) => k + " — " + v),
    ...(e.id === "upi" ? ["Purchases confirmed — " + (e.purchases ?? "unknown")] : []),
    "",
    f.title,
    f.detail,
    f.math,
    "",
    ...(f.draft ? ["Draft only", f.draft] : ["No draft pending."]),
  ].join("\n");
}
