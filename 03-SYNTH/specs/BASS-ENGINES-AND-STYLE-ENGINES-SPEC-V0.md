# Moteurs de basse, relations kick/basse et moteurs stylistiques — cahier des charges V0

**Statut : PROPOSITION DOCUMENTAIRE à examiner et valider par Nano avant tout développement.**
Aucun code, aucun comportement runtime, aucun moteur audio, aucun prototype n'est modifié, remplacé ou archivé par ce document.
**Date :** 2026-12-24 · **Base :** `main` @ `69ef215` · **Auteur :** Claude (session de conception)
**Documents liés :** [Architecture contracts V1](../../00-START-HERE/ARCHITECTURE-CONTRACTS-V1.md) · [SYNTH README](../README.md) · [CORE README](../../01-CORE/README.md) · [HI-GTS README](../../02-HI-GTS/README.md)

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

### 2.3 Conflits, lacunes et décisions de prudence

1. **Tempos de darkpsy/forest contradictoires entre sources** (de 140 à 175+). Le cahier des charges ne fige **aucun BPM par style** : le tempo est une plage paramétrable avec provenance, jamais une vérité.
2. **« Psygressive »** : une source le cite comme **autre nom de la psytrance progressive** [S14] ; trois autres sources de genres n'en parlent pas [S7][S8][S12]. La définition courante d'un hybride progressif/sombre n'est **pas confirmée ici**. → Profil **provisoire**, paramétré comme un hybride réglable, **à définir par Nano** (§7).
3. **« Mental Tribe »** : aucune source documentaire trouvée. Seuls existent le vocabulaire de Nano (« Mental-acid-Tekno/Tribe-core », transe, improvisation, machines analogiques) [N] et les descriptions de la tribe tek/tribecore [S5]. → Profil construit sur [N]+[S5], **à valider par Nano**.
4. **Acidcore** : définition sourcée très mince [S3][S5] ; BPM, rôle de la basse et du 303 relèvent surtout de [G]/[N].
5. **Progressive Trance** (hors psytrance) : pas de source de genre exploitable ; seules des techniques de basse trance générales [P S15][P S16]. Distincte de la *progressive psytrance* [S7] dans ce document.
6. **« Psytrance »** de la liste de mission est traité comme la **famille**, avec le **full-on** comme profil de référence pour la basse [S6][S8] ; à confirmer.
7. **Basse « kick bassline »** (tribe) : la phrase source est ambiguë [S5] ; elle peut désigner un kick joué avec une ligne de basse simple ou une combinaison kick+basse. Non tranché.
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
| F10 | `acid-lead` | La 303 comme ligne indépendante qui résonne au-dessus | [N] |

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
- **Identité** : issu de l'acid tekno, plus rapide, kicks distordus [S5] ; lien avec l'acid-breakbeat de Spiral Tribe [S3]. Tempo non sourcé [G : zone ≥ 150, à valider].
- **Kick** : distordu, dominant [S5] (RÈGLE).
- **Basse (fonctions)** : F3 (kick-drive) et F1 plausibles [G/H] ; **la basse ne remplace pas la 303** : coexistence basse de soutien + 303 indépendante [N] (RÈGLE selon Nano).
- **Bassline** : 303 qui « résonne indépendamment » [N] ; plusieurs lignes possibles [N].
- **Rythme** : 4×4 ou breakbeat selon le sous-courant [S3] (EXCEPTION/TENDANCE à distinguer) ; subdivisions rapides [G].
- **Relations** : fusion kick/basse par distorsion commune [G/H] ; 303 laissée libre dans le médium [N].
- **Synthèse/traitement** : saturation forte sur le kick [S5] ; 303 distordue [S9][S19].
- **Variations** : alternance 4×4 / breaks [S3] ; modulations de filtre en direct [G].
- **Commun** : acid techno (303), hardtek (kick martelant) [S4][S5].
- **Propre** : kick distordu + 303 en couches indépendantes, vitesse supérieure à l'acid techno [S5][N].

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

