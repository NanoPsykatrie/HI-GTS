# HI-GTS — étude des projets publics de référence en audio, synthèse, groovebox et DSP V0

**Date de consultation : 24 décembre 2026**  
**Statut : étude documentaire et recommandations de recherche. Aucun code tiers n'est intégré par ce document.**  
**Périmètre :** CORE / intelligence musicale, SYNTH / synthèse et DSP, drumkits, modulation, mixer, effets, mastering, web, standalone et plugin.

## 0. Synthèse exécutive

Il existe des projets publics mûrs couvrant presque toutes les grandes briques envisagées pour HI-GTS. Aucun ne réunit exactement notre ambition, mais plusieurs ont accumulé des années de développement, des utilisateurs, des versions et des documentations très utiles.

Les références qui reviennent le plus directement dans notre architecture :

1. **Surge XT** — référence majeure pour les moteurs de synthèse tonale, oscillateurs, filtres, modulation par voix/scène et effets.
2. **Geonkick** — référence directe pour un laboratoire de synthèse de percussions : couches, oscillateurs, samples, bruit, FM, enveloppes, filtres, distorsion, choke groups et sorties séparées.
3. **DaisySP** — bibliothèque de briques DSP en C++ sous MIT : voix de batterie, synthèse, filtres, enveloppes, effets, bruit et modèles physiques.
4. **Mutable Instruments Plaits et la famille Eurorack** — inspiration très riche pour les moteurs spécialisés, macro-oscillateurs, résonateurs, modulateurs et filtres ; les licences doivent être vérifiées projet par projet.
5. **Faust / faustwasm** — candidat très intéressant pour prototyper des moteurs DSP et les compiler vers plusieurs cibles, dont C++ et WebAssembly.
6. **Signalsmith DSP** — utilitaires DSP sous MIT, notamment délai, interpolation, enveloppes, analyse spectrale et outils audio ; Signalsmith Stretch ajoute pitch/time processing avec port WebAssembly/AudioWorklet.
7. **Tracktion Engine, Ardour et Zrythm** — références pour la console, les groupes, bus, VCA, aux sends/returns, routage, automation et sidechain.
8. **CLAP, VST3, iPlug2 et DPF** — éléments à étudier pour l'architecture plugin native et les paramètres/automations.
9. **TidalCycles, Strudel, SuperCollider Patterns et Orca** — références pour les événements, transformations de patterns et performance procédurale, sans confondre séquençage et synthèse.

Deux projets de groovebox méritent aussi une étude ciblée :
- **ZicBox**, framework modulaire C++ pour grooveboxes et machines audio, qui sépare ses modules UI et ses modules audio ;
- **SLOOP / ORBIT**, firmware de groovebox live avec plusieurs moteurs synthé, drum machine, macros, événements de pattern, mixage et effets. Ce projet est plus petit et plus récent que les références précédentes : il constitue un cas d'étude fonctionnel, pas une preuve d'adoption comparable à Surge, Ardour ou SuperCollider.

La recommandation générale est de ne pas adopter un framework monolithique ni de recopier une groovebox entière. HI-GTS devrait conserver son découpage CORE / GHI / SYNTH / PLUGIN et étudier des composants indépendants, avec priorité aux briques testables et légalement réutilisables.

---

## 1. Méthode de sélection et niveau de preuve

### 1.1 Ce que signifie « éprouvé et largement utilisé »

Les indicateurs retenus sont :
- dépôt public maintenu et historique de développement ;
- sorties de versions identifiables ;
- documentation officielle ;
- nombre d'étoiles/forks GitHub comme indicateur imparfait d'intérêt communautaire ;
- diversité des plateformes et hôtes pris en charge ;
- présence d'utilisateurs, de distributions ou d'intégrations dans d'autres projets ;
- licence explicite et possibilité technique d'intégration.

Les étoiles ne sont ni un décompte d'utilisateurs, ni une validation audio, ni la preuve d'une qualité professionnelle. Une bibliothèque avec moins d'étoiles mais un périmètre ciblé et une licence permissive peut être plus utile à HI-GTS qu'un gros projet généraliste.

### 1.2 Niveaux de pertinence

- **A — référence principale :** correspond à un sous-système essentiel et dispose d'une documentation/maintenance/adoption visibles.
- **B — référence technique ciblée :** très utile pour une fonction déterminée, mais plus spécialisé ou moins largement adopté.
- **C — inspiration ou comparaison :** intéressant, mais ne justifie pas une dépendance immédiate.

Ces niveaux indiquent la pertinence pour HI-GTS, et non un classement absolu de qualité.

### 1.3 Public ne veut pas dire domaine public

Un code publié publiquement sur GitHub n'est pas automatiquement libre de copie ou de redistribution. Sans licence, le droit d'auteur par défaut s'applique : consulter le code est possible, mais reproduire, distribuer ou créer une œuvre dérivée n'est pas autorisé par défaut. GitHub l'explique explicitement dans sa documentation sur les licences.

Point à traiter dans HI-GTS : la récupération de LICENSE à la racine de main a renvoyé 404 pendant cette recherche. Il faut donc clarifier la licence globale du dépôt et les droits des contributions avant tout nouvel emprunt de code tiers, et idéalement publier un fichier de licence ainsi qu'un inventaire des composants et assets.

Référence : https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/licensing-a-repository

---

## 2. Synthétiseurs et moteurs sonores

### 2.1 Surge XT — A, référence centrale pour les moteurs tonals

Dépôt : https://github.com/surge-synthesizer/surge  
Site : https://surge-synth-team.org/surge-xt/  
Manuel : https://surge-synth-team.org/surge-xt/manual/

