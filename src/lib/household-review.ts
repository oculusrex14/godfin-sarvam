export type PrismAdvisory = "overlap" | "different" | "unclear";
export type BillingEvidence = "separate-paid-accounts" | "same-debit" | "unknown";
export type ReviewDecision = "confirmed-overlap" | "different-needs" | "same-debit" | "insufficient-evidence";

export interface ReviewFacts {
  advisory: PrismAdvisory;
  billing: BillingEvidence;
  familySharing: boolean;
  capacityForBoth: boolean;
  filesSafe: boolean;
  bothAgree: boolean;
}

export interface ReviewResult {
  decision: ReviewDecision;
  annualAvoidableInr: 0 | 9960;
  autoCancel: false;
  memo: string;
}

export const MONTHLY_EACH_INR = 830;
export const ANNUAL_AVOIDABLE_INR = 9_960;

const MEMOS: Record<ReviewDecision, string> = {
  "confirmed-overlap": "Our family pays for two storage plans. Can we share one plan instead? Before we change anything, please check the space and keep both copies safe.",
  "different-needs": "One account is for work. Keep the plans separate until you check the terms.",
  "same-debit": "These look like duplicate lines for one debit. Leave the plan alone while you check the records.",
  "insufficient-evidence": "Check who needs the files, what the plan covers and whether both people agree.",
};

/** Prism is advisory only. Every confirmation gate is checked locally and fails closed. */
export function reviewHouseholdBackup(f: ReviewFacts): ReviewResult {
  let decision: ReviewDecision = "insufficient-evidence";
  if (f.billing === "same-debit") {
    decision = "same-debit";
  } else if (f.advisory === "different") {
    decision = "different-needs";
  } else if (
    f.advisory === "overlap" &&
    f.billing === "separate-paid-accounts" &&
    f.familySharing === true &&
    f.capacityForBoth === true &&
    f.filesSafe === true &&
    f.bothAgree === true
  ) {
    decision = "confirmed-overlap";
  }

  return {
    decision,
    annualAvoidableInr: decision === "confirmed-overlap" ? ANNUAL_AVOIDABLE_INR : 0,
    autoCancel: false,
    memo: MEMOS[decision],
  };
}
