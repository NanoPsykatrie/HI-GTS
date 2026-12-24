# Revue indépendante — validation musicale et relationnelle de la spec V0.1.1

**Statut : audit documentaire indépendant, non normatif, sans modification du runtime.**  
**Base examinée :** `docs/bass-engines-style-spec-2026-12-24` @ `187459a5e37ab2d2d7b119a1740cf3436946e261`.  
**Spec examinée :** `03-SYNTH/specs/BASS-ENGINES-AND-STYLE-ENGINES-SPEC-V0.1.1.md` (blob `cff877d9be0d0b9d3f7dd14770ef5300309e597c`).  
**Périmètre :** texte publié V0.1.1, Architecture Contracts V1 et extrait de session de génération/test transmis le 24 décembre. Le code de Claude (`relations_proto.py`, `gen_patterns.py`, `validate.py`) n'était pas disponible sur une branche distante au moment de cet audit ; ses résultats ne peuvent donc pas être reproduits ni certifiés ici.

## 1. Verdict provisoire

La V0.1.1 est une base de conception utile, mais **la validation montrée dans la session n'est pas encore une validation musicale concluante ni un feu vert d'implémentation**.

Trois niveaux doivent rester séparés :

1. **Vérification mécanique** : calculs de ticks, déterminisme d'un générateur, structure et provenance des événements, export/import MIDI. Ces propriétés peuvent être testées par code.
2. **Différenciation musicale proposée** : motifs, hauteurs, densités, articulations et structures assignés à un style. Les scripts peuvent prouver que deux motifs diffèrent, pas que la différence représente réellement le style.
3. **Validation par écoute/analyse de références** : nécessaire pour confirmer Mental Tribe, Acidcore et les profils psytrance. Elle n'a pas été effectuée dans les éléments transmis.

Le journal Claude contient au moins un **ÉCHEC explicite (test R1)**. La sortie finale de `validate.py` est tronquée ; le nombre final de tests, le résumé, le code de sortie et les fichiers de résultats ne sont pas visibles. Il serait incorrect de présenter cette exécution comme « tous les tests passent ».

## 2. Constatations prioritaires sur le prototype montré

### P0 — R1 : le test d'immuabilité dépasse le texte de la règle

La V0.1.1 définit R1 ainsi : « l'événement source garde son `eventId` ; une dérivation ne le remplace pas » (§5.4b, ligne 299). Elle autorise par ailleurs `modify`, `move`, `shorten` et `mask` (§5.4a, lignes 290–294).

Le test affiché par Claude vérifie une propriété plus large : tous les événements d'origine des couches non masquées seraient strictement identiques après résolution. Ce n'est **pas équivalent** à R1. Un événement ciblé par une relation `modify`, `move` ou `shorten` peut légitimement différer dans le résultat tout en conservant son identité. Et « couche non masquée » ne signifie pas « événement non ciblé par une transformation ».

Il faut décomposer ce test en quatre assertions indépendantes :

- **Identité R1 :** tout événement source conservé dans le résultat garde exactement son `eventId` ; aucun dérivé ne le remplace.
- **Non-mutation de l'entrée :** si le résolveur est conçu comme une fonction pure, l'objet d'entrée et ses sous-objets restent inchangés. Cette propriété doit être ajoutée explicitement au contrat.
- **Transformations autorisées :** seules les propriétés déclarées par une relation activée peuvent changer ; la hauteur d'un événement d'origine reste intouchable conformément au §5.4a.
- **Événements non ciblés :** les événements qui ne sont ni source ni cible d'une transformation restent identiques.

Le résultat « ÉCHEC R1 » doit être conservé comme échec jusqu'à ce qu'un cas minimal indique précisément laquelle de ces quatre propriétés échoue. Ne pas le reclasser automatiquement comme faux positif.

**Point supplémentaire sur l'identifiant stable :** §6.2 propose `eventId` comme combinaison de `layerId + clipId + tick + index`. Or `tick` est précisément une propriété que la relation `move` peut changer. Le contrat doit dire que cet identifiant est **calculé une seule fois à la création de l'événement**, puis stocké et conservé même si son tick change ; il ne doit jamais être recalculé après transformation. Pour les événements dérivés, l'identité doit être nouvelle et déterministe, construite à partir de la clé R4 (relation/source/couche cible) et non en réutilisant l'identifiant source. Le test R1 doit donc inclure un événement déplacé et vérifier que son `eventId` reste identique alors que son `tick` change.

### P0 — R7 : l'ordre des phases n'est pas assez précis

R7 (§5.4b, ligne 305) indique que les relations sont appliquées par priorité et que les dérivations arrivent après les modifications. Le test de Claude constate qu'un `gate` prioritaire ciblant une couche recevant des événements dérivés ne raccourcit pas ces dérivés ; huit notes peuvent donc recouvrir l'attaque du kick suivant.

