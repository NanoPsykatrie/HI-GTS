# HI-GTS — Collaboration work queue

**Last reconciled:** 2026-12-24  
**Purpose:** one shared hand-off point for the project owner, ChatGPT, Claude, OpenCode and Grok.  
**Authority:** the project owner owns musical direction, acceptance, merges and release decisions.

## 1. Collaboration roles

| Collaborator | Responsibility | Boundary |
|---|---|---|
| Project owner | Musical direction, priority, real-world validation and final acceptance | Owns merge and release authority |
| ChatGPT | Architecture, repository organization, cross-review and QA coordination | No overwrite of concurrent work; no merge without owner approval |
| Claude | Primary implementation/integration on assigned tasks | Dedicated branch; exact SHA, diff, tests and limitations required |
| OpenCode | Assigned implementation and test execution | Dedicated branch; preserve other agents' work; no merge |
| Grok | Independent adversarial audit | Read-only; audit exact SHAs and attempt to falsify claims |

## 2. Current baseline and immediate priorities

### Priority 0 — Make the source tree reproducible and converge safely

| Item | Current state | Next action |
|---|---|---|
| main | Documentation/archive baseline @ 69ef215d1bc72fcda668857e08f9f26c2cfe8047 | Keep navigation/status/license information current. |
| Integrated workbench | integration/higts-dev3-ghi @ 3221f2a6f39712ae3b6ab8d013f8777765ec0b20 | Preserve it; do not directly merge or rebase the shared branch. |
| Source convergence | Integration branch is 25 commits ahead and 24 behind main | Prepare a separate convergence plan/branch and review file-level conflicts before any promotion. |
| Reproduction | Latest configured CI runs pass | Ask a clean independent checkout to reproduce the pinned commit using the setup guide. |

### Priority 1 — CORE/GHI hardening

| Item | Current state | Required next result |
|---|---|---|
| DEV.4 candidate | Full configured CI passed on the recorded head | Complete independent review against exact SHA; keep listening, DAW and hardware validation separate. |
| PR #12 GHI factory | Prototype published; 23/23 contract tests and full configured CI passed on its exact head | Resolve the findings in PR #13: pure config/schema service, explicit versioned FilterContext, instance-owned runtime/cache, lifecycle/dispose, anti-double-application, UI/serializer decoupling and separate portable/legacy builds. |
| PR #13 independent review | Static review; PASS WITH CONDITIONS for isolated factory, NOT READY for production multi-instance/plugin claims | Re-audit the exact resulting commits and rerun tests. The PR #13 review itself did not execute tests. |
| PR #4 Event Pipeline | Lab prototype; not accepted as production path | Keep isolated until mutation/rollback, invalid output, failure, context, duplicate registration, stateful CORE/evolution, seek and single-GHI-pass contracts are proven. |
| PR #5 browser audio diagnostic | Diagnostic-only | Preserve its findings; do not treat signal detection as audio-quality validation. |

### Priority 2 — SYNTH, MIDI instrument and mixer

