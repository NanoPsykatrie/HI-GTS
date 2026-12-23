# HI-GTS TEST BUILD 1 — Release and verification record

**Status:** accepted for controlled human testing; not production-certified.  
**Build identity:** HIGTS 3.1.0-dev.1-ghi.  
**Package SHA-256:** `d9bf010a62bf1af423e0ef0456df478451db417c7594e57a9a3d4712153b9ea6`  
**HTML SHA-256:** `eb8f471da86ce01f937c8f43e7faf28232f134d5bc3ed09a90a1b1e22a065687`  
**Package size:** 212,583 bytes.  
**Origin:** OpenCode isolated build, 2026-12-23.  
**Repository impact:** none; the ZIP is a separately distributed test artifact and does not represent a source commit or merged integration branch.

## Package contents and integrity

The ZIP contains 14 entries: 13 payload files plus `SHA256SUMS.txt`. The two HTML files (`index.html` and `HIGTS-V3.1.0-dev.1-ghi.html`) are byte-identical.

The 13 entries in `SHA256SUMS.txt` were independently recomputed against the uploaded archive in this review: **13/13 match**. The ZIP SHA-256 also matches the value supplied with the delivery.

## Automated evidence reported by OpenCode

- 35/35 commands from `tests/run-all.sh` were executed individually and conformed. The expected red reference test against V2.1 (4 failures out of 8) is counted as conforming behavior, not as a passing test.
- 848 numbered assertions/checks plus 12 counter-audit conformities were reported green.
- MIDI validation: 4/4 generated example files passed structural validation.
- Browser suites: HIGTS 22/22; simulated Web MIDI 44/44; V3 browser 39/39; Synth5 browser 19/19.
- Build reproducibility was reported byte-identical for `index.html`, `dist/artifact-fragment.html` and `dist/gts3-engine.js`.
- Node and PowerShell servers were reportedly tested from the extracted package.

These are delivery-reported test results. The archive/hash checks above were independently verified here; the full source test suite and build were not rerun from this documentation-only repository review.

## Not established

No real listening, physical audio-device test, real Web MIDI port, Ableton Live 12 session, physical MIDI hardware test, or GUI double-click test was performed during the automated build session. The 44/44 Web MIDI suite uses fake ports. RMS checks establish signal presence, not sound quality.

Human protocol remains required: startup, CORE/audio, GHI listening comparison (all four behaviors), save/load, MIDI export/import, real Web MIDI, DAW and hardware, then experimental synth listening.

## Packaging issue found during review

The Windows launcher chooses a free port starting at 8080. When Node.js is present, it invokes `node serve.js` but does not pass the selected `PORT` environment variable. `serve.js` defaults to port 8080. Therefore, if 8080 is occupied and the launcher selects (for example) 8081, the browser is directed to 8081 while the Node server still binds to 8080. The PowerShell fallback receives the selected port explicitly and does not have this mismatch.

**Impact:** conditional launcher failure when port 8080 is occupied and Node.js is installed.  
**Disposition:** fix in a new numbered test build; do not silently modify TEST BUILD 1. Retest the full launcher path with 8080 deliberately occupied.

The Node server's startup message also mentions `/dev.html`, although this package launches `/index.html`. This is a misleading message, not the port-binding defect.

## Documentation caveat

`docs/29-CONTRE-AUDIT-HIGTS.md` is explicitly an audit of **dev.0**. It should not be cited as if it were a fresh independent audit of the exact dev.1 HTML in this package. The package's dev.1 claims and test results must be tied to their own exact source/test evidence.

## Next gate

1. Correct the launcher in TEST BUILD 2 and verify occupied-port behavior.
2. Run human tests A–D and record the results against the HTML SHA above.
3. Run real Web MIDI / Ableton / hardware tests separately; do not infer them from simulated tests.
4. Only then decide whether TEST BUILD 1's musical behavior and sound are acceptable for continued development.
