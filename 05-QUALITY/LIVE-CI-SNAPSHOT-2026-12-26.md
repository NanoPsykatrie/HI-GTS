# HI-GTS — Live CI configuration snapshot (2026-12-26)

**Purpose:** Record a read-only inspection performed while reviewing PR #65.  
**Repository:** `NanoPsykatrie/HI-GTS`  
**Inspected default-branch commit:** `69ef215d1bc72fcda668857e08f9f26c2cfe8047` (PR #65 base SHA at inspection time).  
**Inspected workflow:** `.github/workflows/higts-dev4.yml`, as present on `main`.  
**Inspection type:** GitHub API/source inspection only. No workflow was dispatched and no tests were run for this snapshot.

## 1. Observed workflow configuration

The inspected `higts-dev4.yml` defines:

- `pull_request` triggers for `main`, `integration/higts-dev3-ghi`, and `architecture/core-ghi-foundation-2026-12-23`;
- `push` trigger only for `integration/higts-dev3-ghi`;
- `workflow_dispatch` without declared input parameters;
- path filters for `workbench/higts-dev4/**`, root `build.js`, root `tests/**`, and the workflow file itself;
- job working directory `workbench/higts-dev4`;
- Node `22`, Python `3.13`;
- Playwright installed with `npm install --no-save --no-package-lock playwright`, followed by `npx playwright install --with-deps chromium`;
- test command `bash tests/run-all.sh`;
- standalone-build artifact upload on success.

These are source observations, not proof that the workflow succeeds on every eligible branch.

## 2. Observed default-branch layout

The GitHub API listing of the repository root on `main` did not show:

- `workbench/`;
- root `build.js`;
- root `tests/`.

The root listing did show the project folders `00-START-HERE` through `05-QUALITY`, `90-ARCHIVES`, and other top-level files/directories.

**Implication:** the configured job's working directory and the workflow's root-level path filters appear not to match the inspected `main` tree. This is a static compatibility concern, not a demonstrated failed run. A workflow run on an integration branch may have a different tree and may be valid there.

## 3. PR #65 CI status at inspection time

PR #65 head commit inspected: `667604e8eaab84b83a7472d53c9edb9a9895d404`.

GitHub API observations for this exact SHA:

- commit status contexts: empty;
- check runs: `total_count = 0`;
- workflow runs queried by `head_sha`: `total_count = 0`.

The PR changes only quality documentation (three files). Its changed paths do not match the current `higts-dev4.yml` path filters, so absence of a runtime workflow is consistent with the configured filters.

**Classification:** no CI run/check was present for this exact PR head at inspection time; this is neither a pass nor a failure. No runtime validation is claimed.

## 4. Risks and recommended follow-up

1. **Branch-aware workflow execution:** define explicitly which branches contain the integration workbench and run the integration workflow only where its required paths exist.
2. **Manual dispatch safety:** add explicit ref/SHA inputs, verify the checked-out SHA, and fail early with a clear message if `workbench/higts-dev4` or its test runner is absent.
3. **Toolchain reproducibility:** pin Playwright and browser versions; use a lockfile or an explicitly pinned install.
4. **Required browser tests:** CI/release mode must fail if Playwright is unavailable or required browser suites are skipped.
5. **Evidence artifact:** upload a machine-readable record containing source SHA, run identity, tool versions, exact commands, suite results, skips and exit status.
6. **Documentation PR validation:** add a lightweight documentation job (links, referenced paths, SHA formats and evidence schema) rather than expecting the runtime integration workflow to validate documentation-only changes.

These changes require a separate workflow PR and review. This snapshot does not implement them.

## 5. Explicit non-claims

This inspection does **not** establish:

- that `workflow_dispatch` has actually failed on `main`;
- that the workflow fails on its integration branch;
- that any runtime test passed or failed;
- that browser tests were executed for PR #65;
- that a particular code branch is a release candidate.

Before any merge or release decision, repeat the inspection against the then-current base/head SHAs and retrieve the exact workflow run metadata.
