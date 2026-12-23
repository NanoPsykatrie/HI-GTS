# 08 — Dépendances et licences

> **Version 1.** Ce document décrit la v1 ; les écarts de la v2 (moteurs Acidcore/Tribe, évolution pure, cycle, gates) sont dans `12-V2-CHANGEMENTS-ET-CALIBRAGE.md`.

## Exécution (navigateur)
**Aucune bibliothèque JavaScript ni CSS tierce.** Pas de CDN de scripts, pas de framework, pas de gestionnaire de paquets requis.

| Élément | Origine | Licence | Obligatoire ? |
|---|---|---|---|
| Polices **Barlow**, **Barlow Condensed**, **JetBrains Mono** | `fonts.googleapis.com` / `fonts.gstatic.com` (lien `<link>` dans `src/head.html`) | SIL Open Font License 1.1 (à vérifier sur la page de chaque famille avant redistribution) | Non : pile de secours (`Arial Narrow`, `system-ui`, `ui-monospace`) si hors ligne ou bloqué. Pour un usage 100 % hors ligne, télécharger les polices et remplacer le `<link>` par des `@font-face` locaux |
| API navigateur : Web Audio, Web MIDI (facultatif), Blob/FileReader, `localStorage`, CSS `color-mix()` | Standards web | — | Web MIDI et `localStorage` sont facultatifs |

## Outillage de développement (hors livrable fonctionnel)
| Outil | Usage | Licence | Obligatoire ? |
|---|---|---|---|
| Node.js ≥ 14.14 (testé : 22.x) | `build.js`, `serve.js`, `tests/test-engine.js`, `tools/*` | MIT (Node) | Pour build/tests uniquement ; `index.html` s'ouvre sans Node |
| Python 3 (testé : 3.13) | `tests/validate-midi.py` (module standard `zipfile`/`struct`) | PSF | Non |
| Playwright (+ Chromium) | `tests/test-browser.js` | Apache-2.0 | Non (optionnel : `npm i -D playwright`) |

Aucun `package.json` n'est fourni : le projet n'installe rien. **Aucun code tiers n'est copié dans les sources** : le RNG (Mulberry32), le hachage (FNV-1a), le CRC-32 et les formats SMF/ZIP sont des algorithmes publics réimplémentés.

## Licence du projet lui-même
**Aucune licence n'a été choisie.** Le code a été produit pour toi dans cette conversation ; c'est à toi de décider (MIT, GPL, propriétaire…) avant toute publication. Les fichiers MIDI générés n'ont pas de restriction de ma part.
