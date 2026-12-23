# Reproduire les tests v2.2 — et ce qui reste à valider sur matériel

## 1. Prérequis
- Node.js ≥ 18, Python 3 (bibliothèque standard seulement). Aucune dépendance npm pour le moteur.
- Tests navigateur (optionnels) : Playwright + Chromium. Si `require('playwright')` échoue, installer Playwright puis `export NODE_PATH=$(npm root -g)`. **Sans Playwright, les tests navigateur ne sont pas relancés** (le script le dit explicitement).
- Réseau : la page tente de charger des polices Google ; si le réseau les bloque, le navigateur utilise des polices système (avertissements `fonts.googleapis.com` sans effet sur les tests).

## 2. Commandes exactes
```
cd psykatrie-groove-lab-v2.2-candidate
bash tests/run-all.sh                 # tout, avec résumé ; code de sortie = nombre d'échecs
```
Ou test par test (depuis la racine du projet) :
| Commande | Résultat attendu (v2.2) |
|---|---|
| `node build.js` | `index.html` et `dist/artifact-fragment.html` **reproduits à l'identique** (le script compare avant/après) |
| `node tests/test-engine.js` | 41/41 |
| `node tests/test-v2.js` | 30/30 |
| `node tests/test-v21.js` | 17/17 (soit 88 assertions historiques) |
| `node tests/test-golden.js` | G1, G1b, G2 : « tout est vert (3) » (137/144 identiques, 7 écarts planifiés B1) |
| `node tests/test-b1.js` | tout est vert (7) ; `node tests/test-b1.js tests/ref-v21/engine.js` : **2 échecs attendus** (la v2.1 ne respecte pas le critère) |
| `node tests/test-b4.js` | tout est vert (6) |
| `node tests/test-b2-unit.js` | tout est vert (11) |
| `python3 tests/validate-midi.py export.zip` | validation indépendante d'un export (CRC, MThd/MTrk, notes appariées) ; `run-all.sh` en fait 4 (acid 50 %, hardtek 54 %, core 60 %, tribe 75 %) |
| `node tests/test-browser.js`, `test-browser-v2.js` | « erreurs JS : aucune » (tests de fumée) |
| `node tests/test-browser-b4.js` | tout est vert (35) |
| `node tests/test-browser-b3.js` | tout est vert (27) |
| `node tests/test-browser-b2.js tests/ref-v21/index.html` puis `node tests/test-browser-b2.js` | v2.1 (référence) : échecs attendus (horizon, son après Stop, notes bloquées au redémarrage) ; v2.2 : tout est vert (9) |
Le test navigateur B2 dure ~2 min ; l'ordre « référence puis v2.2 » est nécessaire pour la comparaison B2-1.

## 3. Garde-fous de reproductibilité
- `tests/golden/golden-v21.json` : généré par `tools/make-golden.js` **à partir de la v2.1**. Ne jamais le régénérer avec le moteur v2.2.
- `tests/ref-v21/` : copies figées (lecture seule) de la v2.1 : `engine.js`, `styles.js`, `audio.js`, `index.html` (empreintes sha256 identiques à la référence).
- La référence v2.1 originale n'a pas été modifiée.

## 4. Limites des tests (à lire)
- Tous les tests de sortie MIDI utilisent un port **simulé** et un récepteur **modèle** : ils ne prouvent pas le comportement du matériel.
- Chromium headless uniquement : ni Firefox, ni Safari, ni Chrome avec Web MIDI réel.
- Aucune écoute : durées B1 vérifiées en ticks, pas à l'oreille.
- Tests de rétro-compatibilité v1 : état simulé seulement.
- Le bruit d'horodatage navigateur (0,6 à 12,5 ms mesuré en v2.1 contre elle-même) empêche une comparaison fine des horodatages en navigateur ; l'identité exacte est prouvée par `test-b2-unit.js` (horloges simulées).

## 5. Validations matérielles encore nécessaires
Rien de ce qui suit n'a été mesuré hors simulation. **B2 : NON VALIDÉ POUR LE CONCERT — validation matérielle nécessaire.**
| # | Validation | Comment |
|---|---|---|
| H1 | Recouvrement legato 2,4 ticks et silence 2 ticks (D1, constantes `B1_*`) | écoute sur MB33, Sub Phatty (puis K-2, Crave) à swing 56–75 % |
| H2 | Horizon MIDI 30 / 60 / 90 / 120 ms (D2, `MIDI_HORIZON_MS`) | page de diagnostic MIDI ; comparer netteté d'arrêt et stabilité (onglet chargé) |
| H3 | Note-On encore délivrés après Stop sur le vrai port | diagnostic en boucle (loopback) puis synthé réel, avec et sans `clear()` |
| H4 | Notes de durée nulle (Note-On + Note-Off au même horodatage) : clic, enveloppe, glitch ? | écoute sur chaque synthé |
| H5 | Existence et effet réel de `MIDIOutput.clear()` dans le navigateur / pilote / interface utilisés ; sortie **dédiée** | diagnostic |
| H6 | Ordre de livraison à horodatage égal et entre horodatages différents | diagnostic |
| H7 | Robustesse face à un onglet ralenti / en arrière-plan | scène réelle : charge CPU, autre onglet |
| H8 | Changement de sortie MIDI en lecture (trou de notes possible, voir docs/14) | essai réel |
| H9 | Import des **vrais projets historiques** de l'utilisateur (aucun fichier v1 réel testé) | importer chacun, lire la note de correction |
| H10 | Autres navigateurs (Firefox, Safari) | Web MIDI absent ou différent |
