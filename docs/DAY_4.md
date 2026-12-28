# Day 4 · Can Diallo ask for me?

[Day 4 film version](https://godfin.dev/sarvam-demo/day-4#film) · [Try Meera’s bill](https://godfin.dev/sarvam-integration-day4) · [Try Sauda](https://godfin.dev/sarvam-integration-day4#sauda) · [Hear the family plan](https://godfin.dev/sarvam-demo/day-4#extra) · [Local app](../src/app/DialloCalls.tsx)

**“I sent ₹5,000 yesterday. Only ₹5,000 is left.”** Meera’s bill still shows ₹10,000. What would you check before sending another reminder?

The website plays recordings and uses fixed bank examples. It makes no phone calls, reads no Gmail and cannot verify a real transfer. The owner, Meera and the seller are fictional. No real person’s voice was cloned.

## Listen for three decisions

| In the film | Listen for | What would you do? |
| --- | --- | --- |
| Meera’s bill | [Her reply in Kannada](../public/calls/meera.wav) | Which bank alert would change the balance? |
| Sauda | [The seller’s final price](../public/calls/vendor.wav) | How much less would you pay after delivery? |
| Family plan | [Diallo’s answer](../public/day-4-reply.wav) and [the Hindi memo](../public/day-4-hindi.wav) | Will you need the backups after exams? |

## How the call would work

1. **Confirm the person.** [Listen to the owner](../public/calls/invoice.wav). Dictate hears “Mira”. You check **Meera** on invoice **GF-104**, confirm the contact and approve the [fictional owner’s cloned voice](../public/calls/diallo.wav).
2. **Let Diallo speak.** Diallo handles the phone conversation in Kannada. It [introduces itself as GODFIN’s AI assistant](../public/calls/kannada.wav), checks who answered and asks permission to talk and keep a transcript. It stops if Meera declines. You can read the conversation in Kannada and English.
3. **Check her reply.** [Prism compares Meera’s ₹5,000 claim with the ₹10,000 bill](../examples/day-4/review.json). The reminder pauses. GODFIN recognises bank alerts synced from Gmail and checks for an incoming payment.

| Bank example | Amount still due | Next step |
| --- | ---: | --- |
| [One verified incoming payment of ₹5,000](../examples/day-4/payments.json#L2-L46) from Meera for GF-104, reference ending **4821** | **₹5,000** | GODFIN automatically subtracts the credit once. No callback. |
| [No match](../examples/day-4/payments.json#L47-L82) | **₹10,000** | The payment remains unconfirmed. Check your bank first. |

If you still cannot find the payment, you can approve **one callback**. Only then does Diallo call Meera back, identify itself as AI, ask for consent again and [request the transfer reference](../public/calls/follow-up.wav). It asks without blame. There are no repeated reminders or automatic debits.

## Sauda · What’s the delivered price?

[Sauda](https://godfin.dev/sarvam-integration-day4#sauda) means “a bargain” in Hindi. [Ask Diallo](../public/calls/quote.wav) to negotiate in Kannada for 100 identical boxes for a college event. Keep the competing price private.

| Offer | Boxes | Delivery | Packing | Total including tax |
| --- | ---: | ---: | ---: | ---: |
| Opening price | 100 × ₹95 | ₹800 | ₹200 | ₹10,500 |
| Agreed quote | 100 × ₹89 | ₹800 | ₹200 | ₹9,900 |
| Other supplier | Included | Included | Included | ₹10,000 |

The seller cuts ₹600 off the first quote. The difference between suppliers is **₹100**. [Prism suggests asking for clarification](../examples/day-4/review.json). Get the delivered total in writing. The buyer decides whether to order.

## Phone calls and personal voices

The [Kannada dialogue](../examples/day-4/conversations.json) began as two Voice Agents practice chats. A tester typed the customer and seller replies. We adapted the bill conversation and wrote the extra follow-up and callback lines. Sarvam Voice Cloning produced Diallo’s lines and Bulbul voiced the replies.

[Hear Diallo in English](../public/calls/diallo.wav) · [Hear the Kannada greeting](../public/calls/kannada.wav) · [Hear the callback](../public/calls/follow-up.wav) · [See the returned audio details](../examples/day-4/owner-voice.json)

**Make a new recording.** In the [local app](../README.md#run-the-integration-app), open **Voice companion**. With the standard key enabled, approve the request, pick a line and separately allow the fictional owner’s voice. Select **Hear Diallo**. Each press makes one paid request. Play the audio it returns.

The [voice route](../src/app/api/voice-copy/route.ts) accepts only fixed lines. For Diallo, [the app](../src/lib/owner-voice.ts) sends the approved [quote.wav](../public/calls/quote.wav) as inline `ref_audio` with the Kannada or English line to [`POST /voices/clone`](https://docs.sarvam.ai/api-reference/voice-cloning/clone). It creates no permanent voice. The [saved results](../examples/day-4/owner-voice.json) cover nine Diallo lines and two Bulbul replies. [Check the audio files](../tests/owner-voice.test.ts).

A [cloned speaker built into Voice Agents](https://docs.sarvam.ai/voice-agents/build/voice-language) requires Enterprise access. The website pairs the practice dialogue with audio made separately using [voice cloning](https://docs.sarvam.ai/creative-cloning-create). The family dub uses a preset voice.

- **Phone calls** would require prior permission, [opt-out checks](https://docs.sarvam.ai/voice-agents/deploy/campaigns/dnd), an approved number and a [phone connection](https://docs.sarvam.ai/api-reference/instant-outbound/create). This example dials nobody.
- **Transcripts** can come from a [web session](https://docs.sarvam.ai/voice-agents/deploy/sdks/web) with [Mayura translation](https://docs.sarvam.ai/api-reference/text/translate-text). For phone calls, [completed call records](https://docs.sarvam.ai/api-reference/instant-outbound/webhook-payload) and [transcript reports](https://docs.sarvam.ai/api-reference/analytics/interactions) describe what can be reviewed afterwards. The website shows prepared captions.

## Check the conversations locally

[Start the app](../README.md#run-the-integration-app) and open **Voice companion**. Play the included clips and compare the [Kannada practice text](../examples/day-4/conversations.json) with the [checked English captions](../examples/day-4/captions.json) without a key. The actions below use your key and require consent.

| Pick an action | What to check | Saved result |
| --- | --- | --- |
| **Run both clips** | The [review route](../src/app/api/call-review/route.ts) [checks the two recordings](../src/lib/call-review.ts). Dictate cleans the request, Saaras transcribes the reply, Mayura translates it and Prism checks the figures. | [Four requests per conversation](../examples/day-4/review.json) |
| **Run with a credit** or **Run with no match** | [One Prism request](../src/app/api/payment-check/route.ts) per choice. [GODFIN calculates the balance](../src/lib/payment-check.ts) from the original bill each time. | [Both returned HTTP 200](../examples/day-4/payments.json) |
| **Run line** | [Choose one practice turn](../src/app/api/call-line/route.ts) for [Mayura and Bulbul](../src/lib/call-lines.ts). Two requests. | [Original translations](../examples/day-4/voices.json) |

Check the last invoice line. The original translation missed ₹10,000. The checked caption restores it. The [conversation tests](../tests/conversations.test.ts) cover the recordings and the missed amount. The [payment tests](../tests/payment-check.test.ts) cover repeated checks and uncertain answers.

## Optional Kannada web session

A [Voice Agents](https://docs.sarvam.ai/voice-agents/quickstart) workspace key and a separate private Kannada agent are needed. Choose a preset voice and a one-minute limit. Leave tools, phone numbers, campaigns and transfers off. Save a version and set `SARVAM_PRACTICE_AGENT_ID` and `SARVAM_PRACTICE_AGENT_VERSION` on the server.

Open **Practise with Diallo** and select **Run web call** to start a paid [web session](../src/app/api/diallo-session/route.ts). Play the customer or seller using only the example details. You can opt in to English captions for each completed Kannada turn. Each translation costs extra. Save the transcript or clear it. The microphone stops after 45 seconds or when you stop, switch examples or hide the page.

## The family decision

The family needs storage until exams. Four months at ₹830 cost **₹3,320**. That’s **₹4,980 less** than ₹8,300 for a year if four months are enough. Keep the backups and ask everyone again after exams.

[Voice Agents answered the question in English](../examples/day-4/verified.json). Content Studio dubbed a separate English memo into Hindi.

[Question](../public/day-4-question.wav) · [Diallo’s reply](../public/day-4-reply.wav) · [English memo](../public/day-4-recap.wav) · [Hindi dub](../public/day-4-hindi.wav)

In the [household check](../src/app/FamilyCheck.tsx), Prism compares two ₹830 entries. One debit shown twice or a separate work plan gives no saving. Switching two eligible subscriptions to one shared plan could save ₹9,960 a year if the files fit, the backups are safe and both people agree. [Hear the question](../public/family-source.wav) · [Listen in Hindi](../public/family-dub.wav) · [Check the second dub](../examples/day-4/household.json)

## Check Content Studio without a Voice Agents account

With the standard key enabled, choose **Run Hindi dub** or run `npm run studio -- --confirm` once while the local app is running. Either starts one paid [dubbing job](https://docs.sarvam.ai/creative/api/dubbing/overview) with Ishita’s preset voice. Wait for the export before starting another.

The [saved export](../examples/day-4/verified.json#L49-L125) is 8.32 seconds and 2,201,574 bytes. Check it offline with `node --import tsx --test tests/day-4.test.ts`. New recordings can differ.

## Listen without a key

Under **Voice companion**, expand **Hear the saved outputs**. You can play the family reply and Hindi memo without sending audio.

## Set up a live run

1. Follow the [local setup](../README.md#run-the-integration-app) and [configuration example](../.env.example). The standard key covers the Hindi dub, voice clips and payment checks.
2. For the family conversation, create a private English agent in [Voice Agents](https://docs.sarvam.ai/voice-agents/quickstart). Choose a built-in voice such as Shubh, a one-minute limit and no tools, phone calls, transfers, public widgets or campaigns. Follow the [setup guide](../scripts/setup-day-4.ts) and save a version.
3. Set the separate workspace key `SARVAM_VOICE_API_KEY` and the values for `SARVAM_ORG_ID`, `SARVAM_WORKSPACE_ID`, `SARVAM_AGENT_ID` and `SARVAM_AGENT_VERSION`. Keep both keys private.
4. Run `node --env-file=.env.local --import tsx scripts/setup-day-4.ts` for offline checks. Restart the app.
5. Choose **Run recorded turn** and **Run Hindi dub** separately or run `npm run live -- --day 4` for both through the [Day 4 route](../src/app/api/day-4/route.ts). Both actions can incur charges. Adding `--save` replaces the local record and both output recordings.

## What the buttons do

| Action | What it sends |
| --- | --- |
| **Run recorded turn** | [The server](../src/lib/day-4-session.ts) opens a [web voice session](../src/lib/day-4-voice.ts) and sends the 5.92-second question. The check requires both speakers’ words, an audible reply and a completed session. |
| **Run with mic** | [Microphone access](../src/app/day-4-mic.ts) requires permission. The browser sends audio to the session until you stop, leave the tab, withdraw consent or reach 45 seconds. |
| **Run Hindi dub** | [Content Studio](../src/lib/day-4.ts) receives the separate 8.32-second English memo. Checking progress reuses the same job. |

The [automated check](../scripts/check-day-4.mjs) covers the recorded question and Hindi memo. The app sends nothing to family members and leaves their plans and backups alone.
