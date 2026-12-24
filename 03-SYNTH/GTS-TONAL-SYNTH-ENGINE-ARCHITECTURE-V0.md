# HI-GTS — architecture des moteurs BASS, BASSLINE, POLY SYNTH et LEAD V0

**Statut : proposition de conception à valider.**  
**Date : 2026-12-24**  
**Périmètre : SYNTH / synthèse tonale, basse, basslines, leads et polyphonie.**  
**Aucun runtime, CORE, GHI, transport ou format de projet n'est modifié par ce document.**

## 1. Intention et niveau d'ambition

Le GTS Synth ne doit pas devenir seulement une boîte à rythmes. Il doit aussi être un instrument de synthèse tonale sérieux, capable de produire des basses puissantes, des basslines expressives, des leads riches et des textures polyphoniques harmoniquement cohérentes.

L'objectif n'est pas d'empiler des oscillateurs et des effets pour obtenir du volume ou du bruit. Il faut développer des moteurs sonores expressifs, contrôlables et complémentaires, avec :
- une matière harmonique riche et maîtrisée ;
- des fondamentales et des harmoniques équilibrées ;
- des enveloppes et articulations adaptées à la fonction musicale ;
- des filtres et traitements expressifs, sans dépendre de la distorsion pour créer de l'intérêt ;
- des modulations profondes, assignables et musicales ;
- une polyphonie et une gestion des voix robustes ;
- un contrôle précis de la hauteur, du registre, de l'accordage et du comportement MIDI ;
- des presets qui démontrent une vraie diversité sonore, pas seulement des variations de bruit.

Les moteurs BASS, POLY SYNTH et LEAD sont des familles de première importance, au même rang de priorité produit que les moteurs de percussion. Ils ne doivent pas rester de simples extensions futures ou des variantes du Lead dev.3.

## 2. Séparations fondamentales

### 2.1 BASSE ≠ BASSLINE ≠ ACID

Ces termes désignent des choses différentes.

- **BASS** : fonction/instrument de fondation fréquentielle et rythmique. Il peut produire un sub, une basse tenue, une basse pulsée, une basse percussive, une couche qui prolonge le kick ou une matière grave sans ligne mélodique autonome.
- **BASSLINE** : organisation de notes et de silences formant un motif de basse. C'est d'abord un comportement musical et une séquence, pas un moteur sonore unique. Elle peut être jouée par un moteur BASS, ACID ou une autre voix compatible.
- **ACID** : famille instrumentale et moteur spécifique, avec son comportement de filtre, résonance, accent, slide/legato et articulation caractéristique. L'Acid n'épuise pas toutes les basslines.

HI-GTS doit donc permettre plusieurs basslines distinctes et simultanées, avec leurs propres moteurs et leurs propres identités sonores. Une bassline Acid peut répondre à une autre bassline jouée par un moteur BASS, sans obliger les deux à partager le même type de synthèse.

Le CORE/HI-GTS décide les notes, le rythme, les silences, les accents, les relations, la phrase et l'arrangement. Le SYNTH produit le timbre, les enveloppes, le filtre et le traitement de la voix.

### 2.2 POLY SYNTH ≠ LEAD

- **POLY SYNTH** : instrument polyphonique généraliste, particulièrement destiné aux accords, stabs, nappes, séquences harmoniques et textures.
- **LEAD** : instrument destiné aux lignes mélodiques mises en avant, aux motifs monophoniques ou polyphoniques, aux unisons, aux sons expressifs et aux textures de premier plan.

Les deux peuvent partager certaines technologies (oscillateurs, filtres, enveloppes, modulation), mais doivent avoir des moteurs, des configurations initiales et des interfaces adaptées à leurs usages. Le Lead supersaw 8 voix de dev.3 n'est pas à lui seul un moteur POLY SYNTH complet.

### 2.3 Source sonore ≠ fonction musicale

Un même moteur peut produire différentes fonctions ; une même fonction peut être remplie par plusieurs moteurs. Ne pas coder une correspondance rigide du type « BASS = sinus » ou « LEAD = supersaw ».

