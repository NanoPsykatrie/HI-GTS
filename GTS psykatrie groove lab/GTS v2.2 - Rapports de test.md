# v2.2 — Rapports de test par correctif

Version de travail : **v2.2 (candidate)**. La v2.1 de référence n'est jamais modifiée. Ordre des correctifs : **B4 → B3 → B1 → B2**.
Fichiers de référence (golden) : `tests/golden/golden-v21.json`, générés par `tools/make-golden.js` **à partir de la v2.1** (jamais du moteur v2.2).
Garde-fou transversal : `node tests/test-golden.js` — 144 exports (4 styles × 6 seeds × swing 50/54/55 × 8 mesures × évolution 0/1, SMF + événements) et 24 états générés/mutés doivent rester **identiques octet pour octet (sha256)** à la v2.1.

## Lecture des chiffres (ce que mesure chaque nombre)
| Nombre | Ce qu'il mesure | Où |
|---|---|---|
| **88** | assertions historiques : 41 (`test-engine`) + 30 (`test-v2`) + 17 (`test-v21`) | tests/ |
| **144** | combinaisons du golden : 4 styles × 6 seeds × 3 swings (50, 54, 55 %) × évolution {0,1} ; chacune compare le sha256 de **chaque fichier exporté** (.mid et LISEZMOI.txt, 8 mesures) et celui de la liste d'événements | `test-golden.js` G1 |
| **96 / 48** | parmi ces 144 : 96 à swing 50 et 54 %, 48 à swing 55 % | G1 |
| **137** | combinaisons **identiques octet pour octet** à la v2.1 = 96 (50/54 %) + 41 (55 %) | G1 |
| **7** | combinaisons à 55 % dont la **durée** de certaines notes change **volontairement** (correctif B1) ; liste fermée dans le test (`B1_PLANNED_55`), G1b exige exactement ces 7-là | G1b |
| **24** | états golden : 4 styles × 6 seeds, après génération puis mutation (sha256 des pistes) : identiques | G2 |
| **146 → 147 → 3** | **artefact de comptage corrigé** : l'ancien script comptait une « assertion » par combinaison (144) + G1 + G2 (= 146), puis + G1b (= 147). Il n'y a que **3 assertions** (G1, G1b, G2) ; le script affiche désormais « tout est vert (3) ». Les mentions « golden (146) » des rapports précédents désignaient ce compteur, pas un 146e jeu de données. | `test-golden.js` |
| 71 / 63 | B4 : 71 états valides vérifiés inchangés ; 63 cas de fuzz | `test-b4.js` |
| 3 744 / 334 750 | B1 : configurations (swing 50–75 × 4 styles × 6 seeds × 6 jeux de longueurs) / paires de notes consécutives contrôlées | `test-b1.js` |
Distinction à retenir : **identité octet pour octet** (137/144) ≠ **modification intentionnelle** (7/144, durée seulement). Aucun écart n'a été masqué : si une autre combinaison que ces 7 change, G1/G1b échouent.

## Étape 0 — Référence et garde-fous
| Critère | Résultat |
|---|---|
| G1 exports + événements identiques à la v2.1 (swing ≤ 55 %) | ok (144/144) |
| G2 génération et mutation identiques à la v2.1 | ok (24/24) |
Limite : le golden ne couvre que les combinaisons listées ; il ne prouve pas l'identité pour toutes les longueurs de pistes ni tous les réglages.

## B4 — Validation et assainissement des projets (JSON importé / localStorage)
Décision D5 (hybride) : erreur structurelle → refus avec message nommant le champ, état courant intact ; scalaire sûr hors plage → ramené dans la plage avec note visible non bloquante ; valeur inexploitable → valeur par défaut avec note ; localStorage invalide → copie brute dans `pgl1.corrupt` (sans écraser une copie existante), `pgl1` retiré, démarrage sur un projet neuf avec message.

Code : `sanitizeState` (src/engine.js), `adoptState` / `loadSaved` / démarrage tolérant (src/ui2.js), bornes de sécurité dans `midiTrack` (SMF) et `midiSend` (canal 1–16, note 0–127, vélocité 1–127 ; sans effet sur un état valide).

