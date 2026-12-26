# Security policy

Report suspected vulnerabilities privately to the repository owner via GitHub security advisories. Describe the affected route and expected impact with all credentials and personal data removed.

## Local testing

Bind to loopback. Store the key only in an ignored local environment file. Keep the server private. The API middleware restricts hosts and browser origins, and the handlers enforce configuration and rate limits. These controls do not authenticate local users. Do not expose this app through a tunnel or a shared server.

Use the supplied examples. Opting in authorizes live calls against the configured account. The public website runs its own prebuilt presentation. Disable the server flag and stop the process after testing. The optional Day 2 CLI has a separate explicit `--live` flag.

## Repository boundary

Review every staged diff. The [scope test](tests/public-scope.test.mjs) restricts paths and rejects symbolic links. Check receipts for identifiers, credentials, account data and signed links before publishing. Rotate any leaked credential immediately.
