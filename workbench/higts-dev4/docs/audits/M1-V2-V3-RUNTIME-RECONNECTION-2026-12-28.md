# M1 — audit de raccordement runtime V2.2 / V3
Date : 2026-12-28
Branche : `feat/midi-first-13-role-model-2026-12-28`
PR : #81 (Draft)
Base : `14ac5b39f350763f9d143448a8b02db74f44557f`
Head audité : `1bedc337f724ae06bf149c406e8c9224da55e5b2`

## Verdict

Le commit M1 actuel établit un vocabulaire canonique V3 de 13 rôles, mais ne crée pas encore 13 parties utilisables dans le séquenceur principal. Il ne faut donc pas déclarer M1 terminé.

## Constat vérifié dans le code à la base #78 / head #81

1. `src/engine.js` est toujours le moteur V2.2 : `TRACK_DEFS` contient exactement six pistes (`kick`, `clap`, `hat`, `perc`, `acid`, `lead`).
2. `newState()` construit `S.tracks` exclusivement depuis ces six définitions.
3. `sanitizeState()` rejette tout projet dont `tracks.length !== TRACK_DEFS.length`, puis valide chaque position contre l'identifiant correspondant. Changer seulement `TRACK_DEFS` ferait donc peser un risque direct sur le chargement des anciens projets.
4. `applyStyle()`, les générateurs, `mutateTrack()`, `stepEvent()`, `tickEvents()` et `exportFiles()` contiennent encore des comportements/identifiants V2 spécifiques (`hat`, `perc`, `acid`, `lead`). Le moteur V2 n'est pas encore un moteur 13 parties.
5. Le nouveau `TrackModel.ROLES` V3 est une liste de rôles autorisés, pas un constructeur de 13 pistes au démarrage. Il ne modifie ni `S.tracks` V2 ni le nombre de pistes affichées dans l'interface legacy.
6. Le schéma d'étape V3 conserve un seul champ `note` par pas. Il ne permet donc pas encore des accords / notes simultanées dans LEAD 1 et LEAD 2.
7. Le chemin MIDI live V2.2 décrit dans l'audit M0 reste distinct du modèle V3. Aucun adaptateur V3 live n'est introduit par ce M1.

## Découpage d'implémentation à respecter

### M1a — modèle de projet 13 pistes, sans casser V2

- Ajouter un constructeur/migrateur V3 explicite qui crée les 13 identifiants de piste stables, chacun avec son propre pattern, instrument et route MIDI.
- Garder le chargement V2.2 six pistes inchangé : ne pas forcer un projet V2 à devenir un tableau V2 de 13 pistes.
- Ne pas modifier le contrat strict `sanitizeState()` V2 en place pour lui faire accepter arbitrairement 13 pistes.
- Le projet V3 neuf doit contenir exactement les 13 rôles attendus, dans l'ordre contractuel :
  `kick, bass, snare, clap, closed_hat, open_hat, shaker, tom, percussion, acid_1, acid_2, lead_1, lead_2`.
- Chaque partie doit avoir un `trackId`, un `instrumentId`, un `patternId` et une configuration MIDI distincts.
- Les 13 pistes doivent être réellement visibles et adressables dans une surface UI V3 ; un simple tableau de rôles ne satisfait pas ce critère.

### Migration V2 non destructive

- `kick` → `kick`, `clap` → `clap`.
- `hat` → `closed_hat` et `open_hat` par séparation des articulations GM connues (42 fermé, 46 ouvert) si et seulement si chaque step peut être attribué sans ambiguïté. Ne pas dupliquer toute la phrase sur les deux pistes.
- `perc` → `percussion` en conservant exactement le pattern source. Ne pas inventer une équivalence TOM ou SHAKER.
- `acid` → `acid_1` avec pattern conservé ; `acid_2` est une nouvelle piste indépendante vide.
- `lead` → `lead_1` avec pattern conservé ; `lead_2` est une nouvelle piste indépendante vide.
- `bass`, `snare`, `shaker`, `tom` sont créées comme nouvelles pistes sans copier arbitrairement le contenu d'une autre piste.
- Conserver les données V2 originales intactes ou fournir une conversion réversible/traçable. Toute note non attribuable doit être préservée dans les données source, pas supprimée silencieusement.

### Acceptation minimale M1

- Test projet V3 neuf : 13 pistes exactement, ordre et IDs exacts, patterns indépendants.
- Test migration V2 : les six pistes source sont toutes préservées, avec les mappings ci-dessus et aucun clonage arbitraire.
- Test round-trip JSON V3 : sauvegarder/recharger conserve 13 IDs, 13 patterns, notes, longueurs, mute/solo, instruments et routes MIDI.
- Test compatibilité V2 : fixtures V2 valides toujours chargeables et inchangées.
- Test UI : les 13 parties apparaissent, sont sélectionnables et modifiables indépendamment.
- Ces tests restent des tests logiciels. Ils ne constituent pas une preuve de réception MIDI dans Ableton.

## Dépendances après M1

- M2 : événements polyphoniques/notes simultanées, identité d'événement stable et adaptateur scheduler V3 → MIDI live. ACID 1/2 doivent émettre deux lignes indépendantes ; LEAD 1/2 doivent pouvoir émettre plusieurs notes simultanées.
- M3 : cycle Note-On/Note-Off, Stop/panic/port-loss et export SMF 13 pistes.
- M4 : save/reload approfondi et round-trip.
- M5 : test navigateur réel, port virtuel Windows puis réception Ableton Live 12.
- M6 : qualité des sons internes, presets SEED et GHI ; explicitement après la livraison MIDI-first.

## Garde-fous

- Pas de merge, pas de promotion main/baseline.
- Ne pas réécrire globalement V2.2.
- Pas de preuve Ableton revendiquée sans essai réel de réception.
- Les tests simulés ne prouvent ni le port MIDI Windows ni l'intégration Ableton.
