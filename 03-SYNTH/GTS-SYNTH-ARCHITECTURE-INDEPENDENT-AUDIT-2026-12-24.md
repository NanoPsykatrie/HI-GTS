# HI-GTS — audit architectural indépendant de la PR #16

**Date :** 2026-12-24  
**Nature :** revue documentaire statique, indépendante, sans modification du runtime.  
**Statut :** rapport de conception — propositions et risques à arbitrer, pas validation d'implémentation.

## 0. Périmètre et traçabilité

Audit de la PR #16 : [GTS Synth — 8+ rôles, pistes duplicables et drumkits sélectionnables](https://github.com/NanoPsykatrie/HI-GTS/pull/16).

- Dépôt : `NanoPsykatrie/HI-GTS`
- Branche examinée : `design/gts-synth-instrument-roadmap-2026-12-24`
- HEAD examiné : `9fd7904053f7bdf3dc07f1c66f7221fa1b90f7e5`
- Base annoncée dans la PR : `main` @ `69ef215d1bc72fcda668857e08f9f26c2cfe8047`
- État observé : PR ouverte, draft, non fusionnée, 7 fichiers modifiés, documentation seulement.
- Revue de fichiers : les sept fichiers annoncés par la PR, avec lecture détaillée des spécifications Instrument/Roadmap, Drumkit, Tonal, Modulation, Mixer et du plan de références.
- Aucun test logiciel, rendu audio, benchmark, essai DAW, écoute ou test matériel n'a été exécuté dans cet audit.

Ce rapport est une revue de cohérence et de contrats. Il ne prétend pas prouver que les comportements décrits sont déjà codés.

## 1. Verdict exécutif

**Verdict : BONNE DIRECTION PRODUIT, MAIS ARCHITECTURE PAS ENCORE ASSEZ SPÉCIFIÉE POUR LANCER L'IMPLÉMENTATION TRANSVERSALE.**

La PR établit plusieurs décisions importantes et cohérentes :
- séparation CORE/GHI/SYNTH/MIXER/PLUGIN ;
- huit rôles de départ, sans plafond de huit pistes ;
- séparation BASS / BASSLINE / ACID ;
- POLY SYNTH distinct du Lead supersaw dev.3 ;
- profils de kits sonores indépendants des patterns/grooves ;
- instances duplicables et indépendantes ;
- distinction entre matrice de routage audio et Mod Matrix ;
- reconnaissance explicite que Web Audio n'est pas un DSP natif prêt pour VST3/CLAP ;
- limites de preuve et validation par écoute clairement mentionnées.

Le principal défaut n'est pas un désaccord sur la vision. C'est l'absence de quelques **contrats transversaux canoniques**. Les documents utilisent correctement les mots « piste », « instance », « voix », « canal », « source », « destination », « automation » et « modulation », mais ne définissent pas encore toutes leurs identités, portées, durées de vie et règles de résolution.

Si ces contrats ne sont pas définis avant le code, les risques majeurs sont :
1. état partagé involontairement entre deux pistes dupliquées ;
2. confusion entre une voix instrumentale (kick/hat) et une voix de note polyphonique ;
3. routage MIDI qui plafonne implicitement à 16 cibles ou ne sait pas adresser des instances ;
4. conflits non déterministes entre preset, automation, CC et modulation ;
5. graphe audio impossible à modifier proprement en temps réel ou à porter vers un plugin natif ;
6. sauvegardes qui restaurent les paramètres mais pas l'état nécessaire à retrouver le son et le routage ;
7. coûts CPU et latence inconnus à mesure que pistes, voix, bus, effets et modulations s'accumulent.

**Recommandation :** garder la PR #16 en draft. Avant l'implémentation B/C/D, produire un document de contrats d'architecture V0.1 qui résout les points P0 ci-dessous. La restauration isolée de la référence dev.3 peut avancer séparément, sans prétendre qu'elle valide déjà la nouvelle architecture.

## 2. Points solides à conserver

### 2.1 Frontières fonctionnelles
Le SYNTH reçoit des événements musicaux finalisés ; il ne choisit pas les styles, ne réécrit pas les événements et ne lit pas directement l'état mutable du CORE. GHI reste optionnel et en amont. Le MIXER traite l'audio, sans décider des relations musicales. Cette frontière est saine.

