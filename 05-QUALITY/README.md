# QUALITY — Test evidence and release validation

This area records reproducible test evidence, release-candidate manifests, and the distinction between automated checks and human validation.

## Rules

- Every test report must identify the exact source/build SHA-256, runtime, browser and command.
- Mark simulated Web MIDI separately from real browser/device tests.
- A passing RMS/signal-presence test is not a listening or sound-quality test.
- Do not call a build production-ready until real audio, DAW and hardware validation appropriate to its claims has been completed.
- Keep test-build artifacts immutable; corrections create a new numbered build and new checksums.

## Current release record

- [HI-GTS TEST BUILD 1](TESTBUILD-1-RELEASE-RECORD.md) — dev.1 standalone Windows test package, verified identity, reported test results and validation limits.
- [Independent TEST BUILD 1 audit](TESTBUILD-1-INDEPENDENT-AUDIT.md) — corrected launcher finding, audit access chronology, evidence boundaries and TEST BUILD 2 requirements.