Surge XT est un synthétiseur hybride mature avec un vaste choix d'oscillateurs, filtres, modulateurs et effets. La version 1.4.0 a été publiée le 21 décembre 2026.

Éléments particulièrement intéressants :
- oscillateurs classiques, modernes, wavetable, window, FM, string/physical modeling, noise et audio input ;
- hard sync, FM, unison et différentes méthodes de génération harmonique ;
- deux unités de filtre par scène, plusieurs types et modèles de filtres ;
- sources de modulation par voix et sources globales de scène ;
- LFO, enveloppes, MSEG, step sequencer et modulateur par formule ;
- matrice de modulation largement routable ;
- effets de piste/scène et effets globaux ;
- MPE et microtuning.

Applications directes :
- prendre Surge comme benchmark de couverture des moteurs BASS, LEAD et POLY SYNTH ;
- étudier la séparation des modulations par voix et globales ;
- étudier les filtres à comportements distincts et les interactions cutoff/résonance/drive ;
- étudier la navigation des paramètres, les enveloppes et les retours visuels de modulation ;
- bâtir une interface plus simple en surface, mais extensible en profondeur.

**Limite de licence :** GPL-3.0-or-later. Étudier son architecture et comparer ses sons est différent de copier son code. Toute intégration doit être compatible avec les obligations GPL, ou obtenir une licence/autorisation différente.

### 2.2 Vital — B, référence wavetable et spectral warping

Dépôt : https://github.com/mtytel/vital

Vital est une référence intéressante pour le traitement spectral de wavetables, le morphing et la visualisation du spectre et des formes d'onde. Le code est sous GPL-3.0. Le dépôt précise que les versions source peuvent être en retard sur les binaires et que les presets de la version gratuite ne sont pas redistribuables.

Application HI-GTS :
- examiner le contrôle et le morphing spectral ;
- étudier la représentation des tables d'onde et des trajectoires de modulation ;
- comparer le flux de création d'un patch wavetable.

À ne pas faire : redistribuer des presets Vital ou adopter son code comme dépendance sans audit complet de licence, version et maintenance.

### 2.3 Helm — C, référence historique de polyphonie et modulation

Dépôt : https://github.com/mtytel/helm

Helm documente 32 voix, deux oscillateurs avec cross-modulation, sub, plusieurs filtres, LFO monophoniques et polyphoniques et effets. Le dépôt a été archivé en février 2025.

Application HI-GTS : inspiration historique pour l'ergonomie, la polyphonie et la modulation. Pas une dépendance active à privilégier.

### 2.4 Dexed — A, référence FM

Dépôt : https://github.com/asb2m10/dexed

Dexed est une émulation logicielle FM inspirée du Yamaha DX7, avec architecture à opérateurs et compatibilité avec les banques DX7/SysEx.

Application HI-GTS :
- concevoir des Machines FM pour basses, leads, cloches, cowbells et percussions métalliques ;
- comprendre les enveloppes des opérateurs, ratios et niveaux ;
- créer une banque de tests FM reproductibles.

**Licence à dissocier :** le composant moteur MSFA est sous Apache-2.0, tandis que le reste de Dexed est sous GPL-3.0. Une éventuelle réutilisation doit porter sur un sous-ensemble précis, avec audit fichier/dépendances.

### 2.5 Mutable Instruments — A, source importante de modèles de synthèse

Dépôt : https://github.com/pichenettes/eurorack

Le dépôt rassemble Plaits, Braids, Rings, Clouds, Elements, Grids, Marbles, Tides, Warps, Blades, Stages, Ripples, Shelves et d'autres modules.

Apports pour HI-GTS :
- macro-oscillateurs avec plusieurs algorithmes ;
- synthèse modale et résonateurs ;
- cordes pincées et modèles physiques ;
- textures granulaires ;
- filtres multimodes et résonants ;
- générateurs aléatoires et S&H ;
- enveloppes et sources de modulation ;
- logique de déclenchement et outils de séquençage.

Plaits est particulièrement utile comme référence pour un registre de Machines spécialisées sous un contrat commun. Rings et Elements donnent des pistes pour les résonateurs et timbres harmoniques/inharmoniques ; Grids et Marbles sont des références pour les comportements de séquençage et de hasard.

**Attention licence :** le README distingue les projets AVR sous GPL-3.0 des projets STM32 sous MIT ; le matériel est sous CC BY-SA. Il faut vérifier le répertoire et les fichiers exacts, pas appliquer une seule licence à tout le dépôt.

### 2.6 SuperCollider — A, laboratoire de synthèse et composition algorithmique

Dépôt : https://github.com/supercollider/supercollider  
Documentation : https://doc.sccode.org/

SuperCollider rassemble :
- scsynth, serveur audio temps réel avec un grand ensemble de générateurs et processeurs ;
- supernova, moteur alternatif avec traitement DSP parallèle ;
- sclang, langage de contrôle et de composition ;
- IDE, package manager et extensions.

Applications HI-GTS :
- étudier les graphes de synthèse et l'instanciation des voix ;
- prototyper des algorithmes sonores et des comportements d'événements ;
- examiner la séparation serveur audio / langage de contrôle ;
- comparer les approches de scheduling et de patterns.

La licence du projet est GPL-3.0. C'est surtout une référence de recherche et de comportement, pas le moteur à adopter automatiquement.

---

## 3. Drumkits, percussions et lecture de samples

### 3.1 Geonkick — A, référence prioritaire pour notre laboratoire de percussions

