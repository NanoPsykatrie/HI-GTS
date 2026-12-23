# Plan de validation matérielle — GTS V3 dev.2

## 1. Quatre niveaux, jamais mélangés
| Niveau | Sigle | Ce qu'il prouve | Ce qu'il ne prouve pas | État dev.2 |
|---|---|---|---|---|
| Tests unitaires (Node, sans navigateur) | **U** | la logique du moteur, de la file MIDI, du transport, des CC sur des entrées simulées | le navigateur, le temps réel, le matériel | 9 fichiers, voir §2 |
| Tests navigateur simulés (Chromium headless + faux Web MIDI) | **S** | l'intégration interface ↔ moteur ; l'ordre et les horodatages des messages *qu'on envoie au faux port* | Web MIDI réel, pilotes, latences, comportement des machines | 3 fichiers (102 assertions) |
| Chrome réel avec Web MIDI | **C** | permission, ports réels, horodatages réels (boucle MIDI) | le comportement des machines | **néant** |
| Matériel MIDI réel | **M** | le résultat musical et la réaction des machines | — | **néant** |

Règle : une ligne de résultat porte toujours son sigle. Un résultat U ou S ne s'écrit jamais « validé » pour un usage scène ; seule la mention C ou M peut l'être, et seulement pour la configuration testée (machine, interface, navigateur, version).

## 2. Ce qui est couvert aujourd'hui (U / S)
| Fichier | Niveau | Assertions | Sujet |
|---|---|---|---|
| `test-v2-intact.js` | U | 11 | fichiers V2 inchangés, crochets V3 listés |
| `test-portabilite.js` | U | 29 | moteur sans DOM, aucun global V2 hors adaptateur |
| `test-v3-unit.js` | U | 126 | DNA, relations, grammaire, composition, ports |
| `test-v3-compat.js` | U | 59 | projets V2/V3, autosave, export V2 |
| `test-v3-musical.js` | U | 14 | métriques sur 200 graines |
| `test-v3-transport.js` | U | 55 | file, maître, esclave, contrôleur |
| `test-v3-cc.js` | U | 33 | CC, sources, apprentissage, profils |
| `test-v3-audit.js` | U | 30 | non-régressions du contre-audit |
| `test-v3-midi-limites.js` | U | 25 | **caractérisation** des limites (docs/22) |
| `test-browser-v3.js` | S | 39 | panneau V3 dans l'application |
| `test-browser-midi.js` | S | 44 | maître/esclave/routage/CC avec faux Web MIDI |
| `test-c-harness.js` | S | 19 | calculs et branchement de l'analyseur MIDI (outil de test C) |

## 3. Préconditions communes à tout essai C/M
1. Noter : version GTS (`3.0.0-dev.2`, SHA du HTML), navigateur + version, OS, interface/pilote MIDI, machine + version du système interne.
2. **Ne jamais présumer d'un numéro de CC, d'un canal ou d'une capacité MIDI** : lire la documentation officielle de la machine (chapitre « MIDI Implementation ») et **copier la référence (document, version, page)** dans la fiche. Aucun profil CC n'est livré ; chaque profil se crée à partir de cette lecture puis se teste.
3. Sortie dédiée à GTS si possible (pas de partage du port avec un autre logiciel).
4. Un seul mode de synchro à la fois ; commencer par une seule machine.
5. Enregistrer (boucle MIDI vers un moniteur ou DAW) quand une mesure est demandée : une impression à l'oreille s'écrit « écoute », une mesure s'écrit « mesure ».

## 4. Niveau C : Chrome + Web MIDI réel (sans machine, avec une boucle MIDI ou un moniteur)
**Outil et procédure : `tools/c-reel/analyseur-midi.html` + `docs/25-PROTOCOLE-C-CHROME-REEL.md`** (outil testé en simulation seulement ; aucune mesure réelle à ce jour).

| # | Essai | Mesure / critère | Lié à |
|---|---|---|---|
| C1 | Autorisation Web MIDI, liste des ports, hot-plug (débrancher/rebrancher) | ports corrects, pas d'exception, état affiché | H-WEBMIDI |
| C2 | Maître : GTS → boucle → moniteur ; intervalle F8 à 120 et 160 BPM sur 5 min | écart moyen et maximal d'intervalle (µs), nombre de F8 par minute exact | H-SYNC-1 |
| C3 | Dérive audio/système sur 30 min (estimateur `v4OffNow`) | décalage cumulé entre clock MIDI et audio | docs/21 §5 |
| C4 | Ordre à même horodatage : Note-On/Note-Off/CC123 à l'arrêt, 100 arrêts à instants variés | notes tenues = 0 en réception | docs/22 §3 |
| C5 | `event.timeStamp` en esclave : source F8 externe connue (second logiciel), précision de tempo et gigue | écart de tempo, gigue d'intervalle | docs/21 §5 |
| C6 | Onglet en arrière-plan / charge CPU | arrêt de la clock ? retard de pas ? | H7 (docs/18) |
| C7 | Présence et effet de `MIDIOutput.clear()` sur la configuration | existence, effet | H5 (docs/18) |

