# HI-GTS — Architecture contracts V1 (proposal)

**Date:** 2026-12-23  
**Status:** architecture proposal for review; not an implemented API  
**Scope:** CORE, HI-GTS/GHI, SYNTH, MIDI/export, offline rendering and future PLUGIN.

This document records the current technical direction after the CORE, Event Pipeline and GHI audits. It deliberately separates verified behavior from target design. It does not authorize a rewrite of the historical engine.

## 1. System boundary

```
ProjectState (configuration)
       |
PlaybackRuntime (cursor + evolving runtime state)
       |
CORE generation / legacy bridge
       |
Raw EventBatch
       |
Optional ordered filter pipeline
       |              GHI filter             other future filters
       |
Final EventBatch
       +--> Live audio scheduler --> SYNTH
       +--> Live MIDI / hardware
       +--> MIDI file export
       +--> Offline renderer
       +--> Future plugin-host adapter
```

- **CORE** owns musical generation, patterns, styles, transport timing and MIDI semantics.
- **HI-GTS/GHI** owns optional harmonic analysis and pitch transformation. It must not own transport, audio or MIDI output.
- **SYNTH** consumes finalized musical events and owns sound generation/DSP. It can also receive external MIDI without GHI.
- **PLUGIN** adapts the stable CORE/SYNTH interfaces to a DAW or standalone host. It must not redefine musical generation.

This is a target boundary, not a claim that the current code already follows it.

## 2. Event data: legacy adapter first, canonical envelope later

The exact legacy event shape remains the compatibility reference. Do not rename fields or migrate every consumer in one change.

Introduce an adapter at the boundary:
- `fromLegacyEvents(legacyEvents, metadata)` creates a canonical batch view.
- `toLegacyEvents(batch)` is allowed only where an existing consumer still requires the historical shape.
- Both adapters must preserve event order, cardinality, all known fields and unknown enumerable extension fields.
- The adapter must not silently invent pitch, duration, channel or track values when they are absent.

### Proposed canonical envelope (schema v1)

```js
{
  schema: "higts.event-batch",
  schemaVersion: 1,
  ppq: 480,
  batchId: "...",             // deterministic or traceable batch identity
  tick: 0,                    // musical tick at generation boundary
  events: [ /* ordered events */ ],
  contextVersion: 1
}
```

A canonical event is an adapter-level record, not a replacement for the existing event object:

| Field | Meaning | Rule |
|---|---|---|
| `trackId` | Stable logical track identifier | Required in canonical view when derivable; do not guess |
| `tick` | Absolute musical tick | Integer, PPQ 480 |
| `order` | Stable order among events at same tick | Preserve source order |
| `note` | MIDI pitch | Integer 0–127 when event is pitched |
| `velocity` | MIDI velocity | 1–127 for note-on; preserve source semantics |
| `durationTicks` | Musical duration | Integer ticks; no seconds in CORE |
| `previousNote` | Previous pitch used by slide/portamento semantics | Optional; preserve exact legacy meaning |
| `accent`, `slideIn` | Musical articulation metadata | Optional; never discard |
| `extensions` | Unknown/future properties | Preserve losslessly |

The mapping from legacy fields such as `t`, `id`, `ch`, `vel`, `dur`, `acc`, `prev`, `slideIn` and `n` must be confirmed against the exact source before implementation. This list is a mapping checklist, not a declaration that all those names exist in every version.

### Ordering and immutability

- Batch order is authoritative. Events at equal ticks retain their legacy order unless a separately reviewed ordering rule is introduced.
- Filters return a new batch or a copy-on-write result. They must not mutate input batches or nested event records.
- Unknown event fields survive unchanged.
- Development/test builds should deep-freeze or mutation-check inputs. Production may use copy-on-write to avoid unnecessary deep-clone cost.
- A failed filter must never leave the raw batch partially mutated.

## 3. Versioned FilterContext

Filters receive `(eventBatch, context)`; they must not reread mutable globals such as `S`, `P`, singleton configuration or UI state.

Proposed context snapshot:

```js
{
  schema: "higts.filter-context",
  version: 1,
  tick, bar, step, ppq: 480,
  seed,
  styleId,
  root,
  scaleOrStructure,
  trackSettings,             // including locks and enabled flags
  ghi: { enabled, behavior, amount, anchor },
  evolutionSnapshot,         // immutable snapshot relevant to this batch
  projectRevision
}
```

- The context is captured once per batch and remains stable through the filter chain.
- Only fields required by a filter should be exposed to it.
- Context validation must reject malformed versions and distinguish missing values from defaults.
- The GHI adapter must become a consumer of this explicit context rather than looking up live state on every event.

## 4. Separate configuration, runtime evolution and generation

The current `tickEvents()` path is not pure: `evoBar()` mutates playback/evolution state `P` at measure boundaries. Claude's inspection reported pattern state `S` unchanged in its tested scenarios while `P` changed; repeated calls at the same tick can diverge.

Do not label the legacy path pure, and do not conceal its mutation with a superficial wrapper.

Target responsibilities:

- **ProjectState:** user configuration and musical content. Treat as immutable input to a generation pass.
- **PlaybackState:** mutable runtime cursor, evolution state, baseline `B`, loop/seek state and transport progression.
- **PlaybackRuntime.advance(tick):** performs the state transition exactly once according to transport semantics and produces a versioned snapshot.
- **GenerationCore.generate(snapshot, tick):** computes raw events from a stable snapshot. Target is deterministic for equal inputs.
- **LegacyBridge:** calls the existing `tickEvents` with isolated/cloned state as required and documents any unavoidable mutation until the engine is refactored.