Ce comportement est cohérent avec une lecture stricte « modifications d'abord, dérivations ensuite », mais peut contredire l'intention musicale si le `gate` doit aussi contraindre le résultat dérivé. Le problème est contractuel : il faut décider si une relation agit sur les seuls événements d'origine ou sur le résultat final.

Deux solutions propres :

- **Solution A — dérivé autonome :** le `derive.durRule` doit calculer directement une durée sûre (par exemple jusqu'au prochain kick moins marge). Dans ce cas, un `gate` ultérieur ne doit pas être attendu sur ces dérivés.
- **Solution B — contrainte finale explicite :** ajouter une phase post-dérivation autorisant certaines relations de contrainte sur les événements résultants. Elles ne peuvent jamais transformer un dérivé en source d'une nouvelle dérivation ; R3 reste absolu.

Le contrat devrait publier une table « phase / types de relation autorisés / événements concernés », puis tester les deux ordres, les priorités égales, et le comportement aux frontières de boucle. Une simple liste triée par priorité ne suffit pas à définir ces dépendances.

### P0 — Les étiquettes de preuve entrent en collision

La spec fixe déjà les significations suivantes (§0, autour des lignes 20–40) :

- `[F]` = opinion de forum ;
- `[N]` = information fournie par Nano ;
- `[S]` = source consultée ;
- `[P]` = source de praticien ;
- `[G]` = connaissance générale non sourcée ;
- `[H]` = hypothèse ;
- `[R]` = décision de relecture.

Dans le script de motifs montré, les mêmes étiquettes sont réutilisées avec d'autres significations : `[F]` = fait documenté et `[N]` = proposition de conception. C'est une collision de provenance, pas un simple détail de présentation. Une personne relisant le dépôt pourrait attribuer une preuve à la mauvaise catégorie.

**Correction obligatoire :** garder les définitions de la spec inchangées, ou adopter un namespace distinct pour le rapport de validation, par exemple `[VAL-DOC]`, `[VAL-OBS]`, `[VAL-HYP]`, `[VAL-DESIGN]`, `[VAL-TEST]`. Ne jamais redéfinir `[F]` ou `[N]` dans un document qui cite la V0.1.1.

### P0 — Les « fonctions » F1–F10 regroupent des dimensions différentes

Le titre §3.1 parle de fonctions de basse, mais la liste juxtapose :
- des relations fonctionnelles au kick : `kick-tail`, `kick-body`, `kick-drive` ;
- des placements/organisations rythmiques : `offbeat`, `rolling`, `triplet/swing` ;
- une organisation de hauteur/mouvement : `moving` ;
- une tenue/traitement : `pedal` ;
- des comportements d'une famille instrumentale : `acid-as-bass`, `acid-lead`.

À côté, §6.3 définit déjà les `roles` de couche (`kick-support`, `low-foundation`, `low-independent`, `independent-line`) et §6.4 les `motifType` (`rolling`, `offbeat`, `acid-step`). Il ne faut pas forcer une correspondance un-à-un entre ces listes : elles ne décrivent pas la même dimension.

**Modèle recommandé :** des champs orthogonaux, avec vocabulaire explicite :
1. `functionalRole` : soutien du kick, fondation grave, ligne grave indépendante, ligne indépendante ;
2. `bassDeployment` : queue de kick, corps/sub, saturation partagée, pédale, etc. ;
3. `rhythmicOrganization` : sur le temps, offbeat, rolling, triplet, swing, syncopé ;
4. `pitchBehavior` : note fixe, mouvement conjoint, sauts d'octave, root-relative ;
5. `instrumentFamily/behavior` : synthèse bass, 303, sample, etc.

Une couche peut combiner plusieurs valeurs dans ces dimensions. C'est le moyen de préserver la distinction fondamentale BASSE ≠ BASSLINE ≠ ACID.

### P0 — Automations et arrangement absents du modèle d'événement

La spec décrit des mouvements de cutoff, résonance, accent, ENV MOD et improvisation/ruptures, mais le §6 ne définit que `NoteEvent`, `PatternClip`, `Relation` et `StyleProfile`. Aucun événement de paramètre n'est défini ; aucune structure d'arrangement ne représente sections, fills, breakdowns ou ruptures.

C'est particulièrement important pour la 303 : le manuel Roland distingue cutoff, resonance, ENV MOD, decay et accent ; les slides relient des notes, ce n'est pas un simple booléen de portamento. Roland documente aussi l'automation de filtre et les séquences de longueur irrégulière. La spec doit donc décider comment représenter ces données sans les cacher dans des chaînes UI ou dans un état mutable de synthé.

Ajouter au minimum des contrats séparés :
- `ParameterAutomationEvent` : `eventId`, `targetInstanceId`, `parameterId` stable, temps/durée, valeur, unité/domaine, interpolation/courbe, priorité/source ;
- `ArrangementSection` ou `PatternRegion` : position, longueur, clip/layers actifs, densités/variations, fills/breaks, transitions ;
- la résolution des conflits entre automation séquenceur, automation DAW, CC MIDI, valeurs de preset et modulation.

La relation d'une ligne de 303 peut rester un `NoteEvent`, tandis que ses mouvements de cutoff/résonance restent des événements de paramètre séparés.

## 3. Autres défauts et points à trancher

| ID | Constat | Risque | Action |
|---|---|---|---|
| G-02 | `slideTo` dans le NoteEvent (§6.2, ligne 362) alors que le contrat CORE V1 décrit `previousNote` et `slideIn` | Mapping incorrect du slide historique vers le futur format | Écrire un adaptateur sémantique explicite ; ne pas remplacer un champ par l'autre par simple renommage |
| G-04 | Rôles, F1–F10 et `motifType` se recouvrent partiellement | Une même donnée peut être encodée de plusieurs façons incompatibles | Séparer les dimensions (voir P0) et publier une table de mapping |
| G-05 | Le `gate` ne touche pas aux dérivés si les dérivations sont strictement postérieures | Queue au-delà du kick suivant ou résultat dépendant de l'ordre des relations | Résoudre R7 ; tester le cas minimal |
| G-06 | `marginTicks=120` : le prototype produit 24 notes en borne stricte contre 9 en borne inclusive | Un événement exactement à la marge peut être masqué ou conservé selon une convention non écrite | Choisir `<` ou `≤`, puis tester `m-1`, `m`, `m+1` et le bouclage |
| G-07 | Collisions d'étiquettes de preuve entre spec et mission | Provenance fausse | Namespace des étiquettes |
| G-08 | Plusieurs motifs psy partagent les mêmes positions de basse ; différences affichées surtout par hauteurs | Les profils peuvent être des variations de pitch plutôt que des grammaires musicales distinctes | Comparer aussi kick, articulation, densité, durée, évolution/arrangement et relations ; documenter ce qui est source ou hypothèse |
| G-09 | `kickRoot` est utilisé mais son propriétaire et sa nature ne sont pas définis | Confusion entre note MIDI de déclenchement du kick, fondamentale acoustique et tonique du morceau | Définir un `MusicalContext` explicite : référence tonale, fréquence fondamentale de kick si connue, source et confiance |
| G-10 | Les événements générés utilisent `idx=0` dans plusieurs helpers visibles | Collision possible d'`eventId` si deux notes d'une même couche/clip tombent au même tick | Test adversarial de deux notes simultanées ; index stable par événement, pas constante |
| G-11 | Les tests MIDI annoncés vérifient surtout début/hauteur/vélocité | Une conversion peut perdre durée, Note Off, articulation ou ordre des événements simultanés tout en passant | Vérifier cardinalité, Note On/Off, durées, égalités temporelles, notes identiques chevauchantes, tempo, canaux et vélocités |
| G-12 | `entropy=0.25` est utilisé comme paramètre d'improvisation, mais sa définition mathématique n'est pas exposée dans l'extrait | Confusion entre entropie informationnelle, taux de mutation et probabilité de changement | Définir la distribution et l'unité ; sinon préférer `variationRate`/`mutationProbability` |

### Note sur `kickRoot`

La spec §5.4a dit correctement que `kickRoot` est une valeur de contexte transmise au générateur de la couche cible ; elle ne doit pas réécrire un NoteEvent de kick. Il faut cependant distinguer au moins trois choses :
- le numéro de note MIDI utilisé pour déclencher un échantillon de kick ;
- la fondamentale acoustique estimée ou configurée du son de kick ;
- la référence tonale choisie pour les couches graves.

Ces valeurs peuvent coïncider, mais ne sont pas interchangeables. Un kick sample ou fortement distordu n'a pas forcément une fondamentale stable. Le contexte doit donc porter la valeur, sa provenance et son niveau de confiance, pas seulement un entier MIDI nommé `kickRoot`.

## 4. Relecture musicale indépendante

### 4.1a Correction importante : « chevauchement kick/basse » recouvre trois phénomènes différents

La V0.1.1 est contradictoire sur ce point. Le tableau §2.2, ligne 77, décrit correctement trois notes de basse après chaque kick, une durée maximale du kick d'une croche, la nécessité de ne pas faire chevaucher la queue d'une note avec l'attaque de la suivante et le contrôle de phase. Mais la ligne 84 ajoute : « pas de recouvrement : le kick doit finir avant la première note de basse », puis §4.5 répète « pas de chevauchement kick/attaque de basse ».

La source de praticien citée par la spec (Bonedo, 10 avril 2024) ne dit pas cela. Elle explique au contraire que la **zone de fusion se situe dans le chevauchement entre la queue du kick et la première double croche de basse**, et qu'il faut gérer leur relation de phase pour éviter les annulations. Elle demande par ailleurs que la queue de chaque note de basse ne chevauche pas l'attaque de la note de basse suivante. Pour l'offbeat, elle décrit une note placée une croche après le kick et durant une croche. La source ne définit donc pas une règle universelle « aucune superposition kick/basse » ; elle distingue la jonction kick → première basse, les notes de basse successives et le placement rythmique. Voir [Bonedo § Kick/Bass et Bass-Arten](https://www.bonedo.de/artikel/psytrance-produzieren-workshop-1-kick-bass-percussion/).

Il faut écrire séparément :

1. **Chevauchement des événements MIDI :** une note de basse peut commencer après l'attaque du kick tandis que la queue audio du kick est encore présente. Ce n'est pas automatiquement une erreur.
2. **Chevauchement acoustique kick-tail / première basse :** peut être intentionnel ; sa qualité dépend de l'accord de fondamentale, phase, enveloppes, spectre, transitoires et mixage. Il faut écouter et mesurer le rendu, pas seulement comparer les durées MIDI.
3. **Queue de basse / attaque de la note de basse suivante :** sur le motif psytrance court décrit par Bonedo, la queue d'une note ne doit pas recouvrir l'attaque de la suivante pour conserver un transitoire distinct.
4. **Queue de basse / attaque du kick suivant :** le prototype peut tester cette contrainte comme règle locale de gate, mais elle doit être formulée comme une relation configurable, pas comme l'absence de tout chevauchement kick/basse.

**Correction demandée à la spec :** retirer ou reformuler la phrase absolue en §2.2 ligne 84 et l'affirmation générale de §4.5. Garder la contrainte de non-chevauchement entre notes de basse successives lorsqu'elle est applicable. Les paramètres `gate`, `untilNextKickMinus` et `marginTicks` doivent préciser s'ils contraignent les événements MIDI, les notes du même layer ou le résultat audio (ce dernier n'est pas calculable par le seul CORE événementiel).