- [PR #16](https://github.com/NanoPsykatrie/HI-GTS/pull/16) contains the synth/kit/modulation/mixer/DSP reference specifications. It is documentation-only.
- [Issue #17](https://github.com/NanoPsykatrie/HI-GTS/issues/17) is the implementation task. Begin with a read-only audit of existing dev.3 and DSP prototypes; report exact source origins and a minimal integration plan before changing runtime code.
- [PR #15](https://github.com/NanoPsykatrie/HI-GTS/pull/15) documents bass engines and style relationships. It is a proposal, not implementation.
- No new UI control should be presented as functional unless it changes real DSP/audio or is clearly marked as a prototype.

### Priority 3 — Known bug and sound validation

- [Issue #18](https://github.com/NanoPsykatrie/HI-GTS/issues/18): archived HIGTS dev.1 enhanced-synth snapshot uses one cutoff value for Acid and Lead. The user's local file was not byte-verified against the archived snapshot. Fix only on a dedicated branch, with separate Acid/Lead parameters and mode/preset regression tests.
- Listening, Ableton Live 12 and real MIDI device tests remain explicit owner-assisted acceptance gates.

### Priority 0 — Project licensing

- [Issue #19](https://github.com/NanoPsykatrie/HI-GTS/issues/19) is an owner decision. The root LICENSE file is absent. Do not import code, samples, presets, fonts or wavetables based only on public availability. Do not label the project open source until the owner selects and publishes the license.

## 3. Pull request map

Live state last checked 2026-12-24. Recheck GitHub before acting.

| PR | Subject | Current handling |
|---|---|---|
| [#1](https://github.com/NanoPsykatrie/HI-GTS/pull/1) | Component/source inventory and historical CI baseline | Documentation reference; verify against current source map when needed. |
| [#2](https://github.com/NanoPsykatrie/HI-GTS/pull/2) | DEV.3 CORE + dev.1 GHI workbench integration | Main integration candidate; latest recorded CI green, but branch diverges from main. Do not merge directly. |
| [#3](https://github.com/NanoPsykatrie/HI-GTS/pull/3) | CORE/GHI architecture audit | Documentation-only; reconcile against later PR #12/#13 findings. |
| [#4](https://github.com/NanoPsykatrie/HI-GTS/pull/4) | Event Pipeline foundation | Experimental prototype; not production-approved. |
| [#5](https://github.com/NanoPsykatrie/HI-GTS/pull/5) | Live Chromium audio diagnostics | Diagnostic-only; inspect exact logs and limits. |
| #6, #8, #9 | Documentation/archive organization | Merged into main; no runtime promotion implied. |
| [#7](https://github.com/NanoPsykatrie/HI-GTS/pull/7) | Browser audio measurement point | Merged into integration branch only; test-only correction. |
| [#10](https://github.com/NanoPsykatrie/HI-GTS/pull/10) | Source-of-truth map/status refresh | Draft contains useful mapping; some statements became stale after PR #12 and new CI. Reconcile before merge. |
| [#11](https://github.com/NanoPsykatrie/HI-GTS/pull/11) | Post-PR #7 status refresh | Draft contains useful evidence; GHI publication/status references need updating. |
| [#12](https://github.com/NanoPsykatrie/HI-GTS/pull/12) | GHI filter factory + contract tests | Experimental; CI green on exact head; independent review conditions remain. |
| [#13](https://github.com/NanoPsykatrie/HI-GTS/pull/13) | Independent GHI architecture review | Static read-only review; conditions must be addressed. |
| [#14](https://github.com/NanoPsykatrie/HI-GTS/pull/14) | GHI multi-instance/plugin roadmap | Documentation proposal based on integration branch. |
| [#15](https://github.com/NanoPsykatrie/HI-GTS/pull/15) | Bass engines and style relationships | Documentation proposal. |
| [#16](https://github.com/NanoPsykatrie/HI-GTS/pull/16) | GTS Synth roles, kits, modulation and mixer | Documentation proposal. |

## 4. Mandatory implementation hand-off

Every code PR must state:

1. Component and precise problem solved.
2. Branch, base SHA and head SHA.
3. Exact source paths and why each changed.
4. Build command and tool versions.
5. Exact test commands and raw results (passed, failed, skipped, not run).
6. CI run IDs matched to the head SHA.
7. Compatibility impact: V2, MIDI, timing, serialization, GHI OFF, presets and browser behavior as relevant.
8. Listening, DAW and hardware validation separately.
9. Known limitations, rollback and follow-up issues.

An AI-generated summary or test count is not enough without reproducible evidence.

## 5. Mandatory CORE/GHI acceptance gates

- GHI factory instances have isolated configuration, runtime/cache, fault state and lifecycle.
- Importing a portable CORE/GHI bundle has no hidden global tickEvents patch, global onFault replacement or UI singleton.
- UI and project serialization do not require a hidden GTS3.ghi singleton.
- Versioned context is explicit and immutable for each batch.
- GHI OFF / amount 0 preserves raw legacy output exactly, including evolution and unknown fields.
- GHI ON changes only permitted pitch fields on eligible Acid/Lead events; timing, order, count, duration, velocity, accents, slides and drums remain unchanged.
- Duplicate filter registration/application is rejected or prevented by construction.
- A filter failure cannot corrupt the raw batch or another instance.
- The same finalized event batch is routed once to live audio, MIDI, MIDI export and offline rendering.
- Tests run against the exact reviewed SHA; final built HTML is inspected, not just isolated modules.

## 6. Repository safety

- Never commit directly to main.
- Never rewrite shared branch history or force-push.
- Never delete, flatten, rename or overwrite historical packages as a cleanup shortcut.
- Keep documentation, runtime prototypes and production implementation in distinct PRs.
- Do not merge a PR, promote a baseline or create a release without explicit project-owner approval.
