# Security policy

## Reporting a vulnerability

Please report suspected vulnerabilities privately to the repository owner through GitHub security advisories or a direct message on GitHub before public disclosure. Include the affected route or component, reproduction steps and the impact you expect.

## Secret handling

- `SARVAM_API_KEY` is used by server route handlers and by the standalone Day 2 CLI for an explicit `--live` request. It is never exposed through a `NEXT_PUBLIC_` variable or sent to the browser.
- `.env`, `.env.local`, `.data` and deployment metadata are ignored by Git.
- Uploaded files are checked for type and size before any live Sarvam request.
- The hosted demo uses bundled, verified Sarvam outputs for visitors. Day 1 calls require both `SARVAM_DEMO_ENABLED=true` and a local key. Keep the server private when testing.
- The browser never initiates a Day 2 model call. The [standalone CLI](examples/day-2/token-factory.mjs) receives only fixed example data. Keep any customer records, tokens and provider logs outside this repository.

## Repository boundary

Only the integration code and its supporting material belong here. The public scope test checks the tracked paths, rejects symbolic links and checks the example outputs for provider identifiers. Inspect each staged change for credentials or private data before publishing.