Le test Claude « aucune note gatée/dérivée-jusqu'au-kick ne recouvre l'attaque du kick suivant » reste un contrôle événementiel utile. Il **ne démontre pas** que le rendu kick/basse est bien fondu, en phase, ni même qu'il sonne mieux. Inversement, il ne doit pas interdire le chevauchement acoustique contrôlé entre queue du kick courant et première basse.

### 4.1 Psytrance : le prototype couvre quelques grilles plausibles, pas encore les sous-genres

Une source de production consultée (Bonedo, atelier publié le 10 avril 2024) décrit comme pratique courante une kick sur chaque noire suivie de trois notes de basse en doubles croches, avec queue de kick courte et notes de basse qui ne se recouvrent pas. La même source précise que d'autres formes existent, notamment offbeat en progressive psytrance, triplets et swing ; elle insiste sur le contrôle de phase entre kick et basse. C'est une référence de pratique de production, pas une loi universelle du genre.

Conséquence : le motif « kick + trois doubles croches » est un excellent cas de test. Mais le même onset de basse dans psytrance générique, Full-On et Darkpsy ne prouve pas une différence de style. Le rapport doit également comparer :
- contour de hauteur et répétition ;
- vélocité/accent et articulation ;
- durées/gates et phase du kick ;
- densité du kick et des couches ;
- progression sur 4/8/16/32 mesures, breaks et transitions ;
- couches de textures/percussions et évolution ;
- relations entre basses indépendantes et kick.

