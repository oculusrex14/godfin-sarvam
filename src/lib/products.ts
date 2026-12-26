// One row per product, anchored to a request in its first recorded run.
// A second 105B variant is still one product. The open Gemma call has its own row.
type Product = {
  capability: string;
  name: string;
  day: number;
  method: string;
  path: string;
  model?: string;
};
export const products: Product[] = [
  { capability: "document_ai", name: "Document AI", day: 1, method: "POST", path: "/doc-ai/v1/job/extract" },
  { capability: "speech_to_text", name: "Saaras v4", day: 1, method: "POST", path: "/speech-to-text", model: "saaras:v4" },
  { capability: "translation", name: "Mayura", day: 1, method: "POST", path: "/translate", model: "mayura:v1" },
  { capability: "text_to_speech", name: "Bulbul v4 Flash", day: 1, method: "POST", path: "/text-to-speech", model: "bulbul:v4-flash" },
  { capability: "advisor", name: "Sarvam 105B", day: 2, method: "POST", path: "/v2/chat/completions", model: "sarvam-105b" },
  { capability: "renewal_comparison", name: "Token Factory · Gemma 4", day: 2, method: "POST", path: "/v2/chat/completions", model: "gemma4" },
  { capability: "dictation", name: "Dictate", day: 3, method: "POST", path: "/v2/dictate", model: "dictate-v1" },
  { capability: "duplicate_check", name: "Prism Decisions", day: 3, method: "POST", path: "/v2/systemone", model: "sarvam-prism" },
  { capability: "family_call", name: "Voice Agents", day: 4, method: "GET", path: "/api/app-runtime/orgs/{org}/workspaces/{workspace}/apps/{agent}/url" },
  { capability: "hindi_dub", name: "Content Studio · Dubbing", day: 4, method: "POST", path: "/dubbing/jobs" },
  { capability: "tax_rehearsal", name: "Cowork · Managed Agents", day: 5, method: "POST", path: "/v1/conversations/{id}/tool-results" },
];
