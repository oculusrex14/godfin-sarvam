import { approvedBody, CallError, failure, provider } from "@/lib/calls";
import { traceRoute } from "@/lib/tracing";
import { checkPrism, prismInput } from "../../sarvam-demo/cases/review";

export const runtime = "nodejs";
export const POST = traceRoute(async (request) => {
  try {
    const { key, body } = await approvedBody(request);
    const input =
      typeof body.preset === "string" && Object.keys(body).length === 3 ? prismInput(body.preset) : null;
    if (!input) throw new CallError("Choose a built-in case.", 400);
    const reply = await provider<unknown>(key, "/v2/systemone", {
      method: "POST",
      body: JSON.stringify(input.body),
    });
    const checked = checkPrism(reply, input.expected);
    if (!checked) throw new CallError("Prism returned an unclear answer. Review manually.", 502);
    return Response.json(checked, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return failure(error);
  }
});
