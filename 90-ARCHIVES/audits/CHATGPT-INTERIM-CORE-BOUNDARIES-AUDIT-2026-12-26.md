# Audit intermédiaire ChatGPT — frontières du CORE HI-GTS

**Date :** 2026-12-26  
**Nature :** audit statique ciblé, documentation uniquement  
**Aucun fichier runtime modifié. Aucun test exécuté par cet audit.**  
**Branche documentaire :** `audit/chatgpt-interim-core-boundaries-2026-12-26`

## 1. Périmètre et références exactes

Cet audit confronte les sources HI-GTS présentes dans les branches de travail avec la branche principale.

| Référence | SHA observé | Interprétation |
|---|---|---|
| `main` | `69ef215d1bc72fcda668857e08f9f26c2cfe8047` | Branche principale consultée ; elle contient l'organisation documentaire mais pas le workbench dev.4 à la racine attendue. |
| `feat/project-load-coordinator-plc1-acid-staging-2026-12-26` | `6f96f4b1abbac9b587cbd4da38fd45b361a01c49` | Candidat de travail dev.4 intégrant le travail PLC-1A. |
| `audit/plugin-readiness-cross-folder-2026-12-26` | `8e6d126761d2acccd8e159724b08652ce09bdbb0` | Branche d'audit/plugin avec modifications supplémentaires, dont le garde-fou d'export V2. |
| `audit/deepseek-drum-persist-0-2026-12-26` | `b28f4cabc2bb0d7e2ad9dec843e382e63b74030e` | Audit documentaire DRUM-PERSIST-0. |
| `feat/drum-kit-per-track-routing-2026-12-26` | `cd9c918cc0242b89e652a8f559aa89c26ba91d49` | Référence de la fondation DrumKit per-track. |
| Commit de travail PLC antérieur | `dab77a12d832fc0e9d5e43229b4cfa85613d6705` | État précédemment utilisé pour les audits PLC-1A. |

Les comparaisons GitHub donnent :

- `feat/project-load-coordinator-plc1-acid-staging-2026-12-26` contre `main` : **230 commits en avance, 24 en retard**, ancêtre commun `3ee11313b8787aba7b89d430e4e2ff05d02b147d`.
- `audit/plugin-readiness-cross-folder-2026-12-26` contre `main` : **262 commits en avance, 24 en retard**, même ancêtre commun.
- La branche plugin est **32 commits en avance** sur la branche PLC-1A, sans retard par rapport à celle-ci.
- La branche DeepSeek DRUM-PERSIST-0 est divergente par rapport à la branche PLC-1A : elle est issue de l'ancêtre `cd9c918...`, avec un rapport d'audit ajouté sur sa propre lignée.

**Conséquence :** ne pas fusionner les branches de travail entre elles à l'aveugle et ne pas traiter `main` comme s'il contenait déjà le code dev.4. Le problème immédiat est aussi un problème de convergence Git, pas uniquement de conception logicielle.

## 2. Carte de chargement réellement observée

Dans `workbench/higts-dev4/build.js`, les sources sont concaténées dans un seul scope global.

Le bundle dit portable est construit à partir de :

1. `src/engine.js` ;
2. `src/styles.js` ;
3. les modules `src/v3/` listés dans `V3_CORE`.

L'application ajoute ensuite `ghi-adapter.js`, `audio.js` et les interfaces. Le bundle `dist/gts3-engine.js` exclut l'adaptateur GHI d'application, l'audio Web et l'UI.

L'ordre V3 actuellement déclaré est notamment :

`core3 → event-identity → instrument-registry → event-pipeline → instrument-runtime → track-model → instance-model → instrument-factory → drum voices/engine/channel/kit → DNA/relations/grammars/compose → CC/MIDI/transport → GHI → serialization/ports/filter`.

C'est un ordre de concaténation global, pas encore un graphe de modules isolés avec imports explicites.

### Conclusion

Le bundle est **portable sans DOM ni Web Audio**, mais il n'est pas un CORE musical autonome indépendant de V2 :

- il embarque explicitement `engine.js` et `styles.js` ;
- `core3.js` expose `GTS3.v2`, qui délègue notamment à `genTrack`, `trackRng`, `rng`, `h32`, `sanitizeState`, `tickEvents`, `cycleSteps` et aux définitions de styles ;
- `compose.js` appelle ces adaptateurs pour les rôles qui restent générés par V2.

