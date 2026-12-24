# HI-GTS — console de mixage, routage, bus, FX et mastering V0

**Statut : proposition d'architecture à valider.**  
**Date : 2026-12-24**  
**Périmètre : SYNTH / console audio, routage, groupes, bus, effets et chaîne master.**  
**Aucun runtime, CORE, GHI, transport ou format de projet n'est modifié par ce document.**

## 1. Objectif

Le GTS Synth doit être accompagné d'une véritable console de mixage, pas d'un simple ensemble de réglages de volume par instrument.

La console doit être capable de gérer :
- au minimum les huit rôles de base, puis autant de pistes/instances que les ressources le permettent ;
- les pistes dupliquées et plusieurs instances du même instrument ;
- des groupes et sous-groupes ;
- des bus audio et des bus auxiliaires ;
- des effets en insert et en send/return ;
- des routages parallèles et des sidechains ;
- une matrice de routage lisible ;
- une matrice de modulation distincte pour les paramètres sonores, FX et master ;
- une chaîne master et un espace de travail de pré-mastering/mastering ;
- des snapshots, presets, automatisations et états de mixage sauvegardables.

Le système doit rester indépendant du CORE/GHI : la console traite le signal audio, elle ne change pas les notes, patterns, grooves ou décisions harmoniques.

## 2. Modèle de signal : objets distincts

Le projet distingue les objets suivants :

1. **Track / channel strip** : reçoit le signal d'une instance instrumentale ou d'une entrée audio.
2. **Group / subgroup** : rassemble plusieurs pistes pour un contrôle commun et/ou un sous-mix audio.
3. **Bus** : destination audio qui somme ou traite plusieurs signaux, par exemple Drum Bus, Bass Bus, Synth Bus ou FX Bus.
4. **Aux return** : reçoit les sends d'une ou plusieurs pistes et retourne un signal traité dans le mix.
5. **VCA / control group** : contrôle plusieurs niveaux ensemble sans sommer leurs signaux audio ; ne pas le confondre avec un bus.
6. **Master bus** : point de sommation et de traitement global avant la sortie.
7. **Output** : sortie audio matérielle, hôte/plugin ou rendu/export.

Une piste peut être affectée à un groupe et envoyer indépendamment une partie de son signal vers un ou plusieurs bus auxiliaires. Les conventions exactes de routage sont configurables.

## 3. Console et channel strips

Chaque instance de piste dispose de son propre strip, indépendant des autres instances, avec au minimum :

- nom, couleur et icône éditables ;
- source/instrument et preset actif ;
- trim / gain d'entrée ;
- fader de volume ;
- panoramique / balance ;
- mute, solo, solo-safe et armement si nécessaire ;
- inversion de polarité lorsque pertinente ;
- indicateurs de niveau peak et RMS, clip/overload ;
- inserts avec ordre configurable ;
- sends vers les retours FX et bus ;
- choix de sortie directe ou de groupe ;
- accès aux paramètres et modulations de la voix ;
- automation et MIDI/CC assignables selon le contexte.

Les strips ne sont pas codés en dur sur huit emplacements. Chaque piste/instance ajoutée ou dupliquée obtient son propre strip et son propre état de mixage.

### Groupes et sous-groupes

Créer librement des groupes tels que :
- DRUMS ;
- KICK + BASS ;
- PERCUSSIONS ;
- ACID / BASSLINES ;
- LEADS ;
- POLY SYNTHS ;
- FX RETURNS.

Ces exemples ne sont que des configurations possibles. Un utilisateur peut créer ses propres groupes et changer les affectations à tout moment. Un groupe peut comporter un bus audio, un VCA de contrôle, ou les deux, mais ces fonctions restent clairement distinguées.

## 4. Architecture des bus et du routage

Prévoir :
- sorties directes vers Master ;
- affectation à un bus ou sous-groupe ;
- bus de sommation ;
- bus parallèles ;
- bus dédiés à une famille d'instruments ;
- bus d'effets ;
- bus de sidechain/détection ;
- plusieurs retours FX ;
- routage vers plusieurs sorties lorsque le backend le permet.

Les sends doivent proposer au minimum :
- pré-fader ou post-fader ;
- niveau de send ;
- destination ;
- activation/bypass ;
- mode mono/stéréo lorsque supporté.

Les bus peuvent recevoir des effets en insert et alimenter un autre bus selon un graphe de routage contrôlé.

### Protection du graphe

Le moteur doit empêcher les boucles de feedback involontaires. Les cycles ne sont autorisés que dans un module de feedback explicitement conçu, borné et protégé ; ils ne doivent jamais résulter d'une simple erreur de matrice.

L'interface doit montrer le chemin du signal, signaler les routes invalides et permettre de retrouver rapidement l'origine d'un clip ou d'une surcharge.

## 5. Deux matrices différentes : routage audio et modulation

Le mot « matrice » recouvre deux systèmes qui ne doivent pas être confondus. HI-GTS doit prévoir les deux.

### 5.1 Matrice de routage audio

