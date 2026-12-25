# POLYSYNTH ENGINE V1 — diagnostic de compatibilité et plan d'intégration

**Date :** 2026-12-25  
**Statut :** PHASE 0 terminée (diagnostic + plan) ; implémentation à suivre sur la même branche.  
**Nature :** document de travail, sans prétention de validation sonore ou matérielle.

## 1. Base Git et périmètre

- Dépôt : `C:\DEV\HI-GTS`, branche de travail créée : `feat/polysynth-engine-v1-2026-12-25`.
- Branche de base choisie : `origin/feat/v3-track-event-generation-2026-12-24` (PR #43, Draft, non fusionnée).
- SHA de base exact : `dad1f52dcb446dabd7dd70c4a3719a8b41b68041`.
- Raison : c'est la branche de la pile V3 la plus avancée ; elle contient déjà `GTS3.createInstrumentRegistry`, `GTS3.createInstrumentRuntime`, `GTS3.TrackModel` (rôle `poly-synth` présent), `GTS3.toProject` / `GTS3.sanitizeProject` et `GTS3.TrackModel.compile`. Aucun de ces modules n'est sur `main` (`69ef215d1bc72fcda668857e08f9f26c2cfe8047`) ni sur `origin/integration/higts-dev3-ghi` (`3221f2a6f39712ae3b6ab8d013f8777765ec0b20`).
- Travail isolé dans un worktree dédié : `C:\DEV\HI-GTS-polysynth`. Aucun fichier des autres missions n'est modifié. Les fichiers V2 protégés (`src/engine.js`, `src/styles.js`, `src/audio.js`, `src/standalone-shim.js`, `tests/golden/golden-v21.json`) restent inchangés.
- Livraison prévue : commits explicites par phase, PR Draft ciblant la branche de base de la pile (#43) tant que celle-ci n'est pas fusionnée ; aucune fusion, aucune suppression de branche. Si #43 est fusionnée avant la publication, la PR sera retargetée vers `integration/higts-dev3-ghi` sans réécrire l'historique.

## 2. Diagnostic de compatibilité de l'existant

### 2.1 État sonore existant

| Élément | Constat | Conséquence pour POLYSYNTH |
|---|---|---|
| `src/synth3.js` | Synthé legacy monolithique `GTS3.synth = IIFE` ; rôles kick/clap/hat/perc/acid/lead ; lead polyphonique 8 voix codé en dur ; chaîne Web Audio (sat/comp/lim/clip). | Ne pas l'utiliser comme moteur POLYSYNTH et ne pas le casser. Le rôle `poly-synth` reste distinct de `lead`, `acid`, `bass`, `bassline`. |
| `src/audio.js` | Scheduler legacy et routage MIDI globaux ; appelle `tickEvents → voice/midiSend`. | Aucune dépendance du moteur POLYSYNTH au scheduler. L'adaptateur V3 est un point d'entrée explicite. |
| `src/v3/instrument-registry.js` | `register({instrumentId, trackId, roles, audio, midi, owned})` ; `audio` doit exposer `trigger(event, when, stepDuration)` ; destruction seulement si `owned: true`. | L'adaptateur POLYSYNTH expose exactement `trigger(event, when, stepDuration)`, `allNotesOff(at?)`, `dispose()` ; ownership explicite. |
| `src/v3/instrument-runtime.js` | Convertit `event.offset × stepDuration` en temps audio et appelle `registry.dispatch`. | Les événements POLYSYNTH doivent accepter un temps `when` absolu (secondes) et une durée `dur` en pas. |
| `src/v3/track-model.js` | Rôle `poly-synth` déjà listé ; événements `{note, vel, dur, acc, slideIn, offset, ratchetIndex, ratchetCount, patternId}` ; `compile()` fournit un snapshot temps réel. | L'adaptateur lit ces champs sans modifier le modèle de piste ni le pattern. |
| `src/v3/serialize.js` | Persiste `v3tracks` ; `instrument.engineId/presetId/params` déjà prévus ; format projet V3. | Ne pas modifier ce module. Fournir une sérialisation d'instance propre et un adaptateur piste → instance / instance → piste, sans revendiquer l'hydratation complète d'un projet. |
| `build.js` | Concaténation dans un seul scope global ; `V3_CORE` est inclus dans `dist/gts3-engine.js` (portable) et dans l'application ; `synth3.js` uniquement dans l'application. | Les modules POLYSYNTH purs vont dans `src/v3/` et donc dans le bundle portable. L'hôte Web Audio/AudioWorklet reste hors `src/v3/` (dépendance navigateur interdite dans `src/v3/`). |
| `tests/v3/test-portabilite.js` | Analyse statique de `src/v3/*.js` : pas de `window`, `document`, `AudioContext`, `Math.random`, `Date`, `performance`, `console`, `process`, `require`, etc. ; les modules autres que `core3.js` ne doivent pas utiliser de global V2. | Le moteur POLYSYNTH est 100 % déterministe, sans DOM/Web Audio/horloge/aléa système. L'aléa (S&H, noise) utilise un PRNG explicite à graine. |
| `tests/v3/load.js`, `tests/run-all.sh` | Chargement explicite des sources V3 et runner officiel. | Ajouter les nouveaux modules à l'ordre de chargement et les nouveaux tests au runner, sans modifier les assertions existantes. |

### 2.2 Contraintes de validation constatées

- `node`, `npm` et `python` ne sont pas dans le `PATH` système. Validation locale possible avec l'outillage présent dans `C:\Users\User\AppData\Local\Temp\opencode\higts-tools` : Node `v22.24.0`, Playwright `1.66.1` + Chromium, Python `3.13.17` embarqué. La CI GitHub (`higts-dev4.yml`, Node 22) reste la référence de publication.
- Le worktree Windows était en CRLF (`core.autocrlf=true`), ce qui faisait échouer à tort `test-v2-intact` (SHA sur octets) ; il a été normalisé en LF dans le worktree POLYSYNTH, isolé du dépôt principal.
- Les artefacts générés (`index.html`, `dist/artifact-fragment.html`, `dist/gts3-engine.js`) présents dans le commit de base sont en retard sur les sources ; `node build.js` les reconstruit. Ils seront reconstruits et commités avec les changements de code.
- Baseline avant modification, runner Node : tous les tests non navigateur passent ; tests navigateur : 11/12 passent, `test-browser-b2` échoue déjà (1 échec sur 9, test sensible au timing) avant toute modification POLYSYNTH. Ce point sera re-vérifié sans être masqué.
- Aucune écoute humaine ne peut être réalisée par l'agent : les validations livrées sont des mesures DSP et des tests reproductibles. Les essais d'écoute humaine restent à faire et sont documentés comme non réalisés.
- Les benchmarks seront exécutés en rendu hors-ligne déterministe (Node, blocs de 128 échantillons, 44,1 kHz) : ils mesurent le coût DSP et les dépassements de budget par bloc, pas les underruns d'un périphérique audio réel ni le thread AudioWorklet en conditions live. Aucun chiffre ne sera inventé.

## 3. Architecture cible

Modules nouveaux, sans abstraction superflue :

- `src/v3/polysynth-params.js` — schéma de paramètres, defaults, bornes, assainissement, descripteurs pour futurs panneaux, presets d'usine (contrat de paramètres).
- `src/v3/polysynth-dsp.js` — briques DSP sans allocation : PRNG déterministe, PolyBLEP, oscillateur, enveloppe ADSR, LFO (sine/triangle/square/saw/random S&H, sync musicale), filtre TPT SVF (LP/HP/BP/Notch) avec drive/saturation.
- `src/v3/polysynth-effects.js` — effets globaux préalloués : chorus, delay, reverb algorithmique, distorsion, saturation, phaser (chaîne partagée, bypass complet `fx.enabled=false`).
- `src/v3/polysynth-engine.js` — `GTS3.PolySynth.create(options)` : VoiceManager, voix préallouées, unison, matrice de modulation, gestion d'événements datés, MIDI/expressivité, rendu stéréo en buffers fournis.
- `src/v3/polysynth-presets.js` — `GTS3.PolySynthPresets` : registre de presets, sérialisation/restauration/versionnement d'instance, cas preset manquant, moteur indisponible.
- `src/v3/polysynth-adapter.js` — adaptateur V3 : instance de registre (`trigger`), MIDI bytes, lecture de piste `TrackModel` / écriture `instrument` sans toucher au pattern, pont de métadonnées d'instance.
- `src/polysynth-webaudio.js` (application uniquement) — hôte Web Audio : AudioWorklet prioritaire, génération du source worklet, connexion/déconnexion, messages de paramètres/événements ; aucun traitement DSP lourd sur le thread principal.

### 3.1 Contrat moteur

Factory : `GTS3.PolySynth.create(options)`.

Méthodes d'instance : `noteOn`, `noteOff`, `allNotesOff`, `allSoundOff`, `pitchBend`, `modWheel`, `aftertouch`, `expression`, `setSustain`, `cc`, `midiMessage`, `setParam`, `getParam`, `getParams`, `setPreset`, `getPresetId`, `serializeInstance`, `loadInstance`, `render(left, right, numFrames)`, `connect(sink)`, `stats()`, `dispose`.

L'adaptateur V3 reprend le contrat de registre : `trigger(event, when, stepDuration)`, `allNotesOff(at?)`, `dispose()`, et délègue les méthodes du contrat moteur.

### 3.2 Unités et conventions

- Temps : secondes pour les enveloppes (attack/decay/release), `bpm` pour les divisions synchronisées ; timeline moteur en échantillons (`frame`), les API acceptent un temps en échantillons absolus optionnel.
- Fréquence filtre : Hz (20–20000). Cutoff modulé en octaves. Résonance : 0–1. Drive/saturation : 0–1.
- Pitch : demi-tons pour `pitch` (matrice), cents pour `detune` ; pitch bend normalisé −1…+1 appliqué selon `midi.bendRange` (demi-tons).
- Oscillateurs : 3 emplacements (`osc1..osc3`), formes `sine`, `saw`, `square`, `pulse`, `triangle`, `noise` ; `octave` (−4…+4), `semi` (−24…+24), `detune` (cents), `phase` (0…1), `level` (0…1), `pw` (0,05…0,95), `fmSource` (−1 = off, 0…2), `fmAmount` (indice de modulation de phase), `syncTo` (−1 = off, 0…2, source d'indice inférieur). Wavetable/additive/hybride : extensible mais non implémenté, non revendiqué.
- Voix : polyphonie configurable 1–64 (pool préalloué), `voice.stealing` (`oldest`, `quietest`, `none`), priorité aux notes tenues, notes répétées (`retrigger` ou `stack`), glide à la réutilisation de voix, pan, niveau.
- Unison : `unison.count` 1–8, `unison.detune` (cents max), `unison.width` (0–1), `unison.phaseSpread` (0–1).
- Matrice : lignes `{source, destination, depth}` ; sources `lfo1..3`, `ampEnv`, `filterEnv`, `modEnv`, `velocity`, `keyTrack`, `aftertouch`, `modWheel`, `pitchBend`, `constant`, `voiceRandom` ; destinations `pitch`, `detune`, `filter.cutoff`, `filter.resonance`, `amp`, `osc1.level..osc3.level`, `pulseWidth`, `osc1.pw..osc3.pw`, et `fx.*` (valeur moyenne des voix actives).
- Effets : globaux, `fx.enabled` (false = coût nul), chaque effet activable et mixable ; chorus, delay (libre ou synchronisé), reverb algorithmique, distorsion, saturation, phaser.
- MIDI : noteOn/noteOff (vélocité 0 = noteOff), sustain CC64, pitch bend normalisé, mod wheel CC1, aftertouch de canal et aftertouch polyphonique de base, expression CC11, CC74 cutoff, CC71 résonance, CC7 volume, CC121 reset contrôleurs, CC120 all sound off, CC123 all notes off. Pas de revendication MPE complète.

### 3.3 Presets et persistance

- Métadonnées d'instance : `engineId: 'polysynth-v1'`, `engineVersion: 1`, `instrumentId`, `trackId`, `presetId`, paramètres personnalisés.
- Document d'instance versionné : `{schema: 'gts-polysynth-instance', schemaVersion: 1, engineId, engineVersion, instrumentId, trackId, presetId, params}`.
- Registre de presets d'usine + extension ; preset par défaut `init`.
- Restauration : assainissement strict (paramètres inconnus/invalides → notes, valeurs par défaut), preset manquant avec paramètres personnalisés → paramètres restaurés, preset manquant sans paramètres → preset par défaut, `engineId` inconnu ou version future → erreur explicite sans toucher au pattern.
- Intégration piste : `instrument.engineId/presetId/params` mis à jour par adaptateur explicite ; `pattern.steps` n'est jamais modifié. L'hydratation complète d'un projet V3 (recréation orchestrée des moteurs, bus, scheduler) reste hors périmètre et documentée comme dépendance du chantier Project Hydration / Instrument Lifecycle.

## 4. Plan par phases

| Phase | Contenu | Validation |
|---|---|---|
| 0 | Diagnostic, choix de base, plan | Ce document, état Git vérifié |
| 1 | Contrat, paramètres, descripteurs, erreurs, cycle de vie | Tests contrat + instances indépendantes + dispose |
| 2 | Oscillateurs PolyBLEP/PM/sync, Voice Manager, polyphonie, vol de voix, notes répétées, release, sustain, glide, préallocation | Tests voix 8/16/32/64, vol, préallocation, stabilité |
| 3 | Filtre TPT SVF 4 modes + drive/saturation, enveloppes ADSR amp/filtre/mod | Réponse fréquentielle, stabilité extrême, timings enveloppes, lisses |
| 4 | LFO 3 sources, formes, sync musicale, phase, matrice multi-sources/multi-destinations, modulation d'effets | Tests formes/sync, matrice, modulation en cours de note |
| 5 | Unison déterministe, largeur stéréo, pan ; effets globaux Chaîne complète | Tests 8×4 / 16×8, effets, bypass, stabilité, gains |
| 6 | MIDI/CC/aftertouch/expression/sustain, presets, sérialisation, adaptateur V3 (registre/runtime/track/serialize) | Tests MIDI, presets, cas manquants, deux instances, intégration piste |
| 7 | Qualité objective : aliasing vs référence naïve, THD, réponse filtre, enveloppes/transitoires, bruit, clipping, stéréo, reproductibilité | `test-polysynth-quality.js` + mesures publiées |
| 8 | Benchmarks B1–B10 reproductibles | `bench-polysynth.js`, résultats réels et environnement publiés |
| 9 | Hôte Web Audio AudioWorklet + fallback explicite, test navigateur OfflineAudioContext, docs finales | `test-browser-polysynth.js`, `run-all.sh` complet |

## 5. Critères de sortie et non-revendications

- Tous les tests POLYSYNTH ajoutés passent ; le runner historique reste vert (hors échec préexistant constaté et documenté).
- Les mesures DSP sont fournies avec protocole et valeurs réelles ; aucune écoute humaine n'est prétendue.
- Non implémenté et non revendiqué : wavetable/additive/hybride/sample layers, matrice FM multi-opérateurs, MPE complète, hydratation complète de projet V3, plugin natif/standalone, benchmark audio temps réel matériel.
