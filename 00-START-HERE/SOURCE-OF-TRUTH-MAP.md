# HI-GTS — Source-of-truth map

**Reviewed:** 2026-12-24  
**Default branch:** main at 69ef215d1bc72fcda668857e08f9f26c2cfe8047  
**Current integrated test candidate:** integration/higts-dev3-ghi at 3221f2a6f39712ae3b6ab8d013f8777765ec0b20

This document prevents contributors from confusing preserved snapshots, the active integration experiment, experimental GHI work and future product specifications.

## 1. Repository truth in one minute

| Item | Exact location / ref | Meaning |
|---|---|---|
| Default branch | main @ 69ef215d1bc72fcda668857e08f9f26c2cfe8047 | Documentation, archives and coordination baseline. No runnable dev.4 workbench is present on this branch. |
| Integrated app candidate | integration/higts-dev3-ghi @ 3221f2a6f39712ae3b6ab8d013f8777765ec0b20 | Experimental combined workbench at workbench/higts-dev4/; CI green on the recorded runs. Not promoted or released. |
| GTS CORE source origin | Preserved GTS V3 dev.3 package under GTS psykatrie groove lab/ | Origin for the V3 CORE/MIDI/transport and browser synth modules used by the workbench. |
| GHI source origin | Preserved HIGTS V3.1 dev.1 package under GTS psykatrie groove lab/ | Historical origin for GHI mathematics, adapter, settings and UI. |
| GHI factory prototype | PR #12, feat/ghi-filter-factory-prototype @ ceb34c9bfab4876b83e70be9706fcaf32cb3e0b4 | Experimental per-instance factory/contract work. Not merged. |
| Independent architecture review | PR #13, architecture/ghi-independent-review-2026-12-24 @ 99a78935b15fc94e295ea452297dfccd36b921c5 | Static review of PR #12; PASS WITH CONDITIONS for the isolated factory, NOT READY for production multi-instance/plugin claims. |
| Synth specifications | PR #15 and PR #16 | Documentation proposals only; no synth/mixer runtime implementation is implied. |

## 2. The integrated workbench

The combined candidate is in:

    workbench/higts-dev4/
      README.md
      INTEGRATION-STATUS.md
      SOURCE-PROVENANCE.md
      build.js
      serve.js
      src/
      tests/
      dist/                 # generated outputs
      index.html            # generated standalone output

Its documented composition is:

- GTS V3 dev.3: CORE, MIDI, transport and browser Web Audio synth.
- HIGTS dev.1: GHI mathematical core, adapter, optional settings, UI and GHI integration tests.
- dev.1 pure-DSP synth5 is **not** the browser synth in this workbench; it remains a separate historical DSP candidate.
- build.js builds index.html, dist/artifact-fragment.html and dist/gts3-engine.js.
- SOURCE-PROVENANCE.md records Git blob IDs for source origins and workbench-specific patches. Git blob IDs are SHA-1 object identifiers; do not compare them directly with local SHA-256 file digests.

The original dev.2, dev.3, dev.0 and dev.1 packages remain under the historical package folder. They are provenance references, not places to make current development edits.

## 3. Current candidate branch and merge risk

The integration branch has **25 commits ahead and 24 behind** current main. This is a diverged history, not a simple fast-forward. PR #2 was opened against an earlier main base. Its current head is the integration candidate.

Consequences:

- Do not merge PR #2 directly into main merely because CI is green.
- Do not rebase or force-push the shared integration branch as a cleanup shortcut.
- First define a source-convergence strategy, inspect the merge-base and preserve the historical packages.
- Any proposed rebase or source-tree migration must happen on a new branch and be reviewed against the exact SHAs.

The latest inspected candidate CI runs are [51469481988](https://github.com/NanoPsykatrie/HI-GTS/actions/runs/51469481988) and [51469488247](https://github.com/NanoPsykatrie/HI-GTS/actions/runs/51469488247). They both passed the full configured suite. This is automated validation of the tested commit/environment, not release approval.

## 4. GHI prototype status

PR #12 publishes:

- src/v3/ghi-filter.js — isolated factory prototype;
- a reduced legacy adapter;
- tests/ghi/test-ghi-contract.js — 23 contract tests;
- build/test-loader updates and a prototype design note.

Its full CI run [51471834216](https://github.com/NanoPsykatrie/HI-GTS/actions/runs/51471834216) passed, including 23/23 contract tests.

PR #13's static review found that the factory itself is usefully isolated, but the wider application still has global/singleton coupling:

- the legacy adapter installs a global tick filter and uses global fault handling;
- the portable bundle still includes the legacy adapter;
- UI and serialization still consume GTS3.ghi;
- GHI math/runtime cache ownership, explicit context and multi-instance lifecycle need further separation;
- double-registration/double-application and plugin lifecycle need explicit contracts.

PR #13 did not execute new tests. Its verdict is **PASS WITH CONDITIONS** for the isolated factory prototype and **NOT READY** for a production multi-instance/plugin claim. Keep PR #12 experimental until the review findings are resolved and independently verified.

## 5. Historical CORE and GHI references

### CORE

- The GTS V2.2 candidate and its compatibility reports are preserved in the historical package and inventory records.
- V2.2 remains a compatibility candidate/reference, not yet the single promoted active source tree.
- The V3 dev.3 package is the preserved origin for the V3 modules used in dev.4.
- The current combined workbench has adapted core3.js to provide the GHI seam; it is not an untouched dev.3 copy. Consult its SOURCE-PROVENANCE.md.

### GHI

- HIGTS dev.1 is the preserved reference for the GHI mathematical core.
- The geometry sandbox GTS-GHI-geometrie-harmonique.html is a separate educational/prototype artifact.
- The dev.4 adapter and UI integration are workbench-specific and remain experimental.
- GHI OFF compatibility, single application path and instance isolation remain acceptance gates.

## 6. Documentation proposals and implementation queue

- [PR #15](https://github.com/NanoPsykatrie/HI-GTS/pull/15): bass/bassline/Acid distinctions, style engines and kick/bass relationships. Documentation proposal.
- [PR #16](https://github.com/NanoPsykatrie/HI-GTS/pull/16): eight-plus synth roles, dynamic tracks, drumkit architecture, modulation, mixer and DSP reference stack. Documentation proposal.
- [Issue #17](https://github.com/NanoPsykatrie/HI-GTS/issues/17): GTS Synth implementation task.
- [Issue #18](https://github.com/NanoPsykatrie/HI-GTS/issues/18): Acid cutoff also affects Lead in the archived dev.1 enhanced-synth snapshot. The archived source was inspected; byte identity with the user's local file was not established. No runtime fix is included.
- [Issue #19](https://github.com/NanoPsykatrie/HI-GTS/issues/19): owner decision required for project licensing.

## 7. Change-control rules

1. Preserve all historical packages and their checksums.
2. Make changes on dedicated branches; no direct commits to main.
3. Every source hand-off states exact base/head SHAs, file paths, commands, results and limits.
4. Keep documentation-only, prototype and runtime implementation PRs clearly separated.
5. Keep test, listening, DAW, hardware and performance evidence distinct.
6. Do not merge or promote a baseline without explicit project-owner approval.