Dépôt : https://github.com/quamplex/geonkick  
Versions : https://github.com/quamplex/geonkick/releases  
Manuel : https://github.com/quamplex/geonkick/blob/main/doc/Geonkick_User_Guide.md

Geonkick 3.9.0 documente une architecture directement pertinente :
- 16 instruments dans un kit ;
- mapping MIDI configurable et 16 canaux d'entrée ;
- 16 sorties audio stéréo séparées ;
- trois couches par instrument et mixeur de couches ;
- trois oscillateurs par couche ;
- formes sinus, carré, triangle, saw, bruit blanc/brun et samples WAV/OGG/FLAC ;
- enveloppes d'amplitude, fréquence, densité du bruit et pitch des samples ;
- filtres LP/BP/HP avec cutoff et résonance modulables par enveloppe ;
- FM entre oscillateurs ;
- distorsions avec plusieurs fonctions de transfert ;
- presets de kit/instrument, export SFZ ;
- choke groups et plusieurs modes de lecture.

Applications HI-GTS :
- modèle de voix de batterie multi-couches ;
- mixeur de couches indépendant ;
- moteur de sample combinable avec oscillateurs et bruit ;
- enveloppes distinctes d'amplitude, pitch et filtre ;
- choke groups configurables ;
- sorties séparées pour notre console ;
- sérialisation des kits et presets.

**Licence :** code GPL-3.0. Le manuel utilisateur est sous CC0, mais cela ne place pas le code ou les presets sous CC0. Les sons/presets doivent être vérifiés séparément.

Geonkick mérite une étude technique prioritaire pour notre architecture de DrumVoice, sans en faire automatiquement notre moteur final.

### 3.2 Drumlabooh — B, référence de bibliothèque de kits et samples multi-sorties

Dépôt : https://github.com/psemiletov/drumlabooh

Fonctions annoncées :
- formats de kits Hydrogen, SFZ, Drumlabooh/Drumrox et dossiers d'échantillons ;
- kits et presets de synthèse en plus des samples ;
- jusqu'à 36 instruments, 128 couches et 36 sorties ;
- vélocité, round-robin, cycle et variations aléatoires ;
- mute/choke groups ;
- filtres par instrument et réglages analog/live ;
- mixer intégré avec volume et panoramique.

Applications HI-GTS :
- navigateur de kits ;
- définition d'un kit comme ensemble d'instruments/instances ;
- layers, vélocité, round-robin et variations ;
- import SFZ/Hydrogen ;
- sorties indépendantes vers notre console.

**Licence :** GPL-3.0. Les samples et presets fournis doivent être examinés asset par asset avant redistribution.

### 3.3 Hydrogen — A, référence durable pour les drumkits et le séquençage de batterie

Dépôt : https://github.com/hydrogen-music/hydrogen

Hydrogen est une drum machine à patterns disponible sur Linux, macOS et Windows. Sa documentation mentionne le MIDI, les kits, le contrôle détaillé des instruments/samples/notes, le pitch shifting, le time-stretch et l'automation MIDI/OSC.

Applications HI-GTS :
- navigation et organisation des kits ;
- correspondance note MIDI / instrument ;
- édition détaillée des propriétés de note et de sample ;
- import et compatibilité des kits ;
- workflows de batterie live et pattern.

**Licence :** GPL-2.0-or-later. Référence d'ergonomie et de modèle de données ; intégration de code à auditer.

### 3.4 sfizz — A, moteur d'instruments échantillonnés SFZ

Dépôt : https://github.com/sfztools/sfizz

sfizz est une bibliothèque C++ d'analyse SFZ et de lecture d'instruments échantillonnés, sous BSD-2-Clause. Elle peut être intégrée dans une application ou utilisée comme plugin/standalone via son projet compagnon.

Applications HI-GTS :
- moteur sample pour cymbales, charleys, toms et percussions ;
- mapping par note/vélocité ;
- banques multisamples ;
- import d'instruments SFZ ;
- extension complémentaire à la synthèse analog-style/FM.

sfizz ne remplace pas nos synthèses : il offre une voie d'accès à un écosystème de samples ouvert.

### 3.5 FluidSynth — B, compatibilité SoundFont

Dépôt : https://github.com/FluidSynth/fluidsynth

FluidSynth est un lecteur/synthétiseur logiciel temps réel basé sur SoundFont, compatible avec les événements MIDI. Il prend en charge SF2, SF3 et DLS, et sa bibliothèque est LGPL-2.1.

Application HI-GTS : compatibilité avec SoundFonts et banques GM/GM drums, en complément de SFZ. Les droits des banques SoundFont sont indépendants de la licence du lecteur.

### 3.6 DaisySP — A, briques de synthèse et percussion permissives

Dépôt : https://github.com/electro-smith/DaisySP  
Licence : MIT.

DaisySP fournit des composants C++ :
- modèles de kick analog-style et synthétique ;
- snare analogique/synthétique et hi-hat ;
- basses synthétiques ;
- oscillateurs, FM et synthèse soustractive ;
- enveloppes AD/ADSR et générateurs de contrôle ;
- filtres, FIR, bruit et fonctions de conditionnement ;
- wavefolder, overdrive, phaser, limiteur et décimation ;
- Karplus-Strong, résonateurs, synthèse modale et lecteur granulaire.

Application HI-GTS : examiner les algorithmes et, après test de qualité et audit des fichiers exacts, réutiliser les briques MIT qui répondent à nos besoins. C'est l'une des pistes de réutilisation technique les plus intéressantes pour prototyper nos propres moteurs.

---

## 4. Filtres, oscillateurs et traitements DSP

