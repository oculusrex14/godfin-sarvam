import { CallError, provider } from "./calls";

export type PaymentScenario = "matched" | "missing";
type PrismReply = {
  model: string;
  answers: { credit: { type: string; choice: PaymentScenario; probabilities: Record<PaymentScenario, number> } };
};

const invoice = { id: "GF-104", customer: "Meera", openINR: 10000, reportedINR: 5000 };

export async function checkPayment(key: string, scenario: PaymentScenario) {
  const credits = scenario === "matched" ? [{
    direction: "incoming", verified: true, payer: "Meera", amountINR: 5000,
    invoiceId: "GF-104", referenceEnding: "4821",
  }] : [];
  const state = { invoice, source: "Example bank alerts synced to Gmail", credits };
  const reply = await provider<PrismReply>(key, "/v2/systemone", {
    method: "POST",
    body: JSON.stringify({
      model: "sarvam-prism", state,
      questions: { credit: {
        type: "choice", instructions: "Does the bank evidence support the customer's reported payment?",
        criteria: {
          matched: "One verified incoming credit matches the customer, invoice and reported amount and has a bank reference.",
          missing: "No such credit appears. An empty list leaves the payment unconfirmed.",
        },
      } },
    }),
  });

  const answer = reply?.answers?.credit;
  const choice = answer?.choice;
  const { matched, missing } = answer?.probabilities ?? {};
  if (reply?.model !== "sarvam-prism" || answer?.type !== "choice" ||
      (choice !== "matched" && choice !== "missing") ||
      ![matched, missing].every(p => Number.isFinite(p) && p >= 0 && p <= 1) ||
      Object.keys(answer.probabilities).length !== 2 || Math.abs(matched + missing - 1) > .001 ||
      answer.probabilities[choice] !== Math.max(matched, missing)) {
    throw new CallError("Prism returned an unclear answer. Keep ₹10,000 open and check the bank.", 502);
  }

  // Each run starts with the original invoice. Prism never supplies the balance.
  const [credit] = credits;
  const confirmed = credits.length === 1 && credit.verified && credit.direction === "incoming" &&
    credit.payer === invoice.customer && credit.invoiceId === invoice.id &&
    credit.amountINR === invoice.reportedINR && credit.referenceEnding === "4821" &&
    choice === "matched" && matched >= .8;
  return {
    scenario, ...state, prism: { choice, probability: answer.probabilities[choice] },
    status: confirmed ? "matched" : "hold", contacted: false,
    balanceINR: confirmed ? invoice.openINR - credit.amountINR : invoice.openINR,
    nextStep: confirmed ? "Credit counted once. No callback is needed." :
      "Payment is unconfirmed. The owner must check the bank first. If needed, they can approve one callback to ask Meera for the transfer reference.",
  } as const;
}

export type PaymentResult = Awaited<ReturnType<typeof checkPayment>>;