La spec décrit Full-On avec une basse qui peut bouger sur plusieurs hauteurs/octaves ; elle reconnaît que les sources ne documentent pas correctement la basse Forest et Progressive Psytrance. Il faut conserver cette incertitude. Une distinction de hauteur seule ne suffit pas à dire que les grammaires rythmiques sont validées.

### 4.2 Acid / 303 : le modèle doit intégrer articulation et automation

Les documents Roland confirment l'importance conjointe de la hauteur, longueur, accents et slides dans la programmation de la TB-303. Le manuel sépare explicitement pitch, length, accent et portamento/slide ; ses commandes sonores comprennent cutoff, resonance, ENV MOD, decay et accent. Roland documente également la 303 en ligne de basse, en lead, en sub ou en texture, ainsi que l'usage de l'automation de filtre.

Cela conforte la séparation de la spec entre famille instrumentale et fonction de la couche : une 303 peut être basse fondatrice ou ligne indépendante. En revanche, un simple `slideIn: bool` ou `slideTo: midi` ne suffit pas sans sémantique temporelle de liaison entre note source et note cible. Et une grille de notes seule n'est pas un motif Acid complet sans ses accents, slides et mouvements de filtre.

### 4.3 Mental Tribe, Acidcore et Hardtek : quelques sources de scène, mais pas de grammaire de basse validée

