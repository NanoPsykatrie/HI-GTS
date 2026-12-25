# 03 — Comparaison des profils

Toutes les valeurs numériques viennent de `tools/validate.py` (section 7) → `results/comparison.md` / `metrics.json`, calculées sur des motifs de **conception [N]/[H]**, jamais sur des morceaux réels. Elles décrivent **mes motifs d'audition**, pas les styles eux-mêmes : lire « le modèle V0.1.1, nourri par cet exemple, produit ceci », pas « ce style fait ceci ».

## 1. Rythme de la couche grave : ce qui se ressemble

| Groupe | Motifs | Onsets de basse (par temps) | Basse/temps |
|---|---|---|---|
| **Roulement 3×16e** | `REF-rollingtechno`, `PSY-generic-kbbb`, `FULLON-moving`, `DARKPSY-zigzag` | +120 +240 +360 | 3,0 (identiques) |
| Roulement long | `PROGPSY-onenote` | idem, 8 mesures, dernière variée | 2,88 |
| Contretemps | `D04`, `PSY-generic-offbeat`, `PROGPSY-offbass`, `PROGTRANCE-offbeat` | +240 | 1,0 |
| Triolets | `D08`, `PSY-generic-triplet` | +160 +320 | 2,0 |
| Soutien seul | `D01`, `D02`, `ACIDTECHNO-303+support`, `ACIDCORE-coexist` | +0 (dérivé) | 1,0 |
| Mixte | `HARDTEK-basic` (soutien + contretemps) | +0, +240 | 2,0 |
| Indépendant | `D07`, `MENTALTRIBE-B/C` | variable, cycle ≠ kick | 0,9–1,8 |

**Conclusion 1** : un même squelette rythmique sert la rolling techno, la psytrance générique, le full-on et le darkpsy. Une comparaison purement rythmique de la basse **ne sépare pas** ces profils (**G-08**).

## 2. Ce qui sépare réellement les profils : cinq leviers structurels

| Profil | Hauteur (contour) | Cycle de la basse | Arrangement | Couches | Dépendance au tempo | Documenté ? |
|---|---|---|---|---|---|---|
| Rolling techno (réf.) | 1 note (G=98 Hz) | 1 mesure | continu | K + B | — | [P] S17 |
| Psytrance générique | 1 note | 1 mesure | continu | K + B | 125–150 [F S1] | [P] S6 |
| Full-On | 4 hauteurs, ambitus 12 | 1 mesure (le contour pourrait avoir son propre cycle : 12 notes) | continu | K + B | 138–148 | [F] S8 (multi-octaves) ; contour [N] |
| Progressive Psytrance | 1 note | **8 mesures** | montées graduelles | K + B (percussions minimales [F S7]) | 130–140 | [F] S7/S14 ; offbass [S] |
| Darkpsy | 2 hauteurs, ambitus 12 (zigzag [H]) ; variante (a) : 3 hauteurs, ambitus 24 | 1 mesure | **16 mesures dont 2 de breakdown [H]** | K + B (+ B1 en (a)) | 140–175+ (contradictoire) | [F] basse lourde distordue ; reste [H] |
| Forest | = darkpsy (non documenté) | = darkpsy | **continu, sans breakdown [F S8/S12]** | K + B + **texture** | 145–175+ | **mal documenté** : seule la continuité et les textures le sont |
| Mental Tribe | variable (config. A : 1 ; B : 3–4 ; C : 4–7) | **8 mesures, polymétrie** | **ruptures** (kick 4/2/1 frappes) | K + PERC + (B1 / B2 / A1) | **aucun BPM universel** | **[U]** ; [F] seulement pour la tribe tek |
| Acidcore | 303 : accents/slides ; soutien : 1 note | 303 : 2 mesures | 4×4 **ou** break (`ACIDCORE-break`) | K + B1 + A1 + A2 | aucun BPM universel | [F] S3/S5 ; basse [H] |

**Conclusion 2** : les profils se distinguent par des **structures** (contour, cycle, arrangement, jeu de couches) plus que par des valeurs de paramètres, mais **la V0.1.1 ne porte que partiellement ces structures dans son modèle** :

