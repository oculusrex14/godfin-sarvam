export const note = "I paid two hundred and eighty rupees for lunch. Set my food budget to twelve thousand rupees and add cloud storage at eight hundred and thirty rupees a month.";

export const existingStorage = { kind: "monthly", item: "cloud storage", rupees: 830 };
export const spentBefore = 10_000;

export const savedDrafts = {
  lunch: { kind: "expense", item: "lunch", rupees: 280 },
  budget: { kind: "budget", item: "food", rupees: 12_000 },
  storage: { kind: "monthly", item: "cloud storage", rupees: 830 },
};

export function preview(drafts: typeof savedDrafts, includeLunch = true, includeBudget = true) {
  const spent = spentBefore + (includeLunch ? drafts.lunch.rupees : 0);
  const limit = includeBudget ? drafts.budget.rupees : null;
  // Reviewing the matching draft can never add another monthly charge.
  return {
    spentBefore,
    spent,
    limit,
    remaining: limit === null ? null : limit - spent,
    storageStatus: "held" as const,
    storageMonthly: existingStorage.rupees,
    annualOverstatement: drafts.storage.rupees * 12,
  };
}
