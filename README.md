# HI-GTS — Generative Tekno Sequencer

This repository gathers the GTS / HI-GTS project: sequencer engine, harmonic intelligence, audio/DSP experiments, plugin/standalone architecture, historical versions and collaborator contributions.

## Start here

**New collaborators: read [00-START-HERE](00-START-HERE/README.md) first.**

- [Source-of-truth map](00-START-HERE/SOURCE-OF-TRUTH-MAP.md) — preserved CORE/GHI origins, current workbench and promotion gates.
- [Convergence plan](00-START-HERE/CONVERGENCE-PLAN.md) — candidate development base, source inventories and integration sequence.
- [Collaborator work queue](00-START-HERE/WORK-QUEUE.md) — active assignments, evidence and QA gates.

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

## Current evidence snapshot (2026-12-23)

- **CORE:** V2.2 is a compatibility candidate; the exact candidate source package still needs reproduction. V3/dev.4 is experimental.
- **HI-GTS:** dev.1 preserves the GHI mathematical reference. DEV.4 integrates it with a singleton/global adapter that needs per-instance redesign.
- **DEV.4:** the combined dev.3 CORE + dev.1 GHI workbench is not promoted; its latest known integration CI run failed.
- **Event Pipeline:** PR #4 is an isolated prototype, not accepted for live/export integration.
- **SYNTH:** experimental; PR #7 corrects the browser test's signal measurement point, not audio-engine quality.
- **PLUGIN:** architecture stage; native VST3/AU build is not established.

## Repository organization policy

Original self-contained version packages remain under `GTS psykatrie groove lab/`. They are not flattened or moved until relative paths, build scripts, examples and test harnesses have been mapped. The backup branch before the initial cleanup is `backup/pre-cleanup-2026-12-23`.

## Quality and evidence

Use precise evidence labels: proposed, implemented, unit-tested, integration-tested, browser-tested, listened, hardware-validated, simulated. An AI report is not automatically a reproduced test result. Green CI does not by itself establish product readiness.

Never commit credentials or private data. Work on feature branches and submit focused pull requests. No merge or baseline promotion without explicit project-owner approval.
