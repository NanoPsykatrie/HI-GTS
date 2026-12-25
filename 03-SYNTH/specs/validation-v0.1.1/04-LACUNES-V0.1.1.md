# 04 — Incohérences et lacunes détectées dans la V0.1.1

Chaque entrée : **constat**, **preuve** (contrôle reproductible `[CONSTAT G-xx]` dans `tools/validate.py` / `results/validate-output.txt`, ou lecture du texte), **conséquence**, **gravité** (🔴 empêche une implémentation correcte · 🟠 produit un comportement ambigu ou musicalement douteux · 🟡 clarté/documentation).
La V0.1.1 n'est **pas modifiée** : les corrections correspondantes sont dans `05-PROPOSITIONS-DE-CORRECTION.md`.

| # | Titre | Gravité | Preuve |
|---|---|---|---|
| G-01 | Pas d'événement d'automatisation de paramètres | 🔴 | contrôle (texte §4.1/4.2 vs §6) |
| G-02 | `slideTo` (spec) contre `slideIn` (contrat historique) | 🔴 | contrôle |
| G-03 | Aucun modèle d'arrangement (sections, ruptures, fills) | 🔴 | contrôle + motifs Mental Tribe / darkpsy |
| G-04 | F1–F10 et rôles : deux vocabulaires sans correspondance | 🟠 | contrôle |
| G-05 | Ordre R7 : une relation sur une couche dérivée est sans effet | 🔴 | contrôle numérique (8 dérivés) |
| G-06 | `marginTicks` : bornes strictes ou inclusives ? | 🟠 | contrôle numérique (24 contre 9) |
| G-07 | Collision d'étiquettes ([S], [F], [G], [N]) | 🟡 | contrôle |
| G-08 | La grille rythmique ne distingue pas rolling techno / psytrance / full-on / darkpsy | 🟠 | contrôle |
| G-09 | `kickRoot` n'a pas de propriétaire défini | 🟠 | contrôle |
| G-10 | Mental Tribe n'est défini que par des négatives | 🟠 | analyse |
| G-11 | L'entropie n'a pas d'objet défini | 🟠 | motifs A/B/C |
| G-12 | Interactions fréquentielles : demandes émises, effet invérifiable ; pas de partage de registre | 🟠 | analyse |
| G-13 | Les ambiguïtés de sources ne peuvent pas être portées par le modèle | 🟡 | analyse |
| G-14 | « Jusqu'au prochain kick » indéfini sans kick ; notes qui touchent l'attaque | 🟠 | contrôle (`MENTALTRIBE-A`) |
| G-15 | La pédale « trouée » (F7) n'est pas exprimable par `gate` | 🟠 | motif `D09` |

---

### G-01 — Pas d'automatisation de paramètres 🔴
**Constat.** §4.1/4.2 donnent cutoff, résonance, env mod et accent comme **centraux** pour la 303 (S2 [F] : « cutoff bas, résonance haute »). Le modèle de données §6 ne contient que des **événements de note** (+ `ControlRequest` pour le routage). Aucun moyen de décrire un balayage de filtre dans le temps.
**Preuve.** `validate.py` §6, contrôle « G-01 » : aucune structure d'automatisation dans §6.
**Conséquence.** Un profil acid / acidcore / Mental Tribe ne peut exprimer que des notes, des accents (vélocité) et des glissés. La modulation de filtre « en direct » que la V0.1.1 cite parmi les variations de l'acidcore [H] est invisible pour le modèle.

### G-02 — `slideTo` contre `slideIn` 🔴
**Constat.** La V0.1.1 porte `slideTo` (glissé **vers** la note suivante). Le contrat historique (`ARCHITECTURE-CONTRACTS-V1.md`) et le moteur existant portent `slideIn` (glissé **arrivant** sur cette note).
**Conséquence.** Deux conventions inverses pour un même geste : inversion silencieuse des glissés à l'intégration, ou impossibilité de relire des motifs existants. Le prototype utilise `slideIn` et encode le glissé par 12 ticks de recouvrement **[N]**.

