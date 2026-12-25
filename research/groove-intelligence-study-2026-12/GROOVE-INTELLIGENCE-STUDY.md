# Étude — Intelligence du groove : reconnaître, construire et modifier

**Sous-titre :** étude documentaire et computationnelle sur la cohérence du groove avec une intention stylistique — Free Tekno, Tribe, Mental Tribe, Hardtek, Acidcore, Psytrance Full-On, Darkpsy, Forest, Progressive Psy / Psygressive, Progressive Trance.

- **Version :** 0.1 (document de recherche, non publication finale)
- **Date :** 2026-12-24
- **Branche :** `research/groove-intelligence-study-2026-12`
- **Base :** `origin/main` au commit `69ef215d1bc72fcda668857e08f9f26c2cfe8047`
- **Périmètre :** dossier `research/groove-intelligence-study-2026-12/` uniquement ; aucun changement du moteur, du noyau, de la synthèse ou d'autres branches.
- **Statut de preuve :** aucune écoute humaine n'a été effectuée. Les observations sonores sont des **mesures computationnelles** sur des fenêtres explicites, complétées par des **lectures documentaires**. Les interprétations et hypothèses sont étiquetées comme telles.
- **Documents liés :** [Modèle de features du groove](GROOVE-FEATURE-MODEL.md) · [Comparaison des styles](GROOVE-STYLE-COMPARISON.md) · [Proposition de Skill v0.2](SKILL-V0.2-PROPOSAL.md) · [README](README.md) · [Annexes](annex/MEASUREMENT-PROTOCOL-AND-RESULTS.md)

---

## 0. Résumé exécutif

1. **Ce qui a été fait réellement :** lecture des textes extraits de 18 sources documentaires (articles évalués par les pairs, documentation de netlabels, tutoriels de praticiens, pages encyclopédiques) ; téléchargement de 11 morceaux sous licences Creative Commons depuis Archive.org et Ektoplazm ; mesures DSP reproductibles sur 3 fenêtres de 45 s par morceau (33 fenêtres), avec deux itérations correctives du pipeline. **Aucune écoute humaine, aucune séparation de sources, aucune analyse de la totalité d'un morceau.**
2. **Constat de méthode le plus important :** une mesure audio de grave **ne dit pas quelle couche joue** (kick, sub, bassline, percussion). Elle décrit une enveloppe et une répartition d'énergie. Toute phrase du type « la bassline est à contretemps » suppose une écoute, une séparation de sources ou une partition symbolique : ce n'est pas ce que cette étude établit.
3. **Corpus :** 11 morceaux étiquetés par des netlabels ou des uploaders (Free Tekno/Tekno, Hardtek/Tribecore, Acidcore/Mental Tekno, Mental Tekno/Tribe, Psytrance Full-On/Twilight, Darkpsy, Darkpsy/Forest, Progressive/Techno, Progressive Trance). La couverture est très inégale : 1 à 3 morceaux par famille, aucun morceau étiqueté explicitement Psygressive, un seul « Tribe » (auto-publication à provenance faible).
4. **Tempo :** pouls stable sur les trois fenêtres pour **8 morceaux sur 11** (127,6 à 195,0 BPM mesurés). Trois morceaux sont ambigus ou instables : Emix (89,9 / 181,3 / 181,3), Tura (94,8 / 191,4 / 94,8) — ambiguïté d'octave — et craptop (72,8 / 123,05 / 95,7 ; autocorrélation faible) — pouls non établi. Pour les 4 morceaux dont le BPM est déclaré par le netlabel, l'écart mesuré est inférieur à 0,7 BPM.
5. **Énergie spectrale :** pour les 11 morceaux, la part médiane du bas du spectre (30–250 Hz) dans l'énergie 30–11 000 Hz va de **73,2 % à 93,5 %** (médiane des 3 fenêtres par morceau). Ce résultat est attendu pour des musiques de danse à forte composante basse ; il ne distingue pas les styles par lui-même.
6. **Continuité du sub (30–90 Hz) :** la fraction du cycle où l'enveloppe sub reste à moins de 12 dB de son pic varie de **54,3 %** (Code Therapy) à **94,0 %** (Intra Frekish Void). Les trois morceaux psytrance mesurés (Mascalito Full-On/Twilight, Intra Frekish Void Darkpsy, Golomp Darkpsy/Forest) sont tous ≥ 90,7 %, mais Emix (91,4 %) et Tura (92,3 %) aussi ; HardWarist (69,8 %), QuimTek (78,0 %), craptop (79,8 %) et Code Therapy (54,3 %) sont plus bas. La continuité sub est donc une **dimension de politique de grave**, pas un marqueur de style ni un classement des familles. C'est une **observation de corpus (E2)** sur 11 morceaux.
7. **Contre-exemple utile :** Code Therapy (Progressive/Techno, 128 BPM) a une part 30–250 Hz très élevée (92,5 %, deuxième du corpus derrière Emix) **et** la continuité sub la plus faible (54,3 %) : un grave très énergique peut être rythmiquement modulé dans le cycle. « Beaucoup de grave » et « grave continu » sont deux dimensions distinctes.
8. **Profils de flux et triplets :** les profils de flux par bandes, ancrés sur le flux large bande, décrivent des relations de phase **entre bandes** (par exemple flux sub décalé de quelques pas par rapport au flux 90–250 Hz/aigus), mais **pas** un placement sur temps / contretemps. Les ratios de subdivision 1/3–2/3 (0,76–1,07) ne montrent aucune dominance ternaire systématique du flux de grave dans les fenêtres mesurées ; cela ne permet pas de conclure sur les fills ou les basslines ternaires décrites par les praticiens.
9. **Étiquettes de style :** les sources documentaires les plus fiables (articles évalués par les pairs) **ne portent pas sur le groove tekno/psy** ; les descriptions de styles tekno/psy proviennent de netlabels, de wikis signalés comme insuffisamment sourcés et de praticiens. Les étiquettes de style du corpus sont donc des **étiquettes de curation**, au mieux E1–E2. Aucune règle de style E3 n'est formulée dans cette étude.
10. **Réponse opérationnelle (développée dans le [modèle de features](GROOVE-FEATURE-MODEL.md)) :** reconnaître un groove = inférer un **profil de relations** (fonctions, cycle, partage du grave, articulation, microtiming, trajectoire) sous forme d'hypothèses hiérarchisées, pas coller un label. Construire un groove = choisir d'abord les **fonctions et relations** conditionnées par un profil stylistique gradué, puis générer des motifs par une grammaire paramétrique et les évaluer. Modifier un groove = appliquer des **opérateurs d'édition typés** qui préservent l'intention et les invariants, avec ajustements dépendants et contrôle humain.
11. **Ce qui manque pour E3/E4 :** plusieurs morceaux par sous-style, labels et périodes variés ; annotation de sections et de grilles par des humains ; séparation de sources validée ; écoute aveugle A/B ; réplication indépendante.

---

## 1. Objet, question et critère de succès

### 1.1 Question

Comment une intelligence musicale — humaine ou outillée — peut-elle **reconnaître**, **construire** et **modifier** un groove de manière cohérente avec une intention stylistique, sans se contenter de reproduire un pattern prédéfini (un preset, une boucle « genre », un BPM) ?

### 1.2 Décomposition

- **Reconnaître :** quels descripteurs permettent de dire ce qui fait groove dans une musique, sans confondre mesure, écoute et étiquette de genre ?
- **Construire :** quelles décisions faut-il prendre, dans quel ordre, pour qu'un groove soit cohérent avec une intention (fonction, énergie, style, section) tout en restant original et éditable ?
- **Modifier :** comment changer une caractéristique (tempo, placement, densité, politique de grave, timbre, phrase) sans détruire les relations qui portent le groove ?

### 1.3 Critère de succès

On considère qu'une réponse est **opérationnelle** si elle permet à un concepteur ou à un musicien de :

1. décrire un groove comme un ensemble de **fonctions, relations et paramètres** observables et mesurables, avec niveaux de preuve et limites ;
2. distinguer explicitement **basse** (fonction de fondation/soutien du grave) et **bassline** (organisation séquencée de hauteurs et de durées) ;
3. choisir des décisions conditionnelles pour plusieurs familles stylistiques sans universaliser à partir d'un morceau ou d'un tutoriel ;
4. proposer des transformations qui spécifient ce qui doit être conservé, ce qui doit être ajusté et ce qui doit être remis à l'humain.

### 1.4 Ce que cette étude n'est pas

- Ce n'est **pas une écoute** : aucune impression auditive n'est rapportée.
- Ce n'est **pas une analyse complète** des 11 morceaux : 135 s par morceau (3 × 45 s) ont été mesurées, soit environ 26–58 % de la durée selon les morceaux.
- Ce n'est **pas une règle de genre** : au mieux un corpus réduit et des tendances provisoires.
- Ce n'est **pas une modification du moteur HI-GTS** : aucune ligne de code du moteur, du noyau, de la synthèse ou des autres branches n'a été changée.

---

## 2. Politique de preuve et ce qui a été réellement fait

### 2.1 Niveaux de preuve utilisés

| Niveau | Définition appliquée ici | Usage permis |
|---|---|---|
| **E0** | Intuition, hypothèse de conception ou piste non testée | Piste de recherche uniquement |
| **E1** | Un cas isolé (un morceau mesuré, un témoignage, une source secondaire) | Cas documenté, jamais règle de genre |
| **E2** | Convergence de plusieurs cas indépendants ou d'un petit corpus annoté, avec sources cohérentes | Tendance provisoire dans le périmètre décrit |
| **E3** | Corpus varié (plusieurs morceaux par sous-style, labels, périodes), sources croisées, contre-exemples examinés, écoute | Règle fréquente dans un périmètre défini |
| **E4** | Réplication indépendante, corpus étendu, validation par écoute experte | Règle robuste dans un périmètre défini, jamais universelle sans preuve |

