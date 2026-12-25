# Annexe — Protocole de mesure et résultats détaillés

**Étude :** `research/groove-intelligence-study-2026-12` · **Version :** 0.1 · **Date :** 2026-12-24

> **Statut de preuve.** Toutes les valeurs de cette annexe sont des **mesures computationnelles** effectuées sur les fichiers audio décrits dans [CORPUS-AND-SOURCES.md](CORPUS-AND-SOURCES.md). **Aucune écoute humaine n'a eu lieu.** Une mesure de bande ou d'enveloppe n'attribue pas un instrument : « sub », « bass », « mid », « high » désignent des bandes de fréquences, pas des pistes ou des fonctions.

---

## 1. Environnement, entrées et fenêtres

| Élément | Valeur |
|---|---|
| Interpréteur | Python 3.13.17 (distribution embarquée) |
| Bibliothèques | `librosa 1.1.0`, `numpy 2.5.5`, `scipy 1.18.1`, `soundfile 0.14.0` |
| Décodage | `librosa.load(path, sr=22050, mono=True)` ; rééchantillonnage interne de librosa |
| STFT | `librosa.stft`, `n_fft=2048` (fenêtre 92,9 ms), `hop_length=128` (5,805 ms), magnitude `|S|` ; 375 trames/s environ |
| Scripts | `annex/scripts/groove_measure_v2.py` (analyse d'une fenêtre), `annex/scripts/aggregate_v3.py` (11 morceaux × 3 fenêtres) |
| Fenêtres | 3 par morceau, longueur 45,0 s, début à 15 %, 40 % et 65 % de la durée décodée ; bornes écrêtées à `[0, durée − 45 s]` |
| Agrégation | médiane des 3 valeurs par fenêtre ; plage `[min–max]` ; les profils sont la médiane point par point des profils normalisés par fenêtre |
| Fichiers sources | 11 MP3 libres (7 Archive.org, 4 Ektoplazm) ; empreintes, tailles, débits et fréquences dans `annex/measurements/manifest_probe.json` |
| Audio versionné | **aucun** |

**Pourquoi trois fenêtres.** La version v1 utilisait une seule fenêtre de 60 s centrée à 45 % de la durée. Pour Marc Burt & Beat Doctor, cette fenêtre (171,3–231,3 s) tombait dans une transition/breakdown où la part 30–250 Hz chutait à 31 % et les médiums dominaient, alors que les fenêtres du corps du morceau donnent 83–88 % de 30–250 Hz. Trois fenêtres à 15 %, 40 % et 65 % réduisent ce risque sans prétendre remplacer une analyse par sections.

---

## 2. Définitions opératoires des métriques

### 2.1 Bandes et parts d'énergie

| Bande | Bornes (Hz) | Rôle descriptif uniquement |
|---|---:|---|
| `sub` | 30–90 | très bas du spectre |
| `bass` | 90–250 | bas du spectre supérieur |
| `lowmid` | 250–600 | bas-médiums |
| `mid` | 600–2000 | médiums |
| `high` | 2000–8000 | aigus |
| `air` | 8000–11000 | extrême aigu (limité par Nyquist = 11 025 Hz) |

Pour une fenêtre, la puissance moyenne par fréquence est `P(f) = moyenne_t |S(f,t)|²`. La part d'une bande est `Σ_{f∈bande} P(f) / Σ_{30≤f<11000} P(f)`.

- Les parts sont calculées **par fenêtre**, puis on prend la médiane et la plage.
- `sub_plus_bass_share` est la médiane des **sommes par fenêtre** `sub + bass` ; `mid_plus_high_share` est la médiane des sommes `mid + high` (600–8000 Hz).
- **Les médianes des composantes ne s'additionnent pas exactement** (elles ne sont pas prises dans la même fenêtre) : par exemple 79,5 % + 13,5 % = 93,0 % alors que la médiane de `sub + bass` vaut 93,5 %. Les tableaux arrondissent en outre à 0,1 %. Ce n'est pas une erreur de somme mais une conséquence de l'agrégation par médiane.

### 2.2 Flux spectral par bande, pouls et phase

1. **Flux par bande** : pour chaque bande, `d = diff(|S|)` le long du temps, partie positive seulement, somme sur les fréquences de la bande, puis moyenne glissante de 3 trames. Le flux « full » utilise 30–11 000 Hz.
2. **Flux low normalisé** : `zscore(flux_sub) + zscore(flux_bass)` (écart-type sur la fenêtre).
3. **Période de pouls** : autocorrélation du flux low centré ; on examine les retards de 0,25 à 0,90 s (soit 66,7 à 240 BPM). Les candidats sont les maxima locaux positifs. Pour chaque candidat, la cohérence de phase vaut `|Σ flux·exp(−2πi·t/τ)| / Σ flux`.
   - on ne garde que les candidats dont la cohérence ≥ 30 % de la cohérence maximale ;
   - on retient le **retard le plus court** dont l'autocorrélation ≥ 88 % du maximum parmi ces candidats.
   - Cette règle privilégie la période la plus courte (donc le BPM le plus rapide) quand plusieurs candidats sont proches ; elle ne tranche pas une ambiguïté d'octave quand la période double est nettement mieux corrélée.
4. **Phase de référence** : moyenne circulaire de l'harmonique 1 du **flux large bande** (30–11 000 Hz) à la période retenue. Le pas 0 d'un profil est donc le pic du flux large bande, **pas un temps musical, pas un downbeat et pas un onset de kick**.
5. **BPM** : `60 / période`. Le BPM mesuré est une période algorithmique ; il peut correspondre au double ou à la moitié du tempo perçu.

### 2.3 Profils de flux et contraste

- **Profil 16 points** : pour chaque cycle complet de période `τ` dans la fenêtre, on échantillonne le flux de chaque bande (et le flux full) à `phase + kτ + sτ/16`, `s = 0…15`. On prend le maximum sur ±2 trames autour du point (fenêtre de 5 trames), on moyenne sur les cycles, puis on normalise par le maximum du profil. Un profil est donc une **forme moyenne d'une période de pouls**, pas une mesure de 16 pas de 16e notes.
- **Résolution** : `τ/16`. Aux périodes stables observées (127,6 à 195,0 BPM), cela fait **19,2 à 29,3 ms par point** ; pour les fenêtres à période double (Emix fenêtre 1, Tura fenêtres 1 et 3, vers 90–95 BPM), environ 39–42 ms par point. Comme la fenêtre STFT dure 92,9 ms, les points voisins sont fortement lissés et non indépendants.
- **Contraste** : `(max(profil) − min(profil)) / max(profil)`. Il décrit l'ampleur de la modulation du flux dans le cycle, pour une bande donnée.
- **Distribution à 4 points** : flux échantillonné à 0, 1/4, 1/2 et 3/4 de la période, normalisé par le maximum des quatre valeurs. Elle reste relative au flux large bande au pas 0.
- **Limite d'interprétation majeure** : ces profils sont ancrés sur le flux large bande. Ils décrivent des **relations de phase entre bandes** (par exemple un flux sub maximal quelques pas après le flux 90–250 Hz) et non une position sur temps/contretemps. Deux bandes dont les flux sont décalés peut venir d'une attaque percussive suivie d'une queue grave, d'un retard de basse, d'une réponse de filtre, d'un traitement de bus, etc. Le dispositif ne départage pas ces hypothèses.

### 2.4 Ratio de subdivision ternaire (exploratoire)

Sur le flux low normalisé, on échantillonne les positions 1/3 et 2/3 de la période (`f13`, `f23`) et les positions 1/4, 1/2, 3/4 (`f14`, `f12`, `f34`). Le ratio publié est :

`ratio = (f13 + f23) / (f12 + f14 + f34) × 1,5`

Le facteur 1,5 compare la moyenne des valeurs aux deux positions ternaires à la moyenne des valeurs aux trois positions binaires. Un ratio ≈ 1 signifie simplement « autant de flux low aux positions 1/3–2/3 qu'aux positions intermédiaires binaires », pas « pas de triolets ». Un ratio > 1 indique une dominance grossière des positions ternaires **à l'échelle d'une seule période de pouls**, dépendante de l'ancrage de phase de la fraction de période. Cette métrique ne voit ni les triolets locaux, ni les fills, ni une grille de 16e, ni le swing. Elle est classée **exploratoire**.

### 2.5 Densité d'onsets

Le flux full est normalisé par son 99e centile. Les onsets sont les maxima locaux de `scipy.signal.find_peaks` avec `prominence=0.06` et `distance=int(0.05 / FRAME_S) = 8` trames, soit environ 46 ms (et non 50 ms). La densité est le nombre d'onsets divisé par la durée de la fenêtre.

- Ce détecteur large bande ne distingue pas percussion, synthé, voix ou transitoire de filtre ; il ne compte pas des notes.
- `find_peaks` s'applique au flux lissé sur 3 trames (17,4 ms) : la densité est un ordre de grandeur.

### 2.6 Continuité de la bande sub (30–90 Hz)

Pour chaque cycle complet `[phase + kτ, phase + (k+1)τ[` :

- enveloppe RMS du sub : `env(t) = sqrt(moyenne_{f∈[30,90[} |S(f,t)|²)`, convertie en dB (`20 log10(max(env, 1e-9))`) ;
- `fraction au-dessus de −12 dB` : proportion des trames du cycle où `env_dB > max_cycle − 12` ;
- `minimum relatif` : `min_cycle − max_cycle` en dB ;
- la métrique de continuité est la moyenne de la fraction sur les cycles ; le minimum relatif est la médiane sur les cycles.

Interprétation bornée : cette métrique voit si l'énergie 30–90 Hz reste, ou non, dans une plage de 12 dB sous son maximum local à l'échelle du cycle. Un minimum relatif de −8 dB signifie que le sub ne descend presque jamais ; −24 dB signifie qu'une partie du cycle est nettement plus faible. Elle ne localise pas le creux sur un temps musical et n'identifie pas la source (kick, sub tenu, queue de basse, pad, gate, master). La résolution est limitée par la fenêtre STFT de 92,9 ms : une attaque de 5 ms n'est pas résolue.

### 2.7 Métriques héritées présentes dans les JSON mais non utilisées

`summary.json` et `window_analyses.json` conservent, pour traçabilité, des champs calculés par `groove_measure_v2.py` qui **ne sont pas utilisés** dans l'étude :

| Champ(s) | Raison de non-utilisation |
|---|---|
| `onset_grid_resid_ms_std(_median)`, `onset_abs_resid_ms_median(_median)`, `onset_share_within_15ms_median` | Résidus d'onsets par rapport à une grille de 16 points par période ancrée sur le flux large bande. La grille n'est pas une grille métrique annotée et les résidus se comportent comme un artefact de grille dense ; aucune conclusion de microtiming n'en est tirée. |
| `triplet_grid_closer_share_median` | Proportion d'onsets plus proches d'une grille à 12 points que d'une grille à 16 points ; les deux grilles sont ancrées sur le flux, non sur le temps, et leurs densités diffèrent. Non interprétable comme préférence métrique. |
| `triplet_offbeat_to_binary_mid_flux_ratio_median` | Ratio `(f13+f23)/(2·f12)` sans la normalisation 1,5 ; exploratoire au même titre que le ratio publié, non utilisé dans les conclusions. |
| Champs `onset_share_within_30ms` présents dans les fenêtres | Même famille que les résidus de grille ; non utilisés. |

Les champs v1 de l'ancien fichier `audio/analysis/summary.json` (grille « 16 pas de mesure », `offbeat8_to_onbeat4_flux_ratio`, résidus de kick) sont **invalidés** et ne font pas partie de ce dossier.

---

## 3. Résultats par fenêtre (33 fenêtres)

Colonnes : BPM et `r` = autocorrélation du flux low au retard retenu ; parts spectrales en % de l'énergie 30–11 000 Hz ; `30–250 Hz` = sub + bass ; continuité sub = fraction du cycle à moins de 12 dB du pic ; min. rel. = minimum relatif médian du cycle en dB ; onsets/s ; ratio ternaire exploratoire.

| Morceau | Fenêtre | Début–fin (s) | BPM | r | Sub % | Bass % | Low-mid % | Mid % | High % | 30–250 Hz % | Continuité sub % | Min rel. dB | Onsets/s | Ratio 1/3–2/3 vs 1/2 |
|---|---:|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| emix-foxybrown | 15 % | 45.81–90.81 | 89.88 | 0.671 | 79.5 | 13.9 | 3.9 | 2.0 | 0.6 | 93.5 | 91.4 | -8.8 | 8.93 | 1.04 |
| emix-foxybrown | 40 % | 122.16–167.16 | 181.33 | 0.965 | 82.8 | 13.5 | 1.9 | 1.2 | 0.4 | 96.4 | 99.9 | -8.4 | 8.76 | 0.98 |
| emix-foxybrown | 65 % | 198.50–243.50 | 181.33 | 0.910 | 74.8 | 13.5 | 5.5 | 3.6 | 2.3 | 88.2 | 83.9 | -10.0 | 8.31 | 0.86 |
| tura-lacedemone | 15 % | 36.19–81.19 | 94.83 | 0.527 | 37.5 | 45.6 | 5.4 | 6.8 | 4.4 | 83.1 | 92.3 | -9.7 | 6.80 | 1.07 |
| tura-lacedemone | 40 % | 96.52–141.52 | 191.41 | 0.513 | 38.9 | 37.5 | 7.1 | 9.5 | 6.6 | 76.5 | 90.6 | -9.4 | 6.64 | 0.98 |
| tura-lacedemone | 65 % | 156.84–201.84 | 94.83 | 0.581 | 44.1 | 40.5 | 6.2 | 5.5 | 3.5 | 84.6 | 97.4 | -8.8 | 6.76 | 1.16 |
| davidoid-insanity | 15 % | 49.58–94.58 | 175.19 | 0.510 | 57.4 | 17.0 | 4.1 | 9.0 | 4.8 | 74.3 | 87.3 | -17.7 | 11.04 | 0.81 |
| davidoid-insanity | 40 % | 132.21–177.21 | 175.19 | 0.820 | 60.4 | 12.9 | 4.0 | 11.5 | 5.6 | 73.2 | 89.5 | -18.0 | 9.76 | 0.67 |
| davidoid-insanity | 65 % | 214.83–259.83 | 175.19 | 0.593 | 49.4 | 13.8 | 2.3 | 12.8 | 17.4 | 63.2 | 86.5 | -17.8 | 8.42 | 0.92 |
| hardwarist-panic-room15 | 15 % | 40.99–85.99 | 187.93 | 0.837 | 55.2 | 24.1 | 2.4 | 7.1 | 9.5 | 79.2 | 65.2 | -24.4 | 8.40 | 1.01 |
| hardwarist-panic-room15 | 40 % | 109.31–154.31 | 187.93 | 0.934 | 53.8 | 23.2 | 2.5 | 7.2 | 10.7 | 77.0 | 80.3 | -20.6 | 6.91 | 0.99 |
| hardwarist-panic-room15 | 65 % | 177.63–222.63 | 187.93 | 0.881 | 50.6 | 22.9 | 2.2 | 9.8 | 11.2 | 73.5 | 69.8 | -23.9 | 10.20 | 0.95 |
| quimtek-mental-tekno-tribes | 15 % | 72.89–117.89 | 195.02 | 0.832 | 30.2 | 61.2 | 3.3 | 3.4 | 1.8 | 91.5 | 78.0 | -19.2 | 9.80 | 0.91 |
| quimtek-mental-tekno-tribes | 40 % | 194.36–239.36 | 195.02 | 0.903 | 28.0 | 48.2 | 8.0 | 14.6 | 1.1 | 76.2 | 82.0 | -14.7 | 8.33 | 0.92 |
| quimtek-mental-tekno-tribes | 65 % | 315.84–360.84 | 195.02 | 0.841 | 34.0 | 58.9 | 3.2 | 1.8 | 1.9 | 92.8 | 72.0 | -20.1 | 10.16 | 0.88 |
| craptop-corrosive | 15 % | 34.65–79.65 | 72.79 | 0.687 | 57.1 | 22.3 | 11.9 | 4.6 | 3.5 | 79.4 | 67.0 | -30.0 | 5.11 | 0.72 |
| craptop-corrosive | 40 % | 92.40–137.40 | 123.05 | 0.347 | 53.8 | 17.3 | 15.8 | 6.7 | 5.0 | 71.1 | 79.8 | -16.5 | 7.89 | 0.99 |
| craptop-corrosive | 65 % | 150.15–195.15 | 95.70 | 0.287 | 56.0 | 21.1 | 12.5 | 5.8 | 4.0 | 77.1 | 82.2 | -21.1 | 7.27 | 0.76 |
| mascalito-rhythmical-disorder | 15 % | 65.04–110.04 | 149.80 | 0.966 | 69.4 | 22.0 | 3.9 | 3.3 | 1.3 | 91.4 | 93.3 | -14.3 | 9.91 | 0.66 |
| mascalito-rhythmical-disorder | 40 % | 173.44–218.44 | 149.80 | 0.915 | 63.8 | 20.9 | 4.7 | 6.6 | 3.9 | 84.7 | 92.1 | -14.3 | 9.78 | 0.89 |
| mascalito-rhythmical-disorder | 65 % | 281.84–326.84 | 149.80 | 0.925 | 66.2 | 21.8 | 4.8 | 4.8 | 2.2 | 88.0 | 90.4 | -14.3 | 9.49 | 0.81 |
| intrafrekishvoid-void-momentum | 15 % | 51.62–96.62 | 161.50 | 0.882 | 64.5 | 23.5 | 7.4 | 3.5 | 0.9 | 88.1 | 90.6 | -13.4 | 9.07 | 0.92 |
| intrafrekishvoid-void-momentum | 40 % | 137.65–182.65 | 161.50 | 0.878 | 67.2 | 20.2 | 6.6 | 5.1 | 0.8 | 87.3 | 96.6 | -12.7 | 10.13 | 0.88 |
| intrafrekishvoid-void-momentum | 65 % | 223.68–268.68 | 161.50 | 0.901 | 69.9 | 19.7 | 5.6 | 3.8 | 0.8 | 89.6 | 94.0 | -14.2 | 10.69 | 1.02 |
| golomp-carnival-station | 15 % | 81.90–126.90 | 147.66 | 0.858 | 58.7 | 27.1 | 4.8 | 7.0 | 2.2 | 85.8 | 93.3 | -13.7 | 8.98 | 1.01 |
| golomp-carnival-station | 40 % | 218.40–263.40 | 147.66 | 0.808 | 58.0 | 21.3 | 5.2 | 12.3 | 2.8 | 79.3 | 90.7 | -13.0 | 8.71 | 1.01 |
| golomp-carnival-station | 65 % | 354.90–399.90 | 147.66 | 0.850 | 64.2 | 17.4 | 5.5 | 8.4 | 4.2 | 81.6 | 88.6 | -10.8 | 8.07 | 0.82 |
| codetherapy-scape-from-reality | 15 % | 71.13–116.13 | 127.60 | 0.908 | 82.5 | 15.3 | 0.5 | 0.6 | 1.0 | 97.8 | 54.9 | -20.3 | 6.11 | 0.82 |
| codetherapy-scape-from-reality | 40 % | 189.68–234.68 | 127.60 | 0.929 | 77.0 | 15.6 | 4.3 | 1.9 | 1.2 | 92.5 | 50.8 | -21.1 | 8.13 | 0.76 |
| codetherapy-scape-from-reality | 65 % | 308.23–353.23 | 127.60 | 0.816 | 66.3 | 11.4 | 9.9 | 8.7 | 3.2 | 77.8 | 54.3 | -30.1 | 7.69 | 0.74 |
| marcburt-aerial-photograph-a | 15 % | 57.10–102.10 | 132.51 | 0.845 | 44.1 | 44.3 | 2.1 | 2.6 | 6.3 | 88.4 | 65.5 | -46.6 | 6.33 | 0.90 |
| marcburt-aerial-photograph-a | 40 % | 152.27–197.27 | 132.51 | 0.799 | 42.2 | 40.6 | 3.8 | 6.1 | 6.7 | 82.8 | 89.3 | -9.7 | 3.93 | 0.85 |
| marcburt-aerial-photograph-a | 65 % | 247.44–292.44 | 132.51 | 0.727 | 42.7 | 44.0 | 2.8 | 5.1 | 4.9 | 86.7 | 81.0 | -34.9 | 6.93 | 0.78 |

**Lecture des cas limites.**

- **Emix** : fenêtre 1 à période double (89,88 BPM, r = 0,671), fenêtres 2–3 à 181,33 BPM (r = 0,965 et 0,910). La médiane de continuité sub agrège des cycles de durées différentes (cf. contre-audit CA-2).
- **Tura** : fenêtres 1 et 3 à période double (94,83 BPM), fenêtre 2 à 191,41 BPM ; r modérés (0,51–0,58) dans les trois cas. Aucun BPM retenu.
- **craptop** : trois périodes différentes (72,79 / 123,05 / 95,70 BPM) et r faibles (0,687 / 0,347 / 0,287). Aucun pouls stable ; mesures de continuité sub à interpréter avec réserve puisque la période est mal définie.
- **Mascalito, Intra, Golomp** : périodes identiques sur les 3 fenêtres ; écarts aux BPM déclarés respectivement −0,20, −0,30 et +0,66 BPM.
- **Marc Burt** : fenêtre 2 (152,27–197,27 s) inclut le début de la transition qui a piégé la fenêtre unique v1 ; la densité d'onsets y chute à 3,93/s et le minimum relatif sub y est moins creusé (−9,7 dB) que dans les fenêtres 1 et 3 (−46,6 et −34,9 dB), ce qui illustre la variabilité par section.

---

## 4. Synthèse par morceau (médiane des 3 fenêtres)

| Morceau | Durée (s) | BPM par fenêtre (r) | Statut | Sub % | Bass % | Mid % | High % | 30–250 Hz % [min–max] | Continuité sub % [min–max] | Min rel. dB | Onsets/s [min–max] |
|---|---:|---|---|---:|---:|---:|---:|---|---|---:|---|
| emix-foxybrown | 305.4 | 89.9 / 181.3 / 181.3 (0.67 / 0.96 / 0.91) | ambigu (octave) | 79.5 | 13.5 | 2.0 | 0.6 | 93.5 [88.2–96.4] | 91.4 [83.9–99.9] | −8.8 | 8.76 [8.31–8.93] |
| tura-lacedemone | 241.3 | 94.8 / 191.4 / 94.8 (0.53 / 0.51 / 0.58) | ambigu (octave) | 38.9 | 40.5 | 6.8 | 4.4 | 83.1 [76.5–84.6] | 92.3 [90.6–97.4] | −9.4 | 6.76 [6.64–6.80] |
| davidoid-insanity | 330.5 | 175.2 / 175.2 / 175.2 (0.51 / 0.82 / 0.59) | stable | 57.4 | 13.8 | 11.5 | 5.6 | 73.2 [63.2–74.4] | 87.3 [86.5–89.5] | −17.8 | 9.76 [8.42–11.04] |
| hardwarist-panic-room15 | 273.3 | 187.9 / 187.9 / 187.9 (0.84 / 0.93 / 0.88) | stable | 53.8 | 23.2 | 7.2 | 10.7 | 77.0 [73.5–79.2] | 69.8 [65.2–80.3] | −23.9 | 8.40 [6.91–10.20] |
| quimtek-mental-tekno-tribes | 485.9 | 195.0 / 195.0 / 195.0 (0.83 / 0.90 / 0.84) | stable | 30.2 | 58.9 | 3.4 | 1.8 | 91.5 [76.2–92.8] | 78.0 [72.0–82.0] | −19.2 | 9.80 [8.33–10.16] |
| craptop-corrosive | 231.0 | 72.8 / 123.05 / 95.7 (0.69 / 0.35 / 0.29) | non établi | 56.0 | 21.1 | 5.8 | 4.0 | 77.1 [71.1–79.4] | 79.8 [67.0–82.2] | −21.1 | 7.27 [5.11–7.89] |
| mascalito-rhythmical-disorder | 433.6 | 149.8 / 149.8 / 149.8 (0.97 / 0.92 / 0.93) | stable | 66.2 | 21.8 | 4.8 | 2.2 | 88.0 [84.7–91.4] | 92.1 [90.4–93.3] | −14.3 | 9.78 [9.49–9.91] |
| intrafrekishvoid-void-momentum | 344.1 | 161.5 / 161.5 / 161.5 (0.88 / 0.88 / 0.90) | stable | 67.2 | 20.2 | 3.8 | 0.8 | 88.0 [87.3–89.6] | 94.0 [90.6–96.6] | −13.4 | 10.13 [9.07–10.69] |
| golomp-carnival-station | 546.0 | 147.7 / 147.7 / 147.7 (0.86 / 0.81 / 0.85) | stable | 58.7 | 21.3 | 8.4 | 2.8 | 81.6 [79.3–85.8] | 90.7 [88.6–93.3] | −13.0 | 8.71 [8.07–8.98] |
| codetherapy-scape-from-reality | 474.2 | 127.6 / 127.6 / 127.6 (0.91 / 0.93 / 0.82) | stable | 77.0 | 15.3 | 1.9 | 1.2 | 92.5 [77.8–97.8] | 54.3 [50.8–54.9] | −21.1 | 7.69 [6.11–8.13] |
| marcburt-aerial-photograph-a | 380.7 | 132.5 / 132.5 / 132.5 (0.84 / 0.80 / 0.73) | stable | 42.7 | 44.0 | 5.1 | 6.3 | 86.7 [82.8–88.4] | 81.0 [65.5–89.3] | −34.9 | 6.33 [3.93–6.93] |

**Critère de « stabilité ».** `aggregate_v3.py` déclare un pouls `stable` si `max(BPM) − min(BPM) ≤ 1,0` sur les trois fenêtres. Ce test ne juge pas la force de l'autocorrélation (Davidoid fenêtre 1 a r = 0,510) ni l'octave perçue. Il signifie seulement que la même période a été retenue dans les trois fenêtres. Les cas Emix, Tura et craptop échouent à ce test et sont classés `ambiguous_octave_or_unstable` ; leur cause est précisée par les valeurs de r (ambiguïté d'octave pour Emix/Tura ; pouls non établi pour craptop).

---

## 5. Observé / interprété : ce que les chiffres permettent et ne permettent pas

### 5.1 Ce qui est directement mesuré

| Constat | Portée | Niveau |
|---|---|---|
| 8 morceaux sur 11 ont la même période de pouls aux 3 fenêtres ; 4 BPM déclarés Ektoplazm retrouvés à ≤ 0,7 BPM près | 11 morceaux, 3 fenêtres de 45 s | E1–E2 (constat de corpus) |
| Part 30–250 Hz médiane de 73,2 % à 93,5 % | Tous les extraits mesurés | E2 (constat de corpus) |
| Continuité sub de 54,3 % à 94,0 % ; les 3 morceaux psytrance mesurés sont ≥ 90,7 %, mais Emix (91,4 %) et Tura (92,3 %) aussi | 11 morceaux | E2 (constat de corpus) ; **non discriminant entre styles** |
| Code Therapy : part 30–250 Hz 92,5 %, continuité sub 54,3 % | 1 morceau, 3 fenêtres | E1 |
| QuimTek : 58,9 % de l'énergie en 90–250 Hz contre 30,2 % en 30–90 Hz | 1 morceau, 3 fenêtres | E1 |
| Profils de flux : flux sub décalé de quelques points de période par rapport au flux 90–250 Hz/aigus pour Davidoid, Intra, Code Therapy (et d'autres) | Profils ancrés sur le flux large bande, 3 fenêtres | E1, exploratoire |

### 5.2 Ce qui est interprété (hypothèses)

- « Politique de grave continue / plein » pour Mascalito, Intra, Golomp, Emix, Tura : compatible avec une continuité sub élevée ; **ne dit pas** qui (kick, sub, basse) produit cette continuité.
- « Politique de grave canalisée / modulée » pour Code Therapy, HardWarist, Quimtek, craptop : compatible avec une continuité sub plus basse ou un minimum relatif plus creux ; **ne dit pas** qu'il s'agit d'un gate, d'un offbeat ou d'un vide entre kick et basse.
- « Décalage attaque / queue grave » pour les profils où le flux sub culmine après le flux 90–250 Hz/aigus : hypothèse parmi d'autres (retard volontaire de basse, enveloppe de filtre, sidechain, latence de traitement).
- « Esthétique percussive/bruitiste » pour HardWarist (part high 10,7 %, mid 7,2 %) : interprétation, pas attribution d'instrument.

### 5.3 Ce qui est impossible avec ce dispositif

1. Dire si une bassline est « sur le temps », « à contretemps », « roulante » ou « en triolets » : aucune grille métrique annotée, aucun onset de kick identifié, phase ancrée sur le flux large bande.
2. Attribuer l'énergie d'une bande à un instrument ou à une fonction.
3. Mesurer un microtiming de quelques millisecondes : la fenêtre STFT des basses est de 92,9 ms ; les résidus de grille sont écartés.
4. Conclure sur la stéréo, la phase inter-canal ou le mastering : décodage mono uniquement, pas de mesure de phase, pas de mesure de loudness normative.
5. Conclure sur l'ensemble d'un morceau : 135 s analysées par morceau (25–58 % de la durée), hors transitions pour l'essentiel mais pas systématiquement.
6. Conclure sur un style : 1 à 3 morceaux par famille, étiquettes de curation.

---

## 6. Historique des corrections (v1 → v2 → v3)

| Version | Ce qui a été fait | Problème / statut |
|---|---|---|
| v1 (`groove_analyze.py`, ancien `audio/analysis/`) | Une fenêtre de 60 s à 45 % ; profils « 16 pas » ; métrique « offbeat8/onbeat4 » ; résidus d'onsets sur grille ; résidus de kick ; continuité sub | **Remplacée.** Grille prise pour une mesure ; phase ancrée sur le sub ; une seule fenêtre (piège Marc Burt) ; couverture incomplète (Code Therapy absent du test de stabilité). Champs invalidés. |
| v2 (`groove_measure_v2.py`, `run_v2.py`, `multiwindow_v2.py`) | Phase ancrée sur le flux large bande ; renommage des profils en « 16 points par période » ; suppression de la métrique offbeat/onbeat ; 3 fenêtres de 45 s ; ajout du ratio ternaire normalisé | Base de la v3. Les sorties `analysis_v2/` ne sont pas les résultats finaux ; seuls les manifestes et métadonnées de fichiers sont réutilisés. |
| v3 (`aggregate_v3.py`, `audio/analysis_v3/`) | Agrégation des 11 morceaux × 3 fenêtres ; médiane et plage ; stabilité sur 3 fenêtres ; tableaux et YAML | **Version de référence de ce dossier.** Champs hérités non utilisés signalés en §2.7. |

---

## 7. Reproduction et contrôles

### 7.1 Reproduction des mesures

Les scripts archivés sont ceux exécutés dans l'espace de travail temporaire de l'étude. Ils supposent l'arborescence suivante (l'audio n'est pas versionné) :

```text
<dossier_de_travail>/
  groove_measure_v2.py
  aggregate_v3.py
  audio/raw/emix-foxybrown.mp3
  audio/raw/tura-lacedemone.mp3
  audio/raw/davidoid-insanity.mp3
  audio/raw/hardwarist-panic-room15.mp3
  audio/raw/quimtek-mental-tekno-tribes.mp3
  audio/raw/craptop-corrosive.mp3
  audio/raw/marcburt-aerial-photograph-a.mp3
  audio/raw/unzipped/mascalito/01 - Mascalito - Rhythmical Disorder.mp3
  audio/raw/unzipped/intrafrekishvoid/01 - Intra Frekish Void - Void Momentum.mp3
  audio/raw/unzipped/golomp/01 - Golomp - Carnival Station.mp3
  audio/raw/unzipped/codetherapy/01 - Code Therapy - Scape From Reality.mp3
```

Les fichiers se récupèrent aux URL listées dans [CORPUS-AND-SOURCES.md](CORPUS-AND-SOURCES.md) et se vérifient avec les empreintes de `annex/measurements/manifest_probe.json`. Commande d'agrégation (depuis le dossier de travail) :

```powershell
python -X utf8 aggregate_v3.py
```

Cela écrit `audio/analysis_v3/summary.json` et `window_analyses.json`. Les scripts `build_annex.py`, `track_meta.py`, `manifest_probe_v2.py` et `release_meta.py` documentent la production des tableaux et des métadonnées ; `build_annex.py` lit les JSON v3 et écrit `summary_table.*`, `window_table.md` et `track-annotations.yaml`.

### 7.2 Contrôles effectués sur les livrables

- 11 morceaux, 3 fenêtres chacun, 33 fenêtres ; aucun `NaN` ni `null` dans les métriques utilisées de `window_analyses.json` et `summary.json`.
- Cohérence des médianes et plages : recalcul des médianes/min/max à partir des 33 fenêtres et comparaison aux valeurs de `summary.json`.
- Cohérence des fenêtres : 45,0 s (± 0,02 s) et débuts conformes à 15 / 40 / 65 % de la durée (bornés).
- Vérification que les champs hérités signalés en §2.7 ne sont utilisés dans aucune conclusion.
- Vérification des liens Markdown locaux, de la présence des 11 fiches et des 10 dossiers de style, et absence de formule affirmant une écoute humaine.
- Aucune modification hors de `research/groove-intelligence-study-2026-12/`.

Les résultats détaillés par bande et par profil sont dans `annex/measurements/summary.json` (synthèse), `window_analyses.json` (33 fenêtres), `summary_table.csv`, `summary_table.md`, `window_table.md` et `track-annotations.yaml`.
