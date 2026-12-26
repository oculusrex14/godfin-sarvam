import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { lstatSync, readFileSync } from "node:fs";
import test from "node:test";

const root = new URL("../", import.meta.url);
const text = path => readFileSync(new URL(path, root), "utf8");

test("only approved Sarvam integration app files are tracked", () => {
  const paths = execFileSync("git", ["ls-files", "-z"], { cwd: root, encoding: "utf8" }).split("\0").filter(Boolean);
  const allowed = new Set([
    "src/app/api/sarvam-demo/_http.ts", "src/middleware.ts",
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
  for (const path of ["examples/day-1/outputs.json", "examples/day-2/answers.json", "examples/day-1/verified.json", "examples/day-2/verified.json"]) {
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
