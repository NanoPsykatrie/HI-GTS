# HI-GTS — Evidence register and CI traceability

**Document type:** quality policy + historical evidence transcription  
**Source report:** Claude, “#32 — Audit de traçabilité des preuves et de la CI”, supplied by the project owner in this conversation.  
**Reported observation window:** 2026-12-24, approximately 19:15–19:50 UTC (Claude's environment).  
**This document is not a live PR dashboard.** It preserves the report's evidence model and findings while explicitly separating historical observations from current project state.

## 1. Purpose

This register prevents a test count, a green workflow, a collaborator report, or a successful build from being promoted into a stronger claim than the evidence supports.

Every material validation claim must be traceable to:
- exact repository and source commit SHA (full SHA preferred);
- exact command or workflow/job identity;
- toolchain/runtime/browser versions;
- result and date;
- evidence class;
- scope and explicit non-claims.

A result on one SHA does not validate another SHA. A test count reported by an AI or collaborator is not a CI result until its logs or local reproduction are independently available.

## 2. Evidence vocabulary

| Label | Meaning | Permitted wording |
|---|---|---|
| **CI-V** | GitHub API confirms a workflow run, exact tested SHA and conclusion. This alone does not establish per-suite counts when logs are unavailable. | “Workflow X succeeded on SHA Y.” |
| **LOC-R** | Test was locally reproduced on the exact SHA, with command and environment recorded. | “Locally reproduced: N/N on SHA Y using command Z.” |
| **RAPP** | Result reported by a collaborator, human or AI, but not independently reproduced from the identified artifact/SHA. | “Reported by …; not independently reproduced.” |
| **NV** | Not verifiable from available artifacts, logs or reproducible source. | “Not verified.” |
| **CONTR** | Claim is contradicted by committed source, test invocation, artifact identity or other stronger evidence. | “Contradicted as committed; see reproduction.” |

Additional validation dimensions must not be collapsed into the five labels above:
- **unit-tested**
- **integration-tested**
- **browser-tested**
- **audio-render-tested**
- **listened / human-reviewed**
- **hardware-validated**
- **DAW/host-validated**
- **performance-measured**
- **long-run/stress-tested**

“Simulated” must be stated explicitly for simulated MIDI ports, fake Web Audio contexts, mocked devices or other substitutes.

## 3. Historical evidence snapshot from report #32

The following is a transcription and classification of the claims in report #32. It is not a fresh reproduction by this document's author. Full commit SHAs should be recovered from GitHub before using abbreviated SHAs in a release or acceptance decision.

| ID | Area | Reported result | Source identity | Evidence classification in report | Scope / limitation |
|---|---|---|---|---|---|
| E1 | V2 core integrity | 11/11 | `f07fcfb`, `3221f2a`, `ceb34c9`; `node build.js && node tests/v3/test-v2-intact.js` | CI-V + LOC-R | Hash equality of V2.2 only; not GHI-ON runtime behavior. |
| E2 | GHI | 67/67 | Same three workbench SHAs; `node tests/ghi/test-ghi.js` | CI-V + LOC-R | Author-written tests; some thresholds calibrated against expected results; no musical judgment. |
| E3 | GHI dev.1 archive | 68/68 | `main@69ef215`, historical dev.1 archive | LOC-R; CI-V only for overall run conclusion | Different test set from E2; 68 and 67 are not directly comparable. |
| E4 | GHI factory contract | 23/23 | `ceb34c9`; `node tests/ghi/test-ghi-contract.js` | LOC-R; CI-V for run conclusion | Four styles × four seeds × 64 bars; limited scenario matrix. |
| E5 | GHI browser analyzer | 25/25 | `f07fcfb`, `3221f2a`, `ceb34c9`; build + Playwright browser test | CI-V + LOC-R | Chromium headless signal analysis only; no sound-quality, latency, CPU, Safari/Firefox/iOS claim. |
| E6 | Combined suite | “35 OK / 0 failure” | `ceb34c9`; `bash tests/run-all.sh` | Partial LOC-R + CI-V | One-pass execution was interrupted at 290 seconds; four browser suites rerun separately. Not a complete single-pass local reproduction. |
| E7 | Reference suite | Several counts including 68/68, synth and browser tests | `41322b5`; PR #1 reference workflow | LOC-R for archive; CI-V for overall run | Exact per-suite counts not available from public CI logs; workflow existed only on PR #1 branch, not main. |
| E8 | TESTBUILD-1 / dev.3 | 35/35 commands; HIGTS 22/22; Web MIDI 44/44; browser 39/39; Synth5 19/19 | External ZIP/HTML hashes `d9bf010a…`, `eb8f471d…` | RAPP; selected partial cross-checks only | External ZIP not in repository; MIDI ports simulated; no physical MIDI proof. |
| E9 | Synth engine prototype | 34/34 | `main@69ef215`; `03-SYNTH/prototypes/tests/test-synth-engine-v2.js` | CONTR as committed; LOC-R after temporary filename correction | Test imports `synth-engine.js`, but committed file is `synth-engine-v2.js`; author also wrote the test; no listening/host validation. |
| E10 | Synth validation limits | No published sound, latency, CPU, stability or hardware validation | `main/PROJECT-STATUS` | Consistent with report inspection | No positive product-readiness claim follows. |
| E11 | Musical validation | No published results found | PR #15/#22 documentation | NV | Specifications and audits are not musical validation. |
| E12 | Historical CI failures | Nine cited run IDs matched SHA and conclusion | Historical PR #7 documentation and public API | CI-V | Only the cited run identities/conclusions are verified. |
| E13 | GHI deep equivalence / event metrics | 32,768 ticks; 82,616 events; 0 whitelist violations | Earlier collaborator report, later matching PR #12 test | RAPP → LOC-R on later published test | Later reproduction does not retroactively make the original unpublished observation independently verifiable. |
| E14 | GHI reproduction | Grok reported 67/67 | Collaborator report, later independently reproduced in E2 | RAPP → LOC-R | Preserve original attribution and subsequent reproduction separately. |

### Important qualification on report #32 chronology

The report header states an observation window on **2026-12-24**. However, its appended PR inventory includes PRs #44–#57, which belong to later project activity recorded on 2026-12-25/26. Those entries cannot all have been observed during the stated 2026-12-24 window.

Therefore:
- treat the PR #1–#22 table as the report's stated historical observation, subject to normal SHA/API verification;
- treat the appended #24–#57 list as a later-added or temporally inconsistent inventory, **not** as proof that those PRs existed at the stated observation time;
- do not use that appended list as a timestamped snapshot without retrieving each PR's authoritative `created_at`, `updated_at`, base/head SHA and run metadata;
- this register intentionally does not assert that the report's entire PR inventory is temporally coherent.

## 4. CI workflow findings recorded by report #32

The report's static inspection of `.github/workflows/higts-dev4.yml` identified these design risks:

1. Path filters target `workbench/higts-dev4/**`, root `build.js`, root `tests/**` and the workflow itself. Documentation-only changes can therefore receive no runtime CI.
2. The workflow's working directory is `workbench/higts-dev4`, which the report found absent from `main`; a manual dispatch from `main` was predicted to fail. This was a source-based prediction, **not an executed dispatch**.
3. Push triggering was limited to the integration branch, not general main/experimental branches.
4. `cancel-in-progress: true` may cancel earlier runs during rapid pushes. A cancelled run is neither a pass nor a test failure.
5. Node 22, Python 3.13, `ubuntu-latest`, and an unpinned `npm install --no-save playwright` do not freeze the complete toolchain/browser.
6. The test runner could return code 0 when Playwright was unavailable and browser tests were skipped. The report says CI installs Playwright first, but non-CI invocations could still produce a misleading green exit code.
7. `reference-tests.yml` was reported as existing only on the PR #1 branch, not on `main`.

These findings are historical and must be rechecked against the workflow at the exact branch/SHA before implementation. This document does not modify or certify any workflow.

## 5. Documentation and traceability defects from report #32

| ID | Finding | Required treatment |
|---|---|---|
| D1 | PR #7 described as pending although it had merged into the integration branch, not main | Record merge destination and exact merge/head SHAs; do not imply main integration. |
| D2 | 67/67 and 68/68 presented without clear test-set distinction | Label version, test set, command and SHA separately. |
| D3 | Earlier Claude metrics appeared before corresponding public test code was available | Preserve as RAPP at the time; link the later LOC-R reproduction without rewriting history. |
| D4 | Synth test's require path did not match committed filename | Correct the test/import or filename in a dedicated change, then run on the resulting SHA. |
| D5 | TESTBUILD-1 counts depended on an external ZIP | Keep RAPP unless exact artifact is available and hash-verified. |
| D6 | Reference workflow cited although absent from main | State branch scope explicitly. |
| D7 | Blob IDs and SHA-256 artifact hashes were mixed in provenance docs | Label Git object type and checksum algorithm/type explicitly. |
| D8 | Cross-branch document links referred to files absent from the PR's own tree | State the exact branch/SHA containing the referenced file. |
| D9 | Generated or runtime-created test directories were not distinguished from committed files | Mark as generated-at-run or commit the required fixtures. |
| D10 | PR #20 was not draft despite draft-first project policy | Reconcile metadata with the policy; do not silently infer draft state. |
| D11 | PR inventory omitted later PRs | Maintain a live PR map separately from immutable historical snapshots. |
| D12 | Browser tests could be skipped with success exit status outside CI | Add strict CI/release mode that fails on skipped required browser suites. |
| D13 | “Stable” wording exceeded available evidence | Use “candidate” until listening, hardware, host, performance and long-run gates appropriate to the claim pass. |

## 6. Required evidence record for every future validation

Use this template in reports, PR descriptions and release records:

| Field | Required value |
|---|---|
| Evidence ID | Stable unique identifier, e.g. `EV-2026-12-26-001` |
| Component / scope | CORE, GHI, SYNTH, DrumKit, mixer, MIDI, persistence, plugin, etc. |
| Repository | `owner/repo` |
| Branch / PR | Exact branch and PR number, or “local detached checkout” |
| Source SHA | Full 40-character commit SHA |
| Artifact identity | SHA-256 for generated ZIP/HTML/binary, where applicable |
| Command | Exact shell command and working directory |
| Workflow | Workflow filename, run ID, event type and conclusion, if CI |
| Environment | OS, architecture, Node, Python, compiler, dependency versions |
| Browser / host | Exact browser and version, DAW/host and version, if applicable |
| Result | Counts, exit code, failures, skips, duration |
| Evidence class | CI-V / LOC-R / RAPP / NV / CONTR |
| Validation dimension | Unit / integration / browser / audio / listening / hardware / host / performance / stress |
| Limitations | What the result does not demonstrate |
| Reproducer | Person/tool that ran it; independent or author-authored |
| Date | UTC timestamp |

A missing SHA, command, or artifact identity must be stated as missing; never inferred from a nearby branch name or later commit.

## 7. CI and test-runner acceptance requirements

These are requirements for a future, separately reviewed workflow change; they are **not implemented by this documentation PR**.

- Pin Node, Python, Playwright and browser installation to explicit versions; use lockfiles where applicable.
- Print and archive `git rev-parse HEAD`, `git status --short`, runtime versions, browser version, exact commands and per-suite summaries.
- Produce a machine-readable `evidence.json` artifact containing source SHA, workflow/run identity, environment, commands, suite results, skips and exit status.
- In CI/release mode, missing Playwright or skipped required browser tests must produce a non-zero exit.
- Distinguish intentional local lightweight mode from required CI/release mode.
- Make manual dispatch accept an explicit branch/ref and SHA, verify the checked-out SHA, and fail clearly if the requested ref cannot be resolved.
- Separate documentation validation from runtime integration CI. A documentation-only PR may run link, path, SHA-reference and evidence-schema checks, but that is not runtime validation.
- Preserve cancelled, skipped, timed-out and unavailable runs as distinct states; none may be described as a pass.
- Keep CI workflows branch-aware: do not assume a workbench directory exists on `main` if it only exists on an integration branch.

## 8. Validation ladder — never overstate readiness

| Level | Evidence required | Does not automatically prove |
|---|---|---|
| L0 — Static/source review | Exact SHA, inspected source and documented findings | Runtime behavior |
| L1 — Unit | Reproducible unit tests | Cross-module integration |
| L2 — Integration | Real modules connected and tested on exact SHA | Browser/host behavior |
| L3 — Browser | Exact browser/version, real browser APIs where claimed | Physical audio hardware or DAW compatibility |
| L4 — Audio render | Captured output, reproducible render path and objective analysis | Musical quality or listener satisfaction |
| L5 — Listening | Human listening protocol, source/build identity and documented observations | Hardware/MIDI/DAW reliability |
| L6 — Hardware / host | Named physical devices, OS/driver/host versions, routing and test procedure | Unmeasured performance or long-run stability |
| L7 — Performance / stress | Repeatable CPU, memory, latency, dropout and long-duration measurements on target configurations | Universal performance on other systems |

A product claim must name the level actually achieved. For example, “browser-tested” must not become “audio validated”; “MIDI simulated” must not become “hardware MIDI tested”; “tests green” must not become “musically validated”.

## 9. Current-state refresh policy

This file is a durable method and historical record, not a live status page. Before any merge, release or baseline decision:
1. retrieve current PR state, base/head branch and full SHAs from GitHub;
2. inspect the exact head commit and its ancestry/dependencies;
3. retrieve CI runs for that exact SHA and distinguish success/failure/cancelled/skipped;
4. reproduce critical tests locally where feasible;
5. record later results as new entries; do not rewrite historical RAPP into LOC-R retroactively;
6. update the project status and PR map only from current API/source evidence.

No merge, rebase, force-push, runtime modification or baseline promotion is authorized by this register.
