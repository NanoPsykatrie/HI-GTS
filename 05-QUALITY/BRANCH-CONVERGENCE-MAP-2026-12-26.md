# HI-GTS — Branch convergence map
## Read-only repository snapshot — 2026-12-26

**Repository:** `NanoPsykatrie/HI-GTS`  
**Default branch inspected:** `main`  
**Main SHA:** `69ef215d1bc72fcda668857e08f9f26c2cfe8047`  
**Inspection:** GitHub Pull Requests API + commit compare API.  
**Scope:** map open PR bases, heads, ancestry and likely integration dependencies. No branch was rebased, merged, closed or rewritten. No code or tests were changed or run for this map.

> This is a point-in-time map. Branch refs can move. Recheck exact SHAs and compare results immediately before any integration action.

---

## 1. Executive summary

The repository is not currently a flat set of independent PRs. It contains several long stacked histories, plus parallel audit/specification branches. In particular:

1. **The CORE/GHI → Track/Instrument → Dual Acid line is a long cumulative history.** PRs #37–#43 form a verified ancestry chain. PR #45 continues from #43.
2. **The DrumKit/PLC line is another long stack.** PRs #50 → #51 → #52 → #55 → #59 → #60 are exact parent-to-child ancestry links. PR #63's head descends from PR #60, but PR #63 targets the older PR #48 base. It is therefore an aggregate candidate, not an independent plugin-only change.
3. **The early Drum Engine chain has divergence.** PR #47 is reported `mergeable=false`; comparisons PR #45→#47 and #47→#48 are divergent, not simple fast-forward stacks. This needs explicit reconciliation.
4. **Several audit/spec PRs are parallel branches based on the same feature head.** They should not be mistaken for code prerequisites or merged into runtime branches automatically.
5. **The open-PR count is not a measure of integrated capability.** Many PRs are drafts, some are documentation-only, and some represent cumulative snapshots of earlier commits.

No merge recommendation can be made from `mergeable=true` alone. That field is GitHub's mergeability calculation, not architectural, regression, musical or product approval.

---

## 2. Main-rooted documentation and audit PRs

These PRs target `main` directly and are not part of the runtime stack described below:

| PR | Purpose | Head SHA | Snapshot status |
|---|---|---|---|
| #65 | Quality evidence register / CI traceability | `83d75e5` | Draft; 4 commits; 3 files |
| #64 | Interim CORE boundary / convergence audit | `1e5dbb8` | Draft; 1 commit; 1 file |
| #46 | GHI testable demonstrator v2 | `ed93cc1` | Draft; 6 commits; 4 files |
| #44 | Groove intelligence research | `c18d435` | Draft; 1 commit; 21 files |
| #21 | GTS Synth architecture audit | `0b50081` | Draft; 1 commit; 1 file |
| #16 | GTS Synth instrument roadmap | `9fd7904` | Draft; 21 commits; 7 files |
| #15 | Bass engines / kick-bass / style spec | `187459a` | Draft; 3 commits; 4 files |
| #11 | Status after PR #7 merge | `f3cf2ba` | Draft; 4 commits; 4 files |
| #10 | Source map / CORE-GHI status | `a9fe435` | Draft; 6 commits; 6 files |

**Observation:** PRs #65 and #64 are small documentation/audit additions directly on main. They do not validate or integrate runtime work. PR #46 is a separate GHI demonstrator stream; its relationship to the current integration branch needs a content-level comparison before adoption.

Older main-rooted PRs #10/#11 and proposal PRs #15/#16 should be reviewed for whether their information has been superseded by later canonical documents. Do not close them solely because they are old.

---

## 3. CORE / GHI / V3 integration spine

The following commit comparisons demonstrated strict ancestry (the first SHA is the merge base and the second head is ahead with zero commits behind):