### 4.1 Surge SST Filters — A pour un banc de filtres

Dépôt : https://github.com/surge-synthesizer/sst-filters

Bibliothèque C++ de filtres dérivée de Surge : low-pass, high-pass, band-pass, notch, all-pass, ladder, comb, sample-and-hold, modèles de filtres portés d'autres synthés, cutoff/resonance warp et Tri-Pole.

Application HI-GTS : établir un banc de comparaison qui mesure, sur chaque filtre :
- réponse en fréquence ;
- pente et résonance ;
- stabilité à haute résonance ;
- auto-oscillation éventuelle ;
- comportement sous modulation rapide ;
- saturation/drive ;
- aliasing et coût CPU.

**Licence :** GPL-3.0. Très bonne référence de recherche, mais pas un choix d'intégration permissive.

### 4.2 ChowDSP Utils — A/B, excellente boîte à outils, licences par module

Dépôt : https://github.com/Chowdhury-DSP/chowdsp_utils

Modules d'intérêt :
- filtres biquad, IIR, Butterworth, Chebyshev, elliptic, state-variable TPT et filtres spécialisés ;
- oscillateurs band-limited ;
- waveshapers ADAA pour réduire l'aliasing lors des non-linéarités ;
- wavefolding ;
- compresseurs ;
- réverbération FDN ;
- delay lines ;
- smoothing et utilitaires DSP/SIMD.

**Point critique :** chaque module a sa propre licence ; certaines catégories sont BSD, d'autres GPL-3.0. Le fichier LICENSE du dépôt l'indique. Ne jamais intégrer toute la bibliothèque sans audit module par module.

### 4.3 Signalsmith DSP / Basics / Stretch — A, candidat permissif

Dépôts :
- https://github.com/Signalsmith-Audio/dsp
- https://github.com/Signalsmith-Audio/basics
- https://github.com/Signalsmith-Audio/signalsmith-stretch

DSP et Basics sont sous MIT et offrent des utilitaires pour :
- délais, interpolateurs et resampling ;
- enveloppes et contrôle de niveau ;
- FFT/STFT, fenêtres et analyse spectrale ;
- chorus, crunch, frequency shifter ;
- limiter et reverb ;
- smoothing de paramètres, latence et tail length.

Signalsmith Stretch propose pitch shifting polyphonique et time-stretch ; une version Web Audio WASM/AudioWorklet est également disponible.

Applications HI-GTS :
- briques DSP générales et testables ;
- traitement des samples ;
- délais, limiter, reverb et analyse ;
- pitch/time processing avancé ;
- mesure de latence et gestion des queues d'effets.

Le time-stretch peut être coûteux et introduire de la latence. Il ne doit pas bloquer le premier MVP.

### 4.4 RBJ Audio EQ Cookbook — A, référence mathématique pour les filtres biquad

Références :
- https://www.w3.org/TR/audio-eq-cookbook/
- https://webaudio.github.io/Audio-EQ-Cookbook/audio-eq-cookbook.html

Ensemble de formules pour calculer des coefficients de biquad : peaking, shelf, low/high-pass et autres filtres. Très utile pour l'EQ paramétrique et les contrôles Q/fréquence/gain.

Ce sont des formules de conception, pas un plugin prêt à l'emploi. Il faudra gérer la stabilité et le lissage des coefficients en temps réel.

### 4.5 x42 — B, référence de traitements et de metering

Site : https://x42-plugins.com/x42/  
EQ fil4 : https://github.com/x42/fil4.lv2  
Compresseur/limiteur : https://github.com/x42/darc.lv2

x42 publie des traitements audio et outils LV2/JACK : EQ paramétriques, analyse spectrale, peak meters, compresseurs, limiteurs, convolver et traitements de phase.

Application HI-GTS : comparer l'EQ, l'analyse spectrale, les mesures et la stabilité d'un filtre lors de l'automation. Plusieurs composants sont sous GPL : à étudier, pas à intégrer sans décision de licence.

### 4.6 Anti-aliasing, oversampling et stabilité — critères communs à tous les moteurs

Les moteurs de synthèse et de distorsion doivent traiter explicitement :
- formes d'onde band-limited ou méthodes BLEP/BLIT équivalentes ;
- réduction de l'aliasing dans FM, sync, wavefolding et distorsion ;
- ADAA lorsque pertinent pour les waveshapers ;
- oversampling local des traitements non linéaires ;
- interpolation correcte des samples ;
- lissage de paramètres ;
- protection contre DC offset, clipping involontaire et changements de topologie brutaux.

Une texture qui semble simplement « agressive » peut en réalité être due à de l'aliasing ou à un écrêtage non contrôlé. Il faut comparer les moteurs à niveau égal.

---

## 5. Modulation, MIDI et formats de plugins

### 5.1 CLAP — A, standard particulièrement intéressant pour la Mod Matrix

Spécification : https://github.com/free-audio/clap  
Présentation : https://www.cleveraudio.org/1-feature-overview/

CLAP est un format/ABI de plugin open source sous MIT. Ses extensions couvrent les paramètres, l'automation, la modulation, les événements MIDI, les informations de voix et l'expression polyphonique.

Le modèle de modulation CLAP permet des offsets temporaires non destructifs : le paramètre de base et la modulation sont séparés. C'est proche du comportement voulu pour notre Mod Matrix.

Application HI-GTS :
- conserver une valeur de base indépendante de la valeur modulée ;
- distinguer automation écrite et modulation temporaire ;
- prévoir les IDs de paramètres stables ;
- transmettre l'expression polyphonique par note lorsque l'hôte le permet.

