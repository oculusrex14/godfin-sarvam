import { SarvamDemoError } from "@/lib/sarvam-demo-core";

export function assertRequestSize(
  request: Request,
  maximumBytes: number,
  message = "The upload is larger than this hosted demo allows.",
): void {
  const declared = Number(request.headers.get("content-length") || "0");
  if (Number.isFinite(declared) && declared > maximumBytes) {
    throw new SarvamDemoError(413, "REQUEST_TOO_LARGE", message);
  }
}

export async function readJsonBody(
  request: Request,
  maximumBytes = 64 * 1024,
): Promise<unknown> {
  assertRequestSize(request, maximumBytes, "The request body is too large.");
  try {
    return await request.json();
  } catch {
    throw new SarvamDemoError(
      400,
      "INVALID_JSON",
      "Request body must be valid JSON.",
    );
  }
}
