import { traceRoute } from "@/lib/tracing";
import { approvedBody, failure } from "@/lib/calls";
import { dayFour } from "@/lib/day-4";

export const runtime = "nodejs";
export const maxDuration = 60;

export const POST = traceRoute(async (request: Request) => {
  try {
    const { key, body } = await approvedBody(request);
    const result = await dayFour(key, body, request.signal);
    return Response.json(result, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    return failure(error);
  }
});
