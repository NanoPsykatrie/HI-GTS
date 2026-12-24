# GTS Synth — instrument, contrôles, FX et mixer — feuille de route V0

**Statut : PROPOSITION DE CONCEPTION — à valider par Nano.**  
**Date :** 2026-12-24  
**Branche de base :** `main` @ `69ef215d1bc72fcda668857e08f9f26c2cfe8047`  
**Périmètre :** SYNTH / instrument interne Web Audio et évolution future vers standalone/plugin.  
**Aucun runtime, aucun moteur CORE/GHI, aucun format de projet n'est modifié par ce document.**

---

## 1. Intention

Retrouver et développer le panneau qui apparaissait dans `GTS-V3-dev3-index.html` :

> **Synthé GTS — dev.3 · synthèse pure · mesuré hors-ligne, pas écouté**

avec les deux choix de moteur :

- **GTS Synth (synthèse pure)** ;
- **Simple (V2, comme avant)**.

Et conserver le sélecteur de skins :

- **Atelier (par défaut)** ;
- **Free Party** ;
- **Darkpsy** ;
- **Industriel** ;
- **Labo** — clair, façade de machine ;
- **LCD vert**.

L'intention n'est pas de remplacer l'identité visuelle par une interface générique. Il s'agit de reprendre cette façade d'instrument, de conserver les skins qui la caractérisent, puis de développer progressivement les contrôles sonores, les effets, le mixer et les possibilités de performance.

Le synthé doit rester une couche audio indépendante de la génération musicale et de GHI. La machine propose des événements ; le moteur de son les transforme en son. Les choix de timbre, de mixage et d'effets ne doivent pas devenir des règles de génération musicale.

## 2. Sources exactes retrouvées

Les fichiers suivants sont présents dans le dépôt et ont été consultés sur `main` :

| Source | Chemin | Blob SHA |
|---|---|---|
| HTML demandé | `GTS psykatrie groove lab/GTS-V3-dev3-index.html` | `c9e6ea89515b723e8764805bc2391b9f76a5195e` |
| Index du paquet dev.3 | `GTS psykatrie groove lab/psykatrie-groove-lab-v3.0.0-dev.3/psykatrie-groove-lab-v3.0.0-dev.3/index.html` | `c9e6ea89515b723e8764805bc2391b9f76a5195e` |
| Synthé Web Audio | `.../src/synth3.js` | `d77176d4f2461706c22a5cdeced23e870336c33c` |
| Interface synthé / instrument / skins | `.../src/ui5.js` | `b11dcd8003e214716ae0fbd4bd675b9413f71295` |
| Audio historique V2 | `.../src/audio.js` | `dcf9c83aa0fd4acda09ae51a7a2c8661b5a159fc` |
| Décisions et essais dev.3 | `.../docs/26-V3-DEV3-SON-INSTRUMENT-SKINS.md` | `a44f3943d44684880c3d5557672ce929e23a125a` |

Les deux index HTML ont le **même blob Git** : il s'agit du même contenu, pas de deux implémentations divergentes. Les sources modulaires `synth3.js` et `ui5.js` sont conservées dans le paquet dev.3.

## 3. Ce qui existe déjà dans dev.3

### 3.1 Moteur sonore

`src/synth3.js` expose `GTS3.synth.create(ac, options)`. Le module n'a pas de dépendance au DOM et accepte un `AudioContext` ou un `OfflineAudioContext`.

La mention « synthèse pure » signifie ici qu'il n'y a pas d'échantillons audio chargés pour construire les voix : les sons sont générés par synthèse Web Audio. Cela ne signifie pas que le moteur est déjà un DSP natif indépendant de Web Audio.

Voix recensées :

- **Kick** ;
- **Clap** ;
- **Hat** fermé/ouvert avec choke ;
- **Perc** avec FM ;
- **Acid** monophonique, avec accent, slide/legato et traitement de filtre ;
- **Lead** polyphonique (8 voix), supersaw + sub, ADSR et chorus.

