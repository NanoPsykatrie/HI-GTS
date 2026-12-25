# HI-GTS — Generative Tekno Sequencer

This repository gathers the GTS / HI-GTS project: sequencer engine, harmonic intelligence, audio/DSP experiments, plugin/standalone architecture, historical versions and collaborator contributions.

## Start here

**New collaborators: read [00-START-HERE](00-START-HERE/README.md) first.**

| Area | Purpose | Entry point |
|---|---|---|
| CORE | Stable GTS sequencing engine and musical generation | [01-CORE](01-CORE/README.md) |
| HI-GTS | GHI harmonic-intelligence layer | [02-HI-GTS](02-HI-GTS/README.md) |
| SYNTH | Audio engine, synthesis and DSP | [03-SYNTH](03-SYNTH/README.md) |
| PLUGIN | VST3 / standalone architecture and host integration | [04-PLUGIN](04-PLUGIN/README.md) |
| ARCHIVES | Historical snapshots, reports, experiments and exports | [90-ARCHIVES](90-ARCHIVES/README.md) |

## Working together

- [Contribution guide](CONTRIBUTING.md)
- [Project status and confidence](PROJECT-STATUS.md)
- [Architecture decision log](DECISIONS.md)
- [Pull request template](.github/PULL_REQUEST_TEMPLATE.md)

## Important project status

The folders above establish a shared navigation and collaboration structure. They do **not** imply that every component is production-ready or that a canonical source tree has already been selected.

Current cautious assessment:
- **CORE:** GTS V2.2 is a candidate baseline; reproduce its tests and compatibility before freezing it as canonical. On isolated branches (not merged), the workbench also contains a unit-tested additive V3 event pipeline; live/export consumers still use the legacy path.
- **HI-GTS:** GHI prototypes and dev.0/dev.1 integration snapshots exist; canonical integration needs to be selected and verified. On branch `core/ghi-filter-2026-12-23` (not merged), the workbench adds an independent per-instance filter factory and a compatibility adapter; the factory is unit/integration tested in Node VM without DOM, while the legacy `tickEvents` compatibility gateway remains for un-migrated consumers. Listening, Live 12 and real hardware are not validated.
- **SYNTH:** experimental DSP work exists; code correctness, real-time performance and listening validation remain necessary.
- **PLUGIN:** architecture/specification work exists; a working native VST3/AU build is not established by this repository map.
- **ARCHIVES:** historical packages and user project data are preserved.

## Repository organization policy

Original self-contained version packages currently remain under `GTS psykatrie groove lab/`. They are not flattened or moved yet because their relative paths, build scripts, examples and test harnesses must first be mapped. The new component folders provide clear entry points while that dependency-aware migration is prepared.

A backup of the repository state before the initial cleanup is available in branch:
`backup/pre-cleanup-2026-12-23`.

## Quality and evidence

Use precise evidence labels: proposed, implemented, unit-tested, integration-tested, browser-tested, listened, hardware-validated, simulated. A report written by an AI agent is not automatically a reproduced test result.

Never commit credentials or private data. Work on feature branches and submit focused pull requests.