La prise en charge des extensions doit être testée dans chaque DAW ciblé ; le fait que la spécification existe ne garantit pas que tous les hôtes exposent toutes les fonctions.

### 5.2 VST3 — A, intégration DAW importante

Documentation : https://steinbergmedia.github.io/vst3_dev_portal/  
Licence du SDK : https://www.steinberg.net/developers/vstsdk/

Le SDK VST3 3.8 est sous MIT, avec les conditions de notice et de marque correspondantes. VST3 est essentiel à étudier pour l'intégration desktop/DAW, notamment automation, événements de notes, paramètres et transport.

### 5.3 iPlug2 — A, candidat framework pour le futur plugin/standalone

Dépôt : https://github.com/iPlug2/iPlug2

iPlug2 est un framework C++ multiplateforme qui cible CLAP, VST3, AU, AAX, WAM et des applications standalone. Il peut aussi compiler vers WebAssembly via Emscripten et dispose d'intégrations Faust.

Son approche peut permettre de conserver une partie de l'interface web/HTML tout en développant un DSP C++ réutilisable. Sa licence est de type zlib, permissive, sous réserve des dépendances intégrées.

À examiner sérieusement lors de la phase plugin, sans choisir le framework avant d'avoir défini le backend DSP.

### 5.4 DPF — B, candidat léger pour empaqueter les plugins

Dépôt : https://github.com/DISTRHO/DPF

DPF est un framework C++ compact ciblant notamment LV2, VST3, CLAP et standalone. Licence ISC, avec vérification des restrictions propres aux formats et dépendances concernés.

À comparer à iPlug2 et JUCE pour la couche de packaging plugin. DPF ne fournit pas un DAW complet ni un moteur de synthèse.

### 5.5 JUCE — A en adoption, décision conditionnée par la licence

Dépôt : https://github.com/juce-framework/JUCE

JUCE est largement utilisé dans les applications audio et plugins multiplateformes. Le framework JUCE 9 est proposé sous AGPL-3.0 ou licence commerciale.

C'est une référence incontournable pour l'écosystème audio natif, mais il faut comparer coût/licence et dépendances avant de le choisir. Tracktion Engine nécessite séparément sa propre licence.

### 5.6 Web Audio API / AudioWorklet — A pour la version navigateur

Documentation :
- https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API
- https://developer.mozilla.org/en-US/docs/Web/API/AudioWorklet
- https://developer.mozilla.org/en-US/docs/Web/API/AudioWorkletProcessor

AudioWorklet permet d'exécuter un traitement audio personnalisé sur le thread de rendu audio, séparé du thread UI. Il convient à la version navigateur, mais ne transforme pas automatiquement le moteur en plugin natif.

Le thread audio doit éviter les allocations imprévisibles, verrous, opérations UI/réseau et scheduling imprécis. Il faut tester la charge et la latence sur les machines réelles visées.

### 5.7 Faust / faustwasm — A, candidat d'architecture DSP multi-cible

Dépôt : https://github.com/grame-cncm/faust  
Documentation : https://faustdoc.grame.fr/manual/deploying/  
FaustWASM : https://github.com/grame-cncm/faustwasm

Faust est conçu pour la synthèse et le DSP temps réel. Son compilateur peut produire du C++, du code natif et du WebAssembly. faustwasm expose des intégrations Web Audio, y compris des nodes polyphoniques et contrôlables en MIDI.

Applications HI-GTS :
- prototyper filtres, oscillateurs, enveloppes, FX et voix ;
- garder une même spécification DSP comme base de rendus offline et d'essais WebAssembly/natifs ;
- éviter d'écrire séparément un prototype navigateur et un prototype C++ ;
- construire des tests de réponse et de rendu reproductibles.

Il faudra comparer à paramètres et sample rate identiques les versions WebAssembly et natives : compilation multi-cible ne garantit pas performance identique.

---

## 6. Console, routage, bus, effets et mastering

### 6.1 Tracktion Engine — A, référence d'architecture de moteur DAW

Dépôt : https://github.com/Tracktion/tracktion_engine  
Fonctionnalités : https://github.com/Tracktion/tracktion_engine/blob/develop/FEATURES.md

Tracktion Engine fournit un modèle de données pour applications audio séquencées et une partie importante des fonctions d'un DAW :
- pistes, sous-mixages, bus et routing ;
- MIDI, step clips, quantification et groove ;
- automation courbe ;
- modifiers LFO, envelope follower, breakpoint, step, random et MIDI tracker ;
- macros et MIDI Learn ;
- aux sends/returns, inserts et patchbay ;
- racks multi-pistes ;
- rendu offline et export ;
- plugin hosting et possibilité d'envelopper le moteur dans un plugin.

C'est une excellente référence pour notre console et notre modèle de projets.

**Limite :** Tracktion Engine est GPL/commercial, et il requiert séparément une licence JUCE. L'équipe indique également que les contributions externes au dépôt sont soumises à des restrictions de droits. Il ne faut pas le choisir comme fondation sans décision explicite de licence et d'intégration.

### 6.2 Ardour — A, référence pour bus, VCA et routing

Manuel : https://manual.ardour.org/

Ardour documente des workflows concrets de groupes audio/MIDI, bus de sous-groupes, VCA, aux sends, inserts, patchbay, sidechain, automation et scènes de mixage.

Application HI-GTS :
- distinguer bus audio (sommation/traitement) et VCA (contrôle de niveaux sans sommer) ;
- gérer les sends et inserts séparément ;
- rendre le graphe audio visible ;
- construire des snapshots de console ;
- éviter les boucles de routage accidentelles.

