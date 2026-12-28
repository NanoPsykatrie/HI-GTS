# MISSION GROK — HI-GTS M1a : vrai projet V3 MIDI-first à 13 parties
Date : 2026-12-28
Dépôt : NanoPsykatrie/HI-GTS
PR de travail : #81 (Draft, ne pas merger)
Branche cible : feat/midi-first-13-role-model-2026-12-28
HEAD de départ attendu : 184158dbd6f9559d0617dae55dda5ee638882541
Base technique de la pile : PR #78, SHA 14ac5b39f350763f9d143448a8b02db74f44557f
Mission : implémentation ciblée + tests ; pas un audit documentaire supplémentaire.

## Contexte vérifié
- L'utilisateur a confirmé la réception du MIDI actuel dans Ableton Live 12 via loopMIDI. Le flux actuellement reçu correspond à l'ancien chemin V2.2 à six pistes. Ne pas le présenter comme les 13 parties.
- PR #81 ajoute les 13 rôles à TrackModel, mais le constat d'audit dans `docs/audits/M1-V2-V3-RUNTIME-RECONNECTION-2026-12-28.md` montre que le séquenceur principal reste V2.2 à six pistes.
- `src/engine.js` et son `TRACK_DEFS`, `newState()`, `sanitizeState()`, générateurs, `tickEvents()` et export V2 ne doivent pas être convertis brutalement en 13 pistes.
- `src/v3/serialize.js` sait déjà conserver `v3tracks` et `v3instances` en champs dormants ; `TrackModel.ROLES` expose les 13 identités, mais aucun constructeur de projet V3 complet ne les instancie au démarrage et aucune UI principale ne les édite.
- L'utilisateur a demandé MIDI-first ; qualité SEED/GHI et redesign des sons internes restent après la livraison MIDI-first.

## Cible exacte M1a
Créer un vrai projet V3 indépendant de l'état V2, contenant exactement 13 parties, dans cet ordre et avec ces IDs :
1. kick
2. bass
3. snare
4. clap
5. closed_hat
6. open_hat
7. shaker
8. tom
9. percussion
10. acid_1
11. acid_2
12. lead_1
13. lead_2

Chaque partie doit posséder :
- trackId stable et unique ;
- instrumentId stable et unique ;
- patternId stable et unique ;
- pattern/steps propre, jamais partagé par référence avec une autre piste ;
- instrument/family/engine/preset/params ;
- mixer indépendant (gain, pan, mute, solo) ;
- route MIDI propre avec canal 1–13 (un canal par partie sur le même port loopMIDI ; aucun partage global du canal 10 pour les drums).
- Les hats/shaker/percussion doivent pouvoir être déclarés sample-first ; ne pas inventer ni intégrer des samples audio si aucun asset n'existe.

## Architecture et garde-fous impératifs
1. NE PAS modifier le comportement V2.2 : pas de modification de `TRACK_DEFS`, `newState()`, `sanitizeState()`, `tickEvents()`, `midiSend()`, scheduler, générateurs ou export V2 pour faire entrer 13 pistes.
2. Ajouter un module pur et explicite, par exemple `src/v3/project-model.js`, chargé dans `build.js` avant `serialize.js` si nécessaire.
3. API recommandée (noms libres si justifiés) :
   - `createProjectV3(options?)` → état projet V3 à 13 pistes ;
   - `migrateV2ToV3(v2State, options?)` → résultat structuré {ok, state, notes, preservedSource?} ;
   - `assertCanonical13(tracks)` → vérifie exactement les 13 IDs dans l'ordre, les identifiants uniques et l'indépendance des patterns.