### 4.4 Mental Tribe *(profil provisoire, preuve faible)*
- **Identité** : vocabulaire de Nano : hypnose, transe, improvisation, machines analogiques, « Mental-acid-Tekno/Tribe-core » [N] ; tribe tek/tribecore documentés [S5].
- **Kick** : « simple, dur » [S5] ; plus rapide et plus dur en tribecore [S5].
- **Basse (fonctions)** : « kick bassline » simple [S5, ambigu §2.3-7] ; F1/F2 [G/H] ; **éventuelle 303 indépendante** (acid) [N].
- **Bassline** : motifs simples, évolutions longues [N][S5].
- **Rythme** : motifs rythmiques simples par-dessus [S5] ; accidents créatifs acceptés [N].
- **Relations** : kick/basse très liés [S5][G/H] ; machines synchronisées [N].
- **Synthèse/traitement** : hardware analogique (RS7000, 303-like, etc.) [N] ; saturation/overdrive/delay [N].
- **Variations** : longues évolutions, improvisation [N].
- **Commun** : hardtek, acid tekno, acidcore [N][S5].
- **Propre** : **état mental/transe** et improvisation machine ; erreurs conservées [N].
- **À valider par Nano** : définition exacte, BPM, rôle des basses.

### 4.5 Psytrance (famille ; profil de référence = full-on)
- **Identité** : 125–150 selon source ; full-on ≈138–148 [S1][S7][S8].
- **Kick** : noire à chaque temps ; ≤ une croche ; sinus à sweep de hauteur rapide dans le moderne [P S6] (RÈGLE).
- **Basse (fonctions)** : F5 *rolling* « 3 notes de double croche après chaque kick » [P S6] (RÈGLE de production) ; F6 *moving* sur plusieurs octaves en full-on [S8] ; variantes F4 (contretemps), F8 (triolets/swing) [P S6] ; « KBBB » « machine-gun » [F S13].
- **Bassline** : séparée de la fonction : peut être une note unique répétée, ou sauter d'octave [S8][F S13] (TENDANCE).
- **Rythme** : grille de doubles croches ; décalages de quelques ticks hors grille parfois utiles [F S18] (EXCEPTION).
- **Relations** : pas de chevauchement kick/attaque basse [P S6][F S18] ; sidechain par kick [F S13] ; éviter l'annulation de phase [P S6] ; premier son de basse après un kick atténué (« rolling ») [P S6].
- **Synthèse/traitement** : scie → passe-bas, enveloppe de filtre fermée en quelques ms (pluck) [P S6] ; scie, enveloppes d'amplitude plein sustain, décroissance de filtre ≈100 ms à 145 BPM [F S18].
- **Variations** : variation de longueurs de notes sur la grille [F S13] ; vélocité en lieu du sidechain [F S13].
- **Commun** : progressive/dark (même famille), trance 4×4 (basse en couches) [P S16].
- **Propre** : basse « martelante » constante [S1].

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

### 4.8 Psygressive *(profil provisoire ; définition non confirmée)*
- **Identité** : source : « psygressive » = autre nom de la progressive psytrance [S14] ; autre usage (hybride progressif/sombre) **non confirmé** ici. → **Profil hybride paramétrable** (voir §7, Q2).
- **Kick** : intermédiaire entre progressive (doux, 132–138 [S7]) et dark (distordu [S7]) [H].
- **Basse (fonctions)** : F5 rolling [S7 prog] avec F3 distordu [S7 dark] selon curseur [H].
- **Bassline, rythme, relations, synthèse, variations** : héritées par **pondération** des profils Progressive psytrance et Darkpsy, pas définies en propre [H].
- **Propre** : à fixer par Nano.

---

## 5. Architecture proposée

### 5.1 Principe
Quatre responsabilités, quatre couches, communication **par données** uniquement :

```
 StyleMix (D) ── choisit ──▶ PatternGenerators (B) ── produisent ──▶ PatternClips (événements, sans son)
     │                                                                   │
     └── instancie ──▶ Relations (C) ◀── lit les clips et les rôles ─────┘
                           │
                           ▼  (événements ajustés + signaux de contrôle)
                    Event batch final ──▶ [filtre GHI optionnel, pitch] ──▶ Instruments (A)
```

Règles de dépendance (une couche ne connaît que **les types de données** des autres) :

| Couche | Peut dépendre de | Ne doit jamais dépendre de |
|---|---|---|
| A Instruments | schéma d'événements et de signaux de contrôle | générateurs, relations, styles, GHI |
| B Générateurs | schéma d'événements, contexte musical (tempo, grille, graine) | instruments, styles, relations, GHI |
| C Relations | clips, rôles, schéma d'événements/signaux | instruments concrets, styles, GHI |
| D Styles | catalogue de générateurs/relations/instruments **par identifiant** | implémentation d'une autre couche |
| GHI | lot d'événements, contexte injecté ; drapeaux d'éligibilité | rôles, styles, relations, instruments |

