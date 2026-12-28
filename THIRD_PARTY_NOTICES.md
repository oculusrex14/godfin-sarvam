# Third-Party Notices

This file records the licences and attributions for the main third-party material included in the GODFIN × Sarvam hackathon repository. Upstream licence files inside each installed package remain authoritative.

## Application dependencies

| Component | Version | Licence |
|---|---:|---|
| Next.js | 15.5.31 | MIT |
| React | 19.1.9 | MIT |
| React DOM | 19.1.9 | MIT |

The runtime dependency closure selected by npm on the reference install includes these packages as well.

| Component | Version | Licence |
|---|---:|---|
| @img/colour | 1.1.0 | MIT |
| @img/sharp-darwin-arm64 | 0.35.6 | Apache-2.0 |
| @img/sharp-libvips-darwin-arm64 | 1.3.5 | LGPL-3.0-or-later |
| @next/env | 15.5.31 | MIT |
| @next/swc-darwin-arm64 | 15.5.31 | MIT |
| @swc/helpers | 0.5.15 | Apache-2.0 |
| caniuse-lite | 1.0.30001835 | CC-BY-4.0 |
| client-only | 0.0.1 | MIT |
| detect-libc | 2.1.2 | Apache-2.0 |
| nanoid | 3.3.20 | MIT |
| picocolors | 1.1.1 | ISC |
| postcss | 8.5.24 | MIT |
| scheduler | 0.26.0 | MIT |
| semver | 7.8.6 | ISC |
| sharp | 0.35.6 | Apache-2.0 |
| source-map-js | 1.3.0 | BSD-3-Clause |
| styled-jsx | 5.1.6 | MIT |
| tslib | 2.9.1 | 0BSD |

Platform-specific optional packages vary by operating system and CPU architecture. Their licence terms follow the upstream packages named above, including the LGPL-3.0-or-later terms for libvips. None of these packages is modified in this repository.

## Development dependencies

| Component | Version | Licence |
|---|---:|---|
| @types/node | 22.10.2 | MIT |
| @types/react | 19.1.17 | MIT |
| @types/react-dom | 19.1.11 | MIT |
| eslint | 8.57.1 | MIT |
| eslint-config-next | 15.5.31 | MIT |
| tsx | 4.23.12 | MIT |
| typescript | 5.7.2 | Apache-2.0 |

Development-only transitive packages are resolved through `package-lock.json`. Their licence files are included in the npm package archives and can be inspected with `npm ls --all` after installation.

## Font

The films and interface screenshots use **Manrope**, Copyright 2019 The Manrope Project Authors. It is distributed under the SIL Open Font License 1.1. The full licence text is available in [`public/fonts/manrope-LICENSE.txt`](public/fonts/manrope-LICENSE.txt).

## Featured bill

The sample invoice image at `public/sarvam-demo/featured-bill.png` comes from the **Simple Invoicing** project documentation, Copyright Simple Invoicing Contributors, under the MIT licence. The source URL, retrieval date and file details are recorded in [`public/sarvam-demo/featured-bill-SOURCE.txt`](public/sarvam-demo/featured-bill-SOURCE.txt).

## Audio, film and artwork

The voice examples under `public/sarvam-demo/audio/` were produced with Sarvam AI speech APIs for this hackathon walkthrough. The film, poster, banner, social card and interface screenshots were created for the GODFIN × Sarvam hackathon entry. Sarvam names and marks belong to Sarvam AI. Their appearance here identifies the integration described by this project and does not imply endorsement of GODFIN.

The Day 2 film uses GODFIN’s Diallo artwork and a character performance produced with Higgsfield from those references. Its instrumental score was made with ACE Music. Sound supplied isolated effects for the final mix. The film uses original motion design and shortened on-screen summaries of the Sarvam recordings. [Real-ESRGAN](https://github.com/xinntao/Real-ESRGAN) was used during video restoration. The repository distributes the finished video, poster and English captions.

Day 4 uses a fictional owner and original narration created for this project. No real person’s voice was cloned. The Kannada scenes draw on [Sarvam Voice Agents practice chats](examples/day-4/conversations.json). We adapted the bill conversation and wrote the follow-up and callback. [Sarvam Voice Cloning](https://docs.sarvam.ai/api-reference/voice-cloning/clone) produced Diallo’s lines from the approved example recording. Bulbul produced the replies. [Listen to the examples](docs/DAY_4.md#phone-calls-and-personal-voices).

[Voice Agents supplied the English family reply](public/day-4-reply.wav). Content Studio dubbed a [separate memo](public/day-4-recap.wav) into [Hindi](public/day-4-hindi.wav) using a preset voice.

## Project licence

Original GODFIN × Sarvam repository material is distributed under the PolyForm Noncommercial License 1.0.0 in [`LICENSE`](LICENSE). Third-party components remain under their respective licences above.
