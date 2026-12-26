# HI-GTS — audit de faisabilité du plugin natif

**Date :** 26 décembre 2026  
**Base candidate inspectée :** `dab77a12d832fc0e9d5e43229b4cfa85613d6705` (pile PR #55 + PLC-1A #59/#60)  
**Référence DrumKit / mixer :** `cd9c918cc0242b89e652a8f559aa89c26ba91d49`  
**Nature :** audit transversal CORE / HI-GTS / SYNTH / PLUGIN / tests / build / persistance.  
**Statut :** audit source-level ; une correction de sérialisation est ajoutée dans cette branche. Aucune fusion.

## 1. Verdict exécutif

**Le projet est techniquement prometteur comme séquenceur/générateur MIDI Web et dispose de plusieurs fondations réutilisables. Il n'est pas encore prêt à être compilé en plugin natif VST3.**

Le dépôt possède :
- un moteur musical JavaScript V2/V3 et un bundle portable `dist/gts3-engine.js` ;
- une intégration web expérimentale GHI dans `workbench/higts-dev4` ;
- une chaîne d'événements avec identité, pipeline, registre d'instruments et runtime ;
- un premier moteur de batterie 808 et une factory DrumKit à routage indépendant par piste ;
- une gestion d'instances Acid avec staging et nettoyage récupérable (PR #59/#60, Draft) ;
- une suite de régression qui passe dans le workflow GitHub Actions exécuté sur la pile candidate.

Mais il manque encore les éléments déterminants pour un VST3 :
- aucun projet natif C++/JUCE/VST3/CLAP/AU, aucun CMake ou projet Visual Studio/Xcode ;
- aucune interface native hôte, aucun `processBlock`, aucun adaptateur de transport VST3 ;
- aucune table de paramètres VST3 stable, aucun état de plugin hôte save/restore ;
- aucune chaîne DSP native intégrée au workbench ;
- aucun contrat global et implémenté pour le scheduler, les kits, le mixeur et la persistance ;
- aucune validation dans Ableton Live 12 ni sur Windows 11 en tant que plugin.

**Conclusion : faisabilité architecturale plausible ; faisabilité de livraison non démontrée.** Il faut d'abord une sonde VST3 minimale, pas commencer par porter toute l'application.

## 2. Périmètre et méthode

Sources principales examinées :
- `README.md`, `PROJECT-STATUS.md`, `DECISIONS.md`, `CONTRIBUTING.md` ;
- `00-START-HERE`, `01-CORE`, `02-HI-GTS`, `03-SYNTH`, `04-PLUGIN` ;
- `workbench/higts-dev4/build.js`, `SOURCE-PROVENANCE.md`, `INTEGRATION-STATUS.md`, les modules `src/`, `src/v3/` et les tests ;
- proposition historique `docs/27-ARCHITECTURE-PLUGIN-STANDALONE.md` dans le paquet dev.2-synth-exp ;
- audit DeepSeek PR #62 sur la persistance DrumKit, et audits PR #53/#56/#57 ;
- arbre Git du candidat et workflow `.github/workflows/higts-dev4.yml`.

Les constats de code sont séparés des propositions et des hypothèses. Le rapport ne prétend pas avoir exécuté le plugin natif : aucun plugin natif n'est présent.

## 3. Cohérence du dépôt et source de vérité

### 3.1 Organisation actuelle

L'arbre inspecté contient environ 1 100 fichiers, mais la majorité de l'historique reste dans `GTS psykatrie groove lab/`. Les dossiers `01-CORE`, `02-HI-GTS`, `03-SYNTH` et `04-PLUGIN` sont principalement des points d'entrée documentaires, pas encore les répertoires qui contiennent les implémentations canoniques.

Le workbench actif est `workbench/higts-dev4/` (238 fichiers au commit PR #55, avant les ajouts PLC). Il contient les sources combinées, le build et les tests. Les anciens paquets dev.0/dev.1/dev.2/dev.3 restent imbriqués dans le dossier historique. Cette conservation est utile, mais elle rend facile de lire ou modifier la mauvaise copie.

### 3.2 Base de référence à retenir provisoirement

- `main` reste un point de référence historique/organisationnel, pas la tête des travaux récents.
- `workbench/higts-dev4` est le candidat d'intégration web le plus avancé identifié.
- Le SHA `dab77a12...` inclut la pile PR #55 + PLC-1A #59/#60. Il n'est pas fusionné.
- Les PR #55, #59 et #60 restent Draft. PR #61 est une PR temporaire de validation CI uniquement.
- Les snapshots historiques ne doivent pas être édités pour corriger le workbench.

**Recommandation :** conserver cette base comme *candidate de référence de travail* jusqu'à décision explicite de promotion. Ne pas appeler `main` « version plugin » ou « release » et ne pas traiter les dossiers racine comme des sources complètes.

### 3.3 Build

`workbench/higts-dev4/build.js` assemble les sources JavaScript dans un seul scope global. Il produit :
- `index.html` autonome ;
- `dist/artifact-fragment.html` ;
- `dist/gts3-engine.js`, bundle portable JavaScript sans UI ni adaptateur GHI singleton.

C'est une bonne frontière pour les tests et une éventuelle exécution JavaScript embarquée. Ce n'est pas un binaire natif, ni un moteur DSP C++.

Le workflow GitHub Actions a réussi sur le SHA `dab77a12...` via la PR #61 : build, `bash tests/run-all.sh`, puis upload de l'aperçu autonome. Cela valide la pile web testée ; cela ne valide ni VST3, ni Live, ni les performances audio natives.

## 4. CORE et génération musicale

### Acquis

- Le cœur V2 et les modules V3 sont en JavaScript et peuvent être chargés sans DOM via le harnais V3.
- Le bundle portable est construit à partir de `engine.js`, `styles.js` et des modules V3.
- V3 comprend identité d'événements, TrackModel, InstanceModel, EventPipeline, InstrumentRuntime, composition, relations, DNA, MIDI et transport.
- Le pipeline GHI est intégré dans le workbench dev.4, avec adaptateur séparé et tests.
- La génération V3 coordonnée actuelle est explicitement partielle : les rôles KICK/CLAP/HAT sont le chemin V3 principal ; d'autres rôles restent sur les générateurs V2 dans l'interface actuelle.

### Incomplet

`TrackModel` accepte des types de générateur `manual`, `style`, `algorithm`, `ai`, `external-midi` et `imported`, mais `eventsForTracks()` lit actuellement les pas du pattern et applique probabilité/ratchet ; il ne constitue pas un système complet de plugins générateurs par type. Les champs sont donc en partie un contrat de données futur, pas la preuve que chaque générateur existe.

Le scheduler de l'application reste piloté par le chemin historique `tickEvents(S, ...)`. Le runtime V3 Acid est branché séparément. Le nouveau DrumKitFactory n'est pas encore raccordé à un coordinateur/scheduler applicatif qui hydrate des DrumKits persistés et leur envoie les événements V3.

### Pour le plugin

Il faut décider quelle logique tourne :
1. le composeur (génération, mutations, relations, GHI) ;
2. le lecteur déterministe (position hôte → événements à l'intérieur du bloc audio) ;
3. les adaptateurs MIDI/audio.

La proposition plugin suggère de conserver JavaScript comme oracle de conformité et de porter d'abord le lecteur vers un noyau C++ pur. C'est cohérent, mais non implémenté. Le lecteur doit être testé sur les sauts de position, boucles, tempo variable, mesure variable, rendu hors ligne et reprise.

## 5. GHI

### Acquis

Le workbench inclut `ghi-core.js`, `ghi-config.js`, `ghi-filter.js` et `ghi-adapter.js`. Le build charge le filtre et l'adaptateur séparément. L'intégration web possède des tests dédiés et la règle GHI OFF doit préserver les événements bruts.

### Incomplet pour le plugin

Aucun portage natif du noyau GHI, aucune interface C++ stable, aucun vecteur de conformité C++/JS. L'API GHI doit rester une couche optionnelle du moteur musical ; elle ne doit pas être couplée à JUCE ou à la WebView.

## 6. Instruments, audio et DSP

### 6.1 Ce qui existe dans le workbench

- `synth3.js` : synthèse navigateur basée sur Web Audio et AudioNodes, utilisée par le chemin audio de l'application.
- `drum-voices-808.js`, `drum-engine-808.js`, `drum-track-channel.js`, `drum-kit-factory.js) : prototype de voix batterie 808 et de routage par piste.
- `instrument-factory.js` / `instrument-registry.js` : runtime d'instruments, avec le chemin Acid à instances séparées.
- Les PR #59/#60 ajoutent préparation non publiée et nettoyage Acid observable/récupérable.

### 6.2 DSP pur disponible, mais non intégré

Le paquet historique dev.2-synth-exp contient `synth5-core.js`, un DSP JavaScript sans DOM ni Web Audio, avec des tests et une référence Open303. Le workbench dev.4 ne le charge pas dans son build ; il utilise `synth3.js`/Web Audio.

Le fichier pur JS est un candidat de référence pour une future implémentation DSP. Il n'est pas un plugin natif. Le portage C++ reste à réaliser et à comparer à des rendus de référence. Les tests de synthèse navigateur ne remplacent pas une écoute humaine.

### 6.3 Familles de moteurs

Le moteur 808 est un prototype concret, mais il ne prouve pas l'existence des familles TR-707, TR-909, Analog Rytm ou Vermona DRM1 comme moteurs opérationnels. Les familles et machines supplémentaires restent une architecture/roadmap à implémenter et valider.

### 6.4 Frontière temps réel

Les AudioNodes Web Audio et le scheduler JavaScript de l'application ne doivent pas être réutilisés tels quels sur le thread audio natif. Le plugin devra avoir un chemin déterministe, sans allocation non bornée, sans verrou bloquant et sans appel UI dans `processBlock`. Cette frontière n'est pas encore construite.

## 7. Instruments et DrumKit : blocage d'intégration

Le modèle `InstanceModel` actuel reste spécialisé sur `gts-synth` / Acid et ses liaisons 1:1. Le DrumKit utilise une factory séparée et un registre fourni par l'appelant.

Constats :
- le DrumKitFactory fonctionne comme prototype autonome testé ;
- le scheduler UI n'appelle pas encore `createDrumKitFromDescriptor` ni `DrumKitFactory.processTick` ;
- `serialize.js` ne connaît pas `v3drumkits` ;
- `describe()` est un descripteur runtime, pas le format de persistance du projet ;
- la séparation des registres Acid et DrumKit est nécessaire avec les invariants de `createInstrumentFactory.verify()` actuels ;
- la persistance, les liaisons, les collisions globales, les définitions inconnues et l'hydratation transactionnelle doivent être décidées et testées.

L'audit indépendant DeepSeek PR #62 (source-level, aucun test exécuté) confirme notamment que l'export V2 supprimait les pistes `v3tracks` en entier, que les listes de clés V3 sont codées en dur à plusieurs endroits, et qu'un registre partagé Acid/DrumKit est incompatible avec le `verify()` Acid actuel.

### 7.1 Cycle de vie DrumKit — défaut supplémentaire confirmé

La lecture croisée de `drum-kit-factory.js`, `drum-track-channel.js`, `drum-voices-808.js` et `instrument-registry.js` révèle un défaut plus profond que l'absence de persistance :

- `releaseTrack()` retire d'abord la piste des Maps `tracks` et `instrumentIds`, puis appelle `voice.dispose()` et `channel.dispose()` en absorbant leurs exceptions.
- L'adaptateur audio du registre appelle `releaseTrack()` sans résultat détaillé. Le registre peut donc considérer la destruction réussie et supprimer son entrée même si une ressource n'a pas été libérée.
- `DrumVoice808.dispose()` et `DrumTrackChannel.dispose()` absorbent eux-mêmes les erreurs de déconnexion et passent à l'état `disposed`.
- `createDrumKitFromDescriptor()` effectue un rollback via `kit.dispose()`, qui ne retourne pas de rapport de nettoyage.

**Conséquence :** contrairement au chemin Acid amélioré dans PR #60, le cycle de vie DrumKit ne garantit pas encore qu'une destruction partiellement échouée reste suivie et réessayable. C'est un blocage avant un coordinateur global qui doit pouvoir garantir le rollback de tous les kits.

**Pourquoi je ne corrige pas ce point dans cette branche :** la correction doit être cohérente sur trois couches (VoiceHandle, DrumTrackChannel, DrumKitFactory) et leur adaptateur de registre partagé. Un correctif isolé dans la factory pourrait simplement déplacer la perte de référence ou casser le nettoyage multi-kit. Il faut une API détaillée et idempotente, des états indépendants par ressource, puis des tests injectant des échecs de `disconnect` et de `dispose` à chaque étape.

**Aide recommandée :** Claude peut implémenter ce contrat sur une branche dédiée ; DeepSeek doit ensuite faire un contre-audit indépendant et rejouer les tests de destruction partielle. Aucun des deux ne doit toucher à la persistance DrumKit ou au coordinateur dans le même changement.

## 8. Mixeur

Le modèle de piste persiste `gain`, `pan`, `mute`, `solo`, `groupId` et `sends`. Cela ne signifie pas que le mixeur complet existe.

- Acid : contrôles runtime par instance partiels.
- DrumTrackChannel : gain, pan, mute, solo local au kit.
- DrumKit : mixage local de piste et sommation du kit.
- Aucun mixeur général TrackId-keyed qui implémente groupes, sous-groupes, bus, sends/returns pré/post, inserts, sidechain, automation, snapshots et mastering.
- Aucun contrat unifié qui applique tous les champs `TrackModel.mixer` au runtime pour toutes les familles.

**Blocage :** ne pas présenter `TrackModel.mixer` comme une console de mixage déjà fonctionnelle. Il s'agit actuellement en partie de données persistées/proposées.

## 9. MIDI et intégration DAW

### Acquis web

- `midi3.js`, `transport.js`, `ports.js` et `cc.js) fournissent une architecture portable autour d'adaptateurs MIDI.
- Les tests actuels simulent les ports MIDI et les transports.
- Les limites matérielles restent distinctes des tests simulés.

### Non réalisé pour VST3

- Aucun adaptateur MIDI VST3 natif ;
- aucun traitement des événements MIDI entrants par bloc et offsets échantillon ;
- aucune émission MIDI hôte testée depuis un plugin ;
- aucun transport hôte `ProcessContext`/position PPQ intégré ;
- aucun test de boucle, locate, tempo ramp, signature, stop, reprise ou offline render dans Live 12.

La proposition historique identifie correctement un risque spécifique à Live : le routage MIDI sortant et le traitement des canaux doivent être mesurés dans la version Live cible. **Ne pas présumer que la sortie MIDI multi-canaux fonctionne comme souhaité.**

La sonde JUCE VST3 minimale (sans moteur musical) est donc un jalon obligatoire avant de choisir le modèle d'hébergement du générateur MIDI.

## 10. Interface, skins et automation

L'application web possède déjà des skins UI dans `ui5.js` et des réglages locaux. Ce n'est pas encore un système de skins plugin versionnés : aucun `skin.json`, aucune API de commandes JSON versionnée et aucune WebView2/native bridge.

Le schéma de paramètres synthé de l'application est utile comme catalogue, mais il ne constitue pas une table de paramètres VST3 persistants. Il manque :
- identifiants numériques stables, jamais réutilisés ;
- mapping UI ↔ paramètres natifs ↔ automation host ;
- normalisation et unités documentées ;
- paramètres automatable/read-only et changements en temps réel ;
- gestion des paramètres inconnus/versions de preset.

## 11. Persistance et compatibilité

### Acquis

Le format projet web gère V2/V3, DNA, MIDI, GHI, `v3tracks` et `v3instances`. Le sérialiseur valide les instances Acid et les lie aux pistes.

### Incomplet

- pas de collection `v3drumkits) ;
- pas de persistance générale des instruments/definitions/presets ;
- pas de state chunk VST3 hôte ni de migration plugin versionnée ;
- pas de restauration atomique complète `S + Acid + DrumKit + mixer + UI` ;
- l'export V2 supprimait auparavant les pistes/instances V3 non représentables sans avertissement.

### Correction faite dans cette branche

`GTS3.exportV2()` refuse maintenant l'export lorsqu'un projet contient des pistes ou instances V3, au lieu de les supprimer silencieusement. L'interface affiche le motif et n'enregistre aucun fichier. Trois assertions ont été ajoutées à `test-v3-compat.js`.

Cette correction ne résout pas la persistance DrumKit ; elle empêche seulement une perte de données silencieuse lors de l'export V2.

Validation ciblée : `test-v3-compat.js` **62/62** dans un harnais V8 isolé, avec le bundle portable existant et le `serialize.js` corrigé ; un `TextEncoder` minimal a été fourni au harnais. Ce n'est pas une exécution Node CLI. La validation CI complète du nouveau SHA est en cours via PR #63.

## 12. Licences et dépendances

- Le dépôt n'a pas de licence globale GTS choisie (la documentation le dit explicitement).
- L'attribution Open303/MIT est documentée dans le candidat `synth5-core.js).
- Le choix JUCE AGPL/commercial, ou d'une autre coque, reste ouvert.
- Le dossier racine `04-PLUGIN` ne contient pas encore de code natif ni de manifeste de dépendances.
- Il faut faire un audit de licences de chaque dépendance/portage avant distribution, particulièrement pour les moteurs tiers et le framework.

**Ne pas lancer une distribution commerciale ni publier une licence du projet par supposition.**

## 13. Faisabilité par composant

| Composant | État observé | Prêt plugin ? | Blocage principal |
|---|---|---:|---|
| CORE V2/V3 JS | moteur portable + tests | Partiellement | pas de lecteur natif temps réel / API figée |
| Génération V3 | composition coordonnée partielle | Non | couverture générateurs/pistes, portage et conformité |
| GHI | intégration web testée | Non | portage natif et vecteurs de conformité |
| MIDI/transport web | architecture + simulation | Non | adaptateur VST3 + host transport Live |
| Acid runtime | Web Audio par instance + staging | Non | DSP natif, param IDs, host state |
| DrumKit 808 | factory prototype + tests | Non | persistance, scheduler, mixer global, cycle de vie détaillé |
| Autres drum families | architecture/documentation | Non | moteurs et validations absents |
| Mixeur | données de piste + contrôles partiels | Non | moteur de routage global |
| Skins | variantes UI web | Partiellement | API UI/native et paquets de skins |
| Projet JSON | V2/V3 web | Partiellement | DrumKit, state plugin, migrations |
| VST3 / standalone natif | proposition uniquement | **Non** | aucun squelette natif ni test hôte |

## 14. Plan de faisabilité recommandé

### P0 — Décisions minimales et sonde hôte
1. Confirmer cible initiale : Windows 11 + Ableton Live 12 + standalone Windows.
2. Choisir la licence du projet et le cadre JUCE/alternative.
3. Construire un VST3 de sonde : plugin vide, entrée/sortie MIDI, sortie audio silencieuse, position PPQ, tempo, signature, boucle, locate, offline render.
4. Mesurer dans Live le routage MIDI, canaux, instrument/effect classification, drag-drop MIDI.
5. Conserver les résultats comme artefacts reproductibles.

### P1 — Contrats indépendants de JUCE
1. Geler les API CORE/TrackModel/Event/Instrument et les versions de schéma.
2. Définir les vecteurs JS de référence pour génération et lecture.
3. Définir les contrats de paramètres et de projet.
4. Finaliser DrumKitModel/persistance et l'intégration scheduler.
5. Définir le contrat du mixeur global.

### P2 — Noyau natif
1. Porter d'abord le lecteur (position hôte → événements par bloc) en C++ pur.
2. Comparer les sorties aux vecteurs JS.
3. Ajouter le composeur après le lecteur, éventuellement via QuickJS dans un premier jalon.
4. Définir les files temps réel UI↔audio et les snapshots immuables.

### P3 — Produit VST3 + standalone
1. Coque JUCE (si décision confirmée) et build Windows reproductible.
2. Paramètres stables et host automation.
3. State save/restore, presets et migrations.
4. Test Ableton Live réel : MIDI, automation, transport, offline render, multi-instance, editor closed.
5. Crash recovery, CPU, latence, glitches et tests longues durées.

### P4 — Son interne et extensions
1. Choisir la référence DSP (dont `synth5-core.js` candidat).
2. Porter DSP en C++ et comparer rendus.
3. Mesurer CPU/latence/polyphonie sur la machine cible.
4. Écoute humaine et validation matérielle.
5. CLAP/AU/macOS seulement après VST3/Windows validé.

## 15. Aide IA indépendante recommandée

Deux rôles sont pertinents et distincts :

- **DeepSeek dans OpenCode — contre-audit technique** : relire ce rapport et les sources aux SHAs indiqués ; rechercher les contradictions oubliées, surtout scheduler DrumKit, mixeur, persistance, export, licences et séparation thread audio/UI. Aucun changement de code pendant ce contre-audit.
- **Claude — réalisation du P0 JUCE** : après décision de licence/cadre, produire un plugin-sonde minimal VST3 Windows, sans moteur musical, avec rapport de mesures Ableton Live 12. Ne pas lui demander de porter le moteur complet avant validation de la sonde.

Je peux corriger les défauts de documentation et les erreurs locales dont le comportement attendu est clair. Les décisions de licence, les choix de contrat musical/mixeur et la validation Live réelle nécessitent respectivement une décision du propriétaire, un contre-audit et la machine/DAW de test.

## 16. Références GitHub

- Base candidate PLC-1A : `dab77a12d832fc0e9d5e43229b4cfa85613d6705`
- PR #55 DrumKit per-track runtime : https://github.com/NanoPsykatrie/HI-GTS/pull/55
- PR #59 Acid staging : https://github.com/NanoPsykatrie/HI-GTS/pull/59
- PR #60 Acid disposal retry : https://github.com/NanoPsykatrie/HI-GTS/pull/60
- PR #61 validation CI temporaire : https://github.com/NanoPsykatrie/HI-GTS/pull/61
- PR #62 contre-audit DeepSeek DrumKit : https://github.com/NanoPsykatrie/HI-GTS/pull/62
- PR #53 audit mixeur : https://github.com/NanoPsykatrie/HI-GTS/pull/53
- PR #56 audit persistance : https://github.com/NanoPsykatrie/HI-GTS/pull/56
- PR #57 décision DRUM-PERSIST-0 : https://github.com/NanoPsykatrie/HI-GTS/pull/57
- Workflow candidat : https://github.com/NanoPsykatrie/HI-GTS/actions/runs/51961147523

---
**Conclusion finale :** ne pas lancer aujourd'hui la construction complète du plugin. Le prochain jalon rationnel est une sonde VST3 JUCE minimale et indépendante, pendant que les contrats DrumKit, mixeur, scheduler et persistance sont stabilisés.