| ID | Critère de succès | Résultat |
|---|---|---|
| B4-1 | 71 états valides (4 styles × seeds × génération/mutation/verrous/évolution + 7 exemples du dossier `examples/`) acceptés **sans aucune modification** | ok |
| B4-2 | `sanitizeState` idempotent | ok |
| B4-3/4 | 63 cas de fuzz : 22 rejetés avec le champ nommé, 36 assainis avec note, 5 acceptés tels quels ; tout état accepté se joue (128 pas, avec et sans évolution) et s'exporte, événements MIDI valides | ok |
| B4-5 | aucune pollution de prototype | ok |
| B4-6/7 | rejet = aucun état renvoyé ; l'entrée n'est jamais modifiée | ok |
| B4-8…13 | navigateur : 9 localStorage (tronqué, pas null, len 7, notes absentes, style `constructor`, bpm/swing texte, evo vide, canal 99, valide) démarrent sans erreur ; `pgl1.corrupt` créé / non écrasé ; message affiché | ok |
| B4-14…17 | import : 4 refus (état et historique intacts, champ nommé) ; import assaini = 1 niveau d'annulation ; Annuler restitue l'état | ok |
Rouge sur v2.1 : 9 échecs sur 35 tests navigateur (page cassée par un pas `null`, pas de quarantaine, etc.) ; le fuzz indépendant de la phase 1 avait montré 20 cas nocifs acceptés.

Changements de comportement **assumés** : un projet avec `len` hors `LENS`, des `notes` de batterie absentes/invalides, un pas non objet, ou un snapshot de structure invalide n'est plus chargé (refus nommé) ; les snapshots A/B malformés sont écartés avec note (morph remis à 0).
Limites : tests Chromium headless uniquement ; aucun vrai projet v1 n'a été disponible pour la rétro-compatibilité (cas v1 simulé : `v:1` sans `char`, `evo.ret`, `evo.layers`) ; `evo.ret` hors des valeurs du menu est accepté (le moteur le gère, le menu s'affichera vide).

## B3 — Commandes structurelles pendant la lecture avec évolution (D3) et « Capturer l'évolué » (D4)
Constat v2.1 (phase 1) : pendant une lecture avec évolution, la grille montre le pattern évolué (copie `PS.P`) alors que style, seed, Tout générer, Muter tout, Gen/Mut/Longueur par piste et macros réécrivent la base `S` sans effet audible ni visible, jusqu'à l'arrêt. Morph et Dériver : même famille, **constaté par lecture du code**, mesuré ici en v2.2 par le test de garde.
Correctif : `structLocked()` / `structBlocked()` / `syncStructLock()` (src/ui1.js). Pendant `playing && PS.P` : commandes ci-dessus **désactivées** (info-bulle) et **gardées** dans leur gestionnaire (clavier/API) : aucun changement de `S`, aucune entrée d'annulation, message explicite. Restent actifs : Lock, Mute, évolution par piste, réglages d'évolution, tempo, swing, tonalité, gamme, capture A/B, « Capturer l'évolué ». Lecture sans évolution : comportement v2.1 inchangé (édition en direct).
D4 : « Capturer l'évolué » copie aussi le pattern évolué dans la base de retour `PS.B` (pistes non verrouillées) ; Annuler restitue la base d'avant (et arrête la lecture, comme en v2.1).

| ID | Critère | Résultat |
|---|---|---|
| B3-1 | contrôles de structure désactivés en lecture évolutive, actifs avant et après | ok |
| B3-2 | 11 commandes (style, seed, générer, muter, Gen, Mut, Longueur, 2 macros, morph, dériver) : `S` identique, historique identique, message « verrouillé » | ok |
| B3-3 | Lock/Mute/évolution/tempo/swing/Capturer actifs ; Lock en direct fige la piste (≥ 2 mesures observées) | ok |
| B3-5 | sans évolution : « Tout générer » agit comme en v2.1 | ok |
| B3-6 | bascule d'évolution pendant la lecture (**mesuré**) : décocher n'arrête pas l'évolution en cours et le verrou reste ; cocher pendant une lecture non évolutive ne crée rien avant la prochaine lecture (comportement v2.1 inchangé, à documenter à l'utilisateur) | ok |
| B3-7/8 | D4 : base ET base de retour mises à jour, piste verrouillée intacte, retour d'évolution = pattern capturé, Annuler cohérent | ok |
Total : 27 assertions navigateur. Non-régression : tests v1/v2/v2.1 (88 assertions), golden (G1, G1b, G2 ; voir « Lecture des chiffres »), B4, tests navigateur existants : verts.
Limites : Chromium headless ; l'audio n'est pas vérifié ; Lock en direct vérifié sur une piste ; l'ordre exact des événements UI sous charge réelle n'est pas simulé.