**Précision importante :** le niveau de preuve s'applique à une **affirmation**, pas à un document ni à un morceau. Une mesure reproductible sur un morceau isolé reste E1 comme cas documenté ; elle ne « monte » pas en E2 par le simple fait d'exister. L'écoute humaine est requise pour E3–E4 sur les questions de groove perçu (l'avis du [Skill v0.1](../..) est explicite sur ce point).

### 2.2 Types de connaissance et marqueurs

| Marqueur | Signification |
|---|---|
| **[D]** | Fait documenté dans une source identifiable (référence fournie) |
| **[M]** | Mesure computationnelle reproductible, sur fichier et fenêtres indiqués — **pas une écoute** |
| **[P]** | Pratique de producteur décrite par un praticien ou un fabricant ; ne vaut pas pour tout un genre |
| **[I]** | Interprétation fonctionnelle plausible |
| **[H]** | Hypothèse ou proposition de conception en attente de validation |

### 2.3 Ce qui a été réellement exécuté

- Téléchargement de 11 fichiers audio libres (7 via Archive.org, 4 via Ektoplazm) et calcul de leurs empreintes MD5/SHA-256 (`annex/measurements/manifest_probe.json`).
- Extraction et lecture des textes des sources listées en §9 (PDF et HTML convertis en texte).
- Analyse DSP avec Python 3.13.17, librosa 1.1.0, numpy 2.5.5, scipy 1.18.1 (`annex/scripts/groove_measure_v2.py`, `aggregate_v3.py`).
- **Trois itérations de méthode** : v1 (une fenêtre de 60 s à 45 %, métriques mal nommées et mal ancrées) → v2 (correction de l'ancrage de phase, renommage, 3 fenêtres) → v3 (agrégation médiane + plages sur 3 fenêtres de 45 s à 15 / 40 / 65 %, séparation des métriques robustes et exploratoires). Les défauts v1 sont documentés en §4.4 et dans l'annexe de mesure.
- Aucune écoute, aucune expérience d'écoute A/B, aucun test de séparation de sources.

---

## 3. Corpus musical

### 3.1 Tableau de synthèse

Toutes les fenêtres sont exprimées en secondes dans le fichier décodé. « Déclaré » signifie affiché par la page de sortie du netlabel ; « mesuré » est la valeur du pouls estimée par autocorrélation du flux de grave (voir §4).

| # | Artiste — Titre | Étiquette(s) de style retenue(s) | Source / licence | Durée décodée | BPM déclaré | BPM mesuré (fenêtre 1 / 2 / 3) | Statut du pouls |
|---:|---|---|---|---:|---:|---|---|
| 1 | Emix — Foxy Brown | Free Tekno / Analog Tekno | Archive.org, Type Konnection `tk018`, CC BY-NC-ND 3.0 | 305,39 s | — | 89,88 / 181,33 / 181,33 | ambigu (octave) |
| 2 | Tura — Lacedemone | Hardtek / Tribecore | Archive.org, Type Konnection `tk043`, CC BY-NC-ND 3.0 | 241,29 s | — | 94,83 / 191,41 / 94,83 | ambigu (octave) |
| 3 | Davidoid — Insanity | Acidcore / Mental Tekno | Archive.org, Type Konnection `tk032`, CC BY-NC-ND 3.0 | 330,51 s | — | 175,19 / 175,19 / 175,19 | stable |
| 4 | The HardWarist — Panic Room15 | Tribecore (Experimental / Dutchcore / Tribecore / Terror) | Archive.org, `RSKP016`, CC BY-NC-ND 3.0 NL | 273,28 s* | — | 187,93 / 187,93 / 187,93 | stable |
| 5 | QuimTek — Tribe On It 2014 b1 | Mental Tekno / Tribe (auto-déclaré) | Archive.org, auto-publication, CC BY-SA 4.0 | 485,91 s | — | 195,02 / 195,02 / 195,02 | stable |
| 6 | craptop — Corrosive | Acidcore (étiquettes : acid / acid music / acidcore) | Archive.org, `craptop_corrosive_2018-2019`, CC BY-NC-ND 4.0 | 231,00 s | — | 72,79 / 123,05 / 95,70 | instable / non établi |
| 7 | Mascalito — Rhythmical Disorder | Psytrance Full-On / Twilight | Ektoplazm, *The Twilight Zone*, CC BY-NC 4.0 | 433,60 s | 150 | 149,80 / 149,80 / 149,80 | stable |
| 8 | Intra Frekish Void — Void Momentum | Darkpsy | Ektoplazm / Psykocats, CC BY-NC-SA 4.0 | 344,13 s | 161,80 | 161,50 / 161,50 / 161,50 | stable |
| 9 | Golomp — Carnival Station | Darkpsy / Forest | Ektoplazm / Grimm Records, CC BY-NC-SA 4.0 | 546,00 s | 147 | 147,66 / 147,66 / 147,66 | stable |
| 10 | Code Therapy — Scape From Reality | Progressive / Techno (proxy imparfait) | Ektoplazm / Digital Diamonds, CC BY-NC-ND 4.0† | 474,20 s | 128 | 127,60 / 127,60 / 127,60 | stable |
| 11 | Marc Burt & Beat Doctor — Aerial Photograph (Marc Burt mix) | Progressive Trance | Archive.org, `tou220`, CC BY-SA 2.5 | 380,68 s | — | 132,51 / 132,51 / 132,51 | stable |

\* Le listing Archive.org indique 282,08 s ; le fichier décodé dure 273,28 s (voir fiche 4 et annexe corpus).
† La page Ektoplazm indique CC BY-NC-ND 4.0 ; le fichier texte joint au ZIP indique CC BY-NC-ND 3.0 (divergence signalée, non résolue).

**Fenêtres examinées (début–fin, en secondes) :**

| # | Morceau | Fenêtre 15 % | Fenêtre 40 % | Fenêtre 65 % |
|---:|---|---|---|---|
| 1 | Emix | 45,81–90,81 | 122,16–167,16 | 198,50–243,50 |
| 2 | Tura | 36,19–81,19 | 96,52–141,52 | 156,84–201,84 |
| 3 | Davidoid | 49,58–94,58 | 132,21–177,21 | 214,83–259,83 |
| 4 | HardWarist | 40,99–85,99 | 109,31–154,31 | 177,63–222,63 |
| 5 | Quimtek | 72,89–117,89 | 194,36–239,36 | 315,84–360,84 |
| 6 | craptop | 34,65–79,65 | 92,40–137,40 | 150,15–195,15 |
| 7 | Mascalito | 65,04–110,04 | 173,44–218,44 | 281,84–326,84 |
| 8 | Intra Frekish Void | 51,62–96,62 | 137,65–182,65 | 223,68–268,68 |
| 9 | Golomp | 81,90–126,90 | 218,40–263,40 | 354,90–399,90 |
| 10 | Code Therapy | 71,13–116,13 | 189,68–234,68 | 308,23–353,23 |
| 11 | Marc Burt | 57,10–102,10 | 152,27–197,27 | 247,44–292,44 |

### 3.2 Provenance et précautions

- **Archive.org, netlabels Type Konnection et Robotik-Speedcore-Killers-Productions :** items de netlabel avec métadonnées, licences et fichiers homogènes. Les étiquettes sont celles du netlabel (curation), avec parfois plusieurs styles contradictoires (HardWarist : Experimental, Dutchcore, Tribecore, Terror).
- **QuimTek :** auto-publication par « remi hettema » (2014-01-13), description « Mental Tekno Tribes », sans label ni source indépendante → **provenance faible**, confiance de style `low`.
- **craptop :** item déclaré comme improvisations hardware 2018–2019 (publié en 2024), étiquettes acid/acidcore. L'improvisation et l'absence de pouls stable sont cohérentes avec cette description sans la prouver.
- **Ektoplazm :** les styles sont ceux de la curation du portail (Full-On/Twilight, Darkpsy, Darkpsy/Forest, Progressive/Techno). La page Forest dit elle-même que le Forest reste « difficile à distinguer » du Darkpsy : les étiquettes Darkpsy et Forest ne sont pas des classes mutuellement exclusives.
- **Code Therapy :** étiqueté « Progressive/Techno », pas « Progressive Trance » ni « Psygressive ». Il sert de **proxy imparfait** pour le versant progressif, sans prétendre représenter la progressive psy dans son ensemble.
- **Marc Burt & Beat Doctor :** morceau de progressive trance de 2006 (Toucan Music) ; la description Archive.org mentionne explicitement distorsion, sidechain compression et filtres pour le mix de Beat Doctor. Le fichier analysé est identifié comme le « Marc Burt mix » par son tag ID3 ; la dénomination « Aerial Photograph A » vient du nom de fichier de travail (`tou220a`).
- **Années :** absentes des métadonnées de plusieurs items Archive.org (Emix, Tura, Davidoid) — elles ne sont pas inventées (`year: null` dans les annotations).
- **Non-redistribution :** aucun fichier audio n'est versionné. Chaque fiche donne l'URL source, la licence et les empreintes SHA-256/MD5 (`annex/measurements/manifest_probe.json`).

---

## 4. Dispositif de mesure : ce qui a été mesuré, comment, et avec quelle fiabilité

### 4.1 Pipeline v3 (celui dont les résultats sont présentés ici)

- **Entrée :** fichier MP3 téléchargé, décodé en mono à 22 050 Hz (les sources sont en 32, 44,1 ou 48 kHz ; Nyquist 11 025 Hz).
- **STFT :** `n_fft = 2048` (fenêtre d'analyse 92,9 ms), `hop = 128` (5,8 ms) ; magnitude.
- **Bandes (Hz) :** sub 30–90 ; bass 90–250 ; low-mid 250–600 ; mid 600–2 000 ; high 2 000–8 000 ; air 8 000–11 000. Ces bandes sont des conventions de travail, pas des catégories d'instruments.
- **Flux spectral par bande :** somme des différences positives de magnitude entre trames consécutives, lissée sur 3 trames. Flux « low » normalisé = z-score(flux sub) + z-score(flux 90–250 Hz).
- **Période de pouls :** maximums locaux de l'autocorrélation du flux low (retards 0,25–0,90 s, soit 66,7–240 BPM) ; cohérence de phase = |Σ flux·e^(−2πit/τ)| / Σ flux. Parmi les candidats ayant une cohérence ≥ 30 % de la cohérence maximale, on retient le **retard le plus court** dont l'autocorrélation ≥ 88 % du maximum. Ce choix privilégie le pouls perçu comme « rapide » lorsque les candidats double/demi sont proches, mais il échoue lorsque la période double est nettement mieux corrélée (Tura, Emix fenêtre 1).
- **Phase de référence :** moyenne circulaire de l'harmonique 1 du flux large bande (30–11 000 Hz) à la période estimée. **Le pas 0 est donc le pic du flux large bande, pas un temps musical.**
- **Fenêtres et agrégation :** trois fenêtres de 45 s dont le début est fixé à 15 %, 40 % et 65 % de la durée ; médiane et [min–max] des métriques par fenêtre.
- **Descripteurs :**
  - parts d'énergie spectrale par bande (`band_energy_shares`) : moyenne temporelle de |STFT|², normalisée sur 30–11 000 Hz ;
  - part « bas du spectre » = sub + bass (30–250 Hz) ; part « médiums/aigus » = mid + high (600–8 000 Hz) ;
  - continuité sub : pour chaque cycle de pouls extrait de la fenêtre, fraction des trames où l'enveloppe RMS de la bande 30–90 Hz reste à moins de 12 dB de son maximum de cycle ; moyenne sur les cycles ; « minimum relatif » = écart en dB entre le minimum et le maximum du cycle, médiane sur les cycles ;
  - profils de flux : 16 points échantillonnés par période de pouls, moyenne sur les cycles, normalisé par le maximum ; contraste = (max − min)/max ;
  - distribution du flux en 4 points : 0, 1/4, 1/2, 3/4 de la période ;
  - ratio de subdivision (exploratoire) : `(f13 + f23) / (f12 + f14 + f34) × 1,5`, où `f13` et `f23` sont le flux low aux positions 1/3 et 2/3 de la période et `f14`, `f12`, `f34` aux positions 1/4, 1/2 et 3/4 ; le facteur 1,5 compare la moyenne des deux positions ternaires à celle des trois positions binaires ;
  - densité d'onsets : pics du flux large bande normalisé (proéminence 0,06, distance minimale 8 trames ≈ 46 ms) par seconde.
- **Code et données :** `annex/scripts/groove_measure_v2.py`, `aggregate_v3.py` ; sorties `annex/measurements/summary.json` (médianes), `window_analyses.json` (33 fenêtres), tableaux `summary_table.md`, `window_table.md`, `summary_table.csv`.

### 4.2 Fiabilité des métriques — à lire avant tout chiffre

| Famille de métriques | Fiabilité pour cette étude | Ce qu'elle peut soutenir | Ce qu'elle ne peut pas soutenir |
|---|---|---|---|
| Parts d'énergie spectrale par bande | **Robuste** (stable entre fenêtres, dépend peu de la phase) | Décrire la balance spectrale d'un extrait ; comparer des extraits | Identifier l'instrument ou la fonction d'une bande ; « présence perçue » |
| Stabilité et valeur du pouls (BPM) | **Robuste si stable sur 3 fenêtres et r élevé** | Retenir un BPM mesuré (avec incertitude) ; repérer une ambiguïté | Trancher une ambiguïté d'octave sans écoute/annotation |
| Continuité du sub (30–90 Hz) | **Indicative** | Décrire si l'enveloppe sub est continue ou modulée dans le cycle | Attribuer la modulation au kick, à un gate, à la bassline ou au mastering ; mesurer une articulation fine (< 90 ms) |
| Densité d'onsets large bande | **Indicative** | Ordre de grandeur de la densité d'événements transitoires | Compter des notes, distinguer percussion et synthé, mesurer une syncope |
| Profils de flux par bande, distribution 4 points, contraste | **Exploratoire** | Relations de phase **relatives entre bandes** pour un extrait donné (ex. flux sub en retard sur flux aigus) | Placement sur temps/contretemps, « on-beat »/« off-beat », pattern de bassline ; le contraste varie fortement selon la fenêtre |
| Ratio de subdivision 1/3–2/3 vs 1/2 | **Exploratoire** | Absence ou présence d'une dominance ternaire grossière du flux low à l'échelle du pouls | Détecter des fills, des triolets locaux, une grille de 16e ou un swing ; le résultat dépend de l'ancrage de phase |
| Résidus d'onsets par rapport à une grille (`*_resid_ms*` de la v1) | **Invalidée — non utilisée** | Rien | — (artefact d'une grille mal définie et d'un ancrage erroné) |

### 4.3 Ce que la continuité sub mesure concrètement

La bande 30–90 Hz est extraite par STFT avec une fenêtre de 92,9 ms (résolution fréquentielle 10,8 Hz). L'enveloppe est donc lissée sur ~90 ms : la métrique voit des variations d'énergie à l'échelle de quelques dizaines de millisecondes, pas la forme d'attaque d'une note. Un « minimum relatif » de −8 dB signifie que, dans le cycle moyen, l'énergie sub ne descend jamais plus de 8 dB sous son pic ; un minimum de −24 dB signifie qu'elle descend de plus de 24 dB, c'est-à-dire qu'il existe une portion du cycle où le sub est nettement plus faible. Cette mesure **ne localise pas** le creux dans le temps musical (elle n'est pas alignée sur un temps) et **ne dit pas** ce qui produit le creux.

### 4.4 Corrections de méthode (v1 → v3) — contre-audit interne

| Problème identifié en v1 | Correction en v2/v3 | Conséquence |
|---|---|---|
| Le « profil 16 pas » échantillonnait 16 subdivisions d'**une période de pouls**, pas 16 pas d'une mesure ; son étiquette suggérait une grille de 16e notes. | Renommé `profiles_16` (16 points par période de pouls) ; le texte précise l'échelle. | Les profils ne décrivent pas un pattern de mesure ; aucune lecture en « pas de 16e » n'est faite. |
| `offbeat8_to_onbeat4_flux_ratio` comparait en réalité des positions 1/4 de période à des positions 1/8 de période. | Métrique supprimée ; remplacée par des ratios explicitement nommés (1/3–2/3 vs 1/2) et une distribution à 4 points. | Plus aucune métrique n'est présentée comme « on-beat/off-beat ». |
| La phase du pouls était ancrée sur le flux sub, ce qui décale tous les profils. | Ancrage sur l'harmonique 1 du flux large bande ; profil décrit relativement au pic de flux large bande. | Les positions absolues restent non métriques ; les relations inter-bandes deviennent interprétables avec prudence. |
| Les résidus d'onsets par rapport à une grille (`kick_grid_resid_ms_std`, etc.) étaient proches d'un tirage uniforme. | Champs écartés de l'analyse finale (certains restent dans les JSON pour traçabilité, signalés en annexe §2.7) ; seules la densité et les parts de flux sont utilisées. | Pas de conclusion sur le microtiming ou la régularité rythmique. |
| Une seule fenêtre de 60 s à 45 % de la durée. | Trois fenêtres de 45 s à 15 %, 40 %, 65 % ; médiane et plage. | Cas Marc Burt : la fenêtre unique v1 tombait dans une transition/breakdown ; les trois fenêtres rétablissent le corps du morceau tout en montrant la dépendance à l'arrangement. |
| Le script de stabilité ne couvrait pas Code Therapy (oubli). | `aggregate_v3.py` couvre les 11 morceaux et produit les 33 fenêtres. | Stabilité et métriques disponibles pour les 11 morceaux. |

**Limites qui restent ouvertes :** résolution temporelle limitée par la fenêtre STFT de 92,9 ms pour les basses ; pas de séparation de sources ; pas d'alignement sur une grille métrique annotée ; sélection du pouls à partir de candidats d'autocorrélation ; échantillonnage à 22 050 Hz ; fichiers MP3 de qualités et fréquences d'échantillonnage variées ; aucune écoute.

---

## 5. Fiches d'annotation des 11 morceaux

> **Avertissement commun à toutes les fiches.** `Écoute : NON effectuée`. Les « observations » sont des mesures computationnelles sur les fenêtres indiquées, dans le mix stéréo décodé en mono, sans séparation de sources. Les « interprétations » sont des hypothèses de fonction. Les fiches machine complètes, avec empreintes et champs détaillés, sont dans `annex/measurements/track-annotations.yaml`.

### Fiche 1 — Emix, « Foxy Brown »

- **Identification :** Emix — *Foxy Brown*, album/EP *Emix – Consolidated EP* (`tk018`, Type Konnection) ; année non indiquée ; fichier `Emix-FoxyBrown.mp3`.
- **Style / sous-genre :** Free Tekno / Analog Tekno ; étiquettes Archive.org : tekno, acidtekno, freetekno, analog tekno, mental tekno ; description : « emix – analog liveset – free underground tekno – machine squad soundsystem official ». Confiance : moyenne (curation netlabel).
- **Source :** <https://archive.org/details/Emix-ConsolidatedEp-Tk018> ; licence CC BY-NC-ND 3.0.
- **BPM vérifié :** aucun BPM déclaré. Mesuré : 89,88 / 181,33 / 181,33 BPM (r = 0,671 / 0,965 / 0,910). Statut : **ambigu (octave)**, aucune valeur retenue.
- **Timestamps réellement examinés :** 00:45,81–01:30,81 ; 02:02,16–02:47,16 ; 03:18,50–04:03,50 (fichier de 05:05,39).
- **Observations rythmiques et instrumentales [M] :** part 30–250 Hz 93,5 % [88,2–96,4] ; sub 79,5 %, 90–250 Hz 13,5 %, low-mid 3,9 %, médiums 2,0 %, aigus 0,6 % ; continuité sub 91,4 % [83,9–99,9], minimum relatif médian −8,8 dB ; onsets 8,76/s [8,31–8,93] ; contraste de profil sub très variable (0,10–0,95) ; ratio 1/3–2/3 vs 1/2 : 0,98 [0,86–1,04].
- **Interprétation [I] :** grave très dominant et quasi continu dans la bande 30–90 Hz ; compatible avec une fondation tenue/roulée sans grand vide de sub à l'échelle du cycle. L'ambiguïté d'octave et l'absence d'ancrage métrique ne permettent pas de parler de temps/contretemps.
- **Limites :** pas d'écoute ; pas de séparation de sources ; trois fenêtres ; pouls ambigu ; étiquette netlabel non indépendante ; année inconnue.

### Fiche 2 — Tura, « Lacedemone »

- **Identification :** Tura — *Lacedemone*, EP *Reverse Connection* (`tk043`, Type Konnection) ; année non indiquée ; fichier `Tura-Lacedemone.mp3` (le même item propose un FLAC).
- **Style / sous-genre :** Hardtek / Tribecore ; étiquettes : hardtek, hardtekno, tribecore, free tekno ; description : « hardtek/tribecore producer from Reverse Connection crew (turin) ». Confiance : moyenne.
- **Source :** <https://archive.org/details/Tura-ReversConnectionEp-tk043> ; licence CC BY-NC-ND 3.0.
- **BPM vérifié :** aucun BPM déclaré. Mesuré : 94,83 / 191,41 / 94,83 BPM (r = 0,527 / 0,513 / 0,581). Statut : **ambigu (octave)**, aucune valeur retenue.
- **Timestamps examinés :** 00:36,19–01:21,19 ; 01:36,52–02:21,52 ; 02:36,84–03:21,84 (fichier de 04:01,29).
- **Observations [M] :** part 30–250 Hz 83,1 % [76,5–84,6] ; sub 38,9 %, 90–250 Hz 40,5 % ; low-mid 6,2 %, médiums 6,8 %, aigus 4,4 % ; continuité sub 92,3 % [90,6–97,4], minimum relatif −9,4 dB ; onsets 6,76/s [6,64–6,80] ; contraste de profil sub 0,28 à 0,80 ; ratio 1/3–2/3 : 1,07 [0,98–1,16].
- **Interprétation [I] :** grave continu, réparti presque également entre sub et bande 90–250 Hz. L'alternance de période observée entre fenêtres (95 vs 191 BPM) peut refléter une structure d'accents à deux niveaux, sans être démontrée.
- **Limites :** pas d'écoute ; pas de séparation ; pouls ambigu dans deux fenêtres sur trois ; trois fenêtres ; étiquette netlabel.

### Fiche 3 — Davidoid, « Insanity »

- **Identification :** Davidoid — *Insanity*, EP *Mechanics Neurotomy* (`tk032`, Type Konnection) ; année non indiquée ; fichier `Insanity.mp3`.
- **Style / sous-genre :** Acidcore / Mental Tekno ; étiquettes : tekno, acidcore, mental tekno, mental core, acid tekno ; description : « acidcore mental tekno ep ». Confiance : moyenne.
- **Source :** <https://archive.org/details/Davidoid-MechanicsNeurotomyEp-tk032> ; licence CC BY-NC-ND 3.0.
- **BPM vérifié :** aucun BPM déclaré. Mesuré : 175,19 / 175,19 / 175,19 BPM (r = 0,510 / 0,820 / 0,593). Statut : **stable** (175,19).
- **Timestamps examinés :** 00:49,58–01:34,58 ; 02:12,21–02:57,21 ; 03:34,83–04:19,83 (fichier de 05:30,51).
- **Observations [M] :** part 30–250 Hz 73,2 % [63,2–74,4] ; sub 57,4 %, 90–250 Hz 13,8 %, low-mid 4,1 %, médiums 11,5 %, aigus 5,6 %, air 5,6 % ; continuité sub 87,3 % [86,5–89,5], minimum relatif −17,8 dB ; onsets 9,76/s [8,42–11,04] ; contraste sub 0,83, 90–250 Hz 0,80, aigus 0,61 ; flux 90–250 Hz et aigus groupés près du pas 0, flux sub aux pas 2–4 ; ratio 1/3–2/3 : 0,81 [0,67–0,92].
- **Interprétation [I] :** grave important mais moins exclusif que dans les exemples psytrance ; enveloppe sub modulée ; décalage de quelques dizaines de ms entre flux sub et flux 90–250 Hz/aigus, compatible avec une attaque percussive suivie d'une queue grave ou un départ de basse décalé.
- **Limites :** pas d'écoute ; pas de séparation ; profils de flux ancrés sur le flux large bande ; étiquette netlabel ; aucune attribution d'instrument.

### Fiche 4 — The HardWarist, « Panic Room15 »

- **Identification :** The HardWarist — *Panic Room15*, piste 03 de *The HardWarist Enforcing Tribecore EP* (`RSKP016`, Robotik-Speedcore-Killers-Productions, 2010) ; fichier `03_The_HardWarist_Panic_Room15.mp3`.
- **Style / sous-genre :** Tribecore ; étiquettes : Experimental, Dutchcore, Tribecore, Terror (Archive.org + genre ID3) ; titre de l'EP : « Enforcing Tribecore EP ». Confiance : moyenne.
- **Source :** <https://archive.org/details/RSKP016> ; licence CC BY-NC-ND 3.0 NL.
- **BPM vérifié :** aucun BPM déclaré. Mesuré : 187,93 / 187,93 / 187,93 BPM (r = 0,837 / 0,934 / 0,881). Statut : **stable** (187,93).
- **Timestamps examinés :** 00:40,99–01:25,99 ; 01:49,31–02:34,31 ; 02:57,63–03:42,63 (fichier décodé de 04:33,28).
- **Note de fichier :** le listing Archive.org indique 282,08 s ; ffprobe/librosa décodent 273,28 s. Le fichier MP3 contient une pochette embarquée (flux mjpeg) ; l'écart n'est pas résolu.
- **Observations [M] :** part 30–250 Hz 77,0 % [73,5–79,2] ; sub 53,8 %, 90–250 Hz 23,2 %, low-mid 2,4 %, médiums 7,2 %, aigus 10,7 %, air 2,6 % ; continuité sub 69,8 % [65,2–80,3], minimum relatif −23,9 dB ; onsets 8,40/s [6,91–10,20] ; contraste sub 0,69, 90–250 Hz 0,35, aigus 0,29 ; ratio 1/3–2/3 : 0,99 [0,96–1,01].
- **Interprétation [I] :** pouls solide et rapide ; bas du spectre énergique mais enveloppe sub modulée dans le cycle ; énergie relative mid/aigus la plus élevée des morceaux tekno/tribecore mesurés, compatible avec une esthétique plus percussive/bruitiste, sans attribution instrumentale.
- **Limites :** pas d'écoute ; pas de séparation ; écart de durée non résolu ; étiquettes multiples ; trois fenêtres.

### Fiche 5 — QuimTek, « Tribe On It 2014 b1 »

- **Identification :** QuimTek — *Tribe On It 2014 b1* ; fichier `quimtek+quimtektribeonit2014b1.mp3` ; auto-publication Archive.org (2014-01-13) par « remi hettema » ; description « Mental Tekno Tribes ».
- **Style / sous-genre :** Mental Tekno / Tribe (déclaration de l'uploader) ; aucune étiquette de label ni source indépendante. Confiance : **faible**.
- **Source :** <https://archive.org/details/Quimtekquimtektribeonit2014b1> ; licence CC BY-SA 4.0.
- **BPM vérifié :** aucun BPM déclaré. Mesuré : 195,02 / 195,02 / 195,02 BPM (r = 0,832 / 0,903 / 0,841). Statut : **stable** (195,02), tempo le plus élevé du corpus.
- **Timestamps examinés :** 01:12,89–01:57,89 ; 03:14,36–03:59,36 ; 05:15,84–06:00,84 (fichier de 08:05,91).
- **Observations [M] :** part 30–250 Hz 91,5 % [76,2–92,8] ; sub 30,2 %, 90–250 Hz 58,9 % (répartition inhabituelle), low-mid 3,3 %, médiums 3,4 %, aigus 1,8 %, air 0,1 % ; continuité sub 78,0 % [72,0–82,0], minimum relatif −19,2 dB ; onsets 9,80/s [8,33–10,16] ; contraste sub 0,74, 90–250 Hz 0,79, aigus 0,80 ; ratio 1/3–2/3 : 0,91 [0,88–0,92].
- **Interprétation [I] :** morceau massivement dominé par le bas du spectre, mais l'énergie est concentrée dans 90–250 Hz plutôt que sous 90 Hz (accord du grave plus haut, timbre ou mastering : hypothèses non départageables).
- **Limites :** pas d'écoute ; pas de séparation ; provenance faible (auto-publication) ; étiquette non corroborée ; trois fenêtres.

### Fiche 6 — craptop, « Corrosive »

- **Identification :** craptop — *Corrosive*, piste 02 de *craptop – Corrosive (2018-2019)*, publié le 2024-12-15 ; fichier `02 Corrosive.mp3` ; description : « Hardware improvisations, recorded in 2018-2019 ».
- **Style / sous-genre :** Acidcore (étiquettes : acid, acid music, acidcore) ; confiance **faible** (uploader, improvisation déclarée).
- **Source :** <https://archive.org/details/craptop_corrosive_2018-2019> ; licence CC BY-NC-ND 4.0.
- **BPM vérifié :** aucun BPM déclaré. Mesuré : 72,79 / 123,05 / 95,70 BPM (r = 0,687 / 0,347 / 0,287). Statut : **instable / non établi** ; aucune valeur retenue.
- **Timestamps examinés :** 00:34,65–01:19,65 ; 01:32,40–02:17,40 ; 02:30,15–03:15,15 (fichier de 03:51,00).
- **Observations [M] :** part 30–250 Hz 77,1 % [71,1–79,4] ; sub 56,0 %, 90–250 Hz 21,1 %, low-mid 12,5 %, médiums 5,8 %, aigus 4,0 %, air 0,6 % ; continuité sub 79,8 % [67,0–82,2], minimum relatif −21,1 dB ; onsets 7,27/s [5,11–7,89] ; profils de flux hétérogènes (contraste sub 0,27–0,76) ; ratio 1/3–2/3 : 0,76 [0,72–0,99].
- **Interprétation [I] :** aucun cycle de pouls stable sur les trois fenêtres ; compatible avec une improvisation hardware à tempo variable ou à pouls peu marqué, ou avec une périodicité non captée par l'autocorrélation du flux de grave. Aucune conclusion de genre.
- **Limites :** pas d'écoute ; pas de séparation ; pouls non établi ; piste improvisée ; étiquette à confiance faible ; trois fenêtres.

### Fiche 7 — Mascalito, « Rhythmical Disorder »

- **Identification :** Mascalito — *Rhythmical Disorder*, piste 01 de *The Twilight Zone* (Ektoplazm, 27 décembre 2018) ; fichier `01 - Mascalito - Rhythmical Disorder.mp3`.
- **Style / sous-genre :** Psytrance Full-On / Twilight (styles affichés par Ektoplazm). Confiance : moyenne (curation netlabel).
- **Source :** <https://ektoplazm.com/free-music/mascalito-the-twilight-zone> ; licence CC BY-NC 4.0 (page Ektoplazm).
- **BPM vérifié :** déclaré **150 BPM** (page de sortie Ektoplazm) ; mesuré 149,80 / 149,80 / 149,80 (r = 0,966 / 0,915 / 0,925), soit −0,20 BPM. Statut : **stable**.
- **Timestamps examinés :** 01:05,04–01:50,04 ; 02:53,44–03:38,44 ; 04:41,84–05:26,84 (fichier de 07:13,60).
- **Observations [M] :** part 30–250 Hz 88,0 % [84,7–91,4] ; sub 66,2 %, 90–250 Hz 21,8 %, low-mid 4,7 %, médiums 4,8 %, aigus 2,2 %, air 0,2 % ; continuité sub 92,1 % [90,4–93,3], minimum relatif −14,3 dB ; onsets 9,78/s [9,49–9,91] ; contraste sub 0,81, 90–250 Hz 0,80, aigus 0,77 ; ratio 1/3–2/3 : 0,81 [0,66–0,89].
- **Interprétation [I] :** pouls très net, conforme au BPM déclaré ; grave dominant et quasi continûment dans les 12 dB du pic de cycle ; compatible avec un grave plein et continu (kick et basse/sub aux enveloppes chevauchantes) plutôt qu'avec une alternance laissant un vide systématique dans le sub.
- **Limites :** pas d'écoute ; pas de séparation ; trois fenêtres ; étiquette Ektoplazm non indépendante ; aucune attribution de pattern de bassline.

### Fiche 8 — Intra Frekish Void, « Void Momentum »

- **Identification :** Intra Frekish Void — *Void Momentum*, piste 01 de *Synthetik Innards* (Ektoplazm / Psykocats, 24 décembre 2018) ; fichier `01 - Intra Frekish Void - Void Momentum.mp3`.
- **Style / sous-genre :** Darkpsy (Ektoplazm / Psykocats). Confiance : moyenne.
- **Source :** <https://ektoplazm.com/free-music/intra-frekish-void-synthetik-innards> ; licence CC BY-NC-SA 4.0 (page Ektoplazm).
- **BPM vérifié :** déclaré **161,80 BPM** ; mesuré 161,50 / 161,50 / 161,50 (r = 0,882 / 0,878 / 0,901), soit −0,30 BPM. Statut : **stable**.
- **Timestamps examinés :** 00:51,62–01:36,62 ; 02:17,65–03:02,65 ; 03:43,68–04:28,68 (fichier de 05:44,13).
- **Observations [M] :** part 30–250 Hz 88,0 % [87,3–89,6] ; sub 67,2 %, 90–250 Hz 20,2 %, low-mid 6,6 %, médiums 3,8 %, aigus 0,8 %, air 0,2 % ; continuité sub 94,0 % [90,6–96,6] (la plus élevée du corpus), minimum relatif −13,4 dB ; onsets 10,13/s [9,07–10,69] ; contraste sub 0,64, 90–250 Hz 0,79, aigus 0,79 ; flux 90–250 Hz et aigus près du pas 0, flux sub au pas ~3 ; ratio 1/3–2/3 : 0,92 [0,88–1,03].
- **Interprétation [I] :** profil de grave très proche de Mascalito ; décalage entre flux sub et flux 90–250 Hz/aigus compatible avec une attaque précédant la masse grave ou un léger retard du sub, sans distinction kick/basse possible.
- **Limites :** pas d'écoute ; pas de séparation ; trois fenêtres ; étiquette Ektoplazm ; profil ancré sur le flux large bande.

### Fiche 9 — Golomp, « Carnival Station »

- **Identification :** Golomp — *Carnival Station*, piste 01 de *Tribos do Mato* (Ektoplazm / Grimm Records, 14 mars 2018 ; tag ID3 année 2017) ; fichier `01 - Golomp - Carnival Station.mp3`.
- **Style / sous-genre :** Darkpsy / Forest (Ektoplazm). Confiance : moyenne ; les deux étiquettes sont attribuées simultanément et Ektoplazm reconnaît la difficulté à distinguer Forest et Darkpsy.
- **Source :** <https://ektoplazm.com/free-music/golomp-tribos-do-mato> ; licence CC BY-NC-SA 4.0.
- **BPM vérifié :** déclaré **147 BPM** ; mesuré 147,66 / 147,66 / 147,66 (r = 0,858 / 0,808 / 0,850), soit +0,66 BPM. Statut : **stable**.
- **Timestamps examinés :** 01:21,90–02:06,90 ; 03:38,40–04:23,40 ; 05:54,90–06:39,90 (fichier de 09:06,00).
- **Observations [M] :** part 30–250 Hz 81,6 % [79,3–85,8] ; sub 58,7 %, 90–250 Hz 21,3 %, low-mid 5,2 %, médiums 8,4 %, aigus 2,8 %, air 0,3 % ; continuité sub 90,7 % [88,6–93,3], minimum relatif −13,0 dB ; onsets 8,71/s [8,07–8,98] ; contraste sub 0,56, 90–250 Hz 0,59, aigus 0,24 ; ratio 1/3–2/3 : 1,01 [0,82–1,01].
- **Interprétation [I] :** même famille de mesures que les deux autres morceaux psytrance (grave dominant + sub continu), avec plus de médiums et un profil de flux plus lisse.
- **Limites :** pas d'écoute ; pas de séparation ; Darkpsy et Forest non séparables ici ; étiquette Ektoplazm ; trois fenêtres.

### Fiche 10 — Code Therapy, « Scape From Reality »

- **Identification :** Code Therapy — *Scape From Reality*, piste A1 de *Scape From Reality EP* (Digital Diamonds, `DigitalDiamonds057`, EP daté 2018-10-25 dans le texte du ZIP ; sortie Ektoplazm le 10 décembre 2018) ; fichier `01 - Code Therapy - Scape From Reality.mp3`.
- **Style / sous-genre :** Progressive / Techno (Ektoplazm) — **proxy imparfait** pour Progressive Psy / Psygressive / Progressive Trance. Confiance : moyenne pour l'étiquette, faible pour la représentativité du sous-style progressif psy.
- **Source :** <https://ektoplazm.com/free-music/code-therapy-scape-from-reality> ; licence CC BY-NC-ND 4.0 (page Ektoplazm) ; le texte joint au ZIP indique CC BY-NC-ND 3.0 (divergence non résolue).
- **BPM vérifié :** déclaré **128 BPM** ; mesuré 127,60 / 127,60 / 127,60 (r = 0,908 / 0,929 / 0,816), soit −0,40 BPM. Statut : **stable**.
- **Timestamps examinés :** 01:11,13–01:56,13 ; 03:09,68–03:54,68 ; 05:08,23–05:53,23 (fichier de 07:54,20).
- **Observations [M] :** part 30–250 Hz 92,5 % [77,8–97,8] ; sub 76,9 %, 90–250 Hz 15,3 %, low-mid 4,3 %, médiums 1,9 %, aigus 1,2 %, air 0,2 % ; continuité sub **54,3 %** [50,8–54,9] (la plus faible du corpus), minimum relatif −21,1 dB ; onsets 7,69/s [6,11–8,13] ; contraste sub 0,90, 90–250 Hz 0,82, aigus 0,59 ; flux sub concentré tôt (pas 2), flux 90–250 Hz au début (pas 0–1) ; ratio 1/3–2/3 : 0,76 [0,74–0,82].
- **Interprétation [I] :** le bas du spectre porte 92,5 % de l'énergie en moyenne, mais la bande 30–90 Hz sort des 12 dB du pic pendant près de la moitié du cycle : grave très présent et rythmiquement modulé/ouvert par intermittence. Compatible avec un sub canalisé par un gate ou un espace entre événements de grave, par opposition aux trois exemples psytrance à sub quasi continu. Ne prouve ni un placement « offbeat » ni un type de basse.
- **Limites :** pas d'écoute ; pas de séparation ; étiquette Progressive/Techno et non Psygressive ; divergence de licence ; trois fenêtres.

### Fiche 11 — Marc Burt & Beat Doctor, « Aerial Photograph (Marc Burt mix) »

- **Identification :** Marc Burt & Beat Doctor — *Aerial Photograph (Marc Burt mix)*, item Archive.org `tou220` (Toucan Music, 2006-06-26), fichier `tou220a.mp3` ; le tag ID3 indique « Aerial Photograph (Marc Burt mix) ».
- **Style / sous-genre :** Progressive Trance ; étiquettes Archive.org : trance, progressive, progressive trance, dance, house, club ; description : « melodic, progressive trance soundscape… Beat Doctor's mix adds a harder edge with distortion, sidechain compression and filters ». Confiance : moyenne (curation Archive.org, 2006).
- **Source :** <https://archive.org/details/tou220> ; licence CC BY-SA 2.5.
- **BPM vérifié :** aucun BPM déclaré. Mesuré : 132,51 / 132,51 / 132,51 (r = 0,845 / 0,799 / 0,727). Statut : **stable**.
- **Timestamps examinés :** 00:57,10–01:42,10 ; 02:32,27–03:17,27 ; 04:07,44–04:52,44 (fichier de 06:20,68).
- **Note de fenêtre :** la fenêtre unique v1 (45 % → 02:51,31–03:51,31) commençait dans une transition et tombait dans une section à faible énergie (rms 0,036–0,095 ; part 30–250 Hz 31 % ; médiums 60–73 %). La fenêtre 2 v3 inclut le début de cette transition.
- **Observations [M] :** part 30–250 Hz 86,7 % [82,8–88,4] ; sub 42,7 %, 90–250 Hz 44,1 %, low-mid 2,8 %, médiums 5,1 %, aigus 6,3 %, air 0,7 % ; continuité sub 81,0 % [65,5–89,3], minimum relatif médian −34,9 dB (le plus creux du corpus) ; onsets 6,33/s [3,93–6,93] ; contraste sub 0,89, 90–250 Hz 0,89, aigus 0,68 ; ratio 1/3–2/3 : 0,85 [0,78–0,90].
- **Interprétation [I] :** corps du morceau avec pouls stable, bas du spectre dominant, sub plus modulé que dans les exemples psytrance. La chute de la fenêtre unique v1 illustre qu'une fenêtre peut décrire une transition plutôt que le groove principal.
- **Limites :** pas d'écoute ; pas de séparation ; pas de BPM déclaré ; une fenêtre inclut une transition ; progressive trance de 2006 décrite avec sidechain/distorsion/filtres, non représentative des sous-styles psy progressifs actuels ; identité du mix déduite du tag ID3 et de la taille du fichier.

---

## 6. Lecture transversale des mesures

### 6.1 Ce que le corpus permet de comparer

| Morceau | Famille d'étiquettes | BPM mesuré (statut) | Part 30–250 Hz (médiane) | Continuité sub (médiane) | Onsets/s (médiane) |
|---|---|---:|---:|---:|---:|
| Emix — Foxy Brown | Free Tekno / Analog Tekno | 89,9 / 181,3 / 181,3 (ambigu) | 93,5 % | 91,4 % | 8,76 |
| Tura — Lacedemone | Hardtek / Tribecore | 94,8 / 191,4 / 94,8 (ambigu) | 83,1 % | 92,3 % | 6,76 |
| Davidoid — Insanity | Acidcore / Mental Tekno | 175,2 (stable) | 73,2 % | 87,3 % | 9,76 |
| HardWarist — Panic Room15 | Tribecore | 187,9 (stable) | 77,0 % | 69,8 % | 8,40 |
| QuimTek — Tribe On It 2014 b1 | Mental Tekno / Tribe | 195,0 (stable) | 91,5 % | 78,0 % | 9,80 |
| craptop — Corrosive | Acidcore | non établi | 77,1 % | 79,8 % | 7,27 |
| Mascalito — Rhythmical Disorder | Full-On / Twilight | 149,8 (stable) | 88,0 % | 92,1 % | 9,78 |
| Intra Frekish Void — Void Momentum | Darkpsy | 161,5 (stable) | 88,0 % | 94,0 % | 10,13 |
| Golomp — Carnival Station | Darkpsy / Forest | 147,7 (stable) | 81,6 % | 90,7 % | 8,71 |
| Code Therapy — Scape From Reality | Progressive / Techno | 127,6 (stable) | 92,5 % | 54,3 % | 7,69 |
| Marc Burt — Aerial Photograph (Marc Burt mix) | Progressive Trance | 132,5 (stable) | 86,7 % | 81,0 % | 6,33 |

Les plages [min–max], les parts détaillées par bande et les profils de flux figurent dans `annex/measurements/summary_table.md`, `window_table.md` et `summary.json`.

### 6.2 Régularités robustes (E1–E2)

- **[M, E2] Pouls stable et proche du BPM déclaré quand celui-ci existe.** 8 morceaux sur 11 ont un pouls identique sur les trois fenêtres (à 0,01 BPM près) ; pour les 4 morceaux à BPM déclaré par Ektoplazm, l'écart est de −0,20, −0,30, +0,66 et −0,40 BPM. Les étiquettes « stables » ne préjugent pas de l'octave perçue (l'algorithme choisit une période ; un morceau peut être perçu à la moitié ou au double).
- **[M, E2] Le bas du spectre domine dans tous les extraits mesurés** (30–250 Hz : 73,2–93,5 % de l'énergie spectrale). C'est une caractéristique partagée par les 11 morceaux, tous genres confondus.
- **[M, E2] La continuité du sub est une dimension distincte de la quantité de grave.** Les trois morceaux psytrance (Full-On/Twilight, Darkpsy, Darkpsy/Forest) combinent part 30–250 Hz de 81,6–88,0 % et continuité sub de 90,7–94,0 %. Code Therapy combine 92,5 % et 54,3 % ; HardWarist 77,0 % et 69,8 %. La corrélation entre « part de grave » et « continuité sub » est donc faible dans ce corpus.
- **[M, E2] Les profils de flux par bandes montrent des relations de phase reproductibles entre bandes dans plusieurs morceaux** : pour Davidoid, Intra et Code Therapy, le flux sub culmine 2–4 pas (sur 16) après le pic de flux large bande, tandis que le flux 90–250 Hz et/ou aigus est groupé au voisinage du pas 0. L'interprétation instrumentale reste ouverte (attaque percussive vs retard de basse vs réponse de filtre).

### 6.3 Ce qui est fragile ou non concluant

- **[M, E1] Contraste du profil de flux :** très variable selon la fenêtre pour Emix (0,10–0,95), Tura (0,28–0,80), craptop (0,27–0,76). Utilisable comme description d'une fenêtre, pas comme trait stable du morceau.
- **[M, E1] Ratio de subdivision 1/3–2/3 vs 1/2 :** médianes de 0,76 à 1,07 ; aucune supériorité nette des positions ternaires dans le flux de grave à l'échelle du pouls. Le dispositif ne voit ni les triolets locaux, ni les motifs de 16e, ni le swing, et dépend de l'ancrage de phase : **aucune conclusion** sur les basslines ternaires ou swing décrites par Bonedo.
- **[M, E1] Densité d'onsets :** 6,33–10,13 onsets/s, sans séparation des familles ; Marc Burt chute à 3,93 onsets/s dans la fenêtre incluant une transition. Ne compte pas des notes.
- **[M, E1] Ambiguïté d'octave :** Emix et Tura alternent entre période simple et double selon la fenêtre, avec des autocorrélations modérées (0,51–0,67). Ces morceaux ne peuvent pas servir de référence de tempo sans annotation ou écoute.
- **[M, E1] Attribution des couches :** aucune. Les bandes « sub » et « bass » ne sont pas le kick et la bassline ; la continuité sub peut venir du kick, d'un sub tenu, de la queue d'une basse, d'un pad, etc.

### 6.4 Lecture comparée de deux signatures de grave (exercice de prudence)

| | Mascalito — Rhythmical Disorder | Code Therapy — Scape From Reality |
|---|---|---|
| Étiquette | Psytrance Full-On / Twilight | Progressive / Techno |
| BPM | 149,80 (déclaré 150) | 127,60 (déclaré 128) |
| Part 30–250 Hz | 88,0 % [84,7–91,4] | 92,5 % [77,8–97,8] |
| Continuité sub | 92,1 % [90,4–93,3] ; min. relatif −14,3 dB | 54,3 % [50,8–54,9] ; min. relatif −21,1 dB |
| Ce que l'on peut dire [M] | le sub reste presque toujours à moins de 12 dB de son pic de cycle | le sub sort des 12 dB du pic pendant près de la moitié du cycle, tout en restant très énergique en moyenne |
| Ce que l'on peut proposer comme interprétation [I, H] | politique de grave « plein/continu » (kick et basse/sub qui se chevauchent ou se relaient sans grand creux sub) | politique de grave « canalisée » (le sub est ouvert par intermittence : gate, espace rythmique, enveloppe courte) |
| Ce que l'on ne peut PAS dire | que la bassline est « rolling » sur des 16e, ni quelle couche occupe le sub | que la basse est « offbeat », ni qu'elle est jouée en contretemps du kick |

Cet exemple montre le niveau de conclusion que l'étude autorise : des **signatures de grave** descriptives, traduisibles en hypothèses de politique de grave, à confirmer par écoute et séparation de sources.

---

## 7. Réponse opérationnelle : reconnaître, construire, modifier

Cette section donne la réponse synthétique ; le détail formel (ontologie, schémas, catalogue de features, grammaire, opérateurs) est dans [GROOVE-FEATURE-MODEL.md](GROOVE-FEATURE-MODEL.md).

### 7.1 Reconnaître

1. **Ne pas commencer par l'étiquette.** Une étiquette de style est une hypothèse de curation, pas une observation. Le profil de groove se décrit d'abord par des faits : pouls et stabilité, hiérarchie métrique, couches et fonctions, positions et durées, articulation, partage du grave, relations, trajectoire.
2. **Produire un profil de groove multi-hypothèses :** `(pouls, hiérarchie) × (fonctions actives) × (relations) × (politiques de grave) × (microtiming/articulation) × (trajectoire)`, chaque élément portant son type de preuve (écoute, mesure, source, inférence) et sa confiance.
3. **Mesurer ce qui est mesurable sans le surinterpréter :** BPM avec statut d'ambiguïté ; parts spectrales ; continuité du sub ; densité d'onsets ; profils de flux **relatifs** ; puis, seulement avec des données symboliques ou une séparation validée, positions sur grille, gates, accents, hauteurs, microtiming.
4. **Faire correspondre aux profils stylistiques de façon conditionnelle :** lister les traits compatibles, les conflits, et refuser de conclure quand le faisceau est mince (ex. QuimTek : étiquette auto-déclarée ; craptop : pouls non établi).

### 7.2 Construire

1. **Intention** : fonction de la section (installation, plateau, montée, break, reprise), énergie, famille stylistique et variante, contraintes (tempo, tonalité, densité, place pour la voix, etc.), liberté laissée au système.
2. **Plan de relations avant les motifs** : quelles fonctions sont actives ? qui porte la fondation ? comment le kick et la basse/sub se partagent-ils le grave (fusion, alternance, chevauchement, ducking) ? quelle relation porte le mouvement (roulement continu, alternance avec espace, contrepoint acid, accent percussif) ? quelle est la politique d'absence (où le système a-t-il le droit de ne rien mettre) ?
3. **Grammaire paramétrique du cycle** : positions sur une grille (binaire, ternaire, mixes), durées relatives au pas, accents, slides, enveloppes, hauteurs ; les motifs sont tirés dans des distributions conditionnées par la fonction et le profil, pas copiés d'un preset.
4. **Articulation et timbre comme porteurs du rythme** : le gate, l'attaque, la queue et le partage de bande décident si le grave est continu ou creusé ; un même motif avec une autre enveloppe change de politique de grave.
5. **Trajectoire de phrase** : répétition avec microvariations, soustraction, fills conditionnels, montée/retrait ; éviter la variation gratuite et le statique absolu ; l'absence et le retrait sont des choix.
6. **Évaluation** : contrôles déterministes (timing, collisions, fondation présente, contraintes du profil), mesures audio descriptives, puis **écoute humaine** (protocole A/B aveugle) — jamais un score unique.

### 7.3 Modifier

Chaque modification est un **diff explicite** : `{opérateur, cible, paramètre, invariants à préserver, ajustements dépendants, contrôles, rationale}`.

- Exemples : changer le tempo sans changer les proportions rythmiques mais en réajustant les constantes en ms (hold/release de ducking, délais) ; déplacer la basse de l'alignement vers l'espace sans casser la fondation (ajuster l'enveloppe du sub, le gate, la queue du kick) ; remplacer une politique de grave (kick+sub continu → kick+sub canalisé) ; changer le timbre d'une couche (sub sinus → scie filtrée → 303) en réévaluant l'occupation des bandes et le masquage ; ajouter un fill de fin de phrase sans transformer le motif de base ; mélanger deux influences stylistiques par axes et par phrases.
- **Règle d'or :** une modification qui contredit un invariant stylistique visé n'est pas appliquée silencieusement ; elle est signalée comme tension à arbitrer par l'humain.
- **Réversibilité** : toute opération doit pouvoir être annulée et doit dire ce qu'elle a changé (paramètres et relations).

### 7.4 Application au corpus : ce que chaque famille autorise à dire

| Famille | Ce que le corpus + les sources permettent de proposer | Niveau | Ce qui reste à vérifier |
|---|---|---|---|
| Free Tekno / Tekno | Pouls rapide (150–185 BPM documenté ; 181 BPM mesuré sur 2 fenêtres), grande place du grave, continuité sub compatible avec un grave tenu ; étiquettes plurielles (analog, acid, mental) | E1–E2 | Écoute, plus de morceaux, séparation kick/basse |
| Tribe / Mental Tribe | Sources fragiles (wikis peu sourcés, blog vendeur) ; le seul morceau « Tribe » est une auto-publication à 195 BPM, grave concentré en 90–250 Hz | E1 (E0 pour le sous-style) | Corpus dédié, sources de terrain |
| Hardtek / Tribecore | Tempo élevé (160–190 BPM documenté ; HardWarist 187,9 BPM stable, Tura 191,4 BPM sur une fenêtre mais ambigu en octave) ; kick central ; traitements variés ; HardWarist à sub modulé et mid/aigus élevés | E1–E2 | Multiplier les morceaux, séparer kick/basse |
| Acidcore | Étiquettes multiples (acidcore, mental tekno, acid tekno) ; Davidoid 175 BPM stable ; craptop non concluant | E1 | Corpus acidcore dédié (303, lignes acides, etc.) |
| Psytrance Full-On / Twilight | 149,8 BPM stable = 150 déclaré ; grave dominant et sub continu ; options de production documentées (basse courte 16e avec première note plus faible, offbeat, triolets, swing) | E2 pour l'observation ; E2/E3 pour la technique ; E0–E1 pour la règle de genre | Écoute, séparation, plusieurs morceaux, variantes twilight |
| Darkpsy | 161,5 BPM stable = 161,8 déclaré ; grave dominant + sub très continu ; flux sub décalé par rapport aux aigus | E2 | Idem + sous-styles (psycore, hi-tech) |
| Forest | Même famille de mesures que Darkpsy ; étiquettes Darkpsy et Forest attribuées au même morceau ; Ektoplazm dit la distinction difficile | E1 | Corpus Forest avec étiquettes indépendantes |
| Progressive Psy / Psygressive | **Non couvert** : aucun morceau étiqueté ainsi ; Code Therapy (Progressive/Techno) sert de proxy | E0 | Corpus dédié indispensable |
| Progressive Trance | Marc Burt 2006 : 132,5 BPM stable, part 30–250 Hz 86,7 %, sub modulé, densité d'onsets faible ; description de sidechain/distorsion/filtres | E1 | Corpus contemporain, écoute |

---

## 8. Limites, contre-audit et programme de validation

### 8.1 Limites de l'étude

1. **Absence d'écoute.** Aucune affirmation de perception, de « ressenti », de qualité ou de pattern audible n'est faite. Les hypothèses de fonction (kick, sub, basse) restent non validées.
2. **Taille et couverture du corpus.** 11 morceaux, 1 à 3 par famille ; aucun morceau explicitement Psygressive ni Progressive Psy ; un seul « Tribe » (provenance faible) ; deux morceaux Acidcore dont un au pouls non établi ; styles attribués par des netlabels ou uploaders.
3. **Fenêtres.** 3 × 45 s par morceau ; une seule fenêtre peut tomber dans une transition (cas Marc Burt) ; la médiane sur 3 fenêtres ne remplace pas une analyse par sections.
4. **Mesures.** Pas de séparation de sources ; STFT à fenêtre 92,9 ms pour le grave ; profils ancrés sur le flux large bande, pas sur une grille métrique ; pouls estimé par autocorrélation avec une règle de sélection discutable ; ratios ternaires exploratoires.
5. **Fichiers.** MP3 de débits, fréquences d'échantillonnage et origines variés ; rééchantillonnage à 22,05 kHz ; écart de durée non résolu pour HardWarist.
6. **Sources documentaires.** Les sources les plus solides (Danielsen et al., GrooveToolbox, GEDMAS) ne portent pas sur le groove tekno/psy ; les sources tekno/psy sont surtout des netlabels, wikis signalés, blogs et tutoriels. Les affirmations historiques et stylistiques sont donc E1–E2.

### 8.2 Points de contre-audit (à traiter par un auditeur)

- **CA-1 — Phase et sémantique des profils.** Le pas 0 est le pic du flux large bande, pas un temps ; aucun profil ne doit être lu comme « sur le temps » ou « à contretemps ». Les descriptions de type « flux sub au pas 3 » sont relatives au flux large bande.
- **CA-2 — Continuité sub et période.** Pour Emix et Tura, les fenêtres n'ont pas la même période (simple vs double) ; la continuité médiane agrège donc des cycles de durées différentes. Les valeurs restent descriptives, mais ne doivent pas être comparées directement à des morceaux à période stable sans réserve.
- **CA-3 — BPM et octave.** Le BPM mesuré est un période de pouls algorithmique ; il peut être le double ou la moitié du tempo perçu. Seuls les morceaux « stables » sont cités avec une valeur ; les autres sont signalés ambigus.
- **CA-4 — Contrastes instables.** Le contraste de profil de flux varie fortement selon la fenêtre (Emix, Tura, craptop) : ne pas l'utiliser comme trait de style.
- **CA-5 — Ratio ternaire.** Le ratio 1/3–2/3 ne teste qu'une dominance grossière à l'échelle du pouls ; il ne permet pas de conclure sur les triolets ou le swing enseignés par les praticiens.
- **CA-6 — Taille de l'échantillon.** Toute lecture par famille repose sur 1 à 3 morceaux ; les tendances E2 sont provisoires et conditionnées aux étiquettes de curation.
- **CA-7 — Sources wikis et blogs.** Les pages Wikipédia « Free tekno » et « Tribe (musique) » portent des bandeaux de maintenance ; Vinylbleu est un blog de vendeur ; Cheperz est un blog spécialisé. Ils fournissent des pistes et du vocabulaire, pas des règles.
- **CA-8 — Attribution.** Aucune observation ne distingue kick, sub, bassline, acid line ou percussion. Les interprétations correspondantes sont explicitement marquées [I]/[H].
- **CA-9 — Licence.** Divergence BY-NC-ND 4.0 (page Ektoplazm) vs 3.0 (texte du ZIP) pour Code Therapy ; aucun audio n'est redistribué.

### 8.3 Ce qu'il faudrait pour passer à E3/E4

1. **Corpus :** au moins 5–10 morceaux par sous-style, plusieurs labels, périodes et artistes ; inclure des cas limites et des hybrides ; faire annoter les styles par des praticiens indépendants.
2. **Écoute et annotation :** écoute multi-passages avec timestamps et grille d'annotation (Skill v0.2 §11), au moins deux auditeurs, mesure de l'accord inter-juges.
3. **Grille et sections :** annotation manuelle de la grille (temps, mesures), des sections, des motifs de chaque couche ; alignement des mesures audio sur cette grille.
4. **Séparation de sources validée :** séparer kick/basse/percussions et vérifier contre le mix original ; sinon, usage de stems ou de projets symboliques.
5. **Mesures bar-synchrones :** profils par mesure (16e notes, 8e, triolets), microtiming en ms par couche, gates et accents ; validation perceptuelle des métriques (cf. GrooveToolbox).
6. **Écoute A/B :** protocole aveugle sur des générations contrastées, évaluation par dimensions (cohérence stylistique, cohérence locale, groove, évolution, diversité, contrôle, robustesse, qualité sonore), commentaires qualitatifs.
7. **Réplication indépendante :** ré-exécuter le pipeline sur un autre corpus et comparer les conclusions.

---

## 9. Sources

### 9.1 Sources méthodologiques et théoriques

| Référence | Ce qu'elle soutient ici | Niveau | Limite |
|---|---|---|---|
| Danielsen, A., Johansson, M., Brøvig, R., Sandvik, B. & Bøhler, K. K. (2023). « Shaping rhythm: timing and sound in five groove-based genres ». *Popular Music* 42(1), 20–41. DOI [10.1017/S0261143023000041](https://doi.org/10.1017/S0261143023000041) | Le groove combine grille serrée et micro-ajustements (ms), pockets de swing (≈ 22–40 %), délais de piste, sidechain, transitoires, forme d'attaque, timbre, intensité relative ; le groove est multiparamétrique et façonné au niveau micro | E2–E3 pour la théorie générale du groove | Ne porte pas spécifiquement sur tekno/psy ; entretiens avec producteurs EDM |
| Bruford, F., Lartillot, O., McDonald, S. & Sandler, M. (2020). « Multidimensional Similarity Modelling of Complex Drum Loops using the GrooveToolbox ». *ISMIR 2020*, 262–269. <https://program.ismir2020.net/static/final_papers/211.pdf> | Outil symbolique de features rythmiques/microtiming validées perceptuellement pour la similarité de boucles de batterie | E2–E3 pour la méthode (outil symbolique) | Boucles de batterie symboliques, pas d'audio mixte ni de genres tekno/psy |
| Anderson, C., Eigenfeldt, A. & Pasquier, P. (2013). « The Generative Electronic Dance Music Algorithmic System (GEDMAS) ». AAAI Technical Report WS-13-22. | Corpus EDM transcrit à la main (100 morceaux : Breakbeat, House, Dubstep, Drum and Bass ; 24 Breakbeat utilisés), génération probabiliste/Markov ; exemple d'approche par corpus | E1–E2 pour la méthode de génération | Ne couvre ni tekno ni psytrance ; approche par corpus/patterns, différente d'une grammaire de relations |
| Grynszpan, E. (2000). « Une fête parallèle ». *Chimères* 40, 1–14. <https://www.persee.fr/doc/chime_0986-6035_2000_num_40_1_1198> | Contexte historique/culturel des free parties | E2 pour le contexte | Pas d'analyse de groove |
| Petiau, A. (2015). « Free Parties and Teknivals: Gift-Exchange and Participation on the Margins of the Market and the State ». *Dancecult* 7(1). <https://dj.dancecult.net/index.php/dancecult/article/view/676> | Free parties/teknivals comme économie du don et participation ; contexte culturel de la free tekno | E2–E3 pour le contexte anthropologique | Pas d'analyse musicale |

### 9.2 Sources techniques et de production

| Référence | Ce qu'elle soutient ici | Niveau | Limite |
|---|---|---|---|
| Bonedo — Pascal Blunk, « Psytrance produzieren Workshop #1: Kick, Bass, Percussion », 10.04.2024. <https://www.bonedo.de/artikel/psytrance-produzieren-workshop-1-kick-bass-percussion/> | Bassline psytrance souvent en notes courtes de 16e ; attaque haute fréquence par enveloppe de filtre ; première note plus faible favorisant la fusion avec la queue du kick ; accord basse/kick ; alternatives : offbeat (fréquent en progressive psy), triolets, swing ; variation par vélocités, sauts, omissions | E2 comme pratique de producteur | Un tutoriel, pas une règle de genre |
| Myloops, « Psytrance Kick and Bass: A Frequency-by-Frequency Lock-In Guide » (page consultée en 2026). <https://www.myloops.net/how-to-make-psytrance-kick-and-bass-work-together> | Partage spectral kick ≈ 30–90 Hz / basse ≈ 90–250 Hz ; retard positif de la basse (5–15 ms) ; ducking à enveloppe rapide (30–50 ms) ; « kick on every quarter and bass on the offbeat eighth — the classic bouncing pulse » ; l'offbeat n'est qu'un squelette (fills, 16e, notes tenues, silences) | E2 comme pratique de producteur | Généralise « la psytrance » à partir d'un sous-style classique ; en tension avec Bonedo (basse 16e/roulée) |
| Roland Articles — Christian Moraga, « Mastering the TB-303 Sequencer in Roland Cloud », 3 mars 2025. <https://articles.roland.com/mastering-the-tb-303-sequencer-in-roland-cloud/> | Accents et slides sur TB-303 ; patterns de longueur impaire (9, 11, 13 pas) créant un décalage polyrythmique ; swing et chaînage de patterns | E2 comme pratique/fabricant | Spécifique à la TB-303 et à la culture acid ; pas une règle de genre |
| Ektoplazm, pages de style [Full-On](https://ektoplazm.com/style/full-on), [Darkpsy](https://ektoplazm.com/style/darkpsy), [Forest](https://ektoplazm.com/style/forest), [Progressive](https://ektoplazm.com/style/progressive) ; [The Beginner's Guide to Ektoplazm](https://ektoplazm.com/blog/a-beginners-guide-to-ektoplazm) | Définitions de curation : Full-On énergique pour pics ; Darkpsy plus lourd, ≈ 148 BPM et plus ; Forest « murky, organic, complex », extension du darkpsy difficile à distinguer ; Progressive « slow-burning », 130–142 BPM ; Twilight = full-on sombre | E1 (taxonomie d'un netlabel) | Curation non indépendante, non validée |
| Pages de sortie Ektoplazm (Mascalito, Intra Frekish Void, Golomp, Code Therapy) | BPM déclarés (150 ; 161,80 ; 147 ; 128), styles, dates, labels, licences | E1–E2 pour les métadonnées | BPM déclaré non garanti ; étiquettes de curation |

### 9.3 Sources de contexte sur les styles tekno (à manier avec prudence)

| Référence | Ce qu'elle soutient ici | Niveau | Limite |
|---|---|---|---|
| Wikipédia EN, « Free tekno ». <https://en.wikipedia.org/wiki/Free_tekno> | Terme free tekno/tekno/freetekno/hardtek ; musique des free parties européennes ; 150–185 BPM ; kick répétitif ; distorsion par clipping moins fréquente que dans la mainstyle hardcore ; samples trancey et porosité avec la scène psytrance ; histoire (Spiral Tribe, tribe) | E1 | Bandeau « needs more citations » ; pas une source musicologique |
| Wikipédia FR, « Tekno » et « Tribe (musique) ». <https://fr.wikipedia.org/wiki/Tekno> · <https://fr.wikipedia.org/wiki/Tribe_(musique)> | Sous-genres (hardtek, tribecore, mentalcore, acidcore, mentaltribe…) ; tempo 150–185 BPM ; kick tribe souvent plus rond/moins saturé, parfois simple trame de fond laissant la percussion créer un rythme « galopant » ; mentalcore ≈ 170 BPM, kick distordu dominant ; TB-303/TR-909 courants | E1 | Bandeaux de maintenance/références ; définitions communautaires |
| Cheperz, « Hardtek : origines, sonorités et évolution ». <https://www.cheperz.org/hardtek.html> | Hardtek ≈ 160–190 BPM, variable ; kick central et traitement variable ; basses répétitives, rebondissantes ou en contretemps ; boucles évolutives, breaks, samples | E1–E2 (pratique/blog spécialisé) | Source secondaire, pas de données |
| Vinylbleu, « Tribe vs Hardtek : quelles différences ? », 19/02/2026. <https://www.vinylbleu.fr/infos/49-difference-tribe-hardtek> | Discours de scène : Tribe ≈ 150–160 BPM, organique/hypnotique, kick rond ; Hardtek ≈ 160–185 BPM, impact, kick sec, basses massives ; « la frontière est parfois floue, la classification souvent subjective » | E1 (témoignage/blog de vendeur) | Explicitement subjectif ; aucun intérêt comme mesure |

**Règle de maintenance :** toute affirmation reprise dans un profil stylistique doit indiquer sa source, son passage ou sa mesure, son périmètre, son niveau de preuve et ses limites. Une référence bibliographique seule ne constitue pas une preuve. Les détails, extraits et évaluations figurent dans [annex/CORPUS-AND-SOURCES.md](annex/CORPUS-AND-SOURCES.md).

---

## 10. Annexes

- [README](README.md) — carte du dossier et résultats clés.
- [GROOVE-FEATURE-MODEL.md](GROOVE-FEATURE-MODEL.md) — ontologie, features, grammaire, opérateurs de modification, évaluation.
- [GROOVE-STYLE-COMPARISON.md](GROOVE-STYLE-COMPARISON.md) — synthèse par famille stylistique et tableau comparatif.
- [SKILL-V0.2-PROPOSAL.md](SKILL-V0.2-PROPOSAL.md) — proposition de Skill v0.2 : changelog, plan de sections, révisions substantielles, critères d'acceptation et décisions attendues.
- [annex/CORPUS-AND-SOURCES.md](annex/CORPUS-AND-SOURCES.md) — manifeste du corpus, fiches sources, remarques de provenance et de licence.
- [annex/MEASUREMENT-PROTOCOL-AND-RESULTS.md](annex/MEASUREMENT-PROTOCOL-AND-RESULTS.md) — protocole détaillé, tableaux par fenêtre, historique des versions, reproduction.
- `annex/measurements/` — sorties JSON, CSV, Markdown et YAML.
- `annex/scripts/` — scripts exécutés (analyse, agrégation, manifeste, métadonnées, mise en forme).
