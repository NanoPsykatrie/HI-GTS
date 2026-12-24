# HI-GTS — Start here

Welcome. This folder is the entry point for anyone who wants to understand, reproduce or contribute to HI-GTS.

## Read in this order

1. [Reproducible setup](REPRODUCIBLE-SETUP.md) — exact branch, commit, prerequisites, build and test commands.
2. [Source-of-truth map](SOURCE-OF-TRUTH-MAP.md) — what exists, where the sources came from and which branch currently contains the integrated candidate.
3. [Project status](../PROJECT-STATUS.md) — current evidence and unresolved gates.
4. [Work queue](WORK-QUEUE.md) — current assignments, PR map and next steps.
5. [Contribution guide](../CONTRIBUTING.md) — how to make a traceable, reviewable change.
6. [Licensing status](../LICENSING-STATUS.md) — what may and may not be assumed about reuse.

## Architecture map

- [CORE](../01-CORE/README.md): musical generation, patterns, styles, timing, transport and MIDI.
- [HI-GTS / GHI](../02-HI-GTS/README.md): optional harmonic-intelligence layer.
- [SYNTH](../03-SYNTH/README.md): sound generation and DSP.
- [PLUGIN](../04-PLUGIN/README.md): future native plugin and standalone integration.
- [QUALITY](../05-QUALITY/README.md): automated and manual validation evidence.
- [ARCHIVES](../90-ARCHIVES/README.md): preserved snapshots, deliveries and historical reports.

## One important distinction

The repository default branch main is the documentation/archive baseline. The current integrated application candidate is on integration/higts-dev3-ghi, commit 3221f2a6f39712ae3b6ab8d013f8777765ec0b20. Follow the setup guide; do not assume that checking out main gives you the runnable application.

The folders above describe project responsibilities, not a claim that every subsystem is already implemented or production-ready.