## B1 — Durée des notes au swing élevé (gate non-legato et recouvrement des slides) — D1
Constat v2.1 (phase 1, retrouvé ici par `tests/test-b1.js` sur `tests/ref-v21/`) : le swing décale les pas impairs, mais `stepEvent` calculait la durée comme si la note suivante tombait sur la grille droite. Au swing élevé : (a) une note non-legato déborde sur la suivante (le synthé monophonique ne re-déclenche pas : note « absorbée ») ; (b) le recouvrement voulu d'un slide (legato) est absorbé. Sur le balayage (swing 50–75 × 4 styles × 6 seeds × 6 jeux de longueurs = 3 744 configurations, 334 750 paires de notes) : **8 762 chevauchements non-legato et 13 960 slides à recouvrement < 2 ticks en v2.1**, premier swing fautif : **55 %**.
Correctif (`stepEvent`, src/engine.js) : la distance réelle jusqu'à la note suivante est calculée avec le tick **absolu** de la suivante (`span = gap + swingOff(tk+gap) − swingOff(tk)`) ; seules les notes **fautives** sont corrigées : non-legato qui chevauche → silence visé `B1_SILENCE_TICKS = 2` (plancher de durée 0,1 pas) ; slide vers une hauteur différente dont le recouvrement est < `B1_LEGATO_MIN_OVERLAP_TICKS = 2,4` → recouvrement porté à 2,4 ticks. Les deux constantes sont nommées et **provisoires (D1)** : à valider à l'oreille sur MB33 / Sub Phatty. Rien d'autre ne change (ni début, ni hauteur, ni vélocité, ni drums, ni génération).

| ID | Critère | Résultat |
|---|---|---|
| B1-1 | 0 chevauchement non-legato sur les 3 744 configurations (ticks SMF réels) | ok (v2.1 : 8 762) |
| B1-2 | 0 slide avec recouvrement < 2 ticks | ok (v2.1 : 13 960) |
| B1-3 | 22 722 durées modifiées, **toutes** sur des notes fautives de la v2.1 ; aucune note saine, aucun début/hauteur/vélocité modifié ; sens correct ; 0 fautive non corrigée | ok |
| B1-3b | aucune modification à swing ≤ 54 % | ok |
| B1-4 | test rouge sur la v2.1 (`node tests/test-b1.js tests/ref-v21/engine.js`) | ok (2 échecs attendus) |
| B1-5 | lecture (`tickEvents`) = export (`renderEvents`) | ok |
| B1-6 | SMF : plausibilité de l'appariement note-on/off (contrôle sommaire) | ok |
| G1/G1b | golden : 96/96 combinaisons à swing 50 et 54 % **identiques octet pour octet** ; swing 55 % : 41/48 identiques | ok |

**Écart planifié à signaler (swing 55 %)** : la consigne « swing ≤ 55 % strictement identique » n'est tenue qu'à 50 et 54 % (le réglage par défaut est 54 %). À 55 %, la v2.1 produit déjà un chevauchement de 2,4 ticks sur certaines notes de lead d'1 pas (durée 0,92 pas contre 0,90 pas de distance swinguée). B1 les corrige : 7 combinaisons du golden (sur 48 à 55 %) changent, **de durée seulement**, listées dans `tests/test-golden.js` (`B1_PLANNED_55`) ; G1b exige exactement ces 7-là. Si tu préfères conserver ce chevauchement à 55 %, il suffit de relever le seuil de violation (décision à prendre ; aucune autre modification n'est nécessaire).
Limites : aucun essai à l'oreille ni sur matériel ; les valeurs 2 ticks / 2,4 ticks sont des hypothèses ; la probabilité de pas est ignorée par `nextOnDist` (inchangé, hors périmètre) ; l'écoute interne (`audition`) utilise l'index de pas, pas le tick absolu (sans conséquence audible mesurée) ; le swing hors 50–75 % est désormais borné par B4.

