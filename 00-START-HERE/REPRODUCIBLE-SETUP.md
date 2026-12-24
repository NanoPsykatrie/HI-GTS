# HI-GTS — Reproducible setup and test guide

**Verified candidate:** integration/higts-dev3-ghi  
**Exact commit:** 3221f2a6f39712ae3b6ab8d013f8777765ec0b20  
**Workbench:** workbench/higts-dev4/  
**Evidence date:** 2026-12-24

This guide is written for a clean checkout. It pins an exact commit instead of saying “use the latest branch”, so another contributor can reproduce the same source.

## 1. Prerequisites

The successful GitHub Actions environment used:

- Ubuntu runner (ubuntu-latest)
- Node.js 22 (observed version: 22.24.0)
- Python 3.13 (observed version: 3.13.18)
- Playwright with Chromium

Use the same major/minor toolchain when comparing results. On Windows 11, **WSL2 Ubuntu is the recommended reproduction environment** because the regression runner is a Bash script and its MIDI validator invokes python3. Git Bash can work if Node, Python 3 and Playwright/Chromium are correctly available in that shell, but WSL2 is closer to CI.

## 2. Clone and check out the exact candidate

    git clone https://github.com/NanoPsykatrie/HI-GTS.git
    cd HI-GTS
    git fetch origin integration/higts-dev3-ghi
    git checkout --detach 3221f2a6f39712ae3b6ab8d013f8777765ec0b20
    git rev-parse HEAD

The last command must print:

    3221f2a6f39712ae3b6ab8d013f8777765ec0b20

Enter the workbench:

    cd workbench/higts-dev4

## 3. Install browser-test prerequisites

    npm install --no-save --no-package-lock playwright
    npx playwright install --with-deps chromium

The workbench does not require a checked-in package lock for this test path. The CI workflow installs Playwright and Chromium as part of the job.

## 4. Rebuild and run the complete suite

    node --version
    python3 --version
    node build.js
    bash tests/run-all.sh

Expected tool versions are Node 22.x and Python 3.13.x. The test runner rebuilds the generated HTML and portable bundle twice and checks byte-for-byte determinism before running regression suites.

**Important:** if Playwright is missing, the script can report browser tests as “not rerun” and still finish the non-browser checks. A valid full reproduction must show the browser section executing and the final summary with zero failures. Do not report a run as fully green when browser tests were skipped.

## 5. Open the application

After rebuilding:

    node serve.js

Open the generated standalone application at:

- http://localhost:8080/index.html

The server also exposes the development page at:

- http://localhost:8080/dev.html

You can open the generated index.html directly in Chrome/Edge as well. Re-run node build.js after any source change. Do not edit index.html or the generated dist/ files by hand.

## 6. Reproduce the latest recorded CI result

The integration candidate head has two successful workflow runs:

- [Push run 51469481988](https://github.com/NanoPsykatrie/HI-GTS/actions/runs/51469481988)
- [Pull-request run 51469488247](https://github.com/NanoPsykatrie/HI-GTS/actions/runs/51469488247)

The inspected log for run 51469481988 records Node 22.24.0, Python 3.13.18, deterministic build success, the V2/V3/GHI and historical regression suites, four MIDI export validations, Chromium browser tests, and “Résumé : 0 échec(s)”.

The GHI factory prototype on PR #12 was separately tested in [run 51471834216](https://github.com/NanoPsykatrie/HI-GTS/actions/runs/51471834216), including the 23-test GHI contract suite. That run applies to PR #12's head commit, not automatically to every later branch or candidate.

## 7. What the current CI does and does not prove

**Recorded automated evidence includes:**

- deterministic rebuilding of generated HTML and engine bundle;
- V2-intact checks;
- V3 portability, unit, compatibility, musical, transport, CC, audit and MIDI-limit suites;
- GHI integration and historical V2/V2.1 regressions;
- Python validation of generated MIDI files for Acid, Hardtek, Core and Tribe;
- Playwright/Chromium browser checks, including MIDI and synth browser paths.

**Not established by these CI runs:**

- human listening approval or musical quality;
- CPU load, latency, glitch-free operation or long-duration stability on the owner's machine;
- Ableton Live 12 behavior;
- physical MIDI device, clock, start/stop/continue or hardware timing validation;
- native VST3/AU build or plugin-host operation.

Those need separate evidence and must be reported separately.

## 8. Making a change

This checkout is pinned and detached. Create a new branch before editing:

    git switch -c synth/my-change

For changes inside workbench/higts-dev4/, target the integration branch in the pull request, not main, unless the project owner has first approved a source-convergence plan. For documentation and repository navigation changes, branch from current main and target main.

Before opening a PR, record:

- base branch and exact base SHA;
- contribution branch and exact head SHA;
- changed files and reason for each;
- exact commands and unedited results;
- skipped tests and why;
- whether a human listened, tested a DAW or tested real hardware;
- known limitations and rollback instructions.

See [CONTRIBUTING.md](../CONTRIBUTING.md) and [WORK-QUEUE.md](WORK-QUEUE.md).