## 5. Niveau M : matériel (une machine à la fois ; fiche par machine)
Machines cibles : MPC X, Yamaha RS7000, Moog Sub Phatty, Behringer K-2, MAM MB33, Shruti-1.
**Aucune capacité n'est supposée ci-dessous** : colonne « à lire » = ce que la documentation officielle doit répondre *avant* l'essai.

| Machine | À lire dans la doc officielle avant l'essai | Essais M |
|---|---|---|
| MPC X | réception/émission Clock, Start/Stop/Continue, SPP ; canaux MIDI par piste ; réglage maître/esclave | M-SYNC (maître et esclave), M-ROUTE (canaux utilisés), M-SPP si émis |
| Yamaha RS7000 | idem ; réglage « MIDI sync » interne/externe ; sorties MIDI A/B | idem |
| Moog Sub Phatty | canal de réception ; liste des messages de contrôle réellement reçus (CC / NRPN) | M-ROUTE, M-NOTE-STOP, M-CC (uniquement les paramètres documentés) |
| Behringer K-2 | idem ; réaction à Clock (arpégiateur / LFO sync) | M-ROUTE, M-NOTE-STOP, M-CC, M-SYNC si documenté |
| MAM MB33 | canal de réception ; réponses à Note, vélocité, CC ; comportement Note-On/Off de durée nulle | M-NOTE-STOP, M-LEGATO (H1) ; CC seulement si documentés |
| Shruti-1 | réception MIDI (canal, CC, clock) ; comportement en notes tenues | M-ROUTE, M-NOTE-STOP, M-CC (documentés), M-SYNC si documenté |

| # | Essai M | Procédure | Critère |
|---|---|---|---|
| M-SYNC-1 | GTS maître → machine esclave : Start, 5 min, Stop | écoute au clic/enregistrement | pas de dérive, Start au pas 1, Stop net (H-SYNC-1/2) |
| M-SYNC-2 | Machine maître → GTS esclave : tempo, Start, Stop | variation de tempo ±10 BPM | GTS suit ; « Avance (ms) » réglée à l'oreille/enregistrement |
| M-SYNC-3 | Continue + SPP (si la machine en émet) | relocaliser puis Continue | **attendu : échec connu (docs/22 §1–2)** ; consigner le décalage |
| M-SYNC-4 | `clockWhenStopped` | — | **non applicable** (sans effet, docs/22 §4) |
| M-SYNC-5 | Perte/retour de l'horloge (débrancher le câble 1 s, rebrancher) | mesurer le décalage de grille | **attendu : décalage (L mod 6), docs/22 §6** ; consigner |
| M-ROUTE | Chaque piste vers un canal/port ; port absent | les notes n'arrivent jamais ailleurs | conforme |
| M-NOTE-STOP | Stop en pleine lecture, 20 fois, notes tenues | écoute / moniteur | aucune note bloquée |
| M-LEGATO | Notes de durée nulle et recouvrements à swing 56–75 % | écoute | pas de clic/enveloppe parasite (H1, H4) |
| M-CC | Pour **chaque** CC/NRPN lu dans la doc : valeur min, max, une rampe | effet audible = effet documenté | conforme ou écart consigné |
| L1 | Écoute à l'aveugle V2 vs V3 (grooves Hardtek) | 20 paires, ordre aléatoire, ≥ 2 écouteurs si possible | résultat brut consigné ; **hypothèses musicales** |

## 6. Fiche de relevé (une par essai)
`date · essai · version GTS + SHA · navigateur/OS · interface/pilote · machine + système · réglages (mode, ports, canaux, avance) · mesure ou écoute · résultat (conforme / écart / échec) · fichier d'enregistrement · référence documentaire (document, version, page)`

## 7. Ordre proposé
1. C1–C7 (une soirée, boucle MIDI, aucun risque pour le matériel).
2. Décisions docs/22 (SPP/Continue, grille après perte) **avant** M-SYNC-3 et M-SYNC-5 : sinon ils ne feront que confirmer des défauts connus.
3. M par machine, de la plus simple (MB33, Shruti-1, Sub Phatty) aux séquenceurs (RS7000, MPC X) ; K-2 selon sa documentation.
4. Consigner chaque écart dans docs/22 avant toute correction.