Une recherche complémentaire de cet audit a retrouvé des sources qui mentionnent explicitement le Mental Tribe — la formule « aucune source exploitable » de la V0.1.1 est donc trop absolue si on l'entend comme absence de toute documentation. Ces sources restent toutefois **contextuelles ou éditoriales** : elles ne donnent pas de relevé de kick/basse en ticks, ni de règles instrumentales vérifiées.

- The HARD DATA (article du 4 mai 2017 sur les hybrides psycore) signale que certaines variantes de tribe, dites « mental tribe », sont très psychédéliques. Cela appuie l'existence d'un courant de scène au croisement tekno/psy, mais pas une recette rythmique.
- Le guide communautaire Kovaydin.NET, qui précise lui-même que son texte est incomplet et contient des observations subjectives, décrit la Tribe non commerciale comme souvent sombre ou psychédélique (« Mental Tribe » en France), plus minimale que le Frenchcore/tribe commercial ; il donne **Ratus – Vigilance** comme exemple explicitement étiqueté Mental Tribe. C'est une piste d'écoute, pas une autorité de normalisation.
- La sélection de vinyles Mental Tribe de Teknoboutik référence 15 artistes, 3 labels et 8 sorties avec 28 extraits annoncés. Le descriptif éditorial mentionne boucles hypnotiques, atmosphères profondes, percussions précises, basses organiques et progression subtile. Cette sélection donne un petit corpus de départ ; le texte commercial n'est pas une analyse musicale.

Les prototypes A/B/C (soutien seul, ligne indépendante seule, coexistence) testent correctement des combinaisons fonctionnelles possibles. Ils ne démontrent pas que ces trois configurations sont représentatives d'une identité Mental Tribe. La rupture de kick à 4/2/1 frappes par mesure et `entropy=0.25` doivent rester des hypothèses de conception tant que des extraits représentatifs — par exemple **Ratus – Vigilance** et des références choisies dans les compilations citées — ne sont pas écoutés, annotés et comparés.

Même prudence pour Acidcore : la coexistence d'une basse de soutien et d'une 303 indépendante est une exigence de conception issue du brief, mais le corpus consulté ne suffit pas à établir une grammaire rythmique universelle. Il faut relever des morceaux Acidcore précis plutôt que déduire le comportement de basse du seul qualificatif « kick distordu ». Hardtek repose aussi trop souvent sur des généralités de kick répétitif pour produire un moteur stylistique fiable.

**Conclusion musicale :** les motifs générés doivent être nommés « exemples d'audition / propositions » et non « profils validés ». Pour Mental Tribe, il existe maintenant des pistes documentaires et des références d'écoute nommées ; il reste à établir par l'oreille et le relevé ce qui relève de traits fréquents, de variations régionales ou de choix de producteurs.


### 4.4 Repères rythmiques reproductibles et corpus à écouter

#### A. Deux grilles de référence sourcées — Psytrance

Bonedo donne assez d'informations pour produire un **fixture de grille** reproductible, sans inventer les subdivisions :

Paramètres : 4/4, PPQ 480, une noire = 480 ticks, une double croche = 120 ticks, une mesure = 1 920 ticks.

| Variante | Kick (ticks, 1 mesure) | Basse (ticks, 1 mesure) | Durée indicative de note | Ce qui est effectivement documenté |
|---|---|---|---|---|
| KBBB / rolling | 0, 480, 960, 1 440 | 120, 240, 360 ; 600, 720, 840 ; 1 080, 1 200, 1 320 ; 1 560, 1 680, 1 800 | basses ≈120 ticks chacune ; kick sonore ≤240 ticks | kick sur chaque noire ; trois doubles croches après chaque kick ; la première basse après le kick est moins forte ; notes courtes, attaques distinctes |
| Offbeat | 0, 480, 960, 1 440 | 240, 720, 1 200, 1 680 | ≈240 ticks | une croche après chaque kick, avec une durée d'une croche |

Ces positions résultent de l'arithmétique PPQ, pas d'une transcription d'un morceau. La source ne fixe **aucune valeur absolue de vélocité** pour la première basse : seule sa réduction relative est décrite. Elle mentionne également triplets et swing, mais le texte accessible ne fournit pas de positions chiffrées suffisamment explicites ; ne pas inventer leur grille au nom de la source.

Attention à une distinction essentielle pour le modèle : « kick ≤ une croche » décrit la longueur sonore recherchée de la kick dans le tutoriel, pas nécessairement la durée du message MIDI Note On. Avec un one-shot sample ou une voix à décroissance autonome, `NoteEvent.durTicks` peut ne pas commander la queue audio. La spec doit séparer durée de gate MIDI et enveloppe/décroissance DSP.

