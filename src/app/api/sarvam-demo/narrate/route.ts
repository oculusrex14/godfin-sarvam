import { traceRoute } from "@/lib/tracing";
import { NextResponse } from "next/server";

import { enforceSarvamDemoLimits } from "@/lib/sarvam-demo-guard";
import { demoErrorResponse, narrateFromRequest } from "@/lib/sarvam-demo-server";

import { readJsonBody } from "../_http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

export const POST = traceRoute(async (request: Request) => {
  const limited = await enforceSarvamDemoLimits(request, "narrate");
  if (limited) return limited;
  try {
    const body = await readJsonBody(request);
    const payload = await narrateFromRequest(body);
    return NextResponse.json(payload);
  } catch (error) {
    return demoErrorResponse(error);
  }
});
