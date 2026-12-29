// Whole rupees only. Each input is a complete fictional record set, never a real tax form.
export const labels = {
  invoice: "Freelance invoice",
  salary: "Two Form 16s",
  upi: "Double UPI",
  bonus: "Joining bonus",
};
export type CaseId = keyof typeof labels;
export const isCase = (id: unknown): id is CaseId => typeof id === "string" && Object.hasOwn(labels, id);
export const money = (n: number) => "₹" + n.toLocaleString("en-IN");

export type Invoice = {
  id: "invoice";
  total: number;
  withheld: number;
  cash: boolean;
  credit: "missing" | "wrong" | "match";
};
export type Salary = { id: "salary"; first: number; second: number; carry: number };
export type Upi = {
  id: "upi";
  amount: number;
  status: "pending" | "settled" | "reversed" | "refund" | "both" | "repeat" | "other";
  purchases: 1 | 2 | null;
};
export type Bonus = {
  id: "bonus";
  gross: number;
  net: number;
  deadline: string;
  leave: string;
  basis: "gross" | "net";
};
export type Evidence = Invoice | Salary | Upi | Bonus;

export const samples = {
  invoice: { id: "invoice", total: 100000, withheld: 10000, cash: true, credit: "missing" },
  salary: { id: "salary", first: 855000, second: 570000, carry: 855000 },
  upi: { id: "upi", amount: 895, status: "pending", purchases: null },
  bonus: {
    id: "bonus",
    gross: 200000,
    net: 160000,
    deadline: "2027-02-01",
    leave: "2027-01-31",
    basis: "gross",
  },
} satisfies Record<CaseId, Evidence>;

export function validDate(s: string) {
  return (
    /^20\d\d-\d\d-\d\d$/.test(s) &&
    Number.isFinite(Date.parse(s)) &&
    new Date(s).toISOString().slice(0, 10) === s
  );
}
export function sampleText(e: Evidence) {
  switch (e.id) {
    case "invoice":
      return [
        "Invoice GF-205 | Nila Studio | FY 2025-26",
        "Total INR " + e.total,
        "Client reports TDS INR " + e.withheld,
      ].join("\n");
    case "salary":
      return [
        "Form 16 samples | FY 2025-26",
        "A | April-September | Salary INR " + e.first,
        "B | October-March | Salary INR " + e.second,
        "B | Reported from A INR " + e.carry,
      ].join("\n");
    case "upi":
      return [
        "UPI | River Cafe | 28 December",
        "Order RC-84 | INR " + e.amount,
        "12:01 | U-481 | Pending",
        "12:03 | U-502 | Settled",
      ].join("\n");
    case "bonus":
      return [
        "Joining agreement | Sample",
        "Joining bonus INR " + e.gross + ".",
        "Net amount received INR " + e.net + ".",
        "If your last working day is before " +
          e.deadline +
          ", repay the " +
          e.basis +
          " bonus in full. Otherwise nothing is due.",
      ].join("\n");
  }
}

// Match the entire template. No partial interpretation of arbitrary contracts.
export function readSample(id: CaseId, raw: string): Evidence {
  const text = raw.trim().replace(/\r\n/g, "\n");
  const amounts = [...text.matchAll(/INR ([0-9]{1,8})\b/g)].map((m) => Number(m[1]));
  const [a, b, c] = amounts;
  let result: Evidence | undefined;
  if (id === "invoice" && a > b && b > 0) result = { ...samples.invoice, total: a, withheld: b };
  if (id === "salary" && a > 0 && b > 0 && c >= 0)
    result = { ...samples.salary, first: a, second: b, carry: c };
  if (id === "upi" && a > 0) result = { ...samples.upi, amount: a };
  if (id === "bonus" && a >= b && b > 0) {
    const clause = text.match(/before ([0-9-]+), repay the (gross|net) bonus/);
    if (clause && validDate(clause[1]))
      result = {
        ...samples.bonus,
        gross: a,
        net: b,
        deadline: clause[1],
        basis: clause[2] === "gross" ? "gross" : "net",
        leave: clause[1],
      };
  }
  if (!result || sampleText(result) !== text)
    throw new Error("Check the sample format, dates and amounts. Your previous example is unchanged.");
  return result;
}

