# Drum Kit — routage audio indépendant par piste (V1)

Statut : implémenté et testé (contrats + rendu hors ligne + AudioContext temps réel dans Chromium). Aucune écoute humaine, aucune mesure CPU/RAM, aucun test matériel : voir §8.
Branche : `feat/drum-kit-per-track-routing-2026-12-26`, Draft PR vers `audit/drum-runtime-integration-readiness-2026-12-26` (PR #52). Mission : commentaire de la PR #52.

## 1. Revue critique du prototype (`drum-kit-factory.js` de la PR #52)

| Constat | Preuve | Conséquence |
|---|---|---|
| Un moteur 808 partagé, un seul bus par voix, un seul `out` | `drum-engine-808.js` : `voiceOut[id]` et `out` uniques | Gain/pan/mute par piste impossibles sans cross-talk |
| Deux pistes du même rôle partagent bus, filtre automatisé et état | rendu hors ligne (§6, contrôle négatif) : un charleston fermé « de la piste B » étrangle l'ouvert « de la piste A » (écart 6,8e-2) | L'indépendance exigée par la mission n'était pas atteignable dans ce contrat |
| L'adaptateur n'avait pas d'`allNotesOff` | registre : `panic()` ne fait rien sans cette méthode | Un panic de piste n'arrêtait rien |
| `owned:false` côté registre | `registry.unregister()` externe laissait le kit croire la piste vivante | Fuite possible de ressources |
| L'accent V3 (`acc`) n'était jamais lu | le moteur ne lisait que `event.accent`, alors que `TrackModel` émet `acc` | **Bug** : accents des pistes perdus (corrigé, mesuré ×1,18, §6) |
| `setParam` acceptait `null` (→ 0) | `Number(null) === 0` | Durci : `null`, `''`, booléens refusés |

## 2. Topologie retenue

```
piste kick A ─ VoiceHandle(kick) ─ DrumTrackChannel(gain → pan) ┐
piste kick B ─ VoiceHandle(kick) ─ DrumTrackChannel(gain → pan) ┤
piste hat  C ─ VoiceHandle(hat)  ─ DrumTrackChannel(gain → pan) ┼─► kit.out (somme) ─► output du kit
piste perc D ─ VoiceHandle(tom)  ─ DrumTrackChannel(gain → pan) ┘
                        ▲ chaque chemin est disjoint jusqu'à la somme
```

- **DrumKitInstance** (`createDrumKitFactory`) : propriétaire LOGIQUE et unique du cycle de vie (voix, canaux, somme).
- **DrumVoiceInstance / VoiceHandle** (`drum-voices-808.js`) : une voix par piste, spécialisée par rôle, avec son état propre (oscillateurs actifs, enveloppes, filtre automatisé, état de choke du charleston, paramètres).
- **MixerChannel** (`drum-track-channel.js`) : gain → pan, mute, solo, un par piste ; jamais partagé.
- **DrumKitDefinition** (`GTS3.drumKitDefinitions['drum-808']`) : immuable ; rôles → voix, schéma, fabrique de voix.
- **Ressource partagée : uniquement le buffer de bruit**, immuable après création, en cache par AudioContext (`WeakMap`).

### Options comparées

| Option | Indépendance gain/pan/mute | Isolation d'état des voix | Nœuds du graphe, 4 pistes (kick/clap/hat/perc), après une frappe chacune* | Verdict |
|---|---|---|---|---|
| A. moteur 808 complet par piste | oui | oui | **72** (17 filtres, 38 gains) : chaque piste alloue les 4 voix, dont 3 inutiles | rejetée : redondante |
| B. moteur partagé + taps par piste en aval | partiellement (après la voix) | **non** : bus, filtre et enveloppes partagés | 45 (mais les taps ne servent qu'au volume) | rejetée : c'est le prototype |
| **C. une voix par piste + canal par piste (retenue)** | **oui** | **oui** | **45** | retenue |
| D. pool de voix AudioWorklet | oui | oui | non mesuré | hors périmètre (aucun benchmark) |

\* Comptage de nœuds d'un faux graphe : un fait structurel, **pas** une mesure de CPU ni de RAM. Aucun gain de performance n'est revendiqué.
Cas du critère (2 kick + 2 hat, une frappe chacune) : 56 nœuds ; la banque métallique (6 oscillateurs + 1 source de bruit) n'existe que sur les pistes hat, et une fois par piste hat.

## 3. Contrats

**VoiceHandle** (`GTS3.drumVoices808.createVoice(ac, voiceId, {params, noiseBuffer})`) : `trigger(event, when)`, `setParam`, `getParam`, `getParams`, `allNotesOff(when)`, `dispose(when)` idempotent, `output`, `bus`. L'événement n'est jamais copié ni muté ; lit `vel`/`velocity`, `acc`/`accent`, `open`.

**DrumTrackChannel** (`GTS3.createDrumTrackChannel`) : fail-closed. Sans `GainNode` et `StereoPannerNode`, la création échoue ; il n'y a aucun repli silencieux vers un contrôle commun au kit.

**DrumKit** (`GTS3.createDrumKitFactory({ac, registry, kitId, definition, output})`) :
`bindTrack({trackId, instrumentId, roleId, mixer:{gain,pan,mute,solo}, params})`, `unbindTrack`, `setTrackGain/Pan/Mute/Solo/Param`, `getTrackState`, `getTrackTaps` (lecture seule, pour mesure), `listBindings`, `describe`, `panic`, `dispose`.
Hydratation atomique : `GTS3.createDrumKitFromDescriptor(descriptor, {ac, registry, output})`.

**Registre** : inchangé (aucune modification de `instrument-registry.js`). Chaque piste a sa propre entrée (`instrumentId` unique, ce que `TrackModel` impose déjà), `owned:true`, adaptateur avec `trigger`, `allNotesOff`, `dispose`. Un `unregister` externe libère donc la piste côté kit.

## 4. Sémantique de mixage et de cycle de vie

- **Mute** : le gain du canal descend à 0 (fondu 12 ms), le gain mémorisé revient au dé-mute, l'adaptateur n'invoque plus la voix, et les voix en cours sont **arrêtées 100 ms plus tard** (sinon une queue longue réapparaîtrait au dé-mute : défaut trouvé par le test hors ligne, corrigé).
- **Solo** : portée = un kit. Le solo d'une piste supprime les autres pistes du même kit, jamais celles d'un autre kit. Mute l'emporte sur solo.
- **Retrait d'une piste** : sa voix et son canal sont détruits, les autres pistes ne sont pas touchées, le kit reste vivant.
- **Dernier retrait** : le kit est détruit une seule fois (somme déconnectée). `registry.dispose()` suivi de `kit.dispose()` (ou l'inverse), `panic`, `stop` sont idempotents.
- **Événements** : identité `trackId`/`instrumentId`/`roleId`, `offset`, ratchets, vélocité, accent, passent sans copie ; `when` est transmis tel quel (scheduler unique). Aucun choke inter-pistes : chaque piste hat ne se choke qu'elle-même.

## 5. Moteur historique

`createDrumEngine808` (PR #48) est conservé avec la même API mais devient une composition des quatre voix : le DSP n'existe qu'une fois. Rendu hors ligne identique à l'ancienne implémentation (baseline figée `tests/v3/baseline/drum-engine-808-pre-voices.js`) : écart max 6e-8 sur 70 560 échantillons.

## 6. Tests

| Fichier | Nature | Ce qu'il prouve |
|---|---|---|
| `tests/v3/test-drum-engine-808.js` | faux contexte (existant, inchangé) | API du moteur composé |
| `tests/v3/test-drum-kit-factory.js` (70) | faux Web Audio **à graphe**, vrai code | chemins disjoints, topologie exacte voix→gain→pan→somme, mute/solo, deux kits, cycle de vie (retrait, dernier retrait, unregister externe, dispose du registre, panic idempotent), événements gelés non mutés, rollback, fail-closed, hydratation, runtime réel (TrackModel → registre) avec ratchets/offset |
| `tests/v3/test-browser-drum-routing.js` (24) | **OfflineAudioContext + AudioContext, Chromium** | voir ci-dessous |

Mesures hors ligne (Chromium, 44,1 kHz) : A pan −1 seule → canal R < 1e-9 ; A+B simultanées : L identique à A seule et R identique à B seule (écart < 1e-9) ; gain B 1,0/0,5 = 2,0000 ; pan centré = 0,7071 du pan dur ; mute à la création et en cours de rendu ; solo ; charleston ouvert d'une piste non étranglé par l'autre (écart 1,5e-8 = bruit float32), **contre-épreuve** : même scénario sur un moteur partagé → écart 6,8e-2 ; paramètres de voix indépendants ; accent ×1,180 ; 4 pistes : mixage = somme des rendus individuels (écart 1,3e-7) ; retrait en cours de rendu ; deux kits (panic + dispose du kit 1 laissent le kit 2 identique) ; non-régression du moteur historique.

## 7. Persistance minimale

`kit.describe()` produit un descripteur JSON pur (`kitId`, `definitionId`, pistes avec `trackId`, `instrumentId`, `roleId`, `mixer`, `params`) ; `createDrumKitFromDescriptor` le recharge de façon atomique (rollback du registre en cas d'échec). Le descripteur est lisible par `TrackModel` (mêmes `mixer.gain/pan/mute/solo`), mais **aucune intégration à `serialize.js`, `instance-model.js` ni au format projet n'est faite** : voir §8.

## 8. Limites et éléments non vérifiés

- **Aucune écoute humaine** : les tests mesurent des niveaux et des identités d'échantillons, pas la qualité sonore. **Aucun claim de fidélité TR-808.**
- **Aucune mesure CPU/RAM** ni benchmark comparatif : le tableau §2 compte des nœuds, rien d'autre. Chaque piste hat porte sa propre banque de 6 oscillateurs en marche continue : coût à mesurer sur mobile avant tout usage dense.
- **Navigateur** : Chromium (Playwright) seulement ; Firefox/Safari non testés. `StereoPannerNode` est exigé (échec explicite sans lui).
- Le test `AudioContext` temps réel mesure des niveaux via `AnalyserNode` sur les taps par piste ; l'état « running » dépend de l'environnement et le test le signale (SKIP explicite) s'il n'est pas atteint.
- **Persistance** : pas de `DrumKitModel` dans `serialize.js` / format projet ; pas d'intégration `InstanceModel`/`createInstrumentFactory` (resté Acid-only) ; aucune UI.
- **Choke inter-pistes** (charleston fermé qui étrangle l'ouvert d'une AUTRE piste) : non implémenté ; à ajouter comme groupe de choke explicite et optionnel, jamais implicite.
- Mute/solo : l'arrêt des voix à +100 ms est une constante de conception, non réglable, non écoutée.
- Pas de 909, 707, Analog Rytm-inspired ni DRM1-inspired : volontairement hors mission ; la définition de kit est conçue pour les accueillir sans toucher au propriétaire de kit.