## 3. Moteur BASS — plusieurs familles de synthèse grave

La voix BASS doit proposer plusieurs modèles sonores sélectionnables. Le premier choix n'est pas seulement un preset : c'est une architecture ou Machine qui définit des paramètres et comportements adaptés.

### 3.1 Familles de Machines BASS à explorer

1. **Sub pure / fondamentale** : sinus, triangle ou formes proches, fondamentale stable, contrôle de pitch et enveloppe précise ; destinée aux graves propres, sub tenu, renfort ou pulsation.
2. **Analog Mono** : un à trois oscillateurs (saw, pulse, triangle, sous-oscillateur), mélange, detune limité/contrôlé, filtre et saturation analog-style.
3. **Dual Osc / Sync** : deux oscillateurs avec intervalles, sync et interactions de phase, pour basses pleines et articulées.
4. **FM Bass** : opérateurs ou architecture FM réduite, ratios et index contrôlables, enveloppes de modulation et possibilité de timbres métalliques/claquants sans perdre la fondamentale.
5. **Wavetable / Digital Bass** : tables d'ondes ou formes numériques évolutives, modulation de position, morphing et filtrage.
6. **Pluck / Decay Bass** : excitation courte, pitch contour, enveloppe rapide et résonance, pour basses percussives et lignes articulées.
7. **Reese / Detuned Stack** : plusieurs oscillateurs légèrement désaccordés, largeur/stéréo maîtrisée, contrôle mono du sub et gestion de phase pour conserver une assise grave.
8. **Hybrid / Sample Layer** : synthèse associée à un sample ou à un transient, avec équilibre des couches, pitch, start/end et enveloppes si le lecteur le permet.

Ces familles sont des propositions de conception. Chaque Machine doit être implémentée et validée séparément ; aucune n'est réputée déjà présente dans dev.3.

### 3.2 Paramètres et articulation BASS

Selon la Machine sélectionnée :
- oscillateurs, formes d'onde, octave, accordage, mélange et sub ;
- pitch envelope / pitch drop, vitesse, profondeur et courbe ;
- filtre cutoff, résonance, type, pente et drive ;
- enveloppes amplitude et filtre (ADSR ou one-shot) ;
- attaque, decay, sustain, release, gate et longueur ;
- glide/portamento, legato, retrigger et priorité de notes ;
- saturation, waveshaping, fold, clipping contrôlé et quantité de distorsion ;
- bruit/transient optionnel et dosable, jamais imposé ;
- mono/stéréo et contrôle spécifique du sub ;
- niveaux de couches et routage FX.

Le moteur doit pouvoir sonner puissant à faible niveau de bruit : la richesse harmonique doit provenir d'abord des oscillateurs, de leurs interactions, des enveloppes, du filtrage et des traitements choisis.

### 3.3 Basse et kick : soutien ou fusion sonore

Prévoir la possibilité de créer une relation audio volontaire entre Kick et BASS : sidechain/ducking, partage spectral, saturation ou bus commun, phase et enveloppes complémentaires. Ce sont des options de mixage/traitement, pas des décisions automatiques imposées au pattern.

La décision musicale de jouer simultanément, d'alterner ou de fusionner le kick et la basse relève du CORE/HI-GTS et des réglages de l'utilisateur.

## 4. Basslines : plusieurs moteurs, plusieurs identités

Le système doit permettre :
- plusieurs pistes de bassline en même temps ;
- plusieurs basslines qui se répondent, se superposent ou alternent ;
- une bassline Acid et une bassline non-Acid simultanées ;
- plusieurs instances du même moteur avec presets, séquences, modulation et mixage indépendants ;
- un remplacement du moteur d'une piste sans détruire ses données musicales.

Le moteur de synthèse ne doit pas générer ou imposer le motif rythmique. Les comportements tels que notes longues, pulsations, contretemps, syncopes, triplets, glissés, notes répétées et silences sont des choix de composition/séquençage. Le moteur expose les articulations nécessaires pour les rendre correctement.

