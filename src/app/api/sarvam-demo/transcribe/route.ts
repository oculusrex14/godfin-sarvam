import { traceRoute } from "@/lib/tracing";
import { NextResponse } from "next/server";

import { enforceSarvamDemoLimits } from "@/lib/sarvam-demo-guard";
import {
  MAX_AUDIO_BYTES,
  SarvamDemoError,
  normalizeAudioMime,
  validationError,
} from "@/lib/sarvam-demo-core";
import {
  demoErrorResponse,
  safeFilename,
  transcribeAudio,
} from "@/lib/sarvam-demo-server";

import { assertRequestSize } from "../_http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

function truthy(value: FormDataEntryValue | null): boolean {
  return (
    typeof value === "string" &&
    ["1", "true", "yes", "on"].includes(value.trim().toLowerCase())
  );
}

export const POST = traceRoute(async (request: Request) => {
  const limited = await enforceSarvamDemoLimits(request, "transcribe");
  if (limited) return limited;
  try {
    assertRequestSize(
      request,
      MAX_AUDIO_BYTES + 1024 * 1024,
      "The audio must be no larger than 4 MB on this hosted demo.",
    );
    let form: FormData;
    try {
      form = await request.formData();
    } catch {
      throw new SarvamDemoError(
        400,
        "UPLOAD_INVALID",
        "Send one recording as multipart form data.",
      );
    }
    const file = form.get("file");
    if (
      !file ||
      typeof file === "string" ||
      typeof file.arrayBuffer !== "function"
    ) {
      throw validationError("Choose an audio recording.");
    }
    const bytes = new Uint8Array(await file.arrayBuffer());
    if (bytes.length === 0 || bytes.length > MAX_AUDIO_BYTES) {
      throw validationError(
        "The recording must be non-empty and no larger than 4 MB.",
      );
    }
    const filename = safeFilename(file.name || "recording");
    const mime = normalizeAudioMime(file.type || "", filename);
    if (!mime) {
      throw validationError("Choose a supported audio recording.");
    }
    if (!truthy(form.get("consent"))) {
      throw new SarvamDemoError(
        422,
        "CONSENT_REQUIRED",
        "Confirm that this recording may be sent to Sarvam before transcribing.",
      );
    }
    const languageRaw = form.get("language_code") || form.get("language");
    const languageCode =
      typeof languageRaw === "string" && languageRaw.trim()
        ? languageRaw.trim()
        : null;
    const result = await transcribeAudio({
      filename,
      mime,
      bytes,
      languageCode,
    });
    return NextResponse.json(result);
  } catch (error) {
    return demoErrorResponse(error);
  }
});
