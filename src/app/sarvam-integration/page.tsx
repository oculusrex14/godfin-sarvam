import type { Metadata } from "next";

import SarvamIntegrationPreview, {
  type PreviewFlow,
  type PreviewView,
} from "@/components/sarvam-integration/SarvamIntegrationPreview";

import "../sarvam-demo/sarvam-demo.css";
import "./sarvam-integration.css";

export const metadata: Metadata = {
  title: "GODFIN × Sarvam integration preview",
  description:
    "Preview planned Sarvam invoice capture, Saaras v4 speech-to-text and Mayura + Bulbul spoken summaries inside GODFIN’s Net Worth navigation.",
  robots: { index: false, follow: false },
};

export default async function SarvamIntegrationPage({
  searchParams,
}: {
  searchParams: Promise<{ view?: string | string[]; flow?: string | string[] }>;
}) {
  const params = await searchParams;
  const rawView = Array.isArray(params.view) ? params.view[0] : params.view;
  const initialView: PreviewView = rawView === "debtors" ? "debtors" : "invoices";
  const rawFlow = Array.isArray(params.flow) ? params.flow[0] : params.flow;
  const initialFlow: PreviewFlow =
    rawFlow === "scan" || rawFlow === "voice" || rawFlow === "narrate" || rawFlow === "summary"
      ? rawFlow
      : null;

  return <SarvamIntegrationPreview initialFlow={initialFlow} initialView={initialView} />;
}
