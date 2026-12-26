import { CallError, chat, provider } from "@/lib/calls";
import { evidence, type Decision, type LiveResult, type Scenario } from "./day-5-case";
import { CoworkError, operateCowork } from "./day-5-cowork";

export function readCase(body: Record<string, unknown>): Scenario {
  if (body.live !== true || body.consent !== true || Object.keys(body).length !== 3
      || (body.scenario !== "matched" && body.scenario !== "missing")) {
    throw new CallError("Choose a fixed Day Five case and confirm consent.");
  }
  return body.scenario;
}

type PrismResponse = {
  model?: string;
  answers?: { credit?: { type?: string; choice?: string; confidence?: number } };
};

export function readDecision(reply: PrismResponse, scenario: Scenario): Decision {
  const answer = reply?.answers?.credit;
  const expected = evidence(scenario).possibleRefund === null ? "mismatch" : "omission";
  if (reply?.model !== "sarvam-prism" || answer?.type !== "choice" || answer.choice !== expected
      || typeof answer.confidence !== "number" || !Number.isFinite(answer.confidence)
      || answer.confidence < 0 || answer.confidence > 1) {
    throw new CallError("Prism did not confirm the document comparison. The draft is unchanged.", 502);
  }
  return { choice: expected, confidence: answer.confidence };
}

// The language model explains only the missing line. All balances come from the local calculation.
export function readExplanation(text: string, scenario: Scenario): string {
  const line = text.trim().replace(/\s+/g, " ").replace(/₹\s*12,?000\b/g, "₹12,000");
  const words = line.replace("₹12,000", "").replace(/\b(?:Form )?26AS\b/i, "");
  const relevantRecord = scenario === "matched" ? /draft|return/i : /statement|26AS|record/i;
  if (line.length > 260 || !line.includes("₹12,000") || !/^[A-Za-z ,.'’()–-]+$/.test(words)
      || !relevantRecord.test(line) || !/employer|job|company/i.test(line)
      || !/withheld|withhold|deduct|taken|tds|tax/i.test(line)
      || /because|refund|guarante|assur|will|receive|\bowes?\b|free|cash|\bback\b|bonus|eligible|approve|claim|submit|file|pay now|contact|promise|payout|\bget\b|\b(?:pan|otp|bank|account)\b|[a-z]\.[a-z]/i.test(line)) {
    throw new CallError("The 105B explanation failed the amount or wording check. No credit was applied.", 502);
  }
  return line;
}

export async function runDayFive(key: string, body: Record<string, unknown>, signal?: AbortSignal): Promise<LiveResult> {
  const scenario = readCase(body);
  const { first, second } = evidence(scenario);
  signal?.throwIfAborted();
  const decision = readDecision(await provider<PrismResponse>(key, "/v2/systemone", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model: "sarvam-prism",
      state: { first, second, units: "INR", form26asMissing: second.form26as === null },
      questions: {
        credit: {
          type: "choice", instructions: "Classify the second employer's TDS absent from the draft. A null entry is missing.",
          criteria: {
            omission: "Form 16 and Form 26AS both show the same second TDS amount. Only the draft omits it.",
            mismatch: "The second TDS amount is missing from Form 26AS or differs from Form 16.",
          },
        },
      },
    }),
  }), scenario);

  let practice;
  try {
    practice = await operateCowork(key, scenario, decision, signal);
  } catch (error) {
    throw new CallError(error instanceof CoworkError ? error.message : "Cowork could not complete the check.", 502);
  }
  signal?.throwIfAborted();
  const reply = await chat(key, "sarvam-105b", [
    {
      role: "system",
      content: "Compare three fields about the same TDS credit. Choose the missing record to check first. If the tax credit statement is missing, choose it before the practice draft. Explain the discrepancy to the employee in precisely this form, replacing [record] with the name of the missing record from the data. The second employer withheld ₹12,000, but the [record] does not show it. Return the one sentence alone.",
    },
    {
      role: "user",
      content: practice.status === "review"
        ? "Form 16 from the second employer = ₹12,000. Tax credit statement = ₹12,000. Practice draft = missing."
        : "Form 16 from the second employer = ₹12,000. Tax credit statement = missing. Practice draft = missing.",
    },
  ], 384);
  return {
    source: "live", practice, decision, explanation: readExplanation(reply.text, scenario),
    model: "sarvam-105b", cleanup: "deleted",
  };
}