### 6.3 Zrythm — B, distinction entre groupes, FX tracks et sidechains

Dépôt : https://github.com/zrythm/zrythm  
Routage : https://manual.zrythm.org/en/mixing/routing.html

Zrythm documente les groupes, pistes d'effets recevant des sends supplémentaires et ports de sidechain de plugins.

Application HI-GTS : affiner le modèle de données pour ne pas confondre bus, groupe, piste FX, VCA et détecteur sidechain.

### 6.4 LMMS — B, ergonomie de composition et automation

Dépôt : https://github.com/LMMS/lmms

LMMS fournit Song Editor, Pattern Editor, Piano Roll, mixer avec effets et automation de pistes. C'est une référence utile pour les workflows pattern/automation et l'interface de composition, mais pas une raison de remplacer notre moteur audio.

### 6.5 EBU R128 — A, mesures de loudness et true peak

Référence : https://tech.ebu.ch/publications/r128/  
Présentation : https://tech.ebu.ch/loudness/

EBU R128 définit des mesures de loudness, Loudness Range et Maximum True Peak Level. Le niveau -23 LUFS est une cible broadcast, pas une cible universelle pour le mastering musical.

HI-GTS doit rendre les mesures disponibles, documenter leur méthode et ne pas imposer une maximisation de loudness. Le mastering demeure contrôlable et bypassable.

---

## 7. Modulation modulaire et patching

### 7.1 VCV Rack — A, référence d'ergonomie modulaire

Dépôt : https://github.com/VCVRack/Rack  
Licence : https://vcvrack.com/manual/PluginLicensing

VCV Rack est un environnement modulaire populaire, riche en modules d'oscillateurs, filtres, LFO, enveloppes, mixers, VCAs, bruit, random, sample & hold, séquenceurs et outils polyphoniques.

Le projet Bogaudio est un bon exemple de couverture de modules : https://github.com/bogaudio/BogaudioModules

Application HI-GTS : étudier la représentation des sources, destinations et connexions, la visibilité du patch et les interactions polyphoniques. La Mod Matrix intégrée devrait fournir cette liberté sans obliger à construire un patch de câbles pour les usages simples.

**Licence :** Rack est GPL-3.0 avec une exception spécifique pour les plugins non commerciaux. Les modules tiers ont des licences séparées. Ne pas copier un module ou intégrer le runtime sans audit.

### 7.2 Cardinal — B, démonstrateur modulaire empaqueté

Dépôt : https://github.com/DISTRHO/Cardinal  
Site : https://cardinal.kx.studio/

Cardinal empaquette un ensemble important de modules modulaires dans un plugin et une application standalone. C'est intéressant pour comprendre l'intégration d'un écosystème de modules, les IDs et presets, mais il est sous GPL-3.0 et ne charge pas la bibliothèque VCV externe comme Rack.

### 7.3 Bespoke Synth — A, référence de performance modulaire

Dépôt : https://github.com/BespokeSynth/BespokeSynth  
Site : https://www.bespokesynth.com/

Bespoke est un environnement modulaire orienté performance live, avec patching, plugins VST/VST3/LV2, live coding Python et mappings MIDI/OSC. Il est intéressant pour nos modes performance/jam, macros et graphes de modules.

Licence GPL-3.0 : étude d'architecture, sans réutilisation de code hors compatibilité.

---

## 8. Grooveboxes et applications proches

### 8.1 Zynthian — A, exemple de plateforme musicale multi-moteurs

Site : https://zynthian.com/

Zynthian est une plateforme autonome open source construite autour de Linux et de logiciels libres. Le site annonce plus de 100 moteurs virtuels, plus de 1000 effets/outils MIDI, un mixer multi-timbral, séquenceur, looper, sampler, enregistrement multipiste audio/MIDI et contrôle par surfaces.

Ce que cela apprend pour HI-GTS :
- orchestrer des moteurs hétérogènes sous une interface unifiée ;
- séparer les moteurs et leurs interfaces de contrôle ;
- intégrer des instruments et FX tiers ;
- gérer MIDI, audio, presets et performances sur une seule machine.

C'est un exemple de produit/écosystème plus qu'une bibliothèque DSP à extraire. Il faut étudier son organisation globale sans tenter de copier l'ensemble.

### 8.2 ZicBox — B, framework directement orienté groovebox

Dépôt : https://github.com/apiel/zicBox

ZicBox est un framework C++ modulaire pour grooveboxes et instruments audio, ciblant principalement Raspberry Pi et Linux desktop, avec des preuves de concept sur microcontrôleurs.

Il sépare les composants UI des modules audio et documente des briques pour synthés, drum engines, sample players, filtres, effets, modulation, enveloppes et séquençage.

Application HI-GTS :
- étudier les frontières entre moteur audio, séquenceur et UI ;
- observer l'extensibilité des modules ;
- examiner les contraintes embarquées et budgets CPU ;
- comparer le modèle de modules à notre registre d'instruments.

Le projet est nettement plus petit que les références les plus établies ; il est utile comme cas d'architecture mais ne doit pas être pris comme preuve d'adoption massive.

### 8.3 SLOOP / ORBIT — B, cas d'étude groovebox live très proche fonctionnellement

ORBIT : https://github.com/dspaudio/orbit  
SLOOP : https://github.com/isod89/sloop-fm1