Le mode instrument MIDI doit pouvoir jouer les basses depuis le DAW en Note On/Off, vélocité, pitch bend, CC, sustain/gate selon la voix, legato/slide lorsque le moteur le permet et polyphonie adaptée.

## 5. Moteur POLY SYNTH — un vrai synthétiseur polyphonique

### 5.1 Architecture vocale

Prévoir un moteur polyphonique généraliste, avec :
- nombre de voix configurable et limité par un budget CPU mesuré, pas un chiffre arbitraire caché ;
- voice allocation, voice stealing documenté et réinitialisation propre ;
- plusieurs oscillateurs par voix, mélange et octave ;
- unison en option, distinct du mode polyphonique ;
- detune et spread stéréo avec contrôle du mono et de la phase ;
- sous-oscillateur, bruit optionnel et couches ;
- enveloppes propres à l'amplitude, au filtre et à la modulation ;
- gestion exacte des Note On/Off, sustain, release et accords MIDI ;
- accordage stable et absence de notes fantômes lors du vol de voix.

Le nombre exact de voix sera fixé après benchmark. Il doit être configurable ; l'objectif initial peut viser au moins 8 voix jouables en temps réel, avec une option supérieure si le budget le permet. Ce chiffre est une cible à mesurer, pas une capacité déjà démontrée.

### 5.2 Familles de synthèse à prévoir

- **Virtual Analog** : saw, pulse, triangle, sinus, hard sync, sous-oscillateur, filtres.
- **Wavetable** : sélection et morphing de tables, position modulable, interpolation propre.
- **FM / Phase Modulation** : opérateurs, ratios, feedback/index, enveloppes et routage.
- **Additive / Harmonic** : contrôle du contenu harmonique, partiels et enveloppes spectrales si faisable.
- **Vector / Layered** : mélange entre plusieurs sources ou oscillateurs dans un espace contrôlable.
- **Hybrid / Sample Layer** : couche échantillonnée combinée à une source synthétique, avec paramètres propres.
- **Texture / Noise** : moteur expérimental réservé aux matières et textures, distinct des moteurs harmoniques principaux.

Les moteurs principaux doivent pouvoir produire des sons harmoniques et accordables. Le moteur Texture/Noise est une couleur complémentaire, pas le moteur par défaut des nappes ou accords.

### 5.3 Filtres et formation du timbre

Explorer un ensemble de filtres adaptés au moteur : low-pass, high-pass, band-pass, notch, multimode, filtres de caractère analog-style, éventuellement comb/formant lorsque leur pertinence est démontrée.

Prévoir des configurations série/parallèle si elles restent performantes et intelligibles. Les changements de paramètres doivent être lissés pour éviter clicks et sauts de topologie.

### 5.4 Usages musicaux

Le POLY SYNTH doit pouvoir couvrir notamment :
- accords et voicings ;
- stabs courts et percussifs ;
- nappes lentes ou évolutives ;
- séquences harmoniques ;
- textures polyphoniques rythmiques ;
- couches de renfort et mouvements d'accords ;
- timbres doux, chauds, brillants, agressifs, métalliques ou numériques.

Le choix des accords, renversements, progressions et fonctions harmoniques appartient au CORE/HI-GTS, à GHI ou au musicien. Le synthétiseur doit recevoir correctement les notes et préserver les intervalles ; il ne remplace pas l'intelligence harmonique.

## 6. Moteur LEAD — diversité, expressivité et présence

Le Lead ne doit pas être limité à un supersaw, ni devenir un générateur de bruit distordu. Prévoir plusieurs Machines complémentaires :

1. **Analog Mono Lead** : oscillateurs analog-style, sync, pulse width, filtre, glide/legato, saturation maîtrisée.
2. **Supersaw / Unison Lead** : empilement de voix avec detune, largeur, contrôle du centre et mono compatibility.
3. **FM / Digital Lead** : timbres précis, cloches, attaques franches, harmoniques contrôlées et modulation expressive.
4. **Wavetable / Morph Lead** : mouvement spectral pilotable et assignable aux LFO/enveloppes.
5. **Sync / Ring-Mod Lead** : sons coupants et riches en harmoniques avec contrôle des rapports.
6. **Pluck / Sequence Lead** : enveloppes rapides, pitch contour, gate et articulation pour motifs mélodiques.
7. **Hybrid Lead** : couche sample/transient ou bruit, dosée avec un cœur tonal.