### 2.2 Kit sonore ≠ groove
Le profil de drumkit initialise des voix, moteurs, presets, couches, choke groups et réglages sonores. Il ne doit pas modifier pattern, placement, accent, polymétrie, style ou arrangement. C'est une séparation essentielle à préserver.

### 2.3 Extensibilité
Les huit rôles sont un socle, pas une constante de tableau. La duplication doit créer de nouveaux IDs et des états indépendants. Les documents le disent explicitement ; les tests doivent le rendre vérifiable.

### 2.4 Modulation réelle, pas cosmétique
Le principe « ne déclarer modulable que ce que le DSP applique réellement » est correct. La valeur de base doit rester distincte de la valeur effective. Les mesures et l'écoute doivent être rapportées séparément.

### 2.5 Réalisme sur le plugin
Le document ne prétend pas qu'un graphe de nœuds Web Audio peut devenir directement un DSP natif. Il faut conserver cette prudence.

## 3. Constats critiques — P0 avant architecture runtime commune

### P0-1 — Modèle d'objets : « piste », « instance » et « voix » doivent être désambiguïsés

**Documents concernés :**
- `GTS-SYNTH-INSTRUMENT-ROADMAP-V0.md`, §5 et §5.1 ;
- `GTS-SYNTH-MODULATION-AND-DAW-INSTRUMENT-V1.md`, §3.4 et §4 ;
- `GTS-DRUMKIT-ENGINE-ARCHITECTURE-V0.md`, §3–4 ;
- `GTS-MIXER-ROUTING-FX-MASTER-ARCHITECTURE-V0.md`, §2–3.

Le terme « voix » désigne au moins deux choses différentes :
- une voix instrumentale/de percussion sélectionnable (KICK, HAT, Cymbal, Tom, etc.) ;
- une voix DSP momentanément allouée à une note d'un synthétiseur polyphonique (voice allocation/voice stealing).

De même, une piste musicale, une instance de synthétiseur, une entrée MIDI, un canal de mixage et un slot de drumkit ne sont pas nécessairement le même objet.

**Risque :** les matrices, le MIDI, le mixer et la duplication ne sauront pas clairement à quel objet appartient leur état. Un Poly Synth avec 8 notes ne doit pas être interprété comme 8 pistes ; deux instances Poly Synth doivent avoir des états distincts ; un kit peut avoir plusieurs slots de hats et de cymbales.

**Contrat recommandé :** adopter un vocabulaire canonique et le conserver dans tous les documents et futurs schémas :
- `MusicalTrack` : conteneur d'événements musicaux et d'automation de séquenceur ;
- `InstrumentInstance` : instance sonore assignée à une piste (type, moteur/Machine, preset, état et paramètres) ;
- `DrumVoice/InstrumentType` : définition de famille/type disponible dans le registre, pas une instance active ;
- `SynthVoice` : allocation DSP temporaire d'une note dans une instance polyphonique ;
- `MidiInputRoute` : règle d'acheminement d'une entrée MIDI vers une instance ;
- `MixerChannel` : point de traitement/routage audio associé à une source ;
- `MixerNode` / `RoutingEdge` : objets du graphe audio ;
- `KitProfile` : preset de configuration qui instancie/associe des instruments, sans contenir le groove.

Ces noms sont des propositions de contrat, pas une obligation de nommage définitive. L'important est que les concepts soient distincts et reliés explicitement.

**Critère d'acceptation :** un diagramme de données montre sans ambiguïté comment une MusicalTrack produit des événements, comment ceux-ci déclenchent une InstrumentInstance, comment cette instance alloue ses SynthVoice, et comment sa sortie rejoint un MixerChannel.

### P0-2 — MIDI : les 16 canaux ne peuvent pas être l'identité des pistes/instances

**Document concerné :** `GTS-SYNTH-MODULATION-AND-DAW-INSTRUMENT-V1.md`, §3.1–3.3.

La spécification indique que les 16 canaux MIDI sont configurables individuellement et que les pistes/instances sont extensibles. Ces deux exigences ne se déduisent pas l'une de l'autre : MIDI 1.0 fournit 16 canaux par port, pas un canal illimité par instance. Un canal peut aussi être routé vers plusieurs cibles.

