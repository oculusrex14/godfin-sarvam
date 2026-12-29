import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { lstatSync, readFileSync } from "node:fs";
import test from "node:test";

const root = new URL("../", import.meta.url);
const text = path => readFileSync(new URL(path, root), "utf8");

test("only approved Sarvam integration app files are tracked", () => {
  const paths = execFileSync("git", ["ls-files", "-z"], { cwd: root, encoding: "utf8" }).split("\0").filter(Boolean);
  const allowed = new Set([
    "src/app/sarvam-demo/cases/page.tsx", "src/app/sarvam-demo/cases/CaseDesk.tsx",
    "src/app/sarvam-demo/cases/records.ts", "src/app/sarvam-demo/cases/review.ts",
    "src/app/sarvam-demo/cases/Replay.tsx", "src/app/sarvam-demo/cases/cases.css", "src/app/api/case-review/route.ts", "tests/cases.test.ts",
    "src/app/TaxWalk.tsx", "src/app/form-practice.ts", "src/app/form-practice.css",
    "src/lib/tax-plan.ts", "src/app/api/practice-plan/route.ts",
    "examples/day-5/form-plan.json", "tests/practice-plan.test.ts",
    "public/video/godfin-sarvam-day5-film.en.vtt",
    "public/video/godfin-sarvam-day5-film.mp4",
    "public/video/godfin-sarvam-day5-film.poster.webp",
    "src/app/AgentDesk.tsx",
    "src/app/agent-desk.css",
    "src/app/practice-commands.ts",
    "tests/practice-commands.test.ts",
    "src/app/PaymentCheck.tsx",
    "src/app/api/payment-check/route.ts",
    "src/lib/payment-check.ts",
    "src/app/api/voice-copy/route.ts",
    "src/lib/owner-voice.ts",
    "examples/day-4/owner-voice.json",
    "examples/day-4/payments.json",
    "public/calls/diallo.wav",
    "public/calls/kannada.wav",
    "public/calls/follow-up.wav",
    "tests/payment-check.test.ts",
    "tests/owner-voice.test.ts",
    "examples/day-4/captions.json",
    "examples/day-4/conversations.json",
    "examples/day-4/household.json",
    "examples/day-4/review.json",
    "examples/day-4/voices.json",
    "public/calls/invoice.wav",
    "public/calls/meera.wav",
    "public/calls/quote.wav",
    "public/calls/vendor.wav",
    "public/family-dub.wav",
    "public/family-source.wav",
    "public/video/godfin-sarvam-day4-film.en.vtt",
    "public/video/godfin-sarvam-day4-film.mp4",
    "public/video/godfin-sarvam-day4-film.poster.webp",
    "src/app/DialloCalls.tsx",
    "src/app/FamilyCheck.tsx",
    "src/app/FamilyReview.tsx",
    "src/app/api/call-line/route.ts",
    "src/app/api/call-review/route.ts",
    "src/app/api/diallo-session/route.ts",
    "src/app/api/family-overlap/route.ts",
    "src/app/diallo.css",
    "src/app/family.css",
    "src/lib/call-lines.ts",
    "src/lib/call-review.ts",
    "src/lib/diallo-practice.ts",
    "src/lib/household-review.ts",
    "tests/household-review.test.ts",
    "tests/conversations.test.ts",
    "public/advisor-question.wav", "examples/day-2/dictate.json", "examples/day-3/interview.json",
    "src/app/VoiceQuestion.tsx", "src/app/api/day-2/dictate/route.ts", "src/app/api/plan-interview/route.ts",
    "src/lib/voice-question.ts", "src/lib/plan-interview.ts", "tests/voice-plan.test.ts",
    "tests/verified-calls.test.mjs",
    "public/video/godfin-sarvam-day3-film.mp4",
    "public/video/godfin-sarvam-day3-film.en.vtt",
    "public/video/godfin-sarvam-day3-film.poster.webp",
    "examples/day-3/offers.json",
    "src/app/OfferCheck.tsx",
    "src/app/StorageChoices.tsx",
    "src/app/api/compare-storage/route.ts",
    "src/app/checkpoint.css",
    "src/lib/price-check.ts",
    "src/lib/storage.ts",
    "tests/storage.test.ts",
    "scripts/check-day-5.mjs", "src/app/DayFive.tsx", "src/app/api/day-5/route.ts",
    "src/app/day-5.css", "src/lib/day-5-case.ts", "src/lib/day-5-cowork.ts",
    "src/lib/day-5.ts", "tests/day-5.test.ts", "examples/day-5/verified.json",
    "public/day-4-reply.wav", "public/day-4-hindi.wav",
    "public/day-4-mic.js", "public/day-4-question.wav", "public/day-4-recap.wav",
    "scripts/check-day-4.mjs", "scripts/setup-day-4.ts", "src/app/DayFour.tsx",
    "src/app/api/day-4/route.ts", "src/app/day-4-mic.ts", "src/app/day-4.css",
    "src/lib/day-4-audio.ts", "src/lib/day-4-session.ts", "src/lib/day-4-voice.ts",
    "src/lib/day-4.ts", "tests/day-4.test.ts", "examples/day-4/verified.json",
    "public/day-3-note.wav", "scripts/check-day-3.mjs", "src/app/DayThree.tsx",
    "src/app/api/day-3/route.ts", "src/app/day-3.css", "src/lib/day-3-preview.ts",
    "src/lib/day-3.ts", "tests/day-3.test.ts", "examples/day-3/verified.json",
    "src/app/api/sarvam-demo/_http.ts", "src/middleware.ts",
    "src/lib/products.ts", "src/lib/product-runs.ts", "src/app/RunProof.tsx", "tests/product-runs.test.ts",
    "src/app/layout.tsx", "src/app/page.tsx", "src/app/style.css", "src/app/Receipt.tsx",
    "src/app/CallPanel.tsx", "src/app/DayOne.tsx", "src/app/DayTwo.tsx", "src/app/api/day-2/route.ts",
    "src/lib/calls.ts", "src/lib/cases.ts", "src/lib/day-2.ts", "src/lib/tracing.ts",
    "public/renewal.png", "tests/day-2.test.ts", "scripts/live.mjs",
    "examples/day-1/verified.json", "examples/day-2/verified.json",
    ...["status", "extract", "transcribe", "narrate"].map(action => "src/app/api/sarvam-demo/" + action + "/route.ts"),
    ...["core", "guard", "server"].map(name => "src/lib/sarvam-demo-" + name + ".ts"),
    "examples/day-1/outputs.json", "examples/day-2/answers.json", "examples/day-2/token-factory.mjs",
    "scripts/verify-prebuilt.mjs", "next.config.ts", "next-env.d.ts", "package.json", "package-lock.json", "tsconfig.json",
    "tests/sarvam-demo.test.ts", "tests/sarvam-server.test.ts", "tests/token-factory.test.mjs", "tests/public-scope.test.mjs",
    ".env.example", ".eslintrc.json", ".gitattributes", ".gitignore", ".github/workflows/ci.yml", "LICENSE",
    "README.md", "SECURITY.md", "THIRD_PARTY_NOTICES.md",
    "public/fonts/manrope-LICENSE.txt", "public/sarvam-demo/featured-bill-SOURCE.txt", "public/sarvam-demo/featured-bill.png",
  ]);
  for (const path of paths) {
    assert.equal(lstatSync(new URL(path, root)).isFile(), true, "Unexpected non-file " + path);
    if (allowed.has(path)) continue;
    assert.match(path, /^(?:docs\/[\w-]+\.md|assets\/[\w-]+\.(?:webp|png)|public\/sarvam-demo\/audio\/[\w-]+\.mp3|public\/video\/godfin-sarvam(?:-day2)?-film\.(?:mp4|webm|poster\.webp|en\.vtt))$/, path);
  }
  for (const path of allowed) assert.ok(paths.includes(path), "Missing " + path);
});

test("example outputs contain no provider identifiers or private file paths", () => {
  for (const path of ["examples/day-4/owner-voice.json", "examples/day-4/payments.json", "examples/day-4/voices.json", "examples/day-4/review.json", "examples/day-4/household.json", "examples/day-1/outputs.json", "examples/day-2/answers.json", "examples/day-1/verified.json", "examples/day-2/verified.json", "examples/day-3/verified.json", "examples/day-4/verified.json", "examples/day-5/verified.json", "examples/day-5/form-plan.json"]) {
    const raw = text(path);
    assert.doesNotMatch(raw, /"(?:jobId|document_id|request_id|response_id|access_token|api_key)"\s*:|file:\/\/|\/Users\/|\/home\//i);
    assert.doesNotMatch(raw, /\b[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}\b/i);
  }
});

test("the README links each day to its own examples and film", () => {
  const readme = text("README.md");
  for (const url of ["sarvam-integration-day1", "sarvam-integration-day2", "sarvam-day1", "sarvam-demo/day-2"]) {
    assert.ok(readme.includes("https://godfin.dev/" + url));
  }
  assert.doesNotMatch(readme, /godfin\.dev\/sarvam-integration(?!-day\d)/);
});
