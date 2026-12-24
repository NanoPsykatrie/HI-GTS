# Moteurs de basse, relations kick/basse et moteurs stylistiques — cahier des charges V0.1.1

**Statut : PROPOSITION DOCUMENTAIRE (brouillon) à examiner et valider par Nano avant tout développement.** Développement **non autorisé** à ce stade.
Aucun code, aucun comportement runtime, aucun moteur audio, aucun prototype n'est modifié, remplacé ou archivé par ce document.
**Version :** V0.1.1 (2026-12-24), correctif documentaire limité (§8.2) · **Versions précédentes conservées telles quelles :** [V0](BASS-ENGINES-AND-STYLE-ENGINES-SPEC-V0.md), [V0.1](BASS-ENGINES-AND-STYLE-ENGINES-SPEC-V0.1.md) · **Base :** `main` @ `69ef215`
**Documents liés :** [Architecture contracts V1](../../00-START-HERE/ARCHITECTURE-CONTRACTS-V1.md) · [SYNTH README](../README.md) · [CORE README](../../01-CORE/README.md) · [HI-GTS README](../../02-HI-GTS/README.md)

### Décisions de la relecture de la PR #15 intégrées dans la V0.1
Source : relecture de la V0 transmise dans la session du 24/12 (texte reçu en pièce jointe, auteur non précisé). Les points qui tranchent un choix artistique (Mental Tribe, Acidcore, Psytrance) sont enregistrés **tels que reçus**, à confirmer par Nano si la relecture n'émane pas de lui. Étiquette : **[R]**.

| # | Décision [R] | Où dans ce document |
|---|---|---|
| D1 | BASSE ≠ BASSLINE validé ; ACID/303 = famille instrumentale et comportement musical, pouvant tenir une fonction de basse **ou** une ligne indépendante | §1, §6.3 |
| D2 | Quatre responsabilités validées en principe ; **routage audio distinct des signaux de contrôle** | §5.1, §5.4, §5.8 |
| D3 | **Mental Tribe** = identité à part entière, pas un mélange ; pas de BPM universel ; basse configurable | §4.4, §5.6 |
| D4 | **Psygressive** : aucun moteur autonome ; terme conservé en **métadonnée** seulement | §4.8, §6.6 |
| D5 | **Psytrance = famille** ; profils distincts : générique, Full-On, Progressive Psytrance, Darkpsy, Forest | §4.5–§4.6c, §6.6 |
| D6 | **Acidcore** : pas de tempo unique ; basse de soutien du kick et 303 indépendante **coexistent** | §4.2 |
| D7 | **Relations créatrices d'événements : oui, avec limites strictes** (provenance, anti-récursion, désactivation) | §5.4 |
| D8 | Trois corrections techniques : rôle ≠ motif ; événements dérivés formalisés ; règles de conflit du mélange | §5.5, §6.2–§6.6 |
| D9 | Fiches musicales « à approfondir » ; **développement non autorisé** | §8 |
| D10 | Étape suivante : validation musicale sur morceaux **écoutés et analysés** | §8.1 |

---
## 0. Comment lire ce document

Étiquettes de preuve, attachées à chaque affirmation musicale ou technique non triviale :

| Étiquette | Signification |
|---|---|
| **[S]** | Affirmation lue dans une source consultée (numéro dans §9). Les pages ont été lues par un outil de résumé : un extrait peut être partiel. |
| **[P]** | Source de praticien (tutoriel de production). Valable pour la technique décrite, pas pour tout le genre. |
| **[F]** | Opinion de forum. Indicatif, jamais une règle. |
| **[N]** | Fourni par Nano (correction du cahier des charges, vocabulaire de ses projets). |
| **[G]** | Connaissance générale de Claude, **non sourcée dans cette session**. À valider. |
| **[H]** | Hypothèse ou choix de conception proposé. |
| **[R]** | Décision ou exigence de la relecture de la PR #15 (voir tableau ci-dessus). |

Classement musical : **RÈGLE** (fréquente dans le style), **TENDANCE** (courante mais non systématique), **EXCEPTION** (existe, minoritaire). Ce classement est un **jugement de Claude** ; les sources consultées ne le fournissent presque jamais. Il est donc, sauf mention contraire, de niveau **[G]**.

---

## 1. Correction fondamentale : BASSE ≠ BASSLINE [N]

La conception précédente confondait deux fonctions musicales.

- **Basse (fonction)** : ce que la couche grave *fait* dans le morceau par rapport au kick et au spectre. Elle peut : renforcer le kick, compléter son corps, prolonger son énergie, participer à sa distorsion, ou porter un mouvement grave indépendant [N].
- **Bassline (organisation)** : une organisation de notes et de motifs (hauteurs, positions, durées, accents). Elle peut coexister avec une basse de soutien [N].
- Exemple donné par Nano [N] : en Acid Techno / Acidcore, une basse complète le kick pendant qu'une ou plusieurs lignes TB-303 résonnent indépendamment.

