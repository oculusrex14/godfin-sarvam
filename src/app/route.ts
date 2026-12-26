// Local API index. The interactive application is hosted separately.
export function GET() {
  return Response.json({
    documentation: "https://github.com/oculusrex14/godfin-sarvam#readme",
    status: "/api/sarvam-demo/status",
    examples: [
      { day: 1, demo: "https://godfin.dev/sarvam-integration-day1", details: "https://godfin.dev/sarvam-day1" },
      { day: 2, demo: "https://godfin.dev/sarvam-integration-day2", details: "https://godfin.dev/sarvam-demo/day-2" },
    ],
    post: ["/api/sarvam-demo/extract", "/api/sarvam-demo/transcribe", "/api/sarvam-demo/narrate"],
    tokenFactory: "node examples/day-2/token-factory.mjs --list",
  });
}
