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
    "Explore a multilingual invoice workflow and ask questions about a monthly budget with Sarvam 105B on Token Factory.",
  applicationName: "GODFIN × Sarvam",
  openGraph: {
    type: "website",
    siteName: "GODFIN × Sarvam",
    locale: "en_IN",
    title: "GODFIN × Sarvam — Save More Money",
    description:
      "From reading a bill to asking Advisor about a renewal. Follow the five-day build.",
    images: [{ url: "/og-card.png", width: 1200, height: 630, alt: "GODFIN × Sarvam — Sarvam Year-End Hackathon 2026" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "GODFIN × Sarvam — Save More Money",
    description:
      "See the voice and document integrations, then ask Advisor and Diallo about July’s spending.",
    images: ["/og-card.png"],
  },
};