### G-03 — Pas de modèle d'arrangement 🔴
**Constat.** §4.4 demande « longues évolutions, improvisation, ruptures ». §6 n'a ni section, ni breakdown, ni fill, ni plan de mutes. J'ai dû inventer un champ `arrangement` (`keepBeats` par couche et par mesure) pour produire les ruptures de `MENTALTRIBE-*` (kick 4/2/1 frappes) et le breakdown de `DARKPSY-structure`.
**Conséquence.** Les différences **structurelles** entre profils (darkpsy/forest, progressive psytrance, Mental Tribe) ne sont pas représentables ; elles retomberaient dans des paramètres de basse, ce que la mission interdit.

### G-04 — Deux vocabulaires : F1–F10 et rôles 🟠
**Constat.** §3.1 définit F1–F10 (`kick-tail`, `offbeat`, `rolling`, `acid-as-bass`…) ; §6.3 définit des rôles (`kick-support`, `low-foundation`, `independent-line`…) et `motifType`. Aucune table ne les relie.
**Analyse.** Les F-codes mélangent **trois axes** : un rôle de couche (F1, F2, F9, F10), un type de motif / organisation rythmique (F4 offbeat, F5 rolling, F6 moving, F7 pedal, F8 triplet) et un **traitement** (F3 kick-drive = saturation partagée). Un profil ne peut donc pas dire proprement « rôle = low-foundation, motif = rolling, traitement = bus commun ».

### G-05 — Ordre R7 : relation sans effet sur une couche dérivée 🔴
**Constat.** R7 : toutes les modifications d'abord, les dérivations ensuite. Une relation `gate` qui cible la couche **dérivée** s'exécute **avant** que ses événements existent : elle ne fait rien.
**Preuve.** Contrôle G-05 : avec un `gate` de priorité supérieure sur la couche dérivée, **8 dérivés recouvrent le kick suivant**, ce que la règle « pas de chevauchement » voulait interdire. La relation est acceptée sans erreur ni avertissement dans le `RelationReport`.

### G-06 — `marginTicks` strict ou inclusif ? 🟠
**Constat.** §6.5/§6.7 écrivent `marginTicks: 120` (une double croche exactement).
**Preuve.** Contrôle G-06 sur `D06-rolling` (source dense : 2 mesures, toutes les doubles croches) : bornes strictes (|dt| < 120) → **24** notes ; bornes inclusives (|dt| ≤ 120) → **9** notes. Rolling de 3 notes contre 1 note par temps : musicalement deux comportements.

### G-07 — Collision d'étiquettes 🟡
**Constat.** V0.1.1 : [S] source, [F] forum, [G] connaissance générale non sourcée, [N] Nano. Mission : [F] fait documenté, [S] source/observation sonore, [G] corpus, [N] proposition de conception. Les mêmes lettres désignent des choses opposées (par ex. `[F]` = forum d'un côté, fait documenté de l'autre). Table de correspondance : `README.md`.

### G-08 — La grille ne distingue pas les profils 🟠
**Constat/preuve.** `REF-rollingtechno`, `PSY-generic-kbbb`, `FULLON-moving`, `DARKPSY-zigzag` ont **exactement les mêmes onsets de basse**. Les profils ne se séparent que par la hauteur (1 / 4 / 2 hauteurs), le cycle, l'arrangement, les couches. Seuls certains de ces leviers sont dans le modèle (voir `03` §2).

### G-09 — `kickRoot` sans propriétaire 🟠
**Constat.** `kickRoot` sert de source de hauteur (`pitchSource`) pour les dérivés (6+ occurrences) sans dire **qui le fournit** (moteur de kick ? racine CORE ? contexte GHI ?). §5.7 dit que la GHI reste indépendante : si la racine de la GHI change, la basse de soutien doit-elle suivre ? Non tranché.

### G-10 — Mental Tribe défini par des négatives 🟠
**Constat.** §4.4 : pas de BPM universel, pas de distribution de basse par défaut, 303 optionnelle, pas un mélange. Ce sont des **interdictions**. Les seuls positifs sont des adjectifs [U] (« mental », « hypnotique ») et un renvoi à la tribe tek [F S5].
**Conséquence.** Le profil est cohérent (rien de contradictoire) mais **ne produit aucune musique reconnaissable** sans configuration externe. Voir D-02.

