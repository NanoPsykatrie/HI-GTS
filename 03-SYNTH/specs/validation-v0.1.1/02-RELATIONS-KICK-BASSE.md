# 02 — Relations kick / basse (D01–D09)

Chaque comportement est exprimé **sous forme de relation** appliquée par le prototype `tools/relations_proto.py` (lecture littérale de V0.1.1 §5.4 et R1–R7). Grilles : 1 caractère = 1 double croche = 120 ticks (PPQ 480) ; `o` = événement **dérivé** (origin `relation`, provenance complète) ; `x` = événement du motif.
Étiquettes : voir `README.md`. Tous les motifs sont **[N]** (conception) ; les pratiques citées sont **[P]**.

**Verdict : les neuf comportements sont exprimables sans exception, mais trois d'entre eux révèlent des défauts de la spec** (D02 : bourdon à travers les ruptures G-14 ; D03/D06 : ambiguïté de `marginTicks` G-06 ; D09 : la pédale n'est pas exprimable par `gate`, G-15).

| # | Comportement demandé | Motif | Relation(s) | Étiquette de la pratique |
|---|---|---|---|---|
| D01 | Soutien du kick | `D01-support` | `reinforce` (derive, `fixed:240`) | [H] sub sous le kick (S17 : « sub issu de la queue du kick », [P]) |
| D02 | Prolongement de la queue | `D02-tail` | `reinforce` (derive, `untilNextKickMinus`, gap 60) | [P] S17 ; [P] pas de chevauchement (S6) |
| D03 | Alternance | `D03-alternate` | `alternate` (mask, marge 120) | [P] S6, S17 |
| D04 | Contretemps | `D04-offbeat` | `gate` (move) | [P] S6, S15 |
| D05 | Syncopes | `D05-syncope` | `gate` | [H] onsets hors temps ; non sourcé |
| D06 | Roulement | `D06-rolling` | `alternate` + `gate` + `duck` | [P] S6 (3 doubles croches), S17 (1re vide) |
| D07 | Motif indépendant | `D07-independent` | `alternate` | [N] polymétrie 5/16 |
| D08 | Triolets | `D08-triplet` | `gate` | [P] S6 |
| D09 | Pédale tenue trouée | `D09-gate-pedal` | `gate` + `duck` | [P] S15 |

## D01 — Soutien du kick (dérivé)
```
K  |x··· x··· x··· x···|        ticks 0, 480, 960, 1440
B1 |o··· o··· o··· o···|        mêmes ticks, durée 240, hauteur = kickRoot (31 = G1)
```
Chaque `o` porte `provenance = {relationId: r1, sourceEventId: K:main:<tick>:0, depth: 1}`. 8 dérivés sur 8 kicks, 0 doublon. *Démontré* (contrôle R1–R4).

## D02 — Prolongement de la queue
Durée = tick du kick suivant − tick du kick − 60. À 145 BPM : 420 ticks ≈ 362 ms, contre 413,8 ms entre kicks.
```
K  |x··· x··· x··· x···|        B1 : durée 420 ticks, finit 60 ticks (≈ 52 ms) avant le kick suivant
```
*Démontré* : aucune note ne recouvre l'attaque du kick suivant (1 092 notes, 0 chevauchement). ⚠ **G-14** : à travers une rupture (kick absent), la « durée jusqu'au prochain kick » donne des notes de **1 380 / 1 860 ticks** (voir `MENTALTRIBE-A`). La spec ne définit pas le « prochain kick » en l'absence de kick.

## D03 — Alternance
La source `B2` joue toutes les doubles croches ; `alternate` retire celles à moins de `marginTicks = 120` d'un kick.
```
K  |x··· x··· x··· x···|
B2 |·xxx ·xxx ·xxx ·xxx|        3 notes par temps, aucune sur le kick
```
Bornes **strictes** (|dt| < 120) : 24 notes de basse sur la source dense. Bornes **inclusives** (|dt| ≤ 120) : **9** notes, car les notes à ±120 d'un kick sont aussi retirées (G-06). Résultat de `validate.py` : les deux lectures donnent des motifs très différents (rolling à 3 notes contre 1 note par temps), et la spec écrit `marginTicks: 120` sans dire laquelle. Mon prototype applique la lecture stricte, qui est celle qui donne le motif [P] de S6.

## D04 — Contretemps
```
K  |x··· x··· x··· x···|
B2 |··x· ··x· ··x· ··x·|        +240 ticks (une croche après le kick)
```
Écart minimal au kick suivant : 120 ticks. Équivaut à la basse trance de S15 [P].

