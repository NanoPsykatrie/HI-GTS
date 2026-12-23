# Psykatrie Groove Lab — GTS V3 (3.0.0-dev.2)

> Auditeur indépendant : commencer par `AUDITEUR.md`. Limites MIDI : `docs/22`. Validation matérielle : `docs/23`.

La machine propose, le musicien décide.

## Lancer
- **Version HTML (référence)** : ouvrir `index.html` dans Chrome (fichier unique, hors ligne). Panneaux « Composition coordonnée » (V3) et « MIDI » sous « Machine ».
- Reconstruire : `node build.js` (Node ≥ 18) → `index.html`, `dist/artifact-fragment.html`, `dist/gts3-engine.js` (moteur portable sans interface).
- **Tout tester** (depuis une extraction propre) : `NODE_PATH=$(npm root -g) bash tests/run-all.sh` (Playwright + Chromium requis pour les tests navigateur ; Python 3 pour la validation SMF). Environ 5 minutes.
- Tests V3 seuls : `node tests/v3/test-v3-unit.js` · `…-compat.js` · `…-musical.js` · `…-transport.js` · `…-cc.js` · `…-audit.js` · `…-midi-limites.js` · `test-portabilite.js` · `test-v2-intact.js` ; navigateur : `test-browser-v3.js`, `test-browser-midi.js`. Contrôle de mutation : `node tools/mutation-check.js`.

## Utiliser la V3 (3 minutes)
1. « Passer en mode V3 » : aucune piste ne change. 2. « Recomposer (V3) » : KICK / CLAP / HAT (32 pas) coordonnés ; PERC / ACID / LEAD restent générés par V2. 3. Règle la force des relations (0 % = libre), puis « Recoordonner » pour des corrections bornées sans régénérer. 4. « Comparer V2 / V3 » : Morph 0 % = V2, 100 % = V3. 5. « Exporter compatible V2 » pour ouvrir le projet dans une V2.2.
**MIDI** : « Activer MIDI (V3) » → choisir Maître (cocher les sorties) ou Esclave (choisir l'entrée d'horloge, politique de perte) ; ports par piste ; CC (Ajouter un CC, Learn, profils d'appareil).

## Ce qui n'est PAS validé
Tout le MIDI (maître, esclave, CC, routage) est testé **en simulation** (faux Web MIDI) : rien n'est validé sur tes machines ni dans un Chrome réel. Voir `docs/20-V3-DEVELOPPEMENT.md` §9 pour les tests à faire. Le plugin (Phase 4) n'est pas commencé. Aucun profil de machine n'est fourni (les numéros de CC ne sont pas inventés).
