# 01 — Architecture logicielle

> **Version 1.** Ce document décrit la v1 ; les écarts de la v2 (moteurs Acidcore/Tribe, évolution pure, cycle, gates) sont dans `12-V2-CHANGEMENTS-ET-CALIBRAGE.md`.

Version documentée : prototype v1 (contrat de données `v: 1`). Aucune bibliothèque JavaScript externe. Quatre fichiers JS + un fichier HTML/CSS, **sans modules ES, sans bundler** : tout vit dans un seul scope global de navigateur.

## 1. Fichiers et rôles

| Fichier | Lignes | Rôle | Dépend de |
|---|---|---|---|
| `src/head.html` | 164 | `<title>`, polices Google, **tout le CSS** (tokens clair/sombre), et **tout le HTML** de la page (panneaux, contrôles) | — |
| `src/engine.js` | 196 | **Moteur pur** : théorie (gammes), RNG, génération, mutation, évolution, morph, événements MIDI, écriture SMF, ZIP. Aucun accès DOM ni audio. Exportable sous Node (`module.exports`) | — |
| `src/audio.js` | 106 | Écoute : synthés Web Audio, **scheduler** temps réel, sortie Web MIDI | `engine.js` (`stepSec`, `swingOff`, `trackEvent`, `stepEvent`, `evolve`, `rng`), `S` global |
| `src/ui1.js` | 111 | Helpers DOM (`h()`), grilles de pas, inspecteur de pas, tête de lecture, boucle `requestAnimationFrame` | `engine.js`, `audio.js` |
| `src/ui2.js` | 101 | Câblage des panneaux, morph/dérivation, export, projet JSON, MIDI live, raccourci clavier, **démarrage** (dernière ligne) | tout |
| `src/standalone-shim.js` | 35 | **Ajout** : fournit `window.claude.use('downloads')` hors de claude.ai | — |
| `build.js` | | Concatène les sources en `index.html` (autonome) et `dist/artifact-fragment.html` (identique à la version publiée) | — |

