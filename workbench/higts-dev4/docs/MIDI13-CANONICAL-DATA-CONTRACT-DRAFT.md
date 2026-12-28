# HI-GTS — Contrat canonique MIDI13 (draft, Lot A)

**Statut :** proposition de contrat de données, documentation uniquement.  
**Base examinée :** `9f252cd61bfae3adbba42ea26b7144e5e9eb14b1` — branche `feat/existing-sequences-13-track-integration-2026-12-28`.  
**Aucune modification runtime, aucun test ni build dans ce lot.**

## Décision de propriété

- `S.v3tracks` est l'unique source de vérité des 13 pistes MIDI V3.
- `S.tracks` demeure l'état historique V2. Il n'est ni une projection des 13 pistes, ni un miroir à synchroniser.
- Les consommateurs V2 reçoivent, si nécessaire, une représentation temporaire construite explicitement depuis une piste compatible. Toute conversion doit être réversible ou signaler précisément les pertes ; aucune écriture implicite vers les deux modèles.
- Les blocs existants **Séquences** et **Routage par piste (port)** sont les seules interfaces à étendre. Aucun panneau ou séquenceur parallèle.

## Identité et ordre canonique

Ordre stable et canaux MIDI initiaux :

| Canal | roleId |
|---:|---|
| 1 | `kick` |
| 2 | `bass` |
| 3 | `snare` |
| 4 | `clap` |
| 5 | `closed_hat` |
| 6 | `open_hat` |
| 7 | `shaker` |
| 8 | `cymbals` |
| 9 | `percussion` |
| 10 | `acid_1` |
| 11 | `acid_2` |
| 12 | `lead_1` |
| 13 | `lead_2` |

Chaque piste conserve un `trackId`, un `instrumentId` et un `pattern.patternId` uniques. Aucun objet `pattern` ni tableau `pattern.steps` ne peut être partagé entre pistes. Les IDs sont persistants ; le rôle ne doit pas servir seul d'identifiant d'instance.

## Contrat de piste existant

Le schéma de base observé dans `v3/track-model.js` est :

- identité : `trackId`, `instrumentId`, `roleId`, `name`, `enabled` ;
- génération : `generator.type`, `generator.id`, `generator.params` ;
- phrase : `pattern.patternId`, `pattern.length`, `pattern.steps[]` ;
- moteur : `instrument.family`, `instrument.engineId`, `instrument.presetId`, `instrument.params` ;
- mixage : `mixer.gain`, `pan`, `mute`, `solo`, `groupId`, `sends` ;
- sortie : `midi.enabled`, `midi.port`, `midi.channel`.

Séparation sémantique obligatoire :

- `generator.params` règle la création/variation de la phrase MIDI ;
- `pattern` contient uniquement les événements résultants et leur structure ;
- `instrument.params` règle le moteur sonore de cette piste ;
- `midi` règle exclusivement la destination MIDI ;
- `mixer` règle le niveau, le panoramique, mute/solo et sends.

Les propriétés exactes des pas doivent rester compatibles avec le schéma validé par `TrackModel.sanitize`. Toute extension (ex. articulation ou données spécifiques) nécessite une évolution explicite du schéma et des tests de round-trip, pas l'ajout silencieux de champs.

## Instances de moteurs

`S.v3instances` contient les descripteurs persistants d'instances moteur, distincts des pistes et des objets Web Audio vivants. Le lien est `v3tracks[].instrumentId === v3instances[].instanceId`. Le binding actuel est 1:1 et ne prend en charge que les rôles `acid`, `acid_1`, `acid_2` pour le moteur GTS Synth. Pour ces pistes liées, `v3instances[].params` est actuellement la source de paramètres moteur ; `instrument.params` est signalé comme ignoré par `InstanceModel.bind`. Ne pas généraliser cette exception sans contrat multi-familles.

## Invariants d'opération

1. Une commande de génération/modification identifie explicitement les `trackId` cibles.
2. GEN/MUT/MORPH/évolution ne modifient jamais une piste verrouillée.
3. Une opération sur une piste ne modifie pas les patterns ou paramètres d'une autre piste, sauf coordination explicitement déclarée et bornée.
4. La coordination lit les patterns de contexte ; elle ne prend jamais possession des patterns des autres rôles.
5. Seed, paramètres génératifs, pattern, mute/lock et route restent indépendants par piste.
6. Undo/Redo, autosave, export et restauration portent sur l'état canonique complet.
7. Le chargement V2 ne doit ni fabriquer des pistes V3 à partir d'une projection ambiguë, ni perdre des données historiques.
8. Le routage de chaque piste conserve port et canal. Le canal 1–13 est le défaut initial, pas une contrainte empêchant l'utilisateur de reconfigurer les sorties.

## Contrat de génération — à implémenter, non présent à ce stade

Le point d'entrée de composition doit prendre un snapshot de `S.v3tracks` et produire un résultat pur indexé par `trackId` (ou par couple `roleId` + `trackId`), puis une étape d'application contrôlée écrit uniquement les pistes cibles après `pushUndo`. Chaque rôle doit avoir un générateur enregistré et réellement appelé. Le registre ne doit pas être confondu avec la simple liste `TrackModel.ROLES`.

La sortie d'un générateur doit être déterministe pour un même seed, version de générateur, rôle, paramètres et contexte. Acid 1/2 et Lead 1/2 doivent utiliser des seeds et paramètres propres et produire des phrases distinctes sans décalage artificiel.

## Constats bloquants à traiter dans les lots suivants

- `GTS3.compose`, `GTS3.applyCompose` et `GTS3.analyze` parcourent actuellement `S.tracks` et le registre de grammaire ; ils ne composent pas les 13 objets `S.v3tracks`.
- `ui1.js` construit la grille à partir de `S.tracks` ; ses callbacks GEN/MUT/LOCK/MUTE et Undo/Redo manipulent le modèle V2.
- `ui2.js` construit le routage à partir de `S.tracks` ; l'événement de sortie V3 doit aussi préserver le port MIDI.
- `TrackModel.sanitize` normalise les pas vers un ensemble fermé de champs ; la conservation de données musicales supplémentaires doit être testée explicitement.
- `ProjectModel.createProjectV3` appelle `newState()` avant d'ajouter `v3tracks`. Or `newState()` construit les six pistes V2 (`S.tracks`), applique le style par défaut et appelle `generateAll(S)`. Le constructeur produit donc actuellement une enveloppe V2 déjà générée en plus des 13 pistes V3, dont les patterns sont initialisés vides. Ce n'est ni une projection V2 des 13 pistes ni une preuve de génération V3. Il faut décider explicitement si cet héritage V2 doit être conservé, neutralisé ou isolé, sans casser le shell historique.
- `InstanceModel.bind` est actuellement spécialisé Acid ; il ne constitue pas un système général d'instruments 13 rôles.

**Critère de sortie Lot A :** contrat validé, fonctions d'accès/mutation identifiées, invariants testables et stratégie de compatibilité définie. Aucun générateur ne doit être déclaré opérationnel sur la seule présence d'un rôle ou d'une ligne UI.
