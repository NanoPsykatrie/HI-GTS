# HI-GTS — Generative Tekno Sequencer

HI-GTS is a research and development project for a generative electronic-music sequencer and instrument platform. Its intended architecture separates CORE (musical generation), GHI (optional harmonic intelligence), SYNTH (sound generation), MIXER (audio routing and effects) and PLUGIN (DAW integration).

> **Project status — 24 December 2026:** this repository is public, but it is not yet a production release or a fully licensed open-source distribution. The current integrated application candidate lives on a separate development branch. The default main branch is the documentation, archive and coordination baseline; it does not currently contain the runnable dev.4 workbench.

## Start here

1. Read the [Start here guide](00-START-HERE/README.md).
2. Follow the [reproducible setup guide](00-START-HERE/REPRODUCIBLE-SETUP.md).
3. Check the [source-of-truth map](00-START-HERE/SOURCE-OF-TRUTH-MAP.md) before choosing a codebase.
4. Read [project status](PROJECT-STATUS.md), [contribution rules](CONTRIBUTING.md) and [licensing status](LICENSING-STATUS.md).

## Run the current integration candidate

The current test candidate is **integration/higts-dev3-ghi at commit 3221f2a6f39712ae3b6ab8d013f8777765ec0b20**. Do not start from main and assume the application is present there.

    git clone https://github.com/NanoPsykatrie/HI-GTS.git
    cd HI-GTS
    git fetch origin integration/higts-dev3-ghi
    git checkout --detach 3221f2a6f39712ae3b6ab8d013f8777765ec0b20
    cd workbench/higts-dev4

Then follow [the exact build and test commands](00-START-HERE/REPRODUCIBLE-SETUP.md).

## Project map

| Area | Responsibility | Entry point |
|---|---|---|
| CORE | Patterns, styles, timing, event generation, transport and MIDI | [01-CORE](01-CORE/README.md) |
| HI-GTS / GHI | Optional harmonic analysis and pitch transformation | [02-HI-GTS](02-HI-GTS/README.md) |
| SYNTH | Drum, bass, Acid, Lead and polyphonic sound engines | [03-SYNTH](03-SYNTH/README.md) |
| PLUGIN | Future native plugin and standalone host integration | [04-PLUGIN](04-PLUGIN/README.md) |
| QUALITY | Reproducible tests and validation evidence | [05-QUALITY](05-QUALITY/README.md) |
| ARCHIVES | Immutable historical versions, source packages and audits | [90-ARCHIVES](90-ARCHIVES/README.md) |

## Current technical landmarks

- **Integrated candidate:** dev.3 CORE/MIDI/transport/browser synth combined with dev.1 GHI in workbench/higts-dev4/ on the integration branch.
- **Latest candidate CI:** successful GitHub Actions runs [51469481988](https://github.com/NanoPsykatrie/HI-GTS/actions/runs/51469481988) and [51469488247](https://github.com/NanoPsykatrie/HI-GTS/actions/runs/51469488247), both on the integration candidate head. The GHI factory prototype PR #12 also has successful run [51471834216](https://github.com/NanoPsykatrie/HI-GTS/actions/runs/51471834216).
- **GHI factory:** published as an experimental prototype in [PR #12](https://github.com/NanoPsykatrie/HI-GTS/pull/12); independently reviewed in [PR #13](https://github.com/NanoPsykatrie/HI-GTS/pull/13), with conditions still open.
- **Synth roadmap:** documented in [PR #16](https://github.com/NanoPsykatrie/HI-GTS/pull/16) and implementation tracked in [issue #17](https://github.com/NanoPsykatrie/HI-GTS/issues/17).
- **Open-source rights:** unresolved; see [issue #19](https://github.com/NanoPsykatrie/HI-GTS/issues/19). Do not assume code or assets may be copied or redistributed.

## Evidence and safety rules

A passing CI run demonstrates only the tests that actually ran against its exact commit and environment. It does **not** establish sound quality, listening approval, performance on every computer, Ableton Live compatibility or physical MIDI-hardware validation.

Use the evidence labels consistently: proposed, implemented, unit-tested, integration-tested, browser-tested, listened, hardware-validated, measured and simulated.

Work on a dedicated branch. Preserve historical snapshots. Do not force-push shared work. **No pull request is merged and no development baseline is promoted without explicit project-owner approval.**