**Risque :** un utilisateur ajoute 20 pistes et découvre que le modèle ne sait adresser que 16 cibles, ou que deux pistes partageant un canal se volent les Note Off, CC, pitch bend ou All Notes Off.

**À définir :**
- identifiant de port d'entrée + canal + règle de destination, sans utiliser le canal comme ID de piste ;
- routage un-vers-un, un-vers-plusieurs et plusieurs entrées vers une instance ;
- filtre/mapping des notes pour les drums et compatibilité GM ;
- politique de partage des CC, pitch bend, channel pressure et expression lorsqu'un canal alimente plusieurs instances ;
- comportement lorsque deux instances reçoivent la même note sur le même canal ;
- gestion des notes chevauchantes de même hauteur et appariement Note On/Note Off ;
- suivi des notes actives par source afin que le relâchement d'une entrée ne coupe pas les notes d'une autre ;
- All Notes Off / panic ciblé par port, canal et instance, plus procédure de déconnexion ;
- stratégie ultérieure MPE/polyphonic expression, sans prétendre qu'elle existe dans le MIDI actuel.

**Critère d'acceptation :** tests avec plus de 16 instances logiques, plusieurs instances partageant un canal, deux ports MIDI, notes répétées/chevauchantes et déconnexion en cours de note. Le nombre de canaux MIDI ne doit pas plafonner le nombre de pistes HI-GTS.

### P0-3 — Portée de modulation : instance, note, événement et global doivent devenir des scopes explicites

**Documents concernés :**
- `GTS-SYNTH-MODULATION-AND-DAW-INSTRUMENT-V1.md`, §4.1–4.5 et §5 ;
- `GTS-TONAL-SYNTH-ENGINE-ARCHITECTURE-V0.md`, §7 ;
- `GTS-MIXER-ROUTING-FX-MASTER-ARCHITECTURE-V0.md`, §5.2.

Le texte alterne entre LFO « par piste ou voix », « par piste », « par instance », enveloppe « voix ou événement », sources par note, matrice par instance et matrice globale. Ces scopes ne sont pas interchangeables.

**Modèle recommandé :**
1. **Project/global scope** : macros globales et sources communes ;
2. **Track/instance scope** : LFO libres/synchronisés, macros locales, modulations persistantes de l'instance ;
3. **Note/SynthVoice scope** : vélocité, gate, key tracking, enveloppes déclenchées par note, expression par note lorsqu'elle existe ;
4. **Event scope** : accent, random par pas, locks/automation attachés à un événement, valeur éphémère au déclenchement ;
5. **Mixer/FX scope** : modulation de paramètres explicitement exposés sur un bus, retour ou Master.

Chaque route doit déclarer son scope, son propriétaire, son cycle de vie, sa source et sa destination. Une route de note ne doit pas modifier l'état de base de l'instance. Un LFO par instance ne doit pas être dupliqué accidentellement à chaque note. Les sources one-shot de percussion doivent terminer leur cycle sans dépendre d'un Note Off.

**Critère d'acceptation :** deux notes simultanées d'une même instance Poly Synth peuvent avoir des vélocités/enveloppes distinctes, tandis que le LFO d'instance reste commun ; deux instances du même instrument ont des phases/états indépendants selon leur configuration.

### P0-4 — Résolution des paramètres : base, automation, contrôleurs et modulation doivent avoir une règle déterministe

**Documents concernés :**
- `GTS-SYNTH-MODULATION-AND-DAW-INSTRUMENT-V1.md`, §4.5, §7 et §9 ;
- `GTS-SYNTH-INSTRUMENT-ROADMAP-V0.md`, §5 et §8 ;
- `GTS-TONAL-SYNTH-ENGINE-ARCHITECTURE-V0.md`, §9.

La distinction base/modulation/effective est bonne, mais le modèle ne dit pas encore comment se combinent exactement :
- valeur par défaut ;
- valeur de preset/projet ;
- automation de séquenceur ;
- automation de l'hôte/plugin ;
- MIDI CC direct (écriture de paramètre) ;
- modulation temporaire (offset/ratio) ;
- valeur de sécurité/limitation.

L'addition dans un espace normalisé ne suffit pas pour tous les paramètres : fréquence, temps, gain, fréquence logarithmique, pitch en demi-tons/cents, paramètres discrets et booléens ne partagent pas la même sémantique.

