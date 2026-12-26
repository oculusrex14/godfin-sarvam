import { traceRoute } from "@/lib/tracing";
import { approvedBody, failure, CallError } from "@/lib/calls";
import { askAdvisor, reviewRenewal } from "@/lib/day-2";

export const runtime = "nodejs";
export const maxDuration = 120;
export const POST = traceRoute(async (request: Request) => {
  try {
    const { key, body } = await approvedBody(request);
    const start = Date.now();
    if (body.action !== "renewal" && body.action !== "ask") throw new CallError("Choose a supported action.");
    const answer = body.action === "renewal"
      ? await reviewRenewal(key, body.months)
      : await askAdvisor(key, body.id);
    return Response.json({ ...answer, elapsedMs: Date.now() - start });
  } catch (error) { return failure(error); }
});
