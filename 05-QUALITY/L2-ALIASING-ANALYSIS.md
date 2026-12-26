# L2 — Analyse de l'aliasing audio

**Statut :** proposition méthodologique QA — non mesurée sur HI-GTS  
**Date :** 2026-12-26  
**Périmètre :** analyse de signal L2 ; aucune certification sonore ou musicale  
**Liens de gouvernance :** registre des preuves (PR #65) ; carte de convergence des branches (PR #66)

## 1. Objectif et vocabulaire

L'aliasing est le repliement spectral produit lorsqu'une composante située hors de la bande représentable par un système échantillonné apparaît, après échantillonnage ou traitement numérique, à une fréquence différente dans la bande observée.

Pour une fréquence d'échantillonnage (F_s), la fréquence de Nyquist est (F_s/2). La bande de Nyquist n'est pas une zone de transition : un signal destiné à être échantillonné doit être limité en bande en amont, avec une marge et un filtre adaptés.

Pour une fréquence analogique positive (f), une fréquence repliée dans [0, Fs/2] peut être calculée par :
`f_alias = |((f + Fs/2) mod Fs) - Fs/2|`.
Cette relation illustre le repliement idéal ; les systèmes réels ont aussi des réponses de filtre, des images spectrales et des artefacts dépendant de l'implémentation.

**À distinguer :**
- harmoniques et bandes latérales réellement générées par le moteur ;
- images spectrales liées à l'interpolation / reconstruction ;
- aliasing replié dans la bande utile ;
- bruit numérique, erreurs d'arrondi et artefacts de modulation ;
- distorsion non linéaire légitime dans le modèle choisi, versus aliasing non maîtrisé.

Un spectre riche en hautes fréquences ne prouve pas l'aliasing. Une composante repliée peut en revanche tomber dans la bande audible et être difficile à identifier à l'écoute seule.

## 2. Sources de risque dans un instrument logiciel

| Source | Mécanisme / risque | Méthodes pertinentes |
|---|---|---|
| Saw, square, pulse, PWM | Discontinuités et séries harmoniques très riches | BLEP / minBLEP / polyBLEP, oscillateurs band-limited, analyse selon pitch |
| Hard sync, phase reset | Discontinuités et énergie haute fréquence | Tests de sync, pitch et rapport maître/esclave |
| FM / PM | Bandes latérales nombreuses, dépendantes de l'index et des fréquences | Matrice de fréquences, index faible à élevé |
| Wavetable | Tables insuffisamment band-limited, interpolation et transposition | Mipmaps / tables par bande, tests de pitch et d'interpolation |
| Filtres résonants | Résonance élevée, modulation rapide, éventuelle non-linéarité | Sweeps, résonance, modulation, niveaux |
| Saturation / waveshaping / clipping | Création d'harmoniques pouvant dépasser Nyquist | Oversampling correctement filtré, tests multi-niveaux |
| Sample playback | Transposition, resampling, boucle, interpolation | Samples de référence, ratios de transposition |
| Transitoires percussifs | Fronts rapides et contenu spectral étendu | Analyse attaque/corps, référence haute résolution |
| Sommation / bus / master | Non-linéarités cumulées et surcharge | Tests par étage et chaîne complète |

La simple présence d'un oscillateur ou d'un filtre ne permet pas de conclure qu'il aliasera : il faut tester le chemin réel et ses paramètres.

## 3. Méthodes de réduction

### 3.1 Génération band-limited

Pour les oscillateurs à discontinuités, privilégier une génération adaptée à la bande, par exemple des méthodes de correction de discontinuité de type BLEP / minBLEP / polyBLEP, ou des tables de formes d'onde band-limited sélectionnées selon la fréquence.

Pour les wavetables, documenter la stratégie de tables multi-bandes, l'interpolation et les limites de pitch. Une simple interpolation linéaire ne garantit pas une bande limitée.

### 3.2 Oversampling

L'oversampling augmente la fréquence interne de traitement avant un retour à la fréquence du projet. Il peut repousser les produits de distorsion hors de la bande finale, mais ne garantit pas à lui seul l'absence d'aliasing.

Un chemin correctement conçu doit documenter :
1. le facteur d'oversampling ;
2. le filtre d'interpolation / anti-imaging ;
3. le traitement effectué à la fréquence interne ;
4. le filtre anti-aliasing avant décimation ;
5. la latence et la compensation éventuelle ;
6. la gestion des états de filtres et des transitions de mode ;
7. les éventuels chemins non oversamplés en parallèle.

Facteurs ×2, ×4, ×8 ou autres : ce sont des configurations à comparer, pas des niveaux de qualité garantis. Le facteur optimal dépend du traitement, du signal, des filtres, du coût CPU et du niveau d'aliasing résiduel mesuré.

### 3.3 Filtrage et limites

Un filtre de sortie ne peut pas retirer une composante déjà repliée dans la bande utile sans également affecter le contenu légitime situé à cette fréquence. La prévention doit donc intervenir avant le repliement : génération band-limited, oversampling et filtrage de décimation appropriés.

## 4. Protocole expérimental L2

### 4.1 Conditions à fixer

Pour chaque rendu, consigner :
- commit exact et version du moteur ;
- moteur / instrument / instance / preset ;
- fréquence d'échantillonnage du projet et du rendu ;
- fréquence interne et facteur d'oversampling réellement appliqués ;
- taille de bloc / buffer et mode offline ou temps réel ;
- pitch, notes, vélocités, modulation et paramètres ;
- seed et état initial lorsque pertinents ;
- gain d'entrée / sortie et chaîne de traitement ;
- format, profondeur, normalisation, dither et limiteur d'export ;
- durée, fenêtre d'analyse et paramètres FFT/STFT.

Désactiver les traitements non étudiés. Si un traitement ne peut pas être désactivé, le documenter et le garder identique entre les comparaisons.

### 4.2 Tests de base

**A. Oscillateurs**
- Saw, square, pulse/PWM, sync et FM si disponibles.
- Plusieurs notes graves, médiums et aiguës ; plusieurs rapports de sync / fréquences FM.
- Rendu isolé, sans filtre ni effet lorsque possible.
- Comparaison du spectre et du résidu à une référence haute résolution.

**B. Non-linéarités**
- Sinus à fréquence connue, à plusieurs niveaux d'entrée.
- Soft clip, hard clip, saturation et filtre non linéaire, si disponibles.
- Comparaison du chemin ×1 et des facteurs d'oversampling réellement implémentés.
- Mesure des produits repliés résiduels, pas seulement de la THD totale.

**C. Filtres**
- Sweep de fréquence et de résonance.
- Modulation lente et rapide.
- Plusieurs niveaux d'entrée.
- Vérifier les variations selon pitch, résonance et fréquence d'échantillonnage.

**D. DrumKit et samples**
- Kick, snare, hats et autres voix isolés.
- Plusieurs vélocités / niveaux.
- Transposition vers le haut et vers le bas.
- Séparer l'attaque du corps ; conserver aussi un rendu complet.
- Distinguer aliasing du moteur, aliasing déjà présent dans le sample source et artefacts de resampling.

**E. Chaîne mixer**
- Mesurer chaque source isolée, puis sommation, groupe/bus, master et export.
- Comparer le signal à chaque point d'observation.
- Tester les gains et traitements non linéaires cumulés.
- Ne pas attribuer au synthé un artefact introduit plus tard dans le routage.

**F. Offline versus temps réel**
- Rendre le même scénario en offline et en lecture temps réel.
- Aligner les signaux, compenser la latence connue et comparer les résidus.
- Documenter les différences de scheduler, de bloc, de précision ou de chemin de rendu.

## 5. Référence et quantification

### 5.1 Référence haute résolution

Une référence de comparaison peut être produite à une fréquence interne nettement supérieure, avec génération et traitement de référence adaptés, puis filtrée et décimée proprement vers la fréquence cible.

La référence n'est pas automatiquement « vérité absolue » : documenter son propre moteur, ses filtres, sa précision, ses paramètres et ses limites. Vérifier la convergence en augmentant la fréquence de référence et/ou la qualité des filtres jusqu'à ce que le résultat de référence soit suffisamment stable pour l'usage.

Aligner temporellement et en gain le rendu testé et la référence. Une comparaison non alignée confondrait aliasing, latence, phase et différences de gain.

### 5.2 Mesures recommandées

- Spectre / spectrogramme avec paramètres de fenêtre et d'agrégation publiés.
- Niveau d'énergie des composantes identifiées comme repliées, dans des bandes documentées.
- Résidu entre rendu testé et référence filtrée/décimée, après alignement.
- Évolution de ces mesures selon pitch, niveau, modulation et facteur d'oversampling.
- Mesure CPU et latence pour chaque mode, sur environnement identifié, séparée des mesures de qualité audio.

Ne pas assimiler le résidu complet à l'aliasing : il peut aussi contenir différences de phase, filtres, interpolation, précision numérique ou non-déterminisme. Isoler les composantes d'aliasing par le plan expérimental et la référence, et décrire la méthode de classification.

### 5.3 Fenêtres et résolution

Les fenêtres très courtes localisent mieux les transitoires mais offrent une résolution fréquentielle plus faible. Les fenêtres longues distinguent mieux les fréquences proches mais moyennent les évolutions temporelles. Utiliser plusieurs durées selon la question posée. Le zero-padding densifie l'affichage spectral mais n'améliore pas la résolution physique de la fenêtre.

## 6. Dual Acid : indépendance et aliasing

Pour chaque instance A et B :
1. rendre A seule ;
2. rendre B seule ;
3. rendre A+B avec paramètres identiques ;
4. rendre A+B avec paramètres volontairement différents ;
5. exporter séparément les stems et la sommation ;
6. répéter en changeant l'ordre d'initialisation et l'ordre de création ;
7. comparer avec un rendu de référence pour chaque instance.

Vérifier :
- absence de contamination du stem A par B et inversement ;
- absence d'état partagé involontaire dans les oscillateurs, filtres, oversamplers ou buffers ;
- indépendance des facteurs et paramètres de qualité ;
- absence de différence inexpliquée selon l'ordre d'initialisation ;
- absence de régression lors d'un changement de mode ou d'un redémarrage.

La sommation A+B peut légitimement produire des interactions acoustiques et une surcharge en aval ; elle ne doit pas être confondue avec une contamination interne des instances.

## 7. Critères d'acceptation et décisions

Aucun seuil numérique n'est fixé dans cette annexe. Nano doit décider des seuils selon les usages, les coûts CPU, les cibles matérielles et les compromis sonores.

Décisions à prendre :
- bandes de fréquence et niveaux de mesure ;
- niveau maximal d'aliasing acceptable par famille d'instrument ;
- différences tolérées entre modes ×1 / ×2 / ×4 / ×8 ;
- compromis CPU / latence / qualité ;
- mode par défaut et options de qualité ;
- tolérances offline / temps réel ;
- seuils de régression déterministe et statistique.

Un même seuil n'est pas nécessairement pertinent pour un kick, un oscillateur aigu, un filtre Acid ou un bus de mastering.

## 8. Matrice de validation L0–L5

| Niveau | Application à l'aliasing | Preuve attendue |
|---|---|---|
| L0 — Code | Tests unitaires des filtres, oscillateurs band-limited, oversamplers, états et transitions | Résultats automatisés reproductibles |
| L1 — Rendu | WAV isolés avec paramètres, seeds et stems documentés | Fichiers audio et manifest |
| L2 — Signal | Spectres, résidus de référence, énergie repliée, comparaison par facteurs | Descripteurs numériques et scripts versionnés |
| L3 — Écoute | Écoute contrôlée et niveau égalisé des cas représentatifs | Fiches d'écoute ; l'écoute ne remplace pas L2 |
| L4 — Hôte / matériel | DAW, interfaces, fréquences de projet et chemins temps réel | Captures, exports et conditions reproductibles |
| L5 — Endurance | Longues sessions, changement de presets, notes et modes de qualité | Journaux, erreurs, dérives et rendus de contrôle |

## 9. Priorités proposées

- **P0** — Identifier les chemins réels de génération et de non-linéarité ; établir un rendu isolé reproductible ; créer une méthode de référence fiable.
- **P1** — Comparer oscillateurs, filtres, DrumKits, samples, Dual Acid et chemins offline/temps réel ; mesurer CPU/latence en parallèle.
- **P2** — Ajouter des régressions spectrales automatisées, des sweeps étendus et des tests d'endurance.

Ces priorités sont des propositions QA, pas des constats de défauts dans HI-GTS.

## 10. Format d'enregistrement d'une preuve

Pour chaque test, archiver :
- identifiant du test et date ;
- commit SHA et version exacte ;
- matériel / OS / hôte / moteur de rendu ;
- instrument, instance, preset, paramètres, notes et seed ;
- fréquence d'échantillonnage, facteur d'oversampling et filtres ;
- commande ou procédure exacte ;
- WAV source, WAV de référence et SHA-256 ;
- script et version d'analyse ;
- mesures brutes et agrégées ;
- conclusion limitée à ce que le test démontre ;
- statut : DOC / PRO / PROP / HYP / CRIT / MESURÉ ;
- limites et anomalies observées.

## 11. Limites et interdictions de conclusion

- Aucun niveau d'aliasing HI-GTS n'est mesuré par ce document.
- Aucun facteur d'oversampling n'est déclaré suffisant sans mesure.
- Aucun moteur HI-GTS n'est déclaré exempt d'aliasing sans couverture de tests définie.
- Une capture de spectrogramme seule ne constitue pas une preuve suffisante.
- Un résultat L2 ne démontre ni qualité musicale L3 ni fidélité matérielle L4.
- L'absence d'aliasing mesuré dans un scénario ne démontre pas son absence dans tous les scénarios.

## 12. Références documentaires internes

Cette annexe complète, sans les remplacer :
- le protocole général de validation audio et musicale HI-GTS ;
- l'annexe L2 d'analyse des transitoires spectraux ;
- l'annexe L2 d'analyse des non-linéarités ;
- le registre des preuves et la politique de traçabilité (PR #65) ;
- la carte de convergence des branches (PR #66).

**Conclusion :** l'objectif est de mesurer et maîtriser l'aliasing par famille de traitement et par chemin de signal, sans imposer un facteur d'oversampling universel ni confondre propreté spectrale, caractère sonore et qualité musicale.
