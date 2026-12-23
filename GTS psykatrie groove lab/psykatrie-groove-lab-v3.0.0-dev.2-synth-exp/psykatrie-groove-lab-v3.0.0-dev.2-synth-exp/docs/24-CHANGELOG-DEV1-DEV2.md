# Changelog GTS V3 : 3.0.0-dev.1 → 3.0.0-dev.2

Base de comparaison : archive `psykatrie-groove-lab-v3.0.0-dev.1.zip` livrée le 12/12/2026. Fichiers sources modifiés : `src/v3/{core3,dna,relations,compose,midi3}.js`, `src/ui3.js`, `src/ui4.js` (+ `index.html`, `dist/*` régénérés). Fichiers V2 (`engine.js`, `styles.js`, `audio.js`, `standalone-shim.js`) : **inchangés**.

## Corrections de comportement (6)
| # | Fichier | Avant | Après | Test |
|---|---|---|---|---|
| 1 | `midi3.js` `SendQueue.stopAll` ; `ui4.js` `stopPlay` | un Note-On déjà confié avec horodatage futur jouait après le Note-Off immédiat → note tenue ; `stopPlay` poussait encore des notes avant l'arrêt | Note-Off et CC123 horodatés sur le Note-On futur (même horodatage) ; à l'arrêt seul le transport est envoyé (`pump(filtre)`) | audit A1 ; navigateur (10 arrêts) |
| 2 | `dna.js`, `relations.js`, `compose.js` | `grammar:"__proto__"` / portée `constructor` : exception au chargement | recherches par clés propres ; portée inconnue → note + repli `all` | audit A2, A3 |
| 3 | `compose.js`, `ui3.js` | longueur d'une piste (hors 16) écrasée silencieusement à 32 | signalée dans le rapport et le message | audit A5 |
| 4 | `midi3.js` `sanitizeConf`, `ui4.js` | avance de l'esclave fixe 30 ms | champ `sync.leadMs` (0–100, défaut 30) et réglage « Avance (ms) » | audit A6 ; navigateur |
| 5 | `ui4.js` | conversion audio→MIDI : à chaque message (V2) ou fixée au démarrage (maître) ; gigue jusqu'à ~12 ms mesurée | estimateur unique : minimum glissant 20 s, pente ≤ 200 ppm, échantillonné aussi à l'arrêt, utilisé par maître et esclave | navigateur (écart d'intervalle 20 µs) |
| 6 | `ui4.js` `v4Tick` | passer en maître en cours de lecture envoyait Start au milieu d'une mesure | Start attendu jusqu'à la prochaine frontière de 16 pas | navigateur |

## Changements de format
Un champ ajouté : `S.v3midi.sync.leadMs` (absent dans un projet dev.1 → 30). Aucun champ supprimé ni renommé ; un projet dev.1 se charge sans changement.

## Version
`GTS3.APP_VERSION` : `3.0.0-dev.1` → `3.0.0-dev.2`. Formats : PROJECT_FORMAT 3, GENERATOR_VERSION 1, DNA_VERSION 1 (inchangés).

## Tests et outils
- Ajoutés : `tests/v3/test-v3-audit.js` (30), `tests/v3/test-v3-midi-limites.js` (25) ; assertions navigateur ajoutées dans `test-browser-midi.js` (39 → 44) ; faux générateur d'horloge du test corrigé (horodatage = instant prévu).
- Mutation : 28 → 34 mutants (`tools/mutation-check.js`).
- `tests/run-all.sh` : ajout de `v3-audit` et `v3-midi-limites`.

## Documentation
Ajoutés : docs/21 (contre-audit), 22 (limites MIDI restantes), 23 (plan de validation matérielle), 24 (ce fichier), `AUDITEUR.md`. Mis à jour : docs/20, `LISEZMOI-V3.md`, `README.md`.

## Inchangé volontairement
Architecture, fonctionnalités, grammaire Hardtek, format de projet, logique de transport (maître, esclave, contrôleur) : **aucune fonctionnalité ajoutée ni retirée** ; les limites de docs/22 restent ouvertes.

## Révisions du paquet d'audit dev.2 (le code source n'a pas changé entre elles)
- **audit** (16/12/2026) : docs 21–24, `AUDITEUR.md`, tests de caractérisation.
- **audit-rev2** (16/12/2026) : ajoute `tools/c-reel/analyseur-midi.html`, `docs/25-PROTOCOLE-C-CHROME-REEL.md`, `tests/v3/test-c-harness.js`. `src/` et `index.html` identiques (SHA-256 `48d1460b…`).
