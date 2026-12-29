import { existsSync, readFileSync, statSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(fileURLToPath(new URL("..", import.meta.url)));
const manifest = JSON.parse(
  readFileSync(resolve(root, "examples/day-1/outputs.json"), "utf8"),
);

if (manifest.provider !== "sarvam") {
  throw new Error("Prebuilt manifest provider must be sarvam");
}

const media = [
  manifest.featuredBill.assetPath,
  manifest.featuredVoiceNote.audioUrl,
  ...Object.values(manifest.narrations.summary).map((entry) => entry.audio_url),
  ...Object.values(manifest.narrations.debtors).flatMap((group) =>
    Object.values(group).map((entry) => entry.audio_url),
  ),
  ...(manifest.narrations.summaryVariants || []).flatMap((variant) =>
    Object.values(variant.entries).map((entry) => entry.audio_url),
  ),
  ...Object.values(manifest.narrations.debtorVariants || {}).flatMap((group) =>
    Object.values(group).flatMap((items) => items.map((entry) => entry.audio_url)),
  ),
];

for (const relative of new Set(media)) {
  if (!relative || !relative.startsWith("/")) {
    throw new Error(`Unexpected media path: ${relative}`);
  }
  const file = resolve(root, "public", relative.slice(1));
  if (!existsSync(file) || statSync(file).size < 1_000) {
    throw new Error(`Missing or empty media asset: ${relative}`);
  }
}

const required = [
  ["public/video/godfin-sarvam-film.mp4", 1_000_000],
  ["public/video/godfin-sarvam-film.webm", 1_000_000],
  ["public/video/godfin-sarvam-film.poster.webp", 10_000],
  ["public/video/godfin-sarvam-film.en.vtt", 100],
  ["public/video/godfin-sarvam-day5-film.mp4", 1_000_000],
  ["public/video/godfin-sarvam-day5-film.en.vtt", 100],
  ["public/video/godfin-sarvam-day5-film.poster.webp", 10_000],
  ["public/video/godfin-sarvam-day4-film.mp4", 1_000_000],
  ["public/video/godfin-sarvam-day4-film.en.vtt", 100],
  ["public/video/godfin-sarvam-day4-film.poster.webp", 10_000],
  ["public/video/godfin-sarvam-day3-film.mp4", 1_000_000],
  ["public/video/godfin-sarvam-day3-film.en.vtt", 100],
  ["public/video/godfin-sarvam-day3-film.poster.webp", 10_000],
  ["public/video/godfin-sarvam-day2-film.mp4", 1_000_000],
  ["public/video/godfin-sarvam-day2-film.poster.webp", 10_000],
  ["public/video/godfin-sarvam-day2-film.en.vtt", 100],
];

for (const [relative, minimum] of required) {
  const file = resolve(root, relative);
  if (!existsSync(file) || statSync(file).size < minimum) {
    throw new Error(`Missing or incomplete required asset: ${relative}`);
  }
}

console.log(
  `Verified ${new Set(media).size} Sarvam example assets, 5 films, posters and English captions.`,
);
