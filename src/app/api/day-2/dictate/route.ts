import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { approvedBody, CallError, failure } from "@/lib/calls";
import { traceRoute } from "@/lib/tracing";
import { dictateQuestion } from "@/lib/voice-question";

export const runtime = "nodejs";
export const POST = traceRoute(async (request: Request) => {
  try {
    const { key, body } = await approvedBody(request);
    if (Object.keys(body).length !== 2) throw new CallError("Only the included question is available.");
    const clip = await readFile(join(process.cwd(), "public", "advisor-question.wav"));
    return Response.json(await dictateQuestion(key, clip), { headers: { "Cache-Control": "no-store" } });
  } catch (error) { return failure(error); }
});