Une vue en grille ou en graphe affiche les sources en lignes et les destinations en colonnes :
- pistes ;
- groupes/sous-groupes ;
- bus ;
- retours FX ;
- sidechain detectors ;
- master et sorties.

Chaque intersection permet, selon la route :
- activer/désactiver la connexion ;
- définir le niveau de send ;
- choisir pré/post-fader ;
- afficher mono/stéréo et le type de route ;
- visualiser les routes de sidechain séparément des routes audio audibles.

Cette matrice doit rendre les routages complexes inspectables et éditables sans devoir ouvrir chaque piste individuellement.

### 5.2 Matrice de modulation

La Mod Matrix est un système différent. Elle relie des sources de modulation à des paramètres :
- LFO et enveloppes ;
- vélocité, gate, key tracking ;
- random/sample & hold ;
- MIDI CC, mod wheel, pitch bend et expression ;
- macros et automation ;
- paramètres de synthèse par voix ;
- volume, pan, sends, paramètres d'effets, bus et Master lorsqu'ils sont déclarés modulables.

La Mod Matrix existe par instance instrumentale, avec une matrice globale distincte pour FX/Master. Elle garde les valeurs de base séparées des valeurs modulées. Voir le document GTS-SYNTH-MODULATION-AND-DAW-INSTRUMENT-V1.md.

Les deux matrices doivent pouvoir coexister dans l'interface : l'une décrit **où circule l'audio**, l'autre **ce qui fait évoluer les paramètres**.

## 6. Effets audio : inserts, sends et retours

Les effets doivent être disponibles à plusieurs niveaux :
- insert individuel sur une piste ;
- insert sur un groupe ou sous-groupe ;
- effet sur un bus ;
- send vers un retour partagé ;
- traitement du Master.

### Familles d'effets à prévoir

**Égalisation et filtrage**
- EQ paramétrique ;
- filtres low-pass, high-pass, band-pass, notch ;
- filtres de caractère / multimode selon les moteurs.

**Dynamique et transitoires**
- compresseur ;
- gate/expander ;
- transient shaper ;
- clipper et limiter ;
- sidechain compressor/ducking.

**Saturation et distorsion**
- saturation analog-style ;
- overdrive ;
- waveshaping ;
- clipping contrôlé ;
- bit reduction / sample-rate reduction pour les couleurs numériques.

**Temps et espace**
- delay mono/stéréo/ping-pong ;
- reverb ;
- chorus ;
- flanger ;
- phaser ;
- éventuellement granular/time effects dans une phase ultérieure.

**Stéréo et mouvement**
- width, balance et mono maker contrôlés ;
- modulation stéréo ;
- rotation/pan automatique lorsque prévu.

La liste est une cible évolutive. Chaque effet doit disposer d'un contrat de paramètres, d'un bypass, de niveaux d'entrée/sortie, d'une gestion de latence si nécessaire et de tests audio. Ne pas exposer un contrôle fictif sans connexion réelle au DSP.

### Chaînes et routage parallèle

L'utilisateur doit pouvoir :
- réordonner les inserts ;
- créer une chaîne série ;
- envoyer une copie vers un traitement parallèle ;
- mixer le signal dry/wet ;
- router un retour FX vers un bus ou Master ;
- moduler certains paramètres d'effets avec la Mod Matrix ;
- automatiser les paramètres depuis le séquenceur ou un futur hôte plugin.

Les effets existants dev.3 (delay ping-pong, convolution reverb, sends, traitement master) doivent être conservés et exposés avant d'ajouter un grand nombre de nouveaux effets.

## 7. Sidechain et relations entre couches

Prévoir le sidechain comme un chemin de contrôle distinct du chemin audio audible :
- source de détection sélectionnable ;
- cible de ducking/compresseur sélectionnable ;
- seuil, ratio, attack, release et knee lorsque pertinents ;
- filtrage du signal de détection ;
- mode externe ou interne selon les possibilités du backend.

Cas d'usage :
- kick vers basse/sub ;
- kick vers bus de synthés ;
- voix percussive vers un autre bus ;
- sidechain créatif et effets rythmiques.

Le sidechain audio n'est pas une règle de composition : il ne décide pas que kick et basse doivent jouer ensemble ou s'alterner. Cette relation relève du CORE/HI-GTS et du musicien.

## 8. Master et mastering

Distinguer :
- **Master bus de mixage** : sommation, headroom, EQ, dynamique et traitements globaux du mix ;
- **Mastering stage** : étape finale optionnelle pour contrôler le rendu destiné à une diffusion ou un export.

La chaîne master peut proposer, dans un ordre configurable :
1. trim et contrôle du headroom ;
2. EQ correctif/tonal ;
3. compression/glue ;
4. saturation/clipper optionnel ;
5. contrôle stéréo et mono ;
6. limiteur true-peak ;
7. mesure de loudness, peak, true peak, dynamique et clipping ;
8. export avec format, fréquence et résolution configurables.

