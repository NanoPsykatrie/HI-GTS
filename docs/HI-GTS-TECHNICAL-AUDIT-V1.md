# HI-GTS — Audit technique transversal V1

**Date :** 2026-12-25  
**Branche d'audit :** `audit/hi-gts-technical-audit-v1-2026-12-25` (créée depuis `main` @ `69ef215d1bc72fcda668857e08f9f26c2cfe8047`)  
**Worktree d'audit :** `C:\DEV\HI-GTS-audit`  
**Nature :** audit en lecture seule. Aucune fonctionnalité développée, aucune source modifiée, aucun artefact `dist/*`/`index.html` reconstruit, aucun worktree existant touché.  
**Livrables :** ce document + `docs/HI-GTS-DEPENDENCY-MAP-V1.md`.

---

## 1. Résumé exécutif

HI-GTS n'est pas un produit inachevé à un seul endroit : c'est une **pile de couches historiques** dont la plus récente n'est ni fusionnée ni branchée jusqu'au bout.

| Constat | Preuve principale |
|---|---|
| `main` ne contient **aucun code applicatif** (`workbench/` absent) : uniquement la documentation, les archives et le prototype `03-SYNTH/prototypes/synth-engine-v2.js`. | Inventaire Git §3 ; `git ls-tree main` |
| Le code vivant est sur `origin/integration/higts-dev3-ghi` @ `3221f2a6` (candidat expérimental, non promu). | `INTEGRATION-STATUS.md` |
| La pile runtime multi-pistes (#37 → #43, tête `dad1f52d`) est **empilée en Draft** au-dessus d'`integration` et n'est **pas fusionnée**. `#43` contient tous les modules des PR précédentes. | PR #37–#43 ; export `te-gen-lf` |
| Le seul vrai runtime multi-pistes existant (`TrackModel`, registre d'instances, runtime, pipeline, identité) est **testé unitairement** (Node, doubles audio/MIDI) mais **non utilisé** par l'UI ni par le générateur live : l'application enregistre les 6 rôles V2 vers **une seule** instance GTS Synth, et `processTrackTick`/`TrackModel.compile` ne sont appelés par personne dans l'application. | `src/ui5.js` L39–51, L65–81 ; docs #42/#43 |
| Le live réel repose sur : `engine.js` + `styles.js` (V2, intacts) → `tickEvents()` → `synth3.js` (GTS Synth) via `ui5.js`, et `audio.js` (V2) reste le fallback. `ui4.js` enveloppe transport/MIDI V3. | `build.js`, `audio.js`, `ui4.js`, `ui5.js` |
| Il n'existe **ni mixer, ni routage audio par piste, ni FX par piste** : `mixer` dans `TrackModel` est **déclaratif** ; `audio.js` a un bus/delay globaux et `synth3.js` sa propre chaîne master ; les deux sont connectés à `ac.destination`. | `src/audio.js` L13–23 ; `src/synth3.js` ; docs #42 |
| Les événements **ne sont pas annulables** après planification : aucun `cancel`/retrait dans le pipeline, le runtime ou les moteurs ; seuls `allNotesOff()`/`dispose()` et le filtre d'entrée `i5Targets()` existent. | `event-pipeline.js`, `instrument-runtime.js`, `synth3.js` |
| La **restauration runtime est absente** : le projet restaure des données (`S`, `dna`, `v3midi`, `v3ghi`, `v3tracks`), jamais les instances audio, le registre, les séquences compilées ou le graphe de mixage. Les réglages GTS Synth (`gts3-sound`, `gts3-inst`) vivent en `localStorage` **hors projet**. | `serialize.js`, `ui2.js`, `ui5.js` L5–8, L94 |
| **GHI** est opérationnel comme couche de requantification harmonique locale (acide/lead) via un **singleton et un wrapper global** de `tickEvents` ; la fabrique par instance et l'`EventPipeline` existent mais ne sont pas le chemin de l'application. | `ghi-adapter.js`, `ghi-filter.js`, `core3.js`, `ui6-bootstrap.js` |
| **Groove Intelligence** n'existe qu'à l'état d'**étude documentaire** (PR #44, Draft, non fusionnée). Aucun code. | PR #44 |
| **PolySynth** (PHASE 1B) : seules des **primitives** (`polysynth-params.js`, `polysynth-dsp.js`) et leurs tests existent sur une branche isolée non poussée, non chargée par `build.js`/`load.js`. Aucun moteur, aucun Voice Manager, aucun AudioWorklet, aucune chaîne FX, aucun test navigateur. | Rapport `POLYSYNTH-DSP-AUDIT-V1.md` |
| Les niveaux `listened` et `hardware-validated` sont **vides** ; les tests navigateur n'ont pas pu être rejoués dans cet audit (binaire Chromium absent) et ne sont donc rapportés que comme preuves documentaires. | §2.3 |

**Verdict par niveaux d'évidence (vocabulaire `CONTRIBUTING.md`) :**

- **Implemented** : CORE V2, V3 portable (DNA, relations, grammaires, composition, MIDI/transport/CC, sérialisation), GTS Synth, GHI, pile runtime #37–#43, primitives PolySynth.
- **Unit-tested** : tout ce qui précède sauf le runtime navigateur/audio réel ; résultats §4.
- **Integration-tested** : bundle #43/`integration` via `tests/v3/load.js` (moteur sans DOM) ; **pas** d'intégration app→runtime multi-instances.
- **Browser-tested** : preuves documentaires uniquement (docs 23/25, rapports PR), non rejouées ici.
- **Simulated** : MIDI (faux port), doubles audio du runtime.
- **Listened / Hardware-validated** : aucun.
- **Proposed** : mixer, routage/FX par piste, groove intelligence, moteur PolySynth, plugin.

---

## 2. Périmètre, méthode et niveaux d'évidence

### 2.1 Arbres réellement examinés

| Arbre | Référence | Usage dans l'audit |
|---|---|---|
| `main` | `69ef215d1bc72fcda668857e08f9f26c2cfe8047` | Documentation de référence, contrats, politique qualité, inventaire Git. |
| `origin/integration/higts-dev3-ghi` | `3221f2a6f39712ae3b6ab8d013f8777765ec0b20` | État du code applicatif de référence (candidat d'intégration). Export LF `exp/integration-lf`. |
| `origin/feat/v3-track-event-generation-2026-12-24` (PR #43) | `dad1f52dcb446dabd7dd70c4a3719a8b41b68041` | Tête de la pile runtime #37→#43. Export LF `exp/te-gen-lf`. |
| Branches de la pile runtime #37–#42 | `be73609a`, `c35a0033`, `c9031394`, `c83aa05b`, `ebd37c93`, `a53b1abc` | Exports ciblés pour vérifier la chaîne linéaire des PR. |
| Branches GHI #27–#36, #12, #4, #24, #26 | exports ciblés | Vérification des diffs et de la généalogie. |
| `feat/polysynth-engine-v1-2026-12-25` | `2a8cf36` (base `dad1f52`) | Worktree `C:\DEV\HI-GTS-polysynth` : primitives, tests, rapport PHASE 1B. |
| PR docs-only #15, #16, #21, #44 et worktree groove | `c18d4356`, `9fd79040`, `0b50081e`… | Séparation « spécifié » / « implémenté ». |

Tous les exports ont été réalisés par `git -c core.autocrlf=false archive` puis extraction dans un dossier temporaire. **Piège vérifié :** un export avec `core.autocrlf=true` fait échouer à tort `tests/v3/test-v2-intact.js` (5/11 échecs sur les SHA-256 de `src/engine.js`, `src/styles.js`, `src/audio.js`, `src/standalone-shim.js`, `tests/golden/golden-v21.json`) ; le même test passe **11/11** sur l'export LF. Les résultats ci-dessous viennent exclusivement d'exports LF.

### 2.2 Niveaux d'évidence

Conformément à `CONTRIBUTING.md` : **Implemented** (le code existe), **Unit-tested** (tests unitaires exécutés et verts), **Integration-tested** (composants connectés testés ensemble), **Browser-tested** (vrai navigateur, pas un mock), **Listened** (écoute humaine), **Hardware-validated** (matériel MIDI/audio physique), **Proposed** (conception seule), **Simulated** (mocks).

Règle appliquée dans ce rapport : **« opérationnel » n'est jamais coché sur la seule présence d'une classe ou d'une API** ; il exige (a) un appel effectif dans le chemin d'exécution de l'application et (b) un test reproductible exécuté ou documenté avec sortie. Dans la matrice (§6), `Opérationnel` vaut `OUI`, `PARTIEL`, `NON` ou `NON (spec)`.

### 2.3 Ce que cet audit n'a pas fait

- **Aucun build** : `node build.js`, `tests/run-all.sh` et toute reconstruction de `index.html`/`dist/*` n'ont pas été lancés (interdits par la mission). Les artefacts des exports restent donc les snapshots hérités.
- **Aucun test navigateur rejoué** : `tests/v3/test-browser-synth.js` échoue au lancement car le binaire Chromium de Playwright est absent (`C:\Users\User\AppData\Local\ms-playwright\chromium_headless_shell-1260\...` inexistant). Les résultats `browser-tested` cités sont ceux des documents du dépôt, pas des mesures de cet audit.
- **Aucune écoute, aucun DAW, aucun matériel MIDI/audio** : niveaux `listened` et `hardware-validated` non renseignés, par construction.
- **Aucun test de charge/CPU** ni de rendu audio temps réel.
- Les tests de la branche PolySynth (324 + 706 assertions) sont ceux du rapport PHASE 1B ; ils n'ont pas été relancés dans cet audit.

### 2.4 Environnement d'exécution des tests

| Élément | Valeur |
|---|---|
| OS / shell | Windows, PowerShell |
| Node.js | v22.24.0 (`higts-tools\node-v22.24.0-win-x64\node.exe`) |
| Python (validation MIDI) | 3.13.17 embarqué |
| Git | `git.exe` de GitHub Desktop 4.0.1 |
| Playwright | module présent, **binaire Chromium absent** |
| Répertoire courant | `workbench/higts-dev4` de chaque export |

---

## 3. Inventaire Git et état des branches

### 3.1 Références et worktrees (capture 2026-12-25)

| Référence / worktree | SHA court | Rôle |
|---|---|---|
| `main` / `C:/DEV/HI-GTS` | `69ef215d` | Docs, archives, prototypes ; pas de `workbench/`. |
| `C:/DEV/HI-GTS-audit` | `69ef215d` | Worktree d'audit, branche `audit/hi-gts-technical-audit-v1-2026-12-25`. |
| `C:/DEV/HI-GTS-ghi-filter` | `6b82967` | Worktree `core/ghi-filter-2026-12-23`, 23 modifications locales préexistantes **non touchées**. |
| `C:/DEV/HI-GTS-groove-study` | `c18d435` | Worktree étude groove (PR #44). |
| `C:/DEV/HI-GTS-polysynth` | `2a8cf36` | Worktree PolySynth ; 3 artefacts générés modifiés non commités (`dist/artifact-fragment.html`, `dist/gts3-engine.js`, `index.html`). |
| `origin/integration/higts-dev3-ghi` | `3221f2a6` | Base d'intégration (après merge PR #7), candidat expérimental. |
| `origin/feat/v3-track-event-generation-2026-12-24` | `dad1f52d` | PR #43, tête de pile runtime. |

### 3.2 Pull requests (API GitHub, lecture anonyme)

39 PR : **32 ouvertes** (31 Draft + 1 ouverte non Draft : #20 docs) et **7 fermées** dont 4 fusionnées (#6, #7, #8, #9) et 3 fermées sans fusion (#32, #33, #35, remplacées par #34, #36).

- **Pile runtime V3 (toutes Draft, ciblent `integration/higts-dev3-ghi`)** :  
  #37 `event-identity` (`be73609a`) → #38 `instrument-registry` (`c35a0033`) → #39 `synth-lifecycle` (`c9031394`) → #40 `instrument-runtime` (`c83aa05b`) → #41 `app-scheduler` (`ebd37c93`) → #42 `track-instance-model` (`a53b1abc`) → #43 `track-event-generation` (`dad1f52d`).
- **Pile GHI (Draft, `integration`)** : #27 `alias-isolation` → #28 `config-injection` → #29 `runtime-context` → #30 `event-pipeline` → #31 `explicit-tick` → #34 `portable-context` → #36 `build-split` ; #12 `factory-proto` est un ancêtre commun (branche `feat/ghi-filter-factory-prototype`, `ceb34c9b`). Ces commits sont aussi contenus dans #37→#43.
- **Fixes synth MIDI (Draft, `integration`)** : #24 `synth-midi-controls` (`3be8537a`), #26 `midi-route-release` (`db9b6fb7`).
- **Docs / specs / audits (Draft, `main`)** : #1, #10, #11, #14, #15 (Bass/style), #16 (roadmap 8+ rôles, 7 fichiers), #21 (audit synth indépendant), #22 (audit validation bass), #44 (étude groove, 7 fichiers) ; #3, #13, #4 (#4 cible `architecture/core-ghi-foundation-2026-12-23`, prototype pipeline).
- **PR #2** : `integration/higts-dev3-ghi` → `main` (Draft, non fusionnée). **#5** : sonde audio CI, Draft.

Conséquence : **le code de travail n'est accessible sur aucune branche `main` ; il est réparti entre `integration` et des branches Draft non fusionnées.** La branche PolySynth part de #43, pas d'`integration`.

### 3.3 Divergence `integration` ↔ #43

`#43` contient tous les modules de #37→#42 ; `integration` ne contient **aucun** d'eux. `integration` a par ailleurs divergé de la base de merge de #43 (`f07fcfb2`, après PR #7). Une fusion de #43 dans `integration` n'est donc ni automatique ni anodine : elle doit être décidée et testée par le propriétaire (hors périmètre de cet audit).

---

## 4. Tests réellement exécutés dans cet audit

Tous les tests ciblés ont été lancés directement avec Node sur les exports LF, **sans** `run-all.sh` ni `build.js`.

### 4.1 Intégration (`3221f2a6`, `exp/integration-lf`)

| Test | Résultat |
|---|---|
| `tests/v3/test-v2-intact.js` | **11/11** |
| `tests/v3/test-portabilite.js` | 33 OK |
| `tests/v3/test-v3-unit.js` | 126 OK |
| `tests/v3/test-v3-compat.js` | 59 OK |
| `tests/v3/test-v3-musical.js` | 14 OK |
| `tests/v3/test-v3-transport.js` | 55 OK |
| `tests/v3/test-v3-cc.js` | 33 OK |
| `tests/v3/test-v3-audit.js` | 30 OK |
| `tests/v3/test-v3-midi-limites.js` | 44 OK |
| `tests/ghi/test-ghi.js` | 67 OK |
| `tests/test-engine.js` | 41/41 |
| `tests/test-v2.js` / `test-v21.js` | 30/30 ; 17/17 |
| `tests/test-golden.js` | 3 OK |
| `tests/test-b1.js` / `test-b4.js` / `test-b2-unit.js` | 7 ; 6 ; 11 OK |
| Validation MIDI Python (`acid`, `hardtek`, `core`, `tribe`) | exit 0 pour les 4 (« Durées de piste distinctes : [15360] -> OK ») |

### 4.2 Tête de pile runtime #43 (`dad1f52d`, `exp/te-gen-lf`)

| Test | Résultat | Commentaire |
|---|---|---|
| `tests/v3/test-v2-intact.js` | **11/11** | |
| `tests/v3/test-portabilite.js` | **47/47** | 33 → 47 avec les nouveaux modules. |
| `tests/v3/test-v3-unit.js` | 126 OK | |
| `tests/v3/test-v3-compat.js` | 59 OK | |
| `tests/v3/test-v3-musical.js` | 14 OK | |
| `tests/v3/test-v3-transport.js` | 55 OK | |
| `tests/v3/test-v3-cc.js` | 33 OK | |
| `tests/v3/test-v3-audit.js` | 30 OK | |
| `tests/v3/test-v3-midi-limites.js` | 44 OK | |
| `tests/ghi/test-ghi.js` | 67 OK | |
| `tests/v3/test-event-pipeline.js` | **31 réussites, 0 échec** | |
| `tests/v3/test-event-identity.js` | **16 réussites, 0 échec** | |
| `tests/v3/test-instrument-registry.js` | **22 réussites, 0 échec** | |
| `tests/v3/test-instrument-runtime.js` | **13 réussites, 0 échec** | |
| `tests/v3/test-track-model.js` | **18 réussites, 0 échec** | |
| `tests/ghi/test-ghi-contract.js` | **37 OK** | |
| `tests/ghi/test-ghi-portable-context.js` | **10 OK** | |
| `tests/v3/test-build-bundle-split.js` | **4 échecs / 6** | Attendu sans rebuild : `dist/gts3-engine.js`/`index.html` sont les snapshots hérités d'`integration` et ne contiennent pas les nouveaux modules (`TypeError: G.createGhiFilter is not a function`). Ne pas reconstruire pendant l'audit. |
| `tests/v3/test-browser-synth.js` | **non exécuté (exit 1)** | Échec au lancement : binaire Chromium Playwright absent. |

### 4.3 PolySynth (`feat/polysynth-engine-v1-2026-12-25`, `2a8cf36`)

Résultats **du rapport PHASE 1B** (`docs/POLYSYNTH-DSP-AUDIT-V1.md`), non relancés ici : 324/324 assertions `polysynth-params`, 706/706 assertions `polysynth-dsp` ; `test-portabilite` 47/47 ; `test-v2-intact` 11/11. Aucun test d'intégration au bundle, aucun test navigateur, aucune écoute.

### 4.4 Ce qui n'a pas de test exécuté ici

- Scheduler audio réel (`audio.js` `sched`/`scheduleTick`/`voice`) et wrappers `ui4`/`ui5` : pas de test dans cet audit ; preuves navigateur documentaires uniquement.
- UI (`ui1`–`ui6`) : pas de test dans cet audit.
- Scénarios multi-instances réels dans l'application (2 instances, 2 pistes même rôle) : **aucun test n'existe**, ni dans les branches ni dans les docs.
- Tests C (Chrome + Web MIDI réel) et M (matériel) : **aucun résultat**, conformément aux docs 23/25.

---

## 5. Architecture réelle (telle que le code l'exécute)

### 5.1 Flux V2 historique (base de compatibilité)

```text
S (objet global, localStorage 'pgl1')
  │
  ├─ ui1.js  grille / inspecteur / undo-redo / changed() ── sauvegarde brute S (debounce 400 ms)
  ├─ ui2.js  boot, panneaux, import/export ── GTS3.sanitizeProject / GTS3.toProject
  │
  ├─ scheduleTick(tk,t0) [audio.js]
  │     └─ tickEvents(S,P,B,tk)  ── wrapper GHI installé par ghi-adapter (core3.v2.installTickFilter)
  │            ├─ voice(e,when,sd)  [audio.js, synthèse V2 : kick/clap/hat/perc/acid/lead] ──► bus global ─► waveshaper ─► compresseur ─► ac.destination
  │            └─ midiSend(e,when,sd) [file MIDI_HORIZON_MS=60, midiPump]
  │     └─ (avec ui4.js : wrappers V3 transport/CC + SendQueue + v4Tick)
  │
  └─ exportFiles / renderEvents ── même tickEvents ── SMF/ZIP (engine.js)
```

- `voice()` utilise `ac`, `bus`, `fx={cut,res,dly,vol}`, `dlySend`/`dlNode` **globaux** (un seul graphe pour tout le projet).
- `tickEvents()` **n'est pas pur** : avec évolution active, `evoBar()` mute `P` aux frontières de mesure (`P` est un accumulateur). Les tests d'identité lecture/export utilisent un `playState` neuf.
- `audio.js`, `engine.js`, `styles.js` sont **inchangés** (SHA-256 protégés par `test-v2-intact`).

### 5.2 GTS Synth et UI (couche « dev.3 »), intégrés dans `integration`

```text
ui4.js  enveloppe scheduleTick/sched/startPlay/stopPlay/midiPump/midiSend (V3 MIDI/transport/CC)
   │
synth3.js  GTS3.synth.create(ac,{params,ccMap}) ── instance unique créée paresseusement par ui5.i5Engine()
   │        strips internes (kick/clap/hat/perc/acid/lead) ──► mixBus ──► saturation/DC/comp/limiteur/clip ──► out ──► ac.destination
   │        FX propres (delay ping-pong, reverb IR, chorus, analyser) ; ACID mono persistante ; LEAD poly 8 voix
   │
ui5.js (enveloppe voice + scheduleTick) :
   scheduleTick(tk,t0) [mode I5.snd === 'gts', lecture interne] :
      events = tickEvents(S,PS.P,PS.B,tk)            // GHI global s'applique ici
      audioEvents = events.filter(e => !i5Targets().has(e.id))   // takeover clavier MIDI
      I5.runtime.processEvents(S, audioEvents, tk, when, sd)      // pipeline VIDE, registre 6 rôles -> MÊME I5.eng
      events.forEach(e => midiSend(e, when, sd))
      v4Tick(tk,t0)
```

- `ui5.js` enregistre `legacy-instrument:<role>` / `legacy-track:<role>` pour les 6 rôles V2, **tous avec `audio: I5.eng`** (la même instance). `I5.runtime = GTS3.createInstrumentRuntime({ registry: I5.registry })` : aucun pipeline custom, aucun `onUnrouted` branché.
- `voice` global est aussi enveloppé pour le « fallback V2 et les appels hors scheduler ».
- `ui4.js` enveloppe les fonctions globales **avant** `ui5.js` (ordre `build.js` : `ui4` → `synth3` → `ui5`) : le `scheduleTick` que `ui5` capture est déjà celui de `ui4`.
- Les réglages GTS Synth (`I5.params`, `I5.inst`, skin) sont stockés sous `localStorage['gts3-sound']`, `['gts3-inst']`, `['gts3-skin']` ; l'export « preset » est un fichier JSON séparé.

### 5.3 Pile runtime #37→#43 (présente dans #43, absente d'`integration`)

```text
TrackModel (S.v3tracks)                    EventIdentity            EventPipeline (filtres ordonnés)
  compile() -> sequence immuable             normalize/assert         add/remove/setEnabled/process/dispose
  eventsAtTick(tk,seed) -> événements        (roleId, trackId,        (anti-réentrance, filtre en erreur désactivé,
  {roleId,trackId,instrumentId,id,             instrumentId)            onError)
   eventId, note, vel, dur, offset…}
          │                                          │                              │
          ▼                                          ▼                              ▼
  createInstrumentRuntime({registry, pipeline?, identityResolver?, onUnrouted?})
     processEvents(S, events, tick, when, sd)   processTick(S,P,B,tick,when,sd)   processTrackTick(S,tracks|compiled,tick,when,sd,seed)
          │  identité -> pipeline -> assert -> registry.dispatch(event, when, sd) / dispatchMidi
          ▼
  createInstrumentRegistry()
     register({instrumentId,trackId,roles,audio?,midi?,enabled?,owned?})
     dispatchAudio/dispatchMidi/allNotesOff/clear/dispose — routage strict, AUCUN fallback
          │
          ▼
  audio.trigger(event, when, stepDuration)   [ex. GTS3.synth.create(...)]   |   midi.send(event, when, stepDuration)
```

Dans l'application (#43), seul `runtime.processEvents` est appelé, avec des événements V2 legacy et un pipeline vide ; `processTick`, `processTrackTick`, `TrackModel.compile`, plusieurs instances, le mixer déclaratif et `dispose()` du moteur ne sont **pas** utilisés.

### 5.4 GHI

```text
ghi-core.js (mathématiques, FilterContext privé, défauts)  ──►  ghi-filter.js : GTS3.createGhiFilter(config?) (instance isolée, dispose)
                                                                        │
ghi-adapter.js : instance singleton GTS3.ghi ── GTS3.onFault ── GTS3.v2.installTickFilter(filtre)   (effet de bord à l'import)
ui6-bootstrap.js (app seulement) : GTS3.initGhiUI(GTS3.ghi) ── ui6.js ── écrit GTS3.ghi + S.v3ghi
core3.js : GTS3.v2.rawTickEvents = tickEvents NON enveloppé (pour pipelines explicites)
```

- L'application utilise le **singleton** via le wrapper global de `tickEvents` ; `processEvents` passe par `tickEvents` (déjà filtré) et un pipeline vide. Le pipeline par instance (`GTS3.createEventPipeline`) n'est pas branché dans `ui5.js`.
- `#43` ajoute `rawTickEvents` et le cycle de vie `dispose` par instance ; l'adaptateur reste un singleton.

### 5.5 PolySynth (branche isolée, non chargée)

```text
src/v3/polysynth-params.js  (schéma 124 paramètres, 16 groupes, 37 fx.*, 27 destinations, 13 sources ; sanitize/applyParam/descriptors…)
src/v3/polysynth-dsp.js     (Rng/seedMix, polyBlep, Env ADSR, Lfo, SVF TPT, driveInput/saturateOutput/softLimit, hzFromMidi, clamp)
tests/polysynth/{harness,fft,test-params,test-dsp}.js
```

Aucune référence depuis `build.js`, `tests/v3/load.js`, `GTS3`, le registre, `TrackModel` ou la sérialisation. Le rôle `poly-synth` existe déjà dans `TrackModel.ROLES`, sans moteur associé.

---

## 6. Matrice de synthèse

Légende — **Présent** : code réellement présent dans l'arbre audité (préciser où). **Utilisé** : appelé par le chemin d'exécution réel de l'application (`ui2` boot → `scheduleTick`/`ui4`/`ui5`), pas seulement par un test ou une API. **Opérationnel** : `OUI` = relié au chemin réel **et** preuve de test reproductible ; `PARTIEL` = fonctionne dans un sous-ensemble (un rôle, un moteur, un mode) ou preuve incomplète ; `NON` = non relié / absent ; `NON (spec)` = spécifié seulement. **Testé** : ce qui a été exécuté ou documenté (U = unitaire Node, I = intégration bundle sans DOM, S = navigateur simulé documenté, L = écoute, M = matériel).

| Composant | Présent | Utilisé | Opérationnel | Testé | Limites |
|---|---|---|---|---|---|
| Musical Core V2 (`engine.js`, `styles.js`) | Oui — `integration`/`#43`/prototypes `main` | Oui (tous les ticks, exports) | **OUI** | U : `test-engine` 41/41, `test-v2` 30, `test-v21` 17, `test-golden` 3, `v3-unit` 126, `v3-compat` 59, `v3-musical` 14, `v3-transport` 55, `b1/b4/b2-unit` | `tickEvents` non pur (mute `P` via `evoBar`) ; 2 styles sur 4 sans moteur dédié (`genLegacy`) ; `nextOnDist` ignore la probabilité ; pas de transport MIDI Clock ; scope global unique ; SHA-256 figés |
| Event Generation V2 (`tickEvents/trackEvent/stepEvent/renderEvents`) | Oui — `engine.js` | Oui (lecture, export, runtime #43, GHI) | **OUI** | U/I : couvert par les suites ci-dessus | Non annulable ; 1 événement par rôle ; dépend de globals V2 ; identité legacy déduite du rôle (`legacyResolver`) |
| DNA V3 (`v3/dna.js`) | Oui | Oui (panneau composition `ui3`, sérialisation) | **OUI** | U : `v3-unit` 126, `v3-compat` 59 | Déterministe par graine ; pas d'usage runtime audio |
| Relations V3 (`v3/relations.js`) | Oui | Oui (`ui3` rapport/composition, `compose.js`) | **OUI** | U : `v3-unit` 126 | Portées inconnues signalées, pas de résolution ; pas de lien avec le moteur audio/mixer |
| Grammaires & composition V3 (`grammars.js`, `grammar-hardtek.js`, `compose.js`) | Oui | Oui via `ui3` (boutons composer/comparer) | **OUI** | U : `v3-unit` 126, `v3-musical` 14, `v3-audit` 30 | Grammaires procédurales branchées sur les pistes V2 (`S.tracks`) ; indépendantes du `TrackModel` ; pas de génération multi-instances |
| TrackModel (`v3/track-model.js`) | Oui — `#43` seulement | **Non** (ni UI, ni scheduler, ni générateur live) | **NON** (données + tests seulement) | U : `test-track-model` 18/0 ; `v3-compat` 59 via sérialisation | `eventsAtTick` ne lit que `pattern.steps` ; générateurs `style/algorithm/ai/external-midi` déclaratifs ; `instrumentId` unique interdit le partage d'un instrument par 2 pistes ; mixer déclaratif ; `compile`/`processTrackTick` non consommés ; `sample`/`external-midi` sans moteur |
| Event Identity (`v3/event-identity.js`) | Oui — `#43` | Oui dans le runtime #43 (appelé par `ui5` avec resolver legacy) | **PARTIEL** | U : `test-event-identity` 16/0 ; `test-instrument-runtime` 13/0 | Résolution legacy : 1 piste par rôle ; `id` = alias de `roleId` ; pas d'`eventId` de cycle de vie |
| Event Pipeline (`v3/event-pipeline.js`) | Oui — `#33/#34/#43` | **Non** dans l'app (pipeline vide dans `ui5`) ; oui dans `GTS3.tickEventsWithPipeline` explicite | **PARTIEL** | U : `test-event-pipeline` 31/0 | Filtres avant dispatch uniquement ; pas d'annulation d'événement déjà planifié ; pas de rollback d'un lot après dispatch ; anti-réentrance par rejet |
| Instrument Registry (`v3/instrument-registry.js`) | Oui — `#38/#43` | Oui dans l'app (#43) avec 6 entrées → 1 même moteur | **PARTIEL** | U : `test-instrument-registry` 22/0 | Pas de fallback (voulu) ; `owned:true` jamais utilisé par l'app ; aucun `dispose()` du registre dans l'app ; pas de routage mixer |
| Instrument Runtime (`v3/instrument-runtime.js`) | Oui — `#40/#43` | Oui (`processEvents` seulement, via `ui5` en mode GTS) | **PARTIEL** | U : `test-instrument-runtime` 13/0 | `processTick`/`processTrackTick` non appelés par l'app ; pipeline vide ; `onUnrouted` non branché ; doubles audio/MIDI uniquement, pas de test temps réel |
| Scheduler live (`audio.js` `sched/scheduleTick`, wrappers `ui4`/`ui5`) | Oui | Oui | **PARTIEL** | Aucun test unitaire du scheduler dans cet audit ; preuves navigateur documentaires (docs 14/20/23) non rejouées | Timer `setInterval` 25 ms, horizon 120 ms ; 2 `scheduleTick` empilés (`ui4` puis `ui5`) ; dépend de l'ordre de concaténation et de globals mutables ; pas de scheduler par piste |
| Scheduler / transport V3 (`v3/transport.js`, `ui4.js`) | Oui | Oui (master/slave/controller, routage MIDI, CC, SPP/Continue) | **PARTIEL** (MIDI simulé) | U : `v3-transport` 55, `v3-cc` 33, `v3-midi-limites` 44, `v3-audit` 30 | Web MIDI **simulé** ; SPP ignoré / Continue redémarre au début ; pas de NRPN/RPN ; niveau C/M aucun ; pas de transport MIDI Clock V2 |
| MIDI engine (`v3/midi3.js`, `cc.js`, `ports.js`, `audio.js` `midiSend/midiQ`, `synth3.js` MIDI in/CC) | Oui | Oui (export SMF, sortie MIDI live simulée, entrée MIDI instrument `ui5`) | **PARTIEL** | U/I : `v3-cc` 33, `v3-transport` 55, `v3-midi-limites` 44, validation Python SMF (4 exports) ; **Simulated** | Aucune validation Chrome réel ni matériel ; file MIDI 60 ms ; `midiQ` V2 global ; routes par piste dans `v3midi`, pas dans `TrackModel.midi` |
| Engine Factory / Instrument Instances (`GTS3.synth.create`, `dispose`) | Oui (`synth3.js`) | Oui — **une seule** instance globale, créée par `ui5.i5Engine()` | **PARTIEL** | U/I : `v3-synth` via suites ; **S** documenté (45 assertions `test-browser-synth`, non rejoué) ; `dispose` couvert par doc #39, non testé ici | Pas de fabrique multi-instances dans l'app ; pas de benchmark CPU/mémoire ; chaque instance reconstruit strips+FX+master complets ; `dispose` jamais appelé par l'app ; `test-browser-synth` non exécutable ici |
| Voice Management (`synth3.js` ACID mono, LEAD poly 8 voix) | Oui — interne à `synth3.js`, pas de Voice Manager générique | Oui (LIVE GTS Synth) | **PARTIEL** | S documenté (doc #39, `test-browser-synth` non rejoué) ; pas de test unitaire dédié | Vol de voix LEAD rudimentaire (`while non-released >= 8` → `kill`) ; pas de `protectHeld`/`repeatedNote`/`glide` unifiés malgré les paramètres PolySynth ; `allNotesOff`/`dispose` seulement ; pas de voix par piste |
| Synth Engines — GTS Synth (`src/synth3.js`, 317 l.) | Oui | Oui (mode `I5.snd='gts'`, défaut) | **PARTIEL** | I via bundle ; S documenté (preuves non rejouées) ; `v2-intact` 11/11 | Un seul moteur pour 6 rôles ; paramètres hors projet (`localStorage`) ; pas de polyphonie batterie/acid ; `trigger` n'accepte pas de `trackId` ; pas de scheduler d'annulation ; `dispose` non appelé |
| Synth Engines — V2 (`audio.js` `voice/vKick/vClap/vHat/vPerc/vAcid/vLead`) | Oui | Oui en mode « Simple/V2 » (`I5.snd!=='gts'`) ou hors GTS | **OUI** (mode V2) | U/I : `test-v2`/`v21`/golden pour les événements ; audio non testé unitairement ; preuves navigateur documentaires | Bus/délai globaux ; effets contrôlés par 4 sliders `fx` ; pas d'API par piste/instance ; voix Web Audio éphémères |
| Drum Engines | Pas de module dédié : `vKick/vClap/vHat/vPerc` dans `audio.js` et `kick/clap/hat/perc` dans `synth3.js` | Oui | **PARTIEL** (dans les 2 synthés) | S documenté ; aucun test unitaire DSP dédié | Pas de kits/sélection de drumkits (spécifié PR #16) ; pas de sample engine ; pas de voix séparées par piste ; pas de sortie par piste |
| Mixer | **Non** (seul `mixer` déclaratif dans `TrackModel` + `strips` internes à `synth3`) | Non | **NON (spec)** | U : `test-track-model` valide les champs `mixer` (déclaratif) | Aucun bus par piste/instance, pas de sends réels, pas de groupes, pas de master unifié ; `mixer.gain/pan/mute/solo` ignorés par le live ; specs PR #16 non implémentées |
| FX | Partiel : bus+delay globaux V2 (`audio.js`) ; delay/reverb/chorus master dans `synth3.js` | Oui (FX master GTS Synth) ; FX V2 inactifs en mode GTS (`voice` court-circuitée) | **PARTIEL** | S documenté ; aucun test unitaire FX | Pas de FX par piste ; pas de chaîne d'effets partagée ; les 37 `fx.*` PolySynth n'ont aucun moteur ; 4 sliders V2 `cut/res/dly/vol` ne pilotent pas GTS Synth ; 2 chaînes master coexistent |
| GHI (`ghi-core.js`, `ghi-config.js`, `ghi-filter.js`, `ghi-adapter.js`, `ui6.js`, `ui6-bootstrap.js`) | Oui (`ui6-bootstrap` seulement `#43`) | Oui — singleton via wrapper global `tickEvents` ; UI `ui6` ; `S.v3ghi` | **OUI** (singleton, acide/lead) | U : `test-ghi` 67, `test-ghi-contract` 37, `test-ghi-portable-context` 10, `v3-unit` 126 ; S documenté (`test-browser-higts` 25/25), L/M non | Singleton + effet de bord à l'import ; fabrique par instance non branchée dans l'app ; pipeline runtime vide ; pas de multi-instance live ; qualité musicale non écoutée |
| Groove Intelligence | **Non** — étude docs PR #44 uniquement | Non | **NON (spec)** | Aucun | Modèle de traits, protocole de mesure, Skill v0.2 proposée ; aucune ligne de code, aucune donnée mesurée dans l'app |
| Serialization (`v3/serialize.js`) | Oui | Oui (`ui2` import/export, `loadSaved`, autosave) | **OUI** | U/I : `v3-compat` 59 ; `test-track-model` 18 | `toProject`/`sanitizeProject` valident `v3tracks` ; autosave `ui1` écrit `S` **brut** (sans `toProject`) ; les paramètres/CC GTS Synth et le skin ne sont pas dans le projet ; export V2 supprime les données V3 |
| Hydration / restauration de projet (`ui2.loadSaved/adoptState`, `sanitizeProject`) | Oui | Oui au boot et à l'import | **PARTIEL** | U/I : `v3-compat` 59 ; boot navigateur non testé ici | Restaure des **données** seulement : aucune instance audio, aucun registre, aucune séquence compilée, aucun graphe de mixage ; `v3tracks` restauré mais ignoré par l'UI ; moteur GTS recréé à neuf avec les réglages `localStorage` |
| Session Management (`ui1` undo/redo, `localStorage['pgl1']`, `pgl1.corrupt`, `ui5` localStorage) | Oui | Oui | **PARTIEL** | I : `v3-compat` 59 ; pas de test de session navigateur ici | Undo/redo V2 en mémoire (JSON de `S`) ; pas d'undo des changements d'instances/mixer ; sauvegarde auto `S` brut ; 3 clés `localStorage` hors projet (`gts3-sound`, `gts3-inst`, `gts3-skin`) ; pas de gestion multi-projets |
| UI / intégration (`ui1`–`ui6`, `head.html`, `standalone-shim.js`) | Oui | Oui | **PARTIEL** | S documenté (`test-browser-v3` 39, `-midi` 44, `-synth` 45, `-dev3` 52, `higts-browser` 25) non rejoué ; aucun test UI ici | `ui5` mélange UI + cycle de vie moteur + registre + runtime + wrappers ; un seul moteur ; pas d'UI multi-pistes ni mixer ; pas d'UI PolySynth ; pas d'UI groove ; `ui3`/`ui6` écrivent dans `S` |
| Build & artefacts (`build.js`, `index.html`, `dist/*`) | Oui | Oui | **PARTIEL** | `test-build-bundle-split` **4/6 échecs** sur #43 (artefacts hérités non régénérés) ; `test-v2-intact` 11/11 | `#43` n'a pas régénéré `index.html`/`dist` ; l'ordre de concaténation porte des dépendances implicites ; `dist/gts3-engine.js` de `#43` est celui d'`integration` |
| PolySynth params (`polysynth-params.js`) | Oui — branche isolée `2a8cf36` | Non (absent de `build.js`/`load.js`) | **NON** (primitives validées, non intégrées) | U : 324/324 (rapport PHASE 1B) | Non chargé par l'app ; 37 paramètres `fx.*` sans moteur ; propriété tempo/master/mixer à arbitrer ; non poussé |
| PolySynth DSP (`polysynth-dsp.js`) | Oui — branche isolée | Non | **NON** (primitives validées, non intégrées) | U : 706/706 (rapport PHASE 1B), calculs en double précision Node | Pas d'oscillateur complet, pas de moteur, pas de Voice Manager, pas d'AudioWorklet, pas de test navigateur, pas d'écoute |
| Voice Manager dédié / AudioWorklet | **Non** | Non | **NON** | Aucun | Explicitement hors périmètre PHASE 1B ; le vol de voix LEAD est inline dans `synth3.js` |
| Oscillateurs / filtres / enveloppes / modulation dédiés | Non comme modules ; `synth3.js` et `audio.js` utilisent les nœuds Web Audio natifs ; primitives PolySynth isolées | Partiel (Web Audio natif) | **NON (spec / primitives)** | U : primitives PolySynth uniquement | Pas de presets, pas de matrice de modulation active, pas de sync/FM d'oscillateurs dans un moteur intégré |
| Master / bus globaux | Oui : `bus`+`dly` dans `audio.js` ; chaîne master dans chaque instance `synth3.js` | Oui (les deux coexistent) | **PARTIEL** | S documenté | Deux maîtres reliés à `ac.destination` (V2 inactif en mode GTS mais construit dès `initAudio`) ; pas de master unique ; pas de headroom inter-instances |

---

## 7. Fiches détaillées par composant

Chaque fiche suit le même plan : fichiers/classes présents, interfaces publiques, appels réellement effectués, dépendances, tests et résultats, fonctionnalités absentes, limites/risques.

### 7.1 Musical Core V2 — `src/engine.js` (381 l.), `src/styles.js` (185 l.)

- **Présent** : `engine.js` = théorie (`SCALES`, `pitch`), état (`newState`, `migrate`, `sanitizeState`), générateurs (`genTrack`, `genLegacy`, `applyStyle`, `generateAll`), mutation/évolution/morph (`mutateTrack`, `evoBar`, `morphTo`, `playState`), événements (`stepEvent`, `trackEvent`, `tickEvents`, `renderEvents`), SMF/ZIP (`midiTrack`, `smf`, `makeZip`, `exportFiles`), registre de styles (`ENGINES`, `registerEngine`). `styles.js` enregistre ACIDCORE et TRIBE ; Acid Tekno et Hardtek utilisent `genLegacy`.
- **Interfaces publiques** : exposées via `module.exports` (Node) et globals (bundle) ; consommées par `GTS3.v2` (adaptateur unique) et par `audio.js`/`ui*.js`.
- **Appels réellement effectués** : `tickEvents` à chaque tick du scheduler et dans `renderEvents` (export) ; `genTrack` via `generateAll`/`regenerate` ; `sanitizeState` via `GTS3.sanitizeProject` ; `exportFiles` via `ui2` (ZIP MIDI).
- **Dépendances** : aucune dépendance externe ; `TextEncoder` uniquement pour le SMF ; `styles.js` → `registerEngine`.
- **Tests** : `test-engine` 41/41, `test-v2` 30/30, `test-v21` 17/17, `test-golden` 3, `test-b1` 7, `test-b4` 6, `test-b2-unit` 11 (tous exécutés sur `integration`), `v3-unit` 126, `v3-compat` 59, `v3-musical` 14, `v3-transport` 55, `v3-audit` 30, `test-v2-intact` 11/11 ; validation Python des .mid (acid, hardtek, core, tribe) exit 0.
- **Absent** : aucun moteur dédié pour Acid Tekno/Hardtek ; pas de transport MIDI Clock ; pas d'événements annulables ; pas de multi-pistes ; pas de sortie par piste.
- **Limites / risques** : `tickEvents` **non pur** (mutation de `P` à `tk % 16 === 0` via `evoBar`) ; `nextOnDist` ignore la probabilité ; responsabilités très larges (théorie → ZIP) ; fichiers protégés par SHA-256 donc toute correction V2 est structurellement coûteuse.

### 7.2 Event Generation V2 / V3

- **Présent** :
  - V2 : `tickEvents`, `trackEvent`, `stepEvent`, `renderEvents` dans `engine.js`.
  - V3 : `v3/dna.js` (42 l.), `v3/relations.js` (121 l.), `v3/grammars.js` (23 l.), `v3/grammar-hardtek.js` (85 l.), `v3/compose.js` (109 l.) ; `TrackModel.eventsAtTick` (`track-model.js` 161 l.) pour les patterns V3.
- **Interfaces publiques** : `GTS3.dna.sanitize`, `GTS3.relations.*`, `GTS3.grammars`, `GTS3.compose.*` ; `GTS3.TrackModel.eventsAtTick(tracks|sequence, tick, seed)`, `compile(tracks)`.
- **Appels réellement effectués** :
  - V2 : scheduler `scheduleTick` → `tickEvents` (via wrapper GHI) ; export → `renderEvents` → `tickEvents`.
  - V3 DNA/relations/grammaire/composition : panneau `ui3` (composer, comparer, initialiser, synchroniser DNA), écrit les pistes V2 ; `compose.js` lit `dna`/`relations`.
  - `TrackModel.eventsAtTick` : **uniquement** par `InstrumentRuntime.processTrackTick` (non appelé par l'app) et les tests.
- **Dépendances** : V3 → `GTS3.v2` (aléas `h32`/`rng` via `core3.js`) ; `TrackModel` → `GTS3` (namespace) et `GTS3.v2.hash01` uniquement, aucune dépendance DOM/Web Audio ; `serialize.js` → `TrackModel.sanitize`.
- **Tests** : `v3-unit` 126, `v3-musical` 14, `v3-audit` 30, `test-track-model` 18/0, `test-event-identity` 16/0, `test-event-pipeline` 31/0.
- **Absent** : générateurs procéduraux V3 (`style`, `algorithm`, `ai`, `external-midi`) ; production d'événements V3 portant `trackId`/`instrumentId` dans le live ; microtiming réel hors `processTrackTick` ; aucun lien TrackModel ↔ `styles.js`/`genTrack`.
- **Limites / risques** : deux générateurs coexistent sans contrat commun (V2 1 événement/rôle vs V3 N pistes) ; le seul générateur branché (V2) ne peut pas alimenter le multi-instance ; `TrackModel` ne lit que `pattern.steps` (pas les générateurs déclarés).

### 7.3 TrackModel — `src/v3/track-model.js` (161 l., `#42/#43`)

- **Présent** : `GTS3.TrackModel = { ROLES (9 : kick, clap, hat, perc, acid, lead, bass, bassline, poly-synth), GENERATORS, FAMILIES, create, sanitize, assert, compile, eventsAtTick }` ; `S.v3tracks`.
- **Interfaces** :
  - `create(spec)` → piste assainie ; `sanitize(array)` → `{ok, error, tracks, notes}` ; `assert(array)` ; `compile(tracks)` → snapshot immuable avec `eventsAtTick(tick, seed)` et `dispose()` ; `eventsAtTick(array|sequence, tick, seed)`.
  - Champs par piste : `roleId`, `trackId`, `instrumentId`, `generator{type,id,params}`, `pattern{patternId,length,steps}`, `instrument{family,engineId,presetId,params}`, `mixer{gain,pan,mute,solo,groupId,sends}`, `midi{enabled,port,channel}`. Longueur 1–4096 ; pas : `on, velocity, note, duration, accent, slide, probability, offset, ratchet, n`.
  - Événement produit : `roleId`, `trackId`, `instrumentId`, `id` (alias), `eventId: <trackId>@<tick>:<i>`, note/vel/dur/offset, etc.
- **Appels réellement effectués** : `serialize.js` (`toProject`, `sanitizeProject`) ; `TrackModel.eventsAtTick` via `InstrumentRuntime.processTrackTick` (tests seulement) ; `compile` : **aucun appel** hors tests/doc. L'UI et le scheduler ne lisent jamais `S.v3tracks`.
- **Dépendances** : `GTS3` namespace (défini par `core3.js` chargé avant) ; aucune dépendance DOM/Web Audio.
- **Tests** : `test-track-model` **18/0** (lecture cyclique, déterminisme par graine, ratchet, probabilité/mute, microtiming, sanitisation, snapshot `compile`) ; `v3-compat` 59 (persistance) ; `test-instrument-runtime` 13/0 (processTrackTick avec snapshot).
- **Absent** : UI de création/duplication/suppression ; génération procédurale ; routage mixer audio ; branchement au runtime live ; restauration runtime.
- **Limites / risques** :
  - `sanitize()` rejette deux pistes partageant le même `instrumentId` (« instrumentId dupliqué ») : le modèle ne permet pas d'exprimer « deux pistes → un même instrument », alors que l'application fait l'inverse (« six rôles → un même instrument »). La séparation Track/Instrument Instance est donc **incomplète dans les deux sens**.
  - `mixer` est un contrat de données sans consommateur.
  - `generator.type` non `manual` est conservé mais non généré.
  - Le doc #42 l'admet : « pas encore de nouvelle UI multi-pistes ni de génération multi-instances live ».

### 7.4 Event Identity — `src/v3/event-identity.js` (64 l., `#37`)

- **Présent** : `GTS3.eventIdentity = { legacyResolver, normalize(events, resolver?), assert(events) }`.
- **Interfaces** : normalisation `id → roleId` ; `trackId`/`instrumentId` obligatoires après résolution ; `legacyResolver` produit `legacy-track:<role>` / `legacy-instrument:<role>` ; `assert` lève sur contrat invalide.
- **Appels réellement effectués** : `instrument-runtime.js` `normalize` puis `assert` à chaque lot ; `identityResolver` par défaut = `legacyResolver` (dans l'app, `ui5` ne fournit pas de resolver custom → identité legacy).
- **Dépendances** : aucune (pur).
- **Tests** : `test-event-identity` 16/0 ; `test-instrument-runtime` 13/0 ; `test-event-pipeline` 31/0.
- **Absent** : identité de cycle de vie (`eventId` stable, statut planifié/annulé/joué, version de lot) ; la normalisation ne préserve pas d'`eventId` produit par `TrackModel` (le runtime ne le consomme pas).
- **Limites / risques** : sans resolver custom, aucune multi-piste réelle ; `id` reste l'alias historique de `roleId`, ce qui entretient la confusion rôle/piste dans le code appelant.

### 7.5 Event Pipeline — `src/v3/event-pipeline.js` (78 l., `#30/#43`)

- **Présent** : `GTS3.createEventPipeline({onError})` → `{ add, remove, setEnabled, clear, list, process, dispose }` ; priorités, anti-réentrance, filtre en erreur désactivé et isolé ; `GTS3.tickEventsWithPipeline(S,P,B,tk,{filters?,identityResolver?})`.
- **Appels réellement effectués** : `ui5.js` crée le runtime **sans pipeline** (pipeline interne vide, propriété du runtime) ; `processEvents` le traverse sans filtre. `tickEventsWithPipeline` n'est appelé que dans les tests. GHI reste appliqué par le wrapper global de `tickEvents`.
- **Dépendances** : `GTS3.eventIdentity` (dans `tickEventsWithPipeline`).
- **Tests** : `test-event-pipeline` 31/0 (priorités, isolation d'erreur, non-réentrance, deux pipelines indépendants, non-modification de `tickEvents`).
- **Absent** : annulation/retrait d'événements déjà planifiés, transformateur d'identité, journal d'exécution, rollback d'un lot dispatché, branchement GHI par instance dans l'app.
- **Limites / risques** : la seule capacité est de **remplacer le tableau d'événements avant dispatch** ; après `audio.trigger()`/`midi.send()` il n'y a plus de contrôle. Sans branchement dans `ui5`, l'isolation GHI multi-instance reste théorique dans l'application.

### 7.6 Instrument Registry — `src/v3/instrument-registry.js` (130 l., `#38`)

- **Présent** : `GTS3.createInstrumentRegistry({onError})` → `register, unregister, setEnabled, list, dispatch, dispatchAudio, dispatchMidi, allNotesOff, clear, dispose`.
- **Interfaces** : enregistrement `{instrumentId, trackId, roles, audio?, midi?, enabled?, owned?}` ; audio doit exposer `trigger(event, when, stepDuration)` ; MIDI doit exposer `send(event, when, stepDuration)` ; routage strict par `instrumentId + trackId + roleId` ; **aucun fallback** ; `owned:true` → `dispose()` du moteur à la destruction.
- **Appels réellement effectués** : `ui5.i5Engine()` enregistre 6 entrées legacy (`legacy-instrument:<role>`, `legacy-track:<role>`, `audio: I5.eng`), sans `owned` ; `runtime.dispatch` à chaque lot ; `injecte` dans le runtime. Aucun `unregister`, `setEnabled`, `allNotesOff`, `clear` ou `dispose` de ce registre dans l'application.
- **Dépendances** : aucune (pur) ; dépend des moteurs exposant `trigger`/`send`.
- **Tests** : `test-instrument-registry` 22/0 ; utilisé par `test-instrument-runtime` 13/0.
- **Absent** : routage MIDI par instance dans l'app (le runtime n'appelle `dispatchMidi` que si `midi` est enregistré ; l'app n'en enregistre pas) ; gestion des collisions/remplacements ; supervision des instances.
- **Limites / risques** : dans l'app, « registre » est un annuaire de commodité vers **un seul** moteur ; l'absence de fallback est correcte mais combinée à un `onUnrouted` non branché elle peut masquer des événements perdus.

### 7.7 Instrument Runtime — `src/v3/instrument-runtime.js` (66 l., `#40`)

- **Présent** : `GTS3.createInstrumentRuntime({registry, pipeline?, identityResolver?, onUnrouted?, ownPipeline?, ownRegistry?})` → `{ processEvents, processTick, processTrackTick, dispose }`.
- **Interfaces** : `processEvents(S, events, tick, when, stepDuration)` : identité → pipeline → `assert` → `registry.dispatch(event, when + event.offset*stepDuration, stepDuration)` ; `processTick(S,P,B,tick,when,stepDuration)` lit `GTS3.v2.rawTickEvents` (sans wrapper GHI global) ; `processTrackTick(S, tracks|sequence, tick, when, stepDuration, seed)` accepte `TrackModel.compile()` ; `onUnrouted({event, result, tick})` ; `dispose` ne détruit pipeline/registre externes que sur `ownPipeline:true`/`ownRegistry:true`.
- **Appels réellement effectués** : `ui5` appelle **uniquement** `processEvents` en mode GTS avec les événements V2 filtrés par `i5Targets()` ; aucun `identityResolver`, aucun `pipeline`, aucun `onUnrouted` ; `processTick` et `processTrackTick` : tests seulement.
- **Dépendances** : `GTS3.eventIdentity`, `GTS3.createEventPipeline`, `GTS3.v2.rawTickEvents`, `GTS3.TrackModel` (si séquence).
- **Tests** : `test-instrument-runtime` 13/0 (doubles audio/MIDI ; ownership ; `dispose`).
- **Absent** : planification annulable, ordonnancement par piste, raccordement au mixer, consommation dans l'app de `processTick`/`processTrackTick`.
- **Limites / risques** : dans l'app, la chaîne complète « identité → pipeline → registre » s'exécute avec un pipeline vide et 6 IDs legacy pointant vers un moteur unique : le bénéfice architectural est nul tant que le générateur et les instances ne suivent pas. Le doc #43 le reconnaît.

### 7.8 Scheduler live — `src/audio.js` (146 l.), `src/ui4.js` (227 l.), `src/ui5.js` (206 l.), `src/v3/transport.js` (113 l.)

- **Présent** :
  - `audio.js` : `ac`, `bus`, `fx={cut,res,dly,vol}`, `syncFx()`, `scheduleTick(tk,t0)`, `sched()`, `startPlay()`, `stopPlay()`, `midiSend`, `midiPump`, `midiStopAll`, `midiQ` (`MIDI_HORIZON_MS=60`), timer 25 ms, horizon 120 ms (`nextT`).
  - `ui4.js` : enveloppe `scheduleTick`, `sched`, `startPlay`, `stopPlay`, `midiPump`, `midiSend` ; état V3 (`V4`), `SendQueue` (`V4.q`), `v4Tick`, `v4Seek`, `v4OffNow`, master/slave/controller (`GTS3.transport`), routage MIDI par piste, CC, SPP/Continue, estimation d'offset audio/perf.
  - `ui5.js` : enveloppes `voice` et `scheduleTick` ; en mode `I5.snd === 'gts'` et lecture interne : `tickEvents` → filtre `i5Targets()` → `I5.runtime.processEvents` → `midiSend` sur **tous** les événements → `v4Tick`. Fallback V2 sinon.
- **Appels réellement effectués** : chaîne `setInterval(25 ms)` → `sched()` → `scheduleTick(tick,nextT)` (ui4→ui5) → … ; `startPlay` initialise `ac`, appelle `syncFx` et le transport V3 ; `stopPlay` vide la file.
- **Dépendances** : `tickEvents` (global V2), `stepSec`, `swingOff`, `PS`, `S` (globals V2), `ac` (contexte unique), `GTS3.synth`, `I5.registry/runtime`, `V4` (ui4), `GTS3.transport`.
- **Tests** : aucun test du scheduler audio dans cet audit (les suites V2/V3 ne chargent pas `audio.js` dans `load.js` sauf tests navigateur) ; preuves navigateur documentaires (docs 14, 20, 23) non rejouées ; `test-v3-transport` 55 et `v3-audit` 30 couvrent la logique de transport/CC sous Node (simulée).
- **Absent** : ordonnanceur par piste/instance ; file d'événements annulables ; reprise après `dispose` d'un moteur ; scheduler unique (il y a un empilement de wrappers) ; `requestAnimationFrame`/horloge partagée avec le compositeur.
- **Limites / risques** :
  - Un seul `AudioContext` global (`ac`) et un seul `PS`/`P`/`S` ; toute extension multi-instances doit passer par ce point.
  - `ui4` puis `ui5` enveloppent successivement les mêmes globals : l'ordre de `build.js` devient une dépendance fonctionnelle non vérifiée par un test de chargement alternatif.
  - En mode GTS, `midiSend` reçoit **tous** les événements, y compris ceux pris en charge par l'entrée MIDI instrument (`i5Targets`) : comportement voulu (« MIDI séquenceur/export conservent les événements »), mais la note est alors produite deux fois si la machine MIDI externe boucle vers GTS.

### 7.9 Engine Factory / Instrument Instances — `GTS3.synth.create`, `dispose` (`src/synth3.js`, 317 l.)

- **Présent** : `GTS3.synth = (function(){ … return { create, SCHEMA, BYID, toNorm, fromNorm, DEFAULT_CCMAP, hz }; })()` ; `create(ac, options)` retourne `{ out, analyser, SCHEMA, P, ccMap, trigger, noteOn, noteOff, allNotesOff, pitchBend, modWheel, setParam, getParams, cc, setStep, dispose, get disposed() }` ; `SCHEMA` 8 groupes ; `dispose(t)` (#39 : `allNotesOff`, arrêt/déconnexion des nœuds ACID/HAT/LEAD/chorus/master/FX, `HB.nsrc` conservé, `disposed=true`, `assertActive()` sur les méthodes publiques).
- **Appels réellement effectués** : `ui5.i5Engine()` appelle `GTS3.synth.create(ac, { params: I5.params, ccMap: I5.inst.ccMap })` puis `I5.eng.out.connect(ac.destination)` ; `setParam`, `trigger` (via registre/runtime), `cc` (entrée MIDI `i5Msg`/`i5OnMidi`), `analyser` (vumètre) ; `dispose` : **jamais** appelé dans l'app ; `state` exposé.
- **Dépendances** : `ac` (AudioContext global de `audio.js`), aucun module `v3` ; `GTS3.synth.hz`, `SCHEMA`, `BYID`.
- **Tests** : `test-browser-synth.js` (45 assertions documentées dans doc #39, S) ; non rejoué ici (Chromium absent). Les suites Node V2/V3 ne chargent pas `synth3.js` (`tests/v3/load.js` ne l'inclut pas) : seul le test navigateur l'exerce. Le `dispose` est couvert par la doc #39 et les tests de la branche #39 (non exécutés dans cet audit).
- **Absent** : gestion multi-instances dans l'app ; benchmark CPU/mémoire ; recréation/remplacement à chaud ; restitution de l'état d'une instance depuis le projet ; séparation moteur de voix / channel strip / bus FX / master (reconnue par la doc #39).
- **Limites / risques** : chaque instance reconstruit strips, FX (delay, reverb par IR, chorus), master, limiteur ; `assertActive` protège les mutations mais les nœuds déjà planifiés dans le passé ne sont pas annulés (seuls `allNotesOff`/`dispose`) ; `dispose` non utilisé → fuite de nœuds si le moteur était recréé.

### 7.10 Voice Management, Synth Engines, Drum Engines

- **Présent** :
  - `synth3.js` : `trigger(e, when, sd)` route par `e.id` (`kick/clap/hat/perc/acid/lead`), `noteOn/noteOff` par cible (`drums` via `DRUMS[midi]`, `acid`, `lead`), ACID = objet persistant `A` (mono, `held.acid`), LEAD = `leadVoices` (max 8 voix non libérées, `while (non-released >= 8) kill`), HAT = `HB` (oscs + `nsrc`), chorus, delay ping-pong, reverb par IR, compresseur/limiteur, `analyser`.
  - `audio.js` (V2) : `vKick`, `vClap`, `vHat`, `vPerc`, `vAcid`, `vLead` — voix Web Audio éphémères ; `voice(e, when, sd)` route par `e.id`.
  - **Aucun** Voice Manager générique (pas de module `voice-manager`) ; **aucun** module Drum Engine dédié.
- **Appels réellement effectués** : `synth3.trigger` via `registry.dispatch` → `audio.trigger` (runtime) ; `audio.js` `voice()` seulement si `I5.snd !== 'gts'` (ou hors scheduler). `noteOn/noteOff/cc/pitchBend/modWheel` via `ui5` pour l'entrée MIDI instrument.
- **Dépendances** : Web Audio (`OscillatorNode`, `BiquadFilterNode`, `WaveShaperNode`, `ConvolverNode`, `DynamicsCompressorNode`, `DelayNode`, `AnalyserNode`, `AudioBufferSourceNode`).
- **Tests** : S documenté (`test-browser-synth` 45 assertions, doc 20/23/39) ; aucun test unitaire DSP pour `synth3.js` ni `audio.js` dans cet audit ; PolySynth DSP (isolé) 706/706.
- **Absent** : vol de voix configurable/policé (`stealing`, `protectHeld`, `repeatedNote`, `glide`) ; drumkits/samples ; enveloppes/filtres/LFO/modulation comme modules réutilisables intégrés ; API d'annulation ; voix par instance/piste ; AudioWorklet.
- **Limites / risques** : `trigger` de `synth3.js` route par **rôle** (`e.id`), pas par `instrumentId`/`trackId` : la séparation des instances s'arrête au registre ; un même moteur doit gérer 6 rôles ; `leadVoices` est un tableau unique par instance ; `kill` sur la plus ancienne voix non libérée peut couper une note tenue sans politique d'éviction documentée.

### 7.11 MIDI — `src/v3/midi3.js` (104 l.), `cc.js` (95 l.), `ports.js` (35 l.), `transport.js` (113 l.), `audio.js` (file), `ui4.js`, `synth3.js`, `ui5.js`

- **Présent** :
  - `midi3.js` : `GTS3.midi.sanitizeConf`, routage par piste (canal, Program Change, CC), fichiers SMF (`midiTrack`/`smf` V2, `exportV3`/`exportV2`).
  - `cc.js` : CC, sources, apprentissage, profils (33 assertions).
  - `ports.js` : abstraction de port Web MIDI.
  - `transport.js` : `GTS3.transport.Master/Slave/Controller`, file, horloge, SPP/Continue.
  - `audio.js` : `midiSend` (programme + notes + CC dans `midiQ`, horizon 60 ms), `midiPump`, `midiStopAll`.
  - `ui4.js` : wrappers V3 MIDI + `SendQueue` + routage + CC + SPP/Continue + estimation d'offset.
  - `synth3.js` : `cc()` (mapping CC → paramètres, `DEFAULT_CCMAP`, learn dans `ui5`), `pitchBend`, `modWheel`.
  - `ui5.js` : entrée MIDI instrument (Web MIDI), takeover de pistes, mapping CC, learn.
- **Appels réellement effectués** : `midiSend` à chaque événement du scheduler ; `v4Tick` envoie l'horloge/CC/Start/Stop ; `ui5.i5OnMidi` route les messages d'entrée vers `I5.eng.cc/noteOn/noteOff/…`.
- **Dépendances** : Web MIDI navigateur (ou faux port dans les tests) ; `GTS3.midi` ; globals `S`/`V4`.
- **Tests** : `v3-cc` 33, `v3-transport` 55, `v3-midi-limites` 44, `v3-audit` 30 (tous exécutés), validation Python SMF (exports acid/hardtek/core/tribe exit 0) ; **tous les tests MIDI live sont simulés** (faux Web MIDI) ; niveau C/M : aucun.
- **Absent** : validation Chrome réel + matériel ; NRPN/RPN/14 bits/aftertouch ; reprise SPP réelle (SPP ignoré, Continue redémarre au début) ; `clockWhenStopped` sans effet dans l'app ; pas de transport MIDI Clock dans le codec V2 ; pas de routage MIDI défini dans `TrackModel.midi` consommé par le live.
- **Limites / risques** : deux configurations MIDI coexistent (`S.v3midi` pour le séquenceur V3 ; `I5.inst` pour l'instrument GTS, hors projet) ; l'ordre des messages de même horodatage reste supposé ; un changement de route en lecture peut laisser des notes (corrigé par #26 pour GTS Synth, non rejoué ici).

### 7.12 Mixer

- **Présent** : uniquement
  - le champ déclaratif `mixer{gain, pan, mute, solo, groupId, sends}` dans `TrackModel` (#42) ;
  - les `strips` internes de `synth3.js` (gain/pan par rôle dans l'instance, bus de mixage, master) ;
  - `bus` global de `audio.js` (gain `fx.vol`, waveshaper, compresseur) ;
  - les specs PR #16 `GTS-MIXER-ROUTING-FX-MASTER-ARCHITECTURE-V0.md` (Draft, non fusionnée).
- **Interfaces publiques** : aucune API mixer (`GTS3.mixer` absent).
- **Appels réellement effectués** : aucun pour `TrackModel.mixer` ; `strips` et `master` de `synth3` sont internes à l'instance ; `audio.js` `bus` reçoit `voice()`.
- **Tests** : `test-track-model` 18/0 valide la sanitisation des champs `mixer` (contrat de données) ; aucun test de mixage audio, de gain staging, de pan law ou de headroom.
- **Absent** : bus par piste/instance, sends, groupes, solo/mute audio, master unique, compensation de headroom, routage déclaratif → graphe réel.
- **Limites / risques** : c'est le **trou fonctionnel majeur** pour toute promesse multi-pistes ; le doc #42 le liste explicitement (« un mixer dynamique et des groupes/bus réellement connectés ») ; la PR #16 n'est qu'une spécification.

### 7.13 FX

- **Présent** :
  - V2 `audio.js` : filtre acide (`fx.cut`, `fx.res`), delay global (`dlNode`, feedback 0,45, `fx.dly`), `bus` waveshaper + compresseur (`fx.vol`), 4 sliders UI (`ui2` L126).
  - GTS Synth `synth3.js` : delay ping-pong, reverb à IR, chorus, saturation/compresseur/limiteur/clip (chaîne master), paramètres de schéma propres (`GTS3.synth.SCHEMA`, 8 groupes).
  - PolySynth : 37 paramètres `fx.*` + 15 destinations de modulation `fx.*` dans `polysynth-params.js` — **sans aucun DSP d'effet** (rapport PHASE 1B §8/§10/§11).
  - Specs PR #16 (non implémentées).
- **Appels réellement effectués** : FX master GTS Synth dans le graphe de l'instance ; FX V2 actifs seulement si le mode V2 est choisi (`voice` non court-circuitée).
- **Tests** : S documenté (`test-browser-synth`), aucun test unitaire FX dans cet audit.
- **Absent** : FX par piste/instance, chaîne d'effets partagée, routage sends, sync tempo des délais, paramètres FX dans le projet.
- **Limites / risques** : **deux chaînes FX/master coexistent** ; les réglages V2 (`cut/res/dly/vol`) n'ont aucun effet en mode GTS (le moteur GTS a ses propres paramètres) sans que l'UI le signale clairement ; les `fx.*` PolySynth sont un contrat orphelin.

### 7.14 GHI — `src/v3/ghi-core.js` (87 l.), `ghi-config.js` (33 l.), `ghi-filter.js` (119 l.), `ghi-adapter.js` (11 l.), `src/ui6.js` (49 l.), `src/ui6-bootstrap.js` (3 l., `#43`), `core3.js`

- **Présent** :
  - `ghi-core.js` : mathématiques (gammes, cercles, triades, PLR, distances de tons, RNG, `FilterContext` privé, cache par instance).
  - `ghi-config.js` : `GTS3.GHIConfig.sane` pur (sans `GTS3.v2`).
  - `ghi-filter.js` : `GTS3.createGhiFilter(config?)` → instance autonome `{ DEF, get, set, replace, rebase, clearAnchor, disable, sane, filter, compare, ctxAt, params, dispose }` ; ne re-décide que la hauteur (`note`, `prev`) des événements `acid`/`lead` ; copie superficielle des seuls événements modifiés ; OFF/intensité 0 → même tableau.
  - `ghi-adapter.js` : crée **un** singleton `GTS3.ghi`, branche `GTS3.onFault` et `GTS3.v2.installTickFilter`, effet de bord à l'import.
  - `core3.js` : `GTS3.v2.installTickFilter` (un seul installateur, « premier installateur gagne »), `GTS3.v2.rawTickEvents`.
  - `ui6.js` : panneau GHI, écrit `GTS3.ghi` et `S.v3ghi`. Dans `integration`, `ui6.js` s'auto-initialise à son chargement (IIFE qui lit `GTS3.ghi`) ; dans `#43` (issu de #36), il expose `GTS3.initGhiUI(G)` et `ui6-bootstrap.js` (3 lignes) appelle `GTS3.initGhiUI(GTS3.ghi)`. `ui6-bootstrap.js` est absent d'`integration`.
- **Appels réellement effectués** : `tickEvents` est enveloppé globalement par l'adaptateur ; chaque tick du scheduler passe par GHI (si ON) avant `voice`/`midiSend` et avant le runtime #43 ; `ui6` modifie le singleton ; `processEvents` reçoit les événements déjà filtrés.
- **Dépendances** : `ghi-filter` → `ghi-core` ; `ghi-adapter` → `ghi-core`/`ghi-filter` + `GTS3.v2.installTickFilter` ; `ui6` → `GTS3.ghi`, `S.v3ghi` ; `serialize` → `GHIConfig.sane`.
- **Tests** : `test-ghi` 67, `test-ghi-contract` 37, `test-ghi-portable-context` 10, `v3-unit` 126, `v3-compat` 59 (tous exécutés) ; `test-browser-higts` 25/25 (S documenté, non rejoué) ; `test-ghi-portable-context` 10/10.
- **Absent** : GHI multi-instance dans l'app (le pipeline par instance n'est pas branché) ; usage hors acid/lead ; validation d'écoute de la continuité des slides ; intégration au pipeline runtime sans double chemin.
- **Limites / risques** : **double chemin** — wrapper global (utilisé) et `EventPipeline` (inutilisé dans l'app) ; si un filtre GHI était ajouté au pipeline du runtime tout en gardant le wrapper global, le résultat serait filtré **deux fois** ; l'ordre des filtres et l'unicité d'application ne sont pas garantis par le contrat actuel de l'app ; `installTickFilter` est un point unique non réversible ; le singleton contredit l'objectif multi-instances des PR #27–#34, #43.

### 7.15 Groove Intelligence

- **Présent** : néant en code. L'étude est dans la PR #44 (`research/groove-intelligence-study-2026-12`, `c18d4356`) : `GROOVE-INTELLIGENCE-STUDY.md`, `GROOVE-FEATURE-MODEL.md`, `GROOVE-STYLE-COMPARISON.md`, `SKILL-V0.2-PROPOSAL.md`, annexes `CORPUS-AND-SOURCES.md`, `MEASUREMENT-PROTOCOL-AND-RESULTS.md`, `README.md`.
- **Interfaces** : aucune.
- **Appels réellement effectués** : aucun.
- **Dépendances** : aucune.
- **Tests** : aucun.
- **Absent** : tout — modèle de traits implémenté, extraction de features, protocole exécuté dans l'app, skill, lien avec GHI/relations.
- **Limites / risques** : ne pas confondre l'étude documentaire (Draft, cible `main`) avec une fonctionnalité ; l'étude n'est pas fusionnée et n'a fait l'objet d'aucune validation dans cet audit au-delà de l'inventaire des fichiers.

### 7.16 Serialization — `src/v3/serialize.js` (73 l.)

- **Présent** : `GTS3.toProject(S)`, `GTS3.exportV2(S)`, `GTS3.sanitizeProject(o)`.
  - `toProject` : copie profonde ; `v3midi` sanitisé ; `v3ghi` sanitisé ; `v3tracks` sanitisé via `TrackModel.sanitize` (lève `TypeError` si invalide) ; si `genVersion===3` → `v:3, genVersion:3, dna, v3:{app, generator, format}` ; sinon mode V2 avec données V3 dormantes (`genVersion:2`).
  - `exportV2` : supprime `genVersion`, `dna`, `v3`, `v3midi`, `v3ghi`, `v3tracks` ; `v:2`.
  - `sanitizeProject` : accepte V2, V2+dormants, V3 ; enveloppe `sanitizeState` V2 ; restaure `dna`, `v3midi`, `v3ghi`, `v3tracks` ; `{ok, error, state, notes, isV3}` ; rejette `v > PROJECT_FORMAT` et `genVersion` inconnue.
- **Appels réellement effectués** : `ui2` import (`sanitizeProject`), export JSON (`toProject`), boot (`loadSaved` → `sanitizeProject`) ; `ui1` autosave écrit `S` **brut** (sans `toProject`) dans `localStorage['pgl1']`.
- **Dépendances** : `GTS3.v2.sanitizeState`, `GTS3.dna`, `GTS3.midi`, `GTS3.GHIConfig`, `GTS3.TrackModel` (dans `#43` uniquement ; la version `integration` ne contient pas la branche `v3tracks`).
- **Tests** : `v3-compat` 59 (V2/V3, autosave, export V2), `v3-unit` 126 — exécutés ; `test-track-model` 18/0 couvre la sanitisation `v3tracks` appelée par `serialize.js`.
- **Absent** : schéma de version par sous-objet V3 ; migration V3→V3 ; sauvegarde des réglages moteur GTS Synth (`I5.params`, `I5.inst`, `I5.snd`, skin) dans le projet ; sauvegarde de l'état runtime (`registry`, instances, séquences compilées, mixer).
- **Limites / risques** : asymétrie autosave brut vs export `toProject` ; un projet V3 rechargeable peut perdre les réglages sonores qui vivent en `localStorage` ; `toProject` lève sur `v3tracks` invalide (comportement à décider côté UI) ; `exportV2` supprime silencieusement les données V3 (voulu, mais perte si l'utilisateur croit exporter son projet complet).

### 7.17 Hydration et Session Management — `src/ui2.js` (191 l.), `src/ui1.js` (138 l.)

- **Présent** :
  - `ui2.js` : `adoptState(next, okMsg)`, `saveFile`, `loadSaved`, import JSON (`sanitizeProject`), export ZIP MIDI (`exportFiles`), export JSON (`toProject`), panneaux, `bindPanels`, démarrage en dernière ligne.
  - `ui1.js` : `changed()` (sauvegarde `localStorage['pgl1']` après 400 ms), `restoreState(str)`, `undoStack`/`redoStack` (JSON de `S`, 40 niveaux), `pushUndo`, `buildTracks`.
  - `ui5.js` : `i5Load/i5Store` (`gts3-sound`, `gts3-inst`, `gts3-skin`).
- **Appels réellement effectués** : au boot `loadSaved()` lit `pgl1`, `GTS3.sanitizeProject(o)`, `adoptState` → `migrate`, `buildTracks`, `refreshControls`, `syncFx`, `changed`.
- **Dépendances** : `localStorage`, DOM (`$`, `document`), `GTS3.sanitizeProject/toProject`, `GTS3.midi`.
- **Tests** : `v3-compat` 59 (autosave/sérialisation simulée) ; aucun test de session navigateur dans cet audit.
- **Absent** : restauration **runtime** (instances audio, registre, séquences compilées, mixer, routage) ; sérialisation des réglages `ui5` dans le projet ; versionnage des clés `localStorage` ; gestion de plusieurs projets ; migration des réglages `gts3-*` ; nettoyage des nœuds audio au changement de projet.
- **Limites / risques** : « hydrater un projet » signifie aujourd'hui « restaurer des données et reconstruire passivement l'UI V2 » ; le moteur GTS Synth est créé **au premier tick** avec les réglages ambiants du navigateur, pas ceux du projet ; changer de projet ne libère pas l'instance (`dispose` jamais appelé) ; risque d'état résiduel (voix tenues, `I5.registry` pointant toujours vers l'ancien moteur si recréé).

### 7.18 UI / intégration — `ui1`–`ui6`, `head.html`, `standalone-shim.js`

- **Présent** :
  - `ui1.js` grille 6 pistes, inspecteur, undo/redo, verrou B3.
  - `ui2.js` panneaux V2, import/export, boot.
  - `ui3.js` panneau composition V3 (DNA, relations, grammaire, rapport).
  - `ui4.js` transport/MIDI V3 (master/slave/controller, routes, CC).
  - `ui5.js` panneau GTS Synth (8 groupes de knobs, presets, skins, sound select `gts`/`v2`, entrée MIDI instrument, learn CC, diagnostic CPU) + cycle de vie moteur + registre + runtime + wrappers.
  - `ui6.js` panneau GHI.
  - `head.html`, `standalone-shim.js` (inchangés).
- **Interfaces** : aucune API formelle ; fonctions globales `buildTracks`, `changed`, `pushUndo`, `togglePlay`, `syncFx`, `i5Panel`, `i5Engine`… ; ids DOM (`#i5snd`, `#ghiOn`…).
- **Appels réellement effectués** : tout le parcours utilisateur passe par ces fichiers ; `ui5` wrappe `voice`/`scheduleTick` ; `ui4` wrappe les fonctions transport/MIDI ; `ui6` écrit `GTS3.ghi` et `S.v3ghi`.
- **Dépendances** : globals V2 (`S`, `PS`, `ac`, `voice`, `scheduleTick`, `midiSend`…), `GTS3` (V3), DOM, Web MIDI, `localStorage`.
- **Tests** : S documenté : `test-browser-v3` 39, `test-browser-midi` 44, `test-browser-synth` 45, `test-browser-dev3` 52, `test-browser-higts` 25 (total 205 assertions rapportées) ; **non rejoués** dans cet audit (Chromium absent). Tests V2 navigateur (`test-browser`, `-v2`, `-b2`, `-b3`, `-b4`) non exécutés.
- **Absent** : UI multi-pistes / instances ; UI mixer ; UI FX par piste ; UI PolySynth ; UI groove ; éditeur de générateurs V3 ; gestion de session multi-projets ; indication claire que les sliders FX V2 sont inactifs en mode GTS.
- **Limites / risques** : `ui5` est le point où convergent UI, cycle de vie audio, registre, runtime et wrappers de fonctions globales ; la moindre évolution multi-instances exige de le scinder ; `ui6-bootstrap.js` n'existe que dans `#43`, ce qui rend le chargement du panneau GHI dépendant de la branche (dans `integration`, c'est `ui2` qui amorce) ; pas de test headless exécutable dans cet environnement.

### 7.19 Build et artefacts — `build.js`, `index.html`, `dist/*`

- **Présent** : `build.js` concatène dans un seul scope global :
  - `#43` : `V3_CORE` (core3, event-identity, instrument-registry, event-pipeline, instrument-runtime, track-model, dna, relations, grammars, grammar-hardtek, compose, cc, midi3, transport, ghi-core, ghi-config, serialize, ports, ghi-filter) → `PORTABLE_ENGINE_FILES` → `APP_ENGINE_FILES` (+ `ghi-adapter.js`) → `audio.js`, `ui1.js`, `ui3.js`, `ui4.js`, `synth3.js`, `ui5.js`, `ui6.js`, `ui6-bootstrap.js`, `ui2.js`.
  - `integration` : `engine.js`, `styles.js`, `V3` (sans les modules runtime), `audio.js`, `ui1.js`, `ui3.js`, `ui4.js`, `synth3.js`, `ui5.js`, `ui6.js`, `ui2.js`.
- **Artefacts** : `index.html` et `dist/gts3-engine.js` de `#43` portent la date du 24/12 et ne contiennent pas les modules runtime/GHI factory (`test-build-bundle-split` 4/6 échecs : `G.createGhiFilter is not a function`). L'`INTEGRATION-STATUS.md` confirme que les artefacts sont des snapshots hérités non régénérés.
- **Tests** : `test-v2-intact` 11/11 (sources V2 et golden inchangés) ; `test-portabilite` 47/47 ; `test-build-bundle-split` 4/6 échecs ; aucun rebuild effectué (mission).
- **Absent** : contrôle que l'ordre de concaténation est un graphe acyclique ; source unique de vérité pour le bundle portable ; CI visible depuis cet environnement.
- **Limites / risques** : l'ordre de `build.js` **est** le graphe de dépendances ; tout réordonnancement casse silencieusement les wrappers ; les artefacts hérités ne représentent pas le code de la branche ; `run-all.sh` régénère les artefacts (interdit sans intention explicite).

### 7.20 PolySynth — `src/v3/polysynth-params.js`, `src/v3/polysynth-dsp.js` (branche isolée `2a8cf36`)

- **Présent** :
  - `polysynth-params.js` (~296 l. selon rapport Phase 1B) : schéma **124 paramètres**, 16 groupes, **37 `fx.*`**, 27 destinations (15 `fx.*`), 13 sources, 12 divisions ; `defaults`, `getDefault`, `sanitize`, `applyParam`, `clone`, `divisionCyclesPerBeat`, `activeOscCount`, `descriptors`, `groups`, `SPEC`/`SPEC_LIST` gelés.
  - `polysynth-dsp.js` (~180 l.) : `Rng`/`seedMix` (xorshift32), `polyBlep`, `Env` (ADSR), `Lfo` (sine/triangle/square/saw/S&H), `svfReset/svfTick/svfCoeffs` (TPT SVF 4 modes), `driveInput`, `saturateOutput`, `softLimit`, `hzFromMidi`, `clamp`.
  - Tests : `tests/polysynth/{harness,fft,test-params,test-dsp}.js`.
- **Interfaces publiques** : objets/attaches dans le contexte `vm` des tests ; **non exposés** via `GTS3` dans l'application ; non listés dans `V3_CORE`/`FILES`.
- **Appels réellement effectués** : aucun hors tests. Pas de `GTS3.polySynth`, pas d'entrée dans `SCHEMA` de `synth3`, pas de branchement `TrackModel`/registre.
- **Dépendances** : aucune (purs, sans DOM/Web Audio/horloge/aléa système).
- **Tests** : rapport PHASE 1B : **324/324** assertions params, **706/706** assertions DSP (non relancés ici) ; validations numériques (spectre PolyBLEP sur saw de test : −15,69 → −31,03 dB à 1046,5 Hz ; réponse SVF vs analytique : erreur max `3.69e-14`…`1.04e-12` ; enveloppe, LFO, shapers).
- **Absent** : moteur PolySynth, Voice Manager, oscillateurs complets (sine/square/pulse/triangle/noise, FM, sync), presets, MIDI/CC, adaptateur V3, AudioWorklet, chaîne d'effets, mixer, tests navigateur, écoute, benchmark CPU. Les 37 `fx.*` et 15 destinations `fx.*` n'ont **aucun consommateur DSP**.
- **Limites / risques** :
  - La branche n'est **ni poussée ni fusionnée**, basée sur `#43` (donc hors `integration` et `main`).
  - Les modules ne sont pas chargés par le bundle ni par `tests/v3/load.js` : aucune intégration.
  - Points d'arbitrage ouverts (rapport §11) : propriété de `fx.*`, `master.volume/limiter`, `bpm`, MIDI (bend range/CC), pan/gain, sémantique de la matrice de modulation, politique « 0 oscillateur actif » (`activeOscCount` retourne 0), contrat commun de paramètres, emplacement physique du socle DSP.
  - Validation en double précision Node uniquement ; pas de `Float32Array`, pas de dénormaux, pas de charge CPU.
  - `dispose`/cycle de vie d'un futur moteur non traités ici.

### 7.21 Dépendances Engine / Voice Manager / oscillateurs / filtres / enveloppes / modulation / MIDI / AudioWorklet / mixer (état réel)

| Dépendance attendue d'un moteur PolySynth complet | État réel |
|---|---|
| Engine (hôte/scheduler) | Non branché : `synth3.js` est l'hôte des synthés Web Audio ; PolySynth n'a pas d'hôte. |
| Voice Manager | **Absent** (seul vol de voix inline dans `synth3.js`). |
| Oscillateurs | **Absents** comme module ; `polyBlep` seul ; `synth3` utilise `OscillatorNode` natifs. |
| Filtres | Primitive SVF TPT validée hors intégration ; `synth3` utilise `BiquadFilterNode` (+ filtre acide). |
| Enveloppes | `Env` ADSR validée hors intégration ; `synth3` utilise `gain.setValueAtTime`/`exponentialRampToValueAtTime` ad hoc. |
| Modulation (LFO, matrice) | `Lfo` et schéma `modMatrix` validés comme données ; aucune matrice active dans un moteur ; LFO sync non intégrée (`increment` à fournir). |
| MIDI (CC, pitch bend, range) | Couche V3 existante (`midi3/cc/transport/ui4`) + CC de `synth3` ; non reliée aux paramètres PolySynth ; propriété `midi.bendRange` non arbitrée. |
| AudioWorklet | **Absent** ; tout le DSP tourne sur le thread principal avec les nœuds Web Audio natifs. |
| Mixer / FX | **Absents** comme composants ; `fx.*` PolySynth sans moteur ; FX master dans `synth3`. |

---

## 8. Problèmes prioritaires

Classement par impact sur la capacité à tenir la promesse « multi-pistes / multi-instances » et sur la fiabilité des preuves. Chaque problème renvoie à une preuve de code ou de test.

### P0 — Bloquants structurels

**P0-1. Le live est mono-instance et mono-générateur.**  
`ui5.i5Engine()` enregistre les six rôles V2 vers **la même** instance `I5.eng` ; `TrackModel`, `compile`, `processTrackTick` et la génération V3 ne sont appelés par aucun chemin de l'application. Le registre et le runtime ne servent qu'à re-router les événements V2 legacy vers un unique moteur. **Preuve :** `src/ui5.js` L39–51, L65–81 ; docs #42/#43 (« Le séquenceur live utilise encore le générateur V2 », « l'UI et le scheduler principal ne l'utilisent pas encore »). **Impact :** toute promesse multi-pistes/instances est aujourd'hui non tenue ; les tests 18/13/22/31/16/37/10 ne prouvent que des briques isolées.

**P0-2. Restauration runtime absente et persistance incomplète.**  
Le projet restaure des données (`S`, `dna`, `v3midi`, `v3ghi`, `v3tracks`) et rien du runtime : pas d'instances, pas de registre, pas de séquences compilées, pas de mixer, pas de routage audio. Les paramètres GTS Synth (`gts3-sound`), le mapping CC et le skin sont hors projet (`localStorage`). `ui1` autosauvegarde `S` brut, `ui2` exporte via `toProject` : deux formats coexistent. **Preuve :** `src/v3/serialize.js`, `src/ui2.js` L133–180, `src/ui1.js` L14, `src/ui5.js` L5–8, L94, L140–146. **Impact :** un projet exporté/importé sur un autre navigateur ne sonne pas comme l'original ; « charger un projet » ne restaure pas l'état d'exécution.

**P0-3. Événements non annulables.**  
Le pipeline ne fait que transformer un tableau **avant** dispatch ; le runtime dispatche immédiatement (`audio.trigger`/`midi.send`) ; aucun `cancel`/`retract`/statut d'événement n'existe. `TrackModel` produit un `eventId` mais personne ne le consomme. Seuls `allNotesOff()`/`dispose()` (moteur) et le filtre d'entrée `i5Targets()` (takeover clavier) permettent d'agir, et `dispose` n'est jamais appelé par l'app. **Preuve :** `event-pipeline.js`, `instrument-runtime.js`, `instrument-registry.js` (aucune occurrence de `cancel`), `track-model.js` L129, `ui5.js` L53–81, `synth3.js` L259–292. **Impact :** pas de mute/solo live par piste, pas d'édition qui retire une note déjà planifiée, pas de sortie sélective d'une instance, pas de « panic » par piste.

**P0-4. Mixer et routage audio par piste inexistants.**  
`mixer` est un contrat de données dans `TrackModel`, ignoré par le live ; aucun bus par piste/instance, aucun send, aucun groupe, aucun master unifié. **Preuve :** `track-model.js` (champ `mixer`), absence de `GTS3.mixer`, `ui5.js` ne lit jamais `mixer.*`, `audio.js` L13–17 (bus/delay globaux), `synth3.js` (master par instance). **Impact :** la moitié « audio » du modèle multi-pistes n'existe pas ; la spec PR #16 est le seul document sur le sujet.

**P0-5. Graphes audio et masters dupliqués.**  
Deux chaînes complètes coexistent : `audio.js` (`bus` → waveshaper → compresseur → `ac.destination`, + delay) et `synth3.js` (strips → mixBus → saturation → DC → compresseur → limiteur → clip → `out` → `ac.destination`). En mode GTS (`I5.snd === 'gts'`, défaut), `voice()` V2 est court-circuitée, mais `initAudio()` construit quand même le bus et le delay V2 ; les sliders FX V2 (`cut/res/dly/vol`) ne pilotent pas GTS Synth ; les `fx.*` PolySynth n'ont aucun moteur. **Preuve :** `audio.js` L13–23, `ui2.js` L126, `ui5.js` L36–39, L56–60, `synth3.js` L323–327, `INTEGRATION-STATUS.md` (synth5 non fusionné). **Impact :** confusion de propriété des effets/master, risque de double master dès qu'une amélioration V2 sera réactivée, impossibilité de gain staging cohérent.

**P0-6. Double chemin GHI (singleton global vs pipeline par instance).**  
Dans l'application, GHI est appliqué par le wrapper global de `tickEvents` (singleton `GTS3.ghi`, installé à l'import de `ghi-adapter.js`); le runtime #43 utilise un pipeline **vide**, et `processTick` (qui contourne le wrapper via `rawTickEvents`) n'est pas utilisé. Le pipeline isolé et la fabrique par instance ne sont pas branchés dans `ui5`. **Preuve :** `core3.js` (`installTickFilter`, `rawTickEvents`), `ghi-adapter.js`, `ui5.js` L49, L74, `ui6-bootstrap.js`. **Impact :** l'objectif « instances GHI indépendantes » n'est pas atteint dans l'app ; toute future adjonction d'un filtre GHI au pipeline runtime produirait une double application ; le « premier installateur gagne » est une contrainte globale non réversible.

### P1 — Élevés

**P1-1. Responsabilités mélangées.** `engine.js` porte théorie, état, génération, mutation, événements et SMF/ZIP ; `audio.js` porte synthèse, scheduler et file MIDI ; `ui5.js` porte UI, cycle de vie du moteur, registre, runtime et wrappers de globals ; `ui2.js` porte boot, panneaux et import/export ; `ghi-adapter.js` a un effet de bord à l'import. **Impact :** testabilité, revue et évolution multi-instances difficiles ; un bug de scheduler se corrige dans un fichier d'UI.

**P1-2. Couplage par scope global unique et ordre de concaténation.** `ui4` enveloppe des fonctions globales puis `ui5` en re-enveloppe (`scheduleTick`, `voice`) ; `GTS3` est une constante globale unique ; `load.js`/`build.js` recopient l'ordre à la main. **Preuve :** `build.js` L23–30, `tests/v3/load.js`, `ui4.js` L12, `ui5.js` L56, L65. **Impact :** pas de graphe de modules vérifié ; toute réorganisation casse sans test dédié.

**P1-3. PolySynth suspendu et non intégré.** Primitives seules, branche non poussée/non fusionnée, hors bundle et hors `load.js` ; 37 params `fx.*` orphelins ; pas de moteur, Voice Manager, AudioWorklet ni mixer ; pas de validation navigateur/écoute. **Preuve :** rapport PHASE 1B §8–§12, `build.js`, `load.js`.

**P1-4. Dette V2 confirmée et artefacts non régénérés.** `tickEvents` non pur ; `nextOnDist` ignore la probabilité ; pas de transport MIDI Clock ; #43 ne régénère ni `index.html` ni `dist/*` → `test-build-bundle-split` échoue 4/6 ; `integration` ne contient pas la pile runtime. **Preuve :** docs 19/20, `test-build-bundle-split` (sortie audit), `INTEGRATION-STATUS.md`.

**P1-5. Modèle Track/Instrument incohérent avec l'usage.** `TrackModel.sanitize` impose un `instrumentId` unique par piste (donc interdit deux pistes → un instrument), tandis que l'application fait six rôles → un instrument. `instrumentId` n'est jamais produit par le générateur V2 (résolu en `legacy-instrument:<role>`). **Preuve :** `track-model.js` L47–51, `event-identity.js`, `ui5.js` L43–48. **Impact :** le contrat de données ne peut pas représenter la configuration réellement jouée, et inversement.

**P1-6. Aucune preuve navigateur/matériel rejouable dans l'environnement d'audit.** Les binaires Chromium manquent ; les seules preuves navigateur sont documentaires ; `listened`/`hardware-validated` sont vides. **Impact :** les affirmations `browser-tested` doivent rester attribuées aux docs/CI, pas à cet audit.

### P2 — Moyens / hygiène

**P2-1.** `ui5` crée le runtime sans pipeline custom ni `onUnrouted` : une régression de routage serait silencieuse (les événements non routés sont simplement ignorés).
**P2-2.** `dispose()` du moteur, du registre et du runtime jamais appelé par l'app ; `owned:true` inutilisé ; changement de projet sans libération.
**P2-3.** `midiSend` reçoit en mode GTS tous les événements, y compris ceux du takeover clavier : risque de double déclenchement si la machine MIDI reboucle vers GTS.
**P2-4.** `ui3`/`ui6` écrivent dans `S` sans passer par l'undo/redo de `ui1` de façon homogène (à vérifier au cas par cas ; `ui6` écrit `S.v3ghi`, `ui3` écrit `S.dna`/pistes).
**P2-5.** `test-browser-synth.js` et les autres tests navigateur ne dégradent pas proprement quand Chromium est absent (échec brutal au lancement) : la CI doit rester le seul juge.
**P2-6.** Les réglages de skin/son dans `ui5` ne sont pas versionnés avec les clés du projet et grossissent le `localStorage` hors du format `S`.

---

## 9. Ce qui n'existe qu'à l'état de spécification ou de proposition

| Sujet | Document / PR | Statut | Écart avec le code |
|---|---|---|---|
| Mixer, routage, FX, master | PR #16 `GTS-MIXER-ROUTING-FX-MASTER-ARCHITECTURE-V0.md` (Draft) | Proposé | Aucun module ; seulement le champ `mixer` de `TrackModel` |
| Synth — 8+ rôles, pistes duplicables, drumkits | PR #16 `GTS-SYNTH-INSTRUMENT-ROADMAP-V0.md`, `GTS-DRUMKIT-ENGINE-ARCHITECTURE-V0.md`, `GTS-TONAL-SYNTH-ENGINE-ARCHITECTURE-V0.md`, `GTS-SYNTH-MODULATION-AND-DAW-INSTRUMENT-V1.md` | Proposé | `ROLES` de `TrackModel` liste 9 rôles (dont `bass`, `bassline`, `poly-synth`) mais aucun moteur ni UI |
| Audit indépendant de la PR #16 | PR #21 | Revue documentaire | Aucun test logiciel, rendu audio ou écoute |
| Bass engines / styles | PR #15, #22 | Proposé / revue | Aucun code |
| GHI multi-instance / plugin | PR #13, #14 | Proposé / revue | Fabrique + pipeline existent, non branchés dans l'app |
| Groove Intelligence | PR #44 | Étude | Aucun code |
| Contrats d'architecture V1 | `00-START-HERE/ARCHITECTURE-CONTRACTS-V1.md` (main) | Proposition | Décrit la cible (batch unique vers live/MIDI/export/offline) ; non implémentée |
| PolySynth V1 | `POLYSYNTH-ENGINE-V1-PLAN.md` (Phase 0) + rapport Phase 1B | Plan + primitives | Nommé « moteur V1 », mais Phase 1B = primitives uniquement |
| Plugin VST3/AU / standalone | `04-PLUGIN` (docs) | Architecture | Aucun build natif |

À noter : la PR #16 et la PR #21 sont antérieures à la pile #37–#43 et décrivent une cible plus large (8+ rôles, drumkits, modulation, DAW) que ce que le runtime #43 permet aujourd'hui ; elles ne doivent pas être lues comme un état d'implémentation.

---

## 10. Cinq prochaines tâches recommandées

> Ces tâches sont des propositions de suite. Aucune n'a été réalisée dans cet audit. Elles respectent l'ordre de dépendance : d'abord stabiliser et arbitrer, ensuite brancher, puis mixer, puis prouver.

1. **Arbitrer et figer la pile runtime #37→#43 (et la dette PolySynth).**  
   Revue de code indépendante de #43→#37 (diffs cumulés), décision explicite du propriétaire : promouvoir la pile dans `integration` (avec rebase contrôlé et tests complets) ou la remettre en chantier. Décider en parallèle du sort des primitives PolySynth (socle DSP commun ou branche par famille) et des `fx.*`/`master.*` orphelins.  
   *Critère d'acceptation :* décision écrite dans `DECISIONS.md` ; SHA de base et de tête consignés ; `test-v2-intact` 11/11, `test-portabilite` 47/47 et suites runtime vertes sur la base fusionnée ; aucun empilement de nouvelle PR sur une base non arbitrée.

2. **Écrire le contrat d'événements annulables et du pipeline unique (lecture = MIDI = export = offline).**  
   Étendre l'identité d'événement (`eventId` de bout en bout, statut, version de lot) et définir l'annulation (retrait d'événements planifiés, mute/solo par piste, `allNotesOff` ciblé). Trancher le **single path** GHI : wrapper global ou pipeline par instance, jamais les deux. Spécifier la sérialisation/hydratation de l'état runtime (instance, paramètres, CC, mixer) dans le projet.  
   *Critère d'acceptation :* document de contrat + tests unitaires d'annulation (note planifiée retirée avant tir, pas de note fantôme, pas de double application GHI) + test de non-régression lecture/export ; `tests/v3` existants toujours verts.

3. **Brancher réellement le multi-pistes : TrackModel → générateur → registre → instances indépendantes → UI minimale.**  
   Faire de `TrackModel.compile()` + `processTrackTick()` le chemin du scheduler en mode V3 ; créer 2 instances distinctes du même rôle (2 `kick`, etc.) avec `owned:true` et `dispose` sur changement de projet ; ajouter une UI minimale (créer/dupliquer/renommer/supprimer piste et instrument) ; supprimer le mapping 6 rôles → 1 moteur.  
   *Critère d'acceptation :* test d'intégration app (Node + navigateur) prouvant 2 pistes même rôle → 2 instances, routage strict par IDs, libération des nœuds à la suppression, aucun fallback silencieux ; `onUnrouted`/`onError` visibles dans l'UI ; `test-track-model`, `test-instrument-runtime`, `test-instrument-registry` étendus.

4. **Concevoir et implémenter le socle Mixer/FX/master unique.**  
   Spécifier bus par piste/instance, sends, groupes, solo/mute audio, master unique et gain staging ; supprimer la coexistence `bus` V2 / master `synth3` (un seul graphe connecté à `ac.destination`) ; décider de l'emplacement des `fx.*` PolySynth et reporter les sliders FX V2 sur le moteur actif (ou les retirer explicitement) ; persister les paramètres moteur/mixer dans le projet.  
   *Critère d'acceptation :* doc d'architecture + implémentation protégée par des tests de routage/gain (au moins un test offline `OfflineAudioContext` ou équivalent) ; un projet exporté contient et restaure moteur + mixer + presets ; un seul master ; plus aucun réglage son hors projet.

5. **Rétablir une chaîne de preuve complète et honnête.**  
   Dans une branche dédiée : régénérer `index.html`/`dist/*` avec `build.js`, rétablir `test-build-bundle-split` 6/6, exécuter la suite navigateur en CI (Chromium) et, si le matériel est disponible, les protocoles C (docs 25) et M (docs 23). Mettre à jour la matrice d'évidence (unit/integration/browser/listened/hardware) sans jamais confondre simulation et matériel.  
   *Critère d'acceptation :* build reproductible deux fois, 6/6 bundle split, tests navigateur verts tracés (SHA, navigateur, OS), journal `listened`/`hardware-validated` renseigné ou explicitement vide ; aucun composant ne passe à « opérationnel » sans test d'intégration app correspondant.

---

## 11. Annexes

### 11.1 Commandes de reproduction (depuis un export LF de `#43`)

```powershell
# Export LF (évite les faux échecs SHA de test-v2-intact)
git -c core.autocrlf=false archive --format=zip origin/feat/v3-track-event-generation-2026-12-24 workbench/higts-dev4 | Set-Content -AsByteStream C:\Temp\te-gen.zip
Expand-Archive C:\Temp\te-gen.zip C:\Temp\te-gen-lf
cd C:\Temp\te-gen-lf\workbench\higts-dev4
node tests/v3/test-v2-intact.js
node tests/v3/test-portabilite.js
node tests/v3/test-event-pipeline.js
node tests/v3/test-event-identity.js
node tests/v3/test-instrument-registry.js
node tests/v3/test-instrument-runtime.js
node tests/v3/test-track-model.js
node tests/ghi/test-ghi-contract.js
node tests/ghi/test-ghi-portable-context.js
node tests/v3/test-build-bundle-split.js   # 4/6 échecs attendus sans rebuild
```

### 11.2 Fichiers consultés (sources et docs)

- **Sources `#43`** : `workbench/higts-dev4/src/audio.js`, `engine.js`, `styles.js`, `synth3.js`, `ui1.js`–`ui6.js`, `ui6-bootstrap.js`, `head.html`, `standalone-shim.js`, `src/v3/*.js` (core3, dna, relations, grammars, grammar-hardtek, compose, cc, midi3, ports, transport, serialize, event-identity, event-pipeline, instrument-registry, instrument-runtime, track-model, ghi-core, ghi-config, ghi-filter, ghi-adapter), `build.js`, `tests/v3/load.js`.
- **Sources `integration`** : mêmes fichiers sans les modules runtime #37–#43 ; `INTEGRATION-STATUS.md`.
- **PolySynth** : `src/v3/polysynth-params.js`, `polysynth-dsp.js`, `tests/polysynth/*`, `docs/POLYSYNTH-DSP-AUDIT-V1.md`, `docs/POLYSYNTH-ENGINE-V1-PLAN.md`.
- **Docs `main`** : `README.md`, `CONTRIBUTING.md`, `PROJECT-STATUS.md`, `DECISIONS.md`, `00-START-HERE/{ARCHITECTURE-CONTRACTS-V1,CONVERGENCE-PLAN,WORK-QUEUE}.md`, `05-QUALITY/*`, `03-SYNTH/README.md`, `03-SYNTH/prototypes/synth-engine-v2.js`.
- **Docs `integration`** : `docs/01` à `docs/26`, `docs/STATS-EMPIRIQUES.md`, `docs/V3-TRACK-INSTANCE-MODEL.md`, `docs/INSTRUMENT-EVENT-RUNTIME.md`, `docs/SYNTH-INSTANCE-LIFECYCLE.md`, `docs/GHI-EVENT-IDENTITY-CONTRACT.md`, `docs/GHI-FILTER-FACTORY-PROTOTYPE.md`.
- **PR / specs** : captures `pulls.json`, `branch-relations.json`, `refs.txt`, `worktrees.txt` ; diffs `main...` des PR #14, #15, #16, #20, #21, #44 ; contenu de #21 (audit synth), titres de #16 (roadmap/mixer/modulation/drumkit).

### 11.3 Limites de l'audit

- Audit **statique + tests Node ciblés** ; pas d'exécution temps réel du scheduler, de l'UI ou du moteur audio.
- Aucun rebuild : les artefacts `index.html`/`dist/*` n'ont pas été vérifiés par rapport aux sources ; `test-build-bundle-split` échoue pour cette raison, pas nécessairement pour un défaut de code.
- Les tests navigateur documentés (205 assertions) et PolySynth (324 + 706) n'ont pas été rejoués ici ; ils sont rapportés comme preuves du dépôt, avec leur niveau (`S` / `U`).
- Aucune écoute, aucun DAW, aucun matériel : les niveaux `listened` et `hardware-validated` restent vides pour tous les composants.
- La lecture des diffs des branches GHI #27–#36 et des PR #24/#26 a été ciblée (fichiers et généalogie) ; chaque module correspondant a été relu dans son état cumulé `#43`, pas diff par diff.
- `main` ne contenant pas le code applicatif, toute affirmation sur « l'application » vise `workbench/higts-dev4` sur `integration` et/ou `#43`, ce qui est précisé à chaque fois.
