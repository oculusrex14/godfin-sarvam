import { traceRoute } from "@/lib/tracing";
import { NextResponse } from "next/server";

import { enforceSarvamDemoLimits } from "@/lib/sarvam-demo-guard";
import {
  MAX_DOCUMENT_BYTES,
  SarvamDemoError,
  sniffDocumentMime,
  validationError,
} from "@/lib/sarvam-demo-core";
import {
  demoErrorResponse,
  extractInvoiceDocument,
  normalizeScannedDocument,
  safeFilename,
} from "@/lib/sarvam-demo-server";

import { assertRequestSize } from "../_http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

function truthy(value: FormDataEntryValue | null, fallback: boolean): boolean {
  if (typeof value !== "string" || !value.trim()) return fallback;
  return ["1", "true", "yes", "on"].includes(value.trim().toLowerCase());
}

export const POST = traceRoute(async (request: Request) => {
  const limited = await enforceSarvamDemoLimits(request, "extract");
  if (limited) return limited;
  try {
    assertRequestSize(
      request,
      MAX_DOCUMENT_BYTES + 1024 * 1024,
      "The document must be no larger than 4 MB on this hosted demo.",
    );
    let form: FormData;
    try {
      form = await request.formData();
    } catch {
      throw new SarvamDemoError(
        400,
        "UPLOAD_INVALID",
        "Send one document as multipart form data.",
      );
    }
    const file = form.get("file");
    if (
      !file ||
      typeof file === "string" ||
      typeof file.arrayBuffer !== "function"
    ) {
      throw validationError("Choose a bill image or PDF.");
    }
    const bytes = new Uint8Array(await file.arrayBuffer());
    if (bytes.length === 0 || bytes.length > MAX_DOCUMENT_BYTES) {
      throw validationError(
        "The document must be non-empty and no larger than 4 MB.",
      );
    }
    const detected = sniffDocumentMime(bytes);
    if (!detected) {
      throw validationError(
        "Choose a JPEG, PNG, WebP image or a PDF document.",
      );
    }
    const provided = (file.type || "")
      .split(";")[0]
      .trim()
      .toLowerCase();
    const normalizedMime =
      provided === "image/jpg" ? "image/jpeg" : provided;
    if (
      normalizedMime &&
      normalizedMime !== "application/octet-stream" &&
      normalizedMime !== "binary/octet-stream" &&
      normalizedMime !== detected
    ) {
      throw validationError(
        "The file contents do not match the supplied document type.",
      );
    }
    const filename = safeFilename(file.name || "document");
    const runExtraction = truthy(form.get("run_extraction"), true);
    const consent = truthy(form.get("consent"), false);
    const language = String(form.get("language") || "indic").trim();
    const mode = String(form.get("mode") || "basic").trim();
    if (!runExtraction) {
      return NextResponse.json({
        status: "manual_required",
        provider: "none",
        message:
          "Automatic reading is off. Enter the invoice fields manually.",
        fields: null,
        annotations: {},
      });
    }
    if (!consent) {
      throw new SarvamDemoError(
        422,
        "CONSENT_REQUIRED",
        "Confirm that this document may be sent to Sarvam Document AI, or turn off automatic reading.",
      );
    }
    try {
      const extracted = await extractInvoiceDocument({
        filename,
        mime: detected,
        bytes,
        language,
        mode,
      });
      const preview = normalizeScannedDocument(extracted.results);
      return NextResponse.json({
        status: "completed",
        provider: "sarvam",
        fields: preview.fields,
        annotations: preview.annotations,
        usage: preview.usage,
      });
    } catch (error) {
      if (error instanceof SarvamDemoError) {
        return NextResponse.json({
          status: "extraction_failed",
          provider: "sarvam",
          error_code: error.code,
          message: error.message,
          retriable: error.retriable,
          fields: null,
          annotations: {},
        });
      }
      throw error;
    }
  } catch (error) {
    return demoErrorResponse(error);
  }
});
