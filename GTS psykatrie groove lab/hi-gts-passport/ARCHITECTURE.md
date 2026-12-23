# ARCHITECTURE — HI-GTS v3.1.0-dev.1

## 1. Vue d'ensemble

HI-GTS est une application musicale monolithique (un seul fichier HTML embarquant moteur + UI + DSP). L'architecture est organisée en couches logiques, même si tout est dans un seul fichier pour l'instant.

```
┌─────────────────────────────────────────────────────────────┐
│                    INTERFACE UTILISATEUR                     │
│  (HTML/CSS : grille, mixer, sections, panneaux V3, GHI)      │
└─────────────────────────────────────────────────────────────┘
                              │
┌─────────────────────────────────────────────────────────────┐
│                    COUCHE D'ORCHESTRATION                    │
│  - Gestion de l'état S (projet)                              │
│  - Lecture/écriture JSON (projet V2/V3)                      │
│  - Sanitisation des imports (sanitizeState)                  │
│  - Undo/Redo (40 niveaux)                                    │
└─────────────────────────────────────────────────────────────┘
                              │
┌─────────────────────────────────────────────────────────────┐
│              MOTEUR DE SÉQUENCER (GTS V2)                    │
│  - tickEvents(S, P, B, tk) : source unique des événements    │
│  - Générateurs de style (registerEngine)                     │
│  - Évolution, mutation, morph                                │
│  - Export MIDI (SMF, ZIP)                                    │
└─────────────────────────────────────────────────────────────┘
                              │
┌─────────────────────────────────────────────────────────────┐
│              INTELLIGENCE HARMONIQUE (GHI)                   │
│  - Filtre sur tickEvents (re-harmonisation Acid/Lead)        │
│  - Tonnetz, P/L/R (Riemann), distances                       │
│  - 4 comportements : STABLE, TENSION, TRANSFORM, EXPLORE     │
│  - Notes forcées par pas                                     │
└─────────────────────────────────────────────────────────────┘
                              │
┌─────────────────────────────────────────────────────────────┐
│              MODE V3 (COMPOSITION COORDONNÉE)                │
│  - Grammaires (Hardtek, Psytrance, Psytek)                   │
│  - DNA (énergie, syncope, remplissage)                       │
│  - Relations entre rôles (follow, avoid, complete, respond)  │
│  - Réparations bornées                                       │
└─────────────────────────────────────────────────────────────┘
                              │
┌─────────────────────────────────────────────────────────────┐
│              SYNTHÈSE AUDIO (V2 + nouveau Synth Engine)      │
│  - Web Audio API : oscillateurs, filtres, enveloppes         │
│  - Acid 303-like (Open303 portage)                           │
│  - Batterie (kick, clap, hat, perc)                          │
│  - Leads (Supersaw, Hoover, Pluck psy)                       │
│  - Mixer par piste + VU-mètres                               │
│  - AudioWorklet (secours ScriptProcessor)                    │
└─────────────────────────────────────────────────────────────┘
                              │
┌─────────────────────────────────────────────────────────────┐
│              MIDI / EXPORT                                   │
│  - Sortie MIDI live (Web MIDI)                               │
│  - Export .mid (SMF), .zip, WAV hors-ligne                   │
│  - Export Ableton Live, export matériel                      │
└─────────────────────────────────────────────────────────────┘
```

## 2. Fichiers clés (dans le fichier monolithe `index.html`)

| Section | Lignes approximatives | Rôle |
|---------|----------------------|------|
| CSS + Skins | 1-100 | Styles, thèmes par style, clair/sombre |
| Moteur V2 (engine.js embarqué) | 236-812 | Théorie, générateurs, mutation, morph, MIDI SMF, ZIP |
| Moteurs de style (ACIDCORE, TRIBE, PSYTRANCE, PSYTEK) | 632-812 | Générateurs dédiés par style |
| GTS V3 (GTS3 namespace) | 813-1754 | Noyau V3, ADN, grammaires, relations, compose, MIDI V3, ports, transport, GHI, synth5-core |
| GHI (Intelligence harmonique) | 1645-1754 | Noyau pur GHI + adaptateur + filtre tickEvents |
| Synth5 (DSP) | 1756-2103 | Acid303, batterie, leads, engine AudioWorklet |
| Écoute Web Audio | 2105-2180 | initAudio, vKick, vClap, vHat, vPerc, vAcid, vLead |
| File MIDI + Scheduler | 2181-2252 | midiSend, midiPump, midiStopAll, scheduleTick, sched, startPlay, stopPlay |
| Interface UI | 2253-3393 | buildTracks, renderSteps, renderInsp, bindPanels, V3 UI, V4 MIDI UI, GHI UI, Synth5 UI |
| Démarrage | 3394-3397 | loadSaved, buildTracks, v3Init, bindPanels |

