# GROK — contre-audit M2 MIDI-first 13 parties (lecture seule)

Date : 2026-12-28  
Cible : branche `feat/m2-midi13-live-output-2026-12-28`  
Base : `feat/m1b-midi13-editor-ui-2026-12-28` (HEAD M1b `a5e8ae8c283fcbd3f44cabb3ea0ca325904c294f`)  
Mode : READ-ONLY. Aucun commit, aucune écriture, aucun merge, aucune PR créée par toi.  
Ableton / loopMIDI / matériel : non testés par cette mission.

## Objectif
Auditer l'implémentation M2 qui raccorde le projet V3 canonique à 13 parties à une sortie Web MIDI via un scheduler séparé du transport V2.2. Vérifier la justesse du code, les tests, les risques de notes bloquées et la polyphonie Lead. Ne pas confondre simulation/fake output avec réception Ableton.

## Fichiers à examiner
- `workbench/higts-dev4/src/v3/midi13-live.js`
- `workbench/higts-dev4/src/v3/track-model.js`
- `workbench/higts-dev4/src/ui8-midi13.js`
- `workbench/higts-dev4/src/v3/project-model.js`
- `workbench/higts-dev4/src/v3/serialize.js`
- `workbench/higts-dev4/build.js`
- `workbench/higts-dev4/tests/v3/load.js`
- `workbench/higts-dev4/tests/v3/test-midi13-live.js`
- `workbench/higts-dev4/tests/v3/test-midi13-ui.js`
- `workbench/higts-dev4/tests/run-all.sh`
- `.github/workflows/higts-dev4.yml`

## Vérifications obligatoires
1. **Isolation V2.2** : aucune mutation de `S.tracks`, aucun patch du `tickEvents` global, aucun conflit de timer/transport avec le séquenceur V2.
2. **13 parties** : ordre exact, channels 1–13 (MIDI status bytes corrects), pistes mute/disabled/MIDI-disabled respectées, patterns de longueur différente et boucle par modulo.
3. **Tempo/timing** : 16th step = `60000 / BPM / 4`, lookahead et timestamps Web MIDI cohérents avec `performance.now()`; offsets/durations et retard de pump analysés.
4. **Note lifecycle** : Note-On et Note-Off horodatés, stop en présence de Note-On déjà confiés au port mais futurs, notes longues, répétitions de même pitch, sortie déconnectée, exceptions de `output.send`, double stop, redémarrage après stop. Déterminer si la stratégie actuelle évite réellement les stuck notes sans prétendre au hardware.
5. **CC123** : justifier la portée des 16 canaux, ordre temporel avec les Note-Off, et risques de couper des instruments non-HI-GTS partageant le même port.
6. **Polyphonie** : `notes[]` limité à LEAD 1/2, sanitization (0–127, max 8, dédoublonnage), persistance JSON, fallback mono-note. Vérifier l'édition UI des accords et leur affichage/rechargement.
7. **Sécurité/robustesse UI** : permission Web MIDI seulement sur action explicite, absence de Web MIDI gérée, débranchement/rebranchement, état des boutons, chargement de projet pendant lecture.
8. **Bundle/CI** : ordre du module dans V3_CORE et harness, test enregistré, workflow déclenché sur PR M2, résultat CI au SHA exact.
9. **Tests manquants** : fournir une liste classée P0/P1/P2, avec tests déterministes précis à ajouter.
10. **Statut** : séparer OBSERVÉ DANS LE CODE / TESTÉ EN FAKE PORT / CI / NAVIGATEUR / ABLETON-MATÉRIEL. Toute affirmation doit citer fichier + fonction/zone ou test précis.

## Format de sortie
- SHA exact audité et base.
- Verdict global : ACCEPTABLE / ACCEPTABLE SOUS CONDITIONS / REJETÉ.
- Tableau P0/P1/P2 : constat, preuve, impact, correction minimale.
- Résultat des tests et CI avec run ID + SHA ; si logs non accessibles, le dire.
- Scénarios de test complémentaires.
- Limites explicites : aucun test Ableton/loopMIDI si non réalisé.

Ne modifie rien. Ne propose pas de merge. Ne déclare jamais « 13 sorties validées dans Ableton » sur la base de fake ports ou de CI.