export const verdicts = {
  proof: "Ask for proof",
  cash: "Check payment",
  review: "Manual review",
  clear: "Records agree",
  wait: "Wait for settlement",
  refund: "Request refund",
  repay: "Budget for repayment",
  keep: "No repayment",
};
export type Verdict = keyof typeof verdicts;
export type Finding = {
  verdict: Verdict;
  title: string;
  detail: string;
  source: [string, string][];
  math: string;
  draft?: string;
  saved?: number;
  recovered?: number;
  possible?: number;
  paid?: number;
};
const proofLines = {
  en: "Hello, I’m Diallo, an AI assistant. Could you share the Form 16A and check the TDS entry for invoice GF-205? Thank you.",
  hi: "नमस्ते, मैं डियालो, एक एआई सहायक हूँ। क्या आप बिल GF-205 के लिए फ़ॉर्म 16A भेज सकते हैं और टीडीएस की प्रविष्टि जाँच सकते हैं? धन्यवाद।",
  kn: "ನಮಸ್ಕಾರ, ನಾನು ಡಿಯಾಲೊ, ಎಐ ಸಹಾಯಕ. ದಯವಿಟ್ಟು GF-205 ಬಿಲ್‌ಗೆ ಸಂಬಂಧಿಸಿದ ಫಾರ್ಮ್ 16A ಕಳುಹಿಸಿ, ಟಿಡಿಎಸ್ ದಾಖಲೆಯನ್ನು ಪರಿಶೀಲಿಸಬಹುದೇ? ಧನ್ಯವಾದಗಳು.",
};
export type Language = keyof typeof proofLines;
export function reconcile(e: Evidence, lang: Language = "en"): Finding {
  switch (e.id) {
    case "invoice": {
      const net = e.total - e.withheld,
        credit = e.credit === "match",
        cash = e.cash ? net : 0;
      const source: Finding["source"] = [
        ["Invoice GF-205 · Nila Studio", money(e.total)],
        ["Client note · TDS", money(e.withheld)],
        ["Bank · GF-205 / Nila", e.cash ? money(cash) + " received" : "No matching credit"],
        [
          "26AS · FY 2025–26 / Q3",
          credit
            ? "Nila · " + money(e.withheld)
            : e.credit === "wrong"
              ? "Other payer · " + money(e.withheld)
              : "Entry missing",
        ],
      ];
      const math =
        money(e.total) +
        " − " +
        money(cash) +
        " cash − " +
        money(credit ? e.withheld : 0) +
        " supported TDS = " +
        money(e.total - cash - (credit ? e.withheld : 0)) +
        " unresolved.";
      const base = { source, math, paid: cash };
      if (!e.cash)
        return {
          ...base,
          verdict: "cash",
          title: money(net) + " still unconfirmed",
          detail: credit
            ? "The tax entry arrived. It cannot establish that the client sent the rest."
            : "The bank transfer and withholding both need support. Keep the full invoice open.",
          draft:
            "Hello, could you check GF-205 and share the bank transfer reference for " +
            money(net) +
            "?" +
            (credit ? "" : " Please also send Form 16A for the reported TDS."),
        };
      if (!credit)
        return {
          ...base,
          verdict: "proof",
          title: money(e.withheld) + " needs proof",
          detail:
            (e.credit === "wrong" ? "Same amount, different payer. " : "") +
            "Pause collection. Check the certificate and matching tax entry before settling the invoice.",
          draft: proofLines[lang],
        };
      return {
        ...base,
        verdict: "clear",
        title: "Every rupee accounted for",
        detail:
          "The bank receipt and matching tax credit cover the invoice. The certificate request has been withdrawn.",
      };
    }
    case "salary": {
      const actual = e.first + e.second,
        stacked = actual + e.carry,
        conflict = e.carry !== 0 && e.carry !== e.first;
      return {
        verdict: conflict ? "review" : "clear",
        title: conflict ? "The forms disagree" : money(actual) + " earned",
        detail: conflict
          ? "The previous salary on B differs from A. Ask payroll to verify the period and amount. No total approved."
          : e.carry
            ? "Job B repeats " +
              money(e.carry) +
              " from A. Adding both summaries would inflate salary to " +
              money(stacked) +
              "."
            : "Neither form repeats the other job. Include each employer’s own salary once.",
        source: [
          ["Form 16 A · Apr–Sep", money(e.first)],
          ["Form 16 B · Oct–Mar", money(e.second)],
          ["B · Reported from A", money(e.carry)],
          ["B · Including prior job", money(e.second + e.carry)],
        ],
        math: conflict
          ? money(e.first) + " on A differs from " + money(e.carry) + " carried into B."
          : money(stacked) +
            " combined summaries − " +
            money(e.carry) +
            " repeated = " +
            money(actual) +
            " gross. This is income, not a tax saving.",
        draft: conflict
          ? "Please confirm why the prior salary in my second Form 16 differs from the first employer’s own salary."
          : undefined,
      };
    }
    case "upi": {
      const { status: s, amount: a, purchases: p } = e;
      const reversed = s === "reversed" || s === "both",
        refunded = s === "refund" || s === "both";
      const settled = !reversed && s !== "pending" && s !== "repeat" && s !== "other";
      const debits = s === "repeat" || s === "other" ? a : a * 2;
      const credits = (Number(refunded) + Number(reversed)) * a;
      const net = debits - credits;
      const source: Finding["source"] = [
        ["River Cafe · RC-84", money(a) + " per order"],
        [
          "12:01 · U-481",
          s === "pending"
            ? "Pending debit"
            : s === "other"
              ? "Other merchant"
              : reversed
                ? "Reversed"
                : "Settled",
        ],
        [
          "12:03 · " + (s === "repeat" ? "U-481" : "U-502"),
          s === "repeat" ? "Repeated alert" : "Settled",
        ],
        [
          "Later credits",
          s === "both"
            ? "Reversal + refund"
            : refunded
              ? "Refund for U-481"
              : reversed
                ? "Reversal of U-481"
                : "None",
        ],
      ];
      const math =
        money(debits) +
        " in related debits − " +
        money(credits) +
        " credited = " +
        money(net) +
        " net" +
        (s === "pending" ? ". Only " + money(a) + " has settled." : ".");
      const base = { source, math, paid: net };
      if (s === "both")
        return {
          ...base,
          verdict: "review",
          title: "Two credits arrived",
          detail:
            "The merchant and the bank both returned money. Check both references before treating anything as recovered.",
        };
      if (s === "pending")
        return {
          ...base,
          paid: a,
          verdict: "wait",
          title: "One transfer is pending",
          detail: "Wait for U-481 to settle or reverse. A debit alert alone cannot prove a duplicate.",
        };
      if (s === "repeat" || s === "other")
        return {
          ...base,
          verdict: "review",
          title: "No duplicate established",
          detail:
            s === "repeat"
              ? "Both alerts point to U-481. Count it once."
              : "Different merchants need separate checks. Only U-502 belongs to this order.",
        };
      if ((refunded || reversed) && p !== 1)
        return {
          ...base,
          verdict: "review",
          title: "Check the remaining payment",
          detail:
            "A credit appeared. Confirm it belongs to a duplicate before counting it as recovered.",
        };
      if (refunded || reversed)
        return {
          ...base,
          verdict: "clear",
          recovered: a,
          title: money(a) + " returned",
          detail:
            "One payment remains. The return is linked to U-481. Any draft request has been withdrawn.",
        };
      if (settled && p === 1)
        return {
          ...base,
          verdict: "refund",
          possible: a,
          title: money(a) + " may be recoverable",
          detail:
            "Two distinct settled payments for one confirmed purchase. Review the request before sharing it.",
          draft:
            "Hello River Cafe, please check RC-84. U-481 and U-502 each show " +
            money(a) +
            " settled for one order. Could you verify and refund the duplicate if confirmed?",
        };
      if (p === 2)
        return {
          ...base,
          verdict: "clear",
          title: "Two purchases confirmed",
          detail: "Both payments have a purpose. No refund request is needed.",
        };
      return {
        ...base,
        verdict: "review",
        title: "Did you buy twice?",
        detail:
          "Two transfers settled. Confirm how many purchases they covered before asking for money back.",
      };
    }
    case "bonus": {
      const before = e.leave < e.deadline,
        basis = e.basis === "gross" ? e.gross : e.net;
      return {
        verdict: before ? "repay" : "keep",
        title: before ? money(basis) + " to repay" : "₹0 to repay",
        detail: before
          ? "This exit falls inside the full repayment period. Confirm the last working day and payroll treatment in writing."
          : "The selected date falls outside this sample clause. Keeping the bonus creates no new cash receipt.",
        source: [
          ["Agreement · Gross bonus", money(e.gross)],
          ["Payslip · Net received", money(e.net)],
          ["Repay " + e.basis + " if leaving before", e.deadline],
          ["Last working day", e.leave],
        ],
        math:
          money(basis) +
          " before " +
          e.deadline +
          " versus ₹0 on or after. " +
          money(basis) +
          " − " +
          money(e.net) +
          " received = " +
          money(basis - e.net) +
          " extra cash needed for early repayment. No tax recovery assumed.",
        draft:
          "Could you confirm the repayment amount if my last working day is " +
          e.leave +
          " and how the adjustment will appear on my payslip and tax certificate?",
      };
    }
  }
}
