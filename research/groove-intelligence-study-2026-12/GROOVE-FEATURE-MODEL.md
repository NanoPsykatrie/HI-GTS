# Modèle de features, grammaire et opérateurs du groove

**Étude :** `research/groove-intelligence-study-2026-12` · **Version du modèle :** 0.1 (proposition de recherche) · **Date :** 2026-12-24

**Documents liés :** [Étude](GROOVE-INTELLIGENCE-STUDY.md) · [Comparaison des styles](GROOVE-STYLE-COMPARISON.md) · [Proposition de Skill v0.2](SKILL-V0.2-PROPOSAL.md) · [Protocole de mesure](annex/MEASUREMENT-PROTOCOL-AND-RESULTS.md)

> **Statut.** Ce document est une **proposition de modèle** destiné à être discuté, testé et repris dans le Skill v0.2. Ce n'est ni une théorie musicale définitive, ni une spécification du moteur HI-GTS, ni un ensemble de règles de genre validées. Les éléments étiquetés **[H]** sont des hypothèses de conception ; ceux étiquetés **[M]** proviennent des mesures de l'étude ; **[D]** d'une source documentaire, **[P]** d'une pratique de producteur ou de fabricant, **[I]** d'une interprétation.

---

## 0. Réponse en une page

**Reconnaître un groove** ne consiste pas à lui coller une étiquette de style ni à estimer un BPM. C'est produire un **profil de groove** explicite : un ensemble de fonctions actives, de relations entre couches, de paramètres rythmiques et timbraux, de politiques de grave et de trajectoire de phrase, chacun avec sa provenance (mesure, symbole, écoute, source, inférence), son niveau de preuve et ses alternatives. Quand les preuves manquent, le profil doit le dire et s'abstenir plutôt que d'inventer une attribution.

**Construire un groove** ne consiste pas à choisir un motif prédéfini ni à tirer chaque paramètre indépendamment dans une plage de style. C'est partir d'une **intention** (fonction de section, énergie, famille stylistique et variante, contraintes, liberté laissée) puis décider, dans l'ordre : les fonctions et les relations → le cadre de pouls et de grille → l'architecture du grave → les espaces de motifs contraints (grammaire) → l'articulation et le timbre → la trajectoire de phrase → l'évaluation. Le motif est une **actualisation** d'une grammaire de relations, pas le point de départ.

**Modifier un groove** ne consiste pas à remplacer un preset par un autre. C'est appliquer un **diff d'édition typé** : un opérateur, une cible, des paramètres, des invariants à préserver, des ajustements dépendants, des contrôles et une procédure d'annulation. Si une modification entre en conflit avec un invariant déclaré ou un trait stylistique visé, le système expose la tension et demande un arbitrage humain au lieu de la masquer.

Ces trois opérations partagent le même objet : le **profil de groove relationnel** (§2–§4). La grammaire (§5) et les opérateurs (§8) sont les moyens de le construire et de le transformer.

---

## 1. Pourquoi un preset échoue

Un preset de groove (« kick sur chaque temps, basse sur la contretemps », « rolling bassline en 16e », « boucle acid à 175 BPM ») encode une **forme observable** sans son contexte de fonctions ni ses relations. Il échoue pour cinq raisons distinctes :

1. **Il confond patron et fonction.** Le même patron de basses peut être fondation, contrepoint ou remplissage selon ce que fait le kick et selon l'enveloppe. Le même kick peut être fondation ou simple repère métrique.
2. **Il confond position et perception.** « Offbeat » est une position sur une grille ; « rolling » décrit une impression liée à l'enchaînement, au gate, à l'attaque et au partage de bande. Une basse à contretemps peut ne pas « rouler » ; une basse sur le temps peut rouler.
3. **Il fige des réglages dépendants du tempo.** Un hold de ducking de 30–50 ms, un retard de 5–15 ms ou un release de 80 ms ne se transposent pas tels quels de 128 à 180 BPM : leur effet rythmique change. Un preset ne recalcule pas ces dépendances.
4. **Il universalise une option.** Un tutoriel peut décrire un squelette offbeat (Myloops) pendant qu'un autre décrit une basse roulante en 16e (Bonedo) ; les deux sont des options documentées, aucune n'est « le genre ».
5. **Il rend la modification destructive.** Sans invariants déclarés, remplacer un motif par un autre ou déplacer une couche casse la fondation, la complémentarité kick/basse ou la continuité du grave sans que le système puisse le détecter.

Le modèle proposé remplace le preset par une **grammaire conditionnelle** : des fonctions, des relations, des espaces de contraintes et des preuves. La génération peut être aléatoire à l'intérieur de cet espace, mais elle n'est jamais sans plan.

---

## 2. Ontologie : de quoi parle-t-on ?

### 2.1 Entités de base

| Entité | Définition opérationnelle | Exemples | À ne pas confondre avec |
|---|---|---|---|
| `Intention` | Brief musical : usage, fonction de section, énergie, style visé et variante, contraintes, liberté | « section de plateau, 145–152 BPM, full-on twilight, sub plein, place pour un lead » | Un style entier ou une étiquette |
| `Pièce` / `Section` | Objet musical et unité fonctionnelle temporelle (intro, installation, plateau, montée, break, reprise, sortie) | Relevé, drops, breakdown | Une fenêtre d'analyse arbitraire |
| `PulseFrame` | Hypothèses de pouls, mesure, subdivisions, microtiming et ancrage de grille | 150 BPM, 4/4, division binaire, swing modéré | Le BPM seul |
| `Layer` | Piste ou source sonore identifiable (au sens symbolique ou de production) | Piste kick, piste sub, synthé 303, bus percussion | Une fonction ou une bande de fréquences |
| `Event` | Événement musical daté : début, durée, hauteur, vélocité/accent, paramètres d'articulation | Note de basse, coup de kick, slide | Un pic de flux spectral détecté dans l'audio |
| `Voice` / `Part` | Ensemble structuré d'événements pouvant traverser plusieurs sources ou fonctions | Ligne de basse, motif de kick, motif acid | Une piste unique obligatoire |
| `Pattern` | Configuration d'événements répétée ou récurrente à l'échelle d'un cycle ou d'une phrase | Motif de 16 pas, motif de 13 pas | Une fonction ou un style |
| `BassFunction` (**BASSE**) | Fonction de fondation et/ou de soutien du grave, remplie par une ou plusieurs couches, avec ou sans motif de hauteurs | Fondation portée par kick + queue de sub ; soutien par basse tenue | Une piste « Bass », une bassline |
| `Bassline` (**BASSLINE**) | Organisation séquencée de hauteurs et de durées (notes, silences, accents, tenues, slides) portée par une ou plusieurs sources | Ligne acid, ligne roulante en 16e, motif offbeat | La fonction de fondation elle-même |
| `Relation` | Contrainte ou couplage entre deux entités (couches, événements, bandes, fonctions) | Alternance kick/basse, chevauchement d'enveloppes, ducking, partage 30–90/90–250 Hz, réponse | Un traitement appliqué à une seule couche |
| `LowEndPolicy` | Politique d'organisation du grave : qui porte quoi, avec quelle continuité, quels espaces, quelles enveloppes | Grave plein/continu ; grave canalisé par intermittence ; alternance avec espace | Un genre ou un timbre |
| `GrooveProfile` | Profil relationnel complet d'un extrait ou d'une pièce (§4.6) | Profil mesuré de Mascalito, hypothèse de travail pour une génération | Une étiquette de style |
| `StylisticProfile` | Distribution conditionnelle de décisions et de règles pour un périmètre stylistique daté et sourcé | Profil « Full-On / Twilight, pratique documentée 2018–2026 » | Une moyenne de paramètres |
| `EvidenceClaim` | Affirmation + source/méthode + périmètre + niveau E0–E4 + limites | « Continuité sub observée 92,1 % sur 3 fenêtres » | Une opinion ou une citation |
| `EditOperation` | Transformation typée d'un plan ou d'un événement avec invariants et contrôles | `change_low_end_policy`, `shift_layer_phase` | Un remplacement de preset |

### 2.2 BASSE et BASSLINE : deux plans à ne jamais fusionner