```text
PR #2  integration/higts-dev3-ghi
  └─ PR #27  GHI mutable-reference isolation
      └─ PR #28  GHI config/schema injection
          └─ PR #29  GHI runtime context
              └─ PR #30  EventPipeline primitive
                  └─ PR #31  explicit EventPipeline tick
                      └─ PR #34  portable FilterContext / multi-instance
                          └─ PR #36  portable/app build split*
                              └─ PR #37  event identity
                                  └─ PR #38  instrument registry
                                      └─ PR #39  instrument disposal
                                          └─ PR #40  instrument event runtime
                                              └─ PR #41  app scheduler integration
                                                  └─ PR #42  Track/Instance model
                                                      └─ PR #43  multi-track event generation
                                                          └─ PR #45  Dual Acid P0/P1
```

**Verified comparisons:**
- #27 → #28: ahead 18, behind 0.
- #28 → #29: ahead 14, behind 0.
- #29 → #30: ahead 9, behind 0.
- #30 → #31: ahead 4, behind 0.
- #31 → #34: ahead 8, behind 0.
- #36 → #37: ahead 9, behind 0.
- #37 → #38: ahead 10, behind 0.
- #38 → #39: ahead 8, behind 0.
- #39 → #40: ahead 9, behind 0.
- #40 → #41: ahead 4, behind 0.
- #41 → #42: ahead 9, behind 0.
- #42 → #43: ahead 12, behind 0.
- #43 → #45: ahead 28, behind 0.

**Important exception — PR #34 → PR #36:** comparison returned `diverged`, ahead 5 / behind 1, with merge base `bae8d960...`. PR #36 is related to the same line but is not a clean fast-forward continuation of PR #34 at the inspected heads. Resolve this one-commit divergence explicitly before choosing an integration sequence.

PRs #37–#43 all declare the integration branch as their PR base, even though their heads form the verified ancestry chain above. Their large commit counts are cumulative snapshots, not independent changesets. Merging them as if each were isolated would duplicate history and complicate review.

### Parallel CORE/GHI branches

- PR #12 (GHI filter-factory prototype) and PR #13 (audit based on #12) form a separate prototype/audit pair.
- PR #14 (GHI multi-instance/plugin roadmap) is a documentation branch off the integration base.
- PR #24 and #26 are separate MIDI/instrument fixes against the integration base.
- PR #3/#4 form an older CORE foundation line; PR #4 is based on PR #3's architecture branch.
- PR #5 is a diagnostic PR and was reported `mergeable=false` at inspection.

These are not proven to be ancestors of the #27–#45 spine. Compare their exact commits and file overlap before considering integration.

---

## 4. Drum Engine → DrumKit → PLC stack

### 4.1 Early Drum Engine divergence

Relevant PR metadata:

| PR | Purpose | Base branch | Head SHA | Snapshot mergeability |
|---|---|---|---|---|
| #45 | Dual Acid P0/P1 | PR #43 head | `aba9c6e` | true |
| #47 | Drum engines / mobile efficiency | Dual Acid branch | `90909da` | **false** |
| #48 | 808 engine core | Drum-engines branch | `c96dc36` | true |

Commit comparisons:
- #45 → #47: `diverged`, ahead 10 / behind 1.
- #47 → #48: `diverged`, ahead 18 / behind 2.

This is not a clean linear chain, despite the base branch names suggesting a relationship. PR #47's `mergeable=false` is an additional warning. The exact changed commits must be reconciled before merging #47 or #48. Do not infer that PR #48 contains all PR #47 changes merely from its base branch name.

### 4.2 Verified DrumKit / PLC ancestry

From PR #48 onward, the following ancestry was confirmed:

```text
PR #48  Drum Engine 808 core
  └─ PR #50  DrumKit multi-track architecture contract
      └─ PR #51  Drum Generator Architecture
          └─ PR #52  shared DrumKit runtime adapter / readiness audit
              ├─ PR #53  mixer contract audit (parallel docs branch)
              └─ PR #55  per-track DrumKit audio routing
                  ├─ PR #56  persistence/mixer audit (parallel docs)
                  ├─ PR #57  DRUM-PERSIST-0 decision (parallel docs)
                  ├─ PR #58  PLC V1 audit (parallel docs)
                  ├─ PR #62  DeepSeek DRUM-PERSIST-0 audit (parallel docs)
                  └─ PR #59  PLC-1A Acid staging
                      └─ PR #60  PLC-1A Acid retryable disposal
                          └─ PR #63 head (10 additional commits)
```

