# 01 — Analyse par style

Étiquettes : voir `README.md` ([F] fait documenté · [S] source unique non encyclopédique / observation sonore · [P] pratique de production · [G] corpus (non disponible) · [H] hypothèse · [N] proposition de conception · [U] déclaration de Nano).
Les identifiants `D0x`, `MENTALTRIBE-…` renvoient à `patterns/` et à `results/grids.md`. Ticks à PPQ 480 : double croche = 120.
**Verdict** = jugement sur la cohérence de la V0.1.1 pour ce profil. Il ne dit rien du rendu sonore, que je n'ai pas pu entendre.

Tempo en ms (calculé, formule §5.6 : double croche = 15000/BPM) :

| BPM | 128 | 130 | 135 | 145 | 150 | 152 | 155 | 170 | 190 |
|---|---|---|---|---|---|---|---|---|---|
| double croche (ms) | 117,19 | 115,38 | 111,11 | 103,45 | 100,00 | 98,68 | 96,77 | 88,24 | 78,95 |
| distance entre kicks (ms) | 468,8 | 461,5 | 444,4 | 413,8 | 400,0 | 394,7 | 387,1 | 352,9 | 315,8 |

---

## A. Mental Tribe

**Verdict : cohérent comme principe, insuffisamment défini comme identité.** Le principe « profil propre, sans BPM ni basse universels » tient à l'épreuve (contrôles §5). Mais l'identité n'est aujourd'hui décrite que **par des négatives et des absences** (voir G-10), ce qui ne suffit pas à produire quelque chose de reconnaissable.

### Ce qui est établi, et à quel niveau

| Énoncé | Étiquette | Base |
|---|---|---|
| Identité mentale, hypnotique, tribale, tekno, underground, improvisation machine, erreurs conservées | **[U]** | Ta description (préférences du projet), reprise en V0.1.1 §4.4 |
| « simple kick bassline avec motifs rythmiques simples » ; sous-genre souvent fait au hardware ; origine Spiral Tribe ; plus rapide et plus dur que la tribe tek d'origine | **[F]** (S5, miroir Wikipedia ; la V0.1.1 le signale comme ambigu) | Décrit la **tribe/tribecore**, pas « Mental Tribe » |
| Aucune source documentaire sur « Mental Tribe » en tant que tel | **constat** | §2.1/§2.3-3 de la V0.1.1 ; je n'ai pas non plus trouvé de source |
| Kick « simple et dur » | [F] pour tribe (S5) ; **[H]** pour Mental Tribe | Transposition non démontrée |
| 303 « possible, non obligatoire » | **[U]/[N]** | Aucune source |
| Relation kick/basse très liée | [F] (S5 : « kick bassline », ambigu) ; **[H]** | |
| Entropie « chaos contrôlé » | **[H]** | Aucune source, aucune définition opérationnelle (G-11) |
| Aucun BPM universel | **[N]/[R]** | Décision de conception, cohérente avec le refus de figer un tempo (les plages sourcées, par ex. S1 : 125–150 pour la famille psytrance, ne concernent pas Mental Tribe) |

**Sources insuffisantes** : pour tout ce qui sépare Mental Tribe de la tribe tek, il n'y a que ta parole. Je ne peux pas le transformer en fait. Une écoute de ton propre répertoire serait la seule base valable (voir D-01 dans `06`).

### Épreuves réalisées (reproductibles)

Trois configurations de basse sur **les mêmes données** (kick, percussions) ; seul l'ensemble de relations change, sans changer de moteur :

