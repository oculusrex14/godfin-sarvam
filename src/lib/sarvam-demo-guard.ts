import { isIP } from "node:net";

import { NextResponse } from "next/server";

type Limit = {
  ipLimit: number;
  ipWindowSeconds: number;
  globalLimit: number;
  globalWindowSeconds: number;
};

const LIMITS: Record<"extract" | "transcribe" | "narrate" | "review", Limit> = {
  review: {
    ipLimit: 24,
    ipWindowSeconds: 600,
    globalLimit: 100,
    globalWindowSeconds: 86_400,
  },
  extract: {
    ipLimit: 4,
    ipWindowSeconds: 600,
    globalLimit: 24,
    globalWindowSeconds: 86_400,
  },
  transcribe: {
    ipLimit: 6,
    ipWindowSeconds: 600,
    globalLimit: 50,
    globalWindowSeconds: 86_400,
  },
  narrate: {
    ipLimit: 10,
    ipWindowSeconds: 600,
    globalLimit: 60,
    globalWindowSeconds: 86_400,
  },
};

type LimitResult = {
  allowed: boolean;
  limit: number;
  remaining: number;
  retryAfter: number;
};

type MemoryEntry = { windowStart: number; count: number };

const memoryLimits = new Map<string, MemoryEntry>();
const MEMORY_MAX_ENTRIES = 4_000;

function requestAddress(request: Request): string {
  const candidate = (
    request.headers.get("x-vercel-forwarded-for") ||
    request.headers.get("x-forwarded-for") ||
    request.headers.get("x-real-ip") ||
    ""
  )
    .split(",", 1)[0]
    .trim();
  return isIP(candidate) ? candidate : "unavailable";
}

function applyMemoryLimit(
  bucket: string,
  subject: string,
  limit: number,
  windowSeconds: number,
): LimitResult {
  const now = Date.now();
  const windowMs = windowSeconds * 1000;
  const windowStart = Math.floor(now / windowMs) * windowMs;
  if (memoryLimits.size > MEMORY_MAX_ENTRIES) {
    for (const [key, entry] of memoryLimits) {
      if (entry.windowStart + windowMs <= now) memoryLimits.delete(key);
    }
  }
  const key = bucket + "|" + subject;
  const existing = memoryLimits.get(key);
  const entry =
    existing && existing.windowStart === windowStart
      ? existing
      : { windowStart, count: 0 };
  entry.count += 1;
  memoryLimits.set(key, entry);
  return {
    allowed: entry.count <= limit,
    limit,
    remaining: Math.max(0, limit - entry.count),
    retryAfter: Math.max(1, Math.ceil((windowStart + windowMs - now) / 1000)),
  };
}

function limitedResponse(result: LimitResult, message: string): NextResponse {
  return NextResponse.json(
    {
      error: {
        code: "SARVAM_DEMO_RATE_LIMITED",
        message,
        retriable: true,
      },
      retry_after: result.retryAfter,
    },
    {
      status: 429,
      headers: {
        "Cache-Control": "no-store",
        "Retry-After": String(result.retryAfter),
        "X-RateLimit-Limit": String(result.limit),
        "X-RateLimit-Remaining": String(result.remaining),
      },
    },
  );
}

export async function enforceSarvamDemoLimits(
  request: Request,
  kind: keyof typeof LIMITS,
): Promise<NextResponse | null> {
  const limit = LIMITS[kind];
  const global = applyMemoryLimit(
    "sarvam-demo:" + kind + ":global",
    "global:" + kind,
    limit.globalLimit,
    limit.globalWindowSeconds,
  );
  if (!global.allowed) {
    return limitedResponse(
      global,
      "The Sarvam allowance for this deployment has been reached. Please try again later.",
    );
  }
  const perClient = applyMemoryLimit(
    "sarvam-demo:" + kind,
    "ip:" + requestAddress(request),
    limit.ipLimit,
    limit.ipWindowSeconds,
  );
  if (!perClient.allowed) {
    return limitedResponse(
      perClient,
      "Too many Sarvam requests from this connection. Wait a little and try again.",
    );
  }
  return null;
}
