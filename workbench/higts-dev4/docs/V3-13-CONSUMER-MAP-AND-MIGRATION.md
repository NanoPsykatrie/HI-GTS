# Cartographie des consommateurs et contrat de migration — V3 générative 13 rôles

**Date :** 2026-12-28  
**Branche :** `feat/v3-13-generative-sequencers-2026-12-28`  
**Base PR #88 :** `213dc28acda63016d8665249471e9d06ad0004b8`  
**Statut :** audit source approfondi ; aucun runtime modifié dans ce document.

## 1. Découverte structurante : deux modèles de pistes coexistent

Le dépôt ne possède pas un unique modèle à six pistes qu'il suffirait d'étendre.

### Modèle historique V2.2
Fichier : `src/engine.js` — blob observé `5af6d0331e7389f79fc5ceaa9eaa0bf94816dfea`.

- `TRACK_DEFS` contient exactement six identifiants : `kick`, `clap`, `hat`, `perc`, `acid`, `lead`.
- `newState()` construit `S.tracks` à partir de ces six définitions et appelle immédiatement la génération historique.
- `sanitizeState()` exige exactement `TRACK_DEFS.length` pistes, dans l'ordre et avec l'identité historique attendue.
- Les styles et générateurs V2 adressent directement `t.id` ; les événements/audio utilisent encore les six rôles.
- Le rôle `hat` contient deux notes MIDI (42 et 46). Dans le générateur historique, l'articulation ouverte est encodée par `n:1` ; elle n'est pas une piste indépendante.
- L'export V2 et les fixtures de compatibilité dépendent de ce schéma. Ne pas modifier `TRACK_DEFS`, l'ordre, les données ou les golden V2.2 dans le premier lot V3.

### Modèle V3 MIDI-first
Fichiers : `src/v3/track-model.js`, `project-model.js`, `serialize.js`, `ui8-midi13.js`.

- Le projet V3 conserve un état V2 comme enveloppe historique et ajoute `S.v3tracks`.
- `TrackModel` porte des identités de pistes, générateur, pattern, instrument, mixer et route MIDI indépendants.
- `ProjectModel.createProjectV3()` crée les pistes canoniques V3 et leurs canaux.
- `serialize.js` valide et persiste séparément l'enveloppe V2 et `v3tracks`. Il ne contient pas de migration sémantique des six patterns V2 vers les générateurs/patterns V3.
- `exportV2()` retire `v3tracks` et les métadonnées V3 : c'est une exportation descendante, pas une conversion inverse sans perte des 13 parties.

**Conséquence :** la cible générative doit s'appuyer sur `v3tracks` et sur le pipeline V3. Il ne faut pas gonfler directement le tableau `S.tracks` V2 de six à treize : cela casserait le validateur et la compatibilité V2.2.

## 2. Écart critique à corriger avant tout runtime

À la tête auditée, `TrackModel.ROLES` et `ProjectModel.LABELS/FAMILY/CHANNELS` exposent :

`kick, bass, snare, clap, closed_hat, open_hat, shaker, tom, percussion, acid_1, acid_2, lead_1, lead_2`

Ce tableau a 13 entrées, mais il ne correspond PAS à la définition produit confirmée par Nano :

1. Kick
2. Bass
3. Snare
4. Clap
5. Closed Hat
6. Open Hat
7. Shaker
8. Cymbals
9. Percussion (toms inclus)
10. TB Acid 1
11. TB Acid 2
12. Lead 1
13. Lead 2

Le modèle actuel possède `tom` à la place de `cymbals`, et conserve `percussion` en rôle séparé. Il faut remplacer le rôle canonique `tom` par `cymbals`. Les toms doivent être une voix/articulation/palette du générateur `percussion`, pas une quatorzième piste ni un rôle canonique. Le canal MIDI cible devient donc : 8 Cymbals, 9 Percussion.

Cette correction doit être faite dans une modification atomique du modèle et de ses tests : `TrackModel.ROLES`, `ProjectModel.LABELS`, `FAMILY`, `CHANNELS`, les fixtures/tests, les libellés, les exports MIDI et toute table de mapping. Les projets déjà enregistrés avec le rôle V3 `tom` doivent être migrés de manière explicite vers `percussion` ou conservés en lecture legacy sans collision ; ne pas simplement les réinterpréter comme Cymbals.

## 3. Consommateurs à traiter par couche

