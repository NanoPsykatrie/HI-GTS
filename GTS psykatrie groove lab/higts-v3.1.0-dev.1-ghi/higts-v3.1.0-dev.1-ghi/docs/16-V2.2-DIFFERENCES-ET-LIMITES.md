# v2.2 (candidate) — différences avec la v2.1 et limites restantes

Référence v2.1 : **jamais modifiée** (copie de travail séparée ; copies figées de `engine.js`, `styles.js`, `audio.js` dans `tests/ref-v21/` pour les tests de comparaison).

## Fichiers modifiés (src → reconstruits dans index.html et dist/artifact-fragment.html par `node build.js`)
| Fichier | Changement | Correctif |
|---|---|---|
| src/engine.js | `sanitizeState` (validation/assainissement), bornes de sécurité dans `midiTrack`, constantes `B1_*`, calcul de distance swinguée dans `stepEvent`, `GTS_VERSION` | B4, B1 |
| src/ui1.js | `structLocked/structBlocked/syncStructLock`, gardes sur Gen / Mut / Longueur | B3 |
| src/ui2.js | import et démarrage via `sanitizeState` (`adoptState`, `loadSaved`, quarantaine `pgl1.corrupt`), gardes (style, seed, générer, muter, macros, morph, dériver), « Capturer l'évolué » met aussi à jour la base de retour (D4), message de verrouillage, `midiStopAll` au changement de sortie | B4, B3, B2 |
| src/audio.js | `midiSend` → file logicielle, `midiPump`, `midiStopAll`, `MIDI_HORIZON_MS`, redémarrage après le dernier horodatage confié, bornes de sécurité | B2, B4 |
Nouveaux : `tests/run-all.sh`, `tests/` (golden, test-golden, test-b1, test-b4, test-b2-unit, test-browser-b2/b3/b4, ref-v21/), `tools/make-golden.js`, docs 14–19 (rapports, cartographie, différences, compatibilité JSON, reproduction, passation V3). **Inchangés** : styles.js, head.html, génération, mutation, évolution, morph, export (hors durées B1), formats de projet.

## Changements de comportement visibles par l'utilisateur
1. Un projet importé/restauré invalide est **refusé avec un message qui nomme le champ** (l'état courant reste intact) ; les valeurs hors plage sont ramenées dans la plage avec une note ; un localStorage invalide est mis de côté (`pgl1.corrupt`) et l'application démarre sur un projet neuf.
2. Pendant une lecture **avec évolution**, style / seed / Tout générer / Muter tout / Gen / Mut / Longueur / macros / morph / dériver sont verrouillés (message). Lock, Mute, réglages d'évolution, tempo, swing… restent actifs. Sans évolution : inchangé.
3. « Capturer l'évolué » met aussi à jour la base de retour d'évolution.
4. Swing élevé : les notes monophoniques qui se chevauchaient (non-legato) sont raccourcies ; les slides gardent ≥ 2,4 ticks de recouvrement. **Swing 50 et 54 % : exports identiques octet pour octet à la v2.1 ; swing 55 % : 7 des 48 combinaisons du golden changent, en durée seulement** (écart planifié, voir docs/14 B1).
5. Sortie MIDI : messages confiés au port ≤ 60 ms à l'avance ; arrêt plus net (voir docs/14 B2).

## À valider sur matériel réel (rien de ceci n'a été mesuré hors simulation) — liste complète H1–H10 : docs/18 §5
- **B2 non validé pour le concert.** Mesurer avec la page de diagnostic MIDI : Note-On délivrés après Stop, effet réel de `clear()` (sortie dédiée), clics/glitches des notes de durée nulle, horizon 30/60/90/120 ms (constante `MIDI_HORIZON_MS`).
- **D1** : recouvrement legato 2,4 ticks et silence de 2 ticks (constantes `B1_*` dans engine.js) à l'oreille sur MB33 / Sub Phatty (+ K-2, Crave).
- Comportement Web MIDI sur les navigateurs / pilotes / interfaces réels du studio.

## Dettes et points ouverts (non traités par la v2.2)
- `nextOnDist` ignore la probabilité de pas (B1 hors périmètre).
- Décocher « évolution » pendant une lecture évolutive n'arrête pas l'évolution en cours ; cocher pendant une lecture non évolutive n'agit qu'à la lecture suivante (comportement v2.1, mesuré et documenté, test B3-6).
- Aucun vrai projet v1 disponible pour tester la migration (cas v1 simulé uniquement).
- Moteurs de styles : voir docs/15 (acid/hardtek = `genLegacy` ; aucune coordination entre pistes pour les 4 styles — deux problèmes distincts).
- Trou de notes possible au changement de sortie MIDI en lecture (messages en file abandonnés ; docs/14).
- Page de diagnostic MIDI (hors GTS) : points A–D de la clôture ChatGPT non traités.
- `evo.ret` hors des valeurs du menu est accepté (menu vide).
