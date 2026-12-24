# QUALITY — Test evidence and release validation

This area records reproducible test evidence, release-candidate manifests and the distinction between automated checks and human validation.

## Rules

- Every test report identifies the exact source/build SHA, runtime, browser and command.
- Mark simulated Web MIDI separately from real browser/device tests.
- A passing RMS/signal-presence test is not a listening or sound-quality test.
- Do not call a build production-ready until real audio, DAW and hardware validation appropriate to its claims has been completed.
- Keep test-build artifacts immutable; corrections create a new numbered build and new checksums.
- A green run is evidence only for the exact commit and jobs it executed.

## Current reproducible integration candidate

- Branch: integration/higts-dev3-ghi
- Commit: 3221f2a6f39712ae3b6ab8d013f8777765ec0b20
- [Push CI run 51469481988](https://github.com/NanoPsykatrie/HI-GTS/actions/runs/51469481988) — full configured suite, success, final output “Résumé : 0 échec(s)”.
- [Pull-request CI run 51469488247](https://github.com/NanoPsykatrie/HI-GTS/actions/runs/51469488247) — success on the same candidate head.
- Environment inspected in the logs: Node 22.24.0, Python 3.13.18, Playwright/Chromium.
- The run includes deterministic build checks, V2/V3/GHI and historical tests, MIDI export validation and browser tests.

The full command sequence and coverage boundaries are in [REPRODUCIBLE-SETUP.md](../00-START-HERE/REPRODUCIBLE-SETUP.md).

## GHI factory prototype

- [PR #12](https://github.com/NanoPsykatrie/HI-GTS/pull/12), head ceb34c9bfab4876b83e70be9706fcaf32cb3e0b4.
- [CI run 51471834216](https://github.com/NanoPsykatrie/HI-GTS/actions/runs/51471834216) — success, including 23/23 factory contract assertions.
- [Independent static review PR #13](https://github.com/NanoPsykatrie/HI-GTS/pull/13) — PASS WITH CONDITIONS for the isolated factory; NOT READY for production multi-instance/plugin claims. The review did not execute new tests.

## Current release records

- [HI-GTS TEST BUILD 1](TESTBUILD-1-RELEASE-RECORD.md) — dev.1 standalone Windows test package, verified identity, reported test results and validation limits.
- [Independent TEST BUILD 1 audit](TESTBUILD-1-INDEPENDENT-AUDIT.md) — corrected launcher finding, audit access chronology, evidence boundaries and TEST BUILD 2 requirements.

## Validation still outstanding

Human listening, target-machine CPU/latency/glitch measurements, Ableton Live 12, physical MIDI/clock hardware and native plugin-host tests remain separate gates. Record the tested artifact SHA, OS, browser/DAW, audio and MIDI devices, settings and actual observations.
