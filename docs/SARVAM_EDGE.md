# Sarvam Edge fit for GODFIN

Sarvam Edge is the on-device integration GODFIN is most interested in evaluating. Access has been requested. This repository makes no claim that Edge is implemented in the demo.

## What Edge offers

Sarvam Edge is an on-device AI stack for Indian languages covering voice, transcription, translation, speech synthesis and document workflows. Sarvam describes a full speech stack under 1 GB, with Saaras speech recognition around 294 MB, Mayura translation around 334 MB and Bulbul speech synthesis around 60 MB. Pre-validated variants target Qualcomm, NVIDIA, Intel and Apple Silicon, with over-the-air model updates.

Sarvam has also demonstrated Vision OCR reading an Odia document fully offline on a MacBook Pro.

## Why it fits GODFIN

GODFIN is local-first. The ledger, invoices and payments live on the person's computer. With Edge, GODFIN could read bills, turn payment notes into drafts and narrate balances on the same device, without sending records to a remote server by default.

| Today in this repo | With Sarvam Edge in GODFIN's desktop app |
|---|---|
| Hosted Document AI reads a featured bill after consent. | Vision OCR reads bills locally and GODFIN still asks for editable review. |
| Hosted Saaras v4 turns a payment note into text. | A local Saaras variant produces the editable draft without sending the recording away. |
| Hosted Mayura and Bulbul narrate balances in 11 languages. | Local translation and speech synthesis keep the narration loop on-device. |

## What does not change

The ledger remains deterministic and local. Integer-paise arithmetic, overpayment guards, numeric checks and human review do not change. Hosted Sarvam APIs remain an optional consented fallback for devices or languages that Edge does not cover. Manual entry always remains available.

## Status

- **Access requested.** GODFIN has asked to evaluate Sarvam Edge for its desktop app.
- **Not shipped.** No Edge SDK or binary is included here.
- **Next step.** Validate bill reading accuracy, CPU and NPU performance, model download size and Indic voice quality on supported devices before replacing any hosted path.

## Sources

- [Sarvam Edge product overview](https://www.sarvam.ai/products/edge)
- [Announcing Sarvam Edge](https://www.sarvam.ai/blogs/sarvam-edge)