### 5.2 A — Moteurs instrumentaux
Rôle : produire le son et ses caractéristiques propres. Ils reçoivent des événements, des paramètres (en unités réelles) et des **signaux de contrôle** (ex. courbe de ducking), et ignorent d'où ils viennent.
Liste initiale (extensible, aucun nombre de couches imposé [N]) : `KickEngine`, `BassEngine` (plusieurs **caractères** possibles : sinus pur, scie filtrée « pluck » [P S6], couches sub+milieu [P S16], saturée), `SubBassEngine` ou couche sub dédiée (queue de kick tonale [P S17]), `AcidEngine` (modèle 303 : 1 oscillateur scie/carré, filtre diode, accent/slide [S19]).
Interface minimale (proposée) : `{ id, kind, params, capabilities, accepts: ['note','control'], render }`. Aucune méthode ne reçoit un nom de style.

### 5.3 B — Générateurs de motifs
Rôle : déterminer notes, positions, durées, accents, subdivisions, motifs répétitifs ou évolutifs, variations et probabilités [N].
Fonctions pures `(params, contexte, graine) → PatternClip`, déterministes. Un générateur **ne choisit ni l'instrument ni le style**. Familles proposées : `grid` (pas actifs), `ratchet/roll` (répétitions), `euclidean`, `probabilistic`, `acid-step` (16 pas, accent/slide/octave [S19]), `evolving` (règles d'évolution par mesure).
Un clip porte son générateur et sa graine pour être **regénérable** ; il peut aussi être édité à la main (improvisation hardware [N]).

### 5.4 C — Moteur de relations (kick/basse et plus)
Rôle : comprendre et appliquer les interactions entre couches. Il lit des clips + rôles et produit un **plan de relations** : (a) ajustements d'événements (masquer, raccourcir, décaler, accentuer), (b) signaux de contrôle (ducking, répartition fréquentielle, bus de distorsion). Il ne produit pas de son.

| Relation | Effet sur événements | Signal de contrôle | Source |
|---|---|---|---|
| `overlay` (superposition) | aucun ; couches simultanées | alignement de phase/hauteur | [P S6] |
| `alternate` (alternance) | masque la couche B aux ticks de A (± marge) | — | [P S17] (1ʳᵉ double croche vide) |
| `complement` (complément) | place B dans les trous de A | — | [P S15 musicradar] |
| `reinforce` (renforcement) | duplique le rythme du kick sur une couche sub (origine = relation) | — | [G] |
| `fuse` (fusion) | hauteur liée à la fondamentale du kick | bus/envoi communs | [P S6 phase], [P S17] |
| `drive` (distorsion) | — | affecte un bus de saturation partagé | [S3][S4] |
| `duck` (ducking/sidechain) | — | courbe profondeur/release depuis le kick | [P S17][F S13][P S16] |
| `split` (répartition fréquentielle) | — | croisements : qui possède quelle bande | [P S17] |
| `gate` (articulation/durée) | durée de B = jusqu'au prochain kick − marge ; interdit le chevauchement | — | [P S6][F S18] |

Une relation = **règle déclarative + paramètres + portée (mesures) + priorité**. Les conflits sont résolus par priorité, jamais par ordre d'exécution implicite.

### 5.5 D — Moteurs stylistiques
Rôle : orchestrer instruments, générateurs et relations selon une identité. Un style est **donnée + règles**, pas du code propre à un instrument.

**Mélange pondéré (ex. 60 % Mental Tribe, 25 % Darkpsy, 15 % Acidcore).** Les poids pilotent les **décisions de composition**, pas les sons/presets. Chaque style déclare des **points de décision** :
- *catégoriels* (ex. fonction de basse) : distribution par style → **mélange de distributions** `p(x) = Σ wᵢ·pᵢ(x)`, tirage déterministe (graine) **par phrase ou section**, pas par note, pour garder la cohérence musicale ;
- *continus* (densité, longueur de gate, swing, profondeur de ducking) : **moyenne pondérée** bornée par les contraintes de sécurité ;
- *invariants* (ex. « kick à chaque noire ») : maintenu comme invariant si `Σ wᵢ(styles qui l'imposent) ≥ τ` (défaut 0,5, réglable), sinon dégradé en tendance de probabilité égale à cette somme ;
- *structurels* (rôle des couches présentes) : le style de poids dominant fixe le squelette, les autres ajoutent des couches/relations avec une probabilité proportionnelle à leur poids.

