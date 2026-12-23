# Protocole C1–C7 — Chrome + Web MIDI réel (sans machine)

**Statut : outil et protocole prêts ; AUCUNE mesure réelle n'a été faite.** Je n'ai ni Chrome avec Web MIDI réel, ni port MIDI, ni carte son dans mon environnement. L'outil `tools/c-reel/analyseur-midi.html` a été testé **en simulation** (`tests/v3/test-c-harness.js`, 19 assertions, niveau S) pour vérifier ses calculs ; ses mesures n'ont de valeur de niveau **C** que lorsque tu les obtiens dans ton Chrome. Aucun résultat de ce protocole ne dit quoi que ce soit des machines (niveau M, docs/23).

## 0. Matériel et logiciel
- Chrome (ou Edge) à jour ; note la version (`chrome://version`).
- **Deux ports MIDI virtuels** (pilote tiers : loopMIDI sous Windows, pilote IAC sous macOS ; je ne les ai pas testés ici) : `GTS-OUT` (GTS → analyseur) et `GTS-IN` (générateur → GTS). Aucune machine branchée pour C1–C7.
- Deux onglets (ou deux fenêtres) : **GTS** (`index.html`, MIDI activé) et **l'analyseur** (`tools/c-reel/analyseur-midi.html`). L'analyseur reste **visible** (fenêtre séparée) pendant toute mesure.
- Réglage GTS pour chaque essai : panneau MIDI → activer ; sortie/entrée comme indiqué ; routes : au moins KICK et ACID vers `GTS-OUT` (canaux différents). Tempo noté.

## 1. Essais
| # | Objectif | Procédure | À consigner (l'analyseur l'affiche) |
|---|---|---|---|
| **C1** | Autorisation, ports, hot-plug | Analyseur : « Autoriser Web MIDI ». Débrancher puis rebrancher/désactiver un port virtuel. | liste des ports, existence de `clear()`, lignes `statechange` avec heures, erreurs éventuelles |
| **C2** | Régularité de l'horloge maître | GTS mode **Maître**, sortie `GTS-OUT`. Analyseur : entrée `GTS-OUT`, tempo nominal = celui de GTS, « Enregistrer ». Lire 5 min à 120 puis 160 BPM, Stop, « Analyser ». | nombre d'impulsions, tempo mesuré, σ et max d'intervalle, écart max à la droite ajustée, rafales, trous, impulsions avant le premier Start (attendu : 0) |
| **C3** | Dérive sur la durée | Même montage, **30 min** à 140 BPM. | écart au tempo nominal (ppm), dérive début→fin (ms). Ce que ça mesure : le tempo MIDI émis par rapport à l'horloge système. **Ce que ça ne mesure pas** : l'alignement audio ↔ MIDI (flam audible), qui demande une capture audio (niveau M). |
| **C4** | Notes bloquées à l'arrêt | GTS Maître ou interne, routes actives. Coller dans la console de l'onglet GTS : `(async()=>{for(let i=0;i<100;i++){startPlay();await new Promise(r=>setTimeout(r,300+Math.random()*700));stopPlay();await new Promise(r=>setTimeout(r,400));}})()` ; analyseur en enregistrement. | « arrêts observés », « dont avec notes encore tenues », « Note-On après un Stop », « tenues à la fin ». **Attendu : 0 tenue.** |
| **C5** | GTS en esclave : décalage et grille | Générateur de l'analyseur : sortie `GTS-IN`. GTS mode **Esclave**, entrée `GTS-IN`, politique de perte *freerun*. Analyseur : **deux** usages : générateur (sortie `GTS-IN`) et enregistreur (entrée `GTS-OUT`). Générateur : 140 BPM, « Start + horloge ». Enregistrer 30 s, « Analyser » → **phase** (médiane des Note-On par rapport à la grille). Refaire avec « Avance (ms) » = 30 puis 5. | décalage médian, σ pour chaque avance |
| **C5b** | Perte puis retour (docs/22 §6) | Même montage. Après la mesure précédente : « Couper l'horloge » (700 ms). Attendre 10 s, « Effacer », « Enregistrer » 30 s, « Analyser ». | médiane de phase **avant** et **après** la coupure ; le journal donne le nombre d'impulsions coupées L. Attendu par le code actuel (à confirmer ou infirmer) : décalage supplémentaire ≈ (L mod 6) × intervalle d'impulsion |
| **C6** | Onglet GTS en arrière-plan | C2 sur 5 min, mais l'onglet GTS est masqué ou minimisé (analyseur visible). | trous, rafales, retard de distribution ; comparer avec C2 au premier plan |
| **C7** | `clear()` | Analyseur : sortie `GTS-IN` **bouclée sur une entrée enregistrée**, enregistreur actif sur cette boucle, « Tester clear() ». | existence, Note-On futur reçu ou non |

## 2. Rapport
Analyseur → « Générer / télécharger le rapport JSON » après chaque essai (champ « Note » : essai, tempo, réglages GTS, version Chrome, hash du `index.html` testé). Transmettre les JSON : je les relis et je mets à jour docs/22 (limites) **sans** changer de statut tant qu'il n'y a pas de mesure. Aucun seuil n'est déclaré « acceptable » avant d'avoir vu les valeurs : on décide ensemble, d'après la musique.

## 3. Limites de l'outil
- Les horodatages mesurés sont ceux de Chrome à la réception (`event.timeStamp`) : ils incluent la gigue du pilote virtuel, pas celle d'une interface USB réelle.
- Un port virtuel n'a pas la latence d'un câble DIN ou USB réel : C n'est **pas** M.
- La mémoire de l'enregistreur est plafonnée à 600 000 messages (≈ 2 h 30 d'horloge à 140 BPM) ; il s'arrête alors et le dit.