Le moteur doit couvrir monophonie, legato, glide, retrigger, polyphonie ou unison selon la Machine, pitch bend, vélocité, aftertouch si réellement reçu, expression, portamento, accent et modulation.

La présence du Lead doit pouvoir venir d'une fondamentale lisible et d'harmoniques structurées. La distorsion et le bruit restent des choix de timbre, jamais des substituts automatiques à la richesse harmonique.

## 7. Système de modulation partagé mais adapté aux moteurs

Toutes les instances BASS, POLY SYNTH et LEAD doivent recevoir le même système de modulation général que les percussions, avec des destinations propres à leur Machine.

Sources attendues :
- au moins deux LFO assignables par instance, libre ou synchronisé BPM ;
- enveloppes de modulation ADSR et one-shot ;
- vélocité, gate, note, key tracking ;
- random/sample & hold ;
- pitch bend, mod wheel, CC, expression et aftertouch si disponible ;
- macros locales et globales ;
- automation DAW/plugin lorsqu'elle sera réellement prise en charge ;
- événements d'automation du séquenceur transmis explicitement.

Une source vers plusieurs destinations ; plusieurs sources vers une destination. Routes avec profondeur, polarité, courbe, smoothing, limites, activation/bypass. Valeur de base et valeur modulée restent distinctes.

Destinations importantes :
- pitch, fine tune, oscillator mix, waveform/wavetable position ;
- FM amount/index, sync, pulse width, unison detune et spread ;
- filter cutoff, resonance, drive et balance des filtres ;
- enveloppes et leurs quantités ;
- volume de chaque couche, niveau et pan ;
- sends FX, paramètres d'effets compatibles ;
- paramètres propres à chaque Machine.

Ne pas exposer une destination si le moteur ne l'applique pas réellement dans l'audio.

## 8. Richesse harmonique et contrôle musical

Le résultat doit être musicalement exploitable, puissant et riche, et pas seulement fort ou bruité.

### 8.1 Contrôle des harmoniques

- Préserver une fondamentale lisible pour les basses, sauf effet volontaire.
- Contrôler les harmoniques supérieures sans les confondre avec du bruit large bande.
- Permettre le dosage de bruit et de transitoires séparément des oscillateurs tonals.
- Contrôler les ratios FM, la quantité de saturation et le detune afin que le timbre puisse rester stable et accordé.
- Éviter les accumulations de sub et les conflits de phase dans les couches graves.
- Donner des réglages de largeur qui ne détruisent pas le centre mono et la stabilité du grave.

### 8.2 Accordage et hauteur

- Référence initiale : tempérament égal 12-TET, fréquence de référence configurable (A4) et accord stable.
- Exposer le pitch bend range et le comportement de glide par voix.
- Prévoir à terme l'import de tables d'accordage et microtonalité, sans les rendre obligatoires dans le MVP.
- Les voix polyphoniques préservent les intervalles et les notes MIDI reçues.
- Les moteurs de percussion non accordés peuvent déclarer une destination pitch de caractère plutôt qu'une hauteur musicale exacte.

### 8.3 Relation avec CORE et GHI

La cohérence de la composition, le choix des notes, l'harmonie, la fonction de basse, les réponses entre basslines et les trajectoires mélodiques relèvent des couches musicales CORE/HI-GTS et GHI, ainsi que du contrôle humain.

Le SYNTH doit fournir les capacités sonores nécessaires et reproduire avec précision les notes/événements demandés. Il ne doit pas inventer une progression harmonique en modifiant silencieusement les notes reçues.

### 8.4 Banque de presets de référence

Créer des presets de démonstration diversifiés pour vérifier les moteurs : sub propre, analog bass, FM bass, pluck bass, Reese maîtrisé, Acid, basslines non-Acid, mono lead, supersaw, FM lead, wavetable lead, poly pad, chord stab, sequence polyphonique et texture hybride.