**Définition retenue (rappel du Skill v0.1, précisée ici) :**

- **BASSE** = une ou plusieurs **fonctions** de fondation et de soutien du grave. Elle répond à : *qui porte le poids du grave, comment est-il réparti dans le temps et dans le spectre, qu'est-ce qui soutient la pulsation dans le bas du spectre ?* Elle peut être remplie par le kick, un sub tenu, la queue d'une basse, un pad, un bus commun, ou une combinaison. Elle n'implique aucune séquence de hauteurs.
- **BASSLINE** = une **organisation séquencée** d'événements de hauteur et de durée (notes, silences, accents, tenues, slides), portée par une ou plusieurs sources. Elle implique une partition symbolique ou implicite : *quelles notes, à quels moments, pendant combien de temps, avec quelle articulation ?* Elle peut remplir une fonction de fondation, de propulsion, de contrepoint, de motif ou plusieurs à la fois.

**Conséquences opérationnelles :**

1. Une piste étiquetée « Bass » dans un projet n'est ni automatiquement la BASSE fonctionnelle ni automatiquement une BASSLINE : elle peut n'être qu'un timbre médium, ou porter les deux à la fois.
2. Le kick peut porter la BASSE sans qu'il existe de BASSLINE perceptible. Une BASSLINE acid peut être un contrepoint auquel cas la BASSE est portée ailleurs (sub, kick, pad).
3. Une BASSLINE peut être **fonctionnellement stable** (pédale, note fixe) tout en ayant un contour mélodique, ou **mélodiquement active** sans remplir la fondation.
4. Les paramètres d'articulation (gate, attaque, release, accent, slide) appartiennent à la BASSLINE comme aux autres voix, mais leur **effet sur la BASSE** est une relation (par exemple : un release long qui chevauche le kick augmente la continuité du sub).
5. La question « quelle est la politique de grave ? » se pose **avant** « quel motif de bassline ? ». Deux morceaux peuvent avoir la même politique de grave avec des basslines différentes ; deux basslines identiques peuvent produire des politiques de grave opposées selon le gate et le partage de bande.

**Arbre de décision minimal (pour la reconnaissance ou la construction) :**

1. *Une fonction de fondation du grave est-elle requise dans cette section ?* Si non → ne pas ajouter de BASSE par automatisme ; l'absence est valide. Si oui ↓
2. *Quelles couches remplissent la fondation ?* Kick, sub, basse, queue de kick, pad, combinaison. Le noter comme `role_map`, pas comme nom de piste.
3. *Quelle politique de grave ?* Plein/continu, canalisé/modulé, alternance avec espace, dominé par le transitoire, autre ; avec paramètres de continuité cible et d'occupation des bandes.
4. *Une BASSLINE est-elle nécessaire ?* Si non → la fondation peut être portée par kick + sub/pad ; documenter l'absence de ligne. Si oui ↓
5. *Quelle fonction(s) remplit la bassline ?* Fondation, soutien, propulsion, contrepoint, motif, réponse. Une bassline peut cumuler des fonctions ; le noter explicitement.
6. *Comment la bassline est-elle liée au kick et aux autres couches ?* Coïncidence, alternance, décalage, chevauchement, ducking, partage spectral, réponse. Décider les relations avant le motif.
7. *Quel espace de motifs ?* Subdivision, cycle, positions autorisées/interdites, durées/gates, accents, hauteurs, slides, densité, règles de variation. Ce n'est qu'à cette étape qu'on choisit un motif.
8. *Quels invariants et quels contrôles ?* Ce qui doit rester vrai après toute modification.

### 2.3 Axes orthogonaux

Toute observation ou décision doit être rangée sur un ou plusieurs axes **sans les confondre** :

| Axe | Question | Exemples de valeurs |
|---|---|---|
| A1. Fonction | À quoi sert cette couche ? | fondation, soutien, propulsion, contrepoint, repère, texture, transition |
| A2. Organisation temporelle | Quand et sur quelle grille ? | pouls, temps, contretemps, intertemps, subdivision binaire/ternaire, syncope, swing, polyrythmie |
| A3. Accentuation et dynamique | Qu'est-ce qui ressort ? | accents, vélocités, hiérarchie forte/faible, intensité relative |
| A4. Hauteur et comportement mélodique | Quelles hauteurs et quelle trajectory ? | pédale, note fixe, degrés, sauts, glissades, transposition |
| A5. Articulation | Comment commence et finit le son ? | gate, staccato, legato, slide, attaque, decay, release, accent |
| A6. Timbre et source | Quelle matière ? | sinus, scie filtrée, bruit, sample, 303, percussion |
| A7. Partage spectral et traitement | Où dans le spectre et avec quels effets ? | bandes, EQ, saturation, distorsion, ducking, bus commun |
| A8. Relations | Comment les éléments coexistent-ils ? | superposition, alternance, complément, fusion, masquage, réponse, conflit |
| A9. Phrase et temps long | Comment cela évolue-t-il ? | répétition, microvariation, phrase, soustraction, montée, break, plateau |
| A10. Performance et contrôle | Que peut faire le musicien ? | live, programmé, improvisé, mute, filtre, recombinaison |

**Mots d'usage courant à replacer sur leurs axes :**

| Mot | Axes concernés | Ce qu'il ne faut pas en déduire |
|---|---|---|
| `rolling` | A2 + A5 + A6 + A8, avec effet perceptif | Pas une position unique ; pas synonyme de « 16e » ; pas une fonction |
| `offbeat` | A2 (position relative à une grille) | Pas un timbre, pas une politique de grave, pas une preuve de style |
| `triplet` | A2 (subdivision) | Pas un motif complet ni un style |
| `pedal` | A4 (hauteur) | Pas une fonction de fondation à soi seul |
| `kick-drive` | A1 + A8 (relation) | Pas une piste obligatoire |
| `mental` | A6/A8/A9 (atmosphère, espace, évolution) | Pas une classe stylistique univoque |
| `acid` | A5 + A6 + A7 (accent, slide, filtre) | Pas une fonction unique ni un tempo |

---

## 3. Trois couches de représentation et traçabilité

| Couche | Contenu | Exemples | Règle |
|---|---|---|---|
| **L0 — brut** | Fichier/version, empreinte, horodatage, paramètres d'outil, sortie brute ; événements symboliques ou MIDI tels quels | Parts spectrales par fenêtre, liste d'événements MIDI, notes d'écoute avec timestamps | Ne jamais modifier ; toujours référencer |
| **L1 — dérivé** | Descripteurs calculés ou annotés de façon reproductible : agrégats, relations de phase, motifs, statistiques de timestamps, mesures de continuité | Médiane et plage sur 3 fenêtres, profil de flux, écart onset–grille sur une grille annotée | Fournir méthode, version, paramètres, incertitude, fiabilité |
| **L2 — interprétatif** | Hypothèses de fonction, d'intention, de style, de perception, de politique de grave | « Le sub est probablement continu (H) » ; « style Full-On/Twilight (étiquette Ektoplazm, E1) » | Toujours attacher : preuves, alternatives, limites, confiance, ce qui permettrait de trancher |

**Règle de non-contamination.** Une interprétation L2 ne devient jamais un fait L1 par répétition ou par stockage. Un profil généré doit pouvoir afficher, pour chaque affirmation, la chaîne `affirmation → source/méthode → L0/L1 → niveau E → limites`.

**Types de preuve.** `documentary` (source identifiable), `computational_measurement` (calcul reproductible, pas une écoute), `symbolic_annotation` (événements/partition annotés), `listening_annotation` (écoute humaine horodatée), `producer_practice` (pratique décrite), `inference`, `design_decision`. Le niveau E0–E4 porte sur l'affirmation produite, pas sur le type de document.

**Abstention.** Si la preuve est insuffisante pour une attribution (instrument, fonction, style, tempo), le champ doit rester `null`/`indéterminé` avec une raison et la liste des données qui permettraient de trancher. L'abstention est un résultat valide, pas un échec.

---

## 4. Catalogue de features

Les features sont regroupées par question. Les colonnes « fiabilité » se réfèrent à l'étude actuelle (audio mixte, sans séparation de sources, sans écoute). Elles indiquent ce que la feature peut soutenir **dans ce contexte** ; une feature symbolique ou écoutée peut avoir une fiabilité supérieure dans un autre contexte.

