import { traceRoute } from "@/lib/tracing";
import { approvedBody, CallError, failure } from "@/lib/calls";
import { runDayFive } from "@/lib/day-5";

export const runtime = "nodejs";
export const maxDuration = 240;

let running = false;

export const POST = traceRoute(async (request: Request) => {
  try {
    const { key, body } = await approvedBody(request);
    if (running) throw new CallError("A Day Five check is already running. Please wait.", 429);
    running = true;
    try {
      const result = await runDayFive(key, body, request.signal);
      return Response.json(result, { headers: { "Cache-Control": "no-store" } });
    } finally {
      running = false;
    }
  } catch (error) {
    return failure(error);
  }
});