ORBIT est un firmware groovebox quatre pistes pour le M-VAVE FM-1 : trois pistes synthé et une drum machine, avec vues Synth/Drum/Event Tape/Mixer. Le projet indique des moteurs originaux, macros utilisateur, effets, patterns jusqu'à 64 pas, accords de quatre notes, parameter locks, microtiming, ratchets, swing, sections et contrôles live. Il possède aussi des validations matérielles de versions sur le FM-1, mais il faut distinguer ces preuves de celles non mesurées (par exemple latence Bluetooth/phone audio).

SLOOP, son projet de base, est un firmware groovebox open source sous GPL-3.0, comprenant plusieurs moteurs de synthèse, une drum machine, des samples, des patterns, effets et MIDI.

Applications HI-GTS :
- organisation des vues Instrument / Drum / Pattern / Mixer ;
- gestion des macros et contrôles par piste ;
- séquençage de paramètres et parameter locks ;
- patterns live, sections, fill et performance ;
- intégration d'une UI web avec le firmware.

Ces projets sont intéressants mais leur adoption publique est plus faible que les grands moteurs DSP. Ils doivent servir de comparaison groovebox et d'étude de workflows, pas de fondation technique.

### 8.4 Giada — B, loop machine live

Site : https://www.giadamusic.com/

Giada est un outil open source orienté live, loop machine, sample player, song editor et enregistrement MIDI/audio, avec support VST3, LV2 et MIDI I/O.

Application HI-GTS : analyser les workflows live, le lancement/recombinaison de boucles et la séparation pattern/clip/performance. C'est moins proche de notre architecture de synthèse interne.

---

## 9. Intelligence musicale, patterns et événementiel

### 9.1 TidalCycles — A, langage de transformation des patterns

Documentation : https://tidalcycles.org/docs/

TidalCycles fournit une notation et des opérateurs pour combiner, découper, transformer et superposer des patterns. Il peut piloter des moteurs externes via OSC/MIDI.

Application HI-GTS :
- cycles et superpositions ;
- transformations temporelles ;
- densité, subdivisions, structure ;
- patterns composables ;
- automatisation de paramètres au niveau événementiel.

Il faut étudier ses opérateurs, sans remplacer le CORE par Tidal.

### 9.2 Strudel — B, approche web/JavaScript

Documentation : https://strudel.cc/learn/  
REPL : https://strudel.cc/

Strudel porte l'approche Tidal dans le navigateur et en JavaScript. Le dépôt GitHub historique a été archivé en juin 2025 et le développement a déménagé sur Codeberg ; suivre le dépôt actif plutôt que l'archive GitHub.

Application HI-GTS : évaluation des patterns en JS, scheduling de fenêtres temporelles, transformations composables et visualisation live.

### 9.3 SuperCollider Patterns — A, modèle d'événements

La classe Pbind et l'écosystème de Patterns combinent des flux de valeurs et les associent aux propriétés d'un événement : fréquence, durée, amplitude, paramètres de synthèse et autres champs.

Application HI-GTS : enrichir le modèle d'événement avec articulation, accent, paramètres, durée, expression et attributs de voix, tout en séparant événement et DSP.

Documentation : https://doc.sccode.org/Classes/Pbind.html

### 9.4 Orca — B, séquenceur procédural externe

Dépôt : https://github.com/Hundredrabbits/Orca

Orca est un environnement procédural qui envoie MIDI, OSC et UDP vers des instruments et autres logiciels. Licence MIT.

Application HI-GTS : interface de programmation rythmique minimale et orientée performance ; ce n'est pas un moteur sonore.

---

## 10. Tableau comparatif par sous-système

| Besoin HI-GTS | Référence à étudier en premier | Complément | Usage ciblé |
|---|---|---|---|
| Percussions hybrides | Geonkick | DaisySP | couches, bruit, oscillateurs, samples, FM, enveloppes, choke |
| Drumkit et bibliothèque sample | Hydrogen / Drumlabooh | sfizz | kits, mappings, layers, vélocité, formats |
| BASS / LEAD / POLY SYNTH | Surge XT | Dexed, Plaits, Vital | moteurs, filtres, modulation, FM, wavetable, polyphonie |
| Machines de synthèse spécialisées | Plaits / DaisySP | Surge | modèles sonores variés sous un contrat commun |
| Filtres et non-linéarités | Surge SST Filters | ChowDSP, RBJ, DaisySP | filtres, stabilité, ADAA, réponse |
| Mod Matrix | Surge XT | CLAP, VCV Rack | sources, destinations, modulation par voix/scène |
| Sample playback | sfizz | FluidSynth | SFZ, SoundFont, multisamples |
| DSP Web/native | Faust | Signalsmith, DaisySP | prototypes réutilisables, WebAssembly et natif |
| Console et bus | Ardour | Tracktion Engine, Zrythm | groupes, VCA, bus, sends, sidechain |
| Plugin natif | iPlug2 | DPF, JUCE | CLAP, VST3, standalone |
| Standards paramètres/modulation | CLAP | VST3, LV2 | automation, modulation temporaire, MIDI |
| Mesure mastering | EBU R128 | x42 | loudness, LRA, true peak, metering |
| Patterns / groove | TidalCycles | Strudel, SuperCollider, Orca | cycles, transformations, événements et performance |
| Workflow groovebox | Zynthian | ZicBox, SLOOP/ORBIT, Giada | intégration globale, performance, multi-moteurs |

---

## 11. Recommandations pratiques pour HI-GTS

### R0 — décision de licence et d'ownership

Avant tout code tiers :
1. clarifier et publier la licence de HI-GTS ;
2. préciser les conditions d'utilisation des contributions antérieures et futures ;
3. créer un inventaire de dépendances et un fichier THIRD-PARTY-NOTICES ;
4. enregistrer pour chaque fichier importé sa provenance, version, licence, copyright et modifications ;
5. auditer les samples, presets, wavetables et autres assets indépendamment du code.

