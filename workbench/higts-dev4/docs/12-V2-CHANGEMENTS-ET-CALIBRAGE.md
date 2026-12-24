# 12 — v2 : changements, règles des moteurs Acidcore / Tribe, calibrage

Les docs 01–10 décrivent la **v1**. Ce document donne les écarts v2 ; en cas de contradiction, c'est lui qui fait foi. Le plan est dans `11-PLAN-TECHNIQUE-PRIORISE.md`.

## 1. Ce qui change (résumé)
| Domaine | v2 |
|---|---|
| Moteurs | Registre `ENGINES` (`registerEngine`). `src/styles.js` : moteurs **Acidcore** (clé `core`) et **Tribe** (clé `tribe`). Acid Tekno et Hardtek : toujours `genLegacy` (v1). |
| Macros « Caractère » | `S.char {stab, vari, cplx, chaos}` (0..1). Effet sur la génération : moteurs v2 seulement. `stab` règle aussi la résistance du noyau (`t.core`) à la mutation. |
| Aléatoire | un flux par piste (`trackRng`, graine `h32`) : régénérer ou verrouiller une piste n'altère pas les autres. `hash01` (FNV-1a) pour les probabilités sans état. |
| Évolution | fonctions pures `playState`, `evoBar`, `tickEvents` : lecture et export utilisent le même code. `S` n'est jamais modifié. Options : fréquence par piste (`evoEvery`), activation par piste (`evo`), retour au pattern initial (`evo.ret`, mesures), couches (`evo.layers` : toutes les pistes sauf kick entrent/sortent via `t.off`). « Capturer l'évolué » copie l'état courant dans la base. |
| Polymétrie | `cycleSteps` / `cycleBars` (PPCM des longueurs des pistes non muettes) ; export « Cycle exact (PPCM) » ; message d'alignement sous les réglages. Limite : 256 mesures. |
| Notes monophoniques | `GATE_GAP`, `nextOnDist` : aucune note ne recouvre la suivante d'une piste monophonique. Seul un slide vers une hauteur **différente** recouvre (1,12 pas). Gate par pas pour acid (`l > 1`). |
| Annuler / rétablir | 40 niveaux (instantanés JSON), Ctrl+Z / Ctrl+Y / Ctrl+Maj+Z. |
| Projet | `v:2`. `migrate()` charge les projets v1 (`v:1`). |
| Exemples | 7 (ajout : évolution Acidcore, Tribe avec couches). |
| Tests | `test-engine.js` 41, `test-v2.js` 30, `test-browser-v2.js` (Playwright, optionnel), `validate-midi.py`. |

