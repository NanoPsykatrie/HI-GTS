# Étude « Intelligence du groove » — dossier de recherche

**Branche :** `research/groove-intelligence-study-2026-12` · **Base :** `origin/main` au commit `69ef215d1bc72fcda668857e08f9f26c2cfe8047` · **Version :** 0.1 · **Date :** 2026-12-24

Ce dossier contient une étude documentaire et computationnelle sur la manière dont une intelligence musicale peut **reconnaître**, **construire** et **modifier** un groove cohérent avec une intention stylistique sans reproduire un preset. Il porte sur dix familles stylistiques : Free Tekno, Tribe, Mental Tribe, Hardtek, Acidcore, Psytrance Full-On, Darkpsy, Forest, Progressive Psy / Psygressive et Progressive Trance.

> **À lire avant tout chiffre.**
> 1. **Aucune écoute humaine n'a été effectuée.** Toutes les observations sonores sont des mesures computationnelles reproductibles sur des fenêtres explicites ; les interprétations et hypothèses sont étiquetées.
> 2. **Aucune règle de style E3/E4 n'est établie.** Le corpus compte 11 morceaux (1 à 3 par famille), sans morceau Psygressive ni Progressive Psy, avec plusieurs étiquettes de provenance faible.
> 3. **Aucun fichier audio n'est versionné** et aucun moteur (HI-GTS, CORE, GHI, SYNTH) n'a été modifié.

---

## 1. Carte du dossier

| Fichier / dossier | Rôle |
|---|---|
| [GROOVE-INTELLIGENCE-STUDY.md](GROOVE-INTELLIGENCE-STUDY.md) | **Livrable principal.** Résumé exécutif, politique de preuve, corpus, dispositif de mesure, 11 fiches de morceaux, lecture transversale, réponse opérationnelle (reconnaître / construire / modifier), limites et contre-audit, sources. |
| [GROOVE-FEATURE-MODEL.md](GROOVE-FEATURE-MODEL.md) | **Modèle proposé.** Ontologie BASSE / BASSLINE, axes orthogonaux, couches L0/L1/L2, catalogue de features avec fiabilité A/B/C/D/N, grammaire du groove, règles candidates, opérateurs `Reconnaître` / `Construire` / `Modifier`, profils conditionnels, protocole d'évaluation, anti-patrons. |
| [GROOVE-STYLE-COMPARISON.md](GROOVE-STYLE-COMPARISON.md) | **Dossiers par famille stylistique** : sources, mesures du corpus, propositions conditionnelles (E0–E2), limites, `n` par famille, matrice de couverture, priorités pour un corpus E3. |
| [SKILL-V0.2-PROPOSAL.md](SKILL-V0.2-PROPOSAL.md) | **Proposition de Skill v0.2** : changelog, plan des 15 sections cibles, révisions substantielles (principes 13–15, preuve, ontologie, profils, grammaire, opérateurs, fiche YAML, mesures, évaluation, anti-patrons), critères d'acceptation, décisions attendues du propriétaire. |
| [annex/MEASUREMENT-PROTOCOL-AND-RESULTS.md](annex/MEASUREMENT-PROTOCOL-AND-RESULTS.md) | **Protocole et résultats détaillés** : définitions des métriques, tableau des 33 fenêtres, synthèse par morceau, corrections v1→v3, reproduction, contrôles. |
| [annex/CORPUS-AND-SOURCES.md](annex/CORPUS-AND-SOURCES.md) | **Corpus et sources** : manifeste des 11 morceaux (URL, licences, durées, BPM déclarés, empreintes, provenance), fiches des 18 documents textuels + pages de sortie, matrice affirmation → source → usage, limites. |
| `annex/measurements/` | Sorties de référence : `summary.json`, `window_analyses.json`, `summary_table.csv`, `summary_table.md`, `window_table.md`, `track-annotations.yaml`, `manifest_probe.json`, `release_meta.json`. |
| `annex/scripts/` | Scripts exécutés : `groove_measure_v2.py` (une fenêtre), `aggregate_v3.py` (11 × 3 fenêtres), `build_annex.py` (tableaux + YAML), `track_meta.py`, `manifest_probe_v2.py`, `release_meta.py`. |

---

## 2. Résultats clés

### 2.1 Ce qui a été fait