| Couche | Fichiers / fonctions observés | Dépendance | Règle de migration |
|---|---|---|---|
| Modèle V2 | `src/engine.js`: `TRACK_DEFS`, `newState`, `sanitizeState`, `genTrack`, `tickEvents` | six rôles fixes et ordre strict | figer V2.2 ; ne pas ajouter les 13 identifiants à `S.tracks` |
| Styles V2 | `src/styles.js`, `registerEngine`, fonctions par `t.id` | clés kick/clap/hat/perc/acid/lead | réutiliser les algorithmes comme source/portage ; ne pas changer les clés V2 |
| Modèle V3 | `src/v3/track-model.js` | liste ROLES, LEGACY_ROLES, familles, sanitization, eventsForTracks | corriger le rôle canonique et ajouter alias/migrations versionnés |
| Projet V3 | `src/v3/project-model.js` | ordre canonique, labels, famille, canal 1–13, indépendance | figer le contrat produit exact et les 13 canaux |
| Persistance | `src/v3/serialize.js` | enveloppe V2 + v3tracks + instances | migration dédiée avant validation canonique ; jamais perdre les patterns historiques |
| Transport V3 | `src/v3/track-model.js:eventsForTracks`, `src/v3/midi3.js`, `src/adapters/midi13-live.js`, `midi13-smf.js` | rôle, note, vélocité, durée, canal, trackId/instrumentId | vérifier mapping rôle→canal et événements de chaque partie ; tests SMF et live |
| UI MIDI13 | `src/ui8-midi13.js`, `src/head.html` | itération sur ProjectModel.ROLES, affichage de la grille, lecture/JSON/SMF | cette UI est actuellement un éditeur manuel ; elle ne doit pas devenir l'interface produit générative |
| Génération V3 | `src/v3/grammar-hardtek.js`, `compose.js`, `dna.js`, `grammars.js` | grammaire actuelle limitée à KICK/CLAP/HAT | les stratégies spécialisées 13 rôles manquent encore ; le générateur ne peut pas être remplacé par `manual` |
| Audio interne | `src/audio.js` | dispatch explicite des six identifiants V2 | audit séparé requis pour voix V3 ; aucun rôle V3 nouveau ne doit tomber silencieusement sur une voix V2 inadéquate |
| Tests/build | `tests/v3/test-track-model.js`, `test-project-model.js`, `test-midi13-*.js`, `test-v2-intact.js`, `tests/run-all.sh`, workflow `higts-dev4.yml` | invariants, mapping, persistance, compatibilité | ajouter tests génératifs et migration ; conserver les garde-fous V2.2 |

## 4. Contrat de migration proposé — V2.2 vers V3

La migration est une opération explicite, déterministe, idempotente et non destructive. Elle ne modifie jamais l'objet source en place.

| Source V2 | Destination V3 | Règle |
|---|---|---|
| `kick` | `kick` | copier pattern, longueur, vélocités et paramètres compatibles |
| — | `bass` | créer pattern vide puis générer via stratégie Bass ; ne jamais dériver de Acid |
| — | `snare` | créer pattern vide puis générer via stratégie Snare ; ne jamais cloner Clap comme résultat final |
| `clap` | `clap` | copier pattern et paramètres compatibles |
| `hat` | `closed_hat` + `open_hat` | partitionner chaque pas selon l'articulation historique ; voir règle détaillée ci-dessous |
| — | `shaker` | créer pattern initial via générateur Shaker |
| — | `cymbals` | créer pattern initial via générateur Cymbals |
| `perc` | `percussion` | copier pattern ; les toms deviennent des voix/articulations internes de Percussion |
| `acid` | `acid_1` | copier pattern, accent/slide, base et paramètres compatibles |
| — | `acid_2` | nouvelle identité, seed et pattern propres ; génération indépendante |
| `lead` | `lead_1` | copier pattern et paramètres compatibles |
| — | `lead_2` | nouvelle identité, seed et pattern propres ; génération indépendante |

### Séparation HAT
- L'ancien rôle `hat` encode l'articulation via `n` ; l'ancien générateur emploie `n:1` pour une articulation ouverte.
- Migration déterministe : pas actif avec `n === 1` vers Open Hat ; autres pas actifs vers Closed Hat.
- Les pas inactifs et les attributs de chaque pas doivent être conservés dans le pattern de leur famille uniquement selon une règle documentée ; ne pas dupliquer automatiquement tous les pas dans les deux patterns.
- Préserver les longueurs et la phase/cycle. Si les anciennes notes MIDI `notes[]` contiennent des informations contradictoires ou qu'un pas ne peut être classé sans ambiguïté, interrompre la migration avec un diagnostic plutôt que deviner.
- Ajouter des fixtures réelles V2.2 pour les cas closed, open, mixed, empty et longueurs non standards avant d'activer cette migration.