### 4.1 Contexte et provenance (obligatoire avant toute autre feature)

| ID | Feature | Définition / calcul | Fiabilité | Usage permis |
|---|---|---|---|---|
| C1 | `track_id`, artiste, titre, version, année | Métadonnées vérifiées ; `null` si inconnu | A (si source) | Identification, citation |
| C2 | `source_url`, `license`, `audio_sha256` | Provenance et empreinte du fichier | A | Reproductibilité, respect des droits |
| C3 | `style_label`, `style_label_source`, `style_tags` | Étiquette(s) et origine (netlabel, archive, auto-publication…) | A comme métadonnée ; **pas** comme vérité musicale | Hypothèse de style, pas classification |
| C4 | `style_confidence` | `low` / `medium` / `high` selon l'indépendance et la convergence des sources | A | Pondération des correspondances |
| C5 | `listened` (booléen) + `listening_source` | Statut d'écoute humaine réelle | A | Interdit d'écrire « entendu » si faux |
| C6 | `declared_bpm`, `declared_bpm_source` | BPM affiché par la source | B | Indice à confronter au mesuré |
| C7 | `duration_decoded`, `sample_rate`, `bitrate` | Propriétés du fichier décodé | A | Cadrage des fenêtres et limites |
| C8 | `windows_start_end` | Fenêtres examinées avec timestamps | A | Toute observation doit citer ses fenêtres |

### 4.2 Pouls, mesure et grille

| ID | Feature | Définition | Fiabilité actuelle | Ce qu'elle ne dit pas |
|---|---|---|---|---|
| P1 | `pulse_bpm_windows`, `pulse_autocorr_r_windows` | Période de pouls par fenêtre et force de périodicité | B–A (A si stable et r élevé ; B si ambigu) | L'octave perçue ; la mesure ; le temps fort |
| P2 | `bpm_status` | `stable` si max−min ≤ 1 BPM sur 3 fenêtres, sinon ambigu/instable | A comme règle interne | Que le pouls est perceptivement évident |
| P3 | `octave_ambiguity` | Hypothèses simple/double retenues ou écartées | B | Laquelle est perçue sans écoute/annotation |
| P4 | `meter_hypothesis` | Mesure(s) candidate(s) (4/4, 3/4, autre) avec confiance | C (non inférée par le pipeline actuel) | Une mesure certaine |
| P5 | `grid_anchor` | Référence d'alignement : temps annoté, onset de kick vérifié, ou flux large bande | A pour la méthode | Que le pas 0 du flux est un temps |
| P6 | `subdivision_set` | Subdivisions utilisées (binaire, ternaire, mixes) | C sans annotation ; A avec symboles/écoute | Une grille par défaut |
| P7 | `tempo_stability` | Variance/plage de période, dérive | B | Une stabilité d'horloge de production |

### 4.3 Événements, rythme et accentuation (par couche ou mix)

| ID | Feature | Définition | Fiabilité actuelle | Ce qu'elle ne dit pas |
|---|---|---|---|---|
| R1 | `event_onset`, `event_duration`, `event_pitch` | Événement symbolique daté | A si symbolique/annoté ; **absent** en audio mixte | Impossible d'attribuer une bande à une note |
| R2 | `onset_density_per_s` | Pics du flux large bande / durée | B (ordre de grandeur) | Le nombre de notes ; la densité d'une couche |
| R3 | `onset_positions_relative_grid` | Positions des onsets sur une grille annotée | A avec grille vérifiée | Rien sans grille |
| R4 | `microtiming_ms` | Écart onset–grille en ms, par couche | A en symbolique validé (cf. GrooveToolbox) ; **D** avec la grille flux actuelle | Le swing perçu sans écoute |
| R5 | `inter_onset_intervals` | Distribution des intervalles entre événements d'une couche | A en symbolique | Le phrasé global |
| R6 | `rests_and_gaps` | Silences/omissions dans une couche | A en symbolique ; B en audio par enveloppe | L'intention derrière un vide |
| R7 | `accent_pattern` | Positions et intensité relative des accents | A en symbolique ; B en audio (vélocité/proéminence) | La fonction de l'accent |
| R8 | `density_variation` | Variation de densité intra-phrase/inter-section | B | La qualité perçue |

### 4.4 Hauteur et comportement mélodique

| ID | Feature | Définition | Fiabilité actuelle | Ce qu'elle ne dit pas |
|---|---|---|---|---|
| H1 | `pitch_set`, `register` | Hauteurs utilisées, ambitus | A en symbolique ; non disponible en audio mixte | L'armure ou le mode sans analyse dédiée |
| H2 | `contour` | Mouvement (pédale, conjoint, sauts, motif) | A en symbolique | La fonction harmonique |
| H3 | `slide_events` | Glissades/ties entre notes | A en symbolique | L'effet perçu sans écoute |
| H4 | `pedal_or_repeat` | Répétition d'une même hauteur | A en symbolique | L'ennui ou l'hypnose |

### 4.5 Articulation, timbre et partage spectral

