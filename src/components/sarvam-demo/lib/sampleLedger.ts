/* eslint-disable @typescript-eslint/ban-ts-comment */
// @ts-nocheck
import { localISODate, shiftISODate } from "./invoiceVoice";

// Built-in example records for the local browser ledger. Loading this example
// only touches the browser ledger; cloud calls happen only after explicit review
// and, where applicable, consent.
const EXAMPLE_PAYMENT_DATE = "2026-12-25";

export function buildSampleLedger(today = localISODate()) {
  return [
    {
      debtor: { name: "Meera Traders", contact: "meera@example.test" },
      invoices: [
        {
          kind: "invoice",
          counterparty_name: "Aster Design Studio",
          invoice_number: "GODFIN-DEMO-1042",
          issue_date: shiftISODate(today, -6),
          due_date: shiftISODate(today, -4),
          currency: "INR",
          subtotal: 12000,
          tax: 2160,
          category: "Design services",
          notes: "Design retainer — December 2026",
          lines: [{ description: "Brand identity sprint", quantity: 1, amount: 12000 }],
        },
      ],
    },
    {
      debtor: { name: "Arun Stationery", contact: "arun@example.test" },
      invoices: [
        {
          kind: "invoice",
          counterparty_name: "Aster Design Studio",
          invoice_number: "GODFIN-DEMO-1043",
          issue_date: shiftISODate(today, -2),
          due_date: shiftISODate(today, 7),
          currency: "INR",
          subtotal: 7200,
          tax: 1296,
          category: "Packaging design",
          notes: "Packaging project — December 2026",
          lines: [{ description: "Packaging label design", quantity: 2, amount: 7200 }],
          payments: [
            { amount: 3000, paid_on: EXAMPLE_PAYMENT_DATE, method: "UPI", note: "Part payment received" },
          ],
        },
      ],
    },
    {
      debtor: { name: "Kavya Interiors", contact: "kavya@example.test" },
      invoices: [
        {
          kind: "invoice",
          counterparty_name: "Aster Design Studio",
          invoice_number: "GODFIN-DEMO-1044",
          issue_date: shiftISODate(today, -10),
          due_date: shiftISODate(today, -1),
          currency: "INR",
          subtotal: 5000,
          tax: 900,
          category: "Menu consultation",
          notes: "Menu consultation — December 2026",
          lines: [{ description: "Cafe menu design", quantity: 1, amount: 5000 }],
          payments: [
            { amount: 5900, paid_on: EXAMPLE_PAYMENT_DATE, method: "Bank transfer", note: "Payment settled in full" },
          ],
        },
      ],
    },
  ];
}
