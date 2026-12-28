import { approvedBody, CallError, failure } from "@/lib/calls";
import { checkPayment } from "@/lib/payment-check";
import { traceRoute } from "@/lib/tracing";

export const runtime = "nodejs";

export const POST = traceRoute(async request => {
  try {
    const { key, body } = await approvedBody(request);
    if (Object.keys(body).length !== 3 || (body.scenario !== "matched" && body.scenario !== "missing")) {
      throw new CallError("Choose one of the two payment examples.");
    }
    return Response.json(await checkPayment(key, body.scenario), { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return failure(error);
  }
});