| ID | Feature | Définition | Fiabilité actuelle | Ce qu'elle ne dit pas |
|---|---|---|---|---|
| T1 | `band_energy_shares` | Parts spectrales sub/bass/lowmid/mid/high/air (30–11 000 Hz) | **A** (stable, descriptive) | L'instrument ou la fonction d'une bande |
| T2 | `sub_plus_bass_share`, `mid_plus_high_share` | Part 30–250 Hz et 600–8000 Hz | **A** | La continuité temporelle |
| T3 | `attack_time`, `decay`, `gate`, `release` | Paramètres d'enveloppe d'un événement ou d'une couche | A en symbolique/paramètres ; C en audio mixte | La perception d'attaque sans écoute |
| T4 | `filter_envelope` | Mouvement du filtre (ex. ouverture d'attaque) | A si paramètres/annotations ; non mesuré ici | Le nom du preset |
| T5 | `saturation_distortion` | Traitement de saturation/distorsion | A si documenté/paramétré ; C en audio | Le style à lui seul |
| T6 | `stereo_width`, `phase` | Largeur stéréo, corrélation de phase | Non mesuré ici (décodage mono) | La qualité en club sans test mono |
| T7 | `loudness_dynamics` | Loudness, crête, dynamique | Non mesuré ici | La qualité musicale |

### 4.6 Organisation du grave (BASSE) et continuité

| ID | Feature | Définition | Fiabilité actuelle | Ce qu'elle ne dit pas |
|---|---|---|---|---|
| B1 | `sub_share`, `bass_share` | Parts des bandes 30–90 et 90–250 Hz | **A** | Qui (kick, sub, basse) occupe la bande |
| B2 | `low_end_share` | Part 30–250 Hz | **A** | La continuité ou la fonction |
| B3 | `sub_continuity` | Fraction du cycle où l'enveloppe sub reste à moins de 12 dB de son pic | **B** (indicative) | La source du creux ou du maintien ; la localisation métrique |
| B4 | `sub_min_relative_db` | Creux maximal du sub dans le cycle, en dB sous le pic | **B** | Une valeur cible universelle ; la position du creux |
| B5 | `band_flux_lag_sub_vs_bass_high` | Décalage relatif des pics de flux sub vs 90–250 Hz/aigus (en points de profil) | **C** (exploratoire) | Un placement sur temps/contretemps ; une causalité instrumentale |
| B6 | `low_end_duty` | Proportion du temps où une fonction de fondation est active (symbolique) | A si symbolique | La qualité du grave |
| B7 | `low_end_events` | Nombre et espacement des événements de grave par couche | A si symbolique ; B en audio | L'attribution kick/basse |
| B8 | `low_end_policy_hyp` | Hypothèse : plein/continu, canalisé, alternance, transitoire, autre | **L2 / H** | Un fait mesuré ; un genre |
| B9 | `kick_bass_relation` | Coïncidence/alternance/décalage/chevauchement/ducking | A si symbolique/écoute ; sinon **H** | Un pattern de bassline |

**Note sur la continuité sub.** La continuité sub (B3) est une **dimension distincte** de la quantité de grave (B2). Dans le corpus de l'étude, Code Therapy a une part 30–250 Hz très élevée (92,5 %, deuxième du corpus) et la continuité sub la plus faible (54,3 %), tandis que Mascalito, Intra et Golomp combinent 81,6-88,0 % et 90,7-94,0 %. Mais Emix (91,4 %) et Tura (92,3 %) ont aussi une continuité élevée : la continuité sub **n'est pas un marqueur de style** et ne doit pas être utilisée pour classer un morceau.

### 4.7 Relations entre couches et espace laissé libre

| ID | Feature | Définition | Fiabilité actuelle |
|---|---|---|---|
| X1 | `relation_type` | `coincident`, `alternating`, `offset`, `overlapping`, `ducked`, `shared_band`, `call_response`, `masking`, `unrelated` | A si symbolique/écoute ; H sinon |
| X2 | `relation_timing` | Décalage en ms ou en fraction de temps entre événements de deux couches | A si symbolique ; C en audio |
| X3 | `relation_envelope` | Recouvrement ou espace entre enveloppes (ex. release basse vs decay kick) | A si paramètres ; B via continuité sub |
| X4 | `relation_spectral` | Partage ou compétition de bande entre deux couches | A si stems/EQ; B en audio mixte |
| X5 | `relation_accent` | Corrélation ou opposition des accents entre couches | A si symbolique |
| X6 | `absence_choice` | Couche volontairement absente ou retirée, avec raison | A si plan/écoute | 
| X7 | `conflict_intentional` | Collision ou masquage déclaré comme intentionnel | A si décision humaine documentée |

### 4.8 Phrase, section et trajectoire

| ID | Feature | Définition | Fiabilité actuelle |
|---|---|---|---|
| S1 | `section_function`, `section_bounds` | Type de section et bornes temporelles | A si annoté ; B si détecté |
| S2 | `layer_entry_exit` | Entrées/sorties de couches par section | A si symbolique/annoté |
| S3 | `density_energy_curve` | Évolution de la densité et de l'énergie | B |
| S4 | `variation_type` | Microvariation, variation de phrase, transformation de section | A si annoté |
| S5 | `phrase_length`, `cycle_length` | Longueur des phrases et cycles | A si symbolique/annoté |
| S6 | `trajectory` | Tension/relâchement, plateau, soustraction, montée, break | L2 / H sauf écoute/annotation |

### 4.9 Performance et contrôle

| ID | Feature | Définition | Fiabilité actuelle |
|---|---|---|---|
| F1 | `performance_mode` | Programmé, live, improvisé, hybride (source ou observation) | A si documenté ; H sinon |
| F2 | `control_handles` | Paramètres réellement modifiables en performance (mute, filtre, sends, macros) | A si documenté |
| F3 | `recombination_unit` | Unité de recombinaison (boucle, motif, pattern, sample) | A si documenté ; H sinon |
| F4 | `improvisation_scope` | Ce qui est improvisé vs préparé | A si documenté ; H sinon |

### 4.10 Indicateurs de fiabilité et drapeaux de prudence

| Code | Signification | Exemples dans l'étude |
|---|---|---|
| **A — robuste** | Mesure stable, interprétation directe dans son périmètre | Parts spectrales ; BPM stable et r élevé ; métadonnées vérifiées |
| **B — indicatif** | Mesure reproductible mais interprétation encadrée | Continuité sub ; densité d'onsets ; pouls stable à r modéré |
| **C — exploratoire** | Dépend d'un ancrage, d'une fenêtre ou d'une convention ; usage descriptif seulement | Profils de flux ; décalage inter-bandes ; ratio ternaire ; contraste de profil |
| **D — invalide dans ce contexte** | Artefact ou définition erronée ; ne pas utiliser | Résidus d'onsets sur la grille flux ; microtiming audio avec STFT 92,9 ms ; attribution instrumentale par bande |
| **N — non mesuré** | Feature pertinente mais absente des données | Grille métrique, hauteurs, microtiming, stéréo, sections |

### 4.11 Composition : le `GrooveProfile`

Un profil de groove est un objet structuré (pas un score unique) :

```yaml
groove_profile:
  target: {piece_id: ..., section_id: ..., excerpt_windows: [...]}
  evidence_status:
    listening_performed: false
    sources: [computational_measurement, documentary, producer_practice]
  pulse_frame:
    hypotheses:
      - {bpm: 149.8, meter: null, confidence: medium, evidence: "autocorr 0.97/0.92/0.93; declared 150"}
    octave_ambiguity: "non tranchée par l'audio seul"
    grid_anchor: "flux large bande (pas 0 non métrique)"
  role_map:
    - {role: fondation_grave, providers: [inconnu], confidence: low, evidence: "pas de séparation de sources"}
    - {role: bassline, providers: [inconnu], confidence: low, evidence: "non identifiable"}
  low_end:
    shares: {low_end: 0.88, sub: 0.662, bass: 0.218}
    sub_continuity: 0.921
    sub_min_rel_db: -14.3
    policy_hypothesis: {label: "plein/continu", status: hypothesis, alternatives: ["chevauchement kick/basse", "sub tenu"]}
  relationships:
    - {type: band_flux_lag, description: "pic sub au pas 1 vs flux high au pas 15", reliability: C, interpretation: "hypothèse attaque/queue"}
  phrase_trajectory: {status: non_mesure}
  style_hypotheses:
    - {label: "Full-On / Twilight", source: "Ektoplazm", level: E1, confidence: medium}
  missing_data: [grille métrique annotée, séparation de sources, écoute, sections]
```

Ce profil n'est pas une annotation d'écoute : c'est une **vue de synthèse** des mesures et des hypothèses, avec les champs manquants visibles.

---

## 5. Grammaire du groove

### 5.1 Principe

Une grammaire du groove n'est pas une grammaire de motifs (suite de pas allumés/éteints). C'est une grammaire de **plans et de relations** dont les motifs sont des actualisations. Elle doit permettre : (a) de vérifier qu'un groove est cohérent avec son intention ; (b) d'engendrer des variantes réellement différentes sans casser les relations ; (c) d'expliquer chaque décision ; (d) de modifier une décision sans reconstruire tout le reste.

### 5.2 Forme générale (notation conceptuelle)

```text
GroovePlan    := Header PulseFrame RoleMap LowEndPlan RelationPlan
                 PatternSpaces ArticulationPlan PhrasePlan EvidenceHooks

Header        := {intention_id, section_id, scope, seed, human_overrides}

PulseFrame    := {tempo_range_bpm, meter_hypothesis, subdivision_options,
                  grid_anchor, swing_or_microtiming_policy, tempo_constants}

RoleMap       := { role_id -> FunctionSet, provider_candidates,
                   required: bool, evidence_refs }

LowEndPlan    := { foundation_roles,
                   baseline_policy: {type, continuity_target, gap_policy},
                   band_sharing_constraints,
                   kick_bass_relation_options,
                   articulation_coupling: [gate, attack, release, ducking_shape],
                   mono_or_phase_requirement }

RelationPlan  := { (role_a, role_b) -> RelationSpec }
RelationSpec  := { type, allowed_states, phase_offset_policy,
                   envelope_overlap_policy, conflict_policy, priority }

PatternSpaces := { layer_id -> PatternSpace }
PatternSpace  := { cycle_length, subdivision, allowed_positions,
                   duration_distribution, accent_policy, pitch_behavior,
                   slide_policy, density_range, forbidden_configurations,
                   variation_operators }

ArticulationPlan := { layer_id -> {attack, decay, sustain, release, gate,
                                   filter_envelope, saturation_policy} }

PhrasePlan    := { phrase_length, section_arc, entry_exit_plan,
                   variation_level, subtractive_policy, fill_policy,
                   break_policy, absence_decisions }

EvidenceHooks := { each decision -> {rule_refs, profile_refs, evidence_level,
                                     rationale, uncertainty, overridable} }
```

Cette forme est volontairement indépendante d'un format MIDI, d'un moteur ou d'un langage de programmation. Elle décrit ce qu'un plan doit contenir pour être contrôlable.

### 5.3 Règles comme objets de première classe

Chaque règle est un objet : `{id, type, scope, statement, rationale, evidence, level, counterexamples, failure_mode, overridable, owner, version}`.

| Type | Définition | Comment elle s'applique | Précaution |
|---|---|---|---|
| **Contrainte technique** | Nécessaire pour éviter une erreur fonctionnelle déterminée dans un contexte technique donné | Toujours, ou dès que la condition technique est remplie | Doit être justifiée par le contexte (timing, phase, contrat audio) ; ne pas l'habiller en règle de style |
| **Invariant stylistique local** | Très fréquent dans un sous-courant, un lieu et une période précis | Par défaut dans ce périmètre, avec exceptions documentées | Exige un corpus varié et des contre-exemples examinés (E3+) |
| **Tendance** | Comportement fréquent mais facultatif | Pondère les choix ; ne bloque pas | Ne jamais transformer une tendance E2 en invariant |
| **Option** | Solution reconnue parmi plusieurs | Choisie selon l'intention, les contraintes, la variété | Les options documentées ne s'additionnent pas automatiquement |
| **Exception** | Cas minoritaire réel à conserver | Autorisée explicitement dans le périmètre | Ne pas la supprimer au nom de la règle majoritaire |
| **Décision humaine** | Choix imposé ou corrigé par le musicien | Prioritaire sur les règles par défaut | Doit être enregistrée comme telle, avec sa portée |

### 5.4 Règles candidates issues de l'étude

> **Avertissement.** Aucune règle de style E3/E4 n'est établie par cette étude. Les lignes ci-dessous sont soit des contraintes de conception, soit des régularités de corpus, soit des options documentées. Elles sont proposées pour être testées, pas présentées comme des règles de HI-GTS.

| ID | Type | Énoncé | Périmètre / source | Niveau | Contre-exemple ou limite |
|---|---|---|---|---|---|
| G-01 | Contrainte technique | Les constantes temporelles en ms (hold/release de ducking, délais, attaques) doivent être recalculées quand le tempo change, et non conservées telles quelles | Conception ; dépendance physique des durées | Décision de conception | Ne dit rien du style |
| G-02 | Contrainte technique | Si une compatibilité mono/phase du bas du spectre est exigée par le brief, vérifier polarité et comportement en mono avant validation | Pratique Myloops [P] ; exigence de production | Décision de conception conditionnelle | Ne pas imposer « tout en mono » comme loi musicale |
| G-03 | Tendance de corpus | Dans les 11 morceaux mesurés, 30–250 Hz porte 73,2–93,5 % de l'énergie spectrale | Mesures [M], 11 morceaux | E2 (corpus), descriptif | Ne distingue pas les styles ; faible dans les musiques non dansantes ; ne remplace pas une décision d'intention |
| G-04 | Tendance de corpus | La continuité du sub est une dimension distincte de la part de grave ; les politiques de grave varient indépendamment du tempo | Mesures [M], 11 morceaux | E2 (corpus) | Ne pas classer un style par la continuité sub (Emix/Tura aussi élevés) |
| G-05 | Option (pratique) | En psytrance, une bassline peut être faite de notes courtes en 16e, avec attaque filtrée marquée et première note plus faible favorisant la fusion avec la queue du kick | Bonedo [P] ; tutoriel 2024 | E2 pratique ; E0 comme règle universelle | D'autres options existent, y compris dans le même tutoriel |
| G-06 | Option (pratique) | Un squelette kick chaque temps + basse sur la 8e à contretemps est une option classique ; il peut être enrichi de fills, 16e, tenues, silences | Myloops [P] | E2 pratique ; E0 comme « toute la psytrance » | En tension avec G-05 ; dépend du sous-style et du morceau |
| G-07 | Option (pratique) | Sur une ligne acid de type TB-303, accents (volume + coupure de filtre), slides sélectifs et motifs de longueur impaire (9, 11, 13 pas) peuvent créer mouvement et décalage | Roland [P] | E2 pour l'outil | Ne définit pas tout l'acidcore ; ne prouve pas qu'un morceau donné utilise ces procédés |
| G-08 | Hypothèse | Un flux sub qui culmine quelques points de période après le flux 90–250 Hz/aigus peut refléter une attaque percussive suivie d'une queue grave, un retard volontaire de basse ou une réponse de filtre | Mesures [M] / profils [C] | E1 / E0 | Non départageable sans séparation/écoute ; ne pas générer comme certitude |
| G-09 | Décision de conception | Face à un profil stylistique incomplet ou contradictoire, le système revient à la grammaire fonctionnelle générique, signale l'incertitude et ne fabrique pas une règle | Conception | Décision de conception | L'humain peut choisir une règle explicite |
| G-10 | Décision de conception | L'absence d'une couche, d'un remplissage ou d'une variation est une décision valide qui doit pouvoir être explicitée | Conception | Décision de conception | La supprimer par « complétude » est une faute de plan |
| G-11 | Décision de conception | Toute modification doit déclarer ses invariants, ses ajustements dépendants et son rollback | Conception | Décision de conception | Voir §8 |

**Ce qui manque pour promouvoir une règle.** Passer une règle de G-05/G-06 au statut d'invariant stylistique local exigerait : plusieurs morceaux du même sous-style, plusieurs labels/périodes, une écoute annotée par plusieurs juges, des contre-exemples cherchés activement, et un périmètre daté. Aucune de ces conditions n'est réunie ici.

---

## 6. Opérateur « Reconnaître »

### 6.1 Entrées et sortie

- **Entrées :** audio (mix ou stems), éventuellement événements symboliques/MIDI, métadonnées de provenance, brief éventuel (« que cherche-t-on à savoir ? »), historique d'écoute s'il existe.
- **Sortie :** un `GrooveProfile` multi-hypothèses, avec champs renseignés, fiabilité, niveau E, alternatives, données manquantes, et **aucune attribution instrumentale non prouvée**.

### 6.2 Procédure

1. **Vérifier la provenance et le statut d'écoute.** Empreinte, source, licence, `listened`. Sans cela, refuser de qualifier de « observation » quoi que ce soit.
2. **Poser les hypothèses de pouls et de mesure.** Ne pas retenir un BPM unique si les fenêtres diffèrent ou si l'octave est ambiguë. Pour l'audio seul : candidats d'autocorrélation, stabilité, force, alternatives demi/double. Pour le symbolique/écoute : grille et temps annotés.
3. **Découper en sections ou, à défaut, en fenêtres explicites.** Éviter de moyenner des transitions avec le corps du morceau (leçon Marc Burt). Documenter les bornes.
4. **Collecter les preuves par couche quand c'est possible.** Stems validés, MIDI, transcriptions, écoute multi-passages. Sinon, produire des descripteurs **au niveau du mix** et marquer l'attribution comme inconnue.
5. **Calculer les features avec fiabilité.** Ne pas calculer/alléguer de microtiming à partir d'une STFT de 93 ms ; ne pas lire un profil de flux comme une position métrique.
6. **Inférer les relations de façon déterministe** quand les données le permettent (ex. positions d'événements sur grille) ; sinon formuler des hypothèses avec alternatives.
7. **Comparer aux profils stylistiques comme indices pondérés.** Une étiquette ou un profil ne classe jamais à lui seul. Produire `style_hypotheses` avec source, niveau et confiance ; pouvoir répondre « indéterminé ».
8. **Expliciter les manques et les tests qui les lèveraient.** « Pour trancher kick/basse : stems ou écoute annotée. Pour trancher l'octave : écoute ou transcription du pouls. »
9. **Restituer un profil lisible et éditable.** L'humain doit pouvoir corriger un champ, ajouter une écoute, changer une hypothèse, et voir ce qui en dépend.

### 6.3 Exemple de lecture (Mascalito — Rhythmical Disorder) — mesures uniquement

- Pouls : 149,80 BPM aux 3 fenêtres, r = 0,966 / 0,915 / 0,925 ; BPM déclaré 150 → hypothèse forte, écart −0,20 BPM. **Pas d'écoute.**
- Spectre : 30–250 Hz 88,0 % [84,7–91,4] ; sub 66,2 %, bass 21,8 %, mid 4,8 %, high 2,2 %. **Robuste.**
- Continuité sub : 92,1 % [90,4–93,3], minimum relatif −14,3 dB. **Indicatif** d'une enveloppe sub peu interrompue.
- Politique de grave : hypothèse « plein/continu » (H), alternatives « chevauchement kick/basse », « sub tenu », « gate lent » ; impossible de trancher sans séparation/écoute.
- Style : étiquette Ektoplazm Full-On/Twilight (E1), compatible avec un tempo de full-on, mais **aucune preuve de pattern de bassline**. Les options G-05/G-06 ne sont pas des observations de ce morceau.
- Manques : grille métrique, hauteurs, attribution des couches, sections, écoute.

Ce niveau de sortie est celui exigé par la politique de preuve : utile, falsifiable, honnête sur ses limites.

---

## 7. Opérateur « Construire »

### 7.1 Fiche d'intention (à remplir avant de générer)

| Champ | Exemple | Règle |
|---|---|---|
| `usage` | morceau, boucle de performance, cue, exercice | Conditionne la longueur et la précision |
| `section_function` | installation, plateau, montée, break, reprise, sortie | Une intention par section ; ne pas tout demander à la fois |
| `style_target` | famille + variante + période + scène, avec confiance | « Full-On / Twilight, Ektoplazm 2018 » plutôt que « psytrance » |
| `energy_curve` | basse → montée → plateau, ou plateau soustractif | Décrit une trajectoire, pas un niveau fixe |
| `tempo_constraints` | plage, BPM cible ou libre | Si le style et le tempo se contredisent, le signaler |
| `low_end_intention` | plein/continu, canalisé, alternance, « laisser libre » | Décision explicite, pas conséquence implicite d'un preset |
| `density_and_space` | dense, épuré, place pour lead/voix, silences souhaités | Contrainte de coexistence |
| `must_keep` / `must_avoid` | pas de 303, pas de kick distordu, garder un sub continu | Priorité absolue |
| `freedom` | degré de liberté sur motifs, timbres, arrangement | Le système doit savoir ce qu'il peut décider |
| `deliverables` | plan + événements + paramètres + justification + audio/MIDI | Pas seulement un rendu |

### 7.2 Procédure de construction

1. **Cadrer l'intention et l'incertitude stylistique.** Si le profil stylistique visé n'a pas de règle E3, le dire et utiliser des options/tendances documentées. Ne pas inventer un « son de genre ».
2. **Choisir les fonctions et les relations (plan).** Quelles fonctions sont actives ? Qui porte la fondation ? Quelles relations porte le mouvement ? Où l'absence est-elle autorisée ? Remplir `RoleMap`, `LowEndPlan`, `RelationPlan`.
3. **Fixer le cadre de pouls et de grille.** Tempo dans la plage, mesure, subdivisions, swing/microtiming policy. Calculer les constantes dépendantes du tempo (ms) à partir de ce cadre.
4. **Décider l'architecture du grave.** Choisir la politique de grave et sa cible descriptive (part de grave, continuité sub attendue, occupation des bandes). Répartir les rôles (kick, sub, basse, kick-tail) et les relations (coïncidence/alternance/chevauchement, ducking, partage de bande). **Ne pas choisir le motif de bassline avant cette étape.**
5. **Ouvrir les espaces de motifs.** Pour chaque couche, définir un `PatternSpace` : cycle, subdivision, positions autorisées/interdites, durées/gates, accents, comportement de hauteur, slides, densité, configurations interdites. Les règles viennent des profils et des contraintes ; les inconnues restent des distributions.
6. **Générer des actualisations.** Tirer des motifs dans ces espaces avec une graine reproductible ; générer plusieurs candidats contrastés (dont une variante minimale) au lieu d'un seul. Vérifier les relations à chaque événement (pas seulement à la fin).
7. **Articuler et timbrer.** Attaques, decays, releases, gates, enveloppes de filtre, saturation, partage de bande. Un même motif avec une autre articulation change de politique de grave : l'articulation fait partie du groove, pas de la décoration.
8. **Construire la trajectoire de phrase.** Répétition avec microvariations, soustraction, entrée/sortie de couches, fills conditionnels, break, plateau. L'absence et le retrait sont planifiés. Éviter la variation gratuite et le statique absolu.
9. **Auto-contrôler.** Contraintes déterministes (timing, collisions, fondation, invariants), mesure descriptive des sorties (avec fiabilité), détection des conflits avec le profil. Ne pas optimiser un score unique.
10. **Soumettre à l'écoute humaine.** Protocole A/B aveugle (§10). Consigner les commentaires, les désaccords, les corrections et la version.

### 7.3 Test « anti-preset »

Avant de valider une génération, demander :

- Le plan explique-t-il **pourquoi** cette relation existe, avec quelle règle/preuve ?
- Deux générations avec le même brief mais des graines différentes diffèrent-elles sur des **décisions de plan** (fonctions, politique de grave, relations, trajectoire) et pas seulement sur des vélocités ?
- Une variation de tempo recalcule-t-elle les constantes en ms ?
- Si l'on retire une couche, la fondation ou une relation déclarée est-elle préservée ou le plan signale-t-il la rupture ?
- Le système peut-il dire ce qu'il ne sait pas du style visé ?
- Le résultat peut-il être modifié par un opérateur typé sans tout régénérer ?

Un « non » à l'une de ces questions signale un retour au preset.

### 7.4 Exemple de plan (illustratif, non validé)

Intention : « plateau full-on twilight, 150 BPM, sub plein, place pour un lead, pas de copie d'un morceau existant ».

```text
PulseFrame: 150 BPM, 4/4, subdivision binaire, microtiming 0 ms (politique par défaut), grille droite
RoleMap: fondation_grave = {kick, sub/queue de basse}; propulsion = {bassline}; repère = {kick}; espace = {lead}
LowEndPlan:
  policy: plein/continu (hypothèse de travail)
  band_sharing: sub 30–90 Hz surtout kick/sub; 90–250 Hz surtout basse
  kick_bass_relation_options: [chevauchement contrôlé, ducking rapide, alternance avec queues longues]
  sub_continuity_target: pas de seuil universel; cible de travail élevée (>90 %) à valider par écoute
PatternSpace(bassline):
  cycle 1 mesure; positions autorisées: 16e (toutes sauf règles de respiration);
  durées: majoritairement courtes, tenues possibles en fin de phrase;
  accents: sélectifs; hauteurs: pédale + mouvements discrets; slides: optionnels, rares
PatternSpace(kick): temps 1–4; variations de fin de phrase seulement, sauf autorisation
PhrasePlan: 8 mesures; installation → plateau; soustraction d'un élément par 8 mesures; fills conditionnels
EvidenceHooks: politique de grave = hypothèse/générique; motif = option G-05; pas de règle E3
```

Ce plan n'affirme pas que Mascalito ou tout le full-on suit ce plan : il rend explicites des choix de conception à évaluer. La cible « > 90 % » est une valeur de travail inspirée du corpus, pas une norme.

---

## 8. Opérateur « Modifier »

### 8.1 Format du diff d'édition

```yaml
edit_diff:
  id: edit-0042
  target: {piece_id: ..., section_id: ..., layer_or_plan: ...}
  operator: change_low_end_policy
  parameters: {from: "plein/continu", to: "canalisé", ...}
  rationale: "créer de l'espace rythmique sans perdre la fondation"
  invariants:
    - id: INV-1
      type: human_declared | technical | functional | relational | stylistic_conditional
      statement: "le tempo et la grille restent inchangés"
      check: "bpm == 127.6; grille inchangée"
  dependent_adjustments:
    - {layer: bassline, parameter: gate, direction: "raccourcir", reason: "ouvrir un espace entre événements"}
    - {layer: kick, parameter: release, direction: "raccourcir", reason: "éviter le masquage"}
    - {layer: bus_grave, parameter: ducking_hold, direction: "ajuster au tempo", reason: "constantes en ms"}
  conflicts: []
  validation_plan: [deterministic_checks, descriptive_measurements, ab_test]
  rollback: "restaurer le snapshot plan/événements/paramètres avant diff"
  human_approval_required: true
```

### 8.2 Classes d'invariants

| Classe | Exemple | Qui la déclare ? | Conséquence en cas de conflit |
|---|---|---|---|
| **Technique** | timing sur grille, absence de dépassement de tête si cible headroom, compatibilité mono si exigée | Contrat de sortie / brief | Bloquant ou avertissement fort |
| **Fonctionnel** | une fonction requise reste remplie (ex. fondation présente) | Plan | Bloquant tant que non résolu |
| **Relationnel** | complémentarité kick/basse, pas de masquage non intentionnel | Plan / analyse | Conflit à arbitrer |
| **Stylistique conditionnel** | trait visé dans un profil stylistique daté (rarement E3+) | Profil, avec niveau | Avertissement ; jamais bloquant sans décision humaine |
| **Humain** | « ne change pas le tempo », « garde ce timbre » | Musicien | Prioritaire ; bloquant |

**Règle d'or :** une modification qui contredit un invariant humain ou fonctionnel n'est pas appliquée silencieusement. Elle est présentée comme **tension** avec les options de résolution et l'arbitrage requis.

### 8.3 Catalogue d'opérateurs

| Opérateur | Cible | Paramètres | Ajustements dépendants typiques | Invariants à risque | Contrôles |
|---|---|---|---|---|---|
| `change_tempo` | `PulseFrame` | nouveau BPM/plage | constantes en ms, swing, longueur des fills | proportions rythmiques, contrats de timing | recalcul des ms, cohérence grille, écoute |
| `shift_layer_phase` | couche | décalage en ms/fraction de temps, plage autorisée | enveloppe de la couche, ducking, queue du kick | fondation, continuité sub, relation kick/basse | chevauchement, continuité, écoute |
| `change_subdivision` | `PatternSpace` | binaire/ternaire/mixte, positions | durées, accents, microtiming | cycle, densité, lisibilité | validation symbolique, écoute |
| `change_gate_or_articulation` | couche | gate, attaque, decay, release, slide | ducking, partage de bande | continuité sub, clarté du motif | enveloppes, chevauchement, écoute |
| `change_low_end_policy` | `LowEndPlan` | type de politique, continuité cible, espace | gate/release basse, release kick, ducking, EQ dynamique | fondation, énergie, style visé | continuité sub, part 30–250 Hz, mono si requis, écoute |
| `change_timbre_or_band` | couche/bus | source, filtre, saturation, bande | partage spectral, saturation commune | fonction, masquage, style | parts spectrales, conflits, écoute |
| `add_layer` / `remove_layer` | `RoleMap` | fonction, fournisseur, section | relations, densité, équilibre | fonctions requises, absence choisie | rôle toujours couvert ? conflit ? |
| `add_fill_or_variation` | `PhrasePlan` | position, longueur, probabilité | densité de phrase, accents | motif de base, fondation | localisation fin de phrase, écoute |
| `simplify_or_subtract` | phrases/couches | élément retiré, durée | relations, énergie | fondation, trajectoire | fonction préservée, contraste |
| `replace_pattern_actualization` | `PatternSpace` | nouveau tirage/motif dans le même espace | aucun ou variations locales | fonction, relations, invariants | le nouveau motif respecte-t-il les contraintes ? |
| `hybridize_sections` | sections/profils | profil A/B, axes, phrase | bundles cohérents par section | cohérence locale, contradictions | pas de moyenne aveugle ; écoute A/B |
| `change_section_trajectory` | `PhrasePlan` | arc, entrées/sorties, break | densité, fill, absence | continuité globale | écoute, structure |

### 8.4 Exemple travaillé (hypothétique)

**Situation.** Un groove de type Code Therapy (profil mesuré : 127,6 BPM stables, 30–250 Hz 92,5 %, continuité sub 54,3 %) sert de point de départ à un exercice : *augmenter la continuité du sub sans perdre la présence du grave ni changer le tempo*.

1. **Sélection de l'opérateur :** `change_low_end_policy` (de « canalisé/modulé » vers « plus continu »).
2. **Invariants :** tempo 127,6 BPM et grille inchangés (technique) ; part 30–250 Hz reste élevée (fonctionnel/énergétique) ; aucune couche requise retirée.
3. **Ajustements dépendants (hypothèses de travail) :** allonger le release/gate de la couche de basse ou de sub, ou réduire le vide entre la queue du kick et l'attaque suivante ; recalculer le hold de ducking au tempo ; vérifier que le sub ne masque pas le kick.
4. **Contrôles :** la continuité sub doit augmenter par rapport à la valeur de départ ; la part 30–250 Hz ne doit pas s'effondrer ; l'écoute vérifie si le groove gagne en continuité sans devenir boueux ou sans perdre la pulsation.
5. **Conflit possible :** si l'intention était « garder un grave canalisé », l'opération contredit un invariant stylistique/humain → l'afficher comme tension, ne pas l'appliquer par défaut.
6. **Rollback :** restaurer les paramètres d'enveloppe et le plan de grave ; les événements de bassline n'ont pas été modifiés.

Aucune valeur numérique de gate ou de release n'est prescrite ici : les valeurs dépendent du kick, de la tonalité, du tempo et de l'écoute. Le modèle fournit la **procédure** et les **contrôles**, pas un réglage magique.

### 8.5 Composition d'opérations

- Les opérations peuvent être composées en transaction : si une étape échoue ou contredit un invariant bloquant, on rollback l'ensemble.
- L'ordre compte : `change_tempo` avant de recalculer les constantes, `change_low_end_policy` avant `change_gate_or_articulation` si le gate dépend de la politique, etc.
- Toute composition doit produire un journal lisible par un humain : opérateur, raison, invariants, résultats des contrôles, écart avant/après.

---

## 9. Profils stylistiques comme distributions conditionnelles

### 9.1 Définition formelle

Un `StylisticProfile` n'est pas un dictionnaire de paramètres moyens. C'est :

```yaml
stylistic_profile:
  id: ...
  scope: {families: [...], variants: [...], period: ..., region_or_label: ...}
  applicability: {conditions, exclusions}
  evidence_base: {sources: [...], corpus_tracks: [...], coverage_n: ...}
  tempo: {range_bpm: [..], provenance: ..., level: E..}
  pulse_and_meter: {hypotheses: [...], ambiguities: [...]}
  typical_functions: [...]
  low_end_policies:
    - {policy: "plein/continu", status: option/tendance/invariant, evidence: [...], weight_or_priority: ...}
    - {policy: "canalisé", ...}
  articulation_options: [...]
  pattern_space_constraints: [...]
  phrase_trajectories: [...]
  exclusions: [...]
  uncertainties_and_gaps: [...]
  rule_refs: [G-xx, ...]
```

Chaque élément porte son statut (contrainte, invariant local, tendance, option, exception, décision humaine) et son niveau E. **Aucun profil de ce corpus n'atteint l'invariant local E3** ; les profils sont donc des distributions d'options et de tendances avec de larges incertitudes.

### 9.2 Règles d'usage

1. **Échantillonner des bundles cohérents, pas des paramètres indépendants.** Choisir une politique de grave, puis un motif et une articulation compatibles avec cette politique, plutôt que tirer séparément la part de sub, le gate et la position.
2. **Respecter le périmètre.** Un profil « Full-On / Twilight, Ektoplazm 2018–2026 » ne s'applique pas à du progressive psy ni à du hardtek. En dehors du périmètre : profil générique + options explicites.
3. **Pondérer par la preuve.** Une option E1 ne doit pas avoir le même poids qu'une tendance E2 ; une étiquette de style non indépendante ne doit pas verrouiller les décisions.
4. **Conserver les alternatives et les exceptions.** Un profil doit lister ce qui contredit la tendance (ex. une part élevée de médiums, un sub modulé, un pouls ambigu).
5. **Hybridation par axes et par phrases.** Pour un mélange (Skill v0.1 §7), sélectionner des bundles cohérents par section (ex. fondation et politique de grave d'un profil, timbre et articulation d'un autre), vérifier les compatibilités, et non moyenner les paramètres.
6. **Refuser de conclure si le profil ne couvre pas.** Un profil incomplet doit produire une alerte, pas une invention.

### 9.3 Lien avec la comparaison des styles

Les profils par famille (Free Tekno, Tribe, Mental Tribe, Hardtek, Acidcore, Full-On, Darkpsy, Forest, Progressive Psy/Psygressive, Progressive Trance) sont dans [GROOVE-STYLE-COMPARISON.md](GROOVE-STYLE-COMPARISON.md). Ils montrent surtout **ce que le corpus ne permet pas de dire** : couverture 1–3 morceaux par famille, aucun morceau Psygressive, un seul Tribe à provenance faible, un seul Acidcore au pouls non établi.

---

## 10. Évaluation

### 10.1 Trois niveaux, jamais un score unique

| Niveau | Ce qu'on vérifie | Méthodes | Sortie |
|---|---|---|---|
| **1. Contraintes déterministes** | Validité du plan et des événements, timing, fonctions requises, invariants, absence de contradictions | Vérificateurs symboliques/schéma, tests de propriétés, recalcul des constantes | Liste de pass/fail + messages explicites |
| **2. Descripteurs mesurés** | Écarts par rapport à l'intention et aux profils, signaux d'alerte (fondation absente, collision, headroom) | Mesures audio avec fiabilité A/B/C ; jamais de seuil de style absolu | Valeurs, plages, drapeaux de prudence |
| **3. Écoute humaine** | Cohérence stylistique, cohérence locale, groove, évolution, diversité, contrôle, robustesse, qualité sonore | Protocole A/B aveugle, plusieurs juges, commentaires qualitatifs | Grille descriptive + commentaires + désaccords + décisions |

**Principe anti-Goodhart.** Les métriques audio sont des **aides à la description et au contrôle**, pas une cible à optimiser seule. Un système qui maximise la continuité sub ou la part de grave peut produire un résultat musicalement incohérent ; l'écoute reste le juge final.

### 10.2 Protocole d'écoute A/B (proposition)

1. **Définir la comparaison.** A = version de référence (ou intention décrite) ; B = version modifiée/générée ; éventuellement C = variante minimale. Les différences attendues sont écrites avant l'écoute.
2. **Neutraliser les biais.** Même loudness perçue, même durée, ordre aléatoire, étiquettes masquées ; si possible, juges non impliqués dans la génération.
3. **Écouter par passages.** Global, rythmique (kick/basse/percussions), couches, son, arrangement, avec timestamps relatifs à la version écoutée. Ne pas inventer de minutage.
4. **Noter séparément les dimensions du Skill v0.1 §12** (cohérence stylistique, cohérence locale, groove, évolution, diversité, contrôle, robustesse, qualité sonore) et recueillir des commentaires libres.
5. **Mesurer l'accord.** Deux juges au minimum pour une évaluation sérieuse ; consigner les divergences au lieu de les moyenner. Pas de score composite unique.
6. **Décider et versionner.** Consigner le résultat, les corrections, le motif, le SHA/version, et ce qui reste incertain.

### 10.3 Exemple de grille (à adapter)

| Dimension | Question | Échelle | Commentaire qualitatif |
|---|---|---|---|
| Cohérence stylistique | Les choix sont-ils plausibles pour le profil demandé ? | 1–5 + NSP | Quels traits évoquent le style ? lesquels le contredisent ? |
| Cohérence locale | Les couches interagissent-elles utilement ? | 1–5 + NSP | Conflits, masquages, complémentarités |
| Groove | Le mouvement est-il convaincant (timbre, articulation compris) ? | 1–5 + NSP | Qu'est-ce qui pousse / retient ? |
| Évolution | Le morceau respire-t-il et se développe-t-il ? | 1–5 + NSP | Moments forts/faibles, transitions |
| Diversité | Les variantes du même brief sont-elles distinctes ? | 1–5 + NSP | En quoi diffèrent-elles ? |
| Contrôle | Le musicien comprend-il et peut-il corriger ? | 1–5 + NSP | Interfaces, explications, réversibilité |
| Robustesse | Reproductibilité, absence d'incidents, transitions | 1–5 + NSP | Bugs, sauts, collisions |
| Qualité sonore | Équilibre spectral, phase, dynamique, clipping | 1–5 + NSP | Défauts et choix assumés |

« NSP » = ne sait pas / non applicable. L'échelle n'est pas une certification ; elle structure la discussion.

---

## 11. Anti-patrons et modes de défaillance

| Anti-patron | Symptôme | Correction |
|---|---|---|
| **Le style comme preset** | Une étiquette déclenche un motif et des réglages fixes | Profil = distribution conditionnelle + plan + preuves |
| **Le BPM comme groove** | Confondre tempo et organisation rythmique | Décrire pouls, grille, relations, articulation, politique de grave |
| **La bande comme instrument** | « Le sub est le kick », « 90–250 Hz est la basse » | Attribution seulement avec stems/écoute/annotation ; sinon indéterminé |
| **L'énergie comme continuité** | « Beaucoup de grave donc grave continu » | Mesurer séparément part et continuité ; contre-exemple Code Therapy |
| **Le profil de flux comme temps** | « Le flux sub au pas 3 est à contretemps » | Le pas 0 est le flux large bande ; relations relatives seulement |
| **Le microtiming fantôme** | Résidus de grille sur STFT 93 ms présentés comme swing | Features symboliques + grille vérifiée ; sinon s'abstenir |
| **L'écoute inventée** | « On entend clairement… » sans écoute | `listened: false` ; dire « mesure » ou « hypothèse » |
| **La généralisation depuis un tutoriel** | « La psytrance fait toujours X » | Périmètre, niveau E, alternatives, contradiction Myloops/Bonedo |
| **Le mélange par moyenne** | Mélanger deux styles en moyennant chaque paramètre | Bundles par section/axe, compatibilités, écoute |
| **La variation sans invariant** | Chaque mesure diffère, le groove se dissout | Plan de phrase, microvariations conditionnées, invariants |
| **L'optimisation du métrique** | Le système maximise un score descriptif | Évaluation multi-niveaux, écoute humaine, diversité |
| **L'absence non pensée** | Remplir tous les espaces disponibles | L'absence et le retrait sont des décisions explicites |
| **Le rollback oublié** | Une modification destructive n'est pas annulable | Diff typé + snapshot + journal |

---

## 12. Contrats minimaux (indépendants du moteur)

Pour qu'un système — HI-GTS ou autre — implémente ce modèle sans le dénaturer, les contrats suivants suffisent :

1. **Reconnaître** retourne un `GrooveProfile` avec preuves, fiabilité, alternatives, données manquantes ; jamais une étiquette seule.
2. **Construire** exige un `GroovePlan` avant les événements ; chaque décision non triviale référence une règle, un profil ou une décision humaine ; la génération est reproductible par graine.
3. **Modifier** n'applique un `EditOperation` que dans un `edit_diff` complet : invariants, ajustements dépendants, contrôles, rollback ; l'humain peut refuser/annuler.
4. **Évaluer** sépare contraintes dures, descripteurs et écoute ; aucun score unique ne décide seul.
5. **Tracer** chaque changement de version, de règle, de profil et de corpus ; les règles et profils sont versionnés séparément du code.

---

## 13. Programme de validation du modèle

| Étape | Objectif | Critère de sortie |
|---|---|---|
| V1 — Annotation symbolique | Annoter grille, sections, couches et événements de 2–3 morceaux du corpus avec écoute | Mesures de microtiming et de positions sur grille vérifiables |
| V2 — Séparation de sources | Tester une séparation kick/basse/percussions validée par comparaison au mix et écoute | Features de couches disponibles avec fiabilité A/B |
| V3 — Corpus élargi | 5–10 morceaux par sous-style, labels/périodes variés, cas hybrides et contre-exemples | Profils stylistiques avec E3 pour les traits convergents, E2 sinon |
| V4 — Banc d'essai génératif | Générer des variantes par plans contrastés, évaluer en A/B aveugle | Preuve que les plans produisent des différences utiles et contrôlables |
| V5 — Réplication | Un tiers ré-exécute mesures, reconnaissance et évaluation | Résultats reproductibles et écarts expliqués |

**Tant que V1–V3 ne sont pas faits**, les profils de ce dossier restent des **aides conditionnelles** : ils orientent la construction et la discussion, ils ne certifient pas un groove et ne constituent pas des règles officielles.