The migration must preserve the historical behavior before replacing the legacy path.

## 5. Event Pipeline contract and failure policy

The current PR #4 pipeline is an isolated prototype only. Grok's audit found it unsuitable for CORE/live/export integration in its present form.

Required contract before production use:

1. Validate batch and context schema.
2. Preserve an untouched raw snapshot for rollback.
3. Run filters in stable ascending priority, then registration order.
4. Pass immutable input to each filter; accept a returned batch only after validation.
5. On filter error in live mode: report telemetry, disable/quarantine the failing filter instance for the current run, and return the **intact original raw batch**. Do not return a partially transformed chain.
6. In strict test/offline-validation mode: surface the error and fail the test/render.
7. Define whether later filters run after an error. V1 recommendation: stop the chain; no ambiguous best-effort continuation.
8. Test source mutation, nested mutation, transform-A-then-throw-B, invalid output, duplicate registration, dispose, deterministic ordering and repeated invocation.

The untouched raw snapshot must actually be isolated from filter mutation (copy-on-write or defensive cloning). Merely assigning `raw = events` is not a rollback guarantee.

## 6. Consumers and time domains

All consumers should receive the same finalized musical event batch.

- CORE time is integer musical ticks at PPQ 480; historical GTS uses 120 ticks per 16th-note step.
- Do not put AudioContext seconds or wall-clock time in CORE event generation.
- The live audio adapter converts musical ticks to scheduled audio time.
- The MIDI adapter converts the same ticks to MIDI delta times.
- Offline rendering consumes the same finalized events and a deterministic render configuration.
- Live audio, MIDI export and offline render should be compared from the same captured batch, not by regenerating with independently evolving state.

Future native plugin rule: do not run unbounded JS generation or allocation-heavy filter chains in a real-time audio callback. Prepare events outside the callback and transfer them through a bounded, thread-safe queue or equivalent host-safe mechanism.

## 7. GHI-specific invariants

The algorithmic audit supports preserving the current mathematical core rather than rewriting it.

Required invariants:
- GHI OFF and amount 0 reproduce legacy events exactly.
- GHI ON changes only pitch-related fields on enabled Acid/Lead events.
- Drum events, event count/order, timing, duration, velocity, accents and unrelated fields remain unchanged.
- Determinism is conditional on fixed seed, context, tick and batch.
- STABLE, TENSION, TRANSFORM and EXPLORE remain behaviorally distinct under documented metrics.
- Fault isolation must not crash or stall CORE transport.
- Live playback and export must consume the same transformed event data.

Important limits:
- Current GHI is a local harmonic re-quantization/transformation layer, not a free melody generator.
- The four behavior modes are metrically distinct; musical quality still requires listening.
- `prev` and `note` are currently resolved separately. Slide interval continuity is not established. Do not change this algorithm without paired-note tests and listening.
- Lock handling, unknown fields, broad tonal coverage, 25+ configuration cache stress and multi-instance operation need stronger tests.

## 8. Compatibility oracle and acceptance matrix

The legacy engine remains the oracle until a replacement is explicitly accepted.

For every comparison:
- Clone `S`, `P` and `B` independently for each path.
- Never run the reference and candidate sequentially against the same mutable playback state.
- Compare event content deeply, not object identity.
- Include measure boundaries and evolution enabled/disabled.
- Record exact source SHA, runtime and command.

Minimum test matrix:

| Area | Required proof |
|---|---|
| CORE legacy | Golden patterns, styles, seeds, lengths and clean-checkout replay |
| Evolution | Independent cloned `P/B`; boundary ticks; repeated tick behavior documented |
| GHI OFF | Deep equality with historical output across styles/seeds/evolution |
| GHI ON | Whitelist diff: only pitch fields on allowed Acid/Lead events |
| Batch contract | Order, count, timing, unknown fields, immutability, schema validation |
| Pipeline | Error mid-chain, raw rollback, deterministic priority, disposal, isolation |
| Context | Same snapshot yields same result; no hidden global rereads |
| Slides | Paired `prev`/note intervals, slide flags and instrument semantics |
| Consumers | Same finalized batch to live, MIDI export and offline render |
| MIDI | Tick order, same-timestamp ordering, transport and hardware checks separately |
| Audio | Signal presence, continuity, performance, listening and hardware checks reported separately |

## 9. Current evidence ledger

| Item | Evidence | What it does not prove |
|---|---|---|
| GHI standalone suite | 67/67 reported locally by Claude/Grok | Complete product integration or aesthetic quality |
| GHI whitelist | Claude reported 0 violations across 82,616 events in its audit matrix | Every future style/field or multi-instance behavior |
| GHI OFF oracle | Claude reported deep equality over 32,768 ticks with evolution on/off | That every CI job currently runs this exact matrix |
| GHI algorithm audit | Grok reproduced 67/67 and 14 geometry self-tests | Human listening validation |
| PR #4 pipeline | Prototype tests and partial Node subsets pass | Production-safe mutation/error semantics |
| PR #7 audio test | CI run 51338176093 green, browser 25/25; Grok confirms correct GTS Synth and V2 measurement taps | Sound quality, latency, CPU, long-run stability or hardware validation |
| Historical CI baselines | GTS dev.3 and HIGTS dev.1 historical jobs green | Combined dev.4 integration |

## 10. Change-control rules

- This document is a proposal until reviewed and accepted by the project owner.
- No historical snapshot is overwritten.
- No PR is merged by virtue of a green test alone.
- No pipeline, GHI or event schema migration is bundled with unrelated synth/plugin work.
- Every accepted contract change gets a decision-log entry and a test proving the invariant.