| Levier | Dans le modèle V0.1.1 ? |
|---|---|
| Jeu de couches | Oui (§6.3) |
| Cycle de basse ≠ cycle de kick | Oui (durée de boucle du `PatternClip`), non nommé comme concept |
| Contour de hauteur séparé du rythme | Non (la hauteur est dans chaque note ; pas de concept « contour ») |
| Arrangement (ruptures, sections, breakdown) | **Non** (G-03) |
| Comportement selon le tempo | Décrit en prose (§5.6), pas de modèle |

## 3. Tempo : ce que disent les sources et ce qui est fixé

| Profil | Plage(s) selon les sources | Ce que fixe la V0.1.1 | Tempos d'audition utilisés |
|---|---|---|---|
| Acid techno | 130–150 [F S9] | rien | 135 |
| Acidcore | **non sourcé** ; hardcore 160–200+ [F S3, transposition H] | rien [R] | 150 / 170 / 190 |
| Hardtek | 150–185 [F S4, S5] | rien | 160 |
| Mental Tribe | non sourcé | **aucun BPM universel** [R] | 150 / 170 |
| Psytrance (famille) | 125–150 [F S1] | rien | 145 |
| Full-On | 138–144 [S7] / 140–148 [S1, S8] | rien | 144 |
| Progressive Psytrance | 132–138 [S7] ; 130–140 [S8, S14] | rien | 135 |
| Darkpsy | 148–155 [S7] ; ≥150 [S1] ; 145–165 [S11] ; 140–175+ [S12] | rien (contradiction notée) | 152 |
| Forest | 150–160 [S8] ; 145–175+ [S12] | rien | 155 |
| Progressive Trance | non sourcé | rien | 128 (choix [N]) |

Aucun tempo n'est une valeur par défaut du modèle : cohérent avec la mission. Les tempos d'audition sont **mes choix** d'écoute, dans les plages sourcées quand elles existent.

## 4. Comportement selon le tempo (calculé)

Le modèle exprime tout en ticks, donc le même motif existe à tout BPM. Ce qui change : le temps réel (voir tableau dans `01`). Valeurs utiles :

- Trois doubles croches de roulement à 190 BPM = 3 × 78,95 = 236,8 ms ; à 135 BPM = 333,3 ms (+41 %).
- Un `duck` à `releaseMs: 120` occupe 120/115,38 ≈ 1,04 double croche à 130 BPM, mais 120/78,95 ≈ 1,52 double croche à 190 BPM. **Une constante en ms ne se comporte pas comme une constante rythmique** : au-delà de 170 BPM le `duck` de 120 ms étouffe la double croche suivante. *Constat arithmétique*, effet audible **non vérifié** (D-07).
- La spec (§5.6) annonce « comportements adaptés au tempo » sans dire lesquels : **G-08/G-12**.

## 5. Mesures détaillées (sélection)

Voir `results/comparison.md` pour les 33 motifs. Extrait :

| motif | basse/temps | % contretemps | % sur kick | écart min. au kick (ticks) | hauteurs | ambitus | période (mes.) | mes. avec kick | dérivés |
|---|---|---|---|---|---|---|---|---|---|
| PSY-generic-kbbb | 3,0 | 33 | 0 | 0 | 1 | 0 | 1 | 4 | 0 |
| FULLON-moving | 3,0 | 33 | 0 | 0 | 4 | 12 | 1 | 4 | 0 |
| PROGPSY-onenote | 2,88 | 33 | 0 | 0 | 1 | 0 | 8 | 8 | 0 |
| DARKPSY-structure | 2,62 | 33 | 0 | 0 | 2 | 12 | 16 | 14 | 0 |
| FOREST-structure | 3,0 | 33 | 0 | 0 | 2 | 12 | 1 | 16 | 0 |
| ACIDCORE-coexist | 1,0 | 0 | 100 | 60 | 1 | 0 | 1 | 4 | 16 |
| ACIDCORE-break | 0,88 | 57 | 100 | 60 | 1 | 0 | 2 | 4 | 14 |
| MENTALTRIBE-C-e25 | 1,72 | 24 | 49 | 0 | 7 | 24 | 8 | 8 | 27 |

Note de lecture : « % contretemps » est calculé sur la couche grave ; dans `ACIDCORE-break` il vaut 57 % parce que **le kick lui-même n'est pas sur les temps** (les dérivés sont toujours sur un kick : 100 %) : c'est le kick, pas la basse, qui est syncopé.