- 11 morceaux libres (7 Archive.org, 4 Ektoplazm), sous licences Creative Commons, identifiés par URL, licence et empreinte SHA-256/MD5.
- 18 documents textuels lus (articles évalués par les pairs, documentation de netlabel, tutoriels de praticiens, pages encyclopédiques et blogs), plus les métadonnées des pages de sortie.
- Mesures DSP sur **3 fenêtres de 45 s par morceau** (15 %, 40 %, 65 % de la durée décodée), soit **33 fenêtres** : parts spectrales par bandes, pouls et stabilité, continuité de la bande sub, densité d'onsets, profils de flux par bandes (exploratoires), ratio de subdivision (exploratoire).
- **Deux itérations correctives** (v1 → v2 → v3) : phase ancrée sur le flux large bande et non sur le sub, profils renommés « 16 points par période de pouls », métrique « on-beat/off-beat » supprimée, fenêtre unique remplacée par 3 fenêtres (cas Marc Burt), champs de grille hérités écartés.

### 2.2 Chiffres saillants (mesures computationnelles, sans écoute)

| Morceau | Étiquette | BPM (fenêtres 1/2/3) | Statut | 30–250 Hz | Continuité sub |
|---|---|---|---:|---:|---:|
| Emix — Foxy Brown | Free Tekno / Analog Tekno | 89,9 / 181,3 / 181,3 | ambigu (octave) | 93,5 % | 91,4 % |
| Tura — Lacedemone | Hardtek / Tribecore | 94,8 / 191,4 / 94,8 | ambigu (octave) | 83,1 % | 92,3 % |
| Davidoid — Insanity | Acidcore / Mental Tekno | 175,2 / 175,2 / 175,2 | stable | 73,2 % | 87,3 % |
| HardWarist — Panic Room15 | Tribecore | 187,9 / 187,9 / 187,9 | stable | 77,0 % | 69,8 % |
| QuimTek — Tribe On It 2014 b1 | Mental Tekno / Tribe (auto-déclaré) | 195,0 / 195,0 / 195,0 | stable | 91,5 % | 78,0 % |
| craptop — Corrosive | Acidcore | 72,8 / 123,05 / 95,7 | non établi | 77,1 % | 79,8 % |
| Mascalito — Rhythmical Disorder | Full-On / Twilight | 149,8 / 149,8 / 149,8 | stable | 88,0 % | 92,1 % |
| Intra Frekish Void — Void Momentum | Darkpsy | 161,5 / 161,5 / 161,5 | stable | 88,0 % | 94,0 % |
| Golomp — Carnival Station | Darkpsy / Forest | 147,7 / 147,7 / 147,7 | stable | 81,6 % | 90,7 % |
| Code Therapy — Scape From Reality | Progressive / Techno (proxy) | 127,6 / 127,6 / 127,6 | stable | 92,5 % | 54,3 % |
| Marc Burt & Beat Doctor — Aerial Photograph (Marc Burt mix) | Progressive Trance | 132,5 / 132,5 / 132,5 | stable | 86,7 % | 81,0 % |

**Lectures autorisées :**

1. **8 morceaux sur 11** ont la même période de pouls aux trois fenêtres ; pour les 4 morceaux à BPM déclaré par Ektoplazm, l'écart mesuré est ≤ 0,7 BPM. Emix et Tura sont ambigus en octave ; craptop n'a pas de pouls établi.
2. **La quantité de grave ne distingue pas les styles** : 30–250 Hz porte 73,2–93,5 % de l'énergie dans les 11 morceaux.
3. **Quantité de grave et continuité du sub sont orthogonales** : Code Therapy a 92,5 % d'énergie en 30–250 Hz et la continuité sub la plus faible (54,3 %) ; Mascalito, Intra et Golomp combinent 81,6–88,0 % et 90,7–94,0 %. Mais Emix (91,4 %) et Tura (92,3 %) ont aussi une continuité élevée : **la continuité sub n'est pas un marqueur de style**, c'est une dimension de politique de grave.
4. **Les profils de flux sont exploratoires** : le « pas 0 » est la phase du flux large bande, pas un temps ; les décalages entre flux sub et flux 90–250 Hz/aigus décrivent des relations relatives entre bandes, pas un placement sur temps/contretemps ni une attribution instrumentale.
5. **Le ratio ternaire (0,76–1,07) ne montre aucune dominance ternaire systématique** à l'échelle du pouls et ne teste ni les fills, ni les triolets locaux, ni le swing.

### 2.3 Ce que l'étude ne permet pas de dire

- Qu'une bassline est « roulante », « offbeat », « en 16e » ou « en triolets » : aucune écoute, aucune séparation de sources, aucune grille métrique annotée.
- Qui (kick, sub, basse, pad) occupe une bande de fréquences donnée.
- Qu'un motif de basse, un tempo ou une politique de grave définit un style.
- Qu'une règle de style atteint E3/E4 : la couverture est de 1 à 3 morceaux par famille, avec des étiquettes de curation ou d'uploader.