## 2. Acidcore : règles encodées (hypothèses)
Réglages initiaux : 190 BPM (valeur du preset de style), `char = {stab .8, vari .35, cplx .55, chaos .15}`, `layout = acid 32, lead 32, perc 16`, évolution `bars 2, amt .12, ret 8`.
| Piste | Règle |
|---|---|
| kick | 4/4 martelé (pas 0, 4, 8, 12, vélocité 118) ; double-kick aux pas 14–15 avec probabilité `.1 + .35·vari` ; pas 10 avec `chaos·.4`. |
| clap | pas 4 et 12 (106) ; roulement aux pas ≥ 13 avec probabilité `cplx·.5` ; pas 7 fantôme avec `chaos·.3`. |
| hat | ouvert sur chaque contretemps de croche (pas 2, 6, 10, 14) ; pas impairs fermés avec probabilité `.55 + .4·densité`. |
| acid | 2 mesures (32 pas). Cellule de 4 ou 8 pas (8 avec probabilité `.3 + .4·cplx`) répétée sur la mesure ; notes de la cellule : tonique ou, avec probabilité `.15 + .5·cplx`, degré de **tension** (b2, b5, b6 = degrés 1, 4, 6 de la gamme « Acidcore »). Accents selon un de 4 gabarits syncopés. 1 à 3 slides (`1 + round(2·cplx)`) entre notes différentes. Mesure 2 = mesure 1 recopiée, chaque pas rejoué avec probabilité `1 − stab`. Fin de mesure 1 : phrase **ouverte** (n'aboutit pas) ; fin de mesure 2 : **résolution** tension → b2 → tonique accentuée en slide. |
| noyau | positions de la cellule et des accents protégés (`t.core`). |
Pistes `perc` et `lead` : générateur v1.

## 3. Tribe : règles encodées (hypothèses)
Réglages initiaux : `char = {stab .7, vari .4, cplx .6, chaos .2}`, `layout = perc 24, lead 20, acid 16`, évolution `bars 4, amt .2, ret 16, layers 1`. Cycle complet : PPCM(16, 16, 16, 24, 16, 20) = 240 pas = **15 mesures**.
| Piste | Règle |
|---|---|
| kick | pas 0 et 8 ; syncopes aux pas 3, 6, 11, 14 avec probabilité `.25 + .45·cplx` ; fantômes aux pas 7, 15 avec `chaos·.4`. Noyau : pas 0, 8. |
| clap | pas 12 ; pas 4 avec probabilité 55 % ; pas 6 et 11 fantômes avec `cplx·.2`. |
| hat | accent à chaque début de groupe 3+3+2+3+3+2 (pas 0, 3, 6, 8, 11, 14) ; hat ouvert au pas 14 (60 %) ; remplissage `.5 + .45·densité`. |
| perc | 24 pas. Composition additive aléatoire (groupes de 3, 3, 3, 2, 4) : tom grave au début de chaque groupe, levée avant le suivant avec probabilité `.35 + .4·cplx` ; deuxième cycle indépendant (groupes de 2, 3, 5), décalé d'une rotation aléatoire : contre-rythme. |
| acid | 16 pas : basse rare calée sur 3+3+2 (tonique au pas 0, autres débuts de groupe avec `.5 + .5·densité`) ; gate = taille du groupe. |
| lead | 20 pas : stabs sur un découpage additif (3, 4, 5) ; notes de {0, 2, 4, 7}, gate 2–3. |
Évolution attendue : par couches (entrées/sorties) plus que par mutation de notes.

## 4. Fichiers modifiés par rapport à la v1
`engine.js` (registre, macros, évolution pure, cycle, gates, undo-support, migration), `styles.js` (nouveau), `audio.js` (scheduler sur `tickEvents`), `ui1.js`, `ui2.js`, `head.html` (panneaux Caractère, Évolution, Cycle, Annuler), `build.js`, `dev.html`. `serve.js` et `standalone-shim.js` inchangés. Aucune fonctionnalité v1 retirée.

## 5. Limites v2 (à ne pas oublier)
- Rien n'a été **écouté** ni envoyé à du matériel. Les moteurs sont des hypothèses encodées, validées seulement par des propriétés mesurables (densités, longueurs, absence de chevauchement).
- Les 71 assertions sont écrites par le même auteur que le code : elles protègent contre les régressions, elles ne prouvent pas la justesse musicale.
- Les seeds v1 ne redonnent pas les mêmes patterns en v2 (un flux aléatoire par piste, nouveaux moteurs).
- Acid Tekno et Hardtek : macros sans effet sur la génération.

## 6. Comment calibrer (ce dont Claude a besoin de toi)
Claude n'écoute pas l'audio : il lit des **structures**. Les retours les plus utiles, par ordre d'efficacité :
1. **Des fichiers .mid de patterns que tu juges justes** (RS7000, MPC, Ableton), même 3–5 par style, une piste par fichier si possible. Ils permettent de mesurer densité, accents, syncopes, longueurs de boucles, relations kick/basse — c'est la base du futur « Musical DNA ».
2. **Des règles dites avec des pas** : « le kick ne double jamais avant le pas 14 », « la 303 sonne acidcore quand ≥ 90 % des pas sont joués et que l'accent tombe sur 3, 6, 10 », « la perc tribe tourne en 24 mais la basse reste fixe ».
3. **Des références nommées** (3 morceaux par style, avec minutage et ce qu'il faut y observer : tempo, présence du kick brisé, comment la 303 évolue). Claude ne peut pas les écouter, mais ton commentaire précis les rend exploitables.
4. **Des retours sur un export précis** : seed + style + piste + ce qui ne va pas, formulés en pas, en notes ou en densité (« le clap est trop plein », « la résolution arrive trop tôt »).
5. Réponses aux questions ouvertes : goulot principal (rythmique, mélodie, évolution), plage de notes par machine, format de pattern MPC X voulu, câblage MIDI réel.
