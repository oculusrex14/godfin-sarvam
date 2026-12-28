import { approvedBody, CallError, failure } from "@/lib/calls";
import { translateLine } from "@/lib/call-lines";
import { agentUrl } from "@/lib/day-4-session";
import { localPractice, practiceLine, practiceSettings } from "@/lib/diallo-practice";
import { traceRoute } from "@/lib/tracing";

export const runtime = "nodejs";
const options = { headers: { "Cache-Control": "private, no-store" } };

// A short-lived web session or one final transcript line. No phone number, destination or action tools.
export const POST = traceRoute(async request => {
  try {
    localPractice(request);
    const { key, body } = await approvedBody(request);
    const fields = Object.keys(body).length;
    if (body.action === "connect" && fields === 3) {
      const settings = practiceSettings(process.env);
      const url = await agentUrl(settings.key, request.signal, settings.config);
      return Response.json({ url }, options);
    }
    if (body.action === "translate" && fields === 4) {
      const translation = await translateLine(key, practiceLine(body.line));
      return Response.json({ translation }, options);
    }
    throw new CallError("Choose a web session or a short Kannada turn.");
  } catch (error) {
    return failure(error);
  }
});
