# 03 — Règles musicales par style

> **Version 1.** Ce document décrit la v1 ; les écarts de la v2 (moteurs Acidcore/Tribe, évolution pure, cycle, gates) sont dans `12-V2-CHANGEMENTS-ET-CALIBRAGE.md`.

**Fait central pour l'audit : les quatre styles sont aujourd'hui quatre jeux de paramètres d'un seul générateur** (`STYLES` + `applyStyle` + les branches `st.kick` / `st.motif` / `st.acc` / `st.sl` dans `genTrack`). Il n'existe pas de logique rythmique ou harmonique propre à un style au-delà de ce qui est listé ici. (Voir `10-FEUILLE-DE-ROUTE-4-MOTEURS.md`.)

## 1. Table des paramètres (source : constante `STYLES` dans `engine.js`)

| | Acid Tekno (`acid`) | Hardtek (`hardtek`) | Mental / Tribe (`tribe`) | Acidcore (`core`) |
|---|---|---|---|---|
| **BPM** | 160 | 178 | 168 | 190 |
| **Gamme** | Phrygien | Mineur naturel | Phrygien dominant | Locrien |
| **Kick** | `floor` | `rolling` | `broken` | `rolling` |
| **Motif acid (pas)** | 8 | 4 | 8 | 16 |
| **Probabilité d'accent** | 0,30 | 0,20 | 0,25 | 0,40 |
| **Probabilité de slide** | 0,22 | 0,10 | 0,30 | 0,30 |
| **Longueur PERC (pas)** | 12 | 16 | 20 | 12 |
| **Densité kick / clap / hat / perc / acid / lead (%)** | 50 / 40 / 55 / 45 / 78 / 16 | 55 / 35 / 35 / 40 / 60 / 12 | 50 / 30 / 45 / 60 / 55 / 24 | 70 / 45 / 70 / 50 / 85 / 10 |

