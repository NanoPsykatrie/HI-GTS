# Modèle V3 des pistes et instances d'instruments

**Statut :** contrat de données V3 et persistance projet implémentés ; pas encore de nouvelle UI multi-pistes ni de génération multi-instances live.  
**Compatibilité :** le modèle est stocké dans `S.v3tracks` ; les tableaux V2 et les fichiers V2 restent inchangés.

## Séparation des responsabilités

Chaque entrée de `S.v3tracks` sépare :

| Dimension | Champs | Rôle |
|---|---|---|
| Fonction musicale | `roleId` | kick, clap, hat, perc, acid, lead, bass, bassline, poly-synth |
| Identité de piste | `trackId` | source/générateur stable |
| Identité d'instrument | `instrumentId` | instance sonore ciblée |
| Générateur | `generator.type/id/params` | manuel, style, algorithme, IA, MIDI externe ou import |
| Programmation | `pattern.patternId/length/steps` | notes, vélocités, durée, accent, slide, probabilité, ratchet, microtiming |
| Moteur sonore | `instrument.family/engineId/presetId/params` | batterie, synthé, sample ou instrument MIDI externe |
| Mixage | `mixer.gain/pan/mute/solo/groupId/sends` | réglages par piste |
| Routage MIDI | `midi.enabled/port/channel` | sortie MIDI dédiée |

Changer le moteur ou ses paramètres ne modifie pas `pattern.steps`. Plusieurs pistes peuvent partager le même rôle musical tant que leurs `trackId` et `instrumentId` restent distincts.

## API

- `GTS3.TrackModel.create(spec)` construit une piste assainie.
- `GTS3.TrackModel.sanitize(array)` valide les identifiants uniques, les rôles et les bornes, puis retourne une copie.
- `GTS3.TrackModel.assert(array)` lève une erreur si le modèle est invalide.
- La longueur de pattern peut aller jusqu'à 4096 pas ; le nombre de pistes n'est pas limité par un plafond fixe dans ce contrat.

## Persistance

- `GTS3.toProject()` valide et écrit `v3tracks`.
- `GTS3.sanitizeProject()` restaure `v3tracks` pour les projets V2 avec données V3 dormantes et pour les projets V3.
- `GTS3.exportV2()` retire `v3tracks` et conserve le format V2 historique.

## Ce qui reste à développer

Le séquenceur live utilise encore le générateur V2 (une piste par rôle). Il faut ensuite :
1. une UI pour créer, dupliquer, nommer, sélectionner et supprimer les pistes/instruments ;
2. un générateur V3 qui produit des événements portant ces IDs ;
3. une sauvegarde/édition indépendante des patterns et presets ;
4. le branchement des instances indépendantes au runtime/registry déjà préparé ;
5. un mixer dynamique et des groupes/bus réellement connectés.

Le contrat de données ne prétend donc pas encore que toutes ces fonctions sont disponibles dans l'interface ou le moteur live.

## Lecture des patterns V3

`GTS3.TrackModel.eventsAtTick(tracks, tick, seed)` lit les patterns indépendants et produit des événements portant déjà `roleId`, `trackId`, `instrumentId` et l'alias `id`. La probabilité est déterministe par piste/tick/graine ; le ratchet produit plusieurs événements et le microtiming est conservé dans `offset`.

Ce lecteur joue le contenu du pattern pour les types de générateur déclarés. Les générateurs procéduraux style/algorithme/IA restent à implémenter : le champ `generator` est aujourd'hui un contrat de données, pas la preuve de ces moteurs.

Pour une lecture temps réel, utiliser `GTS3.TrackModel.compile(tracks)` une fois lors du chargement ou de la modification du projet, puis appeler `sequence.eventsAtTick(tick, seed)` à chaque pas. Le snapshot pré-assaini évite de recopier et valider toutes les pistes à chaque tick. Appeler `sequence.dispose()` au remplacement/arrêt du projet. `eventsAtTick(array, ...)` reste un raccourci de confort qui compile à chaque appel et n'est pas le chemin temps réel recommandé.