Ces noms décrivent des objectifs de démonstration, pas des presets déjà disponibles. Chaque preset devra être écouté et documenté ; les valeurs de départ ne doivent pas être présentées comme validées avant écoute.

## 9. Paramètres, presets et compatibilité

- Chaque Machine déclare son propre schéma versionné de paramètres, plages, unités, défauts et limites.
- Les presets sauvegardent l'identifiant de moteur/Machine, version, paramètres, modulation, routage FX et mappings MIDI pertinents.
- Un changement de Machine propose une conversion/initialisation explicite ; ne pas jeter silencieusement les paramètres incompatibles.
- Les pistes dupliquées ont des IDs et états indépendants.
- La compatibilité des projets anciens est conservée ; les nouveaux paramètres absents d'un ancien preset utilisent des défauts documentés.
- Les skins ne modifient pas le son.
- Les contrôles visibles correspondent toujours à des paramètres réels, testés et écoutables.

## 10. Tests et critères de qualité

### Tests fonctionnels
- polyphonie, voice stealing, Note On/Off, sustain, release et All Notes Off ;
- mono, legato, glide, retrigger et pitch bend ;
- stabilité de l'accord et précision de hauteur ;
- automation/MIDI CC vers chaque destination déclarée ;
- modulation cumulée et smoothing ;
- presets import/export et migration ;
- duplication, remplacement de Machine et indépendance des instances.

### Tests audio / écoute
- écouter chaque Machine seule, puis dans un mix ;
- comparer à niveau perçu comparable, sans confondre volume et qualité ;
- vérifier fondamentale, équilibre harmonique, transitoires, phase, distorsion, bruit et dynamique ;
- tester les basses avec kick, les basslines simultanées, les leads dans leur registre et les poly-synthés en accords ;
- tester les mêmes motifs avec plusieurs timbres pour vérifier la séparation timbre/génération ;
- documenter les presets écoutés, les défauts constatés et les corrections.

Les mesures spectrales, les tests hors-ligne et les captures de paramètres ne remplacent pas une écoute. La validation doit distinguer fonctionnalité, mesure, écoute et test matériel.

## 11. Ordre de réalisation

A. Réintégrer la base dev.3 et établir une référence d'écoute réelle.  
B. Définir les contrats de registre de moteurs/Machines et paramètres stables.  
C. Construire le moteur BASS et ses premières Machines ; garder BASS indépendant d'ACID.  
D. Construire un POLY SYNTH généraliste et valider accords, voice allocation et expressivité.  
E. Développer les Machines LEAD au-delà du supersaw dev.3.  
F. Déployer la Mod Matrix sur chaque instance et chaque Machine.  
G. Élargir les moteurs, presets, effets et performance après écoute et benchmark.

La réintégration de dev.3 est le point d'entrée ; elle ne doit pas devenir un plafond de conception. Le développement tonal riche est un axe central du produit, au même niveau stratégique que la bibliothèque de drumkits.

## 12. Liens d'architecture complémentaires

- [Feuille de route GTS Synth](GTS-SYNTH-INSTRUMENT-ROADMAP-V0.md)
- [Mode Instrument et Mod Matrix](GTS-SYNTH-MODULATION-AND-DAW-INSTRUMENT-V1.md)
- [Architecture des moteurs de drumkits](GTS-DRUMKIT-ENGINE-ARCHITECTURE-V0.md)

## 13. Références méthodologiques

Appliquer le **Skill — Ingénierie de l'intelligence musicale** :
- distinguer faits techniques vérifiés, observations audio, interprétations, hypothèses et décisions de conception ;
- séparer fonction musicale, organisation rythmique, hauteur, articulation, source/timbre, traitement et relations ;
- ne jamais confondre une basse avec une bassline ;
- ne pas confondre génération musicale et synthèse sonore ;
- ne pas déclarer un son validé sans écoute réelle.

**Limite de preuve :** ce document fixe une architecture souhaitée. Aucune des Machines proposées n'est revendiquée comme implémentée, mesurée ou écoutée dans HI-GTS à ce stade.