## 3. Règles d'architecture (à respecter)

1. **V2 intact** : `engine.js`, `styles.js`, `audio.js` ne doivent jamais être modifiés. Test `v2-intact` doit rester vert (11/11).
2. **Fonctions pures** : `tickEvents`, `renderEvents`, `stepEvent` doivent être déterministes (même graine = même résultat). Lecture = Export.
3. **GHI indépendant** : Le GHI ne connaît ni l'audio, ni le transport, ni le MIDI. Il reçoit des paramètres et répond par une hauteur.
4. **Synth indépendant** : Le moteur de synthèse doit pouvoir fonctionner sans le GHI.
5. **Pas de DOM dans le moteur V3** : `src/v3/` ne doit pas accéder à `window` / `document` / `navigator`.
6. **Adaptateur unique** : `GTS3.v2` est le seul point de lecture des globaux V2 depuis le V3.

## 4. Formats de données

### Projet V2 (`S.v = 2`)
```json
{
  "v": 2,
  "style": "acid",
  "bpm": 135,
  "swing": 54,
  "root": 4,
  "scale": "Phrygien",
  "seed": 303,
  "gen": 0,
  "tracks": [...],
  "evo": { "on": 0, "bars": 4, "amt": 0.15, "ret": 0, "layers": 0 },
  "char": { "stab": 0.6, "vari": 0.4, "cplx": 0.5, "chaos": 0.2 },
  "morph": 0, "A": null, "B": null
}
```

### Projet V3 (`S.genVersion = 3`)
```json
{
  "v": 3,
  "genVersion": 3,
  "dna": { "grammar": "hardtek", "energy": 0.6, "sync": 0.5, "fill": 0.5, "relations": [...] },
  "v3": { "app": "3.0.0-dev.2", "generator": 1, "format": 3 },
  "v3midi": { ... },
  "v3ghi": { "on": false, "beh": "STABLE", "amount": 60, ... }
}
```

### Étape de step (pas)
```json
{
  "on": 1, "v": 100, "n": 0, "o": 0, "a": 0, "s": 0, "l": 1, "p": 100,
  "ghiNote": null
}
```

## 5. API publique (fonctions globales)

| Fonction | Rôle |
|----------|------|
| `newState()` | Crée un nouveau projet par défaut |
| `generateAll(S)` | Génère toutes les pistes selon le style courant |
| `tickEvents(S, P, B, tk)` | Produit les événements MIDI pour un tick donné |
| `renderEvents(S, bars, evo)` | Produit tous les événements pour N mesures |
| `exportFiles(S, bars, evo)` | Produit les fichiers .mid pour l'export |
| `sanitizeState(o)` | Valide et assainit un projet importé |
| `GTS3.run(S, opts)` | Composition coordonnée V3 |
| `GTS3.compose(S, opts)` | Composition pure V3 (n'écrit pas dans S) |
| `GTS3.ghi.filter(S, evs, tk, cfg)` | Filtre GHI sur les événements |
| `GTS3.ghi.setForced(trackId, tick, note)` | Force une note sur un pas |
| `GTS_Synth5Factory()` | Factory du moteur DSP (AudioWorklet compatible) |

## 6. Plan de refactoring (séparation du monolithe)

```
Étape 1 : Extraire CSS → src/styles.css
Étape 2 : Extraire moteur V2 → src/engine.js
Étape 3 : Extraire DSP synth5 → src/synth5-core.js
Étape 4 : Extraire GHI → src/ghi-core.js + src/ghi-adapter.js
Étape 5 : Extraire V3 → src/v3/core3.js + src/v3/grammars.js + ...
Étape 6 : Extraire UI → src/ui.js
Étape 7 : Créer build.js (concaténation pour produire le HTML distribuable)
Étape 8 : Créer src/synth-engine.js (nouveau moteur de synthèse, Étape 1 de la proposition)
```

## 7. Technologies utilisées

- HTML5, CSS3, JavaScript ES6+
- Web Audio API (AudioContext, OscillatorNode, BiquadFilter, DynamicsCompressor, AnalyserNode, AudioWorklet)
- Web MIDI API (navigator.requestMIDIAccess)
- OfflineAudioContext (export WAV hors-ligne)
- localStorage (sauvegarde de session, réglages synth, thème)
- Aucun framework externe (sauf polices Google Fonts)
