import { recordCall } from "@/lib/tracing";
import { evidence, perform, start, type Decision, type Scenario } from "./day-5-case";

export class CoworkError extends Error {}

function tool(name: string, description: string, amount = false) {
  return {
    name, description,
    parameters: {
      type: "object", additionalProperties: false,
      properties: amount ? { amount: { type: "integer", description: "Omitted TDS in whole rupees" } } : {},
      required: amount ? ["amount"] : [],
    },
  };
}

function agentSpec() {
  return {
    name: "day5-rehearsal-" + crypto.randomUUID().slice(0, 12),
    instructions: [
      "Operate only the in-memory salary rehearsal. Use one function at a time and wait for its result.",
      "First call fill_salary. Then call check_tds. Then follow the returned next action.",
      "If both sources match, call stage_credit with the omitted amount in rupees.",
      "If a source is missing, call hold_credit. Never add a missing credit.",
      "After the third function, reply STOP without calling any more functions.",
      "Never approve, declare, file, pay or contact anyone.",
    ].join(" "),
    settings: {
      version: 1, model: "sarvam-105b", reasoning: "none", temperature: 0,
      max_output_tokens: 320, function_timeout_seconds: 30,
      limits: { max_turns: 5, max_tool_calls_per_turn: 4, max_tokens_per_turn: 32000 },
      builtin_tools: {
        web_search: false, sandbox: false, code_mode: false, todo: false,
        schedules: false, clarify: false, subagents: false,
      },
      functions: [
        tool("fill_salary", "Load both salary lines and calculate annual tax with one deduction."),
        tool("check_tds", "Compare both Form 16 certificates, Form 26AS and draft credits."),
        tool("stage_credit", "Queue the corroborated second credit for human review only.", true),
        tool("hold_credit", "Freeze the draft when a credit lacks evidence."),
      ],
    },
  };
}

function checkedId(value: unknown): string {
  if (typeof value !== "string" || !/^[a-zA-Z0-9_-]{1,160}$/.test(value)) throw new Error();
  return value;
}

function object(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error();
  return value as Record<string, unknown>;
}

// Consume a single bounded response segment. Never forward model prose, IDs or raw events.
function segment(raw: string) {
  if (raw.length > 256000) throw new Error();
  let request: Record<string, unknown> | undefined;
  let finished = false;
  for (const line of raw.split(/\r?\n/)) {
    if (!line.startsWith("data:")) continue;
    const data = line.slice(5).trim();
    if (!data || data === "[DONE]") continue;
    const event = object(JSON.parse(data));
    switch (event.type) {
      case "error": case "data-stream-interrupted": case "data-stopped": case "data-turn-limit":
      case "data-approval-request": case "data-clarify-request": case "data-auth-request":
      case "tool-output-error": case "data-subagent-event":
        throw new Error();
      case "data-function-call-request":
        if (request) throw new Error();
        request = object(event.data);
        break;
      case "finish":
        finished = event.finishReason === "stop" || event.finishReason === undefined;
    }
  }
  if (!request && !finished) throw new Error();
  return request;
}

export async function operateCowork(
  key: string, scenario: Scenario, decision: Decision, signal?: AbortSignal, send = fetch,
) {
  let agent = "";
  let session = "";
  let complete = false;
  let cleaned = true;
  let problem: CoworkError | undefined;
  let state = start(scenario);
  const e = evidence(scenario);
  const timer = AbortSignal.timeout(80000);
  const deadline = signal ? AbortSignal.any([signal, timer]) : timer;

  async function request(path: string, body?: object, requestId?: string, cleanup = false) {
    const started = Date.now();
    const response = await send("https://chat.sarvamclaw.sarvam.ai" + path, {
      method: body ? "POST" : "DELETE", redirect: "error", cache: "no-store",
      signal: cleanup ? AbortSignal.timeout(5000) : deadline,
      headers: {
        Authorization: "Bearer " + key, "X-Panja-Origin": "managed_agents",
        ...(body && { "Content-Type": "application/json" }),
        ...(requestId && { "Idempotency-Key": requestId }),
      },
      body: body && JSON.stringify(body),
    });
    const route = path.replace(/^(\/v2\/agents|\/v1\/conversations)\/[^/]+/, "$1/{id}");
    recordCall({method:body ? "POST":"DELETE", path:route, status:response.status, ms:Date.now()-started});
    if (!response.ok) {
      await response.body?.cancel();
      throw new CoworkError("Managed Agents returned HTTP " + response.status + ". Check access and credits.");
    }
    return response.text();
  }

  try {
    const created = object(JSON.parse(await request("/v2/agents", agentSpec())));
    const agentId = checkedId(created.id);
    agent = "/v2/agents/" + agentId;
    if (Array.isArray(created.warnings) && created.warnings.length) throw new Error();
    await request(agent + "/versions", { note: "Fixed salary rehearsal" });
    await request(agent + "/deploy", { version: 1 });
    const conversation = object(JSON.parse(await request("/v1/conversations", { agentId })));
    const id = checkedId(conversation.id);
    session = "/v1/conversations/" + id;
    let stream = await request("/v1/responses", {
      id, agentId,
      message: {
        id: crypto.randomUUID(), role: "user",
        parts: [{ type: "text", text: "Rehearse the job change for AY 2026–27 under the new regime. Start with fill_salary." }],
      },
    });

    const batches = new Set<string>();
    const seen = new Set<string>();
    for (let round = 0; round <= 3; round++) {
      const batch = segment(stream);
      if (!batch) {
        if (state.status !== "review" && state.status !== "stopped") throw new Error();
        complete = true;
        break;
      }
      const requestId = checkedId(batch.requestId);
      if (round === 3 || batches.has(requestId) || !Array.isArray(batch.calls)
          || !batch.calls.length || batch.calls.length > 3 - state.actions.length) throw new Error();
      batches.add(requestId);
      const results = batch.calls.map((item: unknown) => {
        const call = object(item);
        const toolCallId = call.toolCallId;
        if (typeof toolCallId !== "string" || !/^[!-~]{1,256}$/.test(toolCallId) || seen.has(toolCallId)) throw new Error();
        seen.add(toolCallId);
        const args: unknown = typeof call.arguments === "string" ? JSON.parse(call.arguments) : call.arguments;
        state = perform(state, call.name, args);
        const output = state.status === "salary" ? { ...state.salary, next: "check_tds" }
          : state.status === "checked" ? {
            first: e.first, second: e.second, prism: decision.choice,
            next: e.possibleRefund === null ? "hold_credit" : "stage_credit", omitted: e.gap,
          } : { status: state.status, tds: state.tds, proposed: state.proposed, next: "STOP" };
        return { toolCallId, output: JSON.stringify(output), isError: false };
      });
      stream = await request(session + "/tool-results", { requestId, results }, requestId);
    }
  } catch (error) {
    problem = error instanceof CoworkError ? error
      : new CoworkError("Cowork stopped before a valid handoff. No change was applied.");
  } finally {
    if (session && !complete) await request(session + "/stop", {}, undefined, true).catch(() => {});
    for (const path of [session, agent]) {
      if (path) await request(path, undefined, undefined, true).catch(() => { cleaned = false; });
    }
  }
  if (!cleaned) throw new CoworkError("Check the temporary day5-rehearsal agent in Sarvam. Cleanup was incomplete.");
  if (problem) throw problem;
  return state;
}
