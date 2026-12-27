import { traceRoute } from "@/lib/tracing";
import { approvedBody, CallError, failure } from "@/lib/calls";
import { checkPrices } from "@/lib/price-check";

export const runtime = "nodejs";

export const POST = traceRoute(async (request: Request) => {
  try {
    const { key, body } = await approvedBody(request);
    if (Object.keys(body).length !== 2) throw new CallError("Only the two listed sources can be checked.");
    return Response.json(await checkPrices(key), { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return failure(error);
  }
});