**À définir :**
- métadonnées de paramètre : ID stable, version, unité, domaine physique, courbe/échelle, plage, valeur par défaut, valeur initiale, précision, smoothing, règles de clamp et statut modulable/automatisable ;
- distinction entre commande directe (CC/automation) et source de modulation ;
- ordre/priorité et comportement en cas de deux écritures simultanées ;
- opérations permises par paramètre : addition, multiplication, remplacement, quantification ou aucune ;
- espace de combinaison (linéaire, logarithmique, décibels, temps, pitch, discret) ;
- lissage et interpolation en temps audio, pas seulement à l'interface ;
- traitement des paramètres non continus et des changements de topologie ;
- valeur de base affichée séparément de la valeur effective.

**Proposition de calcul :** `effective = constrain(parameterPolicy(base, automation, directControllers, modulationLayers), safetyBounds)`. La fonction `parameterPolicy` est déclarée par paramètre ou famille de paramètres ; il ne faut pas imposer un unique additionneur universel.

**Critère d'acceptation :** tests de conflit et de priorité pour un même paramètre piloté simultanément par preset, automation, CC et deux sources de modulation, avec résultats déterministes et documentés.

### P0-5 — Contrat DSP/backend : le chemin Web doit pouvoir être remplacé sans réécrire le modèle

**Documents concernés :**
- `GTS-SYNTH-INSTRUMENT-ROADMAP-V0.md`, §5 ;
- `GTS-TONAL-SYNTH-ENGINE-ARCHITECTURE-V0.md`, §5–10 ;
- `GTS-MIXER-ROUTING-FX-MASTER-ARCHITECTURE-V0.md`, §11 ;
- `REFERENCE-STACK-AND-INTEGRATION-PLAN-V1.md`, §3–4.

Le découpage Parameter Contract / Voices / Mixer / FX / Audio Backend est une bonne première frontière. Il manque cependant le contrat d'exécution audio qui permettrait réellement d'implémenter plusieurs backends.

**À définir avant de choisir un framework :**
- interface de rendu par blocs (sample rate, block size, nombre de canaux, format) ;
- événements horodatés à l'échantillon ou au bloc (Note On/Off, CC, paramètres, automation, transport) ;
- séparation du thread audio temps réel et des threads UI/IO ;
- interdiction d'allocation mémoire, verrou bloquant et opérations non déterministes dans le callback audio ;
- création/destruction d'instances et changements de graphe hors du callback, avec échange d'état sûr ;
- gestion de latence des effets et compensation des chemins parallèles ;
- gestion des tails, reset, bypass, mute, suspend/resume et changement de sample rate ;
- interface de sérialisation/désérialisation d'état ;
- contrat de paramètres indépendant de Web Audio et de l'UI.

Le backend Web Audio peut rester un adaptateur de première étape. Le futur plugin doit consommer le même modèle de projet/paramètres/événements via un backend adapté, pas encapsuler les nœuds Web Audio comme si cela constituait un DSP natif.

**Critère d'acceptation :** un prototype de moteur minimal peut être rendu dans un harness offline et dans le backend Web sans dépendance au DOM ; une seconde implémentation backend est possible sans modifier CORE, GHI ou les données musicales.

### P0-6 — Graphe audio : définir la sémantique des routes et la sécurité d'exécution

**Document concerné :** `GTS-MIXER-ROUTING-FX-MASTER-ARCHITECTURE-V0.md`, §2–7 et §11.

Le document distingue correctement Track, Group, Bus, Aux Return, VCA, Master et Output. Il indique que les cycles doivent être refusés sauf module de feedback contrôlé. Il manque les règles de composition du graphe.

**À définir :**
- une sortie principale par source ou plusieurs sorties parallèles autorisées, et dans quel cas ;
- relation entre assignation de groupe, bus de sortie et send auxiliaire ;
- ordre exact des points pre/post : avant/après trim, inserts, fader, pan, mute/solo ;
- comportement des sends en mute/solo et solo-safe ;
- différence entre un bus de sommation, un VCA et un groupe UI ;
- sidechain detector comme flux de contrôle non audible, distinct d'une route audio audible ;
- traitement des canaux mono/stéréo/multicanaux et downmix explicite ;
- détection des cycles sur les routes audibles et traitement dédié des feedback loops ;
- compensation de latence des inserts, bus parallèles et retours ;
- application atomique des changements de graphe pendant la lecture.