Le mastering ne doit pas être présenté comme un bouton qui rend automatiquement un mix professionnel. Les traitements restent contrôlables et bypassables ; les mesures informent l'utilisateur et ne remplacent pas l'écoute. Prévoir des presets de départ (clean, punchy, dense, etc.) mais toujours laisser les réglages accessibles.

Les cibles de loudness/true-peak doivent être configurables selon la destination de diffusion. Ne pas imposer une cible universelle ni maximiser le volume par défaut. Préserver la dynamique et éviter le clipping non souhaité.

## 9. Mesure, monitoring et sécurité

La console doit présenter :
- peak et RMS par piste, groupe, bus, retour et Master ;
- clip indicators avec reset ;
- peak hold ;
- loudness intégré/court terme si pris en charge ;
- true peak si le moteur de mesure le prend réellement en charge ;
- correlation/phase et mono check ;
- gain reduction des compresseurs/limiteurs ;
- charge CPU/audio lorsque disponible ;
- avertissement de feedback, overload ou ressource manquante.

Les mesures doivent préciser leur méthode et ne pas afficher de valeurs fictives. Si une métrique est absente dans le backend, afficher explicitement « n/d ».

## 10. Persistance, automation et performance

Sauvegarder avec un format versionné :
- pistes et strips ;
- groupes, bus et affectations ;
- matrice de routage ;
- ordre des inserts ;
- retours FX et sends ;
- sidechain ;
- snapshots Master / mastering ;
- automation ;
- mappings MIDI/CC et macros ;
- matrices de modulation par piste et globale.

Prévoir des snapshots A/B de mixage et mastering, sans perdre les presets sonores individuels.

Les changements de routage et de topologie audio doivent être appliqués sans clics audibles lorsque le backend le permet. Les paramètres continus doivent être lissés. Les modifications pendant la lecture doivent avoir une politique claire de transition.

## 11. Architecture logicielle et limites de ressources

Séparer le modèle de console du backend audio :
- représentation de pistes/groupes/bus/routes ;
- validation du graphe ;
- moteur d'effets et de sommation ;
- automation et modulation ;
- UI console et matrices ;
- adaptateur Web Audio actuel ;
- futurs adaptateurs standalone/plugin.

Ne pas enfermer la logique de mixage dans l'interface. Les strips et bus sont des objets dynamiques avec IDs stables. Le backend peut imposer des limites de ressources mesurées, mais pas un plafond arbitraire de huit pistes.

Mesurer les coûts en fonction du nombre de pistes, bus, inserts, sends, modulations et voix polyphoniques. Définir les plafonds après benchmark sur le backend cible.

## 12. Tests obligatoires

- huit rôles de base et plusieurs pistes dupliquées avec strips indépendants ;
- plusieurs instances d'Acid, BASS, hats et POLY SYNTH ;
- création/suppression/renommage de groupes et bus ;
- affectations multiples et retours FX ;
- sends pre/post fader ;
- routage parallèle et dry/wet ;
- détection et refus des cycles audio non protégés ;
- sidechain source/destination corrects ;
- ordre des inserts et bypass ;
- aucune perte de gain ou inversion de canal silencieuse ;
- modulation et automation des paramètres autorisés ;
- sérialisation/import/export des snapshots ;
- protection contre clipping, feedback et déconnexions ;
- mesure de CPU/latence selon backend ;
- écoute piste seule, groupes, mix complet et Master ;
- A/B à niveau perçu comparable, avec résultats et fichiers de test conservés.

Le test fonctionnel confirme le chemin du signal ; la mesure caractérise les niveaux et la charge ; l'écoute valide le résultat sonore. Aucun de ces niveaux ne remplace les autres.

## 13. Ordre de réalisation

A. Réintégrer GTS Synth dev.3 et préserver delay, reverb, sends et master existants.  
B. Créer le modèle dynamique de console : strips par instance, groupes, bus, retours FX et master.  
C. Ajouter la matrice de routage audio et la validation du graphe.  
D. Exposer les effets existants, puis ajouter les familles d'effets en inserts et sends.  
E. Connecter la Mod Matrix aux paramètres de pistes, bus, effets et Master déclarés modulables.  
F. Développer sidechain, mesures, snapshots et automatisation.  
G. Construire la chaîne de mastering, ses mesures et ses exports.  
H. Benchmarker et écouter l'ensemble avec un projet dense de pistes, bus, effets et modulations.

La première version utile peut commencer par strips dynamiques, groupes/bus, sends/returns, routage matriciel, effets existants et Master mesuré. Les fonctions avancées suivent sans bloquer la restauration de dev.3.

## 14. Liens complémentaires

- GTS-SYNTH-INSTRUMENT-ROADMAP-V0.md
- GTS-SYNTH-MODULATION-AND-DAW-INSTRUMENT-V1.md
- GTS-DRUMKIT-ENGINE-ARCHITECTURE-V0.md
- GTS-TONAL-SYNTH-ENGINE-ARCHITECTURE-V0.md

**Limite de preuve :** ce document décrit la cible d'architecture. Il ne prétend pas que les bus, la matrice de routage, les effets supplémentaires, le mastering ou les mesures avancées sont actuellement implémentés.