## B2 — File MIDI logicielle, horizon d'envoi et arrêt propre (D2) — ⚠ NON VALIDÉ POUR LE CONCERT
Constat v2.1 : `midiSend` confiait au port, au moment de la programmation, le Note-On **et** le Note-Off avec des horodatages futurs (jusqu'à 120 ms + durée de la note) ; `stopPlay` n'envoyait que CC123 sur 16 canaux. Les messages déjà confiés restaient dans la file du navigateur / de l'interface.
Correctif (src/audio.js) : file logicielle `midiQ` + pompe `midiPump()` appelée par le timer existant (25 ms) ; n'est confié au port que ce dont l'horodatage tombe dans `MIDI_HORIZON_MS = 60` (D2, provisoire), **toujours avec l'horodatage exact** (timing nominal inchangé) ; registre `midiLedger` de ce qui est réellement parti ; à horodatage égal, Note-Off avant Note-On. Arrêt (`midiStopAll`) : file abandonnée → `clear()` si l'API existe → Note-Off pour toute note dont le Note-On est parti et dont le Note-Off n'est pas passé (horodaté sur le Note-On s'il est futur et sans clear(), immédiat sinon) → CC123 ×16. `startPlay` ne programme rien avant le dernier horodatage déjà confié. Changer de sortie MIDI referme l'ancienne.

| ID | Critère | v2.1 (mesuré) | v2.2 (mesuré) |
|---|---|---|---|
| B2U-1 | mêmes messages, mêmes horodatages **exacts** (horloges simulées, 400 messages) | — | ok |
| B2-1 | régime établi navigateur : mêmes 115 messages | — | ok (0 différence) |
| B2-2 / B2U-2 | avance maximale confiée au port | 277 ms (navigateur), 500 ms (modèle) | 60 ms |
| B2U-3 | à horodatage égal, Note-Off avant Note-On | — | ok |
| B2-3 | notes bloquées après Stop (12 essais × 2, modèle) | 0 | 0 |
| B2-4 | son maximal après Stop (modèle) | **169 ms** | **0–1 ms** |
| B2-5 | Note-On encore délivrés après Stop | 47 (tous audibles) | sans `clear()` : 21–23, tous de durée nulle ; avec `clear()` : 0 |
| B2-6 | arrêt puis redémarrage 0/25/60/120 ms | **notes bloquées** | aucune |
| B2-7 | blocage du fil principal 40 / 100 ms | retard 0 / 0 ms | retard 0 / 15–20 ms, aucune note bloquée |
| B2U-4/5 | arrêt à 9 instants, avec/sans `clear()` ; dernier horodatage mémorisé | — | ok |

