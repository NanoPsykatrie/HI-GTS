# 27 — GTS : architecture application autonome + plugins (VST3 / CLAP / AU)

*Document de proposition · état au 18/12/2026 · auteur : Claude (Anthropic) · décideur : Dr. Nano · **rien de ce qui suit n'est implémenté***
*(Version fichier du document « GTS — Architecture application autonome + plugins (VST3 / CLAP / AU) » ouvert dans l'interface.)*

Plateformes de validation prioritaires : **Windows 11 + Ableton Live 12 + application autonome Windows**. macOS, AU et CLAP sont des extensions, pas des conditions du premier objectif.

## 0. Résumé : ce que je recommande

1. **Un noyau musical unique, écrit en C++ sans dépendance** (`gts-core`, sans JUCE, sans DOM) : lecteur/ordonnanceur temps réel + moteur de génération. Le **JavaScript actuel de la V3 reste la référence (l'oracle)** : le C++ doit reproduire ses sorties à l'identique, preuve par tests.
2. **Une seule « coque » pour tout produire : JUCE 8** pour la phase 1 (application autonome Windows + VST3 depuis le même projet). Le noyau n'étant pas lié à JUCE, on pourra changer de coque (par ex. CLAP + `clap-wrapper`, MIT) sans toucher au moteur.
3. **Le plugin ne tient pas d'horloge : sa position musicale est une fonction pure de la position fournie par l'hôte** (ppq). Cela rend transport, boucles, changements de tempo et de mesure fiables, et **supprime par construction** les limites MIDI n° 1, 2 et 6 de la V3 (SPP, Continue, décalage de grille) **pour le plugin** (elles restent à traiter dans l'application autonome).
4. **Avant d'écrire le moindre moteur : un plugin de sonde** (30 à 50 lignes de logique, aucune musique) à tester dans Live 12 pour **mesurer** ce que Live fait réellement (MIDI sortant, canaux, position, changements de mesure). Plusieurs points ci-dessous sont des **hypothèses** tant que cette sonde n'a pas tourné.
5. **Interface en couches séparées** : l'interface (HTML/CSS/JS dans une WebView2) ne parle au moteur que par une **API de commandes versionnée** ; les skins sont des paquets de thèmes sans logique.
6. **La V3 actuelle n'est jamais modifiée** : dev.2 reste gelée et auditée ; le travail se fait en parallèle, protégé par des **vecteurs de test générés par le JavaScript** et par le contrat de format de projet JSON existant.

## 1. Légende des niveaux de preuve

| Mot | Sens |
|---|---|
| **Existant** | constaté dans le code ou la documentation du dossier de passation |
| **Vérifié (source)** | confirmé par une source citée en §11, consultée le 18/12/2026 |
| **Proposé** | choix de conception de ce document, non testé |
| **Hypothèse** | à mesurer ; ne pas bâtir dessus avant la mesure |

## 2. Quel moteur audio commun pour l'application autonome et les plugins ?

### 2.1 Ce que GTS est vraiment (existant)
GTS n'est pas d'abord un moteur audio : c'est un **générateur et séquenceur d'événements MIDI**. Son cœur pur (`src/engine.js` 387 lignes + `src/v3/` 826 lignes, sans DOM, vérifié portable par `test-portabilite`) produit des **événements** `{piste, canal, note, vélocité, durée, pas, accent, slide}` ; la même fonction (`tickEvents`) alimente l'écoute, la sortie MIDI live et l'export. Le son interne (V2, ou les synthés « améliorés ») n'est qu'un **aperçu de travail** : « le vrai son vient de tes machines ».

Le « moteur commun » est donc surtout un **moteur musical**, avec en option un **module de synthèse** :

| Couche | Contenu | Où ça tourne |
|---|---|---|
| **Composeur** | RNG, gammes, génération, grammaire Hardtek, relations, DNA, mutation, morph | thread non temps réel |
| **Lecteur** | `tickEvents`, swing, cycles polymétriques, évolution, durées, légato/slide | **thread audio** (sans allocation) |
| **Transport (coque)** | horloge interne, maître/esclave MIDI | **application autonome seulement** |
| **Synthèse (option)** | `synth5-core` (acid d'après Open303, batterie, lead) : DSP pur | thread audio |

### 2.2 Les trois façons de partager un moteur

| Option | Principe | + | − |
|---|---|---|---|
| **A. Réécrire en C++ (`gts-core`), JS = oracle** | un noyau natif, testé contre des vecteurs générés par le JS | temps réel sûr, aucune dépendance exécutable, même code partout | travail de portage (≈1 200 lignes de logique pure, mesure sur dev.2) ; il faut prouver l'identité des sorties |
| **B. Embarquer le JS (QuickJS, MIT) dans le plugin** | le même `dist/gts3-engine.js` exécuté tel quel | zéro dérive de comportement, démarrage rapide | JS non temps réel : pré-calcul par mesure, gestion des sauts de position, un moteur JS de plus à embarquer |
| **C. Moteur dans la WebView** | le HTML actuel reste le cerveau, le natif joue | réutilise tout | **rédhibitoire** : un plugin doit jouer, s'exporter (bounce) et être automatisé **éditeur fermé** ; une WebView fermée = plus de moteur |

**Recommandation (proposée) : A à terme, B comme marchepied pour le composeur uniquement.**
- Le **lecteur** est petit et pur : `tickEvents` sans évolution est une simple fonction de `(projet, tick)`. On le porte **en premier** en C++ (c'est lui qui doit tourner sur le thread audio).
- Le **composeur** (génération) n'est appelé que sur action de l'utilisateur (Recomposer, Gen, Mutation) : il peut rester en JS sous QuickJS **dans un thread à part** au début, produire un **projet JSON immuable**, échangé de façon atomique avec le thread audio. On le portera en C++ plus tard, quand les tests de conformité sont en place.
- **Le projet JSON (format V2/V3, docs/17) est le contrat** entre composeur et lecteur : déjà versionné, déjà testé en compatibilité.

### 2.3 Le son interne dans le plugin
`synth5-core.js` est du DSP pur sans dépendance : son portage en C++ est mécanique et **vérifiable comme le 303** (rendu de référence, corrélation 0,999 mesurée contre Open303 compilé ; voir docs/26). Charge mesurée sous Node : ≈ 9 % d'un cœur à 44,1 kHz (le filtre FIR de décimation domine ; optimisable). **Proposé** : le plugin est d'abord un **générateur MIDI sans son** (cas d'usage : machines analogiques) ; le son interne vient en phase ultérieure, désactivé par défaut.

## 3. Quelle technologie pour viser VST3, éventuellement CLAP et AU, sans plusieurs moteurs ?

### 3.1 Faits vérifiés
- **VST3 est sous licence MIT depuis la version 3.8** (octobre 2025) ; ni frais, ni signature ; les licences GPLv3 et propriétaire de Steinberg ne sont plus proposées. Le VST2 **n'est pas** couvert.
- **`clap-wrapper` (free-audio, MIT)** enveloppe un plugin CLAP en **VST3, AUv2 et un exécutable autonome simple**. Un changelog daté de mars 2026 (v0.14.0) est cité par la caisse Rust associée.
- **JUCE** est sous double licence **AGPLv3 / commerciale**. JUCE 8 (2024) : paliers **Starter** (jusqu'à 20 000 $ de revenu ou financement annuel), **Indie** (jusqu'à 300 000 $), **Pro** (sans limite) *d'après les annonces de lancement : à revérifier sur juce.com avant toute décision*. JUCE 8 apporte la **WebView2** (Windows) avec intégration native (objet `window.__JUCE__`).
- **Ableton Live** : je n'ai trouvé **aucune confirmation de prise en charge de CLAP** (demandes de fonctionnalité toujours ouvertes sur le forum Ableton ; un test de lancement 2024 listait CLAP comme absent). **À vérifier sur la version exacte de Live 12 utilisée** (dernière note de version consultée : 12.4.2, 11/06/2026). Conséquence : **pour Live, seul le VST3 compte**.

### 3.2 Les deux voies sérieuses

| | **JUCE 8 (coque)** | **CLAP d'abord + `clap-wrapper`** |
|---|---|---|
| Application autonome Windows | oui (audio + MIDI) | exécutable « simple » (à évaluer) |
| VST3 | oui | via le wrapper |
| AU | oui | AUv2 via le wrapper |
| CLAP | extension communautaire (`clap-juce-extension`) | natif |
| Interface HTML | WebView2 intégrée | à fournir soi-même |
| Licence | AGPLv3 ou payante | MIT (+ SDK) |
| Temps jusqu'au premier VST3 dans Live | **le plus court** | plus long (plus de travail de coque) |

**Recommandation (proposée) : JUCE 8 pour la phase 1**, parce que le premier objectif (Windows 11 + Live 12 + autonome Windows) a besoin d'une application autonome, du VST3 et d'une WebView2, et que JUCE fournit les trois. **Garde-fou : `gts-core` n'inclut jamais JUCE.** Si la licence JUCE devient un obstacle, on remplace la coque (CLAP + `clap-wrapper`, ou une coque maison sur le SDK VST3 MIT) sans réécrire le moteur : **un noyau, des coques jetables**.

AU et CLAP sont **gratuits en conception** (aucun changement de noyau) mais **coûteux en validation** (hôtes, signature/notarisation macOS pour l'AU). Pas avant que Windows + Live soient validés.

## 4. Comment le plugin reçoit-il les phrases MIDI du DAW ?

### 4.1 MIDI entrant (DAW → plugin)
- Dans un VST3, les notes arrivent par le **bus d'événements du bloc audio**, chacune avec un **décalage en échantillons** dans le bloc (côté JUCE : le `MidiBuffer` de `processBlock`). Le plugin doit **déclarer une entrée MIDI**.
- **Le plugin ne « lit » jamais un clip** : il ne voit que le flux joué. Pour travailler sur une *phrase*, il faut un mode **Capture** : enregistrer N mesures du flux entrant, ancrées sur la position ppq, puis les quantifier en pas de 16ᵉ. Usages **proposés** : (a) la phrase entrante sert de **graine ou de contrainte** au composeur (« la machine propose ») ; (b) transposition/déclenchement de la piste acid par les notes jouées.
- **GTS n'a aucun import MIDI aujourd'hui** (docs/07). Il faudra **un lecteur SMF** (petit : le format est déjà écrit en sortie).

### 4.2 MIDI sortant (plugin → DAW) : le point le plus incertain avec Live
- **Vérifié (Ableton, article d'aide)** : un plugin VST qui génère du MIDI se charge sur une piste MIDI ; on crée **une deuxième piste MIDI** dont l'entrée « MIDI To / MIDI From » désigne la première, avec un sélecteur de **canal** pour choisir la sortie du plugin. Les AU n'ont pas de sortie MIDI directe (sans objet sur Windows).
- **Vérifié (forum JUCE, 2019, et messages ultérieurs)** : Live traite un VST3 avec entrée et sortie MIDI comme un **effet audio** pouvant émettre du MIDI ; cocher « MIDI Effect Plugin » dans JUCE a, à l'époque, **empêché Live de le charger** ; un message de 2022 (Live 11.1) dit toujours « pas de support des effets MIDI ». **Pas de preuve pour Live 12.4 : hypothèse.**
- **Contradiction dans la documentation Ableton, à lever par mesure** : la même page propose de choisir un canal de sortie, mais précise que Live **fusionne** les canaux MIDI lors du routage interne de piste à piste. Or GTS a **6 pistes sur des canaux distincts**.
- **Conception proposée, robuste dans les deux cas** :
  1. **Plugin déclaré comme instrument** (sortie audio silencieuse, entrée et sortie MIDI) : le cas le mieux documenté dans Live.
  2. **Mode « une instance par voix »** disponible : chaque instance ne sort qu'une piste (aucun problème de canaux), au prix de plus d'instances.
  3. **Mode « multi-canaux »** si la mesure montre que Live sait choisir le canal.
  4. La batterie reste **en notes GM** : un **Drum Rack** sur la piste réceptrice sépare kick/clap/hat par numéro de note, sans dépendre des canaux.
- **Piste de secours sans C++** *(hypothèse)* : un **MIDI Tool Max for Live** (Live 12 expose `live.miditool.in` à Max for Live, qui fournit même une « seed » pour les générateurs aléatoires). Exige Live Suite, ou Standard + Max for Live. Le JS actuel pourrait peut-être y tourner (Node for Max), mais ce serait **propre à Live**, hors plugin et hors autonome.

### 4.3 Phrase du plugin vers le DAW par glisser-déposer
Le plugin sait déjà **exporter des fichiers `.mid`** (un par piste + multipiste). Un glisser-déposer natif d'un fichier depuis la fenêtre du plugin vers une piste de Live donne un **clip MIDI** sans routage temps réel (JUCE sait lancer un glisser-déposer externe ; **à vérifier dans Live 12** que le dépôt crée bien le clip). Voie **la plus sûre** pour la V1 : elle ne dépend ni des canaux ni de l'horloge.

### 4.4 MIDI direct vers du matériel
Un plugin peut ouvrir lui-même un port MIDI Windows. **À éviter par défaut dans Live** : on contourne la compensation de latence de l'hôte (docs/07 F5). L'**application autonome** reste le bon outil pour le pilotage matériel direct (horloge maître/esclave, CC), avec le code V3 actuel (`transport.js`, `midi3.js`).

## 5. Comment gérer événements MIDI, transport, tempo et changements de mesure ?

### 5.1 Ce que fournit l'hôte (VST3 `ProcessContext`, côté JUCE `AudioPlayHead::PositionInfo`)
Tempo (BPM), signature (numérateur/dénominateur), **position en noires (ppq)**, position du début de mesure, indicateurs lecture / enregistrement / boucle, bornes de boucle, position en échantillons. Tempo et mesure sont ceux de l'**hôte** : le plugin **ne les définit pas** et **n'envoie ni Start/Stop ni horloge MIDI**.

### 5.2 Principe : position pure, pas d'horloge

```
pour chaque bloc audio (n échantillons) :
  si pas en lecture            -> couper les notes tenues (une fois), sortir
  si ppq_début ≠ ppq attendu   -> saut (locate, boucle, relecture) : couper, resynchroniser
  ppq_fin = ppq_début + n/fs · bpm/60        (tempo constant par bloc)
  pour chaque pas de 16e (0,25 noire) dont l'instant tombe dans [ppq_début, ppq_fin[ :
      tick = (ppq_pas − ancre) / 0,25          -> événements = tickEvents(projet, tick)
      instant = ppq_pas + swingOff(tick)·0,25  -> décalage = (instant − ppq_début)·60/bpm·fs
      émettre note-on au décalage, mémoriser le note-off (en ppq)
  émettre les note-off arrivés à échéance dans le bloc
```

Conséquences (**proposées**, à valider par la sonde puis par tests) :
- **Déterminisme** : le même ppq donne toujours les mêmes notes. Le rendu hors-ligne (bounce) = la lecture temps réel, ce que l'autonome actuel (minuteries) ne peut pas garantir.
- **Plus de SPP/Continue** : la reprise « au bon endroit » est automatique. Les limites 1, 2 et 6 du docs/22 disparaissent **dans le plugin**.
- **Changement de tempo** : l'instant est converti à chaque bloc avec le tempo du bloc. L'erreur ne survient que pendant une rampe d'automation de tempo, bornée par la durée d'un bloc (256 échantillons à 44,1 kHz ≈ 5,8 ms). **Hypothèse** : acceptable ; à mesurer avec une rampe dans Live.
- **Boucle / saut** : détection par discontinuité de ppq ; on coupe les notes tenues (comme `midiStopAll`, correctif B2 de la V2.2) puis on recalcule le tick.
- **Arrêt** : coupure des notes tenues + CC 123 sur les canaux utilisés, **une seule fois**.

### 5.3 Changements de mesure (signature)
Le pas de GTS est le **16ᵉ**, indépendant de la mesure ; la mesure n'ajoute que la **durée d'une barre** : `num × 4 / den` noires (7/8 = 14 pas, 5/4 = 20…). Deux modes d'**ancre** :

| Mode | Ancre | Effet |
|---|---|---|
| **Projet** (défaut proposé) | ppq 0 | grille 16ᵉ continue ; la polymétrie et les cycles se comportent comme dans l'application actuelle ; un changement de signature ne déplace rien |
| **Mesure** | début de mesure de l'hôte | les motifs redémarrent à chaque barre ; utile en métrique impaire, mais casse la polymétrie : **réservé à une option** |

Dans les deux cas : un changement de signature en milieu de mesure ne produit ni note bloquée ni double déclenchement.

### 5.4 État qui se « rejoue »
L'**évolution** (`S.evo`) est un état incrémental piloté par le RNG. En lecture linéaire, c'est gratuit ; après un **saut**, il faut **re-simuler** depuis l'ancre ou depuis un **point de contrôle par mesure**. **Hypothèse** : coût négligeable (à mesurer) ; sinon cache des états par mesure.

### 5.5 Ce qui reste propre à l'application autonome
Horloge interne, **maître/esclave MIDI**, routage multi-ports, CC configurables, politique de perte d'horloge : le code V3 (`transport.js`, `midi3.js`, `ports.js`, `cc.js`) vit dans l'**adaptateur autonome**, et ses limites connues (docs/22) y restent à traiter (les 5 décisions du §5 de la passation).

### 5.6 Paramètres exposés à l'automation
Un sous-ensemble **choisi** (énergie, synchro, fill DNA ; forces de relations ; cutoff/résonance du son interne). Règle d'or VST3 : **les identifiants de paramètres ne changent jamais** entre versions. L'état complet (le **projet JSON** + version de schéma) est sérialisé tel quel dans l'état du plugin : un projet sauvé en V3 se recharge comme aujourd'hui.

## 6. Comment séparer les skins de l'interface et des fonctions musicales ?

### 6.1 Quatre couches

```
L3  Skins / vues        HTML+CSS+JS (WebView2) — aucune logique musicale
L2  API de commandes    messages JSON versionnés (commandes ↓ / état + événements ↑)
L1  gts-core            composeur + lecteur + (synthèse)   — C++, sans JUCE, sans DOM
L0  Adaptateurs         autonome Windows  |  plugin VST3  |  (web : application actuelle)
```

### 6.2 Règles
1. **Une vue n'écrit jamais l'état** : elle envoie des **commandes** (`gen`, `setStep`, `setSeed`, `setParam`, `recompose`, `loadProject`…) et reçoit des **instantanés d'état** et des **événements** (tête de lecture, voyants).
2. **Un skin = des jetons de thème + des gabarits de mise en page** (variables CSS, SVG de boutons), déclarés dans un `skin.json` versionné. Pas de JS de logique, pas d'accès direct au moteur.
3. **L'interface actuelle devient le « skin de référence »** : elle garde ses graines, son état `S` et son mode V2/V3 ; seul son *accès* au moteur est abstrait derrière l'API.
4. **Le thread de l'interface ne bloque jamais le thread audio** : files sans verrou ; instantanés immuables échangés atomiquement.
5. **Pas de dépendance à l'éditeur ouvert** : le plugin joue, s'exporte et s'automatise **fenêtre fermée**.
6. **Windows 11** : la WebView2 est le composant retenu pour la phase 1 ; son runtime est normalement présent sur Windows 11 (**à vérifier sur la machine de validation**).

### 6.3 Arborescence proposée

```
gts/
  core-js/        la V3 actuelle, intacte (dev.2 + correctifs d'audit seulement)  = ORACLE
  core-cpp/       gts-core : player/, composer/ (plus tard), synth/, tests de conformité
  conformance/    vecteurs générés par core-js (seed×style×version → patterns, événements, MIDI)
  api/            schéma des commandes et de l'état (versionné)
  shell-juce/     autonome Windows + plugin VST3 (adaptateurs L0)
  ui/             skin de référence + autres skins (HTML/CSS/JS)
  web/            l'application HTML actuelle (inchangée)
```

## 7. Comment préserver le fonctionnement actuel de GTS V3 pendant cette évolution ?

| Mesure | Détail |
|---|---|
| **Gel de dev.2** | l'archive et les empreintes du dossier de passation ne changent pas ; l'audit indépendant continue de porter dessus |
| **Oracle** | `core-js` reste la référence : en cas de divergence, **c'est le C++ qui a tort** jusqu'à décision explicite |
| **Tests de conformité** | on génère, **avec le JS**, des vecteurs (N graines × 4 styles × V2/V3 × 64 mesures) : patterns, événements, fichiers `.mid`, rapports de violations. Le C++ doit les reproduire **à l'octet** (RNG Mulberry32 et FNV-1a : entiers, sans ambiguïté ; **point d'attention** : fonctions flottantes — `pow`, `sin` — qui peuvent différer au dernier bit entre moteurs : on compare des grandeurs arrondies **fixées à l'avance**, jamais des flottants bruts) |
| **Compatibilité des projets** | la lecture des projets V2 et V3 est un test **bloquant** (clés `__proto__` etc., correctif dev.2, incluses) |
| **Extension de la mutation** | l'outil des 34 mutants s'étend aux fonctions portées : on prouve que les tests *voient* une régression |
| **Niveaux de preuve** | discipline existante : existant / proposé / démontré / simulé / hypothèse ; **un test simulé n'est jamais présenté comme validation** |
| **Contraintes §9 de la passation** | ne jamais simplifier ni retirer une fonctionnalité pour contourner un défaut ; ne pas valider une idée par complaisance ; v2.1 et V2.2 jamais modifiées |
| **Ordre du plan existant** | audit → essais C1–C7 → décisions §5 → seulement ensuite le plugin (passation §7). Ce document **prépare** le plugin sans le démarrer |
| **Web inchangé** | l'application HTML actuelle continue d'être livrée telle quelle (c'est aussi le prototype du skin de référence) |

## 8. Plan par phases (critères de sortie)

| Phase | Contenu | Sortie |
|---|---|---|
| **P0 — Sonde** | plugin JUCE minimal : consigne `AudioPlayHead` (BPM, signature, ppq, lecture, boucle) à chaque bloc ; entrée/sortie MIDI sur 6 canaux ; application autonome du même code. Rapport JSON (comme l'analyseur C1–C7) | réponses mesurées aux questions L1–L8 (§9) sur **Live 12 / Windows 11** |
| **P1 — Conformité** | générateur de vecteurs JS ; harnais de comparaison ; `core-cpp/player` | lecteur C++ identique au JS sur tous les vecteurs ; mutation étendue |
| **P2 — Plugin MIDI** | VST3 : lecteur C++ + projet JSON composé en JS (QuickJS) ; sans interface graphique riche ; autonome Windows | un motif joué dans Live en phase avec la grille ; Stop/boucle/changement de tempo et de mesure propres ; export hors-ligne identique au temps réel |
| **P3 — Interface** | WebView2 + API de commandes + skin de référence | parcours existants rejoués sans régression |
| **P4 — Son interne** | `synth5` en C++ (référence JS) | conformité audio ; charge CPU mesurée |
| **P5 — Extensions** | CLAP/AU/macOS ; composeur C++ ; skins supplémentaires | seulement si utile |

## 9. Questions de la sonde (P0) et décisions pour Dr. Nano

**À mesurer dans Live 12 (Windows 11)**
- **L1** Le plugin apparaît-il comme instrument ou comme effet ? Où se charge-t-il ?
- **L2** Sa sortie MIDI est-elle reçue par une autre piste (« MIDI From : piste du plugin »), et le **sélecteur de canal** fonctionne-t-il ?
- **L3** Les 16 canaux sont-ils **fusionnés** au routage interne ?
- **L4** La position (ppq) est-elle continue en vue Session comme en vue Arrangement ? Que fait-elle à l'arrêt et à la reprise ?
- **L5** Boucle et relocalisation : sauts de ppq visibles ?
- **L6** **Changement de signature** et **rampe de tempo** : valeurs reçues bloc par bloc.
- **L7** Rendu hors-ligne (Exporter l'audio/MIDI) : mêmes blocs, mêmes positions ?
- **L8** Glisser-déposer d'un `.mid` depuis la fenêtre du plugin vers une piste : crée-t-il un clip ?

**Décisions à prendre**
1. **Licence de GTS** (docs/08 : aucune choisie). JUCE en AGPL ou licence payante ? Du code GPL-3.0 (firmwares FM-1) ne peut être réutilisé que si GTS devient GPL-3.0 ; du code MIT (Open303, VST3 SDK, QuickJS) n'impose rien.
2. Le plugin est-il d'abord un **générateur MIDI sans son** (recommandé) ou un instrument complet ?
3. **QuickJS comme marchepied** pour le composeur (recommandé) ou portage direct ?
4. Les **cinq décisions MIDI** du §5 de la passation concernent l'autonome ; le plugin n'en dépend pas.
5. Qui lance la sonde (machine Windows 11 + Live 12 de Dr. Nano) ?

## 10. Risques principaux

| Risque | Gravité | Parade |
|---|---|---|
| Live ne charge pas un plugin déclaré « effet MIDI » | haute | déclarer un instrument (§4.2) ; mesurer en P0 |
| Canaux fusionnés à l'intérieur de Live | haute | une instance par voix ; Drum Rack ; glisser-déposer `.mid` |
| Divergence JS/C++ (flottants, ordre des opérations) | moyenne | vecteurs de conformité ; arrondis fixés ; mutation |
| Licence JUCE ou GPL non maîtrisée | moyenne | décision 1 **avant** P2 ; noyau indépendant de JUCE |
| WebView2 absente ou instable dans l'hôte | moyenne | vérifier en P3 ; interface de repli minimale |
| Charge CPU du son interne | faible/moyenne | optimiser la décimation ; désactivé par défaut |
| Identifiants de paramètres modifiés par erreur | haute (casse l'automation) | table figée + test |

## 11. Sources consultées (18/12/2026)
- Steinberg, *VST 3 License* : MIT depuis 3.8 — steinbergmedia.github.io/vst3_dev_portal/pages/VST+3+Licensing/VST3+License ; communiqué du 29/10/2025.
- free-audio/clap-wrapper (MIT) : VST3, AUv2, exécutable simple — github.com/free-audio/clap-wrapper ; crate `clap-wrapper` 0.3.x (docs.rs).
- JUCE : double licence AGPLv3/commerciale (Wikipédia) ; annonce « JUCE 8 Is Available Now » et amendements de l'EULA (forum.juce.com) ; WebView2 : sources de `juce_WebBrowserComponent.cpp` (JUCE 8.0.6).
- Ableton, *Accessing the MIDI output of a VST plug-in* — help.ableton.com/hc/en-us/articles/209070189 ; forum JUCE « MIDI Effect For Ableton » ; notes de version Live 12 (12.1.11, 12.3.6, 12.4.2) ; fils Ableton sur CLAP ; revue gearnews de Live 12 (CLAP absent au lancement).
- Dossier de passation GTS V3 (docs 07, 08, 17, 20, 22, 25) ; paquet `psykatrie-groove-lab-v3.0.0-dev.2-audit-rev2`.

*Limites de ce document : aucune des conclusions sur Live 12 n'est mesurée ; les données de licence JUCE datent des annonces de 2024 ; les affirmations de format (ppq, `ProcessContext`, `AudioPlayHead`) viennent de ma connaissance des API et sont à confirmer à la compilation de la sonde.*
