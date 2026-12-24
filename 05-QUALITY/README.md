# QUALITY — Test evidence and release validation

This area records reproducible test evidence, release-candidate manifests, and the distinction between automated checks and human validation.

## Rules

- Every test report must identify the exact source/build SHA-256, runtime, browser and command.
- Mark simulated Web MIDI separately from real browser/device tests.
- A passing RMS/signal-presence test is not a listening or sound-quality test.
- Do not call a build production-ready until real audio, DAW and hardware validation appropriate to its claims has been completed.
- Keep test-build artifacts immutable; corrections create a new numbered build and new checksums.

## Current integration evidence

- **PR #7 — browser audio measurement correction:** merged into `integration/higts-dev3-ghi` on 2026-12-24; merge commit `3221f2a6f39712ae3b6ab8d013f8777765ec0b20` (head `f07fcfb2d9ee9f888e4e9cda4615fe642a4f3698`). Test-only change, one file, +8 / -2. Grok confirmed the correct GTS Synth analyser and separate V2 bus taps; threshold `0.02` and measurement durations were unchanged. CI run `51338176093` succeeded (25/25 browser tests reported). This proves signal presence in the tested Chromium scenario only; no sound-quality, latency, CPU, long-run or hardware claim. The change is **not in `main`**.

## Current release record

- [HI-GTS TEST BUILD 1](TESTBUILD-1-RELEASE-RECORD.md) — dev.1 standalone Windows test package, verified identity, reported test results and validation limits.
- [Independent TEST BUILD 1 audit](TESTBUILD-1-INDEPENDENT-AUDIT.md) — corrected launcher finding, audit access chronology, evidence boundaries and TEST BUILD 2 requirements.
