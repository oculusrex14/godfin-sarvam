/* eslint-disable @typescript-eslint/ban-ts-comment */
// @ts-nocheck
import prebuiltData from "../data/sarvam-prebuilt.json";

export type PrebuiltNarration = {
  english: string;
  text: string;
  translated_text: string | null;
  translation_applied: boolean;
  language_code: string;
  requested_language_code: string;
  model: string;
  speaker: string;
  audio_url: string;
  mime_type: string;
  duration_seconds: number | null;
};

export type PrebuiltBill = {
  filename: string;
  assetPath: string;
  mimeType: string;
  sizeBytes: number;
  jobId: string;
  status: string;
  mode: string;
  language: string;
  fields: Record<string, unknown>;
  annotations: Record<string, unknown>;
  usage: Record<string, unknown>;
  source: {
    title: string;
    url: string;
    author: string;
    license: string;
  };
};

export type PrebuiltVoiceNote = {
  filename: string;
  audioUrl: string;
  mimeType: string;
  sizeBytes: number;
  durationSeconds: number | null;
  sourceText: string;
  transcript: string;
  languageCode: string;
  model: string;
  transcriptionMode: string;
  ttsModel: string;
  ttsSpeaker: string;
};

export type PrebuiltManifest = {
  generatedAt: string;
  provider: string;
  models: {
    document_ai: string;
    speech_to_text: string;
    translation: string;
    text_to_speech: string;
  };
  featuredBill: PrebuiltBill;
  featuredVoiceNote: PrebuiltVoiceNote;
  narrations: {
    summary: Record<string, PrebuiltNarration>;
    summaryVariants?: Array<{
      key: string;
      entries: Record<string, PrebuiltNarration>;
    }>;
    debtors: Record<string, Record<string, PrebuiltNarration>>;
    debtorVariants?: Record<string, Record<string, PrebuiltNarration[]>>;
  };
};

export const prebuilt = prebuiltData as unknown as PrebuiltManifest;

function narrationResult(
  entry: PrebuiltNarration,
  requestedLanguageCode?: string,
) {
  return {
    text: entry.english,
    spoken_text: entry.text,
    translated_text: entry.translated_text,
    translation_applied: entry.translation_applied,
    language_code: entry.language_code,
    requested_language_code: requestedLanguageCode || entry.requested_language_code,
    model: entry.model,
    speaker: entry.speaker,
    voice_available: true,
    audio_base64: null,
    audio_url: entry.audio_url,
    mime_type: entry.mime_type,
    duration_seconds: entry.duration_seconds,
    provider: "sarvam",
    prebuilt: true,
  };
}

export function prebuiltSummaryNarration(
  languageCode: string,
  englishText: string,
) {
  const entry = prebuilt.narrations.summary[languageCode];
  if (entry && entry.english === englishText) {
    return narrationResult(entry, languageCode);
  }
  for (const variant of prebuilt.narrations.summaryVariants || []) {
    const variantEntry = variant.entries?.[languageCode];
    if (variantEntry && variantEntry.english === englishText) {
      return narrationResult(variantEntry, languageCode);
    }
  }
  return null;
}

export function prebuiltDebtorNarration(
  debtorName: string,
  languageCode: string,
  englishText: string,
) {
  const entries = prebuilt.narrations.debtors[debtorName];
  if (entries) {
    const entry = entries[languageCode] || entries["en-IN"];
    if (entry && entry.english === englishText) {
      return narrationResult(entry, languageCode);
    }
  }
  const variants = prebuilt.narrations.debtorVariants?.[debtorName];
  if (variants) {
    const candidates = variants[languageCode] || variants["en-IN"] || [];
    const match = candidates.find((entry) => entry.english === englishText);
    if (match) return narrationResult(match, languageCode);
  }
  return null;
}

export function deviceNarration(
  englishText: string,
  requestedLanguageCode: string,
  reason: string,
) {
  return {
    text: englishText,
    spoken_text: englishText,
    translated_text: null,
    translation_applied: false,
    language_code: "en-IN",
    requested_language_code: requestedLanguageCode,
    model: null,
    speaker: null,
    voice_available: false,
    audio_base64: null,
    audio_url: null,
    mime_type: null,
    provider: "device",
    prebuilt: false,
    device_speech: {
      text: englishText,
      lang: "en-IN",
    },
    message: reason,
  };
}
