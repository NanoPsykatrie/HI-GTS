# ARCHIVES — Historical material

This area is the navigation point for preserved historical versions, experiments, audits, reports, exports and snapshots.

The original packages currently remain in `GTS psykatrie groove lab/` to avoid breaking relative paths, build scripts and self-contained deliveries. They are not deleted or flattened during this organization pass.

## Preserved families
- GTS V2.x and its compatibility / test / validation reports.
- GTS V3 dev.2-synth-exp and dev.3 snapshots.
- HI-GTS dev.0 and dev.1 snapshots.
- GHI standalone geometry experiments.
- OpenCode passport / modular migration prototype.
- MIDI presets, JSON projects, WAV demos, ZIP deliveries and audit documents.

## Repository analysis
[Source comparison — 2026-12-23](SOURCE-COMPARISON-2026-12-23.md) records exact Git blob comparisons, changed-file counts, key source fingerprints, the passport prototype blockers and the proposed integration path. This is a static inventory, not a fresh test run.

## Reproduced CI evidence
[CI baseline — 2026-12-23](CI-BASELINE-2026-12-23.md) records independent GitHub Actions reruns of the original dev.3 and HIGTS dev.1 package suites. It does not cover the separate dev.4 integration workbench.

## Archive policy
- Never delete a version only because files have identical hashes.
- Preserve original ZIP packages and their checksums.
- Label each snapshot with origin, date, purpose, test evidence and known limitations where available.
- Promote a component from archive to active only through a documented decision.
