# Proposition de Skill v0.2 — « Ingénierie de l'intelligence musicale »

**Étude :** `research/groove-intelligence-study-2026-12` · **Statut :** proposition soumise au propriétaire · **Date :** 2026-12-24

**Base de référence :** `Skill_ingenierie_intelligence_musicale_v0.1.md` (v0.1, 391 lignes, 15 sections, fichier hors dépôt). Ce fichier n'est **pas modifié** par l'étude ; la présente proposition décrit ce que deviendrait la Skill en v0.2 si le propriétaire l'accepte.

**Documents liés :** [Étude](GROOVE-INTELLIGENCE-STUDY.md) · [Modèle de features](GROOVE-FEATURE-MODEL.md) · [Comparaison des styles](GROOVE-STYLE-COMPARISON.md) · [Corpus et sources](annex/CORPUS-AND-SOURCES.md) · [Protocole de mesure](annex/MEASUREMENT-PROTOCOL-AND-RESULTS.md)

> **Périmètre.** Cette proposition ne modifie ni le moteur HI-GTS, ni CORE, ni GHI, ni SYNTH, ni aucune autre branche/PR. Elle ne transforme aucune hypothèse en règle officielle. Elle tire de l'étude des exigences de méthode et de rédaction pour la Skill.

---

## 1. Pourquoi une v0.2

La v0.1 pose un cadre solide : comprendre avant de générer, fonction avant instrument, BASSE ≠ BASSLINE, dimensions orthogonales, relations avant isolation, règles graduées, écoute humaine indispensable, traçabilité, contrôle humain. L'étude confirme ces principes et en révèle cinq **lacunes opérationnelles** :

1. **La politique de grave n'est pas nommée comme objet de décision.** La v0.1 parle des fonctions de basse et des relations kick/basse, mais pas de la distinction entre *quantité* de grave et *continuité* du grave. Or Code Therapy cumule 92,5 % d'énergie en 30–250 Hz et 54,3 % de continuité sub : deux morceaux peuvent avoir « beaucoup de grave » avec des politiques opposées.
2. **La reconnaissance n'a pas de format de sortie.** La v0.1 donne une fiche d'annotation par morceau, pas un **profil de groove relationnel** avec hypothèses, fiabilité, alternatives et champs indéterminés.
3. **La construction n'a pas de grammaire explicite.** Elle décrit des composants (intention, planificateur, générateurs, relations) mais pas l'objet qui les relie : espaces de motifs, contraintes, invariants, preuves.
4. **La modification n'a pas de format.** La v0.1 exige des suggestions éditables, réversibles et traçables ; elle ne dit pas comment un opérateur typé, ses invariants et ses ajustements dépendants doivent être déclarés.
5. **Les mesures computationnelles ne sont pas assez encadrées.** La v0.1 prévient qu'un BPM peut être faux d'un facteur 2 ou 4 et que les fréquences ne prouvent pas une fonction ; l'étude montre qu'il faut aussi encadrer les **fenêtres**, **l'ancrage de phase**, la **résolution temporelle**, les **champs de grille** et la **provenance des étiquettes**. Sans cela, on peut produire des chiffres exacts et des conclusions fausses (cas v1 de Marc Burt, résidus de grille sur STFT de 93 ms).

La v0.2 ne réécrit pas la philosophie de la v0.1 ; elle la rend **opératoire et falsifiable**.

---

## 2. Changelog synthétique