**Point important :** le sidechain décrit au §7 est une route de détection/contrôle vers un compresseur/ducking. Il ne doit pas être confondu avec une modulation générique ni avec un bus audio audible. Le système peut réutiliser des signaux, mais les types de liens doivent rester distincts.

**Critère d'acceptation :** tests de graphe valides/invalides, cycle indirect, route parallèle, sidechain sans signal audible, pre/post-fader, mute/solo, mono/stéréo et changement de graphe pendant lecture sans clic ni état partiellement appliqué.

## 4. Points importants — P1 avant un MVP complet

### P1-1 — Duplication : définir copie profonde, ressources partagées et propriété

Les documents demandent une duplication indépendante, mais ne précisent pas ce qui est copié, partagé ou référencé.

Définir explicitement :
- nouvel ID de piste, instance, channel mixer, sources de modulation et routes ;
- duplication des paramètres/presets/automation/routage selon options ;
- ressources immuables partageables (sample asset, wavetable, définition Machine) ;
- états mutables toujours privés (enveloppes actives, phase LFO, note ledger, buffers, paramètres, automation live) ;
- règles pour les IDs des notes/événements et les références externes ;
- comportement lors du remplacement de Machine et des paramètres incompatibles.

**Test :** dupliquer une piste en lecture, changer preset/CC/LFO/send sur la copie, supprimer la source et vérifier que la copie reste valide et indépendante.

### P1-2 — Persistance : modèle de projet et migrations inter-version

Les documents évoquent JSON, presets versionnés, snapshots, mixer, automation et mappings, mais ne définissent pas un schéma de projet sonore complet.

Il faut distinguer :
- preset d'instrument ;
- preset de Machine ;
- preset de kit ;
- snapshot de mixage ;
- snapshot global de l'instrument ;
- état complet de projet ;
- préférences UI/skin.

Définir version du schéma, migrations, valeurs inconnues, paramètres retirés, plugin/moteur manquant, références de samples, assets externes, checksum, chemins relatifs et règles de portabilité. Les préférences de skin ne doivent pas altérer le son ; les données nécessaires à retrouver le son ne doivent pas rester uniquement dans `localStorage`.

### P1-3 — Scheduling et horloge : temps musical vers temps audio

Les documents indiquent que les modulations/automations doivent être programmées à l'avance, ce qui est juste, mais le contrat de temps manque.

Définir une base temporelle unique et les conversions entre :
- ticks/PPQ du CORE ;
- temps musical et tempo ;
- temps audio/frames ;
- timestamps MIDI entrants ;
- événements DAW/plugin ;
- LFO synchronisés et changements de tempo ;
- automation et parameter locks.

Préciser le comportement lors d'un changement de tempo, seek, loop, stop, continue, changement de sample rate et événement arrivé en retard. Le moteur audio ne doit pas dépendre d'un timer UI JavaScript pour le timing musical.

### P1-4 — Voice allocation et sémantique Note On/Off

La spécification tonale mentionne voice allocation, voice stealing, sustain et absence de notes fantômes, mais les règles ne sont pas fixées.

À préciser : priorité de vol, plus ancienne/plus silencieuse/plus relâchée, comportement des notes répétées, sustain, retrigger, legato, mono/duo/poly, note-off retardé, reset des modulations par note, pitch bend partagé ou par note, et nettoyage lors de Stop/Panic. Documenter les limites propres à chaque Machine.

### P1-5 — Budget CPU : nombre de pistes, de voix et de routes

« Pas de plafond arbitraire » est une règle produit, pas une promesse de ressources infinies. La limite doit être mesurée et gérée.