Priorité pratique : favoriser les composants MIT/BSD/ISC/Apache compatibles après audit (DaisySP, Signalsmith, sfizz, CLAP, VST3 SDK, iPlug2/DPF), plutôt que bâtir le cœur sur des dépendances GPL si la licence de HI-GTS n'a pas été décidée.

### R1 — banc de référence audio avant de choisir les moteurs

Mettre en place un harness commun avec :
- sample rate, block size et versions déclarées ;
- rendus offline déterministes ;
- tests de pitch, accordage, enveloppes et transitoires ;
- réponse en fréquence des filtres ;
- résonance, auto-oscillation et stabilité ;
- aliasing sur saw, square, sync, FM et waveshaping ;
- bruit, DC offset, clipping et headroom ;
- modulation et smoothing ;
- mesure de charge CPU et mémoire ;
- écoute A/B à niveau perçu comparable ;
- fichiers audio et presets exacts conservés.

Le banc de test doit distinguer quatre résultats : testé fonctionnellement, mesuré, écouté et validé sur matériel réel.

### R2 — étude technique prioritaire de six ensembles

1. **Surge XT** : architecture des oscillateurs, filtres, voix/scène, modulation et FX.
2. **Geonkick** : architecture de DrumVoice, couches, samples, bruit, FM, choke et MIDI.
3. **DaisySP + Plaits** : briques DSP et moteurs spécialisés, en priorisant les fichiers permissifs.
4. **Faust / faustwasm** : prototype de quelques moteurs sur WebAssembly et C++.
5. **Ardour + Tracktion Engine** : console, bus, groupes, automation, sidechain et modèle audio ; étudier avant toute intégration.
6. **CLAP + VST3 + iPlug2/DPF** : contrat plugin, paramètres, expression et packaging.

### R3 — prototypes sonores prioritaires

Drums :
- kick analog-style à pitch envelope ;
- snare/clap à plusieurs couches ;
- hats avec bruit/oscillateurs/sample ;
- cymbales et cowbells à synthèse métallique/FM ;
- toms accordables ;
- voix multi/percussion expérimentale.

Synthèse tonale :
- sub propre ;
- analog bass mono ;
- FM bass ;
- pluck bass ;
- Reese avec grave mono maîtrisé ;
- Acid ;
- poly VA ;
- poly wavetable/FM ;
- lead analog, supersaw, FM et wavetable.

DSP :
- ladder, state-variable, multimode ;
- filtre à résonance élevée ;
- waveshaper avec/sans ADAA ;
- oversampling local ;
- chorus, delay, reverb, compressor/limiter.

Aucun modèle n'est sélectionné comme « meilleur » avant mesures, benchmark et écoute.

### R4 — console et matrices

Étudier et tester séparément :
- matrice de routage audio ;
- bus, sous-groupes et VCA ;
- sends pré/post-fader ;
- inserts et retours partagés ;
- sidechain audio ;
- Mod Matrix par instance ;
- modulation par note distincte de modulation de piste/scène ;
- automation DAW distincte de l'automation du séquenceur.

### R5 — architecture portable

Cible conceptuelle :
- CORE → événements musicaux ;
- GHI → intelligence musicale harmonique optionnelle ;
- SYNTH → voix et moteurs sonores ;
- MIXER → sommation, routage, FX et master ;
- Web backend → AudioWorklet/WASM ;
- plugin adapter → CLAP/VST3 ;
- UI → instruments, kits, Mod Matrix, console et skins.

Faust peut accélérer les prototypes DSP multi-cibles. iPlug2/DPF sont des candidats pour le backend natif. Aucun choix de framework final n'est nécessaire avant un prototype comparatif.

---

## 12. Garde-fous

- Ne pas intégrer une application entière parce qu'elle est populaire.
- Ne pas traiter les étoiles GitHub comme preuve de qualité audio.
- Ne pas supposer qu'un dépôt public est libre de réutilisation.
- Ne pas copier du code GPL tant que la compatibilité avec la licence HI-GTS n'est pas décidée.
- Ne pas redistribuer les presets, banques, samples ou wavetables sans licence vérifiée.
- Ne pas confondre les licences d'un dépôt parent avec les licences de ses modules ou fichiers.
- Ne pas empiler plusieurs bibliothèques qui résolvent le même problème sans benchmark et bénéfice explicite.
- Ne pas sacrifier l'architecture CORE / GHI / SYNTH / PLUGIN à un framework externe unique.
- Ne pas confondre sample engine et synthèse ; les deux doivent coexister.
- Ne pas confondre matrice de routage audio et Mod Matrix.
- Ne pas confondre génération musicale, modulation, automation et traitement audio.
- Ne pas annoncer un moteur « validé » sans test fonctionnel, mesures et écoute réelle.
- Ne pas faire dépendre le groove, les patterns et les règles de style du profil de drumkit.

## 13. Sources principales

Les liens de chaque section conduisent aux dépôts, documentations, manuels et licences des projets. Les références aux machines matérielles Analog Rytm, Vermona DRM1 et TR-707/808/909 demeurent des inspirations d'architecture et de son, pas des firmwares ou banques libres à copier.

**Limite de cette V0 :** recherche documentaire sur sources publiques. Aucun projet tiers n'a été cloné, compilé, testé dans HI-GTS ou soumis à une écoute A/B pendant cette étude. La prochaine étape est un audit de licence et d'architecture des candidats ciblés, puis des prototypes isolés, mesurés et écoutés.
