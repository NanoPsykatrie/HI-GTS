# HI-GTS — Start here

Welcome. This repository contains the GTS / HI-GTS sequencer project and its development history.

## Where to go

- [CORE](../01-CORE/README.md) — GTS sequencing engine and compatibility baseline.
- [HI-GTS](../02-HI-GTS/README.md) — GHI harmonic-intelligence layer.
- [SYNTH](../03-SYNTH/README.md) — audio engines, DSP and sound design.
- [PLUGIN](../04-PLUGIN/README.md) — plugin and standalone architecture.
- [QUALITY](../05-QUALITY/README.md) — test evidence, release records and validation gates.
- [ARCHIVES](../90-ARCHIVES/README.md) — historical versions, experiments and audit material.
- [Convergence plan](CONVERGENCE-PLAN.md) — current source map, evidence, and safe integration sequence.
- [Collaborator work queue](WORK-QUEUE.md) — active assignments, PR map, hand-off requirements and safe sequencing.
- [Collaboration guide](../CONTRIBUTING.md) — how to contribute safely.
- [Project status](../PROJECT-STATUS.md) — current confidence and open questions.

## Important

The categories above are the project map, not a claim that every component is production-ready. Each component README identifies its current reference material and confidence level. Historical source packages remain in their original paths until a dependency-aware migration is completed.

## Golden rules

1. Do not overwrite or delete a historical version.
2. Work on a feature branch, not directly on `main`.
3. Every code change should include a test or a clear explanation of why a test is not possible.
4. Distinguish implemented, automatically tested, browser-tested, listened to, and hardware-validated.
5. Keep GHI optional: when disabled, the legacy GTS behavior should remain unchanged.
