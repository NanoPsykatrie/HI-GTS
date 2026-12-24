# HI-GTS — architecture des moteurs de drumkits et de percussions V0

**Statut : proposition de conception à valider.**  
**Date : 2026-12-24**  
**Périmètre : SYNTH / voix de batterie, moteurs sonores, kits, modulation et mixage.**  
**Aucun runtime, CORE, GHI, transport ou format de projet n'est modifié par ce document.**

## 1. Décision de conception

HI-GTS ne doit pas être limité à une boîte à rythmes dotée de quelques sons fixes, ni à un kit utilisant un seul type de synthèse.

Nous voulons un **atelier de synthèse et de construction de batteries électroniques** : les voix sont sélectionnables, spécialisées, empilables, duplicables et remplaçables. Un même kit peut associer plusieurs architectures sonores.

Deux références doivent guider cette conception, avec des apports complémentaires :

- **Elektron Analog Rytm** : architecture hybride par voix, générateurs de percussion spécialisés, moteur de lecture de samples, overdrive, filtre multimode, enveloppes, LFO et envois d'effets.
- **Vermona DRM1 MKIV** : huit canaux analogiques spécialisés et indépendants, chacun pensé pour une famille de sons, avec un accès direct et généreux aux paramètres.

Le cadre de méthode à appliquer est le document **Skill — Ingénierie de l’intelligence musicale**. Il impose de séparer les faits documentés, les observations, les interprétations, les hypothèses et les décisions de conception. Pour les drumkits, il faut en particulier distinguer la fonction musicale, la famille d'instrument, le moteur sonore, l'articulation, le traitement et les relations entre voix.

Nous ne cherchons pas à cloner les appareils cités. Nous en reprenons les principes architecturaux utiles et créons nos propres moteurs, paramètres, presets et sons. Aucun ROM, sample ou contenu propriétaire ne doit être copié sans autorisation.

## 2. Ce que nous retenons précisément des deux architectures

### 2.1 Référence Analog Rytm : une voix hybride et modulable

La documentation Elektron décrit huit circuits de voix de batterie, tandis que le séquenceur de l'appareil dispose de douze pistes drum : il ne faut donc pas confondre nombre de circuits sonores et nombre de pistes séquencées.

Les éléments importants de son architecture sonore sont :

- un générateur analogique de percussion spécialisé selon la voix ;
- un moteur de lecture de samples disponible dans chaque circuit de voix ;
- une possibilité de combiner les sources ;
- un overdrive et un filtre multimode communs à la voix ;
- une enveloppe de filtre et une enveloppe d'amplitude ;
- un LFO assignable et une enveloppe dédiée à son évolution ;
- des envois vers les effets, puis un traitement global.

**Nuance importante :** les générateurs analogiques de percussion ne sont pas huit moteurs universels identiques. Ils sont spécialisés ; les Machines/algorithmes proposés dépendent de la voix et de sa famille. HI-GTS peut aller plus loin en permettant un registre extensible de moteurs, mais doit conserver cette idée de compatibilité déclarée : tous les moteurs ne sont pas nécessairement adaptés à tous les instruments.

Ce que nous voulons reprendre :
- une architecture hybride où une voix peut réunir synthèse, sample et bruit/transitoire lorsque le moteur le permet ;
- un choix de Machine ou d'algorithme sonore par instance de voix ;
- un traitement par voix plutôt qu'un traitement uniquement global ;
- enveloppes, modulation, filtre, drive et sends indépendants ;
- des paramètres spécifiques à la Machine sélectionnée, sans interface remplie de contrôles sans effet.

### 2.2 Référence Vermona DRM1 : des canaux spécialisés

Le DRM1 MKIV est un synthétiseur de batterie analogique à huit canaux spécialisés :

- KICK ;
- DRUM 1 ;
- DRUM 2 ;
- MULTI ;
- SNARE ;
- HIHAT 1 ;
- HIHAT 2 ;
- CLAP.

Les canaux DRUM et MULTI ouvrent des possibilités dépassant leur nom : toms, timbres métalliques, woodblocks, bongos, cowbells, zaps et autres sons synthétiques. Les deux canaux HIHAT couvrent plusieurs variantes de charleys et de cymbales. Chaque canal possède ses paramètres sonores adaptés, ainsi que volume et panoramique.

Ce que nous voulons reprendre :
- des familles de voix spécialisées plutôt qu'un unique moteur générique ;
- une vraie profondeur de réglage sonore pour chaque famille ;
- plusieurs canaux de percussion indépendants ;
- la possibilité de produire des sons synthétiques originaux, non limités à imiter une batterie acoustique ;
- un accès direct aux paramètres essentiels et une interaction immédiate.