### G-11 — L'entropie n'a pas d'objet 🟠
**Constat.** « Paramètre d'entropie (chaos contrôlé) [H] » sans dire ce qu'il perturbe : onsets, hauteurs, accents, vélocités, ruptures ? Mon prototype l'applique aux lignes de basse indépendantes, à la 303 et aux percussions (graine fixe) ; **en configuration A elle ne touche pas la basse du tout** (A-e00 = A-e25 sur la basse). Ce choix n'est pas dans la spec.

### G-12 — Interactions fréquentielles 🟠
**Constat.** Les relations `duck`/`request` émettent des **demandes**. Je vérifie qu'elles sont émises vers la bonne cible (source = kick). Rien ne prévoit : (a) un **partage de registre** quand la 303 joue grave (F9) en présence d'un soutien (F1–F3), (b) un **alignement de phase** kick/basse [P S6], (c) un **drapeau « non vérifiable »**. Effet réel : **non vérifié**, par construction.
**Point arithmétique** : `releaseMs: 120` vaut 1,04 double croche à 130 BPM et 1,52 à 190 BPM (voir `03` §4).

### G-13 — Ambiguïtés de sources non portables 🟡
**Constat.** « Doubled-up bass kicks » (S7, darkpsy) et « simple kick bassline » (S5, tribe) sont signalés ambigus en prose, mais le modèle de profil n'a pas de notion de **variantes alternatives** pour ces cas ; il faut choisir une lecture ou l'écrire en commentaire. J'ai produit les deux lectures de S7 (`DARKPSY-layered(a)` / `doublekick(b)`).

### G-14 — « Jusqu'au prochain kick » sans kick ; notes qui touchent l'attaque 🟠
**Constat.** `untilNextKickMinus` suppose un prochain kick. Quand le kick s'arrête (rupture), la règle prend le kick suivant **quel que soit le temps écoulé**.
**Preuve.** Contrôle G-14 : en `MENTALTRIBE-A-e00` le sub dérivé dure **420, 1 380 ou 1 860 ticks** ; 1 860 ticks = 1 550 ms à 150 BPM, soit **un bourdon** là où le kick s'arrête. Peut être voulu, peut être un défaut : la spec ne le dit pas.
**Autre point.** `minGapTicks: 0` autorise une note qui **se termine exactement** sur l'attaque du kick (écart 0 pour toutes les formes de roulement). La règle « pas de chevauchement » est respectée au tick près ; l'effet sonore (clic, annulation) est **à écouter** (D-07).
**Hors périmètre testé** : mode live/évolutif (le « prochain kick » n'est pas encore généré) et stabilité de `eventId` à la régénération : non testés.

### G-15 — Pédale « trouée » non exprimable par `gate` 🟠
**Constat/preuve.** `D09-gate-pedal` : une note d'une mesure, passée au `gate`, devient une note de **420 ticks puis silence** jusqu'à la mesure suivante ; S15 [P] décrit une note tenue qui **continue** avec le volume creusé par le sidechain. F7 relève de `duck` (traitement), pas de `gate` (modification d'événement) ; la spec ne tranche pas.

---

## Ce qui a été vérifié et n'a **pas** révélé de défaut

- Déterminisme de la génération et aller-retour MIDI (41 fichiers).
- R1 (identité des sources), R2 (`origin` + `provenance`), R3 (pas de dérivation depuis un dérivé, test négatif), R4 (pas de doublon, test négatif), R5 (désactivation indépendante, 11 relations) : **conformes à leur texte**.
- Exemples numériques §5.5a : **0,415 / 0,21 / 0,16 / 0,215** et **0,2875 / 0,375 / 0,1 / 0,2375** recalculés en fractions exactes (sommes = 1) et conformes au texte publié. (Le chiffre 0,4525 évoqué lors d'une relecture est **faux** : 0,3 + 0,025 + 0,09 = 0,415.)
- Formule double croche = 15000/BPM : 100 ms à 150, 115,38 à 130, 83,33 à 180.
- Coexistence de couches (soutien + 303 ×2 + kick) et d'organisations de basse exclusives (A/B) sans conflit d'événements.
