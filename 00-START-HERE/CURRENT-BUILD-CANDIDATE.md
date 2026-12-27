# HI-GTS — Current build candidate

**Record date:** 2026-12-27  
**Designation:** current controlled-test candidate only  
**Release status:** NOT A RELEASE  
**Baseline status:** NOT PROMOTED  
**Merge status:** PRs remain Draft/open

## Single designated source entry

- Repository: `NanoPsykatrie/HI-GTS`
- Candidate branch: `fix/dual-acid-grid-sync-evo-lock-2026-12-27`
- Candidate head: `14ad8871b75ff3642a0f3d9e838fd66e7bc057e4`
- PR: #75 — Dual Acid grid→V3 pattern sync + Evolution lock UI
- Required parent stack: PR #74, branch `fix/dual-acid-raf-invalidation-2026-12-27`, head `04a200f3d8a63231965afa401e48de31aaa210c2`
- Preview foundation: branch `fix/preview-controls-routing-2026-12-27`, SHA `10465554fe23c3d3f9fb63769dd72c542aaf3961` (PR #74 base)
- Full stack: preview `10465554` → PR #74 `04a200f3` → PR #75 `14ad8871`
- Workbench path: `workbench/higts-dev4/`
- Browser entry: `workbench/higts-dev4/index.html` (generated output; rebuild before use)
- Workbench instructions: `workbench/higts-dev4/README.md`

This designation answers “which source should I check out to test the current Dual Acid work?” It does not declare the branch stable, release-ready, or the new V2.2 baseline. The repository-facing documentation anchor is proposed in Draft PR #76; until that PR is approved and merged, a fresh clone of `main` will not contain this entry-point document or its README link. No merge is performed here. No immutable Git tag has been created; use the full SHA below as the exact checkout reference.

## Clean checkout and launch

From a clean checkout of the candidate branch, in a terminal:

```sh
cd workbench/higts-dev4
node build.js
node serve.js
```

Open the local address printed by `serve.js` in Chrome or Edge. Requirements and full test commands are documented in the workbench README. Run the full suite from this directory where Bash is available:

```sh
bash tests/run-all.sh
```

Always record the exact `git rev-parse HEAD`, build output, browser version and test output. Do not test a stale generated `index.html` without rebuilding.

## Evidence at designation

### PR #74 — parent dependency

- Exact head: `04a200f3d8a63231965afa401e48de31aaa210c2`.
- GitHub Actions run #143 / ID `52175980884`.
- Targeted browser Dual Acid suite: **13/13 passed**, including stale RAF write invalidation after restore/reused instance ID.
- Overall workflow: **FAIL**, one `v2-intact` failure for `src/ui2.js` marker guard.
- The same `ui2.js` blob SHA was observed on PR #74 base and head; this established that #74 did not introduce the changed line, not that the guard failure is acceptable.

### PR #75 — current candidate head

- Exact head: `14ad8871b75ff3642a0f3d9e838fd66e7bc057e4`.
- PR reports grid-to-V3 synchronization for pairs with `linkGrid=true`; unlinked pairs are intended to retain independent V3 patterns.
- PR reports Evolution lock UI clarification without removing the existing lock behavior.
- Local report in PR: 2 complete suite runs green; a third was interrupted; recorded aggregate `bash tests/run-all.sh` result **53 passed / 1 failed**, the same `v2-intact` `ui2.js` marker guard, also reproduced on parent base `04a200f`.
- GitHub Actions **run #144**, ID `52178239713`, was subsequently found on the exact candidate SHA (event `push`; run is associated with PR #75). Overall workflow: **FAIL**, one `v2-intact` failure in `src/ui2.js` (one unmarked added/modified line).
- The same run executed Playwright + Chromium. `v3-browser-dual-acid` passed **13/13** and the new `v3-browser-dual-grid` suite passed. All other listed suites passed; the sole reported suite failure was the V2 marker guard. Standalone artifact upload was skipped due to the failure.
- Run environment: Node 22.24.0, Python 3.13.18, Chromium 161.0.8219.4 (Playwright v1260), Ubuntu 26.04.1.
- The earlier local report (53 passed / 1 failed) is superseded as the primary evidence by this exact-SHA CI run. Keep it as a reported local result only.
- The branch regenerates `index.html`/dist via commit `2e59c18`; clean rebuild is required.

## Known limitations and non-claims

- PR #75 report says Dual Acid V3 plays the base pattern during Evolution while V2/MIDI plays the evolved pattern. This mismatch remains unresolved and requires a product decision.
- Existing pairs are not automatically linked unless the user enables the “Patterns liés à la grille Acid” option.
- MIDI Instrument mode needs physical MIDI testing.
- Browser tests validate scheduled events in headless Chromium; they are not audio listening or hardware tests.
- No audio measurement/listening, latency/CPU benchmark, Ableton/DAW test, physical MIDI test, or native plugin validation is claimed.
- The inherited `ui2.js` guard remains blocking; do not edit markers or weaken the guard merely to turn CI green. First compare the candidate/base against the exact V2.2 reference contract used by the test.

## Required gates before accepting this candidate

1. Obtain and inspect GitHub Actions for exact PR #75 head.
2. Resolve the `ui2.js` V2 marker guard against the intended V2.2 baseline without hiding real changes.
3. Reproduce linked and unlinked grid edits (Note +/−, Mut, Gen, Morph, Undo/Redo) and confirm V3 pattern + scheduled-event propagation.
4. Verify two independent Acid engines and parameters.
5. Save/reload the project and verify patterns and link state.
6. Decide and test the Evolution/Dual Acid base-vs-evolved pattern behavior.
7. Perform user browser/studio testing; record audio listening and physical MIDI separately.
8. Only after these gates, consider a release candidate or baseline proposal. Nano retains merge and promotion authority.

## Related records

- [Project status](../PROJECT-STATUS.md)
- [Work queue](WORK-QUEUE.md)
- [PR #74](https://github.com/NanoPsykatrie/HI-GTS/pull/74)
- [PR #75](https://github.com/NanoPsykatrie/HI-GTS/pull/75)
- [Documentation entry-point PR #76](https://github.com/NanoPsykatrie/HI-GTS/pull/76)