## D05 — Syncopes
```
K  |x··· x··· x··· x···|
B2 |··x· ·x·· ··x· ·x··|        ticks 240, 600, 1200, 1560 : onset hors temps
```
[H] Rien dans les sources ne décrit une syncope de basse précise pour un style donné. Exemple de **mécanisme**, non d'esthétique.

## D06 — Roulement
```
K  |x··· x··· x··· x···|
B2 |·xxx ·xxx ·xxx ·xxx|        +120, +240, +360 (1re double croche vide, S17)
```
Vélocités en courbe par groupe de 3 (« 1re atténuée »). Équivaut à `PSY-generic-kbbb`, `REF-rollingtechno`, `FULLON-moving`, `DARKPSY-zigzag` pour les onsets. ⚠ Écart au kick suivant : **0 tick** (la 3e note finit pile sur l'attaque du kick). Autorisé par la règle (pas de chevauchement), mais à entendre (D-07).

## D07 — Motif indépendant
Cellule de 5 pas sur grille de 16, boucle de 5 mesures ; le kick, lui, boucle en 1 mesure. `alternate` retire les notes qui tombent sur un kick. Au bout de 5 mesures les deux cycles se retrouvent.
```
B2 |··xx ·x·x ··x· ·x·x|·xx· ··xx ·x·x ··x·|·x·x ·xx· ··xx ·x·x|··x· ·x·x ·xx· ··xx|…
```
*Démontré* : un motif indépendant coexiste avec le kick sans relation de dérivation. 1,8 basse/temps, 2 hauteurs (ambitus 7), période 5 mesures.

## D08 — Triolets
Notes à +160 et +320 de chaque temps (triolets de croche), hors grille de 16. `gate` vérifié : écart minimal au kick 40 ticks. *Démontré*, avec un point d'attention : le prototype sait raisonner en ticks, mais un modèle « grille de 16 pas » ne saurait pas le représenter (V0.1.1 §6.1 le prévoit bien en ticks ; OK).

## D09 — Pédale « trouée » (S15 [P])
```
B2 source : une note d'une mesure (1920 ticks) à chaque mesure
après gate : x··· ···· ···· ····    note de 420 ticks, puis SILENCE jusqu'à la mesure suivante
```
**Défaut mis en évidence (G-15)** : S15 décrit une note tenue « trouée » par sidechain, c'est-à-dire **qui continue** après chaque kick avec le volume creusé. La relation `gate` (type `move`) **raccourcit** la note au premier kick : la pédale disparaît pour le reste de la mesure. Pour obtenir la pédale, il faut soit une relation de **découpe** (re-déclencher la note après chaque kick), soit **ne pas modifier l'événement** et émettre seulement une demande `duck`. La spec fait les deux sans distinguer (F7 est associée à `gate` dans l'esprit, à `duck` dans la source).

## Interactions rythmiques *et* fréquentielles
- **Rythmique** : démontrée ci-dessus au niveau des événements.
- **Fréquentielle** : la V0.1.1 les confie à des demandes de contrôle (`duck`, `request`). Je peux démontrer qu'elles sont **émises avec la bonne source/cible** ; je **ne peux pas démontrer** qu'elles produisent l'effet recherché (annulation de phase S6, séparation de registre, saturation commune). **Non vérifiable sans audio** (G-12).
- Seul garde-fou rythmique de nature fréquentielle présent : la note ne recouvre pas l'attaque du kick (vérifié). L'absence d'annulation de phase [P S6] n'est pas vérifiable ici.

## Respect des règles de provenance
Contrôles `validate.py` (section 2) sur **202 événements dérivés** dans tous les motifs : provenance complète, profondeur 1, source = événement d'origine du motif (R3), 0 doublon (R4), désactivation d'une relation = retrait de ses seuls dérivés (R5, 11 relations testées), tests négatifs R3 (dériver depuis un dérivé : 8 sources rejetées, 0 événement créé) et R4 (doublon identique écarté et journalisé).
**Ce que ces tests ne prouvent pas** : que R1–R7 soient *suffisantes*. L'ordre de R7 (modifications, puis dérivations) rend inopérante une relation `gate` de priorité supérieure qui cible une couche dérivée (G-05) : 8 notes dérivées recouvrent alors le kick suivant, ce qui est exactement ce que la règle de non-chevauchement voulait éviter.