La source insiste aussi sur la continuité de la queue du kick vers la première note de basse, sur leur phase et sur les annulations possibles. Elle demande de ne pas laisser la queue d'une note de basse empiéter sur l'attaque de la suivante. Ces trois observations doivent devenir des paramètres/tests distincts, et non une seule propriété booléenne « overlap = false ».

**Fixture recommandé pour Claude :** ajouter ces deux grilles sous des IDs explicites `PSY-KBBB-SOURCE-PRACTICE` et `PSY-OFFBEAT-SOURCE-PRACTICE`, étiquetées `[P]` selon la taxonomie de la spec. Elles servent d'ancrage de production ; elles ne valident pas à elles seules Full-On, Darkpsy, Forest ou Progressive Psytrance.

#### B. Shortlist d'enregistrements — tous « à écouter », aucun « analysé »

Le but est de donner un corpus concret à la prochaine passe. Les étiquettes ci-dessous décrivent la source de classification, pas un jugement que nous aurions porté à l'écoute.

| Axe | Enregistrement / collection candidate | Pourquoi l'inclure | Force du repère / réserve |
|---|---|---|---|
| Mental Tribe / mélange tekno | **Kvadral — Weltschmerz** (2025), notamment *The Tribe*, *Substances*, *Unreal Estates* | L'artiste décrit l'album comme inspiré par Tribe, Hardtek, Mental et Acid ; les tags Bandcamp incluent Acidcore, Freetekno, Hardtek et Mental Tribe | Bon candidat d'écoute de scène, mais l'album est volontairement hybride, donc pas un « modèle pur » |
| Mental Tribe / Onirism | **Onirism 01** : Nevraltik — *And If Time Stopped?* ; Korüs — *Paranoid Park* ; Ivarios — *Levitate By Frequency* ; Baarek & Korüs — *Sumerian* | La page du label et sa communauté identifient le projet à la sphère tekno/mental/tribe | Collection curatoriale utile ; pas de mesures de kick/basse publiées |
| Mental Tribe / Onirism | **Onirism 02** : Bini — *Hoodoo* ; Baarek — *Bells Travel* ; Monochrome — *Akrobat* ; Nevraltik vs Korüs — *Pater Noster* | Suite du corpus du label, même contexte de scène ; les 4 plages sont identifiables | À comparer à Onirism 01 pour variation d'artistes et d'arrangements |
| Mental / hardtek / tribe | **Zoferos — Tribalist** (compilation 2021 de titres 2014–2016, 150–175 BPM annoncés) | Tags artiste/plateforme : acid tekno, free tekno, hardtekno, mental tekno, tribe tekno | Bon comparatif de bord ; ne pas supposer que chaque plage est Mental Tribe |
| Mental Tribe (repère communautaire) | **Ratus — Vigilance** | Cité explicitement comme exemple de Mental Tribe dans un guide communautaire | Repère de confiance faible ; retrouver une source audio stable et vérifier l'identité exacte du titre avant analyse |
| Acidcore → psycore | **The Speed Freak — Citrus**, sur *Return To Speed City* (œuvre donnée comme datant de 1993) | Un article de scène décrit explicitement le départ comme de l'« ordinary acidcore » qui évolue vers des effets psychédéliques | Très bon cas historique de frontière de genre ; ne représente pas seul tout l'Acidcore contemporain |
| Acidcore / Mental / tribecore | **TeKnoSensei — MENTALCORE [FreeEP2020]** | Tags auto-déclarés par la page : Acidcore, Mental Tribe, tribecore, entre autres | Cas hybride/auto-classé, pas une source neutre |
| Psytrance famille / contexte historique | **X-Dream — Radio** (album) ; **Xenomorph — Cassandra's Nightmare** (titre) | Titres cités dans les références de la spec V0.1.1 comme exemples psytrance | À reclasser précisément après écoute ; ne pas en faire des archétypes universels |
| Darkpsy / Forest | **Atriohm — Ukalen** (2009), **Derango — Tumult** ; autres pistes/artistes : Arjuna, Farebi Jalebi, Traskel, Hutti Heita | Un guide de sous-genres cite *Ukalen* comme jalon dark/forest et distingue forêt organique, dark plus synthétique, et nuances de matinée | Source de curateur/guide, non analyse technique ; comparer les éléments réels plutôt que coder les adjectifs |
| Progressive Psytrance | **Perfect Stranger — Free Cloud** (album) ; **Perfect Stranger — Leap of Faith** (album 2012, titre éponyme) | Un guide situe l'ère Iboga/Iono 2007–2013 et décrit Perfect Stranger comme repère minimal ; la chaîne officielle Iboga présente *Free Cloud* comme minimal/aérien et *Leap of Faith* comme hypnotique et polyvalent | Candidats de contexte ; la qualification précise et les traits de basse doivent être établis par écoute |
| Full-On | **Shift — Cerebral Cortex** ; **Twisted System — Twisted Tiger** ; autres pistes proposées dans les discussions communautaires Full-On du milieu des années 2000 | Les recommandations de communauté donnent des titres identifiables pour construire une première comparaison Morning/Full-On | Source de forum, confiance faible ; ne pas traiter le fil comme définition du genre ; ajouter des exemples issus de labels/artistes après première écoute |

