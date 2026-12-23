# Guide de l'auditeur — GTS V3 (3.0.0-dev.2)

Ce paquet contient le **code source complet** (pas seulement le HTML compilé). `index.html` est *généré* par `node build.js` à partir de `src/` ; le test `run-all.sh` vérifie que la reconstruction est **identique octet pour octet**. Ne faites pas confiance à ce document : refaites les commandes.

## 1. Prérequis
- Node.js ≥ 18 (testé : 22), Python 3 (bibliothèque standard), bash.
- Tests navigateur : Playwright + Chromium (`npm i -g playwright`, `npx playwright install chromium`), puis `export NODE_PATH=$(npm root -g)`. Sans eux, les tests navigateur sont **sautés** (le résumé le dit) ; le reste tourne.
- Aucun accès réseau nécessaire (les avertissements `fonts.googleapis.com` sont sans effet).

## 2. Reconstruire et tout exécuter depuis une extraction propre
```
mkdir audit && cd audit && unzip ../psykatrie-groove-lab-v3.0.0-dev.2-audit.zip && cd psykatrie-groove-lab-v3.0.0-dev.2
sha256sum index.html            # comparer à la valeur du rapport
node build.js                   # régénère index.html, dist/artifact-fragment.html, dist/gts3-engine.js
export NODE_PATH=$(npm root -g)
bash tests/run-all.sh           # ~5 min ; dernière ligne attendue : « == Résumé : 0 échec(s) »
node tools/mutation-check.js    # ~5 min ; attendu : « tous les 34 mutants sont tués »
```
Tests V3 isolés (secondes, sans navigateur) : `node tests/v3/test-v3-unit.js` (et `-compat`, `-musical`, `-transport`, `-cc`, `-audit`, `-midi-limites`, `test-portabilite.js`, `test-v2-intact.js`). Navigateur : `node tests/v3/test-browser-v3.js`, `node tests/v3/test-browser-midi.js`.

## 3. Carte du code
| Chemin | Rôle |
|---|---|
| `src/engine.js`, `styles.js`, `audio.js` | V2.2 (**gelés** ; empreintes dans `tests/v3/v22-manifest.json`) |
| `src/ui1.js`, `ui2.js`, `head.html` | V2.2 + **9 lignes de crochets V3**, repérées par la balise `V3` (diff de référence : `tests/v3/baseline/`) |
| `src/v3/core3.js` | espace de noms `GTS3`, seul lecteur des globaux V2 (adaptateur `GTS3.v2`), graines |
| `src/v3/dna.js`, `relations.js`, `grammars.js`, `grammar-hardtek.js`, `compose.js` | moteur de composition |
| `src/v3/midi3.js`, `transport.js`, `cc.js`, `ports.js` | file MIDI, maître/esclave, CC, contrats de ports |
| `src/v3/serialize.js` | projets V3, compatibilité V2, export V2 |
| `src/ui3.js`, `src/ui4.js` | panneaux V3 (composition) et MIDI (collage au navigateur et à Web MIDI) |
| `build.js` | concatène dans l'ordre : engine → styles → v3/* → audio → ui1 → ui3 → ui4 → ui2 |
| `tests/v3/`, `tools/mutation-check.js` | tests V3 et contrôle de mutation |
| `tools/c-reel/analyseur-midi.html` | outil de mesure pour les essais C1–C7 dans Chrome réel (docs/25) ; testé en simulation seulement |
| `tests/` (reste), `tests/ref-v21/`, `tests/golden/` | tests V2.2 historiques et référence v2.1 figée |

## 4. Ce qui est affirmé, et où le contester
| Affirmation | Niveau de preuve | Où |
|---|---|---|
| Aucun fichier V2 modifié hors 9 lignes de crochets | U | `test-v2-intact.js` |
| Le moteur V3 est portable (aucun DOM) | U | `test-portabilite.js` |
| La composition ne modifie jamais l'état, respecte verrous/ancres, borne ses réparations | U | `test-v3-unit.js`, `test-v3-audit.js` |
| Le MIDI maître/esclave/CC se comporte comme décrit **sur un faux Web MIDI** | U + S | `test-v3-transport.js`, `test-browser-midi.js` |
| Aucun résultat sur Chrome réel ni matériel | — | docs/23 : **néant** |
| Limites connues | U (caractérisation) | docs/22, `test-v3-midi-limites.js` |
| Les hypothèses musicales (Hardtek) sont des hypothèses | écoute à faire | docs/20 §6, docs/23 L1 |

## 5. Points où un regard indépendant est le plus utile
1. `src/v3/transport.js` (esclave : compteur d'impulsions, perte/retour) et `src/ui4.js` (`v4SlaveEvent`, `v4OffNow`, `stopPlay`).
2. `src/v3/midi3.js` : `SendQueue` (priorités, dédoublonnage, `stopAll`).
3. `src/v3/relations.js` : réparation bornée.
4. Les tests eux-mêmes : écrits par l'auteur du code (voir docs/21, « Réserves »).

## 6. Documents (ordre de lecture conseillé)
`LISEZMOI-V3.md` → `docs/20-V3-DEVELOPPEMENT.md` → `docs/21-CONTRE-AUDIT-V3.md` → `docs/22-LIMITES-MIDI-RESTANTES.md` → `docs/23-PLAN-VALIDATION-MATERIELLE.md` → `docs/24-CHANGELOG-DEV1-DEV2.md` → `docs/25-PROTOCOLE-C-CHROME-REEL.md`.

## 7. Contraintes du projet à respecter dans tout retour d'audit
Ne pas simplifier l'architecture ni retirer de fonctionnalité pour contourner un défaut ; distinguer existant / proposé / démontré / simulé / hypothèse ; ne jamais présenter une simulation comme une validation matérielle ; ne supposer aucun numéro de CC ni capacité MIDI d'une machine.
