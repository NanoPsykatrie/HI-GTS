# ARCHIVES — preserved historical packages

The repository still contains self-contained historical packages under `GTS psykatrie groove lab/`. They are intentionally not moved during this mapping pass because their build scripts, relative paths, examples and tests may rely on the current layout.

## Key packages
- `GTS psykatrie groove lab/higts-v3.1.0-dev.1-ghi/`: experimental HIGTS dev.1 package.
- `GTS psykatrie groove lab/higts-v3.1.0-dev.0-ghi/`: earlier GHI experiment.
- `GTS psykatrie groove lab/psykatrie-groove-lab-v3.0.0-dev.2-synth-exp/`: V3 dev.2 synth experiment and test harness.
- `GTS psykatrie groove lab/psykatrie-groove-lab-v3.0.0-dev.3/`: separate dev.3 experiment.
- `GTS psykatrie groove lab/hi-gts-passport/`: modularization/passport prototype; not a production source tree.

## Preservation rules
- Do not delete duplicate-looking files without comparing content and package dependencies.
- Do not flatten nested packages or move files until build paths, HTML references, tests, ZIP contents and relative assets are checked.
- Keep original snapshots immutable; any extraction should copy selected files into a new working component and retain provenance (source path, commit, blob SHA, license).
- A package is not validated merely because its report says tests passed; record whether results were independently reproduced.

## Current status
**Inventory started; no historical package moved or deleted in this pass.**
