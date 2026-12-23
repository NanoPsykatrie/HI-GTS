# 10 — Architecture à quatre moteurs : état des lieux (non implémentée)

> **Version 1.** Ce document décrit la v1 ; les écarts de la v2 (moteurs Acidcore/Tribe, évolution pure, cycle, gates) sont dans `12-V2-CHANGEMENTS-ET-CALIBRAGE.md`.

**Statut : idée de l'utilisateur, à développer plus tard. Rien de ce document n'est dans le code.** Il sert uniquement à repérer les coutures utiles quand le moment viendra.

## 1. L'intention (formulée par l'utilisateur)
Éviter que les styles soient quatre presets d'un même générateur :
- `ACID_ENGINE` — phrases et articulation de type 303 ;
- `TRIBE_ENGINE` — groove, polymétrie, évolution hypnotique ;
- `HARDTEK_ENGINE` — rebond, syncopes, variations rythmiques ;
- `ACIDCORE_ENGINE` — tension harmonique, densité, construction des phrases ;
- un **noyau commun** : MIDI, morphing, locks, seeds, évolution.

## 2. Où le couplage actuel se trouve
| Zone du code | Couplage au style | Commentaire |
|---|---|---|
| `STYLES` (constante) | 7 paramètres par style | Seule source de différence entre styles |
| `genTrack` | 1 fonction, branches par `t.id` ; lit `st.kick`, `st.motif`, `st.acc`, `st.sl` | Point à scinder : c'est ici que vivrait la logique propre à chaque moteur |
| `applyStyle` | écrit tempo, gamme, densités, longueur PERC | À déplacer dans la définition de chaque moteur |
| `mutateTrack`, `evolve` | indépendants du style | Candidats naturels au noyau commun, mais la **mutation « sait » déjà** protéger kick/clap : un moteur pourrait vouloir ses propres protections |
| `morphTo`, `snap`, `hash01` | indépendants du style | Noyau commun tel quel |
| `stepEvent`, `renderEvents`, `midiTrack`, `smf`, `makeZip`, `audio.js` | indépendants du style | Noyau commun tel quel |
| `rng`, locks, seed | indépendants du style | Noyau commun ; voir F14 (un flux RNG par piste faciliterait l'isolation des moteurs) |

## 3. Forme d'interface possible (hypothèse à discuter, non validée)
```
Engine = {
  id, label,
  defaults: { bpm, scale, tracks:{ id:{len, dens} }, … },
  generate(S, track, r)  -> steps[]           // remplace genTrack pour ce style
  // optionnel : mutateHints(track) -> { protectedSteps, weights }
  // optionnel : phraseRules (contour, tension, cadence) pour ACID / ACIDCORE
}
```
`generateAll` appellerait `ENGINES[S.style].generate`. Tout le reste (morph, export, UI) resterait inchangé, et **les projets existants (`v:1`) resteraient lisibles** puisque l'état stocke des pas, pas des règles.

## 4. Ce que les constats d'audit impliquent pour ces moteurs
- ACIDCORE « tension harmonique » : aujourd'hui **absente** (doc 06) — c'est une construction nouvelle, pas un réglage (modes, intervalles caractéristiques, contour, résolution).
- TRIBE « polymétrie » : à corriger d'abord côté export (F1) sinon la polymétrie disparaît à la boucle.
- HARDTEK « rebond / syncopes » : aujourd'hui = une probabilité sur le pas `b==3` ; un vrai moteur demande des gabarits rythmiques nommés.
- ACID « articulation 303 » : slide, accent et gate sont simplifiés (F2, F8, doc 04) ; un moteur dédié devrait modéliser accent/slide comme fonctions de la phrase.
- Prévoir des **tests de non-régression par moteur** à partir de `tools/stats.js` (distributions attendues) et de seeds figés dans `examples/`.
