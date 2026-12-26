import { traceRoute } from "@/lib/tracing";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { approvedBody, CallError, failure } from "@/lib/calls";
import { runDayThree } from "@/lib/day-3";

export const runtime = "nodejs";

export const POST = traceRoute(async (request: Request) => {
  try {
    const { key, body } = await approvedBody(request);
    if (body.live !== true || body.consent !== true || Object.keys(body).length !== 2) {
      throw new CallError("Only a consented run of the fixed Day 3 note is available.");
    }
    const wav = await readFile(join(process.cwd(), "public", "day-3-note.wav")).catch(() => {
      throw new CallError("The recording is unavailable. Check public/day-3-note.wav.", 503);
    });
    const result = await runDayThree(key, wav);
    return Response.json(result, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return failure(error);
  }
});
