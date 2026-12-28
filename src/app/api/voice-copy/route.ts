import { approvedBody, CallError, failure } from "@/lib/calls";
import { voiceCopy } from "@/lib/owner-voice";
import { traceRoute } from "@/lib/tracing";

export const runtime = "nodejs";

export const POST = traceRoute(async request => {
  try {
    const { key, body } = await approvedBody(request);
    if (Object.keys(body).length !== 4 || body.allowExampleVoice !== true) {
      throw new CallError("Please approve the fictional owner's voice for this example.", 403);
    }
    return Response.json(await voiceCopy(key, body.line), {headers:{"Cache-Control":"no-store"}});
  } catch (error) { return failure(error); }
});