### Rôle V3 historique `tom`
- Le rôle V3 `tom` déjà enregistré est un ancien identifiant du modèle MIDI13, pas un rôle du modèle V2.2.
- Migration vers `percussion` avec conservation des données et de l'identité de piste autant que possible ; conserver un identifiant/alias de provenance afin que l'utilisateur sache qu'il s'agit d'une conversion.
- Ne pas mapper `tom` vers `cymbals`.

### Identités indépendantes
- `acid_1` reprend l'ancien Acid ; `acid_2` reçoit un nouveau `trackId`, `instrumentId`, `patternId`, seed et paramètres.
- `lead_1` reprend l'ancien Lead ; `lead_2` reçoit les mêmes identifiants indépendants.
- Les patterns ne doivent jamais partager le même objet, tableau `steps`, seed mutable ou état de générateur.
- Une génération locale ne doit toucher que la piste cible ; la génération globale doit respecter les locks.

## 5. Contrat minimal du générateur spécialisé

Le modèle de piste existant contient déjà `generator.type/id/params`, `pattern`, `instrument` et `midi`. Le type `manual` par défaut ne satisfait pas le produit attendu.

Chaque stratégie doit fournir au minimum :
- `generate(context, rng) -> pattern + report` : sortie non vide, bornée, valide et spécialisée au rôle ;
- `mutate(pattern, context, rng) -> pattern + report` : variation contrôlée qui conserve l'identité ;
- `evolve(pattern, context, rng) -> pattern + report` : développement temporel contrôlé, sans dérive incohérente ;
- `validate(pattern, context) -> diagnostics` : contraintes spécifiques au rôle ;
- seed déterministe indépendante par piste et par opération ;
- aucun accès mutable aux patterns d'autres pistes ;
- rapport expliquant les décisions musicales (densité, accents, phrase, articulation, relations de composition).

Le contexte commun peut inclure style, BPM, gamme, root, énergie, densité, mesures, contraintes de composition et événements des autres pistes sous forme de lecture seule. La coordination globale orchestre les générateurs ; elle ne les remplace pas.

## 6. Matrice d'acceptation avant standalone

| Test | Attendu |
|---|---|
| Génération par rôle | chaque rôle produit un pattern non vide et musicalement typé |
| Déterminisme | même rôle + même contexte + même seed = résultat identique |
| Indépendance | régénérer une piste ne modifie aucune autre piste |
| Acid 1/2, Lead 1/2 | seeds, patterns, paramètres et identifiants indépendants |
| Lock | génération locale/globale ne touche pas une piste verrouillée |
| Mutation/évolution | changements contrôlés, identité et contraintes conservées |
| Coordination | relations musicales cohérentes sans écraser les locks |
| Persistance | save/reload préserve patterns, seeds, générateurs, paramètres, locks |
| Migration V2.2 | six rôles importés sans perte ; HAT partitionné et vérifié |
| Legacy V3 tom | conversion vers Percussion sans perte ni confusion Cymbals |
| MIDI | 13 canaux exacts ; événements de chaque rôle et export SMF conformes |
| Compatibilité | tests/golden V2.2 strictement inchangés et verts |
| Écoute | validation humaine de patterns représentatifs avant livraison produit |

## 7. Décision de séquencement

1. Corriger le contrat des rôles (Cymbals à la place de Tom) et ses tests.
2. Implémenter la migration de schéma isolément, avec fixtures V2.2 et anciens projets MIDI13.
3. Ajouter le registre/contrat de générateurs et ses tests génériques.
4. Porter les six générateurs historiques vers des stratégies V3, sans changer V2.
5. Construire les nouveaux générateurs Bass, Snare, Open/Closed Hat, Shaker, Cymbals, Acid 2 et Lead 2.
6. Brancher la génération dans « Séquences » ; garder la grille comme visualisation/édition secondaire.
7. Valider variations, évolution, locks, save/reload, MIDI, CI et écoute avant tout standalone.

## 8. Limites de preuve à cette étape

- Ce document est une analyse statique des sources et tests ; aucun test runtime n'a été exécuté dans cet audit.
- Les tests actuels du modèle MIDI13 prouvent la structure, les identifiants, les patterns indépendants et le round-trip JSON sur un projet V3 créé manuellement ; ils ne prouvent pas la génération automatique des 13 parties.
- Le moteur audio V2 ne prouve pas le rendu audio des 13 rôles V3.
- Les tests MIDI simulés ne prouvent pas une réception sur Ableton ou matériel.
- Aucun standalone génératif n'est livré.
