import { traceRoute } from "@/lib/tracing";
import { approvedBody, CallError, failure } from "@/lib/calls";
import { askRequirements } from "@/lib/plan-interview";

export const runtime = "nodejs";
export const POST = traceRoute(async (request: Request) => {
  try {
    const { key, body } = await approvedBody(request);
    if (Object.keys(body).length !== 2) throw new CallError("Choose the included plan question.");
    return Response.json(await askRequirements(key), {headers:{"Cache-Control":"no-store"}});
  } catch (error) { return failure(error); }
});
