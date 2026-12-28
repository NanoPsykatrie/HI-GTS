# Journal d'implémentation V3 — modèle MIDI13

**Date :** 2026-12-28  
**Branche :** `feat/v3-13-generative-sequencers-2026-12-28`  
**Statut :** premier lot runtime implémenté ; exécution CI en attente. Le workflow d'intégration a été étendu à cette branche pour déclencher la suite sur les prochains pushs.

## Lot A1 — contrat des 13 rôles

Le modèle canonique `TrackModel.ROLES` est maintenant :

`kick, bass, snare, clap, closed_hat, open_hat, shaker, cymbals, percussion, acid_1, acid_2, lead_1, lead_2`

Le constructeur `ProjectModel` expose les labels et familles correspondants. Le mapping par ordre reste strictement canal MIDI 1–13 ; Cymbals est donc canal 8 et Percussion canal 9.

Le rôle `tom` est retiré des rôles canoniques mais reste accepté par `TrackModel.LEGACY_ROLES` afin que les données historiques puissent être lues pendant migration. Le rôle TOM n'est pas réinterprété comme Cymbals.

## Lot A2 — migration d'anciens projets MIDI13

`ProjectModel.migrateLegacy13(input)` reconnaît l'ancien ordre de 13 rôles où TOM occupait l'index/canal 8.

Migration :
- crée une piste Cymbals distincte, vide, au canal 8 ;
- maintient la piste Percussion au canal 9 ;
- archive la piste TOM normalisée complète (identifiants, générateur, pattern, instrument, mixer et route) dans `Percussion.generator.params.legacyTomTrack` ;
- conserve l'identifiant d'instrument du TOM sur la nouvelle piste Cymbals pour ne pas casser un éventuel binding d'instance ; le pattern reste vide et n'est pas joué comme cymbale ;
- renvoie un diagnostic explicite indiquant que la conversion musicale du contenu TOM dans les voix Percussion reste à traiter.

La migration est non destructive vis-à-vis du pattern TOM, déterministe et idempotente. Elle ne tente pas de fusionner automatiquement deux patterns mono-événement en un seul pattern Percussion, ce qui pourrait perdre des frappes en cas de collisions.

Le chargement via `Midi13UI.hydrate()` exécute maintenant cette migration avant de valider le projet canonique.

## Fichiers modifiés

- `src/v3/track-model.js`
- `src/v3/project-model.js`
- `src/ui8-midi13.js`
- `tests/v3/test-track-model.js`
- `tests/v3/test-project-model.js`
- `tests/v3/test-midi13-ui.js`
- `tests/v3/test-browser-midi13.js`

## Tests ajoutés / adaptés

- ordre exact des 13 rôles canoniques ;
- TOM accepté comme alias legacy mais non canonique ;
- migration d'un projet TOM historique vers Cymbals/Percussion ;
- conservation vérifiable du pattern TOM dans les données legacy ;
- migration idempotente ;
- rechargement UI d'un ancien JSON avec migration ;
- assertion navigateur du nouvel ordre des rôles.

## État de preuve

- **Code :** présent sur la branche.
- **Tests :** ajoutés/modifiés, mais pas encore exécutés dans cet environnement.
- **CI GitHub :** le filtre push du workflow `.github/workflows/higts-dev4.yml` inclut désormais cette branche ; aucun run associé au HEAD courant n'est encore remonté par l'API au moment de la vérification.
- **Compatibilité V2.2 :** aucun fichier moteur V2 modifié ; le garde-fou V2.2 doit néanmoins être exécuté avant de qualifier le lot de validé.
- **Génération musicale :** non implémentée dans ce lot. Les 13 pistes MIDI restent des pistes modèle/édition, pas les 13 générateurs attendus.
- **Audio matériel / Ableton :** aucune nouvelle preuve.

## Prochaine tranche

1. Obtenir un run complet de `tests/run-all.sh` sur ce HEAD.
2. Corriger tout échec de compilation, modèle, migration ou transport.
3. Définir le contrat runtime du registre de générateurs et les tests génériques.
4. Porter/générer d'abord un premier petit groupe instrumental dans la section « Séquences » avant d'étendre aux 13 rôles.
