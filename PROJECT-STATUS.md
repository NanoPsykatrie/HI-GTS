# HI-GTS — Project status and evidence ledger

**Last reviewed:** 2026-12-24  
**Default branch:** main @ 69ef215d1bc72fcda668857e08f9f26c2cfe8047  
**Integrated candidate:** integration/higts-dev3-ghi @ 3221f2a6f39712ae3b6ab8d013f8777765ec0b20

This is a conservative status ledger. It distinguishes what exists from what has been tested and what remains a proposal.

## Executive status

- The **main branch is not the runnable application branch**. It contains project navigation, coordination, specifications and historical material.
- The **dev.4 integrated workbench** exists on integration/higts-dev3-ghi, under workbench/higts-dev4/. It combines dev.3 CORE/MIDI/transport/browser synth with dev.1 GHI.
- The current candidate's full GitHub Actions run completed successfully with zero test failures. This is not a production release.
- The separate GHI factory prototype (PR #12) has a successful 23/23 contract suite and full configured CI, but independent review identifies remaining global coupling and integration conditions.
- There is no validated native plugin build, no established production DSP engine and no owner-approved release baseline.
- The repository root has no published LICENSE; see [LICENSING-STATUS.md](LICENSING-STATUS.md) and [issue #19](https://github.com/NanoPsykatrie/HI-GTS/issues/19).

## Component status

| Component | Current state | Evidence and limits |
|---|---|---|
| CORE | V2.2 compatibility candidate; V3 dev.3 is the source origin for the integrated workbench | The candidate passes the configured V2/V3 regression suites. A single promoted active source tree has not been selected. tickEvents() is stateful through evolution updates; do not assume it is pure. |
| HI-GTS / GHI | dev.1 GHI is integrated experimentally in the workbench; factory prototype is in PR #12 | Candidate CI and GHI contract tests pass. PR #13 static review still identifies singleton/global adapter, UI/serialization dependency and context/cache lifecycle work. |
| Event Pipeline | PR #4 prototype only | Not accepted as the production path for live audio, MIDI, export or offline rendering. |
| SYNTH | dev.3 Web Audio synth in the integration candidate; separate pure-DSP prototypes and new design specs | Experimental. No selected production engine, quality benchmark or owner listening approval is established by CI. |
| MIXER | Architecture/specification work | Full dynamic mixer/routing/FX/master implementation is not established by this status. |
| PLUGIN | Architecture/specification stage | No native VST3/AU plugin or validated plugin-host build is established. |
| ARCHIVES | Historical packages preserved | No destructive cleanup or source-tree flattening is authorized. |

## Latest automated evidence

### Integrated candidate — commit 3221f2a6f39712ae3b6ab8d013f8777765ec0b20

- [Push workflow run 51469481988](https://github.com/NanoPsykatrie/HI-GTS/actions/runs/51469481988): success.
- [Pull-request workflow run 51469488247](https://github.com/NanoPsykatrie/HI-GTS/actions/runs/51469488247): success.
- Environment observed in run logs: Node 22.24.0, Python 3.13.18, Playwright/Chromium.
- Test runner final line: “Résumé : 0 échec(s)”.
- Coverage included deterministic rebuild, V2 integrity, V3 portability/unit/compatibility/musical/transport/CC/audit/MIDI suites, GHI integration, historical regressions, Python MIDI export validation and Chromium browser suites.

### GHI factory prototype — PR #12 head ceb34c9bfab4876b83e70be9706fcaf32cb3e0b4

- [Workflow run 51471834216](https://github.com/NanoPsykatrie/HI-GTS/actions/runs/51471834216): success.
- Includes 23/23 GHI factory contract assertions and the configured full regression suite.
- This is evidence for PR #12's exact head. It is not approval to merge or proof that the production application is multi-instance/plugin-ready.

### Historical evidence

- The original dev.3 and HIGTS dev.1 package baselines are separately recorded in [the archived CI baseline report](90-ARCHIVES/CI-BASELINE-2026-12-23.md).
- PR #7 is merged into integration/higts-dev3-ghi only, not main. It corrected the browser test measurement point; it did not change synth engine code.

## Manual validation still required

The current recorded CI does not establish:

- human listening approval or musical quality;
- CPU, memory, latency, glitches or long-run stability on target user hardware;
- Ableton Live 12 routing, automation or synchronization;
- physical MIDI device behavior, clock, start/stop/continue or hardware timing;
- native plugin builds, DAW plugin discovery or host state restore.

Record each manual result with the exact build SHA, OS, DAW/browser, audio device, MIDI setup and a concise reproduction procedure.

## Open work tracked on GitHub

- [Issue #17 — GTS Synth implementation](https://github.com/NanoPsykatrie/HI-GTS/issues/17), supported by design PR #16.
- [Issue #18 — Acid/Lead cutoff coupling in archived dev.1 enhanced-synth mode](https://github.com/NanoPsykatrie/HI-GTS/issues/18). Source-level cause found in the archived snapshot; local file byte identity and a runtime fix remain unverified.
- [Issue #19 — select and publish project license](https://github.com/NanoPsykatrie/HI-GTS/issues/19).

## Release and merge policy

All open PRs remain proposals or prototypes until reviewed and explicitly accepted. Green CI is necessary evidence, not release approval. The project owner decides merges, source promotion and releases. No PR is authorized to merge by this status document.

## Evidence vocabulary

Use these labels precisely: **proposed**, **implemented**, **unit-tested**, **integration-tested**, **browser-tested**, **listened**, **hardware-validated**, **measured**, **simulated**. State the exact SHA and environment. Never turn an agent report into a reproduced test result without rerunning it.