| # | Changement | Type | Sections v0.1 touchées | Source dans l'étude |
|---|---|---|---|---|
| 1 | Trois principes ajoutés (13–15) | Ajout | §2 | Partie 8 ; modèle de features §0–§1 |
| 2 | Types de preuve explicites + niveaux E portés par l'affirmation + règle d'abstention + couches L0/L1/L2 | Renforcement | §3 | Politique de preuve (§3 de l'étude) ; modèle §3 |
| 3 | Distinction tranchée **observation d'écoute** / **mesure computationnelle** / **annotation symbolique** | Renforcement | §3, §9, §11 | Toute l'étude (aucune écoute) |
| 4 | Axes A1–A10 et table de désambiguïsation des mots (`rolling`, `offbeat`, `triplet`, `pedal`, `kick-drive`, `mental`, `acid`) | Ajout | §4 | Modèle §2.3 |
| 5 | Ontologie BASSE / BASSLINE enrichie : arbre de décision, politique de grave, relations kick/basse | Renforcement | §5 | Modèle §2.2, §4.6, §4.7 |
| 6 | Profils stylistiques = distributions conditionnelles avec preuves, couverture `n`, alternatives, exclusions ; interdiction de créer un profil avec `n = 0` | Renforcement | §6 | Comparaison des styles §0–§4 |
| 7 | Objet `Rule` normalisé (id, type, portée, énoncé, preuve, niveau, contre-exemples, mode d'échec, overridable, propriétaire, version) | Renforcement | §6 | Modèle §5.3–§5.4 |
| 8 | Hybridation : bundles cohérents par axe/section, compatibilités explicites, jamais de moyenne de paramètres | Précision | §7 | Modèle §9.2 |
| 9 | Grammaire du groove : `GroovePlan`, `PatternSpace`, `RelationSpec`, `PhrasePlan`, `EvidenceHooks` | Ajout | §8 (et annexe A) | Modèle §5 |
| 10 | Opérateurs « Reconnaître », « Construire », « Modifier » avec contrats de sortie (dont `edit_diff` typé) | Ajout | §8 (et annexe B) | Modèle §6–§8, §12 |
| 11 | Méthode d'étude : provenance/empreinte d'abord, fenêtres multiples, sections, vérification des transitions, séparation mesure/écoute | Renforcement | §9 | Protocole de mesure §1, §6 |
| 12 | Fiche YAML v0.2 : provenance, licence, empreinte, `listened`, fenêtres, mesures, hypothèses, alternatives, données manquantes, `evidence_type` élargi | Renforcement | §10 | Modèle §4.11 ; annexe YAML existante |
| 13 | Mesures : catalogue de features A/B/C/D/N, métriques robustes, usages interdits, résolution, champs hérités non utilisables | Ajout | §11 | Protocole de mesure §2–§5 ; modèle §4 |
| 14 | Évaluation : 3 niveaux (déterministe / descriptif / écoute), protocole A/B, diversité des **plans** et pas seulement des vélocités, anti-Goodhart | Renforcement | §12 | Modèle §10 |
| 15 | Livraison : preuves audio non redistribuées, écart entre tests et écoute, PR draft, rapport de contre-audit | Précision | §13 | Étude §9–§10 ; annexe corpus |
| 16 | Anti-patrons de groove (13 modes de défaillance) | Ajout | §14 (et annexe C) | Modèle §11 |
| 17 | Références : chaque source = affirmation + passage + portée + niveau ; sources non consultées déclarées | Précision | §15 | Annexe corpus §2 |

---

## 3. Plan de sections cibles (v0.2)

La numérotation 1–15 de la v0.1 est conservée pour faciliter la comparaison et la relecture. Les ajouts lourds vont dans des annexes.

| Section | Titre v0.2 proposé | Contenu v0.1 conservé | Modifications v0.2 |
|---|---|---|---|
| 1 | Mission | Intégral | Ajout d'une phrase : produire des profils relationnels explicites et des transformations réversibles, pas des presets |
| 2 | Principes non négociables | 12 principes | + principes 13–15 |
| 3 | Types de connaissance et politique de preuve | 7 types, E0–E4 | + types de preuve, niveau porté par l'affirmation, abstention, L0/L1/L2, règle de non-contamination |
| 4 | Modèle musical multidimensionnel | 4.1–4.9 | + axes A1–A10, table des mots à replacer, relation comme objet de première classe |
| 5 | BASSE, BASSLINE et politique de grave | 8 points par couche grave | + définitions formelles, arbre de décision en 8 étapes, types de politique de grave, relations kick/basse, pièges |
| 6 | Styles comme systèmes conditionnels | Profil, types de règles | + `StylisticProfile` formel, objet `Rule`, conditions de promotion E3, interdiction `n = 0` |
| 7 | Mélanges de styles | 7 étapes | + bundles cohérents, incompatibilités explicites, CAS limité des profils incomplets |
| 8 | Architecture fonctionnelle et opérateurs | 9 composants | + couche de profils/preuves, moteur de diff typé + journal, contrats Reconnaître/Construire/Modifier, concept d'invariant |
| 9 | Méthode d'étude d'un genre et d'un corpus | 8 étapes | + étape provenance/licence, fenêtres multiples et sections, scénarios de contrôle, contre-audit |
| 10 | Fiche standard d'annotation | YAML v0.1 | + schéma YAML v0.2 (provenance, mesures, hypothèses, manques, alternatives) |
| 11 | Mesures et outils | Liste d'outils, précautions | + catalogue A/B/C/D/N, métriques robustes, usages interdits, règle des 3 fenêtres, traçabilité des versions |
| 12 | Évaluation d'une génération | 8 dimensions | + 3 niveaux, protocole A/B, NSP, diversité par plans, anti-Goodhart |
| 13 | Collaboration et livraison | Règles, format minimal | + champs licence/empreinte, pas de redistribution audio, séparation tests/écoute/CI, rapport de contre-audit |
| 14 | État de départ et extensions | 8 extensions | Mise à jour : ce qui est fait (étude v0.1), ce qui reste (corpus E3, écoute, séparation de sources) |
| 15 | Références | 10 références de départ | + liste revue et annotée ; distinguer consultée / non consultée |
| Annexe A | Grammaire du groove | — | `GroovePlan`, `PatternSpace`, `RelationSpec`, exemples |
| Annexe B | Opérateurs et diff d'édition | — | Contrats, catalogue d'opérateurs, exemple Code Therapy |
| Annexe C | Anti-patrons | — | 13 modes de défaillance et corrections |
| Annexe D | Protocole de mesure | — | Fenêtres, bandes, pouls, phase, profils, continuité, fiabilité |
| Annexe E | Fiche YAML v0.2 et exemple | — | Schéma complet + exemple Mascalito commenté |

---

## 4. Révisions substantielles

### 4.1 Principes 13–15 (section 2)

Les principes 1–12 sont conservés tels quels. Proposition d'ajout :

13. **Politique de grave avant motif de basse.** Avant de choisir une bassline, décider ce que fait le grave : qui porte la fondation, avec quelle répartition spectrale, quelle continuité, quels espaces et quelles relations au kick. La quantité de grave et sa continuité sont deux dimensions distinctes. Un même motif de basse peut servir des politiques opposées selon l'articulation et le partage de bande.
14. **Le profil de groove est relationnel, multi-hypothèses et explicite sur ses manques.** Une reconnaissance ne produit jamais une étiquette seule : elle produit des fonctions, des relations, des paramètres et des trajectoires, chacun avec sa source, sa fiabilité, son niveau de preuve et ses alternatives. L'abstention est un résultat valide ; l'absence d'une couche est une décision valide.
15. **Toute modification est un diff typé, réversible et justifié.** Une modification déclare son opérateur, sa cible, ses paramètres, ses invariants, ses ajustements dépendants, ses contrôles et son rollback. Elle n'est pas appliquée silencieusement si elle contredit un invariant humain ou fonctionnel : la tension est exposée et l'arbitrage revient à l'humain.

**Pourquoi ces trois principes et pas d'autres ?** Ils correspondent aux trois opérations que l'étude devait rendre opérationnelles (reconnaître, construire, modifier) et à l'apport le plus solide des mesures : la politique de grave est orthogonale au style et au tempo. Ils n'ajoutent aucune règle de genre.

### 4.2 Politique de preuve (section 3)

**Types de preuve proposés** (en remplacement de la liste `evidence_type` à quatre valeurs de la fiche §10 v0.1, qui reste valide pour les observations) :

| Type | Définition | Exemple |
|---|---|---|
| `documentary` | Source écrite identifiable, avec passage | Ektoplazm « Darkpsy ≈ 148+ BPM » |
| `computational_measurement` | Calcul reproductible sur un fichier identifié ; **n'est pas une écoute** | Continuité sub 92,1 % [90,4–93,3] sur Mascalito |
| `symbolic_annotation` | Événements, grille, sections, couches annotés dans un format symbolique | MIDI, transcription rythmique |
| `listening_annotation` | Écoute humaine réelle, horodatée, par un auditeur identifié | « À 01:12, le sub semble tenu sous le kick » |
| `producer_practice` | Pratique décrite par un producteur ou un fabricant | Bonedo : attaque filtrée, première note faible |
| `inference` | Interprétation ou hypothèse dérivée | « Politique de grave pleine/continue » |
| `design_decision` | Choix de conception assumé par le système ou le propriétaire | « Recalculer les constantes en ms au changement de tempo » |

**Règles :**
- Le niveau E0–E4 porte sur **l'affirmation produite**, pas sur le type de source ni sur le prestige de l'auteur. Une page de netlabel peut soutenir E1 pour une étiquette ; un article évalué par les pairs sur la pop ne soutient pas une règle sur la tekno.
- Une **mesure computationnelle** ne s'écrit jamais « on entend », « j'ai écouté », « observation audio » sans écoute réelle. Le champ `listened` reste `false` tant qu'aucune écoute n'a eu lieu.
- Une **étiquette de style** (netlabel, archive, auto-publication) est une métadonnée de provenance avec un niveau de confiance (`low`/`medium`/`high`), pas une vérité musicale.
- **Règle de promotion** : E1 → E2 exige plusieurs sources indépendantes ou un corpus réduit annoté ; E2 → E3 exige un corpus varié, des sources croisées, des contre-exemples examinés et une écoute ; E3 → E4 exige réplication indépendante. Le nombre de liens n'est jamais un critère suffisant.
- **Abstention** : un champ non étayé reste `null`/`indéterminé` avec une raison et la liste des données nécessaires pour trancher.
- **Non-contamination** : L0 (brut) → L1 (dérivé reproductible) → L2 (interprétatif). Une interprétation L2 ne devient jamais un fait par stockage ou répétition.

### 4.3 Modèle musical (section 4)

Ajout d'une table d'axes A1–A10 (fonction ; organisation temporelle ; accentuation/dynamique ; hauteur ; articulation ; timbre/source ; partage spectral et traitement ; relations ; phrase/temps long ; performance/contrôle) et d'une table de désambiguïsation :

| Mot | Axes | Ce qu'il ne faut pas en déduire |
|---|---|---|
| `rolling` | A2 + A5 + A6 + A8 | Pas une position unique, pas « 16e », pas une fonction |
| `offbeat` | A2 | Pas un timbre, pas une politique de grave, pas une preuve de style |
| `triplet` | A2 | Pas un motif complet ni un style |
| `pedal` | A4 | Pas une fondation à soi seul |
| `kick-drive` | A1 + A8 | Pas une piste obligatoire |
| `mental` | A6/A8/A9 | Pas une classe stylistique univoque |
| `acid` | A5 + A6 + A7 | Pas une fonction unique ni un tempo |

La **relation** devient un objet de première classe : `{type, cible_a, cible_b, timing, enveloppe, partage_spectral, accents, intention, preuve}`. Les relations de traitement (ducking, bus commun) sont distinguées des relations musicales (alternance, coïncidence, réponse) tout en notant leur couplage.

### 4.4 BASSE, BASSLINE et politique de grave (section 5)

La section 5 est réorganisée en quatre sous-parties :

1. **Définitions** : BASSE = fonction(s) de fondation/soutien du grave, portée par une ou plusieurs couches, avec ou sans hauteur séquencée ; BASSLINE = organisation séquencée de hauteurs, durées, silences, accents, tenues et slides. Ne pas confondre nom de piste, fonction et motif.
2. **Arbre de décision en 8 étapes** (reconnaissance ou construction) : fondation requise ? → fournisseurs → politique de grave → bassline requise ? → fonctions de la bassline → relations au kick et aux autres couches → espace de motifs → invariants et contrôles.
3. **Politiques de grave** : `plein/continu`, `canalisé/modulé`, `alternance avec espace`, `dominé par le transitoire`, `autre/combiné`. Chaque politique est une **hypothèse de fonction** étayée par la quantité de grave (parts spectrales) et la continuité sub, jamais par l'une seulement. La politique de grave est une décision d'intention, pas un marqueur de style déduit de l'étiquette.
4. **Pièges** : « le sub est le kick » (faux sans séparation) ; « 90–250 Hz est la basse » (faux : c'est une bande) ; « beaucoup de grave donc grave continu » (contre-exemple Code Therapy) ; « offbeat donc politique de grave canalisée » (non) ; « le profil de flux montre un contretemps » (le pas 0 est le pic du flux large bande, pas un temps).

### 4.5 Styles conditionnels et règles (section 6)

**Objet `Rule` normalisé :**

```yaml
rule:
  id: G-05
  type: technical_constraint | local_stylistic_invariant | tendency | option | exception | human_decision
  scope: {families: [...], period: ..., region_or_label: ..., conditions: ...}
  statement: ""
  rationale: ""
  evidence: [{source_or_run, passage_or_metric, evidence_type, level}]
  level: E0|E1|E2|E3|E4
  counterexamples: []
  failure_mode: ""
  overridable: true
  owner: ""
  version: ""
```

**Règles de prudence :**
- Un profil stylistique est une **distribution conditionnelle** : bundle de décisions cohérentes (politique de grave + relation kick/basse + espace de motifs + articulation) avec poids, preuves, alternatives, exclusions, incertitudes. Pas un dictionnaire de paramètres moyens.
- **Aucun profil n'est créé si `n = 0`** ; un profil à `n = 1` est un cas documenté, pas un profil de génération.
- Aucune règle n'atteint E3/E4 dans l'étude actuelle. Les seules règles proposées sont des contraintes techniques, décisions de conception, options documentées ou tendances de corpus à tester.
- La **promotion** d'une option en invariant local exige : corpus varié (plusieurs morceaux, labels, périodes), écoute annotée par plusieurs juges, contre-exemples recherchés, mesures fiables, périmètre daté.

### 4.6 Grammaire et opérateurs (section 8 + annexes A/B)

- **Reconnaître** → `GrooveProfile` : hypothèses de pouls/mesure, carte des rôles, politique de grave, relations, trajectoire de phrase, hypothèses de style, fiabilité, alternatives, données manquantes.
- **Construire** → `GroovePlan` avant les événements : `PulseFrame`, `RoleMap`, `LowEndPlan`, `RelationPlan`, `PatternSpaces`, `ArticulationPlan`, `PhrasePlan`, `EvidenceHooks`. La génération est reproductible par graine ; plusieurs candidats contrastés sont produits (dont une variante minimale).
- **Modifier** → `edit_diff` typé : opérateur, cible, paramètres, raison, invariants (technique, fonctionnel, relationnel, stylistique conditionnel, humain), ajustements dépendants, conflits, plan de validation, rollback, approbation humaine requise ou non. Catalogue d'opérateurs : `change_tempo`, `shift_layer_phase`, `change_subdivision`, `change_gate_or_articulation`, `change_low_end_policy`, `change_timbre_or_band`, `add_layer`/`remove_layer`, `add_fill_or_variation`, `simplify_or_subtract`, `replace_pattern_actualization`, `hybridize_sections`, `change_section_trajectory`.
- **Invariants** : une modification qui contredit un invariant humain ou fonctionnel produit une **tension** affichée, pas une application silencieuse. Les opérations se composent en transaction avec rollback si une étape bloquante échoue.

### 4.7 Fiche YAML v0.2 (section 10)

La fiche v0.1 est conservée dans son esprit (permissive, champs non devinés). Ajouts proposés :

```yaml
track:
  # identité et provenance
  study_id: ""
  artist: ""
  title: ""
  version: ""
  year: null
  style_label: ""
  style_label_source: ""
  style_tags: []
  style_confidence: "low|medium|high"   # confiance dans l'étiquette, pas dans le groove
  scene_region_period: ""
  source_url: ""
  license: ""
  audio_sha256: ""
  audio_md5: ""
  audio_version: ""
  # statut épistémique
  listened: false
  listening_source: null
  evidence_types_present: [computational_measurement]
  # tempo et pouls
  declared_bpm: null
  declared_bpm_source: ""
  bpm_status: "stable|ambiguous_octave|unstable|not_established|null"
  measured_pulse:
    windows: [{start: 0.0, end: 0.0, bpm: null, autocorr_r: null}]
    hypotheses: []
    octave_ambiguity: "none|possible|unresolved"
  meter: null
  grid_anchor: "flux large bande (pas 0 non métrique)"
  # mesures agrégées (médiane [min–max]) — uniquement si mesuré
  summary_metrics:
    band_shares:
      sub: null
      bass: null
      lowmid: null
      mid: null
      high: null
      air: null
    low_end_share: null
    sub_continuity: null
    sub_min_relative_db: null
    onset_density_per_s: null
    triplet_ratio_exploratory: null
  # interprétation
  groove_profile_ref: ""
  low_end_policy_hypothesis: {label: null, status: "hypothesis", alternatives: []}
  style_hypotheses: []
  overall_bpm_estimate: null      # valeur perçue si écoute ou symbolique, sinon null
  notes: ""
# segments / observations : structure v0.1 conservée, avec
#   evidence_type: listening_annotation | computational_measurement | symbolic_annotation | source | inference
#   window: {start, end}  # timestamps réellement examinés
limitations: []
missing_data: []
```

Règles : ne jamais remplir un champ par supposition ; toute observation doit porter un timestamp ou une fenêtre ; `listened: false` interdit toute formulation d'écoute ; les champs agrégés indiquent la méthode et la plage ; les hypothèses restent dans `hypotheses`/`groove_profile_ref`, pas dans les faits.

### 4.8 Mesures (section 11)

Ajout d'un **catalogue de features** avec fiabilité :

- **A — robuste** : parts spectrales, `sub_plus_bass_share`, BPM stable avec `r` élevé, métadonnées et empreintes vérifiées.
- **B — indicatif** : continuité sub (fraction du cycle à moins de 12 dB du pic), minimum relatif, densité d'onsets, pouls stable à `r` modéré.
- **C — exploratoire** : profils de flux de 16 points par période ancrés sur le flux large bande, décalage relatif sub vs 90–250 Hz/aigus, contraste de profil, ratio ternaire.
- **D — invalide dans ce contexte** : résidus d'onsets sur grille de flux, microtiming audio avec STFT de 93 ms, attribution instrumentale par bande.
- **N — non mesuré** : grille métrique, hauteurs, microtiming, stéréo, sections.

Précautions à intégrer dans la v0.2 :

1. **Fenêtres multiples obligatoires** pour un morceau : au moins 3 fenêtres (ex. 15 / 40 / 65 %, 45 s) ; ne jamais conclure sur une seule fenêtre ; signaler les transitions (cas Marc Burt).
2. **Profils de flux = forme moyenne d'une période de pouls**, pas 16 pas de mesure ; résolution `τ/16` (19–29 ms aux tempos stables ; 39–42 ms à période double) ; lissage STFT de 93 ms.
3. **Phase ancrée sur le flux large bande** : le pas 0 n'est ni un temps, ni un downbeat, ni un kick ; les profils décrivent des relations relatives entre bandes.
4. **BPM** : ambiguïté d'octave (facteur 2) à afficher ; période retenue et `r` par fenêtre ; le critère de stabilité `max−min ≤ 1 BPM` ne juge pas la force de l'autocorrélation.
5. **Le champ « sub » désigne une bande (30–90 Hz)**, pas un instrument ; le champ `bass` désigne 90–250 Hz.
6. **Aucune métrique héritée non validée** ne doit être utilisée dans une conclusion ; les champs conservés pour traçabilité sont listés.
7. **Reproductibilité** : figer versions, paramètres, scripts, JSON d'entrée/sortie et fenêtres ; ne pas modifier les résultats à la main.

### 4.9 Évaluation (section 12)

- **Trois niveaux** : (1) contraintes déterministes (schéma, timing, fonctions requises, invariants) ; (2) descripteurs mesurés (avec fiabilité, sans seuil de style absolu) ; (3) écoute humaine (A/B aveugle, au moins deux juges pour une évaluation sérieuse, commentaires qualitatifs, désaccords consignés).
- **Protocole A/B** : définir A/B, écrire les différences attendues avant l'écoute, neutraliser loudness/durée/ordre, juges si possible non impliqués, passages global/rythmique/couches/son/arrangement, grille 8 dimensions + « NSP », pas de score composite unique.
- **Anti-Goodhart** : ne jamais optimiser la continuité sub, la part de grave ou un score descriptif comme cible unique.
- **Diversité** : le test « anti-preset » exige que deux générations du même brief diffèrent sur des décisions de plan (fonctions, politique de grave, relations, trajectoire), pas seulement sur des vélocités.
- **Versionner** : résultat, commentaires, corrections, motif, SHA, ce qui reste incertain.

### 4.10 Collaboration et livraison (section 13)

Le format minimal v0.1 est conservé ; ajouts :

- `Source / licence / empreinte` : chaque audio cité est identifié par URL, licence constatée et SHA-256 ; pas de fichier audio redistribué sans droit vérifié ; en cas de divergence de licence (ex. Code Therapy 4.0 vs 3.0), la signaler.
- `Statut d'écoute` : écrire explicitement « aucune écoute humaine » ou lister les écoutes réelles (auditeur, date, timestamps).
- `Tests / mesures / CI` : distinguer preuve de test, preuve de mesure, preuve d'écoute, preuve de fonctionnement matériel ; indiquer si une CI a tourné ou non.
- `Contre-audit` : lister les points faibles connus (CA-1 à CA-9 dans l'étude), les limites d'échantillon et les données manquantes.
- **PR draft** par défaut pour une étude ; pas de fusion sans accord explicite du propriétaire ; aucun changement hors du périmètre déclaré.

### 4.11 Anti-patrons (section 14 + annexe C)

Treize anti-patrons à graver dans la Skill : le style comme preset ; le BPM comme groove ; la bande comme instrument ; l'énergie comme continuité ; le profil de flux comme temps ; le microtiming fantôme ; l'écoute inventée ; la généralisation depuis un tutoriel ; le mélange par moyenne ; la variation sans invariant ; l'optimisation du métrique ; l'absence non pensée ; le rollback oublié. Chacun a un symptôme et une correction (voir [GROOVE-FEATURE-MODEL.md](GROOVE-FEATURE-MODEL.md) §11).

---

## 5. Ce que la v0.2 ne doit pas contenir (garde-fous)

1. **Aucune règle de genre E3/E4** issue de cette étude : pas de « la psytrance fait… », « le hardtek utilise… », « la politique de grave de X est… ».
2. **Aucun preset par sous-style** : les profils sont des distributions conditionnelles avec alternatives et incertitudes ; pas de dictionnaire de paramètres moyens.
3. **Aucune attribution instrumentale depuis l'audio mixte** : le modèle interdit « la bande 30–90 Hz est le kick » sans séparation validée ou écoute.
4. **Aucune continuité sub comme marqueur de style** : elle décrit une politique de grave ; Emix (91,4 %) et Tura (92,3 %) ont des valeurs élevées comme les morceaux psy.
5. **Aucune mesure présentée comme écoute** : `listened: false` partout où aucune écoute n'a eu lieu ; les fiches ne contiennent que des mesures computationnelles.
6. **Aucune dépendance à HI-GTS** : la Skill reste lisible et utilisable hors HI-GTS ; le vocabulaire de HI-GTS n'apparaît pas dans les définitions génériques.
7. **Aucune règle « psygressive »** : terme non documenté dans notre corpus, aucun morceau ; le signaler comme lacune, pas comme profil.
8. **Aucune modification du moteur ni des autres branches/PR** : cette proposition est un document d'étude.

---

## 6. Critères d'acceptation de la v0.2

La v0.2 peut être considérée comme prête à être adoptée par le propriétaire si :

| # | Critère | Vérification proposée |
|---|---|---|
| AC-1 | Les 12 principes v0.1 sont conservés sans affaiblissement ; les principes 13–15 sont ajoutés | Relecture ligne à ligne / diff |
| AC-2 | La nouvelle section 3 distingue les 7 types de preuve, porte E sur l'affirmation et interdit l'écoute inventée | Relecture ; recherche de formulations d'écoute dans les fiches |
| AC-3 | La section 5 sépare BASSE, BASSLINE, politique de grave et relation kick/basse ; l'arbre de décision est complet | Relecture ; test sur 2 exemples (Mascalito, Code Therapy) |
| AC-4 | Les profils stylistiques sont des distributions conditionnelles avec preuves, `n`, alternatives, exclusions ; aucun profil `n = 0` | Revue de la comparative des styles |
| AC-5 | La fiche YAML v0.2 est valide et sans champ obligatoire en double ; les hypothèses ne sont pas dans les faits | Validation syntaxique YAML ; échantillon Mascalito |
| AC-6 | Les métriques sont classées A/B/C/D/N ; les usages interdits et la liste des champs hérités sont explicites | Revue du protocole ; absence de conclusions tirées des champs D |
| AC-7 | Le protocole d'évaluation A/B et les tests anti-preset sont opérationnels | Relecture ; simulation sur un brief |
| AC-8 | La Skill reste utilisable hors HI-GTS et ne contient aucune référence moteur obligatoire | Relecture ; glossaire |
| AC-9 | Toutes les affirmations non triviales portent source/méthode, périmètre et niveau ; les sources non consultées sont signalées | Revue de la section 15 |
| AC-10 | Aucune règle E3/E4 ni attribution instrumentale non prouvée n'est présentée comme acquise | Recherche de formules interdites |

---

## 7. Décisions attendues du propriétaire

| # | Décision | Options | Recommandation |
|---|---|---|---|
| D-1 | Adopter les principes 13–15 dans le texte de référence | accepter / amender / rejeter | Accepter : ils rendent opératoires les trois opérations |
| D-2 | Remplacer `evidence_type` à 4 valeurs par les 7 types de preuve | remplacer / conserver / mapper | Remplacer avec table de correspondance (`listening` → `listening_annotation`, `source` → `documentary`, `measurement` → `computational_measurement`, `inference` → `inference`) |
| D-3 | Ajouter `listened` et champs de provenance obligatoires dans la fiche | oui / non | Oui |
| D-4 | Créer des annexes A–E ou intégrer le contenu dans les sections | annexes / intégration / mixte | Annexes pour la grammaire, les opérateurs, les anti-patrons, le protocole, la fiche ; résumé dans les sections |
| D-5 | Définir une politique de profils stylistiques : nombre minimal de morceaux pour `n` (plus de 0), conditions de promotion E3 | fixer un seuil / laisser au cas par cas | Fixer un seuil indicatif (≥ 5 morceaux variés + écoute multi-juges + contre-exemples) et exiger un dossier de preuve |
| D-6 | Statuer sur le terme « psygressive » | documenter / retirer / laisser ouvert | Laisser ouvert avec mention « non documenté » |
| D-7 | Décider si la Skill doit inclure un schéma machine-readable (`GrooveProfile`, `GroovePlan`, `Rule`, `EditOperation`) | oui / non | Oui, en annexe, comme schémas conceptuels indépendants du moteur |
| D-8 | Définir l'articulation avec HI-GTS (qui possède le moteur, qui possède les profils) | document séparé / annexe / rien | Document séparé : la Skill ne spécifie pas le moteur |
| D-9 | Choisir la licence des documents v0.2 | selon dépôt / CC | Selon la politique du dépôt ; pas de décision unilatérale |

---

## 8. Plan de mise en œuvre proposé (hors présent travail)

1. **Validation propriétaire** de la présente proposition (D-1 à D-9).
2. **Rédaction de la v0.2** dans un fichier distinct `Skill_ingenierie_intelligence_musicale_v0.2.md` (ne pas écraser la v0.1).
3. **Contrôle croisé** : relire chaque affirmation de la v0.2 avec la grille « affirmation → preuve → niveau → portée → limite » ; vérifier que les règles candidates G-01 à G-11 ne sont jamais citées comme règles officielles.
4. **Banc d'essai** : appliquer la fiche et les opérateurs à deux cas (Mascalito mesures seules ; un cas avec écoute) pour vérifier la lisibilité et l'absence de champs inventés.
5. **Validation YAML** et cohérence des exemples.
6. **Versionnage** : conserver v0.1, joindre le changelog, dater, signer la décision propriétaire.

---

## 9. Limites de la présente proposition

- Elle est fondée sur **une seule étude**, 11 morceaux, 3 fenêtres, sans écoute, avec 1 à 3 morceaux par famille et plusieurs lacunes (Tribe, Mental Tribe, Forest, Progressive Psy, Psygressive).
- Les ajouts proposés sont largement des **décisions de conception et des garde-fous méthodologiques** ; ils ne sont pas validés par l'usage.
- Les schémas YAML et les contrats d'opérateurs sont des propositions conceptuelles, non implémentées dans HI-GTS et non testées par un moteur.
- Les exemples de valeurs (Mascalito, Code Therapy, etc.) sont des mesures de l'étude, pas des cibles de génération.
- La proposition ne traite pas : la synthèse audio, le mixage, la stéréo, la performance live outillée, l'interface, la sécurité, ni la gouvernance complète du dépôt.

Elle doit être lue avec l'[étude](GROOVE-INTELLIGENCE-STUDY.md), le [modèle de features](GROOVE-FEATURE-MODEL.md) et la [comparaison des styles](GROOVE-STYLE-COMPARISON.md), qui contiennent les preuves et les limites détaillées.