Exemple **illustratif** (valeurs inventées pour montrer le calcul, **pas issues de sources**) : décision `bassFunction` ∈ {kick-tail, rolling, offbeat, pedal}. Mental Tribe (0,6) = (0,5 ; 0,1 ; 0,2 ; 0,2), Darkpsy (0,25) = (0,1 ; 0,6 ; 0,1 ; 0,2), Acidcore (0,15) = (0,6 ; 0 ; 0,1 ; 0,3). Mélange = (0,415 ; 0,21 ; 0,16 ; 0,215), somme = 1.

Un moteur stylistique n'importe aucun instrument ni générateur : il référence des **identifiants** et peut piloter **plusieurs instruments simultanément** [N].

### 5.6 La GHI reste indépendante
La GHI ne lit ni rôles ni styles. Le moteur de styles peut seulement fournir des **drapeaux de métadonnées** sur les événements (ex. `pitchLock: "kickRoot"` pour un sub, `pitchEditable` pour une 303) que la GHI respecte **si** le contrat d'événements le prévoit (dans le workbench dev.4, les champs inconnus sont préservés par le filtre : test de contrat de la PR #12, expérimental). Le comportement actuel de la GHI (hauteur `note`/`prev` de `acid`/`lead` uniquement) n'est pas modifié par cette proposition.

### 5.7 Communication sans dépendance
Deux canaux typés : **événements** (§6.2) et **signaux de contrôle** (courbes/paramètres horodatés, ex. ducking). Aucun module n'importe un autre ; l'assemblage est fait par un orchestrateur mince qui ne contient pas de règles musicales. Compatibilité : une couche produit/consomme des lots conformes au schéma `higts.event-batch` du contrat V1.

---

## 6. Modèle de données proposé (v0)

### 6.1 Temps
- Horloge musicale entière **PPQ 480** (aligné sur le contrat V1) ; pas de secondes dans les générateurs.
- Position absolue `tick` (entier). Un pas de grille de double croche = 120 ticks ; triolet de croche = 160 ; triolet de double croche = 80.
- `offsetTicks` : micro-décalage signé **explicite**, distinct du `swing` (modèle de groove) et de l'`humanize` (aléa) pour rester reproductibles.
- Conversion depuis le moteur historique (16 pas/mesure) : mapping `legacyStep → tick = step × 120`, **à confirmer** contre le code exact avant implémentation (comme exigé par le contrat V1).

### 6.2 Événement
```js
NoteEvent {
  layerId, tick, offsetTicks=0, durTicks,
  pitch: { midi } | { degree, octave } | { relativeTo: "kickRoot", semis },
  vel, accent=false,
  articulation: { mode: "gate"|"legato"|"tie", slideTo?: midi },
  prob=1,              // probabilité de déclenchement, tirée avec la graine
  origin: "pattern"|"relation",
  tags: [], ext: {}    // champs inconnus préservés
}
```
### 6.3 Couche et rôle
```js
Layer { layerId, instrumentRef, roles: [string], priority, band:{lowHz,highHz}?, pitchPolicy? }
```
`roles` est un **ensemble ouvert** de chaînes (ex. `kick`, `bass-support`, `sub`, `bass-line`, `acid-line`) ; aucune énumération fermée, aucun nombre fixe de couches [N]. Plusieurs couches peuvent porter le même rôle (deux basslines indépendantes, deux 303).

### 6.4 Motif
```js
PatternClip { clipId, layerId, lengthTicks, loop,
  generator:{ type, params, seed }, events: NoteEvent[], evolution? }
```
### 6.5 Relation
```js
Relation { id, type, source:{layerId|role}, target:{layerId|role},
  params, scope:{fromBar,toBar}?, priority, enabled }
```
Paramètres principaux : `alternate{marginTicks}`, `gate{minGapTicks, untilNextKick}`, `duck{depthDb, attackMs, releaseMs, curve}`, `split{crossoverHz, ownerBelow}`, `drive{busId, amount}`, `reinforce{pitchSource}`.