**Ordre de chargement impératif** : `engine → audio → ui1 → ui2`. `ui1.js` déclare `let S` (l'état global) ; `ui2.js` exécute le démarrage (`S = loadSaved() || newState(); buildTracks(); bindPanels(); …`). Les fonctions de `audio.js` lisent `S` à l'appel, jamais au chargement : c'est ce qui permet cet ordre.

## 2. Modèle de données

### État global `S` (sérialisé tel quel dans le projet JSON et dans `localStorage['pgl1']`)

```
S = {
  v: 1,                    // version du format ; validState() exige v === 1
  style: 'acid'|'hardtek'|'tribe'|'core',
  bpm: 100..220, swing: 50..75,           // swing en % (50 = droit)
  root: 0..11 (C=0, E=4), scale: clé de SCALES,
  seed: 0..999999, gen: entier,           // gen = compteur des « Gen » par piste
  tracks: [ 6 pistes dans l'ordre kick, clap, hat, perc, acid, lead ],
  evo:   { on: 0|1, bars: 1|2|4|8|16, amt: 0.05..0.60 },
  morph: 0..100,                          // dernière position du curseur
  A: null | Snapshot, B: null | Snapshot
}
Track = { id, name, type:'drum'|'acid'|'lead', ch (canal MIDI 1-16), notes:[…] (drums),
          base (acid/lead : note MIDI de la tonique avant transposition), len (pas),
          vel (vélocité par défaut), steps:[Step × len], dens 0..100, lock 0|1, mute 0|1 }
Step  = { on:0|1, v:30..127 (vélocité), n (note), o (octave), a (accent), s (slide), l (longueur), p (probabilité %) }
Snapshot = { tracks:[ { id, len, steps } ] }   // uniquement les motifs : ni densité, ni lock, ni tempo, ni gamme
```

Sens des champs d'un `Step` selon la piste :

| champ | drums | acid | lead |
|---|---|---|---|
| `n` | indice de voix : **hat** 0=fermé (GM 42) / 1=ouvert (GM 46) ; **perc** 0..3 → GM 37, 41, 45, 50 ; kick/clap : inutilisé | **degré de gamme** (−4..9) | degré de gamme (−4..9) |
| `o` | — | octave (−2..2 via l'inspecteur ; −1..1 en génération/mutation) | idem |
| `a` | — | accent → vélocité 127 | idem (généré à 15 %, pas d'interrupteur dans l'inspecteur) |
| `s` | — | « glisse depuis la note précédente » (voir doc 04) | jamais généré ; inutilisé |
| `l` | — | inutilisé (gate fixe) | longueur en pas (1..8), durée = max(0,5 ; 0,9·l) pas |
| `p` | probabilité de déclenchement (10..100) | idem | idem |

Les mélodies sont stockées en **degrés de gamme + octave**, jamais en notes MIDI : changer la tonique ou la gamme transpose/re-mappe immédiatement toutes les phrases sans régénérer (`pitch()`).

### Événement MIDI interne (sortie de `stepEvent`)

`{ id, ch, note, vel, dur (en pas de 16e), t (pas, avec swing), acc, slideIn, prev }`. **C'est la source unique** de l'écoute (`voice()`), de la sortie MIDI live (`midiSend()`) et de l'export (`renderEvents` → `midiTrack`). Une règle de jeu n'existe donc qu'à un endroit.

## 3. Flux de contrôle

```
Démarrage (ui2.js, dernière ligne)
  S = loadSaved() || newState()      // localStorage 'pgl1' sinon newState() (acid, seed 303)
  buildTracks() → bindPanels() → refreshControls() → syncFx() → requestAnimationFrame(frame)

Geste utilisateur (clic, curseur…)
  modifie S directement  →  syncAll() / paintAll() (re-rendu des cellules)  →  changed() (autosave 400 ms)

Lecture (audio.js)
  setInterval(sched, 25 ms) : tant que nextT < ac.currentTime + 0,12 s
     scheduleTick(tick, nextT)  → pour chaque piste non mute : trackEvent() → voice() + midiSend()
     pq.push({t, tick})          → frame() (rAF) dépile pq pour déplacer la tête de lecture
  évolution : à tick % (16·evo.bars) == 0 → evolve(S, rng(aléatoire)) ; uiDirty → frame() → syncAll()

Export (ui2.js)
  exportFiles(S, bars, avecEvolution) → renderEvents (horloge « virtuelle », RNG seedé) → midiTrack/smf → makeZip
  → saveFile() → window.claude.use('downloads').save(…)
```

Il n'y a **ni framework, ni état réactif** : le rendu est impératif (`paintCell`, `syncTrack`, `renderInsp`). Toute modification de `S` doit être suivie du rendu approprié ; oublier `syncAll()` laisse l'écran en retard sur l'état.

## 4. Persistance

| Donnée | Où | Quand |
|---|---|---|
| Projet complet (`S` : pistes, A/B, morph, seed, evo) | `localStorage['pgl1']` | `changed()` (anti-rebond 400 ms) |
| Idem, fichier | `projet-psykatrie.json` via « Sauver le projet » | à la demande |
| Non persistés | curseur Mutation, durée d'export, case « Inclure l'évolution », réglages « Son de l'écoute », case « Son interne », sélection de pas, port MIDI | — |

`localStorage` est enveloppé de `try/catch` : l'application fonctionne sans. **L'évolution live ne déclenche pas `changed()`** : un motif évolué n'est sauvegardé qu'au prochain geste (voir doc 07).

## 5. Interface (CSS / HTML)

- Thème : tokens CSS (`--bg`, `--panel`, `--t-kick`… une couleur par piste) définis sur `:root` ; variantes sombre/clair via `prefers-color-scheme` **et** `data-theme` (le sombre est le défaut ; le clair n'est appliqué que si l'OS le demande ou si `data-theme="light"`).
- Grille de pas : `display:grid; grid-template-columns: repeat(var(--cols), 1fr)`. `cols()` retourne 16 si le conteneur fait ≥ 700 px, sinon 8 (les pistes de 32/64 pas passent sur plusieurs rangées). Re-rendu au `resize` (anti-rebond 150 ms) et au `load`.
- CSS moderne requis : `color-mix()` (Chrome ≥ 111, Firefox ≥ 113, Safari ≥ 16.2), `grid`, variables CSS.
- Accessibilité : chaque pas est un `<button>` avec `aria-label` et `aria-pressed` ; focus visible ; `prefers-reduced-motion` respecté (il n'y a de toute façon pas d'animation).
- Raccourci : **Espace** = lecture/arrêt, sauf si le focus est sur un champ, un menu ou un bouton.

## 6. Hébergement d'origine et dépendance à claude.ai

La page a été publiée comme *artifact* claude.ai : l'hébergeur ajoute le squelette `<!doctype html><html><head>…<body>` et fournit `window.claude`. Le seul usage de ce runtime est `claude.use('downloads')` (ui2.js, dernière ligne), pour **enregistrer des fichiers** (export zip et projet JSON). `src/standalone-shim.js` reproduit ce contrat hors de claude.ai ; `build.js` l'inclut dans `index.html`. Le code applicatif n'a pas été modifié pour cela.
