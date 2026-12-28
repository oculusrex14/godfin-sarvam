import { approvedBody, CallError, failure, provider } from "@/lib/calls";
import { approvedAudio } from "@/lib/day-4-audio";
import { startDub } from "@/lib/day-4";
import { traceRoute } from "@/lib/tracing";
import { type PrismAdvisory } from "@/lib/household-review";

export const runtime = "nodejs";

const criteria = {
  overlap: "Two separate paid plans for equivalent household storage. One already permits both users and fits their total use.",
  different: "Distinct requirements prevent sharing, even if prices match.",
  unclear: "Missing payment, eligibility or capacity evidence, or one payment with duplicate ledger entries.",
};
type Decision = { model: string; answers: { plans: { type: string; choice: PrismAdvisory; confidence: number } } };

export const POST = traceRoute(async (request: Request) => {
  try {
    const { key, body } = await approvedBody(request);
    if (Object.keys(body).length !== 2) throw new CallError("Only the fixed family example can be compared.");
    const { wav } = await approvedAudio("household");
    const result = await provider<Decision>(key, "/v2/systemone", { method: "POST",
      body: JSON.stringify({
        model: "sarvam-prism",
        state: {
          service: "Home Backup 100 GB", billingPeriod: "same month",
          bills: [
            { paidBy: "household member A", debit: "first settled bill", amountINR: 830, usedGB: 40 },
            { paidBy: "household member B", debit: "second settled bill", amountINR: 830, usedGB: 35 },
          ],
          evidence: "Two different accounts and two verified payments for the same home backup service. Both need only personal file storage.",
          planTerms: "Each paid plan includes family sharing for two members in this household at no extra cost. The 100 GB pooled capacity exceeds their combined 75 GB.",
        },
        questions: { plans: { type: "choice", instructions: "Can one plan cover these two people? Suggest review only.", criteria } },
      }),
    });
    const answer = result?.answers?.plans;
    if (result?.model !== "sarvam-prism" || answer?.type !== "choice" ||
        !Object.hasOwn(criteria, answer.choice) || typeof answer.choice !== "string" ||
        !Number.isFinite(answer.confidence) || answer.confidence < 0 || answer.confidence > 1)
      throw new CallError("Prism could not verify this comparison. No memo was uploaded.", 502);
    const advisory = answer.confidence >= .8 ? answer.choice : "unclear";
    // Only the fixed, separately recorded question goes to Dubbing. No voice session or private bills.
    const dub = advisory === "overlap" ? await startDub(key, wav, request.signal) : null;
    return Response.json({ advisory, confidence: answer.confidence, dub },
      { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return failure(error);
  }
});