Ces six voix décrivent strictement ce qui existe dans le moteur dev.3 consulté. Elles ne constituent pas le périmètre final du GTS Synth. Le socle comporte **au minimum huit rôles instrumentaux** : les six voix dev.3, auxquelles s'ajoutent une **BASS** indépendante et un **POLY SYNTH** indépendant. Ces deux moteurs sont à concevoir et intégrer ; ils ne sont pas présents dans le moteur dev.3 inventorié. **Huit est un minimum de départ, jamais une limite du nombre de pistes.** Le nombre de pistes/instances doit être extensible et l'utilisateur doit pouvoir dupliquer une piste puis changer librement son instrument et ses réglages.

- **BASS** : instrument de basse/fondation fréquentielle et rythmique. Il ne doit pas être confondu avec la bassline Acid, ni être réduit à une ligne mélodique ou à un pattern unique. Il doit pouvoir servir des fonctions de sub, basse tenue, pulsation, contretemps, syncopes ou autres comportements dictés par la musique. Le comportement musical relève du CORE/HI-GTS ; la production du timbre et le traitement relèvent du SYNTH.
- **POLY SYNTH** : instrument polyphonique généraliste, distinct du Lead dev.3 (supersaw + sub). Il doit couvrir des accords, nappes, stabs et textures polyphoniques avec ses propres paramètres, enveloppes, filtre et modulation. La polyphonie effective et l'architecture oscillateurs/voix seront décidées et mesurées pendant la conception, sans copier simplement le Lead existant.

### 3.2 Paramètres déjà définis

Un schéma unique `SCHEMA` alimente les contrôles, les valeurs par défaut, le mapping CC et les presets.

| Groupe | Contrôles actuellement présents |
|---|---|
| Kick | accord, punch, decay, click, drive |
| Clap | timbre, decay |
| Hat | timbre, fermeture, ouverture |
| Perc | accord, decay, FM |
| Acid | cutoff, résonance, env mod, decay d'enveloppe, onde, slide, drive, accent, modulation |
| Lead | cutoff, résonance, env mod, attaque, decay, sustain, release, detune, sub, chorus, modulation |
| FX | division du delay en pas, feedback, tonalité du delay, retour delay, retour reverb |
| Master | volume, saturation, glue/compression |

Les six groupes instrumentaux possèdent déjà dans le graphe audio leur propre niveau, pan et envoi vers delay/reverb.

### 3.3 FX et chaîne audio déjà présents

Le graphe de dev.3 comprend :

- un delay ping-pong filtré ;
- une réverbération par convolution avec IR synthétique déterministe ;
- des envois delay/reverb par groupe ;
- une chaîne master avec saturation, filtre passe-haut à 20 Hz, compresseur, volume, limiteur et écrêtage doux.

Il existe donc déjà une base de routage et de traitements à exposer et à améliorer. Il ne faut pas repartir de zéro ni confondre « moteur de mixage audio existant » et « console de mixage complète déjà disponible dans l'interface ».

### 3.4 Interface existante

`ui5.js` fournit :

- les onglets Kick, Clap, Hat, Perc, Acid, Lead, FX et Master ;
- des contrôles rotatifs utilisables à la souris, au tactile, à la molette et au clavier ;
- un réglage fin avec Maj ;
- le double-clic pour revenir à la valeur par défaut ;
- des pads de test pour entendre chaque famille de voix ;
- l'import/export JSON de presets de synthé ;
- un mode Instrument recevant du MIDI depuis un DAW ;
- un mapping des canaux MIDI vers Acid, Lead ou batterie ;
- Note On/Off, vélocité, accent, pitch bend, mod wheel, CC et fonction Learn ;
- une option de prise de contrôle qui fait taire la voix interne du séquenceur sur les pistes pilotées par l'entrée MIDI, sans supprimer les sorties MIDI du séquenceur.

Les six skins modifient les variables visuelles et quelques détails d'interface. Ils ne sont pas des presets sonores.

### 3.5 Persistance actuelle

Le skin, le choix du moteur, les paramètres du synthé et la configuration Instrument sont stockés dans `localStorage`. Les presets de synthé peuvent être exportés/importés en JSON.

