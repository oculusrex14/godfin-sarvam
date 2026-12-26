export type Scenario = "matched" | "missing";
export type Action = "fill_salary" | "check_tds" | "stage_credit" | "hold_credit";
export type Decision = { choice: "omission" | "mismatch"; confidence: number };

export function evidence(scenario: Scenario) {
  const first = { salary: 855000, form16: 81800, form26as: 81800, draft: 81800 };
  const second = { salary: 570000, form16: 12000, form26as: scenario === "matched" ? 12000 : null, draft: 0 };
  const gross = first.salary + second.salary;
  const deduction = 75000;
  const taxable = gross - deduction;
  // Only the slices occupied by this fixed AY 2026–27 salary case.
  const slabs = [0, 5, 10, 15].map((rate, i) => {
    const slice = Math.min(400000, taxable - 400000 * i);
    return { rate, slice, tax: slice * rate / 100 };
  });
  const slabTax = slabs.reduce((total, row) => total + row.tax, 0);
  const cess = slabTax * 4 / 100;
  const tax = slabTax + cess;
  const draft = first.draft + second.draft;
  const gap = second.form16 - second.draft;
  const verified = first.form16 === first.form26as && first.form16 === first.draft
    && second.form16 === second.form26as && second.draft === 0;
  return {
    first, second, gross, deduction, taxable, slabs, slabTax, cess, tax, draft, gap,
    due: tax - draft,
    form16: first.form16 + second.form16,
    form26as: first.form26as + (second.form26as ?? 0),
    possibleRefund: verified ? draft + gap - tax : null,
  };
}

export type Practice = {
  scenario: Scenario;
  status: "empty" | "salary" | "checked" | "review" | "stopped" | "declaration";
  actions: Action[];
  salary: { gross: number; deduction: number; taxable: number; tax: number } | null;
  tds: number;
  proposed: number | null;
};

export function start(scenario: Scenario): Practice {
  return {
    scenario, status: "empty", actions: [], salary: null,
    tds: evidence(scenario).draft, proposed: null,
  };
}

// Both the offline example and the server's function tools cross this boundary.
export function perform(p: Practice, name: unknown, args: unknown): Practice {
  const e = evidence(p.scenario);
  if (args && typeof args === "object" && !Array.isArray(args)) {
    const next = (action: Action, status: Practice["status"]): Practice =>
      ({ ...p, status, actions: [...p.actions, action] });
    const count = Object.keys(args).length;
    if (name === "fill_salary" && p.status === "empty" && count === 0) {
      const { gross, deduction, taxable, tax } = e;
      return { ...next(name, "salary"), salary: { gross, deduction, taxable, tax } };
    }
    if (name === "check_tds" && p.status === "salary" && count === 0) return next(name, "checked");
    if (p.status === "checked" && p.tds === e.draft) {
      if (name === "hold_credit" && count === 0 && e.possibleRefund === null) return next(name, "stopped");
      if (name === "stage_credit" && e.possibleRefund !== null && count === 1
          && Object.hasOwn(args, "amount") && "amount" in args && args.amount === e.gap) {
        return { ...next(name, "review"), proposed: e.gap };
      }
    }
  }
  throw new Error("Blocked practice action");
}

export function applyReview(p: Practice, confirmed: boolean): Practice {
  const e = evidence(p.scenario);
  if (confirmed !== true || p.status !== "review" || p.proposed !== e.gap
      || p.tds !== e.draft || e.possibleRefund === null) {
    throw new Error("Credit needs review");
  }
  return { ...p, status: "declaration", tds: p.tds + p.proposed, proposed: null };
}

export function localExample(scenario: Scenario): Practice {
  const compared = perform(perform(start(scenario), "fill_salary", {}), "check_tds", {});
  return scenario === "matched"
    ? perform(compared, "stage_credit", { amount: evidence(scenario).gap })
    : perform(compared, "hold_credit", {});
}

export type LiveResult = {
  source: "live";
  practice: Practice;
  decision: Decision;
  explanation: string;
  model: "sarvam-105b";
  cleanup: "deleted";
};