4. Le constructeur doit attribuer des IDs déterministes et uniques, par exemple `track:kick`, `instrument:kick`, `pattern:kick`, avec stratégie de namespace documentée si plusieurs projets coexistent.
5. Les 13 pistes doivent être valides avec `TrackModel.sanitize`. Le projet doit être explicitement marqué V3 sans corrompre l'état V2 encapsulé nécessaire à la compatibilité de l'application.
6. L'intégration save/load doit passer par le canon existant `GTS3.toProject` / `GTS3.sanitizeProject`, sans faire disparaître les champs V3. Ajouter un round-trip test JSON réel.
7. Ne pas brancher encore le scheduler live V3, ne pas prétendre à l'émission Ableton des 13 parties dans M1a. Ce sera M2/M5.
8. Ne pas prétendre à une UI éditable si seule une liste de rôles est ajoutée. M1a doit fournir le modèle et une surface de projet V3 réellement sélectionnable/éditable OU isoler clairement cette intégration UI dans un sous-jalon M1b, avec une justification et aucun faux succès. Priorité : modèle/persistence d'abord, UI ensuite dans une PR empilée si nécessaire.
9. Ne pas changer le flux MIDI V2.2 six pistes qui vient d'être confirmé par l'utilisateur.

## Migration V2 non destructive
- kick → kick ; clap → clap.
- hat → closed_hat / open_hat uniquement en séparant les notes MIDI 42 (closed) et 46 (open) si le code source permet de prouver l'articulation note par note. Ne pas copier toute la piste sur les deux.
- perc → percussion en conservant exactement les steps/pitches/durations/velocities ; ne pas réinterpréter en shaker ou tom.
- acid → acid_1 avec pattern exact ; acid_2 vide, patternId distinct.
- lead → lead_1 avec pattern exact ; lead_2 vide, patternId distinct.
- bass, snare, shaker, tom : pistes neuves vides.
- Toute articulation hat non reconnue (autre que 42/46) doit être conservée dans un conteneur/source de migration explicite, avec note d'avertissement ; aucune perte silencieuse.
- Conserver l'état V2 source complet dans un champ d'origine ou un mécanisme réversible. Ne jamais muter l'objet V2 reçu.
- Ne pas supposer que le champ legacy `steps[].n` est directement une note MIDI : vérifier sa sémantique et le mapping effectif avant toute conversion.

## Tests obligatoires
- 13 IDs exacts, ordre exact, 13 trackId/instrumentId/patternId uniques.
- Pattern steps indépendants par identité (pas d'alias d'objet ou de tableau).
- Canaux MIDI 1–13, un par piste, pas de canal partagé.
- Familles attendues : drums dédiés ; closed_hat/open_hat/shaker/percussion sample-first ; bass/acid/lead synth.
- Migration fixture V2 : contenu de chaque piste préservé ; split hat exact 42/46 ; notes ambiguës préservées ; acid_2 et lead_2 vides ; aucune mutation de la source V2.
- Round-trip `toProject → JSON.stringify/parse → sanitizeProject` : 13 pistes, IDs, patterns, instruments, mixer et MIDI inchangés.
- Compatibilité : `test-v2-intact.js` et toutes les suites V2 inchangées.
- Tests ciblés lancés et sortie brute fournie ; CI PR complète attendue.
- Si Playwright disponible, test navigateur du projet V3 ; sinon déclarer explicitement SKIP.
- Aucun test de réception loopMIDI/Ableton n'est demandé à Grok dans cette mission, et aucun résultat simulé ne doit être présenté comme test matériel.

## Livrable demandé
1. Travailler sur une branche dédiée empilée depuis le HEAD exact attendu (ou signaler si HEAD a avancé ; ne jamais écraser).
2. Commit(s) ciblés, PR Draft empilée sur #81, sans merge.
3. Rapport : base SHA, HEAD final SHA, fichiers modifiés, diffstat, commandes exactes, sorties brutes des tests, CI run IDs/statuts, limites.
4. Statuts séparés : code présent / tests unitaires / navigateur / Ableton non testé.
5. Liste explicite des pertes impossibles, avertissements migration et décisions non résolues.
6. Ne pas toucher main, ne pas rebaser/forcer, ne pas fusionner #81, #78 ou autre PR.

## Hors périmètre
- M2 scheduler/adaptateur V3 live MIDI ;
- notes simultanées polyphoniques Lead ;
- Note-Off/Stop/port-loss V3 ;
- export SMF 13 pistes ;
- sons internes, presets SEED, GHI ;
- changements BPM ;
- redesign global UI ou moteur V2.

Commence par vérifier le HEAD et le diff de #81, puis implémente uniquement ce périmètre. Si une contrainte n'est pas réalisable sans toucher V2, arrête-toi et rapporte le blocage au lieu de contourner le garde-fou.