Le format de projet musical V2/V3 n'est pas modifié par ces réglages. Toute future sauvegarde de l'état sonore dans un projet devra être versionnée et explicitement décidée : un projet doit pouvoir retrouver son son, mais les préférences d'interface (skin, dimensions, disposition) ne doivent pas être confondues avec le contenu musical.

## 4. État de validation — limites à respecter

Le document dev.3 rapporte des tests en rendu hors-ligne et dans Chromium headless : contrôles de fréquence, enveloppes, hauteur, glide, polyphonie, crête, mapping CC, pitch bend, comportement des commandes pendant une note, diagnostic et charge audio simulée/mesurée dans cet environnement.

La dernière partie de `docs/26-V3-DEV3-SON-INSTRUMENT-SKINS.md` rapporte notamment 45 assertions synthé, 52 assertions navigateur et 5/5 mutants manuels tués après les correctifs décrits.

**Ces chiffres sont rapportés par le document source ; ils n'ont pas été réexécutés dans cette mission.**

Le statut explicite reste :

- rendu et mesures hors-ligne : rapportés ;
- comportement de certains contrôles en cours de note : rapporté comme testé ;
- qualité sonore : **pas évaluée par écoute** ;
- essai d'écoute sur la machine de Nano : à faire ;
- DAW réel / loopMIDI / Ableton : non validé dans ce document ;
- machines et matériel MIDI/audio réel : non validés ici ;
- performances en session longue, compatibilité multi-navigateurs et robustesse en conditions réelles : à vérifier.

Aucun vocabulaire du type « son professionnel », « faible latence garantie » ou « prêt pour plugin » ne doit être utilisé avant les validations correspondantes.

## 5. Architecture cible proposée

Séparer cinq responsabilités, même si les premières étapes restent dans le code JavaScript existant :