### B2 — précisions de lecture (trois situations NON équivalentes)
| Situation | Définition (dans le modèle de récepteur) | v2.1 | v2.2 |
|---|---|---|---|
| **Note-On transmis après Stop** | un Note-On dont l'heure de livraison est postérieure à l'instant du clic Stop | 47 / 12 essais | sans `clear()` 21–23 (chacun suivi d'un Note-Off de même horodatage) ; avec `clear()` 0 |
| **Note encore active après Stop** | durée pendant laquelle une note sonne après Stop (Note-Off délivré plus tard) | jusqu'à 169 ms | 0–1 ms |
| **Note bloquée** | Note-On sans aucun Note-Off délivré (état final) | 0 à l'arrêt simple (CC123 les rattrape) ; **présentes au redémarrage** | 0, y compris au redémarrage (0/25/60/120 ms) |
Un Note-On tardif de durée nulle **n'est pas** une note active ni bloquée dans le modèle ; ce n'est PAS pour autant une garantie d'absence de clic, de déclenchement d'enveloppe ou d'autre anomalie sur un synthétiseur réel (MB33, Sub Phatty…). Il reste un **risque à mesurer**.

**Traitement des messages à l'arrêt (`midiStopAll`, src/audio.js)**
1. *Messages en attente dans la file logicielle (`midiQ`)* : jamais confiés au port → **abandonnés** (`midiQ=[]`). Rien ne part.
2. *Messages déjà confiés au navigateur / au pilote (≤ 60 ms d'avance)* : impossibles à rappeler. Sans `clear()` : pour chaque note dont le Note-On est parti et dont le Note-Off n'est pas déjà passé, un Note-Off est envoyé, horodaté **sur le Note-On s'il est encore futur** (livré juste après lui, durée nulle), **immédiat** sinon. Puis CC123 (All Notes Off) sur les 16 canaux, comme en v2.1.
3. *`MIDIOutput.clear()`* : appelé **s'il existe** (absent de ce Chromium ; support variable selon navigateur). Rôle : demander au navigateur d'abandonner les messages envoyés mais pas encore livrés. Limites : vide **tout le port** (utiliser une sortie dédiée à GTS) ; n'agit pas sur ce qui est déjà remis au pilote ou à l'interface ; effet réel non simulé. Après `clear()`, les Note-Off partent tous en immédiat.
4. *Ordre à horodatage égal* : la file envoie **Note-Off avant Note-On**, puis dans l'ordre d'appel (hypothèse A1 : l'ordre d'appel est respecté à horodatage égal, d'après la spécification). Entre horodatages **différents**, la spécification ne garantit pas l'ordre de livraison (le modèle suppose un ordre chronologique : hypothèse A3 non garantie).
5. *Changement de sortie MIDI* (sélecteur ou nouveau clic « MIDI », src/ui2.js) : `midiStopAll()` est appelé **sur l'ancienne sortie** avant `midiOut = nouvelle` : file abandonnée, Note-Off des notes parties, `clear()` si présent, CC123 ×16, registre remis à zéro ; puis `midiInit()` envoie Program Change/CC à la **nouvelle** sortie, qui démarre sans note active ni registre. Test `B2U-6` : l'ancienne sortie ne reçoit plus de Note-On et n'a aucune note bloquée ; la nouvelle ne reçoit que des messages postérieurs, sans Note-Off orphelin. **Limite mesurée** : les messages alors en file (ici 3, dont 1 Note-On, jusqu'à ~120 ms de programmation) ne sont envoyés à aucune des deux sorties : un trou de quelques notes est possible juste après le changement. Pas de correction en v2.2.
6. *Résultats simulés vs garanties réelles* : tout ce qui précède est mesuré sur un journal d'`send()` et un modèle de récepteur. Ni l'ordre de livraison réel, ni le comportement de `clear()`, ni la latence du pilote, ni la réaction d'un synthé à un Note-On/Note-Off simultanés ne sont garantis.

**Limites — à lire avant tout usage live** :
1. **Ces résultats sont simulés.** Ils ne prouvent PAS que Stop est instantané : dans le modèle, un Note-On déjà confié au navigateur (≤ 60 ms) est encore **délivré** après Stop (21–23 sur 12 essais sans `clear()`), suivi d'un Note-Off de même horodatage. Sur du matériel, une note « de durée nulle » peut tout de même produire un clic, un déclenchement d'enveloppe ou un glitch. Risque résiduel identifié, à mesurer avec la page de diagnostic MIDI.
2. `clear()` n'est pas disponible partout (absent de ce Chromium) et vide **tout le port** : utiliser une sortie dédiée. Son effet réel (messages déjà remis au pilote) n'est pas simulé.
3. L'ordre de livraison entre horodatages différents n'est pas garanti par la spécification Web MIDI ; le modèle suppose un ordre chronologique.
4. Compromis D2 : un horizon plus court rend l'arrêt plus net mais réduit la marge si l'onglet est ralenti (blocage de 100 ms : jusqu'à 20 ms de retard d'envoi en v2.2, 0 en v2.1). Valeurs 30/60/90/120 ms à comparer sur matériel ; la constante est nommée, sans réglage d'interface.
5. Le bruit d'horodatage navigateur (mélange de `performance.now` et de l'horloge audio) existe déjà en v2.1 : écart de 0,6 à 12,5 ms mesuré entre deux exécutions de la v2.1 elle-même.
6. L'audio interne (synthés Web Audio) n'est pas concerné par B2.
**Statut de B2 : NON VALIDÉ POUR LE CONCERT — validation matérielle nécessaire.**