---

## 3. Statut et périmètre

- **Statut :** étude de recherche v0.1, soumise pour revue via une PR **draft** ; aucune fusion sans accord du propriétaire.
- **Périmètre modifié :** `research/groove-intelligence-study-2026-12/` uniquement. Aucun changement du moteur HI-GTS, du noyau, de GHI, de SYNTH, des autres branches ou PR.
- **Pas d'écoute :** `listened: false` dans toutes les annotations ; les documents le répètent et n'emploient « observation audio » que nié ou distingué de « mesure computationnelle ».
- **Pas de redistribution audio :** seules les URL, licences, durées et empreintes sont publiées ; les MP3 restent hors dépôt.
- **Divergences conservées :** licence Code Therapy (page 4.0 vs texte du ZIP 3.0), durée Archive.org de HardWarist (282,08 s listés vs 273,28 s décodés), année Golomp (ID3 2017 vs sortie 2018), années absentes (Emix, Tura, Davidoid).

---

## 4. Sources principales

- **Méthode / théorie :** Danielsen et al. (2023), *Popular Music* 42(1) ; Bruford et al. (2020), *ISMIR* ; Anderson, Eigenfeldt & Pasquier (2013), GEDMAS ; Petiau (2015), *Dancecult* ; Grynszpan (2000), *Chimères*.
- **Pratiques / outils :** Bonedo (2024, psytrance kick/bass/percussion) ; Myloops (kick/bass psytrance) ; Roland Articles (2025, TB-303) ; Ektoplazm (guide et pages de style Full-On, Darkpsy, Forest, Progressive, pages de sortie).
- **Contexte / vocabulaire (prudence) :** Wikipédia EN « Free tekno », Wikipédia FR « Tekno » et « Tribe (musique) » (pages signalées), Cheperz (hardtek), Vinylbleu (2026, Tribe vs Hardtek).

Détail, passages utilisés, portée et niveau de preuve dans [annex/CORPUS-AND-SOURCES.md](annex/CORPUS-AND-SOURCES.md).

---

## 5. Reproductibilité

L'audio n'est pas versionné. Pour reproduire :

1. Télécharger les 11 MP3 aux URL de [annex/CORPUS-AND-SOURCES.md](annex/CORPUS-AND-SOURCES.md) et vérifier les empreintes de `annex/measurements/manifest_probe.json`.
2. Placer les fichiers dans l'arborescence attendue par `annex/scripts/aggregate_v3.py` (décrite dans [annex/MEASUREMENT-PROTOCOL-AND-RESULTS.md](annex/MEASUREMENT-PROTOCOL-AND-RESULTS.md) §7.1).
3. Exécuter `python -X utf8 aggregate_v3.py` avec Python 3.13, librosa 1.1.0, numpy 2.5.5, scipy 1.18.1.
4. Les scripts `build_annex.py` et `track_meta.py` produisent les tableaux et `track-annotations.yaml` à partir des JSON v3, sans recalculer les mesures.

**Contrôles déjà effectués :** 11 morceaux × 3 fenêtres = 33 fenêtres ; aucune valeur `NaN`/`null` dans les métriques utilisées ; recalcul indépendant des médianes et plages ; cohérence des fenêtres (45 s, bornes conformes) ; liens locaux ; absence de formulation d'écoute humaine ; contrôle structurel du YAML. Détail en annexe de mesure §7.2.

---

## 6. Limites principales (contre-audit)

1. **Pas d'écoute humaine** : aucune validation perceptive, aucune attribution instrumentale.
2. **Corpus réduit** : 11 morceaux, 1–3 par famille ; aucun morceau Psygressive / Progressive Psy ; un seul « Tribe » à provenance faible ; un seul « Forest » à double étiquette ; Code Therapy = proxy Progressive/Techno.
3. **Fenêtres** : 3 × 45 s par morceau (≈ 26–58 % de la durée), pas d'analyse par sections ; une fenêtre peut inclure une transition (Marc Burt).
4. **Mesures** : STFT 92,9 ms pour le grave ; profils ancrés sur le flux large bande ; pas de séparation de sources ; pouls estimé par autocorrélation avec une règle de sélection qui peut échouer sur l'octave ; profils et ratio ternaire exploratoires.
5. **Sources** : les sources évaluées par les pairs ne portent pas sur le groove tekno/psy ; les sources de style sont des netlabels, wikis signalés, blogs et tutoriels (E1–E2 au mieux).

Points de contre-audit détaillés (CA-1 à CA-9) : [GROOVE-INTELLIGENCE-STUDY.md](GROOVE-INTELLIGENCE-STUDY.md) §8.2.
