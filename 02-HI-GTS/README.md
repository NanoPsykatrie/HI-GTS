# HI-GTS — Harmonic Intelligence (GHI)

## Mission

GHI is an optional harmonic-intelligence layer. It may analyse and transform eligible note pitches, but it must remain separable from CORE generation, audio, MIDI output and transport. When disabled, the legacy GTS behavior must remain unchanged.

## Source locations

- Historical GHI dev.0/dev.1 packages and the geometry sandbox are preserved under GTS psykatrie groove lab/.
- The dev.4 integration copy is under workbench/higts-dev4/src/v3/ on branch integration/higts-dev3-ghi.
- An instance-oriented filter factory prototype is published in [PR #12](https://github.com/NanoPsykatrie/HI-GTS/pull/12).

## Status

**GHI is integrated experimentally in the dev.4 workbench; the factory and multi-instance/plugin architecture are not yet production-accepted.**

The dev.4 legacy adapter has global/singleton integration. PR #12 improves the isolated factory boundary and has passing contract tests, but [the independent review in PR #13](https://github.com/NanoPsykatrie/HI-GTS/pull/13) identifies remaining UI/serialization, portable-build, context, cache/runtime lifecycle and double-application concerns.

## Acceptance checklist

- [ ] Reproduce standalone and integrated GHI tests at exact SHAs.
- [ ] Verify GHI OFF preserves raw legacy output, including evolution and unknown fields.
- [ ] Verify GHI ON changes only allowed pitch-related fields on eligible events.
- [ ] Prove independent instances, caches, fault handling and disposal.
- [ ] Remove hidden global installation from the portable build.
- [ ] Decouple UI and serialization from a global GHI singleton.
- [ ] Add reproducible musical examples and listening notes.