| Motif | Basse | Relations actives | Basse/temps | % sur kick | % contretemps | Hauteurs (ambitus) |
|---|---|---|---|---|---|---|
| `MENTALTRIBE-A-e00` | soutien du kick seul | `reinforce` (derive) | 0,84 | 100 | 0 | 1 (0) |
| `MENTALTRIBE-B-e00` | ligne indépendante seule | `alternate` + `gate` | 0,94 | 0 | 47 | 3 (7 demi-tons) |
| `MENTALTRIBE-C-e00` | soutien + ligne + 303 | les deux + `duck` | 1,78 | 47 | 25 | 4 (19) |
| `MENTALTRIBE-B-e25` / `C-e25` | idem avec entropie 0,25 | idem | 0,88 / 1,72 | 0 / 49 | 43 / 24 | 4 (19) / 7 (24) |

Grille (extrait C-e25, 4 premières mesures, `X` accent, `s` glissé, `o` dérivé) :

```
A1   |x·Xx xxsx Xxxx xsxx|X·xx X·sx xxXx ·xsx|xxXx x·sx Xxxx xsxx|··xx X·sx ·x·· ·xsx|
B1   |o··· o··· o··· o···|o··· o··· o··· o···|o··· o··· o··· o···|o··· o··· ···· ····|
B2   |···x ···· ··x· ·x··|···x ··x· ·x·· ····|··x· ··x· ·x·· ··x·|···x ··x· ·x·· x···|
K    |x··· x··· x··· x···|x··· x··· x··· x···|x··· x··· x··· x···|x··· x··· ···· ····|
PERC |x·x· ··x· ·xx· x·x·|··x· ·xx· x·xx ··x·|·xx· x·xx ··x· ·xx·|x·xx ··x· ·xx· x·xx|
```

