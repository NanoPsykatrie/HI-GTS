# HI-GTS — Cartographie des dépendances V1

**Date :** 2026-12-25  
**Branche d'audit :** `audit/hi-gts-technical-audit-v1-2026-12-25` (depuis `main` @ `69ef215d`).  
**Document jumeau :** `docs/HI-GTS-TECHNICAL-AUDIT-V1.md` (constats, preuves, matrice d'évidence, priorités).  
**Nature :** cartographie statique + vérification par lecture des sources et exécution des tests unitaires ciblés. Aucun fichier source modifié, aucun artefact reconstruit.

Conventions de lecture :

- `A ──► B` : A dépend de B (A appelle B ou lit ses données).
- `A ══► B` : couplage par **global mutable** ou par **remplacement de fonction** (binding tardif, ordre de concaténation).
- `A ┄┄► B` : dépendance de données, de test ou de documentation uniquement (pas d'appel runtime dans l'application).
- `[#43]` : présent seulement dans la tête de pile runtime `dad1f52d` (absente d'`integration`).
- `[I]` : présent dans `origin/integration/higts-dev3-ghi` (`3221f2a6`).
- `[main]` : présent sur `main` (`69ef215d`) ; rappel : `main` **ne contient aucun code applicatif**.
- `[P]` : branche isolée PolySynth (`feat/polysynth-engine-v1-2026-12-25`, `2a8cf36`).
- `[spec]` : spécification ou étude documentaire uniquement (PR Draft non fusionnée).
- `⚠` : point de rupture / risque identifié.

---

## 1. Vue d'ensemble : couches et disponibilité

```text
┌──────────────────────────────────────────────────────────────────────────────────────┐
│  MAIN (69ef215d) — documentation, archives, prototypes. AUCUN workbench/.            │
│  00-START-HERE/ 01-CORE/ 02-HI-GTS/ 03-SYNTH/ 04-PLUGIN/ 05-QUALITY/ 90-ARCHIVES/    │
│  03-SYNTH/prototypes/synth-engine-v2.js + test (autonome, hors application)           │
└──────────────────────────────────────────────────────────────────────────────────────┘
                    ▲ PR docs-only (Draft) : #1 #10 #11 #14 #15 #16 #20 #21 #22 #44
                    │ (cible main ; #44 c18d4356 ; #16 9fd79040 ; #21 0b50081e)
┌──────────────────────────────────────────────────────────────────────────────────────┐
│  INTEGRATION (3221f2a6) — workbench/higts-dev4 : candidat expérimental non promu.    │
│  engine.js · styles.js · audio.js · ui1–ui6 · synth3.js · v3 portable + GHI           │
│  PAS de : event-identity, event-pipeline, instrument-registry, instrument-runtime,   │
│           track-model, ghi-filter, ui6-bootstrap, dispose().                         │
└──────────────────────────────────────────────────────────────────────────────────────┘
                    ▲ pile runtime #37→#43 (Draft, non fusionnée ; base de merge f07fcfb2)
┌──────────────────────────────────────────────────────────────────────────────────────┐
│  #43 TE-GEN (dad1f52d) — intégration + pile runtime + GHI factory + lifecycle.       │
│  + event-identity · event-pipeline · instrument-registry · instrument-runtime ·      │
│    track-model · ghi-filter · ui6-bootstrap · synth3.dispose()                       │
└──────────────────────────────────────────────────────────────────────────────────────┘
                    ▲ branche isolée (non poussée)
┌──────────────────────────────────────────────────────────────────────────────────────┐
│  POLYSYNTH (2a8cf36) — #43 + polysynth-params.js · polysynth-dsp.js · tests/polysynth│
│  NON chargé par build.js ni tests/v3/load.js. Aucun GTS3.* exposé à l'app.           │
└──────────────────────────────────────────────────────────────────────────────────────┘

[spec] PR #16 (roadmap 8+ rôles, mixer/routing/FX/master, drumkit, tonal, modulation,
       référence DSP) ; PR #15/#22 (bass/styles) ; PR #44 (groove intelligence) ;
       PR #13/#14 (GHI multi-instance/plugin) ; 00-START-HERE/ARCHITECTURE-CONTRACTS-V1.
```

---

## 2. Graphe runtime de l'application (`integration` et `#43`)

### 2.1 Chaîne de lecture / export

```text
                        ┌──────────────────────────── S, PS{P,B}, ac, fx (globals V2) ─┐
                        │                                                              │
  [ui1.js] ──changed()──┼──► localStorage['pgl1'] (S brut, debounce 400 ms)             │
     │  ▲               │                                                              │
     ▼  │               │                                                              │
  [ui2.js] boot ──loadSaved──► GTS3.sanitizeProject ──► GTS3.v2.sanitizeState (engine.js)│
     │  │                    └─► dna / midi / GHIConfig / [#43] TrackModel.sanitize      │
     │  └──adoptState──► migrate / buildTracks / refreshControls / syncFx                │
     │                                                                                  │
     ├── import JSON ──► GTS3.sanitizeProject / adoptState                              │
     ├── export JSON ──► GTS3.toProject (serialize.js)                                  │
     └── export MIDI ──► exportFiles (engine.js) ──► renderEvents ──► tickEvents        │
                                                                                        │
  [ui4.js] wrappers V3 : scheduleTick, sched, startPlay, stopPlay, midiPump, midiSend   │
     │  (V4, GTS3.transport, SendQueue, GTS3.midi, GTS3.cc)                             │
     ▼                                                                                  │
  [ui5.js] wrappers : voice, scheduleTick (mode I5.snd === 'gts')                       │
     │                                                                                  │
     ├─ mode V2/Simple ──► i5_scheduleTick = ui4.scheduleTick ──► audio.js scheduleTick │
     │                          └─ tickEvents(S,P,B,tk) ─► voice(e,when,sd) + midiSend  │
     │                                                                                  │
     └─ mode GTS ──► tickEvents(S,P,B,tk)  ⚠ passe par le wrapper GHI global            │
                        ├─ filtre i5Targets() (takeover clavier MIDI instrument)        │
                        └─► I5.runtime.processEvents(S, audioEvents, tk, when, sd)      │
                               └─ eventIdentity.normalize (legacyResolver)              │
                                  └─ pipeline.process (VIDE)                           │
                                     └─ eventIdentity.assert                           │
                                        └─ I5.registry.dispatch(event, when, sd)       │
                                             └─ I5.eng.trigger(e, when, sd)  [synth3]  │
                        ├─ events.forEach(e => midiSend(e, when, sd))  [ui4 wrapper]   │
                        └─ v4Tick(tk, t0)  [ui4]                                       │
                                                                                       │
  audio.js: sched() (setInterval 25 ms, horizon 120 ms) ──► scheduleTick (global,      │
            résolu tardivement = ui5 wrapper) ; midiPump() ──► V4.q.pump()              │
```

### 2.2 Chaîne audio

```text
  MODE V2 (I5.snd === 'v2', ou hors GTS)                    MODE GTS (I5.snd === 'gts', défaut)
  ─────────────────────────────────────                    ─────────────────────────────────
  audio.voice(e)                                           ui5.i5Engine():
    vKick/vClap/vHat/vPerc/vAcid/vLead                       GTS3.synth.create(ac,{params,ccMap}) ──► I5.eng
       │                                                              │  out.connect(ac.destination)
       ▼                                                              ▼
  bus (gain fx.vol) ─► waveshaper ─► compresseur ─► ac.destination   synth3 instance :
  delay global (dlNode, fb .45) ◄─ dlySend (fx.dly)                   strips kick/clap/hat/perc/acid/lead
  4 sliders ui2 : cut / res / dly / vol                               │
  (les 4 sliders ne pilotent PAS synth3)                             mixBus ─► satPre ─► sat ─► dcOut ─► comp
                                                                     ─► outG ─► lim ─► clip ─► fin ─► out ─► ac.destination
                                                                     FX master : delay ping-pong, reverb IR, chorus, analyser
  ⚠ Les DEUX graphes sont construits dès initAudio() (ac) ; en mode GTS, voice() V2 est court-circuitée
    mais bus/delay V2 restent connectés à ac.destination. Deux maîtres coexistent.
```

### 2.3 Cycle de vie et session

```text
  Projet (S, export GTS3.toProject / autosave S brut)
    ├─ v:2|3, genVersion, dna, v3{app,generator,format}   ── données musicales
    ├─ v3midi (routage/transport/CC séquenceur)            ── données MIDI
    ├─ v3ghi (réglages GHI)                                ── données GHI
    └─ [#43] v3tracks (TrackModel)                         ── données pistes/instances/mixer (IGNORÉES par le live)

  localStorage hors projet :
    pgl1 (S brut) · pgl1.corrupt (quarantaine) · gts3-sound {snd, params} · gts3-inst {enabled,input,map,takeover,ccMap} · gts3-skin

  Runtime (JAMAIS sérialisé, JAMAIS restauré) :
    ac, bus/delay V2, I5.eng (instance synth3), I5.registry, I5.runtime, I5.pipeline (vide),
    GTS3.ghi (singleton), I5.params/I5.inst, V4 (transport/CC/queue), PS{P,B}, séquences compilées TrackModel
```

---

## 3. Graphe de la pile runtime `#37 → #43` (dans `#43`, absente d'`integration`)

```text
  S.v3tracks (données)
      │
      ▼
  [track-model.js]  ──► GTS3.v2.hash01 (core3.js)
      │  create / sanitize / assert / compile / eventsAtTick
      │  événements : {roleId, trackId, instrumentId, id, eventId, note, vel, dur, offset, ...}
      │
      ├──────────────────────────────┐
      ▼                              ▼
  [serialize.js]                 [instrument-runtime.js] ──► GTS3.v2.rawTickEvents (core3.js)
   toProject / sanitizeProject     │  processEvents / processTick / processTrackTick / dispose
   exportV2                        ├──► [event-identity.js] normalize / assert / legacyResolver
      ▲                            ├──► [event-pipeline.js] createEventPipeline / process / dispose
      │                            └──► registry injecté (createInstrumentRegistry) .dispatch / .allNotesOff
  [ui2.js] import/export               │
                                       ▼
                                  [instrument-registry.js]
                                    register / unregister / setEnabled / list / dispatch /
                                    dispatchAudio / dispatchMidi / allNotesOff / clear / dispose
                                    routage strict instrumentId + trackId + roleId ; owned:true => dispose()
                                       │
                                       ▼
                                  instance audio { trigger(event, when, stepDuration) }   ou   midi { send(...) }
                                       │
                                       ▼
                                  [synth3.js] GTS3.synth.create(...) → engine.trigger / dispose   (ou double de test)

  [ui5.js] (#41/#43) : i5Engine() crée UNE instance synth3 + registre 6 entrées legacy + runtime SANS pipeline
                       scheduleTick (mode GTS) ──► runtime.processEvents (voir §2.1)
  [ui4.js] : transport / CC / file MIDI V3 (GTS3.midi, GTS3.cc, GTS3.transport)
```

**API déclarées mais non consommées par l'application :**

| API | Définie dans | Consommée par l'app | Consommée par les tests |
|---|---|---|---|
| `GTS3.TrackModel.compile()` | `track-model.js` | Non | Oui (`test-track-model`, `test-instrument-runtime`) |
| `GTS3.TrackModel.eventsAtTick(array…)` | `track-model.js` | Non | Oui |
| `runtime.processTick()` | `instrument-runtime.js` | Non | Oui (`test-instrument-runtime`) |
| `runtime.processTrackTick()` | `instrument-runtime.js` | Non | Oui (`test-track-model` + runtime) |
| `runtime.processEvents()` | `instrument-runtime.js` | **Oui** (seul point branché, pipeline vide) | Oui |
| `GTS3.createEventPipeline()` / `add()` | `event-pipeline.js` | Non (créé vide en interne par le runtime, jamais alimenté) | Oui (`test-event-pipeline`) |
| `GTS3.tickEventsWithPipeline()` | `event-pipeline.js` | Non | Oui |
| `GTS3.createGhiFilter()` | `ghi-filter.js` | Non (seul `ghi-adapter` crée le singleton au chargement) | Oui (`test-ghi-contract`, `test-ghi-portable-context`) |
| `registry.unregister/setEnabled/allNotesOff/clear/dispose` | `instrument-registry.js` | Non | Oui |
| `registry.owned` | `instrument-registry.js` | Non (aucun `owned:true`) | Oui |
| `runtime.onUnrouted` | `instrument-runtime.js` | Non (non fourni par `ui5`) | Oui |
| `engine.dispose()` | `synth3.js` (#39) | Non | Couvert par la branche #39 / rapport, non rejoué ici |
| `TrackModel` champs `mixer.*`, `midi.*`, `generator.*` | `track-model.js` | Non | Sanitisation seulement |
| `GTS3.exportV2()` | `serialize.js` | Oui — bouton « Exporter compatible V2 » de `ui3.js` (`saveFile('projet-psykatrie-compatible-v2.json', JSON.stringify(GTS3.exportV2(S)))`) | Oui (`test-v3-compat`) |
| `GTS3.v2.rawTickEvents` | `core3.js` | Non (sauf via `processTick`, inutilisé) | Oui |

---

## 4. Graphe GHI

```text
  [ghi-core.js]  GTS3.GHI (maths, FilterContext privé, cache par instance, createFilterContext/createContext)
        ▲
        │
  [ghi-config.js] GTS3.GHIConfig.sane (PUR vis-à-vis de GTS3.v2 et du DOM ; sane lit GTS3.GHI.SCALES / GTS3.GHI.own)
        ▲
        │
  [ghi-filter.js] GTS3.createGhiFilter(initial) ──► GTS3.GHI.*, GTS3.GHIConfig, GTS3.v2.hash01, GTS3.v2.scales
        │                                          (référence aussi GTS3._rawTick pour compare/ctx)
        ├──────────────────────────────┐
        ▼                              ▼
  [ghi-adapter.js]                [tests : test-ghi-contract, test-ghi-portable-context, test-ghi]
    GTS3.ghi = createGhiFilter()
    GTS3.onFault = …
    GTS3.v2.installTickFilter(inst.filter)  ⚠ EFFET DE BORD À L'IMPORT (singleton, premier installateur gagne)
        │
        ▼
  [core3.js] GTS3.v2.installTickFilter : enveloppe le global `tickEvents` (raw = GTS3._rawTick)
             GTS3.v2.rawTickEvents : accès au tickEvents NON enveloppé
        │
        ▼
  [ui6.js]  [I] IIFE auto-initialisée avec GTS3.ghi ; écrit GTS3.ghi + S.v3ghi
            [#43] GTS3.initGhiUI(G) ; [ui6-bootstrap.js] appelle GTS3.initGhiUI(GTS3.ghi)
        │
        ▼
  [serialize.js] GTS3.toProject / sanitizeProject ──► GTS3.GHIConfig.sane(S.v3ghi)
```

⚠ **Double chemin** : en mode GTS, `ui5.scheduleTick` appelle `tickEvents` (enveloppé par GHI → filtre appliqué) puis `runtime.processEvents` (pipeline **vide**). La fabrique par instance et l'`EventPipeline` ne sont pas branchés dans l'app ; si un filtre GHI y était ajouté sans retirer le wrapper global, les événements seraient filtrés **deux fois**. `installTickFilter` est global, non réversible, et limite à un seul wrapper.

---

## 5. Graphe CORE V2 et V3 portable

```text
  [engine.js]  (théorie, état, générateurs, mutation, événements, SMF/ZIP ; globals + module.exports)
       ▲
       │ globals (ordre de concaténation) : registerEngine, rng, h32, pitch, STYLES…
  [styles.js]  (ACIDCORE, TRIBE → registerEngine)

  [core3.js]  GTS3 (namespace) · GTS3.v2 (SEUL adaptateur des globals V2, liaison tardive) ·
              GTS3.util · GTS3.seed3 / rng3 · GTS3.v2.installTickFilter / rawTickEvents
       ▲  (GTS3.v2.*)
       ├── [dna.js]        GTS3.v2, GTS3.grammars, GTS3.presets
       ├── [relations.js]  GTS3.v2
       ├── [grammars.js]   GTS3.v2, GTS3.presets
       ├── [grammar-hardtek.js]  GTS3.registerGrammar (effet de bord au chargement), GTS3.v2
       ├── [compose.js]    dna, relations, grammars, GTS3.v2 (clamp, deep, seed3)
       ├── [cc.js]         GTS3.v2
       ├── [midi3.js]      GTS3.cc, GTS3.ports, GTS3.v2
       ├── [transport.js]  GTS3.midi (isRealtime, isSPP, MODES), GTS3.v2
       ├── [ports.js]      autonome
       ├── [serialize.js]  GTS3.v2.sanitizeState, dna, midi, GHIConfig, [#43] TrackModel
       ├── [ghi-filter.js] GHI, GHIConfig, GTS3.v2.hash01 / scales
       └── [track-model.js] GTS3.v2.hash01
       ▼
  [ui3.js]  panneau composition : GTS3.dna, GTS3.relations (via GTS3.run/analyze/…), GTS3.grammars, GTS3.exportV2
  [ui4.js]  transport/MIDI : GTS3.midi, GTS3.cc, GTS3.transport, GTS3.ports
  [ui2.js]  GTS3.sanitizeProject, GTS3.toProject
```

---

## 6. Graphe UI et ordre de concaténation (`build.js`)

```text
  #43 :
  engine.js → styles.js → core3.js → event-identity.js → instrument-registry.js → event-pipeline.js
  → instrument-runtime.js → track-model.js → dna.js → relations.js → grammars.js → grammar-hardtek.js
  → compose.js → cc.js → midi3.js → transport.js → ghi-core.js → ghi-config.js → serialize.js
  → ports.js → ghi-filter.js → ghi-adapter.js
  → audio.js → ui1.js → ui3.js → ui4.js → synth3.js → ui5.js → ui6.js → ui6-bootstrap.js → ui2.js

  integration :
  engine.js → styles.js → core3.js → dna.js → relations.js → grammars.js → grammar-hardtek.js
  → compose.js → cc.js → midi3.js → transport.js → serialize.js → ports.js → ghi-core.js → ghi-adapter.js
  → audio.js → ui1.js → ui3.js → ui4.js → synth3.js → ui5.js → ui6.js → ui2.js
```

Dépendances d'ordre **critiques** (l'ordre porte la sémantique) :

| Point d'ordre | Raison | Vérifié par un test ? |
|---|---|---|
| `engine.js` avant `styles.js` | `styles.js` appelle `registerEngine` (global) | Indirect (`test-engine`, `v3-unit`) |
| `engine.js`/`styles.js` avant `core3.js` | `GTS3.v2` lit les globals à l'appel ; `core3.js` ne les capture pas | `v3-unit` via `load.js` |
| `grammars.js` avant `grammar-hardtek.js` | `registerGrammar` appelé au chargement | Indirect |
| `core3.js` → `ghi-core.js` → `ghi-config.js` → `ghi-filter.js` → `ghi-adapter.js` | l'adaptateur exécute `installTickFilter` à l'import | `test-ghi-contract` (chargement partiel) |
| `audio.js` avant `ui4.js` avant `ui5.js` | `ui4` enveloppe les fonctions d'`audio.js` ; `ui5` capture `scheduleTick` (déjà enveloppé par `ui4`) et le remplace | Aucun test de l'ordre des wrappers |
| `synth3.js` avant `ui5.js` | `ui5` utilise `GTS3.synth` | Indirect |
| `ui6.js` avant `ui6-bootstrap.js` avant `ui2.js` (#43) | bootstrap appelle `initGhiUI` ; `ui2` démarre l'app en dernière ligne | Non |
| `ui2.js` en dernier | démarrage immédiat de l'application | Non |

---

## 7. Table des dépendances par module (état `#43`)

Légende : **Dépend de (code)** = modules/objets `GTS3.*` ou globals V2 lus directement ; **Dépend de (implicite)** = dépendances par globals mutables, ordre de chargement ou wrappers ; **Appelé par (runtime)** = appel effectif dans le chemin de l'application ; **Appelé par (tests)** = suites qui le chargent/exercent.

| Module | Dépend de (code) | Dépend de (implicite) | Appelé par (runtime) | Appelé par (tests) |
|---|---|---|---|---|
| `engine.js` (V2) | — (autonome ; `module.exports` en Node) | globals du bundle unique | `ui1`, `ui2`, `audio`, `ui4`, `ui5`, `core3.v2`, `ghi` (via wrapper), `serialize` (via `v2.sanitizeState`) | `test-engine`, `test-v2`, `test-v21`, `test-golden`, `test-b1/b2-unit/b4`, `v3-*`, `test-ghi` |
| `styles.js` (V2) | `engine.js` (globals) | ordre de concaténation | via `genTrack`/`STYLES` | idem + `test-v2-intact` (SHA) |
| `core3.js` | globals V2 (`blank`, `clamp`, `rng`, `h32`, `tickEvents`, `SCALES`, `TRACK_DEFS`, `LENS`, `STYLES`, `sanitizeState`…) | ordre : après `engine.js` ; liaison tardive | tous les modules V3 | toutes les suites V3/GHI |
| `dna.js` | `GTS3.v2`, `GTS3.grammars`, `GTS3.presets` | chargé après `core3` ; `grammars`/`presets` ne sont lus qu'à l'exécution | `ui3`, `compose`, `serialize` | `v3-unit`, `v3-compat`, `v3-musical` |
| `relations.js` | `GTS3.v2` | — | `ui3`, `compose` | `v3-unit`, `v3-musical`, `v3-audit` |
| `grammars.js` | `GTS3.v2`, `GTS3.presets` | `grammar-hardtek` s'enregistre après | `dna`, `compose`, `ui3` | `v3-unit`, `v3-musical` |
| `grammar-hardtek.js` | `GTS3.v2`, `GTS3.registerGrammar` | effet de bord au chargement, après `grammars.js` | via `grammars` | `v3-unit` |
| `compose.js` | `dna`, `relations`, `grammars`, `GTS3.v2` | — | `ui3` (`GTS3.run`, `analyze`, `applyCompose`, `setStrength`) | `v3-unit`, `v3-musical`, `v3-audit` |
| `cc.js` | `GTS3.v2` | — | `ui4`, `midi3` | `v3-cc`, `v3-unit` |
| `midi3.js` | `cc`, `ports`, `GTS3.v2` | — | `ui4`, `serialize` (`sanitizeConf`), `transport` | `v3-cc`, `v3-transport`, `v3-midi-limites`, `v3-compat` |
| `transport.js` | `GTS3.midi` | — | `ui4` (`Master/Slave/Controller`) | `v3-transport`, `v3-audit`, `v3-midi-limites` |
| `ports.js` | — | — | `ui4`, `midi3` | `v3-transport`, `v3-cc` |
| `serialize.js` | `GTS3.v2.sanitizeState`, `util.deep`, `dna`, `midi`, `GHIConfig`, [#43] `TrackModel` | ordre : `TrackModel`, `dna`, `midi`, `GHIConfig` avant l'appel (pas avant le chargement) | `ui2` (import/export/boot), `ui3` (`exportV2`) | `v3-compat`, `v3-unit` |
| `event-identity.js` [#43] | — | — | `instrument-runtime` | `test-event-identity`, `test-instrument-runtime`, `test-event-pipeline` |
| `event-pipeline.js` [#43] | `GTS3.eventIdentity` (dans `tickEventsWithPipeline`), `GTS3.v2.rawTickEvents` | — | créé (vide) par `instrument-runtime` ; `process` appelé | `test-event-pipeline` |
| `instrument-registry.js` [#43] | — (pur) | injection des moteurs | `ui5` (création, `register` ×6), `instrument-runtime` (`dispatch`) | `test-instrument-registry`, `test-instrument-runtime` |
| `instrument-runtime.js` [#43] | `event-identity`, `event-pipeline`, `TrackModel` (`processTrackTick`), `GTS3.v2.rawTickEvents` | registre injecté par `ui5` | `ui5.scheduleTick` (`processEvents` seulement) | `test-instrument-runtime`, `test-track-model` |
| `track-model.js` [#43] | `GTS3.v2.hash01` | — | **Aucun** (hors `serialize` sanitisation) | `test-track-model`, `test-instrument-runtime`, `v3-compat` |
| `ghi-core.js` | — | — | via `ghi-config`, `ghi-filter` | `test-ghi*`, `v3-unit` |
| `ghi-config.js` | `GTS3.GHI` (SCALES, own) | ne requiert pas `GTS3.v2` (testé) | `ghi-filter`, `serialize`, `ui6` | `test-ghi-portable-context`, `v3-compat` |
| `ghi-filter.js` [#43] | `GHI`, `GHIConfig`, `GTS3.v2.hash01/scales` | `GTS3._rawTick` (compare/ctx) | `ghi-adapter` (création du singleton) | `test-ghi-contract`, `test-ghi-portable-context`, `test-ghi` |
| `ghi-adapter.js` | `createGhiFilter`, `GTS3.v2.installTickFilter` | **effet de bord à l'import** ; `core3` déjà chargé | chargement du bundle | `test-ghi`, `test-ghi-contract`, `v3-unit` |
| `audio.js` (V2) | Web Audio, globals `S`, `PS`, `stepSec`, `swingOff`, `tickEvents`, `midiSend` | **dépend de `scheduleTick`/`midiSend` re-définis par `ui4`/`ui5`** (binding tardif) | `ui1`/`ui2`/`ui4`/`ui5` | non chargé par `load.js` ; navigateur seulement (S documenté) |
| `synth3.js` | `GTS3.synth` (Web Audio, `ac` reçu en paramètre) | `dispose` (#43) ; `ac` vient de `audio.js` | `ui5.i5Engine()` (create, trigger via registre, cc, setParam, analyser) ; `dispose` : jamais | `test-browser-synth` (non rejoué) |
| `ui1.js` | globals `S`, `PS`, `engine` | `localStorage` ; wrappers `ui4`/`ui5` | boot via `ui2` | navigateur |
| `ui2.js` | `GTS3.sanitizeProject`, `GTS3.toProject`, `ui1`/`ui3`/`ui4`/`ui5`/`ui6` | démarre l'app au chargement (doit être dernier) | boot | navigateur |
| `ui3.js` | `dna`, `relations`, `grammars`, `compose` (`run`, `analyze`, `setStrength`, `applyCompose`), `exportV2` | globals `S` | oui (panneau V3) | `test-browser-v3` (non rejoué) |
| `ui4.js` | `GTS3.midi`, `GTS3.cc`, `GTS3.transport`, `GTS3.ports` | **enveloppe** `scheduleTick`, `sched`, `startPlay`, `stopPlay`, `midiPump`, `midiSend` d'`audio.js` | oui | `test-browser-midi`, `v3-transport` (logique sous Node) |
| `ui5.js` | `GTS3.synth`, `GTS3.createInstrumentRegistry`, `GTS3.createInstrumentRuntime`, `GTS3.v2.trackIds` | **enveloppe** `voice` et `scheduleTick` (celui d'`ui4`), lit `V4`, `ac`, `S`, `PS`, `internal`, `stepSec`, `swingOff`, `tickEvents`, `midiSend`, `v4Tick`, `v4WithBpm` | oui | `test-browser-dev3`, `test-browser-synth` (non rejoués) |
| `ui6.js` | `GTS3.ghi`, `GTS3.GHI`, `GTS3.GHIConfig` | `GTS3.initGhiUI` (#43) ; IIFE directe (`integration`) | oui | `test-browser-higts` (non rejoué) |
| `ui6-bootstrap.js` [#43] | `GTS3.ghi`, `GTS3.initGhiUI` | doit suivre `ui6.js` | chargement du bundle | non |
| `head.html`, `standalone-shim.js` | — | — | oui | `test-v2-intact` (SHA) |
| `polysynth-params.js` [P] | — (pur ; contexte `vm`) | non chargé par `build.js`/`load.js` | **Aucun** | `tests/polysynth/test-params.js` |
| `polysynth-dsp.js` [P] | — (pur ; contexte `vm`) | non chargé par `build.js`/`load.js` | **Aucun** | `tests/polysynth/test-dsp.js` |
| `build.js` | liste ordonnée des sources (`V3_CORE`/`V3`/`APP_*`/UI) + `src/head.html` | concatène dans **un seul scope global** | outil | `test-build-bundle-split` (4/6 échecs sur #43 sans rebuild) |
| `tests/v3/load.js` | liste ordonnée `FILES` (recopiée de `build.js`) + `TextEncoder` | `vm` sans DOM | — | toutes les suites Node V3/GHI |

---

## 8. Cycles et couplages critiques

Aucun module n'utilise `import`/`export` : **le graphe statique est un ordre de concaténation**. Les « cycles » sont donc des cycles d'appel/référence par globals, pas des cycles d'import.

### 8.1 Cycles réels ou quasi-cycles

| # | Boucle | Mécanisme | Risque |
|---|---|---|---|
| C-1 | `audio.js` ⇄ `ui5.js` (et `ui4.js`) | `audio.js` appelle `scheduleTick`/`midiSend` (globals) que `ui4` puis `ui5` remplacent ; `ui5` lit `ac`, `scheduleTick`, `tickEvents`, `midiSend` d'`audio.js` ; `sched()` → `scheduleTick` → `ui5` → `runtime` → `synth3` | **Couplage circulaire par globals** : toute réorganisation de `build.js` ou toute extraction de module casse le câblage sans erreur de chargement. |
| C-2 | `tickEvents` ⇄ GHI | `ghi-adapter` remplace le global `tickEvents` ; le wrapper appelle `GTS3._rawTick` puis le filtre GHI ; `GTS3.v2.rawTickEvents` contourne le wrapper | Si un second filtrage passe par `EventPipeline`, **double application** ; un seul wrapper possible (« premier installateur gagne »). |
| C-3 | `core3.js` ⇄ `engine.js`/`styles.js` | `GTS3.v2` référence des globals V2 définis avant lui, résolus à l'appel | Dépend de l'ordre `engine → styles → core3` ; pas de cycle au sens strict mais couplage fort ; V2 ne connaît pas V3. |
| C-4 | `ui4` → `ui5` → `ui4.v4Tick` | `ui5` capture `scheduleTick = ui4.wrapper`, mais en mode GTS n'appelle pas `i5_scheduleTick` : il appelle directement `v4Tick` (fonction `ui4`) puis `midiSend` (enveloppé par `ui4`) | Le comportement dépend du fait que `ui5` est chargé **après** `ui4` et que `v4Tick` est un global ; pas de test de cet ordre. |
| C-5 | `serialize.js` → `TrackModel` | `toProject`/`sanitizeProject` appellent `GTS3.TrackModel.sanitize` (n'existe pas dans `integration`) | Dans `integration`, `serialize.js` ne contient pas cette branche ; dans `#43`, `TrackModel` doit être chargé avant l'appel (il l'est avant dans l'ordre, et défini avant `ui2`). |
| C-6 | `instrument-runtime` → `event-pipeline` → `event-identity` | Chaîne unidirectionnelle ; le registre est injecté (inversion de contrôle) | Aucun cycle ; mais `runtime.processTick` lit `GTS3.v2.rawTickEvents` qui contourne le wrapper GHI, alors que `runtime.processEvents` reçoit des événements **déjà filtrés** par l'app : deux sémantiques de filtrage coexistent. |
| C-7 | `ui5.i5Engine()` → `synth3.create` + registre + runtime | Le moteur, le registre et le runtime sont créés ensemble et stockés dans `I5` ; aucun `dispose` | Si `I5.eng` était recréé, le registre resterait lié à l'ancienne instance (le code ne recrée `registry`/`runtime` que s'ils sont nuls). |
| C-8 | `ui6` → `GTS3.ghi` ; `ghi-adapter` → `GTS3.onFault` | `ui6` lit et écrit le singleton ; l'adaptateur branche `onFault` sur `disable()` de son instance | Le panneau UI et le filtre effectif sont couplés par un singleton ; pas de multi-instance UI. |

### 8.2 Points de rupture par ordre / chargement

1. `ui6-bootstrap.js` n'existe que dans `#43` : dans `integration`, `ui6.js` s'auto-initialise ; toute fusion partielle de #36/#43 sans l'autre casse le panneau GHI ou son amorçage.
2. `tests/v3/load.js` recopie la liste des modules à la main : ajouter un module à `build.js` sans `load.js` (ou l'inverse) crée un écart bundle/tests silencieux. `polysynth-*.js` illustre exactement cet écart (présents dans les tests dédiés, absents des deux listes).
3. `build.js` et `tests/v3/load.js` de `#43` n'incluent pas `polysynth-*` : la branche PolySynth ne peut pas être chargée par `load()` sans modification.
4. `dist/gts3-engine.js` et `index.html` de `#43` sont les snapshots d'`integration` : `test-build-bundle-split` échoue (`G.createGhiFilter is not a function`), ce qui est cohérent avec l'absence de rebuild mais interdit toute conclusion sur le bundle à partir de ces artefacts.
5. Les modules V2 (`engine.js`, `styles.js`, `audio.js`, `standalone-shim.js`) et `tests/golden/golden-v21.json` sont figés par SHA-256 (`tests/v3/test-v2-intact.js`) : toute correction V2 passe par une décision explicite et une mise à jour du test de verrouillage.

### 8.3 Dépendances implicites non déclarées (globals V2 lus par les modules applicatifs)

| Fichier | Globals / objets externes lus (hors `GTS3`) |
|---|---|
| `audio.js` | `S`, `PS`, `stepSec`, `swingOff`, `tickEvents` (global mutable), `ac` (créé ici) |
| `ui1.js` | `S`, `PS`, `playing`, `undoStack`/`redoStack`, `buildTracks`, `refreshControls`, `syncFx`, `changed` |
| `ui2.js` | `S`, `PS`, `GTS3.*`, `exportFiles`, `makeZip`, `saveFile`, `$`, `msg`, `noteSummary` |
| `ui3.js` | `S`, `GTS3.*`, `$`, `h`, DOM |
| `ui4.js` | `S`, `PS`, `V4` (défini ici), `scheduleTick`/`sched`/`startPlay`/`stopPlay`/`midiPump`/`midiSend` (remplacés ici), `ac`, `v4OffNow`, `sendQueue` |
| `ui5.js` | `S`, `PS`, `ac`, `initAudio`, `internal`, `playing`, `stepSec`, `swingOff`, `tickEvents`, `midiSend`, `voice` (remplacé), `scheduleTick` (remplacé), `v4Tick`, `v4WithBpm`, `V4`, `changeSkin`, `applySkin`, `$`, `h`, `msg` |
| `ui6.js` | `S`, `GTS3.ghi`, `GTS3.GHI`, `GTS3.GHIConfig`, `$` |
| `synth3.js` | aucun global hors `GTS3.synth` : reçoit `ac` en paramètre |

Ces lectures ne sont ni typées ni vérifiées par un lint ; elles sont la principale raison pour laquelle `tests/v3/test-portabilite.js` ne charge que les modules `src/v3/` (sans DOM ni Web Audio) et pas les fichiers `ui*`/`audio.js`/`synth3.js`.

---

## 9. Dépendances de build, de test et d'artefacts

```text
  src/head.html + src/*.js + src/v3/*.js
        │  (ordre de build.js, un seul scope global)
        ├──► index.html                      (snapshot hérité dans #43 et integration ; NON régénéré)
        ├──► dist/artifact-fragment.html     (idem)
        └──► dist/gts3-engine.js             (bundle portable : V2 + V3_CORE ; snapshot hérité)

  tests/v3/load.js ──► liste FILES (copie manuelle de l'ordre V3) ──► vm sans DOM
        ├── tests/v3/test-v3-*.js, test-ghi*.js, test-portabilite.js, test-event-*.js,
        │   test-instrument-*.js, test-track-model.js, test-v2-intact.js
        ├── tests/v3/test-build-bundle-split.js ──► lit dist/gts3-engine.js + index.html (échoue si non régénérés)
        └── tests/browser/*.js ──► Playwright + Chromium (non exécutables ici : binaire absent)
  tests/run-all.sh ──► node build.js (⚠ reconstruit index.html + dist/) puis suites
  tests/polysynth/*.js [P] ──► chargent src/v3/polysynth-*.js en vm séparé (hors load.js/build.js)
```

Dépendances des suites de test (extrait) :

| Suite | Dépend de |
|---|---|
| `test-v2-intact` | SHA-256 de `src/engine.js`, `styles.js`, `audio.js`, `standalone-shim.js`, `tests/golden/golden-v21.json` (échec si export CRLF) |
| `test-portabilite` | `load.js`, absence de DOM/Web Audio ; vérifie que `src/v3/` ne lit les globals V2 que via `GTS3.v2` |
| `test-ghi-contract` / `test-ghi-portable-context` | `ghi-core`, `ghi-config`, `ghi-filter`, `ghi-adapter`, `engine.js` ; le second vérifie que `GHIConfig.sane` ne requiert pas `GTS3.v2` |
| `test-event-pipeline` / `test-event-identity` / `test-instrument-*` / `test-track-model` | `load.js` (#43), modules runtime, doubles audio `{trigger()}`, doubles MIDI `{send()}` |
| `test-build-bundle-split` | `dist/gts3-engine.js` (portable) et `index.html` (application) — **dépend d'un rebuild préalable** |
| `test-browser-*` | Playwright + Chromium + sources ou `index.html` |
| `tests/polysynth/*` | `polysynth-params.js`, `polysynth-dsp.js`, harnais/FFT locaux ; aucun autre module |

---

## 10. Matrice d'appels synthétique (qui appelle quoi, dans l'application)

| Fonction / API | Définie dans | Appelante réelle dans l'app | Statut |
|---|---|---|---|
| `tickEvents(S,P,B,tk)` | `engine.js` (+ wrapper GHI) | `audio.scheduleTick`, `ui5.scheduleTick`, `renderEvents` (export) | **Actif** (chemin unique lecture + export) |
| `GTS3.v2.rawTickEvents` | `core3.js` | `event-pipeline.tickEventsWithPipeline`, `runtime.processTick` | Inactif dans l'app |
| `GTS3.v2.installTickFilter` | `core3.js` | `ghi-adapter` (au chargement) | **Actif** (effet de bord) |
| `voice(e,when,sd)` | `audio.js`, remplacé par `ui5` | `audio.scheduleTick` (mode V2) | Actif en mode V2 ; court-circuité en mode GTS |
| `scheduleTick(tk,t0)` | `audio.js` → `ui4` → `ui5` (remplacements successifs) | `audio.sched` (binding tardif) | **Actif** (chaîne de 2 wrappers) |
| `midiSend(e,when,sd)` | `audio.js` → `ui4` | `ui5.scheduleTick`, `audio.scheduleTick` | **Actif** |
| `GTS3.synth.create(ac,opts)` | `synth3.js` | `ui5.i5Engine()` (paresseux, 1 instance) | **Actif** |
| `engine.trigger(e,when,sd)` | `synth3.js` | `instrument-registry.dispatch` → `runtime.processEvents` → `ui5.scheduleTick` (mode GTS) | **Actif** |
| `engine.dispose()` | `synth3.js` (#43) | Personne | Inactif |
| `GTS3.synth.cc/noteOn/noteOff/pitchBend/modWheel/allNotesOff` | `synth3.js` | `ui5.i5Msg` (entrée MIDI instrument), vumètre `analyser` | **Actif** (entrée MIDI) |
| `GTS3.createInstrumentRegistry()` / `register` | `instrument-registry.js` | `ui5.i5Engine()` (6 entrées → même `I5.eng`) | **Actif** |
| `registry.dispatch` | `instrument-registry.js` | `instrument-runtime.processEvents` | **Actif** |
| `GTS3.createInstrumentRuntime()` | `instrument-runtime.js` | `ui5.i5Engine()` (sans pipeline, sans `onUnrouted`) | **Actif** |
| `runtime.processEvents` | `instrument-runtime.js` | `ui5.scheduleTick` (mode GTS) | **Actif** |
| `runtime.processTick` / `processTrackTick` | `instrument-runtime.js` | Personne | Inactif dans l'app |
| `GTS3.TrackModel.sanitize` | `track-model.js` (#43) | `serialize.toProject` / `sanitizeProject` | **Actif** (données seulement) |
| `GTS3.TrackModel.compile` / `eventsAtTick` | `track-model.js` (#43) | Personne (hors tests) | Inactif dans l'app |
| `GTS3.createEventPipeline` | `event-pipeline.js` (#43) | `instrument-runtime` (créé vide, non alimenté) | Inactif (aucun filtre) |
| `GTS3.createGhiFilter` | `ghi-filter.js` (#43) | `ghi-adapter` (singleton unique) | **Actif** (singleton) |
| `GTS3.ghi.filter` (via wrapper `tickEvents`) | `ghi-filter.js` | `tickEvents` enveloppé (chaque tick) | **Actif** |
| `GTS3.toProject` / `sanitizeProject` / `exportV2` | `serialize.js` | `ui2` (import/export/boot) ; `ui3` (`exportV2`) | **Actif** |
| `GTS3.transport.*` / `GTS3.midi.*` / `GTS3.cc.*` | `transport.js`, `midi3.js`, `cc.js` | `ui4` (wrappers V3) | **Actif** (Web MIDI simulé / non validé C-M) |
| `GTS3.dna.*` / `relations.*` / `grammars.*` / `run/analyze/applyCompose` | modules V3 | `ui3` (panneau composition) | **Actif** |
| `GTS3.v2.trackIds()` | `core3.js` | `ui5.i5Engine()` (boucle d'enregistrement des 6 rôles) | **Actif** |
| `GTS3.midi.sanitizeConf` / `GHIConfig.sane` | `midi3.js` / `ghi-config.js` | `serialize.js` | **Actif** |
| primitives PolySynth | branche `[P]` | Personne dans l'app | Inactif / non intégré |

---

## 11. Correspondance Git des dépendances (quelle branche apporte quoi)

| Brique | `main` | `integration` `3221f2a6` | `#43` `dad1f52d` | PolySynth `2a8cf36` | PR / docs |
|---|---|---|---|---|---|
| `engine.js`, `styles.js`, `audio.js`, `ui1`–`ui4`, `ui6`, `synth3` (sans `dispose`), `head.html`, shim | Non (hors workbench) | Oui | Oui | Oui | — |
| `core3.js` (`GTS3.v2`, `installTickFilter`) | Non | Oui (sans `rawTickEvents`) | Oui (+ `rawTickEvents`) | Oui | #12, #31 |
| `dna/relations/grammars/grammar-hardtek/compose/cc/midi3/transport/ports/serialize` (sans `v3tracks`) | Non | Oui | Oui | Oui | dev.3 / #36 |
| `ghi-core/ghi-config/ghi-adapter` (sans factory) | Non | Oui (`ghi-adapter` ancien) | Oui (adaptateur mince) | Oui | #28, #29, #36 |
| `ghi-filter.js` (fabrique + `dispose`) | Non | **Non** | Oui | Oui | #12, #27, #34, #36 |
| `ui6-bootstrap.js` | Non | **Non** | Oui | Oui | #36 |
| `serialize.js` avec `v3tracks` | Non | **Non** | Oui | Oui | #42 |
| `event-identity.js` | Non | **Non** | Oui | Oui | #37 |
| `instrument-registry.js` | Non | **Non** | Oui | Oui | #38 |
| `synth3.dispose()` + `assertActive` | Non | **Non** | Oui | Oui | #39 |
| `event-pipeline.js` (runtime) + `instrument-runtime.js` | Non | **Non** (l'EventPipeline isolé de #4/#30 n'est pas dans `integration`) | Oui | Oui | #30, #40 |
| `ui5.js` avec runtime/registre | Non | Non (version sans runtime) | Oui | Oui | #41 |
| `track-model.js` | Non | **Non** | Oui | Oui | #42 |
| `polysynth-params.js`, `polysynth-dsp.js`, `tests/polysynth/*` | Non | Non | Non | **Oui** | branche isolée (rapport PHASE 1B) |
| Mixer / routing / FX par piste / drumkits / tonal / modulation / groove | Non | Non | Non | Non | specs #16, #44 (Draft) |

---

## 12. Synthèse des risques de dépendances

| Risque | Où | Effet |
|---|---|---|
| Scope global unique + ordre de concaténation porteur de sens | `build.js`, `load.js`, tous `ui*` | Pas de graphe de modules vérifié ; extraction ou réordonnancement = panne silencieuse |
| Wrappers successifs de fonctions globales (`scheduleTick`, `voice`, `midiSend`, `sched`, `startPlay`, `stopPlay`, `midiPump`) | `ui4.js`, `ui5.js` sur `audio.js` | Comportement dépendant de l'ordre de chargement, non testé |
| Global `tickEvents` remplacé par GHI | `core3.js`, `ghi-adapter.js` | Un seul wrapper possible ; risque de double filtrage avec `EventPipeline` |
| Moteur, registre et runtime créés ensemble dans `I5` sans `dispose` | `ui5.js` | Cycle de vie non maîtrisé ; recréation = registre obsolète |
| `TrackModel`/`compile`/`processTrackTick` + `EventPipeline` orphelins dans l'app | `#43` | API déclarées, non utilisées ; dette de conception |
| Réglages sonores hors projet (`gts3-*`) | `ui5.js` | Persistance/hydratation incomplètes |
| Deux graphes audio complets vers `ac.destination` | `audio.js` vs `synth3.js` | Master dupliqué, FX V2 sans effet en mode GTS |
| Bundles/artefacts non régénérés (`dist/*`, `index.html`) | `#43` | `test-build-bundle-split` échoue ; les artefacts ne reflètent pas les sources |
| Modules PolySynth hors listes de chargement | `[P]` | Aucune intégration réelle ; risque d'oubli lors d'un futur branchement |
| Dépendance des tests à l'état de l'export (CRLF vs LF) | `test-v2-intact` | Faux échecs SHA-256 si `core.autocrlf=true` |

Recommandations détaillées et tâches suivantes : voir `docs/HI-GTS-TECHNICAL-AUDIT-V1.md` §8 et §10.
