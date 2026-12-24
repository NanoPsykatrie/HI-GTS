# Contributing to HI-GTS

Thanks for helping with GTS / HI-GTS. The goal is to make contributions traceable and reproducible across human and AI collaborators.

## Before changing code

1. Read [Start here](00-START-HERE/README.md), the [source-of-truth map](00-START-HERE/SOURCE-OF-TRUTH-MAP.md) and [project status](PROJECT-STATUS.md).
2. Identify the component: CORE, HI-GTS/GHI, SYNTH, MIXER, PLUGIN, QUALITY or ARCHIVES.
3. Check whether a similar implementation already exists in the historical packages or the active workbench.
4. Choose the correct base:
   - **Runtime workbench changes:** branch from the current integration/higts-dev3-ghi candidate (still experimental, not an approved production baseline) and target that integration branch until the owner approves convergence.
   - **Documentation/navigation changes:** branch from current main and target main.
5. Create a dedicated branch. Do not work directly on main or edit another contributor's branch.
6. Read the [reproducible setup guide](00-START-HERE/REPRODUCIBLE-SETUP.md) and run the relevant baseline before changing behavior.

## Reproducible baseline

The pinned integration candidate and full setup are documented in [REPRODUCIBLE-SETUP.md](00-START-HERE/REPRODUCIBLE-SETUP.md). The reference CI environment uses Node 22, Python 3.13 and Playwright/Chromium. Record the exact SHA you actually tested.

From workbench/higts-dev4/:

    node build.js
    bash tests/run-all.sh

A complete run must execute the browser test section. If Playwright is unavailable, the runner can skip browser tests; report that as skipped, not passed.

## Every contribution must include

- Purpose and scope.
- Exact base branch/SHA and contribution branch/head SHA.
- Exact files changed.
- Build/test commands and environment (OS, Node, Python, browser/runtime versions).
- Results: passed, failed, skipped, not run.
- CI run IDs correlated to the submitted head SHA.
- Compatibility and behavior changes.
- Manual listening, DAW or hardware validation, if applicable.
- Known limitations and rollback instructions.

## Evidence labels

Use these terms precisely:

- **Proposed** — design only; not implemented.
- **Implemented** — code exists.
- **Unit-tested** — automated unit tests ran and passed.
- **Integration-tested** — connected components were tested together.
- **Browser-tested** — tested in a real browser, not only a mock.
- **Listened** — a human listened to the output.
- **Measured** — a metric was actually measured and its method/value are recorded.
- **Hardware-validated** — tested with physical MIDI/audio hardware.
- **Simulated** — tested with mocks or simulated devices.

Do not describe a simulated test as hardware validation. A passing signal/RMS check is not a listening test.

## Pull requests

- One logical change per PR.
- Keep PRs in draft while implementation or validation is incomplete.
- Explain behavior changes, compatibility impact and source provenance.
- Attach raw test output or a reproducible command and link CI runs.
- Keep generated binaries and large exports out of source changes unless they are intentional deliverables.
- Ask for review from the relevant component maintainer.
- A PR being green or mergeable does not mean it is approved.
- Do not merge or promote a baseline without explicit project-owner approval.

## Third-party code and assets

The repository currently has no root LICENSE file. Until the project owner resolves [issue #19](https://github.com/NanoPsykatrie/HI-GTS/issues/19) and publishes the project's licensing terms:

- do not assume that HI-GTS is open source;
- do not copy third-party source code into the repository merely because it is publicly viewable;
- do not redistribute samples, presets, wavetables, fonts or other assets without verifying their specific rights;
- record provenance, version, license and required notices for every third-party component that is proposed for use.

A public GitHub repository is not, by itself, a permission grant for third-party reuse.

## Safety and history

- Never commit API keys, passwords, private tokens, signing keys or private user data.
- Never force-push shared branches.
- Never rewrite or delete historical snapshots without explicit project-owner approval.
- Never modify another collaborator's work as a cleanup shortcut.