**Verified comparisons:**
- #48 → #50: ahead 1, behind 0.
- #50 → #55: ahead 12, behind 0.
- #51 → #55: ahead 11, behind 0.
- #55 → #59: PR metadata confirms #59 base SHA equals #55 head SHA.
- #59 → #60: PR metadata confirms #60 base SHA equals #59 head SHA.
- #60 → #63: ahead 10, behind 0.
- #55 → #63: ahead 48, behind 0.
- #48 → #63: ahead 61, behind 0.

PR #63's head therefore includes the runtime ancestry through PR #60, then adds 10 commits. However, PR #63's declared base is PR #48's branch, not main. Its 61-commit diff is a **stacked aggregate** of downstream work plus the plugin/export audit, not a narrow plugin-only PR.

### 4.3 Parallel audit branches are not included automatically

The following PRs branch from the DrumKit spine but are not ancestors of PR #63 based on the comparisons performed:

- #53 mixer contract audit (base at #52 head).
- #56 persistence/mixer audit (base at #55 head).
- #57 DRUM-PERSIST-0 decision (base at #55 head).
- #58 Project Load Coordinator audit (base at #55 head).
- #62 DeepSeek DRUM-PERSIST-0 audit (base at #55 head).

These are valuable design/review records, but they are not runtime implementations. Preserve their findings and explicitly incorporate accepted decisions into the implementation branch; do not merge audit branches just to make their commits appear in the runtime ancestry.

### 4.4 Consequence for Phase 2 and Phase 3

The Phase 2 `confirm === true` correction and Phase 3 DrumKit persistence work must be tracked against the actual latest implementation SHA, not the older PR #63 base SHA.

Before Phase 3 starts:
1. Confirm Claude's Phase 2 commit exists on the remote.
2. Identify whether that commit is already in PR #63's current head.
3. If not, establish one canonical implementation branch and avoid two concurrent writers.
4. Implement DrumKit persistence and disposal against that canonical head.
5. Keep Grok/DeepSeek as independent reviewers, not parallel code authors.

---

## 5. Separate validation and research streams

| PR | Subject | Base | Relationship / caution |
|---|---|---|---|
| #54 | Validation package independent audit | validation/bass-style branch | Separate validation stream; inspect its source PR and exact artifact lineage |
| #22 | Bass/style validation transcript | bass/style spec branch | Documentation/audit branch; not a runtime dependency |
| #49 | Arpeggiator engine specification | PR #45 head | Spec branch based on Dual Acid; no runtime implementation implied |
| #46 | GHI demonstrator v2 | main | Separate demonstrator branch; reconcile with integration GHI before adoption |
| #44 | Groove intelligence research | main | Research proposal; not integrated runtime behavior |

---

## 6. Integration risks

### R1 — Cumulative PRs masquerading as independent units
PRs #37–#43 and the DrumKit chain contain cumulative ancestry. Review each incremental delta against its immediate parent, not the full historical commit count as if it were unique work.

### R2 — Diverged branches in the Drum Engine line
PRs #45/#47/#48 have divergent comparisons. This is the highest immediate Git-history reconciliation risk in the map.

### R3 — PR #63 is an aggregate stack
PR #63 contains the history of #50–#60 and 10 later commits, while its declared base remains #48. Merging #63 after separately merging its descendants could create duplicate or confusing integration work. Conversely, merging only #63 without the parallel audit records risks losing their review rationale from the canonical documentation path.

### R4 — Parallel audit branches need decision transfer
#53, #56, #57, #58 and #62 should be treated as evidence/specification inputs. Their accepted decisions need explicit references in the implementation PR; do not mistake a documentation PR's merge for runtime implementation.

### R5 — Mergeability is not validation
GitHub `mergeable=true` does not mean tests passed, runtime integration works, audio sounds correct, or architecture is approved. PR #47 and #5 were reported `mergeable=false`; all other values are only GitHub's mergeability signal at inspection time.