**Sélection minimale avant écoute :** 3 titres Mental/Tribe de deux labels/artistes différents ; *Citrus* + deux titres Acidcore plus récents ; 2 références par sous-profil Psytrance (générique, Full-On, Progressive Psytrance, Darkpsy, Forest). Un même titre ne doit pas servir simultanément de preuve à plusieurs genres sans être signalé comme hybride.

#### C. Grille de relevé à remplir uniquement après écoute

Pour chaque titre, noter : source/lien/version ; titre et artiste ; statut du genre (auto-étiquette, label, média, choix de l'analyste) ; BPM mesuré et méthode ; meter ; kick onset et durée acoustique estimée ; onset/durée des couches graves ; rôle(s) basses ; contour de pitch ; articulations et accents ; automation audible (cutoff, résonance, drive, volume) ; overlap kick-tail/basse ; overlap avec le kick suivant ; éléments de phase/spectre mesurables ; structure 4/8/16/32 mesures ; fills, breaks, ruptures et textures ; horodatages ; incertitude.

La première écoute doit produire des **observations [OBS]** séparées des **interprétations [INT]** ; les faits tirés de sources gardent les marqueurs [S]/[P]/[F]/[N]/[G]/[H]/[R] originaux. Ne jamais coller les nouveaux marqueurs d'observation sur des affirmations sourcées comme s'ils étaient la même catégorie.

Aucun des titres de cette shortlist n'a été écouté dans cet audit. Les titres Bandcamp repérés sont soumis aux conditions de leurs pages (« all rights reserved ») : cette revue référence les œuvres mais ne copie ni ne redistribue leurs fichiers audio.

## 5. Tests qui doivent être ajoutés avant d'accepter le prototype

### Relations
1. Événement source transformé : `eventId` inchangé, seules les propriétés autorisées changent.
2. Événement source non ciblé : empreinte complète inchangée.
3. Entrée du résolveur : non-mutée, si la pureté est retenue.
4. Dérivé : nouvel identifiant unique, `origin="relation"`, provenance complète et profondeur 1.
5. Aucun dérivé n'est source d'une autre dérivation.
6. Désactivation/silence cible : tous les dérivés concernés disparaissent, aucune source n'est effacée.
7. Ordre R7 : cas `derive → gate`, `gate → derive`, priorités égales, événements simultanés et wrap de boucle.
8. `alternate` : offsets `m-1`, `m`, `m+1`, deux kicks proches et distance circulaire en fin de boucle.
9. `gate` : durée nulle/négative, double kick, absence de kick suivant, longueur de boucle et triplets.

### MIDI
1. Chaque Note On a son Note Off, durée et canal corrects.
2. Deux notes identiques qui se chevauchent sur la même piste/canal restent correctement appariées.
3. Ordre stable quand Note Off et Note On tombent au même tick.
4. PPQ, tempo, mesures, canaux et éventuels changements de tempo préservés.
5. Le test de round-trip compare tous les champs représentables, et documente les propriétés non représentables directement dans un fichier MIDI standard (accent/slide propriétaires, provenance, paramètres de filtre).

### Musical
1. Au moins deux motifs contrastés par sous-profil, avec une justification sourcée ou marquée comme hypothèse.
2. Un rapport de différence mesurée : positions, durées, pitch contour, vélocités, accents, densité, breaks.
3. Écoute humaine des exports MIDI rendus avec un synthé déclaré ; consigner le moteur, presets, BPM, durée et ce qui a réellement été écouté.
4. Au moins une référence audio choisie par Nano pour chaque famille qui reste insuffisamment documentée.

## 6. Règle de restitution des tests

Les sorties actuelles mélangent des tests qui réussissent et des tests dont l'objectif est de confirmer une lacune de la spec. Un `OK` sur `[CONSTAT G-01]` signifie « la lacune a bien été détectée », pas « la spécification passe ».

Utiliser désormais quatre statuts distincts :
- `PASS` : contrat vérifié ;
- `GAP CONFIRMED` : lacune ou ambiguïté confirmée ;
- `FAIL` : propriété attendue non satisfaite ;
- `NOT RUN / UNVERIFIED` : code ou preuve indisponible.

La sortie finale doit inclure le nombre de chacun, les commandes exactes, le code de sortie, l'environnement, les chemins des résultats et les SHA des sources. Un seul `FAIL` non expliqué interdit le verdict global PASS.

## 7. Sources complémentaires vérifiées pour cet audit

- Bonedo, Pascal Blunk, « Psytrance produzieren Workshop #1: Kick, Bass, Percussion », 10 avril 2024 : https://www.bonedo.de/artikel/psytrance-produzieren-workshop-1-kick-bass-percussion/
- Roland Articles, « Beyond Acid: Pushing the TB-303 into New Sonic Territory », 3 mars 2025 : https://articles.roland.com/beyond-acid-pushing-the-tb-303-into-new-sonic-territory/
- Roland Articles, « Mastering the TB-303 Sequencer in Roland Cloud », 3 mars 2025 : https://articles.roland.com/mastering-the-tb-303-sequencer-in-roland-cloud/
- Roland, TB-303 Owner's Manual, sections « Bass and the TB-303 », « Writing and playing a bass line », « Tone Control Section » : https://cdn.roland.com/assets/media/pdf/TB-303_OM.pdf
- The HARD DATA, Tuomas Kinnunen, « Psycore – Cross-subcultural hybrids », 4 mai 2017, mention du Mental Tribe dans la scène tekno/tribe : https://www.theharddata.com/2017/05/04/psycore-cross-subcultural-hybrids/
- Kovaydin.NET, « Mikä HC Techno? », passage « Tekno », avis communautaire explicitement subjectif/incomplet, mention du Mental Tribe et exemple Ratus – Vigilance : https://kovaydin.net/mika-kovaydinnet/mika-hc-techno/
- Teknoboutik, « Pack Vinyles Mental Tribe », liste de 15 artistes, 3 labels, 8 sorties/28 extraits et texte éditorial sur les boucles/percussions/basses : https://teknoboutik.com/en/packs/Mental-Tribe-vinyl-pack/
- Neurotrance, « Guidance on Psytrance Sub-genres » : repères éditoriaux Full-On, Darkpsy, Forest et Progressive Psytrance ; utilisé uniquement pour choisir des pistes à écouter, pas comme analyse rythmique : https://www.neurotrance.org/blog/guidance-on-psytrance-sub-genres/
- Bandcamp / Kvadral, « Weltschmerz » (26 mars 2025) : description de l'artiste et tags auto-déclarés (Tribe, Hardtek, Mental, Acid, Acidcore, Mental Tribe) : https://distantboldness.bandcamp.com/album/weltschmerz
- Bandcamp / Onirism Records, « Onirism 01 » (15 avril 2024) : titres/artistes et classification communautaire tekno/mental/tribe : https://onirismrecords.bandcamp.com/album/onirism-01
- Bandcamp / Onirism Records, « Onirism 02 » (29 novembre 2024) : titres/artistes et suite du corpus Onirism : https://onirismrecords.bandcamp.com/album/onirism-02-2
- Bandcamp / Zoferos, « Tribalist » (7 novembre 2021 ; enregistrements initiaux de 2014–2016, remaster 2021 ; 150–175 BPM annoncés) : https://zoferos.bandcamp.com/album/tribalist
- Bandcamp / TeKnoSensei, « MENTALCORE [FreeEP2020] » (1er septembre 2020) : titres et tags auto-déclarés Acidcore/Mental Tribe/tribecore : https://teknosensei.bandcamp.com/album/mentalcore-freeep2020
- Bandcamp / Re:Fusion Collective, The Speed Freak, « Return To Speed City » (œuvre annoncée comme initialement publiée en 1993 ; contient « Citrus ») : https://refusion.bandcamp.com/album/return-to-speed-city
- Psynews.org, discussion « Best tracks of 2005 » (26 décembre 2005), recommendations communautaires Full-On et autres sous-genres : https://www.psynews.org/forums/topic/30497-best-tracks-of-2005/
- Iboga Records Music, « Perfect Stranger - Leap of Faith » (vidéo officielle/tracklist d'album, 2012) : https://www.youtube.com/watch?v=tNZe362l3KQ
- HI-GTS, Architecture Contracts V1, §2 (événements canoniques) et §7–8 (GHI/compatibilité), révision consultée : `f35db8f8588313ef1384cf5f3db0bc5a5da948ff`.

## 8. Limites et prochaine étape

Cet audit ne prétend pas avoir exécuté les scripts non publiés de Claude, généré ses 40 fichiers MIDI, écouté les 32 motifs, analysé des références Mental Tribe/Acidcore, ni vérifié un moteur audio. Les sorties de sa session sont traitées comme des résultats rapportés, pas comme des résultats reproduits.

**Décision recommandée :** garder la PR #15 en draft ; ne pas commencer l'implémentation. Corriger d'abord les P0 contractuels, publier le code et les résultats bruts de validation, puis effectuer une vraie passe d'écoute avec des références choisies. V0, V0.1 et V0.1.1 restent intacts.