Valeurs communes à tous les styles : swing 54 %, tonique E (indice 4), seed initial 303, longueurs kick/clap/hat = 16, acid = 16, **lead = 32** (jamais modifiées par le style, seule PERC l'est), évolution 15 % toutes les 4 mesures.

Gammes (demi-tons depuis la tonique, `SCALES`) :

| Nom | Degrés |
|---|---|
| Phrygien | 0 1 3 5 7 8 10 |
| Mineur naturel | 0 2 3 5 7 8 10 |
| Phrygien dominant | 0 1 4 5 7 8 10 |
| Mineur harmonique | 0 2 3 5 7 8 11 |
| Pentatonique mineure | 0 3 5 7 10 |
| Locrien | 0 1 3 5 6 8 10 |
| Chromatique | 0 … 11 |

Seules les quatre premières entrées servent aux styles ; Mineur harmonique, Pentatonique mineure et Chromatique sont choisissables à la main. Changer de gamme ne régénère rien : les degrés sont ré-interprétés.

## 2. Ce que fait chaque règle, piste par piste

| Élément | Règle effectivement codée | Fixe ou aléatoire |
|---|---|---|
| **Kick `floor`** (acid) | 4/4 : toujours les 4 temps (pas 0,4,8,12, vél. 118). Extras : pas « 2 » du temps (vél. 78) avec prob. `0,25·d` ; pas impairs (vél. 70) avec prob. `0,10·d` | temps fixes, extras aléatoires |
| **Kick `rolling`** (hardtek, acidcore) | 4/4 fixe (118) + « roulement » : dernier 16e du temps (`b==3`, vél. 92) avec prob. `0,20 + 0,45·d` ; `b==2` (vél. 84) avec prob. `0,25·d` | idem ; **la probabilité du roulement dépend de la densité** (≈ 0,43 à d=0,5 ; ≈ 0,52 à d=0,7) |
| **Kick `broken`** (tribe) | seulement pas 0 et 8 fixes (118) ; autres emplacements candidats `{3,6,7,10,11,14}` avec prob. `0,15 + 0,40·d`, vél. 95 ± 8 | 2 appuis fixes, syncopes aléatoires. **Aucun kick sur les pas 4 et 12** (c'est la signature « brisée ») |
| **Clap** | backbeat fixe pas 4 et 12 (vél. 110, soit les temps 2 et 4) ; fills sur le dernier temps de la mesure (pas 13 à 15) prob. `0,4·d` (vél. 70..95) ; ghost notes partout prob. `0,06·d` (vél. 64) | backbeat fixe, fills aléatoires |
| **Hat** | hat **ouvert** sur les contretemps de croche (pas 2,6,10,14) avec prob. 0,92 (vél. 100) ; 16es off (pas impairs) avec prob. `d` (vél. 66..90) ; pas 0,4,8,12 avec prob. `0,35·d` (vél. 56) | contretemps ouvert quasi fixe ; le reste suit la densité |
| **Perc** | `k = round(2 + d·n/2)` frappes réparties de façon « euclidienne » sur `n` pas (12, 16 ou 20), **rotation aléatoire**, voix GM 37/41/45/50 (55 % voix 0), 20 % des frappes à probabilité 70 % | nombre et espacement déterministes ; rotation, voix, vélocité, probabilité aléatoires |
| **Polymétrie** | kick/clap/hat/acid sur 16, perc sur 12 (acid, acidcore) / 16 (hardtek) / 20 (tribe), lead sur 32 : les cycles se décalent (12 contre 16 : retour en phase tous les 48 pas = 3 mesures ; 20 contre 16 : tous les 80 pas = 5 mesures) | structurel |
| **Acid** | voir doc 04 | |
| **Lead** | voir doc 04 | |
| **Swing** | décale d'un offset **tous les 16es impairs** de `2·swing/100 − 1` pas (54 % → 0,08 pas ≈ 7,5 ms à 160 BPM ; arrondi à 10 ticks dans le MIDI) | réglage utilisateur |
| **Tempo** | valeur du style appliquée à chaque changement de style (écrase le tempo choisi) | fixe |

## 3. Syncopes, accentuation, variations — ce qui existe réellement

- **Syncopes** : uniquement (a) les extras de kick listés ci-dessus, (b) le clap hors backbeat, (c) les décalages de la rotation euclidienne de PERC, (d) les notes acid/lead sur les pas faibles. Il n'y a **pas de grille de syncope par style**, pas de « shuffle » propre au hardtek, pas de kick « galopant » modélisé autrement que par la probabilité du pas `b==3`.
- **Accentuation** : drums = vélocité gravée à la génération (118 sur les temps forts). Acid = drapeau d'accent par pas (voir doc 04). Aucune règle d'accentuation par style en dehors de `st.acc`.
- **Variations** : (a) pour acid/lead, copie du motif avec 10–16 % de pas variés ; (b) mutation ; (c) évolution ; (d) morph. Il n'y a pas de notion de section (intro, break, drop) ni de fill automatique.
- **Tension / résolution** : **non modélisée.** La « tension » d'Acidcore est uniquement le choix du mode Locrien (quinte diminuée) et la densité élevée ; le seul geste de « résolution » codé est le turnaround aléatoire du dernier pas acid (degré 0, 4 ou −3).

## 4. Mesures réelles sur 400 seeds par style
Voir `STATS-EMPIRIQUES.md` (régénérable : `node tools/stats.js 400`). Points saillants :

- Notes acid par cycle de 16 pas : acid 12,8 · hardtek 10,8 · tribe 10,0 · acidcore 13,8.
- **Taux d'accent effectif supérieur au paramètre** : 39 % pour acid (paramètre 0,30), 47 % pour hardtek (0,20), 45 % pour acidcore (0,40). Cause : le premier pas du motif est toujours accentué **et** le motif est recopié (hardtek : 4 pas répétés 4 fois → l'accent du pas 0 revient tous les 4 pas).
- Ambitus acid exporté : MIDI 22–23 jusqu'à 62–67 selon le style (≈ 3,7 octaves) ; lead : 62–92.
- Notes acid consécutives de même hauteur : 18–23 %.