### R6 — Main is not the integration workbench
The inspected `main` tree is documentation-led; the active runtime workbench is carried on integration/feature branches. A successful feature-branch test run does not mean the same code is integrated into main.

---

## 7. Recommended convergence strategy (proposal, not executed)

### Gate 0 — Freeze and inventory
- Do not create additional stacked implementation branches during convergence.
- Capture exact remote SHA for main, integration, and each candidate head.
- Record test evidence per exact SHA, including skips and browser availability.
- Preserve all audit/spec branches until their decisions have been transferred.

### Gate 1 — Resolve the Drum Engine divergence
- Compare #45, #47 and #48 commit-by-commit and file-by-file.
- Determine which of the two commits missing from #48's comparison are required and whether #47 has unique code.
- Produce one explicit reconciliation commit/branch; do not force-push or rewrite published history without authorization.
- Rerun the relevant tests on the reconciled SHA.

### Gate 2 — Choose one DrumKit integration route
Choose one of these routes, not both:
- **Incremental route:** integrate #50 → #51 → #52 → #55 → #59 → #60 in order, while transferring accepted audit decisions from #53/#56/#57/#58/#62; then add the #63-only plugin/export delta.
- **Aggregate route:** use PR #63's complete stack as the candidate integration unit, but first ensure its head contains the final Phase 2 correction and Phase 3 implementation, and incorporate the accepted audit decisions from parallel branches into the docs/tests. Validate the entire 61+ commit delta against its declared base and then against the intended integration target.

The aggregate route is not permission to merge #63. It is only a way to avoid separately integrating the same ancestors twice.

### Gate 3 — CORE/GHI spine
- Review the #34/#36 one-commit divergence.
- Confirm the current integration branch's exact SHA and its relationship to PR #43.
- Review incremental deltas #37–#43 in dependency order.
- Decide whether the integration branch itself is the canonical staging target or whether a new release/integration branch is needed.

### Gate 4 — Promotion to main
Only after the candidate integration tree is coherent:
- full Node and browser suite on exact candidate SHA;
- Playwright/browser tests required, not silently skipped;
- generated bundles rebuilt and checked against sources;
- regression checks for V2/V2.1, V3, GHI, Dual Acid, DrumKit, serialization, transport and MIDI;
- native project round-trip and loss-prevention tests;
- human listening and hardware/DAW validation for claims involving sound, MIDI timing or production use;
- final PR from the canonical integration branch to main with a precise evidence manifest.

---

## 8. Immediate action list

1. **Do not merge PR #47 or #48 yet.** Resolve their divergence first.
2. **Do not merge PR #63 as if it were a plugin-only PR.** It is an aggregate DrumKit/PLC stack relative to #48.
3. Wait for Claude's Phase 2 result; verify the exact remote commit and strict `confirm === true`.
4. Ask Claude to identify the canonical implementation head before Phase 3.
5. Use Grok/DeepSeek to audit that exact head and the Phase 3 persistence/disposal changes.
6. Keep #53/#56/#57/#58/#62 as review evidence until their decisions are explicitly transferred.
7. Do not close old PRs until their unique content has been compared with the canonical source and preserved where needed.

---

## 9. Evidence and limitations

### Demonstrated by GitHub API at this snapshot
- PR base/head refs and SHAs, draft/open state and commit/file counts for the inspected PRs.
- Exact ancestry for the commit comparisons listed above.
- Divergence results for #34→#36, #45→#47 and #47→#48.
- PR #63 is 61 commits ahead of PR #48's head and 10 commits ahead of PR #60's head, with zero commits behind in those comparisons.
- PR #63's current declared base is the PR #48 branch.

### Observed but not equivalent to validation
- GitHub `mergeable` values.
- PR titles and descriptions.
- Cumulative commit counts.

### Not demonstrated by this map
- That any PR's code currently passes tests.
- That any runtime branch is musically or sonically validated.
- That all files in the branches are conflict-free when merged to main.
- That a PR's branch will remain at the inspected SHA.
- That a branch is safe to merge simply because its comparison is `ahead` with zero behind.

**Required next step before integration:** refresh all remote refs and repeat the critical comparisons against the exact SHAs Claude returns.