Constats mesurés (`validate-output.txt`, section 5) :
- Mêmes données, **deux organisations de basse exclusives** (A, B) puis **leur combinaison** (C) : possible sans changer de moteur. *Démontré* (au niveau des événements).
- **Ruptures** : le kick passe de 4 frappes à 2 (mesure 4) puis 1 (mesure 8). Elles sont exprimées par un `arrangement` **qui n'existe pas dans le modèle de la V0.1.1** (G-03) : j'ai dû l'inventer pour l'exemple.
- **Entropie 0,25 ≠ 0**, résultat reproductible à graine égale. *Démontré* ; mais **ce que l'entropie perturbe est une décision du prototype, pas de la spec** (G-11). En configuration A, l'entropie ne touche que les percussions : la basse y est identique à entropie 0 et 0,25.
- **Polymétrie** (`D07-independent`, cellule de 5 pas sur grille de 16, boucle de 5 mesures) : réalisable avec le modèle, la boucle de basse (5 mesures) étant différente de celle du kick (1 mesure). *Démontré*. Que ce soit « mental » ou « hypnotique » à l'oreille : **non vérifié**.
- ⚠ **Bourdon involontaire** : en A, quand le kick s'arrête (rupture), la durée « jusqu'au prochain kick » fait tenir le sub **1 380 ou 1 860 ticks** (jusqu'à 1 550 ms à 150 BPM) au lieu de 420. Peut être un effet voulu (bourdon sur rupture) ou un défaut : **G-14**, à trancher à l'écoute.

### Ne pas réduire à un mélange Hardtek/Darkpsy/Acidcore
- Techniquement, la V0.1.1 permet un mélange pondéré (§5.5) ; **rien n'oblige** Mental Tribe à en passer par là. Mes motifs Mental Tribe n'utilisent aucune sortie de profil Hardtek, Darkpsy ou Acidcore. *Démontré au niveau du modèle.*
- **Risque restant** : sans positifs structurels, un profil « Mental Tribe » à capacités libres est indiscernable d'un profil vide. Ce qui le distinguerait (grammaire de ruptures, échelle de temps des évolutions, polymétrie, dureté du kick) est une proposition **[N]** à valider (D-02).

---

## B. Acidcore

**Verdict : cohérent, avec trois lacunes à corriger (automation 303, slideIn/slideTo, conflit de registre).** La coexistence soutien/303 fonctionne au niveau des événements ; l'absence d'une structure rythmique unique est démontrée sur deux cas seulement.

### Ce qui est établi

| Énoncé | Étiquette | Base |
|---|---|---|
| Né de l'acid tekno, plus rapide, kicks distordus | **[F]** | S5 |
| Spiral Tribe : acid-breakbeat durci, pionniers de l'« acidcore » | **[F]** | S3 |
| 303 « souvent mélodie et basse » (acid techno) | **[F]** | S9 (acid techno, **pas** acidcore) |
| Accent / slide / octave programmés ; cutoff bas, résonance haute | **[F]** | S2 |
| Tempo | **non sourcé** pour acidcore | hardcore en général 160–200+ (S3) : transposition **[H]** |
| Basse de soutien en acidcore | **[H]/[N]** | Aucune source ne décrit la basse de l'acidcore |
| Coexistence soutien + 303 indépendante | **[N]/[R]** | Décision de conception |
| Slide codé par chevauchement des notes | **[N]** | Mon choix d'encodage MIDI (12 ticks de recouvrement), pas un fait documenté |

### Épreuves réalisées

| Motif | Tempos d'audition | Structure | Résultat |
|---|---|---|---|
| `ACIDCORE-coexist` | 150 / 170 / 190 | kick 4×4 + soutien dérivé + 2 lignes 303 | coexistence OK : kick, B1 (dérivé, 16 événements), A1, A2 sans conflit d'événements |
| `ACIDCORE-break` | 170 | kick **irrégulier** (cycle de 2 mesures) + soutien dérivé + 303 | 14 dérivés, tous placés sur un kick, durée jusqu'au kick suivant moins 60 ticks, y compris à travers la barre de mesure |
| `ACIDTECHNO-303` / `+support` | 135 | 303 seule / 303 + soutien | la 303 assume le grave **ou** coexiste avec un soutien : deux configurations d'un même profil |

```
ACIDCORE-break (extrait)
A1   |xxXx xxsx Xxxx xsxx|X·xx X·sx xxXx ·xsx|
B1   |o··· ··o· ··o· ····|o··· ··o· o··· ··o·|
K    |x··· ··x· ··x· ····|x··· ··x· x··· ··x·|
```

*Démontré* : (1) la dérivation ne suppose pas un kick régulier ; (2) la tempo n'entre dans aucune règle (3 tempos, mêmes événements, seule la durée en ms change : 100 / 88,2 / 78,9 ms par double croche). *Non démontré* : que ces deux structures **suffisent** à couvrir « pas une seule structure » ; un acidcore plus rapide en croches ternaires, ou sans kick continu, n'est pas testé.

### Interactions 303 / accents / slides / saturation
- **Accents et slides** : portés par l'événement (`accent`, `slideIn`) dans le contrat historique. La V0.1.1 définit `slideTo`, qui est le **sens inverse** (G-02). Le glissé se rattache à la note **d'arrivée** (connaissance de la 303 matérielle, **non sourcée ici [H]**, à vérifier ; le contrat historique du projet, `ARCHITECTURE-CONTRACTS-V1.md`, utilise `slideIn`).
- **Cutoff, résonance, env mod, accent-sweep** : la V0.1.1 les juge « centraux » (§4.1/4.2) mais **le modèle de données ne contient aucun événement d'automatisation** (G-01). Les accents (vélocité 127) ne remplacent pas un balayage de filtre.
- **Saturation** : hors rythme ; elle ne peut être qu'une demande de contrôle `ControlRequest` vers le routage. *Non vérifiable* sans audio (G-12).
- **Conflit de registre** : quand la 303 joue grave (F9) *et* qu'une basse de soutien existe (F1–F3), les deux couches occupent le même registre. La spec ne prévoit qu'un `duck` (−9 dB, 120 ms) ; **rien sur le partage de fréquences** (G-12). C'est le cœur de « interactions fréquentielles » et il n'est pas couvert.

---

## C. Psytrance et sous-familles

**Verdict global : la V0.1.1 distingue bien les profils en *prose*, mais pas en *données*.** Mesuré : la grille rythmique de la basse est **identique** pour la rolling techno de référence (S17), la psytrance générique, le Full-On et le Darkpsy (G-08). Ce qui les distingue doit donc être exprimé **structurellement** (hauteur, cycle, sections, couches), ce que la V0.1.1 n'exprime pas encore complètement.

### Résultat chiffré (extrait de `results/comparison.md`)

| Motif | Basse/temps | % contretemps | Hauteurs | Ambitus | Période (mes.) | Mes. avec kick |
|---|---|---|---|---|---|---|
| `PSY-generic-kbbb` | 3,0 | 33 | 1 | 0 | 1 | 4/4 |
| `FULLON-moving` | 3,0 | 33 | 4 | 12 | 1 | 4/4 |
| `DARKPSY-zigzag` | 3,0 | 33 | 2 | 12 | 1 | 4/4 |
| `REF-rollingtechno` | 3,0 | 33 | 1 | 0 | 1 | 4/4 |
| `PROGPSY-onenote` | 2,88 | 33 | 1 | 0 | **8** | 8/8 |
| `DARKPSY-structure` | 2,62 | 33 | 2 | 12 | 16 | **14/16** |
| `FOREST-structure` | 3,0 | 33 | 2 | 12 | 1 | **16/16** (+ couche texture) |

Les quatre premières lignes ont **exactement les mêmes onsets de basse** : `.xxx .xxx .xxx .xxx` (positions +120, +240, +360 de chaque temps).

### Psytrance générique (`psytrance`, profil de famille)
- **[P]** kick à chaque noire ; **trois doubles croches de basse après chaque kick** (S6) ; variantes contretemps (+240) et triolets (+160, +320) (S6). **[F]** « basse qui martèle en permanence » (S1).
- Motifs : `PSY-generic-kbbb`, `-offbeat`, `-triplet` (145 BPM). Les trois variantes sont **trois organisations rythmiques d'un même profil**, ce qui valide « famille = socle + variantes ». *Démontré* (relations : `alternate`, `gate`, `duck`).
- Le profil de famille ne définit que le socle (§4.5). Cohérent : il est **commun** aux sous-profils sans être un sixième style.

### Full-On
- **[F]** basse multi-notes sur plusieurs octaves, « pas un motif droit » (S8) ; **[P]** trois doubles croches (S6) ; **[S]** « KBBB machine-gun » (S13 forum).
- `FULLON-moving` : **même rythme que le générique**, hauteurs `0,12,0,12,0,12,7,12,7,12,10,12` (ambitus 12 demi-tons). Séquence de hauteurs **[N]**, illustrative.
- **Conclusion** : la différence documentée (« multi-octaves ») est une différence de **hauteur**, pas de rythme. Un profil qui ne varie que par un paramètre de hauteur est précisément ce que la mission demande d'éviter : il faut un **concept** de « contour mélodique de basse » (motif de hauteurs avec son propre cycle), pas un réglage (voir proposition P-08).

### Progressive Psytrance
- **[F]** 132–138 BPM (S7), 130–140 (S8, S14) ; ligne de basse « roulante et hypnotique » (S7) ; boucles très longues, montées graduelles sans climax (S14). **[S]** variantes KBBB / offbass / minimal (S13 forum).
- `PROGPSY-onenote` : **cycle de 8 mesures**, note unique, dernière mesure variée (`.x.x.xx.x.xx.x.x`), 2,88 basses par temps ; `PROGPSY-offbass` : contretemps long (2 doubles croches, marge 30 ticks).
- **Différence structurelle démontrée** : durée du cycle (8 contre 1), pas de saut d'octave, densité légèrement inférieure. **Non documenté** : le kick progressif (S7 : percussions minimales) ; non testé.
- **Tension** : la V0.1.1 dit « roulante » (S7) *et* « offbass » : la source parle de roulante ; l'offbass vient d'un forum (S13). Les deux sont fournis pour écoute, sans préférence imposée.

### Darkpsy
- **[F]** 148–155 (S7), ≥150 (S1), 145–165 (S11), 140–175+ (S12) : **sources contradictoires**, donc aucun BPM figé. **[F]** « basse lourde distordue », « bass kicks doublés » (S7) ; **[S]** basses « chirurgicalement sculptées » (S13 forum).
- **« Doubled-up bass kicks » (S7) est ambigu** : j'ai implémenté deux lectures, pour que tu choisisses à l'oreille.
  - (a) `DARKPSY-layered(a)` : sub superposé au kick (dérivé fixe de 180 ticks) + rolling. Ambitus 24 demi-tons, 3 hauteurs, 16 dérivés.
  - (b) `DARKPSY-doublekick(b)` : kick à +0 et +240, basse à +120/+360.
  ```
  (b)  B2 |·x·x ·x·x ·x·x ·x·x|    K |x·x· x·x· x·x· x·x·|
  ```
- **Zigzag d'octave** (`DARKPSY-zigzag`) : **[H]** (S1–S13 ne détaillent pas la ligne).
- **Différence structurelle** : `DARKPSY-structure` = 16 mesures avec breakdown aux mesures 9–10 (kick sur 14/16 mesures). **[H]** : S8 dit seulement que le *forest* a « presque pas de breakdowns » ; qu'il y en ait dans le darkpsy est une **inférence**.

### Forest
- **[F]** issu du darkpsy, organique, « bruits ambiants, effets grouillants », presque pas de breakdowns (S8, S12) ; 150–160 (S8), 145–175+ (S12).
- **Kick, basse, bassline : non documentés** (la V0.1.1 le dit déjà, §4.6b). `FOREST-structure` ne fait que **reprendre le squelette darkpsy**, **retire** le breakdown et **ajoute** une couche de texture (`TEX`, 2 notes par mesure, positions tirées de la graine 303).
- **Sources insuffisantes** pour affirmer quoi que ce soit sur la basse du forest. Le motif est un **test de mécanisme** (différence par les couches et la continuité), pas une description du style. Ne l'écoute pas comme « du forest » : écoute-le comme « ce que fait le modèle quand on retire les ruptures et qu'on ajoute une texture ».

### Réponse à « pas de simples presets »
Mesure : sur 7 profils psytrance/rolling, les onsets de basse sont **identiques** pour 4 d'entre eux ; les profils se séparent par **(1)** le contour de hauteur, **(2)** la longueur du cycle, **(3)** l'arrangement (ruptures, continuité), **(4)** l'ensemble des couches (texture), **(5)** le comportement selon le tempo. Aucun de ces cinq leviers n'est un « paramètre de preset » au sens strict, mais **seuls (4) et partiellement (1) existent dans le modèle V0.1.1** ; (2) est faisable (durée de boucle), (3) n'existe pas (G-03), (5) est décrit en §5.6 sans modèle. Voir `05` P-05, P-08.

---

## Notes brèves (hors périmètre A–D, pour mémoire)

- **Hardtek** (`HARDTEK-basic`, 160 BPM) : **[F]** kick martelant, 150–185 (S4, S5) ; basse en renfort/contretemps **[H]**. Motif : soutien court + contretemps, 50 % sur kick, 50 % contretemps. Aucune anomalie spécifique.
- **Acid techno** : voir B ; **[F]** 130–150 (S9).
- **Progressive Trance** (`PROGTRANCE-offbeat`, 128 BPM) : **[P]** basse en contretemps +240 (S15). **Tempo non sourcé** : 128 est un choix d'audition **[N]**. Preuve faible, confirmée.
- **Psygressive** : métadonnée uniquement (§4.8). Cohérent avec les sources : une seule (S14) l'emploie comme synonyme de la progressive psytrance. Rien à valider musicalement.