### 2.3 Conséquence pour HI-GTS

Nous combinons ces deux approches :

**Vermona pour la spécialisation des familles de voix ; Analog Rytm pour l'architecture hybride, les Machines, les couches samples et la modulation intégrée.**

Le résultat recherché doit être plus ouvert que chacun de ces modèles : chaque instance pourra sélectionner un moteur compatible, empiler les sources disponibles, recevoir sa propre modulation et être routée indépendamment.

## 3. Séparer cinq objets qui ne doivent pas être confondus

1. **Famille d'instrument** : kick, snare/clap, charley, cymbale, tom, cloche, percussion métallique, shaker, etc.
2. **Moteur / Machine** : analog-style, synthèse numérique, FM, sample playback, hybride, ou futur modèle spécialisé.
3. **Instance de voix/piste** : occurrence indépendante d'un instrument dans le projet ; plusieurs instances peuvent utiliser la même famille ou le même moteur.
4. **Profil de drumkit** : collection initiale de voix, moteurs, presets, choke groups et réglages de mixage.
5. **Comportement musical** : pattern, groove, placement, accents, vélocité, subdivisions, polymétrie, arrangement et relations. Ces données relèvent du CORE/HI-GTS, pas du profil sonore de kit.

Le changement de profil de kit ou de moteur doit modifier le son, pas réécrire le pattern, le groove ou l'arrangement.

## 4. Architecture modulaire proposée pour une voix

Une instance de voix dispose d'un graphe audio composé de blocs sélectionnés selon ses capacités :

1. **Source principale** : générateur spécialisé de percussion, synthétiseur numérique/FM ou lecteur de samples.
2. **Sources additionnelles facultatives** : sample layer, générateur de bruit, transient/click, seconde couche de synthèse.
3. **Mélange des sources** : niveaux, balance, phase/polarité et éventuel contrôle de synchronisation selon le moteur.
4. **Traitement de voix** : drive/overdrive, filtre (dont multimode si disponible), enveloppe de filtre, enveloppe d'amplitude, dynamique/transitoire.
5. **Modulation** : LFO, enveloppes, vélocité, random/S&H, key tracking, CC, macros et automation.
6. **Sortie et mixage** : niveau, pan, sends FX, bus ou sortie individuelle si l'architecture audio le permet.

Cette chaîne est un modèle de référence, pas une obligation de construire tous les moteurs avec les mêmes blocs. Chaque moteur déclare les éléments qu'il supporte ; l'interface ne montre que les contrôles réellement connectés.

### Registre de moteurs et de Machines

Chaque moteur doit déclarer au minimum :

- identifiant stable et version ;
- familles d'instruments compatibles ;
- sources audio disponibles ;
- paramètres et plages autorisées ;
- enveloppes et modulateurs pris en charge ;
- destinations de modulation ;
- limites/contraintes de ressources ;
- état de validation : conçu, implémenté, testé, mesuré, écouté.

Une Machine représente un modèle ou algorithme particulier à l'intérieur d'un moteur. Ses paramètres peuvent différer d'une autre Machine. Le choix de Machine est limité aux options déclarées compatibles avec l'instrument/voix choisi ; ne pas proposer un menu universel trompeur.

## 5. Profils de drumkits

Le navigateur doit proposer des profils de départ, et non enfermer l'utilisateur dans des kits monolithiques.

| Profil | Principe sonore à explorer |
|---|---|
| TR-707-inspired | Source numérique à samples/PCM, avec contrôle du caractère numérique, de la lecture, du pitch et du decay. |
| TR-808-inspired | Familles de sons à synthèse analog-style, avec enveloppes de pitch, bruit, résonance et decay. |
| TR-909-inspired | Architecture hybride : familles de sons synthétisés et éléments de cymbales/sample distincts. |
| Analog Rytm-inspired | Machines spécialisées par voix, sample layer, traitement commun de voix, enveloppes, LFO et sends. |
| Vermona DRM1-inspired | Canaux analog-style spécialisés : kick, drum, multi, snare, deux familles de hats/cymbales et clap. |
| Custom / Hybrid | Construction libre : moteur et preset indépendants pour chaque voix, couches facultatives et traitement personnalisé. |

Les appellations « inspired » indiquent une inspiration architecturale ou esthétique, jamais une reproduction garantie du circuit, du firmware ou des samples d'origine.

### Contenu d'un profil

