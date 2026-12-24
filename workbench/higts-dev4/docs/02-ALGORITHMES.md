# 02 — Algorithmes : génération, mutation, morph, évolution

> **Version 1.** Ce document décrit la v1 ; les écarts de la v2 (moteurs Acidcore/Tribe, évolution pure, cycle, gates) sont dans `12-V2-CHANGEMENTS-ET-CALIBRAGE.md`.

Tout est dans `src/engine.js`. Les noms de fonctions ci-dessous sont ceux du code. « r() » = un tirage uniforme dans [0 ; 1[ du générateur fourni.

## 1. Primitives aléatoires

**`rng(seed)`** — Mulberry32, 32 bits. Séquence entièrement déterminée par la graine (`>>>0`). Utilisée pour la génération, les « Gen » par piste, la dérivation de B, et l'export (évolution + probabilités).

**`hash01(id, i, seed)`** — pas un générateur de séquence mais une **fonction de hachage sans état** : FNV-1a 32 bits sur les caractères de l'id de piste, initialisée avec `2166136261 ^ seed`, puis mélange avec `i+1` (constantes 374761393 / 2246822519), résultat `((h>>>0) % 100000)/100000`. Donne à chaque pas `(piste, i)` un seuil fixe dans [0 ; 1[. Sert au morph.

Helpers : `rint(r,a,b)` entier uniforme [a;b] ; `pick(r,tableau)` choix uniforme (les doublons dans un tableau servent à **pondérer**, p. ex. `[-3,-2,-1,-1,0,0,0,1,1,2,3]`) ; `clamp`.

## 2. Génération — `generateAll(S, r)` et `genTrack(S, t, r)`

`generateAll` parcourt les pistes **dans l'ordre kick, clap, hat, perc, acid, lead**, saute celles dont `lock=1`, et remplace `t.steps` par `genTrack(...)`. **Le même flux `r` est partagé** : verrouiller une piste supprime ses tirages et décale donc ceux des pistes suivantes (la reproductibilité par seed suppose les mêmes verrous, longueurs et densités).

Notation : `n` = longueur de la piste, `d = t.dens/100`, `st = STYLES[S.style]`. `on(i, v)` allume le pas i avec vélocité `clamp(round(v),30,127)`.

### Kick (selon `st.kick`)
Pour chaque pas i : `b = i%4`, `bar = i%16`.
- **floor** : `b==0` → on(118) ; sinon si `b==2` et `r()<d·0,25` → on(78) ; sinon si b impair et `r()<d·0,10` → on(70).
- **rolling** : `b==0` → on(118) ; sinon si `b==3` et `r()<0,20+d·0,45` → on(92) ; sinon si `b==2` et `r()<d·0,25` → on(84).
- **broken** : `bar==0` ou `bar==8` → on(118) ; sinon si `bar ∈ {3,6,7,10,11,14}` et `r()<0,15+d·0,40` → on(95 + rint(−8..8)).

### Clap
`bar = i%16`. Si `bar%8==4` → on(110) (pas 5 et 13) ; sinon si `bar≥12` et `r()<d·0,4` → on(70+rint(0..25)) ; sinon si `r()<d·0,06` → on(64).

### Hat
`b = i%4`. `b==2` : `r()<0,92` → on(100) **avec `n=1` (hat ouvert)** ; `b` impair (contretemps de 16e) : `r()<d` → on(66+rint(0..24)) ; `b==0` : `r()<d·0,35` → on(56). Les pas `b==1`/`b==3` sont donc les doubles-croches « off », la densité `d` en contrôle directement la fréquence.

### Perc — répartition euclidienne
`k = clamp(round(2 + d·n·0,5), 1, n)`, rotation `rot = rint(0..n−1)`. Un pas est joué si `((i+rot)·k) mod n < k` : **k frappes exactement**, réparties de façon quasi régulière (formule de répartition « euclidienne » par multiplication modulaire, pas l'algorithme de Bjorklund : les motifs sont de même famille mais pas toujours identiques, et la rotation est aléatoire). Pour chaque frappe : vélocité `64+rint(0..40)`, voix `n = (r()<0,55 ? 0 : rint(1..3))`, probabilité `p = (r()<0,2 ? 70 : 100)`.

### Acid et Lead (phrases mélodiques) — détail dans le doc 04
Construction d'un **motif court** puis répétition avec variations :
1. longueur du motif `ml` : acid `min(st.motif, n)` ; lead `max(4, floor(n/2))` ;
2. marche aléatoire de degrés (acid) ou tirage dans une liste de degrés « chordaux » (lead), avec probabilité de jeu fonction de `d` et de la position ;
3. recopie du motif sur toute la piste, avec, pour chaque pas **au-delà** du motif, une probabilité `0,10 + (1−d)·0,06` de variation (basculer jouée/silence, ou décaler la note de −1/+1/+2 degrés) ;
4. acid seulement, `n ≥ 8` : une fois sur deux, le **dernier pas est forcé joué** avec une note choisie parmi degrés `{0, 4, −3}` (« turnaround » vers le début de boucle).

### Re-génération partielle
- Bouton **Gen** d'une piste : `genTrack(S, t, rng(S.seed·31 + (++S.gen)))` — **chaque appui donne un résultat différent** (compteur `gen`), indépendant du seed global.
- **Tout générer** : tire un nouveau seed `100 + floor(random·899900)` puis `generateAll(S, rng(seed))`.
- Champ **Seed** : `generateAll(S, rng(seed))` avec la valeur saisie (0..999999).
- **Changer de style** : `applyStyle` (tempo, gamme, densités, longueur de PERC — densités et longueur **non modifiées si la piste est verrouillée**) puis régénération avec le seed courant.

## 3. Mutation — `mutateTrack(S, t, amt, r)`

Paramètres : `amt` ∈ [0,05 ; 1] (curseur « Mutation », défaut 30 %). `p = clamp(amt·0,85 + 0,02, 0, 0,95)` = probabilité qu'**un pas donné soit touché**. Pour chaque pas, si `r() > p` → inchangé. Sinon :

1. **Protection rythmique** : si la piste est un drum **et** `amt < 0,65` et que le pas est un temps fort de kick (`i%4==0`) ou le backbeat du clap (`i%16%8==4`) → seule la vélocité varie (±8, bornée 60..127). Aucun autre changement.
2. Sinon on tire `k = r()` et on lit le tableau **en cascade** (première ligne dont la condition de piste et le seuil sont satisfaits) :

| plage de k | action | pistes concernées |
|---|---|---|
| < 0,34 | inverser jouée/silence (si allumé : vélocité = 100 pour mélodique, `t.vel` pour drum) | toutes |
| < 0,60 | note ± {−2,−1,+1,+2} degrés (bornée −4..9) | acid, lead |
| < 0,70 | octave ±1 (bornée −1..1) | acid, lead |
| < 0,80 | inverser l'accent | acid |
| < 0,90 | inverser le slide | acid |
| < 0,90 | inverser hat ouvert/fermé | hat |
| < 0,90 | voix de perc = rint(0..3) | perc |
| sinon | vélocité ± rint(−18..18), bornée 40..127 | toutes |

(Les lignes « < 0,90 » sont exclusives : une piste acid n'a ni les cas hat ni perc. Pour kick/clap, tout k ≥ 0,34 finit en variation de vélocité.) Mutations sur pas **silencieux** : possibles et sans effet audible tant que le pas reste éteint (note/accent/slide « dormants » qui se réveilleront à l'allumage).

Boutons : **Mut** (une piste) et **Muter tout** (pistes non verrouillées) utilisent le curseur et un RNG `Math.random` (non reproductible).

## 4. Évolution automatique — `evolve(S, r)`

`evolve` = `mutateTrack(S, t, S.evo.amt, r)` sur chaque piste non verrouillée. Déclenchée quand `S.evo.on` et `tick % (16·evo.bars) == 0` avec `tick > 0` (donc jamais au tout premier pas). Intensité par défaut 15 % (curseur 5..60 %).

Deux implémentations du même déclencheur, **non équivalentes** :

| | Lecture live (`scheduleTick`) | Export (`renderEvents`) |
|---|---|---|
| RNG évolution | `rng(Math.random()·1e9)` — **non reproductible** | flux seedé `rng((seed ^ 0x5bd1e995)>>>0)` |
| RNG probabilités de pas (`p<100`) | `Math.random` | **le même flux seedé** (donc consommé aussi par l'évolution) |
| Effet sur `S` | **modifie l'état réel** (les pistes affichées évoluent et restent évoluées) | travaille sur une **copie** `C` ; `S` intact |

Conséquence : ce qu'on entend en évolution live n'est **pas** ce qu'on exporte (autre suite de mutations). L'export est, lui, reproductible.

## 5. Morph — `morphTo(S, A, B, amt)` (amt ∈ [0 ; 1])

Pour chaque piste **non verrouillée** présente dans A et B :
- longueur : `len = (amt < 0,5 ? A : B).len` (bascule brutale à 50 %) ;
- pour chaque pas `i` : si `hash01(id, i, S.seed) < amt` → pas copié de **B** (`B.steps[i % B.len]`) sinon de **A** (`A.steps[i % A.len]`).

Propriétés (testées dans `tests/test-engine.js`) : 0 % = A exactement, 100 % = B exactement, **monotone** (un pas passé à B ne revient pas à A quand `amt` croît), **sans mémoire** (la position seule détermine le résultat) et **sans aléa à l'exécution**. Le chemin A→B dépend de `S.seed` : changer le seed change l'ordre dans lequel les pas basculent.

Le morph **réécrit** les pistes : toute retouche manuelle faite entre deux déplacements du curseur est perdue au mouvement suivant. `snap(S)` ne capture que `id`, `len`, `steps`.

**« Créer B »** (dérivation) : si A est vide, A = `snap(S)` ; B = copie de A (avec les verrous de S) dont chaque piste non verrouillée subit `mutateTrack(…, amt∈{10,30,50,80}%)` avec un RNG `Math.random` ; puis `S.morph = 0` et `morphTo(S, A, B, 0)` — **ce qui remet les pistes courantes à l'état A**.

## 6. Redimensionnement — `resizeTrack(t, n)`
Nouvelle longueur n : le motif existant est **répété cycliquement** (`steps[i] = copie de old[i % old.length]`) — agrandir duplique, réduire tronque. Pas de régénération.

## 7. Production d'événements — `stepEvent` / `trackEvent`

`trackEvent(S, t, tk, rand)` : pas courant `t.steps[tk % t.len]` ; ignoré s'il est éteint ; ignoré aussi si `p<100` et `rand()·100 ≥ p` ; sinon `stepEvent`. Les pistes de longueurs différentes avancent chacune avec leur propre modulo : c'est **la polymétrie**. Le swing et les durées sont détaillés dans le doc 05.
