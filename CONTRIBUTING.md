# Contributing to HI-GTS

Thanks for helping with GTS / HI-GTS. The goal is to make contributions traceable and reproducible across human and AI collaborators.

## Before changing code
1. Read [00-START-HERE](00-START-HERE/README.md) and [Project status](PROJECT-STATUS.md).
2. Identify the component: CORE, HI-GTS, SYNTH or PLUGIN.
3. Check whether a similar implementation already exists in the historical packages.
4. Create a branch named `<component>/<short-description>`, e.g. `ghi/tonnetz-adapter` or `synth/voice-stealing-fix`.
5. Do not work directly on `main`.

## Every contribution must include
- Purpose and scope.
- Exact files changed.
- Base commit / version used.
- Test commands and environment (OS, browser/runtime, versions).
- Results: passed, failed, skipped, not run.
- Manual listening or hardware validation, if applicable.
- Known limitations and rollback instructions.

## Evidence labels
Use these terms precisely:
- **Implemented** — code exists.
- **Unit-tested** — automated unit tests ran and passed.
- **Integration-tested** — connected components were tested together.
- **Browser-tested** — tested in a real browser, not only a mock.
- **Listened** — a human listened to the output.
- **Hardware-validated** — tested with physical MIDI/audio hardware.
- **Proposed** — design only; not implemented.
- **Simulated** — tested with mocks or simulated devices.

Do not describe a simulated test as hardware validation.

## Pull requests
- One logical change per PR.
- Explain behavior changes and compatibility impact.
- Attach test output or a reproducible command.
- Keep generated binaries and large exports out of source changes unless they are intentional deliverables.
- Ask for review from the relevant component maintainer; do not assume a reviewer has approved a change merely because an AI agent generated it.

## Safety
- Never commit API keys, passwords, private tokens, signing keys or private user data.
- Never force-push shared branches.
- Never rewrite or delete historical snapshots without explicit project-owner approval.