Un profil peut enregistrer :
- la liste et l'ordre initial des voix ;
- famille d'instrument et moteur/Machine de chaque voix ;
- paramètres et presets initiaux ;
- couches de synthèse, de bruit et de samples ;
- références d'assets audio et conditions de licence ;
- enveloppes, filtres, drive et modulation initiale ;
- choke groups configurables ;
- niveau, pan, sends et routage de départ.

L'utilisateur peut ensuite remplacer une seule voix, changer son moteur, ajouter une couche, dupliquer l'instance ou la remplacer par une autre famille, sans changer le reste du kit.

## 6. Bibliothèque de voix et diversité des percussions

La bibliothèque ne doit pas se limiter à KICK, CLAP, HAT et PERC.

Familles initiales à couvrir :
- kicks, subs, kicks percussifs et variantes accordables ;
- snares, claps, rims, sidesticks et cross-sticks ;
- hi-hats/charleys fermés, ouverts, pédale, semi-ouverts et variantes ;
- cymbales crash, ride, splash, china et cymbales synthétiques ;
- toms graves, médiums et aigus, accordables ;
- cowbells, cloches, métal, gongs et timbres inharmoniques ;
- woodblocks, claves, rim/wood, shakers, tambourins ;
- bongos, congas et autres percussions tonales ;
- zaps, lasers, impacts, noise bursts et percussions expérimentales.

Cette liste est une cible de bibliothèque, pas une promesse que chaque instrument est déjà codé. Les familles peuvent être réalisées par synthèse, samples, modèles hybrides ou combinaisons de ces sources.

## 7. Paramètres et modulation par famille

Chaque instance reçoit sa propre matrice de modulation. Les paramètres varient selon le moteur et la Machine sélectionnés.

### Synthèse

Destinations possibles lorsqu'elles sont réellement disponibles :
- pitch et pitch envelope ;
- oscillateur, forme d'onde et mélange ;
- bruit et niveau de bruit ;
- FM et index de modulation ;
- transient/click/noise burst ;
- decay, attack, hold, release ;
- cutoff, résonance, type de filtre ;
- drive/overdrive/saturation ;
- niveaux des couches et balance synth/sample.

### Sample playback

Destinations possibles selon le moteur :
- sample start/end et offset de lecture ;
- pitch/rate, reverse et mode de lecture ;
- loop et position de boucle si supportés ;
- amplitude, enveloppe et decay ;
- filtre, résonance et drive ;
- sample rate/bit reduction pour les caractères lo-fi ;
- balance entre plusieurs layers ;
- déclenchement/choke et contrôle du transient.

Le time-stretch n'est pas exigé au premier MVP : son coût et ses artefacts doivent être évalués avant d'en faire une destination de modulation.

### Sources de modulation minimales visées

- au moins deux LFO assignables par instance de piste, avec mode libre ou synchronisé au BPM ;
- enveloppes de modulation adaptées aux notes tenues et aux coups one-shot ;
- vélocité et accent ;
- random / sample & hold ;
- key tracking pour les instruments accordés ;
- MIDI CC, mod wheel et expression lorsque disponibles ;
- macros, automation et événements de paramètres explicites.

Une source peut piloter plusieurs destinations ; plusieurs sources peuvent se cumuler sur une destination. La valeur de base du preset reste distincte de la valeur modulée. Les routes doivent avoir profondeur, polarité, courbe, smoothing, limites et bypass.

La modulation doit agir sur les paramètres audio réels, et non simplement animer l'interface. Toute destination doit être vérifiée par un test automatisé puis par écoute.

## 8. Pistes dynamiques, duplication et choke groups

HI-GTS possède **au minimum huit rôles de base** : KICK, CLAP, HAT, PERC, ACID, LEAD, BASS et POLY SYNTH. Ce minimum n'est pas un plafond de pistes, de voix ou d'instances.

Le système doit permettre :
- ajouter, supprimer, réordonner et dupliquer des pistes ;
- créer plusieurs instances de la même famille ;
- changer le moteur ou la famille d'une copie sans toucher à l'original ;
- conserver ou convertir les données incompatibles de manière explicite et non destructive ;
- attribuer une modulation, un routage MIDI, un preset et un strip de mixer propres à chaque instance.

Un choke group est une relation de déclenchement configurable, pas une règle imposée à toute la famille. Les hats fermé/ouvert peuvent partager un groupe par défaut, mais l'utilisateur doit pouvoir les séparer. Deux hats différents peuvent jouer ensemble, et des hats peuvent frapper en même temps qu'une cymbale si aucun choke explicite ne les relie.

Chaque piste/instance possède un identifiant stable. Le nom de l'instrument ou le numéro de canal ne doit pas servir d'identité unique.

## 9. Indépendance vis-à-vis du CORE et des styles

