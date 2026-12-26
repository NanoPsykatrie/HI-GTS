# QUALITY — Test evidence and release validation

This area records reproducible test evidence, release-candidate manifests, and the distinction between automated checks and human validation.

## Rules

- Every test report must identify the exact source/build SHA-256, runtime, browser and command.
- Mark simulated Web MIDI separately from real browser/device tests.
- A passing RMS/signal-presence test is not a listening or sound-quality test.
- Do not call a build production-ready until real audio, DAW and hardware validation appropriate to its claims has been completed.
- Keep test-build artifacts immutable; corrections create a new numbered build and new checksums.
- An independent AI audit is a reported analysis until its source claims and test results are independently reproduced.
- A mock MIDI adapter, browser Web MIDI test or simulated transport is not evidence of physical MIDI reliability.

## Quality and protocol documents

- [MIDI note lifecycle audit — 2026-12-26](MIDI-NOTE-LIFECYCLE-AUDIT-2026-12-26.md) — reported Grok findings on the note ledger, `stopAll()`, hot port removal, stuck-note risks, proposed panic contract, mock tests and required hardware campaign. Documentation only; no code or hardware validation.
- [L2 aliasing analysis](L2-ALIASING-ANALYSIS.md) — proposed signal-analysis protocol for aliasing; thresholds and HI-GTS measurements remain open and unclaimed.
- [Evidence register and CI traceability](EVIDENCE-REGISTER.md) — available in the corresponding open documentation PR; not yet part of main.

## Current release record

- [HI-GTS TEST BUILD 1](TESTBUILD-1-RELEASE-RECORD.md) — dev.1 standalone Windows test package, verified identity, reported test results and validation limits.
- [Independent TEST BUILD 1 audit](TESTBUILD-1-INDEPENDENT-AUDIT.md) — corrected launcher finding, audit access chronology, evidence boundaries and TEST BUILD 2 requirements.
