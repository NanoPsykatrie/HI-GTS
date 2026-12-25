# Annexe — Corpus musical, provenance et sources documentaires

**Étude :** `research/groove-intelligence-study-2026-12` · **Version :** 0.1 · **Date :** 2026-12-24

Cette annexe documente ce qui a été réellement collecté et lu : 11 fichiers audio sous licence Creative Commons, les métadonnées de leurs items/portails, et 18 documents textuels (articles, pages de style, tutoriels, pages encyclopédiques). Elle distingue la provenance des **étiquettes de style** de leur valeur de preuve.

> **Pas d'écoute, pas de redistribution.** Aucun fichier audio n'est versionné dans ce dépôt. Les fichiers ont été téléchargés et mesurés computationnellement ; aucune écoute humaine n'a été effectuée. Les URL et licences sont celles constatées le 2026-12-24.

---

## 1. Manifeste du corpus (11 morceaux)

| # | Identifiant d'étude | Artiste — Titre | Sortie / item | Style(s) retenu(s) pour l'étude | Source | Licence constatée | Durée décodée | BPM déclaré |
|---:|---|---|---|---|---|---|---:|---:|
| 1 | `emix-foxybrown` | Emix — Foxy Brown | *Emix – consolidated ep – tk018* (Type Konnection) ; année absente | Free Tekno / Analog Tekno | <https://archive.org/details/Emix-ConsolidatedEp-Tk018> | CC BY-NC-ND 3.0 | 305,39 s | — |
| 2 | `tura-lacedemone` | Tura — Lacedemone | *Tura – Reverse Connection – Ep [tk043]* (Type Konnection) ; année absente | Hardtek / Tribecore | <https://archive.org/details/Tura-ReversConnectionEp-tk043> | CC BY-NC-ND 3.0 | 241,29 s | — |
| 3 | `davidoid-insanity` | Davidoid — Insanity | *Davidoid – mechanics neurotomy Ep – [tk032]* (Type Konnection) ; année absente | Acidcore / Mental Tekno | <https://archive.org/details/Davidoid-MechanicsNeurotomyEp-tk032> | CC BY-NC-ND 3.0 | 330,51 s | — |
| 4 | `hardwarist-panic-room15` | The HardWarist — Panic Room15 | *The HardWarist Enforcing Tribecore EP* (`RSKP016`), piste 03, 2010-09-27 | Tribecore (étiquettes : Experimental, Dutchcore, Tribecore, Terror) | <https://archive.org/details/RSKP016> | CC BY-NC-ND 3.0 NL | 273,28 s* | — |
| 5 | `quimtek-mental-tekno-tribes` | QuimTek — Tribe On It 2014 b1 | Auto-publication Archive.org par « remi hettema », 2014-01-13 | Mental Tekno / Tribe (déclaration de l'uploader) | <https://archive.org/details/Quimtekquimtektribeonit2014b1> | CC BY-SA 4.0 | 485,91 s | — |
| 6 | `craptop-corrosive` | craptop — Corrosive | *craptop – Corrosive (2018-2019)*, piste 02, publié le 2024-12-15 ; « Hardware improvisations, recorded in 2018-2019 » | Acidcore (étiquettes : acid, acid music, acidcore) | <https://archive.org/details/craptop_corrosive_2018-2019> | CC BY-NC-ND 4.0 | 231,00 s | — |
| 7 | `mascalito-rhythmical-disorder` | Mascalito — Rhythmical Disorder | *The Twilight Zone*, piste 01, Ektoplazm, 2018-12-27 | Psytrance Full-On / Twilight | <https://ektoplazm.com/free-music/mascalito-the-twilight-zone> | CC BY-NC 4.0 (page) | 433,60 s | 150 |
| 8 | `intrafrekishvoid-void-momentum` | Intra Frekish Void — Void Momentum | *Synthetik Innards*, piste 01, Ektoplazm / Psykocats, 2018-12-24 | Darkpsy | <https://ektoplazm.com/free-music/intra-frekish-void-synthetik-innards> | CC BY-NC-SA 4.0 (page) | 344,13 s | 161,80 |
| 9 | `golomp-carnival-station` | Golomp — Carnival Station | *Tribos do Mato*, piste 01, Ektoplazm / Grimm Records, 2018-03-14 (tag ID3 : 2017) | Darkpsy / Forest | <https://ektoplazm.com/free-music/golomp-tribos-do-mato> | CC BY-NC-SA 4.0 (page) | 546,00 s | 147 |
| 10 | `codetherapy-scape-from-reality` | Code Therapy — Scape From Reality | *Scape From Reality EP* (`DigitalDiamonds057`), piste A1, texte du ZIP : 2018-10-25 ; page Ektoplazm : 2018-12-10 | Progressive / Techno (proxy imparfait) | <https://ektoplazm.com/free-music/code-therapy-scape-from-reality> | Page : CC BY-NC-ND 4.0 ; texte du ZIP : CC BY-NC-ND 3.0† | 474,20 s | 128 |
| 11 | `marcburt-aerial-photograph-a` | Marc Burt & Beat Doctor — Aerial Photograph (Marc Burt mix) | Item `tou220` (Toucan Music), 2006-06-26 ; fichier de travail `tou220a.mp3` ; tag ID3 : « Aerial Photograph (Marc Burt mix) » | Progressive Trance | <https://archive.org/details/tou220> | CC BY-SA 2.5 | 380,68 s | — |

\* Le fichier original listé sur Archive.org porte une durée de 282,08 s, alors que le MP3 décodé dure 273,281 s et que la dérivée OGG du même item indique 273,26 s ; la description de l'item annonce par ailleurs 04:33 pour ce morceau. L'écart d'environ 8,8 s n'est pas résolu (le MP3 contient un flux image mjpeg de pochette). La durée de référence pour les fenêtres est celle du fichier décodé, 273,28 s.
† Divergence de licence non résolue : la page Ektoplazm affiche BY-NC-ND 4.0, le fichier texte joint au ZIP mentionne `http://creativecommons.org/licenses/by-nc-nd/3.0/`. Aucune redistribution n'est faite ici.

### 1.1 Détails techniques des fichiers

D'après `annex/measurements/manifest_probe.json` (ffprobe + empreintes calculées localement) :

| Identifiant | Taille (octets) | Débit (bit/s) | Flux audio | MD5 | SHA-256 |
|---|---:|---:|---|---|---|
| `emix-foxybrown` | 12 216 960 | 320 037 | 32 kHz, 2 canaux | `cb28a7e519726c15cc6e50aeafd0ed66` | `022bbd402e611da764fba3b06165b432069cc5320cdaeaefeb46f981c44f39a0` |
| `tura-lacedemone` | 3 776 000 | 125 192 | 48 kHz, 2 canaux (+ flux annexe) | `f28e59357583fffff098fe22bd6375cc` | `278f50fcff5aed738c3da7ddae5652398ead0afb95bdc6c60d0feb2be7162814` |
| `davidoid-insanity` | 6 166 413 | 149 256 | 44,1 kHz, 2 canaux | `35990ff7e8561656b109cf668748dcd6` | `1eaa56defaa370199bdfc8abcbd22198f785867337312fcf973cced082e0a745` |
| `hardwarist-panic-room15` | 6 769 802 | 198 178 | 32 kHz, 2 canaux (+ pochette mjpeg) | `edb6f9fe83d33ae78159eb8c482ca27c` | `cc00715e879623e4cb591cb365d8521d14f1681fbd9bdbb25165036804f48f3e` |
| `quimtek-mental-tekno-tribes` | 7 775 423 | 127 999 | 44,1 kHz, 2 canaux | `4e2fb7c7fd58d23c60ae8a61eda391cd` | `3047ebf74313cfee06c1ab3141a9912ec90747840eb7d863de6de8702f727703` |
| `craptop-corrosive` | 6 834 897 | 236 706 | 44,1 kHz, 2 canaux (+ flux annexe) | `0095f44bd7d8a27c60eaf7cbe4bfead3` | `0fa209830eb74bf321be79593b2619ba4c04db0e83ca3c4fd59817a94b04a40e` |
| `mascalito-rhythmical-disorder` | 18 485 248 | 341 056 | 44,1 kHz, 2 canaux (+ flux annexe) | `edda71a13d403b3704a8e00d58f7de3d` | `d681d97df196c6c9ef5e9970ac57de3b372dbbbec39323dd6d5b588b96b66b26` |
| `intrafrekishvoid-void-momentum` | 13 903 872 | 323 225 | 44,1 kHz, 2 canaux (+ flux annexe) | `6d4111d8c47799458838b545cc50ece1` | `e21e91639f28e80d9a6d7121f443084df815b552f66803b32c1a9073c244af55` |
| `golomp-carnival-station` | 21 942 272 | 321 498 | 44,1 kHz, 2 canaux (+ flux annexe) | `60ebb6c97d3e8e53d91bd03d06dd73de` | `3a3c598743406aef35faabbf044c3bdca7777e3b6cedc9e3306b77eeeae96cf9` |
| `codetherapy-scape-from-reality` | 19 044 352 | 321 289 | 44,1 kHz, 2 canaux (+ flux annexe) | `ed8db67d7f4aa26e3cbb16cce34ed92e` | `ed54c63307db23921f11defff8cd9c58de4c7a94977e91dcfa1fe3af60f79857` |
| `marcburt-aerial-photograph-a` | 9 138 176 | 192 016 | 44,1 kHz, 2 canaux | `ff3f23ed624a04e3118cbfbffe2a1152` | `3ae1ff35c107bec3ee6a11703da3e40f514e2353e447daaaff72a69797e3c4a3` |

« Flux annexe » = deuxième flux sans fréquence d'échantillonnage ni nombre de canaux, correspondant à une image de pochette embarquée dans le MP3 (non analysée). Les tags ID3, lorsqu'ils existent, sont dans `manifest_probe.json`.

### 1.2 Fenêtres analysées (rappel)

Chaque morceau est analysé sur 3 fenêtres de 45,0 s débutant à 15 %, 40 % et 65 % de sa durée décodée. Les bornes exactes sont dans `annex/measurements/summary.json` (champ `windows`) et dans le tableau par fenêtre de [MEASUREMENT-PROTOCOL-AND-RESULTS.md](MEASUREMENT-PROTOCOL-AND-RESULTS.md). Exemple : Emix, fichier de 305,39 s → 45,81–90,81 s / 122,16–167,16 s / 198,50–243,50 s.

### 1.3 Provenance et confiance des étiquettes de style

| Morceau | Origine de l'étiquette | Confiance | Remarque |
|---|---|---|---|
| Emix | Sujets Archive.org de l'item Type Konnection : `tekno; acidtekno; freetekno; analog tekno; mental tekno` ; description « emix - analog liveset - free underground tekno - machine squad soundsystem » | moyenne | Étiquette de netlabel ; plusieurs sous-étiquettes simultanées ; année absente ; « liveset » est une déclaration de la description, non vérifiée. |
| Tura | Sujets : `hardtek; hardtekno; tribecore; free tekno` ; description « hardtek/tribecore producer from Reverse Connection crew (turin) » | moyenne | Étiquette de netlabel ; durée du fichier MP3 241,29 s (un FLAC est aussi proposé dans l'item, non utilisé). |
| Davidoid | Sujets : `tekno; acidcore; mental tekno; mental core; acid tekno` ; description « acidcore mental tekno ep by davidoid » | moyenne | Étiquette de netlabel ; plusieurs sous-étiquettes ; année absente. |
| HardWarist | Description de l'item `RSKP016` : « genre(styles): Experimental,Dutchcore,Tribecore,Terror » ; titre de l'EP « Enforcing Tribecore EP » | moyenne | Étiquettes multiples et divergentes ; le terme « Tribecore » est le plus spécifique ; ne pas réduire à « Hardtek ». |
| QuimTek | Auto-publication : description « Mental Tekno Tribes », sujet « Quimtek » ; aucun label | **faible** | Provenance faible, aucune corroboration indépendante ; utile comme cas isolé, pas comme représentant d'un style. |
| craptop | Sujets : `acid; acid music; acidcore` ; description « Hardware improvisations, recorded in 2018-2019 » | **faible** | Auto-publication ; improvisation déclarée ; pouls non établi. |
| Mascalito | Page de sortie Ektoplazm : styles Full-On et Twilight ; page style/full-on | moyenne | Curation Ektoplazm ; Mascalito est présenté comme producteur israélien de full-on (Wako-Delic) dans la description de la page. |
| Intra Frekish Void | Page de sortie Ektoplazm : style Darkpsy, label Psykocats ; page style/darkpsy | moyenne | Curation Ektoplazm. |
| Golomp | Page de sortie Ektoplazm : styles Darkpsy et Forest, label Grimm Records ; page style/forest | moyenne | Double étiquette ; Ektoplazm reconnaît la difficulté à distinguer Forest et Darkpsy. |
| Code Therapy | Page de sortie Ektoplazm : styles Progressive et Techno, label Digital Diamonds | moyenne (étiquette) / faible (représentativité psy) | **Pas** étiqueté Progressive Trance ni Psygressive ; sert de proxy imparfait et de contre-exemple. |
| Marc Burt | Sujets Archive.org : `trance; progressive; progressive trance; dance; house; club` ; description « melodic, progressive trance soundscape » ; Toucan Music, 2006 | moyenne | Étiquette de netlabel/archive de 2006 ; identité du mix déduite du tag ID3 et du nom de fichier ; pas de BPM déclaré. |

---

## 2. Fiches des sources documentaires

**Méthode de collecte.** Les pages HTML et PDF ont été récupérées puis converties en texte (`annex` ne contient pas les fichiers sources ; les passages utiles ont été lus dans les textes extraits). Les niveaux de preuve ci-dessous portent sur **l'usage qui est fait de la source dans cette étude**, pas sur la valeur intrinsèque de la source.

### 2.1 Méthodologie, théorie du groove et contexte culturel

| Référence | Ce qui est utilisé (passage ou contenu vérifié) | Périmètre et limites | Niveau d'usage |
|---|---|---|---|
| **Danielsen, A., Johansson, M., Brøvig, R., Sandvik, B. & Bøhler, K. K. (2023)**, « Shaping rhythm: timing and sound in five groove-based genres », *Popular Music* 42(1), 20–41. DOI : [10.1017/S0261143023000041](https://doi.org/10.1017/S0261143023000041) | Les producteurs décalent les sons de quelques millisecondes derrière ou devant la grille ; les microtimings sont quantifiés dans une « pocket of roughly 22–40 per cent swing » ; la compression sidechain est abondamment utilisée et sert aussi à « tidy up » le son ; le groove résulte de l'interaction entre timing, timbre, attaque, transitoires et intensité relative. | Entretiens et analyse de musiques groove-based (dont EDM) ; **pas de tekno ni de psytrance** ; ne fournit pas de règle par sous-style. | E2–E3 pour la théorie générale du groove multiparamétrique et du microtiming ; E0 pour une transposition directe à la tekno/psy. |
| **Bruford, F., Lartillot, O., McDonald, S. & Sandler, M. (2020)**, « Multidimensional Similarity Modelling of Complex Drum Loops Using the GrooveToolbox », *ISMIR 2020*, 262–269. <https://program.ismir2020.net/static/final_papers/211.pdf> | Outil d'extraction de features rythmiques et de microtiming pour boucles de batterie **symboliques** ; évaluation perceptuelle en deux parties montrant que des features de microtiming corrèlent avec la perception de similarité. | Boucles de batterie symboliques, pas de l'audio mixte ; pas de tekno/psy ; valide une approche (mesurer puis confronter à l'écoute), pas les métriques de cette étude. | E2–E3 pour la méthode d'évaluation perceptuelle ; non transférable telle quelle. |
| **Anderson, C., Eigenfeldt, A. & Pasquier, P. (2013)**, « The Generative Electronic Dance Music Algorithmic System (GEDMAS) », AAAI Technical Report WS-13-22. <https://philippepasquier.com/content/publications/2013/The_Generative_Electronic_Dance_Music_Algorithmic_System_%28GEDMAS%29-Anderson_Christopher_and_Pasquier_Philippe.pdf> | Corpus de 100 morceaux transcrits à la main (Breakbeat, House, Dubstep, Drum and Bass) ; « For now, GEDMAS is only referencing 24 Breakbeat songs » ; génération probabiliste et chaînes de Markov de premier ordre ; sortie en 16 pistes/parties. | Ne couvre ni tekno ni psytrance ; approche par corpus de patterns et génération probabiliste, différente d'une grammaire de relations. | E1–E2 pour l'exemple d'approche générative par corpus. |
| **Petiau, A. (2015)**, « Free Parties and Teknivals: Gift-Exchange and Participation on the Margins of the Market and the State », *Dancecult* 7(1), 18 mai 2015 ; traduction de l'article français de 2012 par Luis-Manuel Garcia. <https://dj.dancecult.net/index.php/dancecult/article/view/676> | Les free parties et teknivals reposent sur une logique de don et de contre-don ; l'organisation attend une participation active ; l'émulation entre sound systems produit prestige et reconnaissance ; la fête est une production collective. | Anthropologie sociale et culturelle ; **aucune analyse de groove, de tempo ou de motif**. | E2–E3 pour le contexte culturel de la free tekno ; hors périmètre musical. |
| **Grynszpan, E. (2000)**, « Une fête parallèle », *Chimères* 40, 1–14. <https://www.persee.fr/doc/chime_0986-6035_2000_num_40_1_1198> | Histoire des free parties européennes à partir des sound systems (Tonka, DiY collective, Bedlam, Spiral Tribe) et du mouvement travellers ; description du cadre festif. | Contexte historique et sociologique ; pas d'analyse musicale. | E2 pour le contexte historique ; aucune valeur pour une règle de groove. |
| **Ektoplazm, « The Beginner's Guide to Ektoplazm »**. <https://ektoplazm.com/blog/a-beginners-guide-to-ektoplazm> | Ektoplazm est un portail de musique libre et un netlabel psytrance ; les sorties sont organisées par styles ; les métadonnées (dont BPM) sont fournies par le portail. | Source de curation, pas source musicologique ; décrit le portail, pas les musiques. | E1 pour la nature des étiquettes Ektoplazm. |

### 2.2 Pratiques de production et documentation d'instruments

| Référence | Ce qui est utilisé | Périmètre et limites | Niveau d'usage |
|---|---|---|---|
| **Bonedo — Pascal Blunk**, « Psytrance produzieren Workshop #1: Kick, Bass, Percussion », 10.04.2024. <https://www.bonedo.de/artikel/psytrance-produzieren-workshop-1-kick-bass-percussion/> | La bassline psytrance est souvent faite de notes courtes de 16e qui se suivent ; le son de basse a une attaque haute fréquence obtenue par enveloppe de filtre ; la première note plus faible crée l'effet « roulant » et favorise la fusion avec la queue du kick ; l'accord kick/basse est important. Alternatives citées : offbeat (souvent en progressive psy, note une 8e après le kick, tenue une 8e), triolets, swing. Le texte précise lui-même que « not every psytrance track needs a typical rolling bassline » et propose variations de vélocité, sauts de notes, omissions. | Tutoriel de praticien ; ne donne pas de fréquence de chaque procédé, pas de corpus ; les alternatives montrent la variabilité. | E2 comme pratique de producteur ; **pas** une règle de genre. |
| **Myloops**, « Psytrance Kick and Bass: A Frequency-by-Frequency Lock-In Guide » (page consultée en 2026). <https://www.myloops.net/how-to-make-psytrance-kick-and-bass-work-together> | Recommandations : séparation dure du bas du spectre (kick ≈ 30–90 Hz, basse ≈ 90–250 Hz) ; accord de la basse sur la hauteur du kick ; retard positif de la basse de 5–15 ms ; ducking à enveloppe rapide (descente, maintien 30–50 ms, remontée 60–80 ms) ; vérification mono et polarité. Affirme « Psytrance runs kick on every quarter and bass on the offbeat eighth — the classic bouncing pulse », puis précise que « the offbeat eighth is only the skeleton » (fills ternaires, traits de 16e, notes tenues, silences). | Article de praticien ; généralise à « la psytrance » un squelette de sous-style classique ; en tension avec Bonedo (basse en 16e roulante). Les valeurs 30–90/90–250 Hz sont des conventions de mixage, pas des lois acoustiques. | E2 comme pratique de producteur ; E0 comme description universelle du genre. |
| **Roland Articles — Christian Moraga**, « Mastering the TB-303 Sequencer in Roland Cloud », 3 mars 2025. <https://articles.roland.com/mastering-the-tb-303-sequencer-in-roland-cloud/> | Sur la TB-303, les accents augmentent le volume **et** la coupure du filtre ; les slides lient deux notes en transition de hauteur ; des motifs de longueur impaire (9, 11, 13 pas) glissent par rapport à une batterie en 4/4 et créent un décalage polyrythmique ; swing et chaînage de motifs ; les accents et slides doivent être sélectifs. | Documentation de fabricant et pratique acid ; concerne la TB-303 et la culture acid, **pas** une règle de tous les styles acidcore/tekno. | E2 pour la technique de la TB-303 ; E1 comme indice sur les pratiques acid. |

### 2.3 Définitions de styles : curation, encyclopédies, blogs

| Référence | Ce qui est utilisé | Périmètre et limites | Niveau d'usage |
|---|---|---|---|
| **Ektoplazm — page style « Full-On »**. <https://ektoplazm.com/style/full-on> | « High-energy music for peak moments » ; variantes twilight (dark), morning (light), uplifting (plus mélodique) ; renvoie à darkpsy pour le plus lourd. | Taxonomie de curation ; aucune description du groove. | E1. |
| **Ektoplazm — page style « Darkpsy »**. <https://ektoplazm.com/style/darkpsy> | « The heavier end of the psychedelic trance spectrum with BPMs from about 148 and up » ; styles liés : psycore (rapide), hi-tech (bondissant/glitchy), forest (plus organique et terreux). | Taxonomie de curation ; la borne « environ 148 et plus » est indicative. | E1. |
| **Ektoplazm — page style « Forest »**. <https://ektoplazm.com/style/forest> | « Murky, organic, and complex. An extension of darkpsy but different in some way that is sometimes hard to describe » ; « most of it will forever remain somewhat hard to distinguish from regular darkpsy ». | La source reconnaît elle-même le flou de la catégorie. | E1 ; justifie l'absence de règle de séparation Darkpsy/Forest. |
| **Ektoplazm — page style « Progressive »**. <https://ektoplazm.com/style/progressive> | « Deep soothing beats, funky rhythms, and 'slow-burning' sound development » ; 130–142 BPM ; styles liés : techtrance (plus sombre, mécanique), techno (plus profond, moins psychédélique), morning. | Taxonomie de curation ; ne définit pas « psychedelic progressive » ni « psygressive » de façon opérationnelle. | E1. |
| **Ektoplazm — pages de sortie** (Mascalito, Intra Frekish Void, Golomp, Code Therapy ; voir §1). | Styles affichés, BPM déclarés (150 ; 161,80 ; 147 ; 128), labels, dates, licences. | Métadonnées de portail ; BPM non garanti, étiquettes non indépendantes. | E1 pour les métadonnées ; E2 quand plusieurs sources concordent. |
| **Wikipédia EN — « Free tekno »**. <https://en.wikipedia.org/wiki/Free_tekno> | Musique rapide, 150–185 BPM ; kick répétitif ; la déformation du kick par clipping serait moins fréquente que dans la mainstyle hardcore ; samples trancey et porosité avec la scène psytrance ; Spiral Tribe. | Bandeau « needs additional citations for verification » / « more citations needed » ; pas une source musicologique. | E1 comme piste et vocabulaire uniquement. |
| **Wikipédia FR — « Tekno »**. <https://fr.wikipedia.org/wiki/Tekno> | Sous-genres cités (hardtek, tribecore, mentalcore, acidcore, pumping tek, etc.) ; tempos élevés (150–185 BPM) ; mentions de la TB-303 et de la TR-909. | Bandeaux de maintenance et de sources insuffisantes ; définitions communautaires. | E1 comme piste uniquement. |
| **Wikipédia FR — « Tribe (musique) »**. <https://fr.wikipedia.org/wiki/Tribe_(musique)> | Tribe : 150–180 BPM ; kick parfois réduit à de très basses fréquences ; percussions créant un rythme « galopant » ; TB-303 et TR-909 encore courantes ; mentalcore décrit vers 170 BPM avec kick distordu plus lourd. | Bandeaux « ne cite pas suffisamment ses sources » ; chevauchements entre tribecore/mentalcore/tribe. | E1 comme piste uniquement ; pas de règle de groove. |
| **Cheperz**, « Hardtek : origines, sonorités et évolution ». <https://www.cheperz.org/hardtek.html> | Hardtek : tempo souvent autour de 160–190 BPM, variable selon la proximité avec tribe, acidcore, frenchcore, etc. ; kick central au traitement variable (sec, distordu, résonant, ou associé à une basse en contretemps) ; basses « répétitives, rebondissantes ou placées en contretemps » ; boucles progressives, ruptures, samples. | Blog spécialisé, sans données ni méthode ; synthèse de discours de scène. | E1–E2 comme source de vocabulaire et d'hypothèses ; pas une preuve. |
| **Vinylbleu**, « Tribe vs Hardtek : quelles différences ? », 19/02/2026. <https://www.vinylbleu.fr/infos/49-difference-tribe-hardtek> | Discours de scène : Tribe ≈ 150–160 BPM, approche « plus mentale, progressive et hypnotique », kick rond/organique ; Hardtek ≈ 160–185 BPM, impact, kick sec, basses massives ; Mental Tribe : atmosphères sombres, spirales, délais. La page affirme elle-même : « La frontière est parfois floue, la classification souvent subjective ». | Blog de vendeur de vinyles, explicitement subjectif ; aucun intérêt comme mesure. | E1 comme témoignage de représentations ; à citer avec sa limite. |

### 2.4 Sources non retenues ou non consultées

- La référence *Frontiers in Artificial Intelligence* (2020) présente dans les références de départ du Skill v0.1 n'a **pas** été consultée dans cette étude ; elle n'est pas utilisée comme preuve.
- Les articles de presse, vidéos, tutoriels non listés ci-dessus n'ont pas été mobilisés.
- Aucune source n'a été lue en diagonale pour en tirer une citation : les passages utilisés figurent dans les textes extraits et les fiches ci-dessus indiquent leur portée exacte.

---

## 3. Matrice « source → affirmation → usage »

| Affirmation utilisée dans l'étude | Source(s) | Type | Niveau |
|---|---|---|---|
| Le groove combine grille, microtiming (ms), timbre, attaque, sidechain et intensité relative | Danielsen et al. (2023) | théorie générale | E2–E3 |
| Les microtimings de quelques ms et les pockets de swing (≈ 22–40 %) sont perceptivement importants | Danielsen et al. (2023) | théorie générale | E2–E3 (hors tekno/psy) |
| Des features symboliques de microtiming peuvent être validées perceptuellement | Bruford et al. (2020) | méthode | E2–E3 (boucles symboliques) |
| Un système génératif EDM peut apprendre des distributions de patterns sur un corpus transcrit | Anderson et al. (2013) | méthode | E1–E2 (hors tekno/psy) |
| Les free parties/teknivals fonctionnent sur un don/contre-don et une émulation entre sound systems | Petiau (2015), Grynszpan (2000) | contexte | E2–E3 pour le contexte |
| En psytrance, la basse peut être en 16e courtes et « roulantes », avec attaque filtrée et première note plus faible ; l'offbeat, les triolets et le swing sont des alternatives | Bonedo (2024) | pratique de producteur | E2 pratique ; E0–E1 comme règle de genre |
| Un squelette « kick sur chaque temps, basse sur la 8e à contretemps » est une option classique, pas toute la psytrance | Myloops ; Bonedo (qui dit l'inverse pour le rolling) | pratique, en tension | E2 pratique ; contradiction à conserver |
| Sur TB-303, accents, slides et motifs de longueur impaire modifient le groove | Roland (2025) | pratique/fabricant | E2 pour l'outil ; E1 pour la culture acid |
| Full-On = haute énergie pour pics ; Twilight = sombre ; Darkpsy = plus lourd, ≈ 148+ BPM ; Forest = organique/complexe, proche du darkpsy ; Progressive = 130–142 BPM, slow-burning | Ektoplazm (pages de style) | taxonomie de curation | E1 |
| Free tekno ≈ 150–185 BPM, kick répétitif ; Tribe ≈ 150–180 BPM, kick parfois très bas, percussions « galopantes » | Wikipédia EN/FR (pages signalées) | encyclopédie communautaire | E1 (piste) |
| Hardtek ≈ 160–190 BPM, kick central au traitement variable, basses répétitives/rebondissantes/contretemps | Cheperz ; Vinylbleu (160–185) | blogs spécialisés | E1–E2 (vocabulaire, hypothèses) |
| Frontière Tribe/Hardtek floue et classification subjective | Vinylbleu ; Cheperz | témoignage | E1 |
| 8/11 morceaux à pouls identique sur 3 fenêtres ; 4 BPM déclarés retrouvés à ≤ 0,7 BPM | Mesures v3 | mesure computationnelle | E1–E2 (corpus) |
| 30–250 Hz porte 73,2–93,5 % de l'énergie selon les morceaux | Mesures v3 | mesure computationnelle | E2 (corpus) |
| Continuité sub 54,3–94,0 %, non réductible à la quantité de grave | Mesures v3 | mesure computationnelle | E2 (corpus) |

---

## 4. Limites de la revue documentaire

1. **Ce n'est pas une revue systématique** : pas de protocole PRISMA, pas de double extraction, pas de recherche exhaustive en base bibliographique. Les sources ont été sélectionnées pour couvrir méthodes, pratiques et définitions de styles.
2. **Asymétrie des preuves** : les sources évaluées par les pairs (Danielsen, GrooveToolbox, GEDMAS) ne portent pas sur la tekno/psy ; les sources tekno/psy sont des netlabels, blogs, wikis signalés et tutoriels.
3. **Sources en tension** : Bonedo décrit une basse roulante en 16e, Myloops un squelette offbeat en 8e ; les deux peuvent coexister comme options, aucune ne définit le genre.
4. **Définitions de styles non stabilisées** : les plages de tempo se chevauchent (Tribe 150–160/150–180, Hardtek 160–185/160–190, Free tekno 150–185, Darkpsy 148+, Progressive psy 130–142) et les étiquettes du corpus sont des étiquettes de curation.
5. **Aucune écoute** : les sources documentaires ne remplacent pas l'écoute ; elles fournissent un vocabulaire, des hypothèses et des pratiques à tester.