Créer des budgets mesurés par backend : coût par instance, voix polyphonique, LFO, route de modulation, insert, send, bus, convolution et oversampling. Prévoir une dégradation contrôlée (avertissement, qualité réduite, suspension d'instance ou limite explicite) plutôt qu'une rupture audio imprévisible. Les chiffres cibles ne doivent être fixés qu'après benchmark.

### P1-6 — FX : latence, tails, bypass et canaux

La liste d'effets est ambitieuse. Définir pour chaque effet : nombre de canaux, latence, wet/dry, headroom, tail, reset, bypass sans clic, automatisation, modulation autorisée et comportement offline. La convolution reverb et l'oversampling doivent être comptés dans le budget. Prévoir compensation de latence avant de promettre le routage parallèle correctement aligné.

### P1-7 — Mesures audio : métriques et méthodes

Peak/RMS, loudness, true peak, correlation, phase, gain reduction et CPU sont listés, mais la méthode, les fenêtres, le suréchantillonnage et les normes ne sont pas définis.

Chaque mesure doit indiquer sa méthode, son unité, sa fenêtre et sa disponibilité. Ne pas assimiler peak sample à true peak ; ne pas afficher une valeur « n/d » comme zéro. La mesure doit fonctionner par backend ou être explicitement absente.

### P1-8 — Assets et provenance

Les références « inspired » sont correctement délimitées, mais chaque sample, preset, wavetable, IR de reverb et code tiers doit avoir provenance, licence, auteur, version, attribution et droit de redistribution documentés. Le statut de licence globale du dépôt est un bloqueur à l'intégration de code tiers, pas à l'étude documentaire.

## 5. Écarts et contradictions à harmoniser entre documents

1. **« Voix » a plusieurs sens** : voir P0-1. C'est le plus gros risque de vocabulaire et de modèle de données.
2. **MIDI : 16 canaux vs instances illimitées** : ce sont des axes distincts. Clarifier dans le document Instrument.
3. **Modulation par piste / instance / voix** : les documents doivent adopter les scopes canoniques P0-3.
4. **Matrice globale FX/Master** : préciser si elle contient des modulateurs globaux, des routes globales, ou les deux ; définir les identifiants des destinations.
5. **Roadmap vs architecture Mixer** : la roadmap place certains groupes/bus « lorsque le besoin est validé » et les inserts par canal dans une étape suivante ; le document Mixer décrit déjà une console graph-based plus complète. Définir clairement le MVP et la cible finale, sans que le MVP contredise le modèle cible.
6. **Deux priorités de séquencement** : la roadmap produit place la restauration dev.3 puis contrats/voix, FX-A, mixer ; le document Mixer place strips/groupes/bus puis routing puis FX ; le document Modulation place MIDI huit pistes puis contrat de modulation puis matrice. Une seule roadmap de dépendances doit arbitrer cet ordre.
7. **Automation** : automation de séquenceur, CC MIDI, automation DAW et modulation sont décrites séparément, mais les conflits et le temps de résolution restent à définir.
8. **Sauvegarde** : localStorage/presets JSON sont existants, mais le projet sonore versionné global reste une décision. Cette décision doit précéder les snapshots de mixer et de modulation.
9. **Licence** : le plan de références note que la licence HI-GTS n'est pas publiée et demande de la clarifier avant intégration tierce. Ce point doit rester bloquant pour tout copier-coller/import de code ou d'assets.

## 6. Ordre de travail corrigé proposé

Cet ordre réduit les dépendances circulaires et protège le travail déjà fait.

### Phase 0 — Baseline dev.3, isolée et observable
- restaurer la source dev.3 exacte dans une branche de travail ;
- reproduire les tests existants sur un SHA précis ;
- documenter les fonctions réellement disponibles ;
- préparer des rendus de référence et une séance d'écoute ;
- ne pas confondre cette étape avec la nouvelle architecture complète.

### Phase 1 — Contrats fondamentaux (bloquant avant B/C/D)
1. vocabulaire et modèle d'objets/IDs (P0-1) ;
2. contrat de paramètres et résolution des valeurs (P0-4) ;
3. modèle d'événements horodatés / MIDI et routing par instance (P0-2, P1-3) ;
4. scopes de modulation (P0-3) ;
5. interface DSP/backend et thread-safety (P0-5) ;
6. modèle de projet/presets/migrations minimal (P1-2).

### Phase 2 — Premier instrument multi-instance
- préserver les six voix dev.3 ;
- ajouter une instance de BASS et une de POLY SYNTH comme prototypes indépendants ;
- faire fonctionner deux instances du même instrument ;
- vérifier note tracking, duplication et indépendance ;
- ne pas implémenter encore toute la bibliothèque de Machines.

### Phase 3 — Modulation MVP
- sources par instance + sources par note/événement ;
- deux LFO par instance comme cible initiale mesurée ;
- enveloppes one-shot et note ;
- routes paramétrées par le contrat de destination ;
- priorité et smoothing déterministes ;
- test audible sur chaque type de voix effectivement disponible.

### Phase 4 — Mixer/routage MVP
- channel strip par instance ;
- sorties principales et sends/returns ;
- graph validation ;
- sidechain detector séparé ;
- groupes/bus/VCA selon un MVP explicite ;
- sérialisation du graphe et tests de charge.

### Phase 5 — Extension sonore et bibliothèque
- Machines supplémentaires BASS/LEAD/POLY ;
- voix drums, kits et couches ;
- effets et inserts supplémentaires ;
- benchmarks et écoutes A/B.

### Phase 6 — Plugin/standalone
- audit licence et provenance terminé ;
- backend natif ou DSP partagé sélectionné par prototype comparatif ;
- état save/restore et paramètres stables ;
- test réel CLAP/VST3/standalone dans les hôtes cibles.

## 7. Matrice de tests d'acceptation à ajouter

| Domaine | Test minimal reproductible | Résultat attendu |
|---|---|---|
| Identité | 2 instances même type, IDs distincts | aucune collision d'état |
| Duplication | modifier preset/CC/LFO/mix sur copie | source inchangée |
| Polyphonie | accords + notes répétées + sustain + Note Off | pas de note fantôme |
| MIDI | >16 instances, plusieurs ports/canaux | routing indépendant |
| MIDI | notes même pitch chevauchantes | Note Off apparié à la bonne note |
| Takeover | entrée externe sur une instance | seule la cible concernée est silencée côté séquenceur |
| Modulation | 2 notes simultanées + LFO instance | scopes indépendants et vérifiables |
| Paramètres | preset + automation + CC + 2 mod routes | priorité déterministe |
| Kit | changer TR-inspired/custom kit | événements et groove inchangés |
| Choke | hats dans/sans groupe choke | coupure seulement si relation déclarée |
| Mixer | send pre/post, mute/solo, VCA/bus | comportement conforme aux règles |
| Graphe | cycle direct et indirect | refus, sauf feedback node autorisé |
| Sidechain | signal détecteur séparé du bus audible | ducking sans double routage audible |
| Audio | insert à latence + parallèle | alignement/compensation mesuré |
| Persistance | save/load avec assets manquants | migration/avertissement non destructif |
| Performance | stress multi-instance + voix + FX + modulation | budget et dégradation documentés |
| Portabilité | même moteur offline et Web | mêmes événements/paramètres, résultat comparé |

Chaque test doit être relié à un contrat et distinguer : test automatisé, mesure, écoute humaine, validation DAW et validation matériel.

## 8. Décisions demandées à Nano

Aucune décision artistique n'est nécessaire pour accepter ce rapport. Les décisions produit/architecture suivantes sont à confirmer avant l'implémentation :

1. Accepter le vocabulaire canonique proposé (ou en choisir un autre) pour distinguer piste, instance, type d'instrument, voix DSP et channel mixer.
2. Confirmer que MIDI 16 canaux ne doit jamais limiter le nombre de pistes/instances ; le routing vers instance se fait par table de routage explicite.
3. Confirmer les scopes de modulation : global, instance, note/voix DSP, événement, mixer/FX.
4. Choisir la règle de priorité des commandes directes (automation/CC) et des modulations ; proposition : politique explicite par paramètre, jamais addition universelle.
5. Confirmer que le graphe audio sera un modèle indépendant du backend et que le MVP peut avoir moins de fonctions que la cible finale.
6. Confirmer que l'intégration de code/assets tiers reste bloquée tant que la licence HI-GTS et les droits des contributions/assets ne sont pas clarifiés.

## 9. Conclusion

La PR #16 contient une vision cohérente et plusieurs garde-fous très importants. Elle n'est pas encore un cahier de contrats d'implémentation complet. Le prochain travail utile n'est pas d'ajouter plus de moteurs, de presets ou d'effets : c'est de fixer les identités, scopes, règles de paramètres, événements, graphes et états persistants.

**Décision d'audit recommandée : PASS WITH CONDITIONS pour la direction documentaire ; NOT READY pour une implémentation transversale complète avant résolution des P0.**

Aucun changement runtime n'a été fait. Aucun test, rendu, benchmark ou écoute n'est revendiqué par ce rapport.