Le profil de drumkit est strictement sonore. Il ne doit pas :
- changer les patterns ;
- imposer un groove ;
- imposer un BPM, une densité ou un style ;
- modifier les relations musicales entre kick, basse, hats et percussions ;
- écrire dans le moteur GHI ou dans l'état de génération.

Le CORE/HI-GTS décide quels événements jouer, quand, avec quelle articulation et quelle relation musicale. Le SYNTH reçoit ces événements et les transforme en son.

Cette séparation autorise, par exemple, le même pattern Hardtek à être joué par un kit 808-inspired, un kit sample-based 707-inspired ou un kit Custom/Hybrid, sans modifier la génération.

## 10. Tests et critères de validation

Les tests obligatoires doivent couvrir :

1. **Non-interférence** : charger ou changer un kit ne change aucun événement ni pattern.
2. **Compatibilité moteur** : seules les Machines déclarées compatibles sont proposées.
3. **Indépendance** : changer une piste dupliquée ne change jamais la source.
4. **Superposition** : deux hats différents, deux basslines Acid, hats + cymbale et plusieurs toms peuvent jouer ensemble, sauf choke explicitement configuré.
5. **Modulation réelle** : les routes changent le paramètre audio correct ; profondeur zéro = référence ; limites et smoothing respectés.
6. **Samples** : lecture, enveloppes, pitch, start/end et filtres fonctionnent selon les capacités annoncées.
7. **Charge** : mesurer CPU/mémoire avec huit rôles de base, pistes dupliquées, couches, modulations et FX simultanés.
8. **Écoute** : comparer chaque moteur seul puis dans un mix, avec niveaux comparables ; vérifier transitoires, phase, bruit, dynamique et absence de clics.
9. **Compatibilité projet** : presets et kits versionnés, ressources manquantes signalées, migration non destructive.

Les tests hors-ligne, métriques ou captures d'écran ne remplacent pas une écoute. Aucun moteur ne doit être décrit comme « sonnant analogique » ou « validé » uniquement parce qu'il passe un test structurel.

## 11. Ordre de réalisation

A. Réintégrer et écouter réellement le moteur GTS Synth dev.3 ; figer un test de référence.  
B. Créer le registre des familles de voix, des moteurs et des Machines compatibles.  
C. Construire le modèle de kit et le navigateur de profils, sans toucher au CORE.  
D. Ajouter progressivement des moteurs spécialisés, sample playback et couches hybrides.  
E. Étendre la matrice de modulation à chaque instance et à chaque moteur.  
F. Ajouter la bibliothèque complète de percussions, les duplications, choke groups configurables et mixage dynamique.  
G. Benchmarker, écouter, documenter et préparer ensuite le backend plugin/standalone.

La réintégration de la base dev.3 reste prioritaire ; la bibliothèque et les nouveaux moteurs doivent s'appuyer sur une architecture modulaire, pas retarder la restauration du synthé existant.

## 12. Sources de référence consultées

Sources primaires pour décrire les architectures matérielles — elles documentent les appareils, pas les performances futures de HI-GTS :

- Elektron, [Analog Rytm MKII — page produit](https://www.elektron.se/product/analog-rytm-mkii) : huit voix, générateur analogique spécialisé, sample playback, overdrive, filtre, enveloppes, LFO et effets.
- Elektron, [Analog Rytm User Manual OS 1.74, architecture sonore](https://www.elektron.se/media/2026/10/Analog-Rytm-User-Manual_ENG_OS1.74_260930.pdf) : architecture de voix, distinction entre générateurs spécialisés et moteurs de sample communs, Machines et structure des pistes.
- Vermona, [DRM1 MKIV — page produit](https://www.vermona.com/en/products/drums-percussion/drm1-mkiv-2) : huit canaux analogiques spécialisés et familles d'instruments.
- Vermona, [DRM1 MKIV — manuel officiel](https://www.vermona.com/fileadmin/user_upload/products/drm1mk4/downloads/drm1mk4_manual_web_en.pdf) : génération sonore et paramètres propres aux canaux.
- Roland, [TR-707 Software Rhythm Composer](https://www.roland.com/pt-pt/products/rc_tr-707/) : ROM/sample PCM et approche numérique.
- Roland, [TR-909 — histoire et architecture](https://www.roland.com/us/promos/roland_tr-909/) : hybridation analogique et cymbales numériques.

**Limite de preuve :** ces sources documentent les machines citées. Les caractéristiques, la qualité sonore, les coûts CPU et la faisabilité des moteurs HI-GTS restent à concevoir, implémenter, mesurer et écouter.
