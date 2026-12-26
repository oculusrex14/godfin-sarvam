import { NextRequest, NextResponse } from "next/server";

// Keep key-enabled requests on loopback. An ordinary visitor never pays for a call.
export function middleware(request: NextRequest) {
  const host = request.headers.get("host")?.toLowerCase() || "";
  const origin = request.headers.get("origin");
  if (!/^(?:127\.0\.0\.1|localhost|\[::1\])(?::\d+)?$/.test(host) ||
    (origin && origin !== "http://" + host && origin !== "https://" + host) ||
    request.headers.get("sec-fetch-site") === "cross-site" || process.env.VERCEL) {
    return NextResponse.json({ error: "Run the integration app on localhost." }, {status: 403});
  }
  return NextResponse.next();
}
export const config = { matcher: "/api/:path*" };
