// All amounts are fixed examples in whole rupees, except the Day 1 paise fields.
export const summary = {
  scope: "summary", language_code: "hi-IN",
  data: {
    outstanding_minor: 1965600, overdue_minor: 1416000, open_invoice_count: 2,
    owing_debtor_count: 2, top_debtor_name: "Meera Traders", top_debtor_outstanding_minor: 1416000,
  },
};

export function compareOffer(months: number, monthly = 830, annual = 8300) {
  if (!Number.isInteger(months) || months < 1 || months > 12) throw new RangeError("Select 1 to 12 months.");
  const cost = monthly * months;
  return { months, monthly, annual, cost, difference: Math.abs(annual - cost),
    choice: cost === annual ? "tie" : cost < annual ? "monthly" : "annual", breakEven: annual / monthly };
}

export const inr = (n: number) => "₹" + n.toLocaleString("en-IN");