1. **Parameter Contract** — identifiants stables, valeurs, plages, unités, courbes, lissage, défauts, mapping MIDI/CC et automatisation.
2. **Voices / Instruments** — génération sonore spécifique à chaque famille (drums, Acid, Lead, puis éventuelles nouvelles voix).
3. **Mixer** — strips, niveaux, panoramiques, mute/solo, mesures, bus et routage des envois.
4. **FX** — effets d'insert, effets partagés en send/return et traitement master.
5. **Audio Backend** — adaptation au moteur hôte (aujourd'hui Web Audio).

Le synthé reçoit les événements musicaux finalisés du CORE (et, le cas échéant, les événements transformés par GHI). Il ne lit pas directement l'état interne mutable du générateur, ne décide pas du style et ne réécrit pas les événements MIDI.

Le mode Instrument MIDI externe est une autre entrée vers les voix du synthé ; il ne doit pas créer un deuxième chemin audio caché ni modifier le moteur musical. Le modèle doit distinguer trois notions : **rôle instrumental de base** (les huit familles initiales), **type de voix/instrument** (par exemple Acid, Closed Hat, Crash ou Poly Synth) et **piste/instance** (une occurrence indépendante dans le projet). Il peut donc exister plusieurs pistes Acid, plusieurs hats ou plusieurs pistes Poly Synth simultanément.

### Compatibilité des moteurs

- Conserver **Simple (V2)** comme chemin de référence historique.
- Conserver **GTS Synth** comme moteur sélectionnable.
- Le sélecteur ne doit pas changer le pattern, les événements MIDI exportés, le transport ou les décisions de GHI.
- Les deux moteurs doivent recevoir le même flux d'événements lorsqu'on compare leur rendu.
- La migration du moteur interne ne doit pas forcer une réécriture du CORE ou de GHI.

### Attention au futur plugin

Le moteur dev.3 est construit avec des nœuds Web Audio. Il est sans DOM, ce qui facilite son test et son isolation, mais cela ne le rend pas directement réutilisable comme code DSP natif VST3/CLAP.

La direction à préserver est donc :

- garder un contrat de paramètres indépendant de l'interface ;
- isoler les décisions DSP autant que le permet l'étape Web actuelle ;
- ne pas lier le moteur sonore au DOM, au skin ou aux composants UI ;
- prévoir un adaptateur Web Audio maintenant ;
- définir plus tard un backend DSP natif ou une implémentation DSP partagée, après sélection technique et tests.

Un wrapper de plugin autour du graphe Web Audio ne constitue pas à lui seul une solution native satisfaisante.

### 5.1 Pistes extensibles, duplication et bibliothèque d'instruments

Les huit rôles initiaux constituent un minimum fonctionnel, pas un nombre fixe de pistes. Le projet doit utiliser une collection de pistes dynamique : l'utilisateur peut ajouter, supprimer, réordonner et **dupliquer** une piste autant que les ressources disponibles le permettent. Ne pas coder le séquenceur, le mixer, les presets ou la modulation autour d'un tableau de longueur fixe égale à huit.

La duplication crée une nouvelle instance indépendante. Elle peut reprendre au départ le pattern, les notes/événements, le type d'instrument, les paramètres, preset, routes de modulation, assignations MIDI, automation, niveau, pan, sends et effets de la piste source ; l'utilisateur peut ensuite modifier chacun de ces éléments sans modifier l'original. Les IDs de piste, identifiants de voix actives et états internes audio doivent être uniques. Une modification de preset, de LFO ou de paramètre sur la copie ne doit pas affecter la piste source.

L'utilisateur doit pouvoir changer le type d'instrument d'une piste dupliquée sans perdre par défaut ses données musicales : proposer une conversion explicite lorsque certains événements ou paramètres ne sont pas compatibles, plutôt qu'une destruction silencieuse. Les pistes du même type doivent pouvoir jouer simultanément, avec des moteurs/états indépendants ou des instances correctement isolées.

Exemples d'usage à valider : deux pistes Acid distinctes dont les basslines se répondent ; deux pistes de hats de timbres différents qui frappent ensemble ; une cymbale déclenchée en même temps que plusieurs hats ; plusieurs couches de basse et plusieurs synthés polyphoniques dans un même arrangement.

### 5.2 Bibliothèque de percussions et voix supplémentaires

La voix HAT de dev.3 — hat fermé/ouvert avec choke — est une base technique, pas une bibliothèque de batterie complète. Le GTS Synth doit proposer une palette instrumentale nettement plus large, avec des voix sélectionnables et duplicables indépendamment, notamment :

- **Hi-hats / charleys** : fermé, ouvert, pédale, semi-ouvert et variantes de timbre/décroissance ; choke cohérent entre les variantes d'un même ensemble lorsque configuré.
- **Cymbales** : crash, ride, splash, china et autres variantes à étudier.
- **Toms** : graves, médiums et aigus, accordables et avec enveloppes distinctes.
- **Cloches** : cowbell et autres sons métalliques/inharmoniques.
- **Autres percussions** : rim/woodblock, shaker, tambourin et variantes à examiner selon les besoins et l'écoute.

Il ne s'agit pas de transformer chaque son en piste obligatoire du socle : ce sont des types de voix disponibles dans la bibliothèque, qu'on peut affecter à une piste, dupliquer, empiler ou remplacer. La piste HAT de base reste disponible ; une piste Cymbal, Tom ou Bell peut coexister avec elle et jouer au même instant. Chaque voix déclare son propre contrat de paramètres, déclenchement, enveloppe, choke éventuel et destinations de modulation. Cette liste est un périmètre de conception, pas une déclaration que ces sons sont déjà implémentés.

### 5.3 Profils de drum machine et choix de drumkit

Le GTS Synth doit permettre de choisir un **profil de drumkit** ou une **famille de synthèse de batterie**, puis de remplacer individuellement chaque voix. Un profil de kit est d'abord une configuration sonore : il ne doit pas imposer le pattern, le groove, le style de génération ou l'arrangement. Ces responsabilités restent dans CORE/HI-GTS.

Prévoir plusieurs familles de profils, inspirées de références connues mais avec des sons originaux et des paramètres librement modifiables :

| Profil de départ | Architecture / caractère à explorer |
|---|---|
| **TR-707-inspired** | Batterie numérique à sons échantillonnés : attaques nettes, transitoires et caractère digital ; prévoir édition et remplacement des samples. |
| **TR-808-inspired** | Kit à synthèse analogique : kick à enveloppe de hauteur/decay, snare/clap et sons métalliques synthétisés, réglages continus et comportement organique. |
| **TR-909-inspired** | Kit hybride : voix de grosse caisse et percussions synthétisées, avec une approche distincte pour les hats/cymbales échantillonnés ou modélisés. |
| **Analog Rytm-inspired** | Architecture par voix avec plusieurs « machines »/algorithmes de percussion sélectionnables, couche sample facultative, overdrive, filtre multimode et modulations par voix. |
| **Vermona DRM1-inspired** | Huit canaux sonores spécialisés et indépendants comme source d'inspiration : kick, deux voix Drum, Multi, Snare, deux HiHats et Clap. Les voix Drum/Multi doivent pouvoir produire aussi toms, cloches, bois et percussions métalliques. |
| **Custom / Hybrid** | Mélange libre de voix analog-style, numériques/sample et hybrides, avec remplacement de chaque instrument sans changer tout le kit. |

Ces références n'ont pas la même architecture : la TR-808 est une référence de synthèse analogique, la TR-909 associe des voix analogiques et des éléments de cymbales/charleys numériques, et la TR-707 relève d'une approche numérique à échantillons. Le modèle de kit doit donc autoriser plusieurs moteurs sonores, pas appliquer un unique synthétiseur à toutes les voix. L'Analog Rytm illustre l'intérêt d'une machine choisie par voix et d'une chaîne de traitement commune ; le DRM1 illustre l'intérêt de canaux analogiques spécialisés et indépendants.

**Spécification d'architecture complémentaire :** [GTS-DRUMKIT-ENGINE-ARCHITECTURE-V0.md](GTS-DRUMKIT-ENGINE-ARCHITECTURE-V0.md). Elle formalise la combinaison des principes Analog Rytm (voix hybrides, Machines compatibles, sample layers et traitements/modulations par voix) et Vermona DRM1 (familles spécialisées, canaux indépendants), le registre de moteurs et les critères de validation.

### Modèle de kit et compatibilité

Un profil de drumkit doit pouvoir enregistrer :
- la liste et l'ordre des voix proposées ;
- le type de moteur par voix : synthèse analog-style, synthèse numérique/FM, sample ou hybride ;
- le preset sonore et les paramètres de chaque voix ;
- la référence aux samples utilisés (embarqués, importés par l'utilisateur ou sous licence) ;
- les enveloppes, filtres, saturation/drive et effets ;
- les groupes de choke (par exemple charleys fermé/ouvert) ;
- les réglages de niveau, pan et sends initiaux.

Chacune de ces voix reste sélectionnable, duplicable et remplaçable sur une piste indépendante. Un profil peut créer un ensemble de pistes en une opération, mais il ne doit pas fixer un nombre maximal de pistes : l'utilisateur peut ajouter plusieurs hats, cymbales, toms, cloches ou couches de kick et de snare.

Le navigateur de kits doit proposer des profils complets, des presets par voix et un mode de construction libre. Changer de kit doit laisser le pattern intact ; seules les associations d'instruments et leurs réglages sonores changent, avec confirmation/conversion explicite si une voix n'existe pas dans le nouveau profil.

**Garde-fou de provenance :** « inspired » signifie une famille sonore et une architecture de contrôle de référence, pas une émulation circuit-par-circuit certifiée. Ne pas copier des samples propriétaires. Les samples doivent être originaux, fournis par l'utilisateur ou sous licence compatible ; les profils synthétiques doivent produire leurs sons par le moteur GTS Synth.

## 6. Mixer — proposition fonctionnelle

Le mixer V1 doit afficher au minimum les **huit rôles instrumentaux de base** (six voix dev.3 + BASS + POLY SYNTH), puis autant de strips que de pistes/instances ajoutées ou dupliquées. Huit n'est pas une limite d'interface ni de routage ; le mixer doit suivre la collection dynamique du projet.

### Mixer V1 — première console utile

Chaque strip doit proposer au minimum :

- nom et couleur de la couche ;
- fader de niveau avec valeur en dB ;
- pan ;
- mute et solo ;
- peak meter et mesure RMS ;
- peak hold et indication de clipping ;
- envoi vers les bus FX partagés ;
- accès aux contrôles de l'instrument de cette couche.

Vue master :

- niveau de sortie peak/RMS ;
- indication de clipping ;
- volume master ;
- accès au traitement master ;
- contrôle des retours FX.

Première disposition candidate :

`KICK | CLAP | HAT | PERC | ACID | LEAD | BASS | POLY SYNTH | ...pistes dupliquées / voix additionnelles... | DELAY RETURN | REVERB RETURN | MASTER`

Cette disposition est une première vue, pas une limite de l'architecture. Les futures couches indépendantes (par exemple plusieurs fonctions de basse, sub, bassline ou synthés polyphoniques supplémentaires) devront pouvoir obtenir leurs propres canaux sans imposer une piste unique appelée « Bass ».

### Routage

- Un canal logique par instrument/couche active.
- Bus FX partagés avec send/return.
- Inserts par canal dans une étape suivante.
- Bus de groupe possibles (par exemple drums) lorsque le besoin est validé.
- Le traitement master reste après la somme des canaux et retours.
- Les niveaux internes doivent conserver une marge suffisante avant saturation/compresseur/limiteur.

Le mixer ne doit pas imposer un sidechain ou une compression automatique à toutes les couches. Ces relations sont configurables et doivent être explicables.

## 7. FX — développement progressif

### Étape FX-A : exposer et fiabiliser ce qui existe

Priorité :

- delay : division musicale, feedback, tonalité, retour ;
- reverb : retour ;
- envoi delay/reverb par canal ;
- saturation et glue master ;
- paramètres de filtre/drive/chorus propres aux voix Acid et Lead.

Critère : chaque commande doit avoir un effet mesurable sur le nœud ou le signal concerné **et un effet audible vérifié en écoute**, y compris quand elle est tournée pendant la lecture. Les anciens défauts de contrôles inaudibles ne doivent pas être réintroduits.

### Étape FX-B : insert FX par canal

Après validation de FX-A et du mixer :

- filtre multimode (LP/BP/HP) ;
- EQ ;
- drive/saturation/distorsion ;
- compresseur ;
- ordre des inserts et bypass individuel.

Ne pas implémenter tous ces effets en une seule livraison : chaque effet doit avoir son contrat, son test de paramètres et un test d'écoute.

### Étape FX-C : modulation et effets de mouvement

À examiner ensuite selon l'intérêt musical et le budget CPU :

- chorus utilisable au-delà du Lead ;
- flanger / phaser ;
- LFO et enveloppe de modulation ;
- matrice de modulation ;
- synchronisation temporelle des effets et automatisation.

L'ordre final dépendra des besoins réels de jeu et d'écoute, pas de la taille d'une liste de fonctionnalités.

## 8. Contrôles, automatisation et presets

Améliorations de l'interface à planifier :

- conserver les potards existants, mais ajouter une alternative fader/champ numérique ;
- afficher clairement unité, plage, valeur et état actif ;
- fournir aide contextuelle et retour visuel ;
- smoothing explicite des paramètres audio ;
- éviter les sauts ou clics lorsque le contrôle bouge pendant une note ;
- distinguer valeur courante, valeur de preset et valeur par défaut ;
- mapping MIDI/CC personnalisable avec Learn et contrôle des conflits ;
- prévoir l'automatisation DAW de paramètres stables ;
- garder les IDs de paramètres indépendants du texte traduit et des skins.

Presets à distinguer :

1. **Preset instrument** : un son Kick, Acid, Lead, etc.
2. **Preset FX** : un traitement ou un ensemble d'effets.
3. **Snapshot mixer** : niveaux, pan, mute/solo, sends et routage.
4. **Snapshot sonore global** : état complet de l'instrument, du mixer et des FX.
5. **Skin** : apparence visuelle uniquement.

Les formats JSON existants doivent rester importables. Toute modification du format de preset doit porter une version et une migration testée.

## 9. Plan d'exécution par étapes

| Phase | Livrable | Conditions de sortie |
|---|---|---|
| **0 — Réactivation / baseline** | Réintégrer les sources dev.3 comme référence de travail isolée ; vérifier build, paramètres, presets, moteur Simple et moteur GTS Synth ; préparer un rendu A/B et un protocole d'écoute | Sources exactes identifiées ; tests reproduits sur SHA précis ; premier retour d'écoute Nano consigné |
| **1 — Contrats, huit voix et contrôles** | Stabiliser les IDs, le registre des voix et les paramètres ; conserver les six voix dev.3 et concevoir/intégrer BASS et POLY SYNTH comme deux instruments distincts ; améliorer l'ergonomie du panneau | Huit voix enregistrées et adressables ; BASS et POLY SYNTH disposent chacune d'un prototype sonore pilotable ; preset import/export stable |
| **2 — FX-A** | Exposer et tester les FX déjà existants, leurs sends et leurs retours | Tests de graphe, tests de changement en cours de lecture et écoute validés |
| **3 — Mixer V1** | Console dynamique avec les huit rôles de base et toutes les pistes/instances ajoutées ou dupliquées ; retours FX, master, mute/solo, niveaux, pan et mètres | Aucune limite codée à huit ; chaque strip agit sur sa propre instance ; mute/solo/levels/pan/sends validés en simultané ; CPU et niveaux contrôlés |
| **4 — FX-B / bibliothèque et canaux extensibles** | Inserts, ordre/bypass, bibliothèque de percussions élargie (hi-hats/charleys, cymbales, toms, cloches et autres percussions), instruments additionnels et duplication de pistes | Routage déterministe, copies indépendantes, stabilité audio, presets et tests de charge |
| **5 — Extension après le socle huit pistes** | Ajouter d'autres voix/couches indépendantes si les besoins musicaux le justifient (sub additionnel, autres familles de basses, basslines distinctes, synthés supplémentaires) | Les huit pistes de base restent distinctes ; extension sans topologie fixe ni confusion BASSE/BASSLINE |
| **6 — Préparation standalone/plugin** | Définir et tester la frontière DSP/backend, paramètres automatisables, état save/restore | Backend cible et framework choisis ; prototype reproductible ; tests hôte/standalone |

La phase 0 ne signifie pas copier aveuglément tout dev.3 dans le futur produit. Elle consiste à retrouver la référence, reproduire son état et rendre son comportement observable avant d'y ajouter des fonctions.

## 10. Stratégie de tests et de validation

Séparer systématiquement :

- tests du schéma de paramètres et de ses bornes ;
- tests unitaires des voix ;
- tests du graphe mixer / FX ;
- tests d'effet d'un paramètre modifié pendant une note ou un pattern ;
- tests de crête, headroom, clipping, continuité et stabilité ;
- tests de charge CPU, latence, retard d'ordonnancement et coupures ;
- tests browser réel (pas uniquement headless) ;
- tests d'écoute A/B entre Simple V2 et GTS Synth ;
- tests DAW réel avec entrée MIDI ;
- tests des machines et interfaces physiques lorsque prévu.

### Première séance d'écoute à préparer

Rendre un même matériau musical avec :

1. Simple (V2) ;
2. GTS Synth avec paramètres par défaut ;
3. GTS Synth avec un preset Acid ;
4. GTS Synth avec un preset Lead ;
5. pattern dense avec les huit rôles de base simultanés ;
6. plusieurs instances dupliquées du même instrument jouant simultanément (deux Acid, deux hats, etc.) ;
7. combinaisons de hats, cymbales, toms et cloches jouant ensemble ;
8. pattern avec plusieurs effets et mouvements de contrôles en lecture.

Comparer niveau perçu, transitoires, grave, définition, fatigue, distorsion, bruit/grésillement, espace et stabilité. Garder les rendus et les réglages exacts. L'écoute décide de la qualité ; les métriques aident à comprendre les différences.

## 11. Décisions à prendre avec Nano avant les phases de réalisation

1. **Identité visuelle :** confirmer la conservation des six skins dev.3 comme base, et décider si de nouvelles variantes sont nécessaires. Proposition : ne pas redessiner Atelier, Free Party, Darkpsy, Industriel, Labo et LCD avant la première écoute.
2. **Mixer :** démarrer avec les huit strips instrumentaux (six dev.3 + BASS + POLY SYNTH), avec retours FX et master ; conserver un modèle extensible. Proposition : oui.
3. **FX :** d'abord exposer/fiabiliser delay, reverb, sends et master existants ; ajouter les inserts ensuite. Proposition : oui.
4. **Sauvegarde sonore :** garder les préférences UI locales ; décider si le projet doit embarquer un snapshot sonore versionné ou référencer un preset externe. Proposition : rendre le snapshot global possible, sans le rendre obligatoire dans les premiers tests.
5. **Huit pistes de base :** confirmer la conception sonore détaillée de BASS et POLY SYNTH pendant l'implémentation, mais leur présence comme deux pistes distinctes est actée dans le périmètre cible. Ne pas confondre BASS avec la bassline Acid et ne pas assimiler POLY SYNTH au Lead supersaw dev.3.
6. **Plugin :** continuer à concevoir l'instrument HTML/Web Audio comme première étape, mais ne revendiquer ni VST3 ni DSP natif avant une architecture backend adaptée.

### Moteurs sonores tonals — BASS, basslines, POLY SYNTH et LEAD

Le développement des instruments tonals est un axe central du produit, au même niveau que les drumkits. La distinction BASSE ≠ BASSLINE ≠ ACID doit être conservée ; POLY SYNTH doit être indépendant du Lead supersaw dev.3. Voir [GTS-TONAL-SYNTH-ENGINE-ARCHITECTURE-V0.md](GTS-TONAL-SYNTH-ENGINE-ARCHITECTURE-V0.md) pour les familles de Machines BASS, le véritable moteur polyphonique, les Machines LEAD, la richesse harmonique, l'accordage et les critères d'écoute/validation.

### Console, bus, routing, effets et mastering

La console est spécifiée séparément dans [GTS-MIXER-ROUTING-FX-MASTER-ARCHITECTURE-V0.md](GTS-MIXER-ROUTING-FX-MASTER-ARCHITECTURE-V0.md). Elle couvre les channel strips dynamiques par instance, groupes/VCA, bus et sous-groupes, retours FX, inserts, sidechain, matrice de routage audio, chaîne master, mesures et étape de mastering. Elle distingue explicitement la matrice de routage audio de la Mod Matrix.

## 12. Garde-fous

- Ne pas modifier le moteur Simple V2 pour faire progresser GTS Synth.
- Ne pas coupler skins et presets sonores.
- Ne pas faire dépendre le son du genre sélectionné sans choix explicite de l'utilisateur.
- Ne pas modifier les événements musicaux pour compenser une limite de synthèse.
- Ne pas faire dépendre le moteur de son de GHI ; GHI reste un filtre musical optionnel en amont.
- Ne pas confondre les six voix actuellement présentes dans dev.3 avec le socle de huit rôles instrumentaux (KICK, CLAP, HAT, PERC, ACID, LEAD, BASS, POLY SYNTH) ; le nombre réel de pistes et d'instances doit pouvoir dépasser huit.
- Ne pas traiter une mesure hors-ligne comme une validation d'écoute.
- Ne pas traiter Web Audio comme un DSP natif prêt pour VST3/CLAP.
- Toute modification doit être livrée sur une branche dédiée, avec SHA, diff, tests, environnement, écoute réellement faite et limites.
- Aucune fusion n'est implicite : la décision finale appartient à Nano.

---

**Proposition de priorité immédiate :** démarrer par la phase 0 en préservant le module dev.3 exact, puis faire une première écoute comparée avant de choisir les premières améliorations de paramètres et d'effets.
