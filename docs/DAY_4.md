# Ask before you cancel · Day 4

One family member still needs backups until exams. At ₹830 per month, four payments total ₹3,320. That leaves ₹4,980 available compared with ₹8,300 upfront **if four months are enough**. Keep the files and revisit the plan with everyone after exams.

[Run details](../examples/day-4/verified.json) · [Question](../public/day-4-question.wav) · [Diallo’s reply](../public/day-4-reply.wav) · [English memo](../public/day-4-recap.wav) · [Hindi dub](../public/day-4-hindi.wav)

## Check Content Studio without a Voice Agents account

The [dubbing API](https://docs.sarvam.ai/creative/api/dubbing/overview) powers the **Run Hindi dub** button. On a running local server with the standard subscription key and live mode enabled, run `npm run studio -- --confirm` in another terminal. This creates a single billable job using the included English recording. Wait for the result before starting another. The command prints the successful HTTP operations and a digest of the new WAV. A new render can sound different and have its own digest.

To verify the published export offline, run `node --import tsx --test tests/day-4.test.ts`. The [published result](../examples/day-4/verified.json#L49-L125) is 8.32 seconds and 2,201,574 bytes. The [input](../public/day-4-recap.wav) and [output](../public/day-4-hindi.wav) are separately playable. The speech is an approved family memo, independent of the live conversation. Voice cloning is off.

## Two conversations to build

**Payment follow-up.** Start with the open invoice. Dictate turns “call them about the balance” into text the owner can correct. Resolve a single contact, confirm the amount and language, and show a draft. Require prior permission to contact the person, check opt-outs and obtain the owner’s approval for this call. Diallo identifies itself as an AI calling on the owner’s behalf. Verify the recipient before sharing money details. Seek separate permission for transcripts and recording, respect refusals and stop on request.

Ask when they expect to pay, then whether anything is holding it up. Preserve each speaker’s turn, the original Kannada and the English translation for the owner to review and delete. Compare amounts locally. Prism can help distinguish a promise, a dispute and a request to stop. On “I paid ₹5,000 already” against a ₹10,000 open balance, flag a possible unrecorded payment, end politely and leave the balance untouched. Review the evidence before any further contact.

**Bargaining.** Start from a spoken buying request, confirm units, quality, tax, delivery, packing and a private limit. Ask the vendor for their best total. Show each counteroffer in both languages and compare the full cost, including fees, against the original quote. If a cost is missing, ask first. If the goods differ, stop comparing. Leave acceptance and payment to the buyer. No purchases, promises or automatic repeat calls.

| Intended role | Sarvam interface and limit |
| --- | --- |
| Place a call | [Instant Outbound](https://docs.sarvam.ai/api-reference/instant-outbound/create) needs a configured agent, phone connection and approved number. A request initiates a real call. No such request is made here. Check [opt-outs](https://docs.sarvam.ai/voice-agents/deploy/campaigns/dnd) before dialling. |
| Follow in two languages | [Web voice sessions](https://docs.sarvam.ai/voice-agents/deploy/sdks/web) expose transcript events. For sessions the app controls, translate completed turns with [Mayura](https://docs.sarvam.ai/api-reference/text/translate-text). Flag unclear names and amounts. |
| Review later | [Completed calls](https://docs.sarvam.ai/api-reference/instant-outbound/webhook-payload) can return English text. [Analytics](https://docs.sarvam.ai/api-reference/analytics/interactions) with `include_transcript=true` returns original and English turns. This does not establish live phone captions. |
| Speak in a familiar voice | [Content Studio](https://docs.sarvam.ai/creative-cloning-create) supports consent-based personal voices. A custom [Voice Agent voice](https://docs.sarvam.ai/voice-agents/build/voice-language) requires Enterprise support. Keep the preset by default. Never present the assistant as the person. |

## Listen without a key

[Start the integration app](../README.md#run-the-integration-app). Open **Voice companion** and expand **Hear the saved outputs**. The app checks the recording hashes during its offline test suite. The live buttons always require server configuration and consent.

## Set up a live run

1. Configure the general server key and opt-in flag in [the local env file](../.env.example). This is enough for **Run Hindi dub**.
2. In [Voice Agents](https://docs.sarvam.ai/voice-agents/quickstart), create a dedicated private English agent. Choose a built-in voice. We used Shubh, a one-minute maximum and no tools, calls to phone numbers, transfers, public widgets or campaigns. Use this greeting and the [exact behavior prompt](../scripts/setup-day-4.ts), then commit a version.

   > Who still needs these backups, and for how long?

3. From **Voice Agents → Settings → API Key**, create a separate workspace key. Set `SARVAM_VOICE_API_KEY`, `SARVAM_ORG_ID`, `SARVAM_WORKSPACE_ID` and `SARVAM_AGENT_ID` (the agent’s app ID). Set `SARVAM_AGENT_VERSION` to the committed number. The general subscription key cannot sign this call.
4. Run `node --env-file=.env.local --import tsx scripts/setup-day-4.ts`. This prints the instructions and checks the recordings, key presence and ID formats offline. Restart the app. Keep both keys private.
5. Select **Run recorded turn** and listen to the reply. Select **Run Hindi dub** separately. Alternatively, `npm run live -- --day 4` exercises both through the same [app route](../src/app/api/day-4/route.ts) in that order. Each web call and each new dubbing job can incur charges. The optional `--save` flag replaces the local receipt and the two fixed-example output WAVs. Inspect the result before sharing.

## What the buttons do

| Action | Request and result |
| --- | --- |
| **Run recorded turn** | [The server](../src/lib/day-4-session.ts) requests `GET https://apps.sarvam.ai/api/app-runtime/orgs/{org}/workspaces/{workspace}/apps/{agent}/url?interaction_type=call` with `X-API-Key` and an optional version. It streams the approved 5.92 s question into the [web voice session](../src/lib/day-4-voice.ts). Both transcript roles, completed speech and a closed connection are required. |
| **Run with mic** | [Browser capture](../src/app/day-4-mic.ts) requires microphone permission and sends mono 16 kHz PCM directly to the signed socket. Disconnect, leave the tab or withdraw consent to stop. The app also stops at 45 seconds. A signed URL is temporary access to this call. Keep it private. |
| **Run Hindi dub** | [Content Studio](../src/lib/day-4.ts) receives only the separate 8.32 s English memo. `POST /dubbing/jobs` requests one Hindi speaker and the Ishita voice with cloning disabled. A signed PUT uploads the memo, then `POST /dubbing/jobs/{id}/start` starts it. The server reads `live-status` and `export-status` before downloading the signed WAV. Status checks reuse the original job. |

Only the first and third actions run in the [automated check](../scripts/check-day-4.mjs). It verifies the monthly recommendation and the full sequence of HTTP results. Voice Agents may send an updated transcript as speech continues. The receipt preserves the returned lines. The web call and job can also be checked in the owner’s Voice Agents and Content Studio dashboards. Never share signed URLs or raw network logs.

The memo is a separate recording. A user can hear it before deciding to dub it. Nothing is sent to family members. No subscription, reminder or file is changed.