Le test `tests/v3/test-portabilite.js` vérifie l'absence de certaines API d'environnement et l'exécution dans des VM isolées. Son second contexte reçoit toutefois explicitement l'adaptateur `GTS3.v2` provenant du premier contexte. Il démontre donc l'absence d'accès direct aux globaux V2 hors adaptateur, pas l'indépendance musicale de V3 vis-à-vis de V2.

**Étiquette : OBSERVÉ DANS LE CODE.** La portée décrite du test est confirmée par sa source ; aucun test n'a été relancé ici.

## 3. V2 : évolution et état de lecture

Dans `workbench/higts-dev4/src/engine.js` :

- `playState(S)` crée un état de lecture `P` (copie des pistes évolutives) et un instantané de base `B`.
- `evoBar(S,P,B,b)` modifie `P) aux frontières de mesure ; il peut restaurer `B` selon `evo.ret`, muter les pistes et appliquer les couches d'évolution.
- `tickEvents(S,P,B,tk)` appelle `evoBar` lorsque `tk > 0` et `tk % 16 === 0`, puis lit les événements dans `P`.
- `renderEvents` recommence depuis un nouveau `playState` et déroule les ticks depuis zéro.

Le commentaire de `tickEvents` doit donc être interprété avec précision : la fonction est commune à la lecture et à l'export, mais son résultat dépend de l'état évolutif déjà accumulé dans `P`.

### Conséquence pour seek / loop / reprise

Une demande arbitraire `eventsAt(project, tick)` ne reproduit pas nécessairement l'état qu'aurait atteint une lecture continue à ce tick.

Il faut définir explicitement :

- l'état de lecture sérialisable ou reconstructible ;
- le point de départ d'une boucle ;
- le comportement d'un seek arrière ou avant ;
- le traitement des frontières de mesure ;
- la stratégie de checkpoint ou de replay ;
- l'équivalence attendue entre live, rendu offline et export MIDI.

**Décision non prise :** PlaybackState avec replay depuis zéro, checkpoints, précomposition ou stratégie hybride. Aucune de ces options ne doit être imposée avant des tests de référence V2.

## 4. Composition V3 : frontière de pureté

Dans `src/v3/compose.js` :

- `GTS3.compose(S, opts)` prépare un résultat sans écrire directement dans `S` ;
- les rôles présents dans les grammaires V3 sont générés par `G.generate[role]` ;
- les rôles hors grammaire passent par `GTS3.v2.genTrack` ;
- `GTS3.applyCompose(S,res)` applique le résultat ;
- `GTS3.run(S,opts)` combine les deux opérations.

La séparation `compose/applyCompose` est utile, mais la garantie de pureté ne s'étend pas à `run`.

**Point de robustesse observé :** pour `mode:'one'` sans sel explicite, `GTS3.run` incrémente `S.gen` avant d'appeler `GTS3.compose`. Si la composition échoue ensuite (rôle inconnu, mode invalide ou grammaire indisponible), `S.gen` reste incrémenté. L'opération n'est donc pas atomique en cas d'erreur.

Correction recommandée, non appliquée : calculer le prochain compteur et le sel localement, composer d'abord, puis publier `S.gen` et appliquer le résultat uniquement après succès. Ajouter un test qui force une erreur et compare profondément l'état initial et final.

Autre point : `ctxHash` ne représente pas une empreinte complète de tous les paramètres d'entrée. Le calcul actuel inclut notamment les positions actives et vélocités du contexte, mais pas toutes les propriétés des steps ni tous les paramètres des pistes. Ne pas l'utiliser comme clé universelle de cache ou preuve d'identité du résultat sans définir son contrat.

## 5. TrackModel : modèle de piste, pas encore dispatcher de générateurs

`TrackModel` déclare six types : `manual`, `style`, `algorithm`, `ai`, `external-midi`, `imported`.

Cependant, `eventsForTracks(tracks,tick,seed)` :

- lit `track.pattern` ;
- vérifie `enabled` et `mixer.mute` ;
- applique la probabilité déterministe du step ;
- développe le ratchet ;
- émet des événements identifiés par `roleId`, `trackId`, `instrumentId`.

Il ne dispatch pas sur `track.generator.type`, ne lance pas un moteur de génération par type et ne consomme pas `generator.params`.

**Conclusion :** les six valeurs sont des types de données acceptés, pas six générateurs fonctionnels démontrés. Le chemin présent est essentiellement un lecteur de patterns V3.

Autres limites du modèle observées :

- `TrackModel.sanitize` impose l'unicité de `instrumentId` entre pistes ;
- le modèle autorise de nombreuses pistes (un test crée 12 pistes Acid distinctes), mais ce test ne prouve pas l'existence de 12 moteurs sonores ni d'un mixer complet ;
- le champ `solo` est persisté, mais `eventsForTracks` ne met pas en œuvre la logique de solo ;
- `midi.enabled` et `midi.port` sont persistés, mais ne sont pas utilisés par cette fonction de production d'événements.

## 6. InstanceModel et registre : portée actuelle limitée

Dans `instance-model.js` :

- une seule définition d'engine est enregistrée : `gts-synth` ;
- cette définition est associée au rôle Acid ;
- `bind()` refuse les rôles autres que `acid` ;
- le contrat de liaison est explicitement 1:1 : une instance ne peut être liée qu'à une piste ;
- une instance non liée est conservée mais non instanciée.

Le registre d'instruments exige lui aussi une identité `instrumentId + trackId` et vérifie le rôle.

**Conclusion :** l'architecture prépare la distinction définition/instance, mais l'implémentation P0/P1 reste un jalon Acid 1:1. Elle ne constitue pas encore un système générique de plusieurs familles d'instruments, de partage d'instances ou de multi-rôles.

C'est une limite de périmètre acceptable pour un prototype ; elle doit être écrite comme telle et ne pas être présentée comme une capacité générale acquise.

## 7. Mixer : persistance partielle, traitement incomplet

`TrackModel` persiste `gain`, `pan`, `mute`, `solo`, `groupId` et `sends`.

Mais la liaison `InstanceModel.bind()` ne transfère que `gain` et `mute` dans le binding d'instance. Le routage complet, les groupes, les sends, les retours, les inserts, le sidechain et l'automation ne sont pas démontrés par ce modèle.

Le DrumTrackChannel PR #55 fournit un traitement gain/pan par piste dans le contexte DrumKit, mais ce n'est pas une console générale ni une matrice de routage complète.

Ne pas assimiler les champs persistés à des fonctions de mixage opérationnelles.

## 8. MIDI et transport : contrats simulés, validation matérielle séparée

`transport.js` déclare explicitement que ses attentes sont testées en simulation et que le comportement matériel reste à valider.

Observations :

- le maître envoie Start, Continue, Stop et six F8 par pas ;
- l'esclave interprète F8, Start, Continue, Stop et SPP entrant ;
- le SPP reçu repositionne le compteur d'impulsions et l'index de pas ;
- aucun chemin d'émission SPP par le maître n'apparaît dans le code examiné ;
- le comportement d'appareils réels, la gigue, les horodatages et les ordres d'événements restent à mesurer.

Dans `midi3.js`, `SendQueue.removePort(name)` supprime les messages en attente et retire le port, mais ne déclenche pas `allNotesOff` et ne purge pas le ledger des notes déjà envoyées. C'est cohérent avec le risque décrit par le bug audit ouvert sur la libération des notes lors d'une déconnexion ou d'un changement de route. Il faut traiter ce cas avant de considérer le cycle de vie des routes MIDI comme robuste.

**Étiquette : OBSERVÉ DANS LE CODE.** Pas de test matériel exécuté.

## 9. Sérialisation : conflit de contrat entre la branche de travail et PR #63

Dans la branche PLC-1A `6f96f4b...`, `GTS3.exportV2(S)` retire les propriétés V3 (`v3tracks`, `v3instances`, DNA, MIDI/GHI V3) et retourne un fichier V2. Ce comportement est explicitement couvert par des tests historiques.

Dans la branche plugin `8e6d126...`, un garde-fou a été ajouté : l'export V2 lève une erreur si les tableaux `v3tracks` ou `v3instances` contiennent des éléments. L'interface intercepte l'erreur et affiche un message.

Mais les tests `test-track-model.js` et `test-instance-model.js` présents dans cette même branche appellent encore `exportV2` sur des projets comportant des pistes ou instances V3 et attendent l'ancien comportement de suppression. Le run GitHub Actions `51963392818` associé au HEAD `8e6d126...` est en échec.

Le garde-fou est aussi incomplet au regard de son objectif général : il ne bloque pas la perte éventuelle de DNA, de configuration MIDI/GHI V3, ni une propriété V3 mal formée qui n'est pas un tableau non vide.

**Décision à prendre :** distinguer explicitement :
1. export V2 strict sans perte (refus si toute donnée non représentable serait perdue) ;
2. export V2 avec perte volontaire (confirmation explicite et rapport des données abandonnées).

Ne pas mélanger ces deux contrats et ne pas modifier les tests pour masquer le conflit.

## 10. Contrats à stabiliser avant extraction

Ordre recommandé :

1. **ProjectDocument** : format, version, migrations, données inconnues, validation et compatibilité.
2. **Track** : rôle, pattern, générateur assigné, instrument assigné, mixer et route.
3. **GeneratorDefinition / GeneratorInstance / GeneratorState** : contrat de génération réel, cycle de vie et déterminisme.
4. **Composition** : entrée immuable, sortie explicite, diagnostic, version de générateur et commit transactionnel séparé.
5. **Event** : identité stable, temps, durée, vélocité, articulation, provenance et unités explicites.
6. **PlaybackState** : état évolutif, checkpoints, seek, loop, replay et restauration.
7. **Transport** : position/horloge Start-Stop-Continue-SPP, séparée du scheduler.
8. **InstrumentDefinition / InstrumentInstance / EngineInstance / Voice** : définitions partageables, instances, paramètres et cycle de vie.
9. **MixerGraph** : traitements et routage audio opérationnels, séparés des données MIDI/contrôle.
10. **Environment Ports** : clock, storage, MIDI input/output, audio host, sans supposer que toutes les plateformes ont les mêmes capacités.
11. **ProjectLoad transaction** : préparation, validation, staging, commit et nettoyage, sans publier un projet partiellement hydraté.

## 11. Plan de correction / extraction proposé

### Phase A — convergence Git
- choisir un commit d'intégration explicitement identifié, sans le promouvoir comme baseline musicale ;
- réconcilier les 24 commits de retard par rapport à `main` ;
- séparer les rapports documentaires des modifications runtime ;
- ne pas empiler de nouvelles fonctions sur une branche dont les PR empilées et les contrôles CI ne sont pas compris.

### Phase B — contrats et tests
- tester l'atomicité de `GTS3.run` ;
- spécifier le PlaybackState V2 et les scénarios seek/loop ;
- créer un vrai dispatcher de générateurs, ou renommer/documenter `eventsForTracks` comme lecteur de patterns ;
- formaliser le périmètre Acid 1:1 d'InstanceModel ;
- définir les deux modes d'export V2 ;
- tester déconnexion, changement de route et Note-Off MIDI ;
- définir le contrat d'empreinte `ctxHash`.

### Phase C — extraction
N'extraire que des responsabilités cohérentes après les tests de référence. Garder V2 et V3 comme moteurs logiques distincts derrière des adaptateurs explicites tant que la parité musicale et les contrats de lecture ne sont pas démontrés.

## 12. Limites de cet audit

- Audit statique ciblé de fichiers et de références identifiés ci-dessus.
- Aucun clone local du dépôt ni exécution de `tests/run-all.sh` dans cet audit.
- Aucun test d'écoute, matériel MIDI, Ableton, CPU, mémoire ou latence.
- Les états CI cités proviennent des runs GitHub associés aux SHA indiqués.
- Les conclusions portant sur un module non cité ne sont pas réputées auditées intégralement.

## Verdict intermédiaire

**Le projet possède déjà des briques portables et des séparations utiles, mais pas encore un CORE musical générique indépendant de V2.**

Le risque principal n'est pas seulement le couplage technique : c'est de faire une extraction qui simplifierait le code en supprimant des comportements historiques, ou qui transformerait des déclarations de modèles en capacités supposées.

La priorité est donc : **convergence Git → contrats testables → non-régression musicale → extraction minimale**.

Aucun changement runtime ni aucune promotion de baseline n'est autorisé par ce rapport.
