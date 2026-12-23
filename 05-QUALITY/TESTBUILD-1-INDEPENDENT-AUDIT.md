# Independent audit — HI-GTS TEST BUILD 1

**Date:** 2026-12-23  
**Target ZIP:** `HI-GTS-testbuild-1.zip`  
**Declared ZIP SHA-256:** `d9bf010a62bf1af423e0ef0456df478451db417c7594e57a9a3d4712153b9ea6`  
**HTML SHA-256:** `eb8f471da86ce01f937c8f43e7faf28232f134d5bc3ed09a90a1b1e22a065687`  
**Scope exclusion:** dev.4 workbench.

## Audit access and correction of the initial status

The first audit pass could not locate the named TEST BUILD 1 ZIP and correctly withheld a distribution verdict. A subsequent verification pass obtained the artifact and checked the announced ZIP and HTML fingerprints. The initial “ZIP unavailable” finding is therefore a record of the first pass, not the final access status.

The separate historical archive `higts-v3.1.0-dev.1-ghi.zip` has SHA-256 `d517a8dddba6dd7d8497c6a7519faedac1cb774adc26514cc82bba4a97115763`; it is **not** the named TEST BUILD 1 ZIP.

## Confirmed identity

- TEST BUILD 1 ZIP fingerprint was verified in the subsequent pass: `d9bf010a…3b9ea6`.
- `index.html` fingerprint: `eb8f471d…a065687`.
- The HTML matches the historical HIGTS V3.1.0-dev.1-GHI snapshot.
- The named test ZIP must not be conflated with the differently hashed historical archive above.

## Launcher and server findings

The initial concern that the selected port was not passed to Node was overstated.

- `serve.js` reads `process.env.PORT`, falling back to 8080.
- `Lancer-HI-GTS.cmd` sets `PORT` before starting the Node child process. The environment variable is inherited, so the selected port is passed through in the current launcher.
- `serveur-local.ps1` already receives its port explicitly.
- The launcher/server coupling is implicit and could be made clearer, but the audit did **not** establish a reproducible port mismatch in TEST BUILD 1.
- Confirmed non-fatal defect: the Node server startup message advertises `/dev.html`, while the package opens `/index.html`.

**Disposition:** do not describe the original port-selection issue as a proven TEST BUILD 1 failure. TEST BUILD 2 should make the port contract explicit and test it end-to-end.

## Evidence boundaries

The audit confirms the HTML identity and the subsequent ZIP fingerprint check. It does not convert delivery-reported automated test results into a fresh independent rerun of every test suite. In particular:

- Historical dev.0 audits must be labelled as predecessor evidence, not as a new dev.1 audit.
- Fake Web MIDI tests do not establish real browser/device MIDI behavior.
- Automated signal/RMS checks do not establish sound quality.
- No Ableton Live 12, physical MIDI hardware, real listening or full human GUI test is certified by this audit.

The full build/test report remains in the TEST BUILD 1 release record and must retain the distinction between independently checked hashes, reported automated results and unperformed human/hardware validation.

## Verdict

**PASS WITH CONDITIONS — artifact identity / packaging review, not production certification.**

The HTML is confirmed as the historical dev.1 snapshot and the named ZIP fingerprint was checked in the subsequent pass. The server's incorrect `/dev.html` startup message should be corrected in a new numbered package. Real audio, DAW, hardware MIDI and human validation remain outstanding.

## TEST BUILD 2 recommendations

1. Preserve TEST BUILD 1 unchanged; build from a fresh extraction in an isolated work directory.
2. Make port precedence explicit: CLI `--port <N>`, then `PORT`, then 8080; validate the range and report `EADDRINUSE` clearly.
3. Have the Windows launcher pass the chosen port explicitly and verify Node is executable before selecting the Node path; otherwise use the PowerShell fallback.
4. Correct the startup URL to `/index.html`.
5. Test 8080 free, 8080 occupied, several consecutive ports occupied, Node absent, invalid port, explicit CLI-vs-environment precedence, occupied selected port, and clean process shutdown.
6. Keep the HTML, historical sources, tests, thresholds, algorithms, audio engine and GHI behavior byte-identical.
7. Include per-file SHA-256 manifest, exact diff, ZIP hash and a report tied to the exact packaged tree. Separate freshly rerun tests from historical evidence.
8. Give the exact ZIP to the independent auditor before requesting a distribution verdict.
