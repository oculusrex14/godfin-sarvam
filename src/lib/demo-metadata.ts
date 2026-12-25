import type { Metadata } from "next";

function siteUrl(): string {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  const vercelHost = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  const raw = configured || (vercelHost ? `https://${vercelHost}` : "http://localhost:3000");
  return raw.replace(/\/+$/, "");
}

export const demoMetadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: "GODFIN × Sarvam — Save More Money",
  description:
    "An India-first money workflow from GODFIN and Sarvam, combining Document AI Extract, Saaras v4 speech to text, Mayura Translate and Bulbul v4 Flash text to speech.",
  applicationName: "GODFIN × Sarvam",
  openGraph: {
    type: "website",
    siteName: "GODFIN × Sarvam",
    locale: "en_IN",
    title: "GODFIN × Sarvam — Who owes you. Get it collected.",
    description:
      "A privacy-first invoice collection workflow with Document AI, Saaras v4, Mayura and Bulbul — built in India, for India’s languages.",
    images: [{ url: "/og-card.png", width: 1200, height: 630, alt: "GODFIN × Sarvam — Sarvam Year-End Hackathon 2026" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "GODFIN × Sarvam — Save More Money",
    description:
      "Invoices, voice payments and spoken balances in India’s languages. Built with Sarvam for the Year-End Hackathon 2026.",
    images: ["/og-card.png"],
  },
};
