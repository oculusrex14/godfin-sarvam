import { NextResponse } from "next/server";

import { demoStatusPayload } from "@/lib/sarvam-demo-server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json(demoStatusPayload(), {
    headers: { "Cache-Control": "no-store" },
  });
}
