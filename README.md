# HI-GTS — Generative Tekno Sequencer

This repository gathers the GTS / HI-GTS project: sequencer engine, harmonic intelligence, audio/DSP experiments, plugin/standalone architecture, historical versions and collaborator contributions.

## Start here

**New collaborators: read [00-START-HERE](00-START-HERE/README.md) first.**

- **[Current build candidate](00-START-HERE/CURRENT-BUILD-CANDIDATE.md)** — the one currently designated dev.4 test candidate, exact SHA, launch steps and validation limits. Not a release or baseline.
- [Convergence plan](00-START-HERE/CONVERGENCE-PLAN.md) — candidate development base, source inventories and integration sequence.
- [Collaborator work queue](00-START-HERE/WORK-QUEUE.md) — narrowed active assignments, PR triage and acceptance gates.

| Area | Purpose | Entry point |
|---|---|---|
| CORE | Stable GTS sequencing engine and musical generation | [01-CORE](01-CORE/README.md) |
| HI-GTS | GHI harmonic-intelligence layer | [02-HI-GTS](02-HI-GTS/README.md) |
| SYNTH | Audio engine, synthesis and DSP | [03-SYNTH](03-SYNTH/README.md) |
| PLUGIN | VST3 / standalone architecture and host integration | [04-PLUGIN](04-PLUGIN/README.md) |
| QUALITY | Test evidence, release records and validation gates | [05-QUALITY](05-QUALITY/README.md) |
| ARCHIVES | Historical snapshots, reports, experiments and exports | [90-ARCHIVES](90-ARCHIVES/README.md) |

## Working together

- [Contribution guide](CONTRIBUTING.md)
- [Project status and confidence](PROJECT-STATUS.md)
- [Architecture decision log](DECISIONS.md)
- [Architecture contracts V1 — proposal](00-START-HERE/ARCHITECTURE-CONTRACTS-V1.md)
- [QA findings and Grok's next audit mission](90-ARCHIVES/audits/QA-AND-GROK-MISSION-2026-12-23.md)
- [Pull request template](.github/PULL_REQUEST_TEMPLATE.md)

## Current evidence snapshot (2026-12-27)

- **Current test candidate:** dev.4 workbench on PR #75 head `14ad8871b75ff3642a0f3d9e838fd66e7bc057e4`, stacked on PR #74. See the candidate record for clean-checkout build and launch steps.
- **CI status:** not green. PR #74 run #143 and exact-SHA PR #75 run #144 both failed overall on the `src/ui2.js` V2 marker guard. On PR #75 run #144, Dual Acid browser passed 13/13 and the new grid-sync browser suite passed; all other listed suites passed. Artifact upload was skipped.
- **V2.2:** preserve strictly; do not bypass the guard to manufacture a green result.
- **Dual Acid:** grid-to-V3 pattern sync is implemented on the candidate branch but remains Draft and needs exact-SHA CI, save/reload and studio validation.
- **SYNTH/audio:** no audio-quality, latency, CPU, listening or hardware validation is implied.
- **PLUGIN:** native VST3/AU build is not established.

## Repository organization policy

Original self-contained version packages remain under `GTS psykatrie groove lab/`. They are not flattened or moved until relative paths, build scripts, examples and test harnesses have been mapped. The backup branch before the initial cleanup is `backup/pre-cleanup-2026-12-23`.

## Quality and evidence

Use precise evidence labels: proposed, implemented, unit-tested, integration-tested, browser-tested, listened, hardware-validated, simulated, and reported. An AI report is not automatically a reproduced test result. Green CI does not by itself establish product readiness.

Never commit credentials or private data. Work on feature branches and submit focused pull requests. No merge or baseline promotion without explicit project-owner approval.
