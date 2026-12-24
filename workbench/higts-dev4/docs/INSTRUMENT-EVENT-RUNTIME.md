# Runtime explicite événements → instruments

**Statut :** runtime V3 portable, testé avec doubles audio ; pas encore appelé par le scheduler live de l'application.  
**Aucune modification de `tickEvents`, `scheduleTick`, `voice()` ou des fichiers V2.**

## Chaîne de traitement

`GTS3.createInstrumentRuntime({ registry, pipeline, identityResolver })` relie :

1. une source d'événements (événements externes ou source V2 brute) ;
2. l'enrichissement d'identité `roleId / trackId / instrumentId` ;
3. le `EventPipeline` de l'hôte (filtres GHI ou autres transformations) ;
4. le registre d'instruments ;
5. le dispatch audio et/ou MIDI ciblé par identifiants.

## API

- `processEvents(S, events, tick, when, stepDuration)` traite un tableau d'événements fourni par l'hôte.
- `processTick(S, P, B, tick, when, stepDuration)` lit la source V2 brute via l'adaptateur explicite, sans passer par le wrapper GHI global.
- Le runtime valide le contrat d'identité après les filtres avant tout dispatch.
- Les événements non routés sont signalés à `onUnrouted` ; aucun fallback vers un autre instrument n'est fait.
- `dispose()` ne détruit ni pipeline ni registre externes, sauf si `ownPipeline: true` et/ou `ownRegistry: true` sont explicitement demandés.

Le resolver peut affecter deux événements de même rôle à deux instruments distincts si la source fournit une identité de piste/slot. Le resolver legacy par défaut n'identifie qu'une piste par rôle, comme le générateur V2 actuel.

## Limites d'intégration

Le runtime est un point d'entrée explicite utilisable par un futur scheduler, mais l'application appelle encore son chemin historique `scheduleTick → tickEvents → voice/midiSend`. Il ne s'agit donc pas encore du routage multi-instrument live de l'application. Avant de le brancher, il faut faire évoluer le modèle de pistes/projets, produire les IDs depuis les générateurs, puis partager le même pipeline entre lecture, export et rendu hors-ligne. Aucun test DAW, matériel, écoute ou mesure CPU n'est revendiqué.

## Intégration scheduler application — première étape

La branche applicative suivante (#41) remplace, uniquement lorsque le moteur `GTS Synth` est actif, le dispatch audio direct de `scheduleTick()` par `I5.runtime.processEvents()`. Les six rôles V2 sont enregistrés avec des IDs legacy distincts et pointent provisoirement vers la même instance GTS Synth ; le MIDI séquenceur continue d'utiliser `midiSend()`. Le mode Simple/V2 conserve le scheduler historique.

Cela prouve le branchement du runtime au scheduler applicatif pour le moteur GTS Synth actuel, mais **pas** encore plusieurs moteurs audio indépendants par rôle ou plusieurs pistes du même rôle. Le modèle V2 ne génère toujours qu'un événement par rôle. Le registre permet plusieurs instances, mais le générateur et l'UI n'offrent pas encore leur création/édition/sauvegarde.

## Source multi-pistes V3

`processTrackTick(S, tracks, tick, when, stepDuration, seed)` lit désormais `TrackModel.eventsAtTick()`, puis passe par la même chaîne identité → pipeline → registre. Les offsets d'événement sont convertis en temps audio `when + offset × stepDuration`, ce qui conserve le microtiming des patterns et permet les ratchets produits comme événements séparés.

Cette voie est utilisable avec plusieurs patterns de même rôle et des IDs d'instruments distincts. Elle reste une API V3 explicite : l'UI et le scheduler principal ne l'utilisent pas encore. Le générateur style/algorithmique/IA et les instruments/mixers par instance restent à connecter.

Pour le temps réel, passer un snapshot `TrackModel.compile(tracks)` à `processTrackTick()` et le réutiliser à chaque tick. Le runtime reconnaît cette interface compilée, évitant l'assainissement/clonage complet à chaque pas. Le snapshot reste possédé par l'hôte et doit être détruit au remplacement du projet.