### 6.6 Style et mélange
```js
StyleProfile { id, version, evidence:[sourceId], tempo:{min,max,typical,source},
  decisions:{ name:{ kind:"categorical"|"continuous"|"invariant", ... } },
  layerTemplates:[...], relationTemplates:[...], evolution:[...] }
StyleMix { influences:[{ profileId, weight }], tau=0.5, seed, overrides:{} }
```
Les poids sont normalisés (somme = 1). Chaque profil référence ses **sources et niveau de preuve** : un profil à preuve faible (Mental Tribe, Psygressive) est étiqueté ainsi dans les données.

### 6.7 Exemple (deux basses, deux 303)
```json
{ "layers":[
  {"layerId":"K","instrumentRef":"kick.main","roles":["kick"]},
  {"layerId":"B1","instrumentRef":"bass.sine","roles":["bass-support","sub"],"pitchPolicy":{"relativeTo":"kickRoot"}},
  {"layerId":"B2","instrumentRef":"bass.saw-pluck","roles":["bass-line"]},
  {"layerId":"A1","instrumentRef":"acid.303","roles":["acid-line"]},
  {"layerId":"A2","instrumentRef":"acid.303","roles":["acid-line"]}],
 "relations":[
  {"id":"r1","type":"reinforce","source":{"layerId":"K"},"target":{"layerId":"B1"},"priority":10},
  {"id":"r2","type":"alternate","source":{"layerId":"K"},"target":{"layerId":"B2"},"params":{"marginTicks":120},"priority":8},
  {"id":"r3","type":"duck","source":{"layerId":"K"},"target":{"role":"bass-line"},"params":{"depthDb":-9,"releaseMs":120},"priority":5},
  {"id":"r4","type":"split","source":{"layerId":"K"},"target":{"layerId":"B2"},"params":{"crossoverHz":120,"ownerBelow":"K"},"priority":4}],
 "styleMix":{"influences":[{"profileId":"mental-tribe","weight":0.60},
   {"profileId":"darkpsy","weight":0.25},{"profileId":"acidcore","weight":0.15}],"tau":0.5,"seed":303}}
```
(Les valeurs `depthDb`, `crossoverHz`, `releaseMs` sont **illustratives**.)

---

## 7. Questions ouvertes pour Nano (à trancher avant tout développement)
1. **Mental Tribe** : définition, tempo, rôle de la basse, place de la 303 ? (preuve documentaire insuffisante.)
2. **Psygressive** : hybride progressif↔sombre, ou simple synonyme de progressive psytrance [S14] ?
3. **Psytrance** de la liste : famille générique, ou *full-on* comme référence ?
4. **Progressive Trance** : profil distinct de la progressive psytrance — confirmé ?
5. **Acidcore** : tempo cible et basse de soutien (F1/F3) ; 4×4 seul ou breaks inclus [S3] ?
6. Morceaux de référence personnels à analyser à l'oreille (aucun n'a été écouté).
7. Matériel de référence pour les caractères de basse (MB33, Sub Phatty, etc.) — pour calibrer les moteurs plus tard.
8. Politique de mélange : valeur de `τ`, tirage par phrase vs par mesure, plafond de couches simultanées.
9. Faut-il autoriser une relation à **créer** des événements (`reinforce`) ou seulement à modifier/masquer ?
10. Place de l'improvisation manuelle (édition de clip) par rapport à la génération.

## 8. Limites et validations nécessaires
- Sources en partie secondaires/commerciales ; plusieurs affirmations de genre non sourcées sont marquées [G]/[H] et **ne sont pas des faits vérifiés**.
- Aucune écoute, aucune analyse audio, aucune mesure de spectre, aucun test dans le code : la spécification est une **proposition**.
- Aucune interface de code existante n'a été confrontée (mapping legacy `t`, `id`, `ch`, `vel`, `dur`, `acc`, `prev`, `slideIn` à confirmer).
- Le classement RÈGLE/TENDANCE/EXCEPTION est un jugement, non sourcé.
- Les chiffres d'exemple (§5.5, §6.7) sont illustratifs.
- Prochaine étape possible (**non engagée**) : valider les profils avec Nano, puis définir des tests de propriété (ex. aucune note de basse sur le tick du kick sous `alternate`) et une écoute A/B.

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