**Conséquence de modélisation.** Le *rôle* d'une couche (ce qu'elle fait) et son *motif* (ce qu'elle joue) sont deux données distinctes, portées par deux objets distincts. Une même bassline peut être confiée à plusieurs rôles ; un même rôle peut être servi par plusieurs motifs. La basse peut être sur le temps, en contretemps, en intertemps, en doubles croches, en triolets ou selon d'autres organisations [N].

Le résultat attendu n'est pas un générateur de bassline de plus : c'est la spécification d'une intelligence qui **comprend et construit les fonctions de basse** propres à chaque style [N].

---

**Précision [R] — ACID / 303.** « Acid / 303 » désigne une **famille instrumentale** (monophonique, accent/slide, filtre résonant [S19]) et un **comportement musical** spécifique. Une 303 peut assurer une **fonction de basse** (grave fondateur) ou jouer une **ligne indépendante** ; ce n'est donc ni un rôle, ni un type de motif.

## 2. Étude préalable

### 2.1 Méthode et limites
- Recherche web (pages encyclopédiques, tutoriels de production, guides de genres, forums), sans partir des anciennes descriptions du projet.
- **Non fait** : analyse audio de morceaux, écoute, relevé de partitions, consultation d'ouvrages. Les « morceaux de référence » ci-dessous sont ceux **nommés par les sources**, non vérifiés par l'oreille.
- Des pages n'ont pas pu être lues (accès refusé ou hors liste) : RateYourMusic, last.fm Prog, Fandom Progressive Psytrance.
- Aucune source consultée ne documente de façon exploitable : **Mental Tribe**, **Psygressive**, la basse de l'**Acidcore**, la **Progressive Trance** hors psytrance.

### 2.2 Faits sourcés (tempo, basse, kick)

| Style | Tempo selon sources | Basse / kick / 303 (ce que disent les sources) |
|---|---|---|
| Acid Techno | 130–150 BPM [S9] ; Europe fin 80s–début 90s, dérivé de l'acid house [S2] | 303 « joue souvent la mélodie et la basse » [S9] ; son « plus distordu » que l'acid house/trance [S9] ; squelch par résonance haute, cutoff bas, accent/slide/octave programmés [S2] |
| Acidcore | non sourcé (hardcore en général 160–200+ [S3]) | « a grandi à partir de l'acid tekno, plus rapide, avec kicks distordus » [S5] ; des membres de Spiral Tribe « ont durci leur son acid-breakbeat » et sont pionniers de l'« acidcore » et du « hardtechno » [S3] |
| Hardtek / free tekno | 150–185 BPM [S4][S5] | « kick répétitif martelant » ; clipping du kick moins fréquent qu'en hardcore mainstyle ; batteries parfois plus « trance » [S4][S5] |
| Tribe / tribecore | plus rapide et kicks plus durs que la tribe tek d'origine [S5] | « simple kick bassline avec motifs rythmiques simples » ; sous-genre encore souvent fait au hardware ; origine Spiral Tribe [S5] |
| Hard techno (contexte) | 140–160 BPM [S10] | kicks lourds distordus, basslines agressives, acid fréquent, sidechain fort créant un pompage [S10] |
| Psytrance (famille) | 125–150 [S1] ; full-on 138–144 [S7] / 140–148 [S1] / 140–148 [S8] | « basse distinctive qui martèle en permanence » [S1] ; full-on : ligne de basse sur plusieurs notes et octaves, pas un motif droit [S8] |
| Techniques psytrance [P] | — | kick à chaque noire ; **trois notes de basse courtes (double croche) après chaque kick** ; kick ≤ une croche ; queue d'une note ne doit pas chevaucher l'attaque de la suivante ; éviter l'annulation de phase kick/fondamentale de la basse ; variantes : basse en contretemps (une croche après le kick), triolets, swing [S6] |
| Darkpsy | 148–155 [S7] ; ≥150 [S1] ; 145–165 [S11] ; 140–155 [S8] ; 140–175+ [S12] | « basse lourde distordue », « bass kicks doublés » [S7] ; atmosphère sombre, sons artificiels [S8][S11] ; basses « chirurgicalement sculptées » (avis forum) [F S13] |
| Forest | 150–160 [S8] ; 145–175+ [S12] | proche du darkpsy, plus organique, presque pas de breakdowns [S8][S12] |
| Progressive psytrance | 132–138 [S7] ; 130–140 [S8][S14] | « ligne de basse roulante et hypnotique », percussions souvent minimales [S7] ; mélodies et boucles très longues, montées graduelles sans climax [S14] |
| Trance / formats 4×4 | non sourcé | basse **en contretemps** entre les kicks, notes à release court, ou note tenue « trouée » par sidechain [P S15] ; basse trance en couches (sub + milieu), sidechain par « ghost kick » [P S16] |
| Techno « rolling » [P] | — | première double croche de chaque temps laissée vide pour ne pas heurter le kick ; une note répétée presque à chaque double croche ; kick tuné sur la tonalité de la basse ; sub issu de la queue du kick ; sidechain/volume shaper pour le swing [S17] |

Technique commune, source de praticien : le kick est la référence tonale (G=98 Hz dans l'exemple), EQ du kick et de la basse complémentaires, sidechain pour la place et le swing [P S17] ; pour une basse « pluck », le filtre est l'élément central, décroissance d'enveloppe de l'ordre de 100 ms à 145 BPM comme point de départ [F S18] ; pas de recouvrement : le kick doit finir avant la première note de basse [F S18][P S6].

### 2.3 Conflits, lacunes et décisions de prudence (état V0.1)

1. **Tempos de darkpsy/forest contradictoires entre sources** (de 140 à 175+). Aucun BPM par style n'est figé : le tempo est un **paramètre libre** avec indications sourcées (§5.6).
2. **« Psygressive »** : une source le cite comme autre nom de la progressive psytrance [S14] ; trois autres n'en parlent pas [S7][S8][S12]. **Décision [R] : aucun moteur ni profil autonome**, métadonnée seulement (§4.8).
3. **« Mental Tribe »** : aucune source documentaire trouvée ; identité fournie par Nano [N] et par la relecture [R] ; descriptions voisines de la tribe tek/tribecore [S5]. Profil **propre**, preuve documentaire toujours faible (§4.4).
4. **Acidcore** : définition sourcée mince [S3][S5] ; pas de tempo unique [R] ; coexistence basse de soutien + 303 indépendante affirmée [N][R].
5. **Progressive Trance** (hors psytrance) : pas de source de genre exploitable, seulement des techniques de basse trance générales [P S15][P S16][P S21] ; profil distinct de la progressive psytrance [S7].
6. **« Psytrance »** = **famille** [R] ; cinq profils distincts au minimum (§4.5–§4.6c). Les sources décrivent mal la basse et le kick de forest et de la progressive psytrance.
7. **Basse « kick bassline »** (tribe) : la phrase source est ambiguë [S5] (kick avec ligne de basse simple, ou combinaison kick+basse). Non tranché.
8. **Références de morceaux nommées par les sources** (non analysées) : Phuture *Acid Tracks*, Underground Resistance *Return of Acid Rain* (1990), Quest *Look Into My Eyes* (1988), Josh Wink *Higher State of Consciousness* (acid **sans** 303) [S20]. Psytrance : Xenomorph *Cassandra's Nightmare* (1998), X-Dream *Radio* [S1] ; artistes cités : Parasense, Kemic-Al, Kindzadza, Cosmo, Highko, Noosphere (darkpsy) [S11] ; Botond, Emok, Freq, Porat (prog) [S8][S14] ; Astrix, System Nipel (full-on) [S8]. **Aucune** de ces références n'a été écoutée ni analysée pour sa fonction de basse.

---

## 3. Fonctions de basse et organisations rythmiques (vocabulaire transversal)

### 3.1 Fonctions de basse (le « quoi fait la couche »)
| Code | Fonction | Description | Étiquette |
|---|---|---|---|
| F1 | `kick-tail` | Queue du kick tonale/prolongée : le grave du kick lui-même sert de basse | [G], appuyé par [S17] (sub = queue de kick) |
| F2 | `kick-body` | Couche sous le kick qui complète son corps (sub, sinus) | [G] ; [P S6] (kick = sinus + sweep) |
| F3 | `kick-drive` | Basse qui partage la saturation/le clipping du kick (bus commun) | [G] ; distorsion de kick [S3][S4] |
| F4 | `offbeat` | Notes entre les kicks (contretemps) | [P S6][P S15] |
| F5 | `rolling` | Notes courtes répétées entre deux kicks (ex. 3 doubles croches) | [P S6][P S17] |
| F6 | `moving` | Ligne grave indépendante (sauts d'octave, notes variées) | [S8] (full-on) |
| F7 | `pedal` | Note tenue/pédale, trouée par le kick (sidechain) | [P S15] |
| F8 | `triplet/swing` | Organisation ternaire ou swinguée | [P S6] |
| F9 | `acid-as-bass` | La 303 assume le grave | [S9] |
| F10 | `acid-lead` | La 303 comme ligne indépendante qui résonne au-dessus | [N][R] |

### 3.2 Positions rythmiques de référence (PPQ 480 → 1 double croche = 120 ticks)
Noire 480 · croche 240 · double croche 120 · triolet de croche 160 · triolet de double croche 80 · triple croche 60.
Exemples (kick à tick 0 de chaque noire) : contretemps = **+240** ; « trois notes entre kicks » = **+120, +240, +360** [P S6] ; « première double croche vide » = pas de note à **+0** [P S17] ; triolets = **+160, +320**.

---

## 4. Fiches par genre

Chaque fiche couvre les dix rubriques demandées. Format : **élément — contenu [preuve] (classe)**. Les valeurs de tempo sont des **plages sourcées en conflit** (§2.3-1), jamais des normes.

### 4.1 Acid Techno
- **Identité** : techno dérivée de l'acid house, 303 en son central [S2][S9]. Tempo 130–150 [S9].
- **Rôle du kick** : pulse 4×4 stable [G] (RÈGLE) ; plus distordu que l'acid house [S9].
- **Basse (fonctions)** : F9 (303 grave) [S9] (RÈGLE) ; F7/F1 discrets en soutien [G] (TENDANCE) ; la basse séparée n'est **pas** nécessaire [G].
- **Bassline** : 303, 16 pas, accent/slide/octave par pas [S2][S19] ; motif simple avec une ou deux fioritures souvent plus efficace [S19] (TENDANCE).
- **Rythme** : grille de doubles croches, notes de 303 majoritairement « entre » les kicks [G] (TENDANCE).
- **Relations** : 303 ne doit pas masquer le kick (séparation fréquentielle) [G] ; ducking léger [G].
- **Synthèse/traitement** : 1 oscillateur scie/carré, filtre diode 18 dB, résonance haute (≈2/3 ou plus), enveloppe de filtre à decay/depth [S19] ; distorsion (type Tube Screamer), delay, un peu de réverbération [S19].
- **Variations** : cutoff/résonance/accent manipulés en direct [S2][S19] ; motifs 16 pas ou moins (ex. 12 pas sur 4/4) [S19].
- **Commun** : acid house, hard techno (basses acid) [S10], acidcore (kicks durcis) [S5].
- **Propre au style** : le grain de la 303 poussée, accents/slides comme moteur du groove.

### 4.2 Acidcore
- **Identité** : issu de l'acid tekno, plus rapide, kicks distordus [S5] ; lien avec l'acid-breakbeat de Spiral Tribe [S3]. **Pas de tempo unique [R]** : plusieurs vitesses et sous-courants, comportements adaptés au tempo (§5.6).
- **Invariant de conception [N][R]** : la **basse de soutien du kick** et la **303 indépendante peuvent coexister**. Le profil les déclare comme **capacités simultanément activables** (deux couches de rôles différents, §6.3), jamais comme alternatives exclusives.
- **Kick** : distordu, dominant [S5] (RÈGLE).
- **Basse (fonctions)** : F3 (kick-drive) et F1 plausibles [G/H] ; basse de soutien ≠ 303 [N][R].
- **Bassline** : 303 qui « résonne indépendamment » [N] ; plusieurs lignes possibles [N].
- **Rythme** : 4×4 ou breakbeat selon le sous-courant [S3] ; subdivisions rapides [G].
- **Relations** : fusion kick/basse par distorsion commune [G/H] ; 303 laissée libre dans le médium [N].
- **Synthèse/traitement** : saturation forte sur le kick [S5] ; 303 distordue [S9][S19].
- **Variations** : alternance 4×4 / breaks [S3] ; modulations de filtre en direct [G].
- **Commun** : acid techno (303), hardtek (kick martelant) [S4][S5].
- **Propre** : kick distordu + basse de soutien + 303 en couches indépendantes [N][R].

### 4.3 Hardtek
- **Identité** : musique de free party, tekno européen, « kick répétitif martelant » [S4][S5]. Tempo 150–185 [S4][S5].
- **Kick** : cœur du style ; distorsion par clipping moins fréquente qu'en hardcore mainstyle [S4][S5] (TENDANCE).
- **Basse (fonctions)** : F1/F2/F3 prépondérantes [G] ; basse courte pitchée complétant le kick [G/H] ; F4 en contretemps possible [G] (non sourcé).
- **Bassline** : simple [S5 pour tribe tek] ; motifs répétitifs [S4] ; samples cités à des moments stratégiques [S4].
- **Rythme** : 4×4 martelant ; batterie parfois proche de la trance [S4].
- **Relations** : kick prioritaire ; basse en renfort/contretemps [G/H].
- **Synthèse/traitement** : drum machines, synthés, séquenceurs/trackers [S4] ; hardware encore courant en tribe [S5].
- **Variations** : structure par ajout/retrait, samples [S4][G].
- **Commun** : tribe/tribecore, acidcore, parfois psytrance (batteries) [S4].
- **Propre** : esthétique free party, kick martelant, simplicité.

### 4.4 Mental Tribe *(identité propre ; preuve documentaire faible)* [R]
**Mental Tribe n'est pas un mélange de Hardtek, Darkpsy et Acidcore.** C'est une identité musicale à part entière. Un profil peut *emprunter* des comportements à d'autres via les influences pondérées (§5.5), mais sa définition ne s'y réduit pas.
- **Identité [N][R]** : dimension mentale et hypnotique ; construction tribale et tekno ; énergie underground, parfois brute et chaotique ; large place à l'improvisation et aux machines ; dimension acid **possible, non obligatoire**. Descriptions voisines : tribe tek/tribecore [S5].
- **Tempo [R]** : **aucun BPM universel** ; choisi librement ; le moteur adapte ses comportements au tempo (§5.6).
- **Rôle du kick** : simple et dur [S5] ; plus rapide/plus dur en tribecore [S5] ; le reste est laissé à la configuration.
- **Fonctions de basse [R]** : **configurables, sans recette par défaut** : soutien du kick, ligne indépendante, combinaison des deux, ou autres organisations. Le profil expose des **capacités** (toutes les fonctions F1–F10 de §3.1 sont autorisées) et **ne déclare pas** de distribution par défaut pour la fonction de basse (voir règle « paramètre absent », §5.5).
- **Fonctions de bassline** : motifs simples à évolutions longues [N][S5] ; 303 optionnelle [R].
- **Organisation rythmique** : motifs simples sur un kick martelant [S5] ; accidents créatifs acceptés [N].
- **Relations** : kick/basse très liés possibles [S5] ; machines synchronisées [N] ; relations activables individuellement.
- **Synthèse/traitement** : hardware analogique, saturation, delay [N].
- **Variations** : longues évolutions, improvisation, **paramètre d'entropie** (chaos contrôlé, valeur libre) [H].
- **Éléments communs** : hardtek, acid tekno, acidcore [N][S5].
- **Propre au style** : état mental/transe, improvisation machine, erreurs conservées [N].
- **À préciser par Nano** (§7) : options de basse à exposer, sens de « mental » dans les comportements, plages d'entropie.

### 4.5 Psytrance — profil de famille (`psytrance`) [R]
**Psytrance désigne la famille.** Le profil `psytrance` est une **base d'héritage** (invariants et tendances communes) ; les profils spécifiques (§4.5b, §4.6, §4.6b, §4.6c) sont **distincts** et peuvent `extends` ce socle : ce ne sont pas cinq noms pour un même moteur.
- **Identité** : tempos 125–150 pour la famille [S1] ; les plages précises varient par sous-genre et par source (§2.2).
- **Kick** : noire à chaque temps ; ≤ une croche ; sinus à sweep de hauteur rapide dans le moderne [P S6] (RÈGLE de production).
- **Basse (fonctions)** : « basse distinctive qui martèle en permanence » [S1] ; F4 contretemps, F5 rolling, F8 triolets/swing [P S6].
- **Relations communes** : pas de chevauchement kick/attaque de basse [P S6][F S18] ; éviter l'annulation de phase [P S6] ; sidechain par kick [F S13].
- **Synthèse/traitement** : scie → passe-bas à enveloppe de filtre courte (pluck) [P S6].
- **Spécifique au profil de famille** : uniquement ce socle ; tout le reste est délégué aux sous-profils.

### 4.5b Full-On (`full-on`, hérite de `psytrance`)
- **Identité** : ≈138–148 BPM [S1][S7][S8] ; dynamique, ludique [S8].
- **Basse (fonctions)** : F6 *moving* : « notes variées sur plusieurs octaves, pas un motif droit » [S8] ; F5 « trois notes de double croche après chaque kick » [P S6] ; « KBBB » machine-gun [F S13] ; sauts d'octave moins gourmands en sub que les basses progressives à note unique [F S13].
- **Bassline** : séparée de la fonction : note unique répétée ou sauts d'octave [S8][F S13] (TENDANCE).
- **Synthèse/traitement** : décroissance de filtre ≈100 ms à 145 BPM comme point de départ [F S18].
- **Commun** : psytrance générique ; **propre** : mouvement mélodique de la basse sur plusieurs octaves [S8].

### 4.6 Darkpsy
- **Identité** : plus sombre, plus rapide, plus distordu [S11] ; tempo en conflit (§2.3-1). Pas de voix, samples d'horreur [S11].
- **Kick** : « bass kicks doublés » [S7] ; distordu [S7] (TENDANCE).
- **Basse (fonctions)** : F5/F3 fortement liées au kick [G/H] ; « basse lourde distordue » [S7] ; basses très contrôlées [F S13] (EXCEPTION/TENDANCE).
- **Bassline** : répétitive, rapide ; « zig-zag » ou répétition de notes [G/H] ; non détaillée par les sources.
- **Rythme** : double croche rapide ; peu de breakdowns côté forest [S8].
- **Relations** : kick doublé/superposé avec basse [S7] ; sidechain fort [G] ; séparation spectrale stricte [G/H].
- **Synthèse/traitement** : sons artificiels, laser, alien [S8] ; distorsion [S7].
- **Variations** : évolution atmosphérique et sound design plutôt que mélodie [S8][S12] (TENDANCE).
- **Commun** : psytrance (grille, kick), forest [S8][S12].
- **Propre** : noirceur, distorsion, densité des couches graves [S7][S11].

### 4.6b Forest (`forest`, hérite de `psytrance`) *(preuve faible)* [R]
- **Identité** : 150–160 BPM [S8] ; 145–175+ [S12] ; issu du darkpsy, organique, « bruits ambiants, effets grouillants », moins robotique que le darkpsy, **presque pas de breakdowns** [S8][S12].
- **Kick / basse / bassline** : **non documentés** par les sources consultées ; seules des hypothèses [G/H] (proche du darkpsy, plus organique). Aucune règle de basse n'est affirmée ici.
- **Commun** : darkpsy ; **propre** : textures organiques, percussions tribales, continuité sans breakdown [S8][S12].

### 4.6c Progressive Psytrance (`progressive-psytrance`, hérite de `psytrance`) [R]
- **Identité** : 132–138 BPM [S7] ; 130–140 [S8][S14] ; groove, flux et progression plutôt que climax ; mélodies et boucles très longues, montées graduelles [S8][S14].
- **Basse (fonctions)** : « ligne de basse roulante et hypnotique » [S7] ; basses à note unique réclamant davantage de sub [F S13] ; variantes KBBB, offbass, minimal, electro-like [F S13] ; couches de basses mélodiques [S12].
- **Kick** : percussions souvent minimales [S7] ; kick non détaillé par les sources.
- **Relations** : phase kick/basse et absence de chevauchement [P S6] ; sidechain [F S13].
- **Commun** : psytrance, progressive trance (basse roulante) [S7] ; **propre** : structure lente et hypnotique [S14].
- **Alias** : le terme « psygressive » est cité comme synonyme [S14] mais **n'est pas** un profil ici (§4.8).

### 4.7 Progressive Trance *(hors psytrance ; preuve faible)*
- **Identité** : trance à progression lente (profil à confirmer) [G/H] ; tempo non sourcé.
- **Kick** : 4×4 stable, plus doux [G].
- **Basse (fonctions)** : F4 offbeat très typique [P S15] ; F7 pédale trouée par sidechain [P S15] ; couches sub + milieu [P S16] (RÈGLE de production).
- **Bassline** : roulante/« bubbling » sur le contretemps [P S15] ; l'expression « traditional bubbling trance bassline » et le principe de couches « fondues » en un seul son viennent de [P S21], sans motif chiffré.
- **Rythme** : contretemps entre les kicks (+240 ticks) [P S15].
- **Relations** : sidechain via « ghost kick » [P S16] ; filtre passe-haut sur la couche médium (<≈150 Hz retiré) [P S16].
- **Synthèse/traitement** : saw/pluck en couches, delay ping-pong subtil (≈20–30 % feedback) [P S16].
- **Variations** : montée/retrait de filtre sur plusieurs mesures [G].
- **Commun** : progressive psytrance (basse roulante hypnotique) [S7].
- **Propre** : lisibilité harmonique, mélodie et basse intégrées [G/H].

### 4.8 Psygressive — **réservé : métadonnée uniquement** [R]
- **Décision** : **aucun moteur ni profil autonome**, aucune règle musicale définitive. Le terme est ambigu : une source le donne comme synonyme de la progressive psytrance [S14] ; cela ne suffit pas à définir un hybride progressif/sombre.
- **Traitement** : conservé comme **étiquette** (`labels: ["psygressive"]`) attachable à un profil ou à un mélange, sans effet sur la composition (§6.6).
- **Condition pour devenir un profil** : définition validée par Nano, puis fiche à rubriques complètes et preuves d'écoute (§8.1).

---

## 5. Architecture proposée

### 5.1 Principe
Quatre responsabilités musicales **plus** un système de routage audio, communication **par données** uniquement [R] :

```
 StyleMix (D) ── choisit ──▶ PatternGenerators (B) ── produisent ──▶ PatternClips (événements, sans son)
     │                                                                   │
     └── instancie ──▶ Relations (C) ◀── lisent clips + rôles ───────────┘
                           │
          ┌────────────────┴─────────────────┐
          ▼ événements ajustés/dérivés        ▼ ControlRequests (ducking, split, drive…)
   [filtre GHI optionnel, hauteur]      Routage audio (E) : exécute, ou refuse et le dit
          ▼                                   ▼
          └────────────▶ Instruments (A) ◀─────┘
```

| Couche | Peut dépendre de | Ne doit jamais dépendre de |
|---|---|---|
| A Instruments | schéma d'événements ; paramètres | générateurs, relations, styles, GHI, routage d'autres couches |
| B Générateurs | schéma d'événements, contexte musical (tempo, grille, graine) | instruments, styles, relations, GHI |
| C Relations | clips, rôles, schéma d'événements, `ControlRequest` | instruments concrets, styles, GHI, traitement audio |
| D Styles | catalogue de générateurs/relations/instruments **par identifiant** | implémentation d'une autre couche |
| E Routage | `ControlRequest`, graphe audio | styles, générateurs, GHI, règles musicales |
| GHI | lot d'événements, contexte injecté ; drapeaux d'éligibilité | rôles, styles, relations, instruments, routage |

### 5.2 A — Moteurs instrumentaux
Rôle : produire le son et ses caractéristiques propres. Ils reçoivent des événements, des paramètres (en unités réelles) et des **signaux de contrôle** (ex. courbe de ducking), et ignorent d'où ils viennent.
Liste initiale (extensible, aucun nombre de couches imposé [N]) : `KickEngine`, `BassEngine` (plusieurs **caractères** possibles : sinus pur, scie filtrée « pluck » [P S6], couches sub+milieu [P S16], saturée), `SubBassEngine` ou couche sub dédiée (queue de kick tonale [P S17]), `AcidEngine` (modèle 303 : 1 oscillateur scie/carré, filtre diode, accent/slide [S19]).
Interface minimale (proposée) : `{ id, kind, params, capabilities, accepts: ['note','control'], render }`. Aucune méthode ne reçoit un nom de style.

### 5.3 B — Générateurs de motifs
Rôle : déterminer notes, positions, durées, accents, subdivisions, motifs répétitifs ou évolutifs, variations et probabilités [N].
Fonctions pures `(params, contexte, graine) → PatternClip`, déterministes. Un générateur **ne choisit ni l'instrument ni le style**. Familles proposées : `grid` (pas actifs), `ratchet/roll` (répétitions), `euclidean`, `probabilistic`, `acid-step` (16 pas, accent/slide/octave [S19]), `evolving` (règles d'évolution par mesure).
Un clip porte son générateur et sa graine pour être **regénérable** ; il peut aussi être édité à la main (improvisation hardware [N]).

### 5.4 C — Moteur de relations (kick/basse et plus)
Rôle : comprendre et appliquer les interactions entre couches. Il lit des clips + rôles et produit un **plan de relations** : (a) ajustements et événements dérivés, (b) **demandes de contrôle** (`ControlRequest`). **Il ne traite jamais de signal audio.**

| Relation | Effet sur événements | `ControlRequest` émise | Source |
|---|---|---|---|
| `overlay` (superposition) | aucun ; couches simultanées | alignement de phase/hauteur | [P S6] |
| `alternate` (alternance) | masque B aux ticks de A (± marge) | — | [P S17] |
| `complement` (complément) | place B dans les trous de A | — | [P S15] |
| `reinforce` (renforcement) | **dérive** un événement sub depuis chaque kick | — | [G] ; [R] |
| `fuse` (fusion) | **aucune modification d'un événement d'origine** ; la liaison de hauteur à la fondamentale du kick passe par un événement dérivé (R6) ou par la `pitchPolicy` de la couche cible (§5.4a) | `drive`/envoi commun : bus partagé | [P S6][P S17] |
| `drive` (distorsion) | — | `drive` : bus de saturation partagé | [S3][S4] |
| `duck` (ducking/sidechain) | — | `duck` : profondeur/release depuis la source | [P S17][F S13][P S16] |
| `split` (répartition fréquentielle) | — | `split` : croisements, propriétaire de bande | [P S17] |
| `gate` (articulation/durée) | durée de B jusqu'au prochain kick − marge ; pas de chevauchement | — | [P S6][F S18] |

Une relation = **règle déclarative + paramètres + portée (mesures) + priorité + `enabled`**. Conflits résolus par priorité, jamais par ordre d'exécution implicite.

#### 5.4a Ce qu'une relation peut faire [R]
`modify` (accent, vélocité, articulation), `move` / `shorten`, `mask`, `derive` (créer un événement dérivé). **Elle ne modifie jamais la hauteur d'un événement d'origine, ni silencieusement ni autrement** (domaine de la GHI et des générateurs). Une liaison de hauteur au kick (`fuse`, `reinforce`) n'est permise que par **deux mécanismes explicites** :
1. un **événement dérivé** dont la hauteur est déclarée (`pitchSource`, §5.4b R6) ;
2. une **`pitchPolicy` portée par la couche cible** (§6.3) : `kickRoot` est une valeur du **contexte musical** fournie au générateur de cette couche, qui produit directement des hauteurs conformes ; la relation ne réécrit aucun événement existant.
Ainsi générateurs, relations et GHI restent indépendants.

#### 5.4b Événements dérivés : règles strictes [R]
| # | Règle |
|---|---|
| R1 | **Identité conservée** : l'événement source garde son `eventId` ; une dérivation ne le remplace pas. |
| R2 | **Provenance** : tout événement dérivé porte `origin:"relation"`, `provenance:{relationId, sourceEventId, depth:1}`. |
| R3 | **Pas de récursion** : un événement dérivé ne peut jamais être source d'une dérivation (profondeur maximale = 1, vérifiée par drapeau, pas par convention). |
| R4 | **Pas de doublon** : clé d'unicité `(relationId, sourceEventId, targetLayerId)` ; au plus `maxPerSource` (défaut 1) événement dérivé par source et par relation ; un dérivé identique (couche, tick, hauteur) à un événement existant est **écarté et journalisé**. |
| R5 | **Désactivation indépendante** : `enabled:false` sur la relation, ou silence de la couche cible, retire **tous** ses dérivés sans toucher aux sources. |
| R6 | **Pas de générateur caché** : tick dérivé = tick source + décalage fixe déclaré ; durée par règle déclarée ; hauteur par `pitchSource` (`kickRoot` ou `sourcePitch+semis`). Tout contenu rythmique **nouveau** non traçable à une source relève d'un `PatternGenerator`, pas d'une relation. |
| R7 | **Déterminisme et journal** : relations appliquées par priorité, dérivations après modifications ; chaque application est consignée dans un `RelationReport`. |

#### 5.4c Signaux de contrôle ≠ routage audio [R]
Une relation **demande** (`ControlRequest{type, sourceRef, targetRef, params}`), le **système de routage (E)** **réalise** : câblage du sidechain, croisements, bus de saturation commune. Le routage peut refuser ou dégrader une demande (capacité absente) et le **signale** ; les instruments n'implémentent pas de routage ; les relations n'implémentent pas de DSP.

### 5.5 D — Moteurs stylistiques
Rôle : orchestrer instruments, générateurs et relations selon une identité. Un style est **donnée + règles**, pas du code propre à un instrument. Un profil peut `extends` un autre (ex. `full-on` → `psytrance`).

**Mélange pondéré (ex. 60 % Mental Tribe, 25 % Darkpsy, 15 % Acidcore).** Les poids pilotent des **décisions de composition**, pas les sons/presets. Types de points de décision :
- *catégoriels* (ex. fonction de basse) : `p(x) = Σ wᵢ·pᵢ(x)` sur les styles qui **définissent** la décision ; tirage déterministe (graine) **par phrase ou section**, jamais par note ;
- *continus* (densité, longueur de gate, swing, profondeur de ducking) : moyenne pondérée bornée par les contraintes de sécurité ;
- *invariants* (ex. « kick à chaque noire ») ;
- *structurels* (couches présentes) : le style de poids dominant fixe le squelette ; les autres ajoutent couches/relations avec une probabilité proportionnelle à leur poids.

#### 5.5a Règles de résolution des conflits [R]
1. **Paramètre absent** : un style qui ne définit pas une décision est **exclu de cette décision** et les poids sont **renormalisés** parmi ceux qui la définissent. Si aucun style ne la définit : valeur par défaut déclarée du **moteur** (jamais 0, jamais « moyenne implicite »), marquée `source:"default"` dans le rapport.
2. **Valeur fixée par l'utilisateur** (`userDecisions`) : prioritaire sur tout calcul et **journalisée** (le contrôle humain prime).
3. **Incompatibilités** : un profil peut déclarer `incompatibleWith` sur des valeurs. Les décisions structurelles sont résolues d'abord (poids décroissants) ; une valeur incompatible avec une valeur déjà retenue est **retirée** puis la distribution est **renormalisée** ; si plus aucune valeur n'est possible, on retient la valeur du style dominant et le **conflit est consigné**.
4. **Invariants** : un invariant est maintenu si `Σ w(styles qui l'imposent) ≥ τ` (défaut 0,5) ; sinon il devient une tendance de probabilité égale à cette somme.
5. **Invariants contradictoires** (déclarés `mutuallyExclusive`) : si l'un atteint τ et dépasse strictement l'autre, il l'emporte ; sinon les deux deviennent des tendances et la structure retenue est tirée **par section**, graine fixe.
6. **Explicabilité** : chaque mélange produit un `MixReport` (par décision : valeurs et poids par style, règle appliquée, graine) pour que l'utilisateur voie **pourquoi** une organisation a été choisie.

Exemple **illustratif** (valeurs inventées, **pas issues de sources**). Décision `bassFunction` ∈ {kick-tail, rolling, offbeat, pedal}.
- Darkpsy = (0,1 ; 0,6 ; 0,1 ; 0,2) ; Acidcore = (0,6 ; 0 ; 0,1 ; 0,3).
- **Mental Tribe n'a pas de distribution par défaut** (§4.4). Par la règle 1, la décision est répartie entre Darkpsy et Acidcore seulement : poids 25/40 = 0,625 et 15/40 = 0,375 → résultat **(0,2875 ; 0,375 ; 0,1 ; 0,2375)**, somme 1.
- Si l'utilisateur **fixe** une distribution pour Mental Tribe, par exemple (0,5 ; 0,1 ; 0,2 ; 0,2), elle participe à 60 % : résultat **(0,415 ; 0,21 ; 0,16 ; 0,215)**, somme 1.

Un moteur stylistique n'importe aucun instrument ni générateur : il référence des **identifiants** et pilote **plusieurs instruments simultanément** [N].

### 5.6 Adaptation au tempo [R]
Le tempo est une **entrée libre** (aucun BPM imposé par un style) ; les indications de tempo des profils sont des **suggestions sourcées**, jamais des limites ; une valeur hors plage produit un **avertissement**, pas une erreur. Les comportements sont donc des **fonctions du tempo** :
- les positions restent musicales (ticks, §3.2) ; les contraintes **physiques** s'expriment en millisecondes : durée d'une double croche = `15000 / BPM` ms (≈100 ms à 150 BPM, ≈83,3 ms à 180 BPM, ≈115,4 ms à 130 BPM) ;
- exemples de comportements dépendants du tempo : longueur de gate d'une basse, densité de notes « rolling » praticable, durée du kick par rapport au prochain temps [P S6], decay d'enveloppe (≈100 ms à 145 BPM comme point de départ [F S18]) ;
- un profil déclare des **courbes** `paramètre = f(BPM)` par morceaux avec leur provenance ; non fournies, le moteur applique une valeur neutre et le signale.

### 5.7 La GHI reste indépendante
La GHI ne lit ni rôles ni styles. Le moteur de styles peut seulement fournir des **drapeaux de métadonnées** sur les événements (ex. `pitchLock:"kickRoot"` pour une couche `low-foundation`, `pitchEditable` pour une 303) que la GHI respecte **si** le contrat d'événements le prévoit (dans le workbench dev.4, les champs inconnus sont préservés par le filtre : test de contrat de la PR #12, expérimental). Le comportement actuel de la GHI (hauteur `note`/`prev` de `acid`/`lead` uniquement) n'est pas modifié par cette proposition.

### 5.8 Communication sans dépendance
Trois canaux typés : **événements** (§6.2), **demandes de contrôle** (§5.4c) et **rapports** (`RelationReport`, `MixReport`). Aucun module n'importe un autre ; l'assemblage est fait par un orchestrateur mince sans règle musicale. Compatibilité : une couche produit/consomme des lots conformes au schéma `higts.event-batch` du contrat V1.

---
## 6. Modèle de données proposé (v0.1)

### 6.1 Temps
- Horloge musicale entière **PPQ 480** (aligné sur le contrat V1) ; pas de secondes dans les générateurs.
- Position absolue `tick` (entier). Un pas de grille de double croche = 120 ticks ; triolet de croche = 160 ; triolet de double croche = 80.
- `offsetTicks` : micro-décalage signé **explicite**, distinct du `swing` (modèle de groove) et de l'`humanize` (aléa) pour rester reproductibles.
- Conversion depuis le moteur historique (16 pas/mesure) : mapping `legacyStep → tick = step × 120`, **à confirmer** contre le code exact avant implémentation (comme exigé par le contrat V1).

### 6.2 Événement
```js
NoteEvent {
  eventId,                // stable : layerId + clipId + tick + index
  layerId, clipId, tick, offsetTicks=0, durTicks,
  pitch: { midi } | { degree, octave } | { relativeTo: "kickRoot", semis },
  vel, accent=false,
  articulation: { mode: "gate"|"legato"|"tie", slideTo?: midi },
  prob=1,                 // probabilité de déclenchement, tirée avec la graine
  origin: "pattern"|"relation"|"manual",
  provenance?: { relationId, sourceEventId, depth },   // obligatoire si origin = "relation"
  tags: [], ext: {}       // champs inconnus préservés
}
```
`origin:"manual"` = événement édité à la main (improvisation) : il est **conservé à la régénération** d'un clip [H, à valider §7]. Les champs de provenance sont requis pour tout dérivé (§5.4b).

### 6.3 Couche, rôle, famille d'instrument et type de motif [R]
```js
Layer { layerId, instrumentRef, roles: [string], priority, band:{lowHz,highHz}?, pitchPolicy? }
InstrumentRef { id, family: "kick"|"bass"|"sub"|"acid303"|string, params }
PatternClip { ..., motifType: "rolling"|"offbeat"|"acid-step"|string }
```
Trois notions **distinctes**, qui ne se confondent plus :
- **`roles`** = *fonction* de la couche, ensemble **ouvert** de chaînes décrivant ce qu'elle fait : `kick`, `kick-support` (renforce/complète le kick), `low-foundation` (sub, pédale, fondation grave), `low-independent` (voix grave indépendante), `independent-line` (ligne mélodique indépendante), `percussion`… Aucune énumération fermée, aucun nombre de couches fixe ; plusieurs couches peuvent partager un rôle.
- **`InstrumentRef.family`** = *famille sonore* (ex. `acid303`). Une 303 peut avoir le rôle `low-foundation` **ou** `independent-line` (D1).
- **`PatternClip.motifType`** = *organisation* jouée (« rolling », « offbeat », « acid-step »). Un type de motif n'est **jamais** un rôle : l'ancien rôle `bass-line` de la V0 est supprimé.

### 6.4 Motif
```js
PatternClip { clipId, layerId, lengthTicks, loop, motifType,
  generator:{ type, params, seed }, events: NoteEvent[], evolution? }
```
### 6.5 Relation
```js
Relation { id, type, kind: "modify"|"move"|"mask"|"derive"|"request",
  source:{layerId|role}, target:{layerId|role},
  params, scope:{fromBar,toBar}?, priority, enabled }
ControlRequest { type: "duck"|"split"|"drive"|string, sourceRef, targetRef, params }
```
Paramètres principaux : `alternate{marginTicks}`, `gate{minGapTicks, untilNextKick}`, `derive{targetLayerId, offsetTicks, durRule, pitchSource, maxPerSource=1}`, `duck{depthDb, attackMs, releaseMs, curve}`, `split{crossoverHz, ownerBelow}`, `drive{busId, amount}`. Une `ControlRequest` n'a **aucun effet** tant que le routage (E) ne l'a pas acceptée (§5.4c).

### 6.6 Style et mélange
```js
StyleProfile { id, version, extends?: id, labels: [string],        // ex. labels:["psygressive"] = métadonnée sans effet
  evidence:[sourceId], evidenceLevel: "weak"|"partial"|"sourced",
  tempo:{ policy:"free", hints:[{min,max,source}], curves?:[...] },
  decisions:{ name:{ kind:"categorical"|"continuous"|"invariant"|"structural",
                     dist?, range?, incompatibleWith?, mutuallyExclusiveWith?, defined:true|false } },
  layerTemplates:[...], relationTemplates:[...], evolution:[...] }
StyleMix { influences:[{ profileId, weight }], tau=0.5, seed,
           userDecisions:{}, overrides:{} }
MixReport { decisions:[{ name, perStyle:[{profileId,weight,value|absent}], rule, resolved, source:"mix"|"user"|"default" }] }
```
Les poids sont normalisés (somme = 1). Un profil référence ses **sources et son niveau de preuve** (Mental Tribe, Forest, Progressive Psytrance, Progressive Trance : `weak`). Un profil `psygressive` **n'existe pas** (§4.8).

### 6.7 Exemple (deux basses, deux 303)
```json
{ "layers":[
  {"layerId":"K","instrumentRef":{"id":"kick.main","family":"kick"},"roles":["kick"]},
  {"layerId":"B1","instrumentRef":{"id":"bass.sine","family":"sub"},"roles":["kick-support","low-foundation"],"pitchPolicy":{"relativeTo":"kickRoot"}},
  {"layerId":"B2","instrumentRef":{"id":"bass.saw-pluck","family":"bass"},"roles":["low-independent"]},
  {"layerId":"A1","instrumentRef":{"id":"acid.303","family":"acid303"},"roles":["independent-line"]},
  {"layerId":"A2","instrumentRef":{"id":"acid.303","family":"acid303"},"roles":["low-foundation"]}],
 "relations":[
  {"id":"r1","type":"reinforce","kind":"derive","source":{"layerId":"K"},"target":{"layerId":"B1"},
   "params":{"offsetTicks":0,"durRule":"untilNextKickMinus","pitchSource":"kickRoot","maxPerSource":1},"priority":10,"enabled":true},
  {"id":"r2","type":"alternate","kind":"mask","source":{"layerId":"K"},"target":{"layerId":"B2"},"params":{"marginTicks":120},"priority":8,"enabled":true},
  {"id":"r3","type":"duck","kind":"request","source":{"layerId":"K"},"target":{"role":"low-independent"},"params":{"depthDb":-9,"releaseMs":120},"priority":5,"enabled":true},
  {"id":"r4","type":"split","kind":"request","source":{"layerId":"K"},"target":{"layerId":"B2"},"params":{"crossoverHz":120,"ownerBelow":"K"},"priority":4,"enabled":true}],
 "styleMix":{"influences":[{"profileId":"mental-tribe","weight":0.60},
   {"profileId":"darkpsy","weight":0.25},{"profileId":"acidcore","weight":0.15}],"tau":0.5,"seed":303,
   "userDecisions":{"bassFunction":{"dist":[0.5,0.1,0.2,0.2]}}}}
```
Ici A1 (303 indépendante) et A2 (303 en fondation grave) illustrent qu'une même famille instrumentale tient deux fonctions. Valeurs `depthDb`, `crossoverHz`, `releaseMs`, `dist` **illustratives**.

---
## 7. Questions ouvertes pour Nano (état après relecture)
Résolues par la relecture [R] (à confirmer si besoin) : Psytrance = famille ; pas de BPM universel pour Mental Tribe et Acidcore ; relations créatrices d'événements autorisées sous conditions ; Psygressive en attente.
Restent à trancher :
1. **Mental Tribe** : quelles **organisations de basse** exposer (soutien, ligne indépendante, combinaison, autres) ? sens concret de « mental » et d'« entropie » dans les comportements ?
2. **Psygressive** : définition à valider avant tout profil.
3. **Adaptation au tempo** : avertissements seulement, ou limites dures pour certaines fonctions (ex. rolling à très haut tempo) ?
4. **Édition manuelle** : un événement `manual` survit-il à la régénération (proposition : oui) ?
5. **Dérivés** : `maxPerSource` par défaut (1) ; une même source peut-elle alimenter plusieurs couches cibles ?
6. **Mélange** : valeur de `τ` ; granularité du tirage (phrase, section, mesure) ; plafond de couches simultanées.
7. **Progressive Trance** : profil distinct de la progressive psytrance — confirmé ?
8. **Profils à preuve faible** (Forest, Progressive Psytrance, Progressive Trance, Mental Tribe) : lesquels approfondir en premier ?
9. **Corpus d'écoute** : quels morceaux (§8.1) ? Matériel de référence pour les caractères de basse ?

## 8. Limites et validations nécessaires
- **Fiches « à approfondir » [R]** : les fiches restent adossées à des sources secondaires ; **elles ne peuvent pas être approfondies honnêtement sans écoute et analyse de morceaux**. Les mentions [G]/[H] restent des hypothèses, pas des faits vérifiés.
- Aucune écoute, aucune analyse audio, aucune mesure de spectre, aucun test dans le code : la spécification est une **proposition**.
- Aucune interface de code existante n'a été confrontée (mapping legacy `t`, `id`, `ch`, `vel`, `dur`, `acc`, `prev`, `slideIn` à confirmer avant implémentation).
- Le classement RÈGLE/TENDANCE/EXCEPTION est un jugement, non sourcé.
- Les chiffres d'exemple (§5.5a, §6.7) sont illustratifs ; les règles R1–R7 et 5.5a sont des **propositions** non testées.
- Développement **non autorisé** à ce stade [R].

### 8.1 Protocole de validation musicale proposé (non exécuté) [R]
Pour chaque morceau choisi par Nano (Mental Tribe, Acidcore, chaque profil de psytrance) : relever le BPM ; la grille des attaques du kick et de la basse (en ticks) ; la fonction de basse observée (F1–F10) ; la longueur des notes de basse relativement au kick ; la profondeur de ducking estimée ; le point de croisement kick/basse estimé ; la présence et le rôle d'une 303. Consigner dans un tableau avec l'étiquette **[A]** (analysé) et les incertitudes ; confronter ensuite chaque règle de fiche. **Rien de tel n'a été fait à ce jour.**

### 8.2 Changements V0.1 → V0.1.1 (correctif documentaire limité)
| Sujet | V0.1 | V0.1.1 |
|---|---|---|
| Relation `fuse` | « hauteur liée à la fondamentale du kick » (ambigu face à §5.4a) | liaison de hauteur limitée aux événements dérivés et à la `pitchPolicy` de couche ; aucune réécriture d'un événement d'origine |
| Exemples numériques | chiffres présents sans détail | §8.3 : tous recalculés et détaillés ; **aucun chiffre modifié** |

### 8.2b Changements V0 → V0.1
| Sujet | V0 | V0.1 |
|---|---|---|
| Mental Tribe | profil « provisoire » dérivé de sources voisines | identité propre, basse configurable, sans recette par défaut |
| Psygressive | profil hybride provisoire | métadonnée uniquement |
| Psytrance | famille avec Full-On comme référence | famille + 5 profils distincts, héritage `extends` |
| Acidcore | tempo « ≥150 à valider » | pas de tempo unique ; coexistence basse de soutien + 303 en invariant de conception |
| Relations | `reinforce` crée des événements (non formalisé) | règles R1–R7, provenance, anti-récursion |
| Rôles | `bass-line` dans les rôles | rôles = fonctions ; `family` et `motifType` séparés |
| Mélange | règles générales | règles 5.5a, `MixReport`, `userDecisions` |
| Signaux vs routage | signaux de contrôle | `ControlRequest` + système de routage (E) |
| Tempo | plages | adaptation au tempo (§5.6) |

### 8.3 Vérification des exemples numériques (V0.1.1)
Recalcul en fractions exactes (script Python `fractions.Fraction`, session du 24/12) :
| Exemple | Calcul | Résultat |
|---|---|---|
| §5.5a, variante avec distribution fixée pour Mental Tribe, kick-tail | 0,6×0,5 + 0,25×0,1 + 0,15×0,6 = 0,30 + 0,025 + 0,09 | **0,415** |
| idem, rolling | 0,6×0,1 + 0,25×0,6 + 0,15×0 = 0,06 + 0,15 | **0,21** |
| idem, offbeat | 0,6×0,2 + 0,25×0,1 + 0,15×0,1 = 0,12 + 0,025 + 0,015 | **0,16** |
| idem, pedal | 0,6×0,2 + 0,25×0,2 + 0,15×0,3 = 0,12 + 0,05 + 0,045 | **0,215** |
| somme | 0,415 + 0,21 + 0,16 + 0,215 | **1** |
| §5.5a, paramètre absent (renormalisation) | poids 25/40 = 5/8 et 15/40 = 3/8 ; kick-tail 0,625×0,1 + 0,375×0,6 | **0,2875** ; autres : 0,375 ; 0,1 ; 0,2375 ; somme **1** |
| §5.6, durée d'une double croche | 15000 / BPM | 115,38 ms (130) ; 100 ms (150) ; 83,33 ms (180) |
| §3.2, ticks à PPQ 480 | 480/4 ; 480/3 ; 480/6 ; 480/8 | 120 ; 160 ; 80 ; 60 |

**Note sur une correction proposée en relecture** : la valeur « 0,4525 » pour le premier coefficient ne résulte pas de ce calcul (0,3 + 0,025 + 0,09 = 0,415) et ferait une somme de 1,0375 ≠ 1 ; le chiffre **0,415** est donc conservé.

## 9. Sources consultées
- [S1] Wikipedia, [Psychedelic trance](https://en.wikipedia.org/wiki/Psychedelic_trance)
- [S2] Wikipedia, [Acid techno](https://en.wikipedia.org/wiki/Acid_techno)
- [S3] Wikipedia, [Hardcore (electronic dance music genre)](https://en.wikipedia.org/wiki/Hardcore_(electronic_dance_music_genre))
- [S4] Wikipedia, [Free tekno](https://en.wikipedia.org/wiki/Free_tekno)
- [S5] Page « Hardtek / free tekno / tribe » ([miroir Wikipedia](https://wiki.riteme.site/wiki/Hardtek))
- [S6] Bonedo, [Psytrance produzieren Workshop #1: Kick, Bass, Percussion](https://www.bonedo.de/artikel/psytrance-produzieren-workshop-1-kick-bass-percussion/)
- [S7] tipworld, [Psytrance BPM Explained](https://tipworld.co.uk/psytrance-bpm)
- [S8] [Psytrance Guide](https://psytranceguide.com)
- [S9] 12edit, [A brief history of Acid Techno](https://blog.12edit.com/acid-techno)
- [S10] EDMProd, [What is hard techno](https://www.edmprod.com/what-is-hard-techno/)
- [S11] last.fm, [darkpsy](https://last.fm/tag/darkpsy/wiki)
- [S12] PsyFYI, [Ultimate Psytrance Guide](https://psyfyi.com/blogs/magazine/ultimate-psytrance-guide-genres-origins)
- [S13] Psynews forum, [The ins and outs of psytrance bassline](https://psynews.org/forums/topic/72935-the-ins-and-outs-of-psytrance-bassline) (forum)
- [S14] DoubleBlind, [What is progressive psytrance?](https://doubleblindmag.com/what-is-progressive-psytrance/)
- [S15] MusicRadar, [Beat programming: get your kick and bass working together](https://www.musicradar.com/how-to/how-to-program-drums-and-bass-to-work-well-together)
- [S16] MusicRadar, [How to make a trance bass sound](https://www.musicradar.com/tuition/tech/how-to-make-a-trance-bass-sound-263010)
- [S17] Attack Magazine, [Sculpting warehouse-style rolling techno basslines](https://www.attackmagazine.com/?p=85913)
- [S18] KVR forum, [How do I make fullon/goa/psy bass sounds?](https://www.kvraudio.com/forum/viewtopic.php?p=3272796) (forum)
- [S19] MusicRadar, [The producer's guide to the Roland TB-303](https://www.musicradar.com/news/producers-guide-roland-tb-303) ; Roland, [Beyond acid](https://articles.roland.com/beyond-acid-pushing-the-tb-303-into-new-sonic-territory/)
- [S20] Mixmag, [The A-Z of Acid](https://mixmag.net/feature/the-a-z-of-acid)
- [S21] MusicRadar, [Creating a trance-style rolling bassline](https://musicradar.com/tuition/tech/creating-a-trance-style-rolling-bassline-606885)
- [R] Relecture de la PR #15 (texte transmis dans la session du 24/12, auteur non précisé) : décisions D1–D10 (§ en-tête).
