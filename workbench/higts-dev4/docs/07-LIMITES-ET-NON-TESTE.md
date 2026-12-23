# 07 — Limites connues, constats d'audit et fonctionnalités non testées

> **Version 1.** Ce document décrit la v1 ; les écarts de la v2 (moteurs Acidcore/Tribe, évolution pure, cycle, gates) sont dans `12-V2-CHANGEMENTS-ET-CALIBRAGE.md`.

Niveaux de preuve : **[Test]** vérifié par exécution · **[Mesure]** vérifié par `tools/stats.js` · **[Code]** déduit de la lecture du code (raisonnement, pas d'exécution matérielle) · **[Hypothèse]** plausible, à vérifier.

> Auteur du code, des tests et de cette liste : la même IA (Claude). Les tests valident la cohérence interne du programme et de ses fichiers ; ils **ne remplacent pas** un essai sur tes machines ni l'ouverture des .mid dans Ableton/MPC. Un audit externe doit donc **relire le code**, pas seulement les tests.

## A. Constats (ordre de gravité décroissante pour l'usage musical)

| # | Constat | Preuve | Impact | Piste |
|---|---|---|---|---|
| **F1** | **Les boucles exportées ne bouclent pas en phase pour les pistes polymétriques.** Tous les fichiers durent `bars·16` pas (bars ∈ {4,8,16,32,64}). PERC à 12 pas exige un multiple de 48 pas (3 mesures) ; à 20 pas, un multiple de 80 (5 mesures). Aucune durée proposée n'est un multiple de 3 ou 5 : au rebouclage, PERC saute de phase (ex. 256 pas mod 12 = 4). Le texte de l'interface (« tous de la même durée exacte pour boucler ») est vrai pour la durée mais trompeur pour la phase. | [Code] + arithmétique ; [Test] : durées identiques | Perte de la polymétrie à la boucle (acid, acidcore, tribe) | Proposer des durées multiples du PPCM des longueurs (3, 5, 6, 10, 15 mesures…), ou exporter chaque piste à sa longueur native |
| **F2** | **Slide vers la même hauteur : la note suivante peut être coupée.** `slideNext` allonge la note à 1,12 pas sans comparer les hauteurs ; si la suivante a la même hauteur, le note-off de la première (14 ticks après le note-on de la seconde) peut terminer la seconde sur un synthé mono/légato. | [Test] sur les 6 exemples exportés : **32 des 696 notes acid (4,6 %)** démarrent alors que la même hauteur est encore ouverte (ex. `examples/04-acidcore-seed666/midi/5-acid.mid`, tick 480, note 34) ; [Mesure] 18–25 % des notes allongées pour slide sont suivies de la même hauteur. L'effet sur un synthé réel n'est pas testé | Notes acid tronquées à 14 ticks sur du matériel | Raccourcir la 1ʳᵉ note avant un unisson, ou ne pas créer de chevauchement quand `pitch` identique |
| **F3** | **Ce que tu entends en évolution n'est pas ce que tu exportes.** Live : `Math.random`, l'état affiché est modifié ; export : flux seedé, copie. Idem pour les probabilités de pas. | [Code] | On ne peut pas « figer » un moment d'évolution entendu autrement qu'en sauvegardant le projet pendant la lecture | Seed d'évolution partagé, ou enregistrement de la séquence jouée |
| **F4** | **Pas d'horloge ni de transport MIDI**, pas d'entrée MIDI : impossible de synchroniser les machines sur le tempo de l'application, ou l'inverse. | [Code] | Le « live hardware » synchronisé n'est pas couvert ; seul l'envoi de notes l'est | Ajouter 0xF8/0xFA/0xFC en sortie ; entrée d'horloge |
| **F5** | **Aucune compensation de latence** : le son interne sort avec la latence de sortie de l'AudioContext ; les notes MIDI partent à l'horodatage calculé sans correction. Décalage possible entre synthé interne et machines. | [Code] ; amplitude non mesurée | Désynchronisation audible interne ↔ matériel | Réglage « offset ms » |
| **F6** | **Ordonnanceur sur `setInterval`** (thread principal, 25 ms, anticipation 120 ms). Un onglet en arrière-plan ou un thread chargé peut espacer les réveils au-delà de 120 ms : trous dans la lecture MIDI. Avec le son interne actif les navigateurs limitent moins ce phénomène ; avec « son interne » décoché et sortie MIDI seule, le risque est plus élevé. | [Hypothèse] (comportement navigateur non mesuré ici) | Instabilité en live si l'onglet n'est pas au premier plan | Scheduler dans un Web Worker, anticipation plus longue |
| **F7** | **Ambitus acid non contraint** : MIDI 22..67 mesuré (≈ 3,7 octaves, note la plus basse ≈ 29 Hz). Aucune limite par machine (MB33, Crave, Shruti-1, Sub Phatty…). | [Mesure] | Notes hors plage ou inaudibles selon l'instrument | Paramètre « ambitus min/max » avec repli d'octave |
| **F8** | **Taux d'accent effectif > paramètre** (39 % pour 0,30 en Acid Tekno ; 47 % pour 0,20 en Hardtek) : le 1ᵉʳ pas est toujours accentué et le motif est recopié. | [Mesure] | Les réglages de style ne disent pas ce qu'ils font | Compter l'accent par phrase entière, pas par motif |
| **F9** | **Pas d'annuler/rétablir.** « Tout générer », changement de style, « Muter tout », morph, « Créer B » écrasent les pistes non verrouillées. « Créer B » **remet les pistes à A** (`morphTo(…,0)`). | [Code] | Perte de travail | Historique d'états |
| **F10** | **Validation de projet superficielle** (`validState` : version, gamme, style, 6 pistes, `steps.length == len`). Les champs de pas, `bpm`, `swing`, etc. ne sont pas bornés : un JSON trafiqué peut produire des `NaN`/hauteurs absurdes (pas d'injection HTML : le DOM est construit via `textContent`, aucun `innerHTML`/`eval` dans le code). | [Code] | Robustesse | Schéma strict + bornage à la lecture |
| **F11** | **L'évolution live n'appelle pas la sauvegarde automatique** : les motifs évolués ne sont écrits dans `localStorage` qu'au prochain geste. | [Code] | Perte possible au rechargement | Appeler `changed()` dans `frame()` quand `uiDirty` |
| **F12** | **Lead : pas d'unicité ni de monophonie** : durées jusqu'à 3,6 pas pour un espacement minimal de 1 pas → notes qui se chevauchent ; notes de même hauteur chevauchées = même risque que F2. | [Code] | Sur lead mono | Tronquer avant la note suivante |
| **F13** | **Mutation sur pas silencieux** : modifie note/accent/slide « dormants » ; 34 % des mutations sont des inversions on/off. Rien ne garantit que la mutation « garde l'identité » à un niveau donné. | [Code] | Évolution plus aléatoire que « guidée » | Mutation sensible au contexte |
| **F14** | **Reproductibilité conditionnelle** : mêmes seed + style ⇒ mêmes pistes seulement si verrous, longueurs et densités identiques (flux RNG partagé). « Gen » par piste dépend du compteur `gen` (non remis à zéro). | [Code] | Un seed ne suffit pas toujours à rejouer | Un flux RNG par piste (`seed ⊕ hash(id)`) |
| **F15** | **Gamme « Chromatique »** : les degrés (−3..9) deviennent des demi-tons → ambitus d'environ une octave seulement ; **Pentatonique** (5 notes) : le degré 7 vaut octave + 2ᵉ note, ce qui change le sens des degrés « d'accord » du lead. | [Code] | Phrases non comparables entre gammes | Normaliser par gamme |
| **F16** | `frame()` (rAF) tourne en permanence, même à l'arrêt. | [Code] | Consommation CPU/batterie négligeable mais inutile | Suspendre quand inactif |
| **F17** | Mapping de batterie = GM codé en dur ; aucune table de correspondance par machine. | [Code] | À reconfigurer sur chaque machine | Table de mapping éditable |
| **F18** | Réglages non sauvegardés avec le projet : curseur Mutation, durée d'export, options de son. | [Code] | Mineur | — |

## B. Ce qui a été testé

| Vérification | Méthode | Résultat |
|---|---|---|
| Moteur : déterminisme, squelettes par style, nombre de frappes PERC, protections de mutation, morph (0 %, 100 %, monotonie, absence de mémoire), export (durée exacte, notes appariées, déterminisme), CRC32 | `node tests/test-engine.js` (41 assertions) | 41/41 |
| Fichiers exportés : en-têtes, longueurs de pistes, End Of Track, appariement, tempo, signature, canaux, durée identique | `python3 tests/validate-midi.py export.zip` (parseur indépendant du code JS, mais écrit par le même auteur) ; ZIP : `zipfile.testzip()` | OK sur les 6 exemples |
| Interface : chargement sans erreur JS, aucun débordement horizontal (1100 px et 400 px), clic sur un pas, dérivation + morph, **téléchargement réel** du zip et du projet via le shim, titre | `node tests/test-browser.js` (Chromium headless, Playwright) | OK |
| Mode sans build (`dev.html` + `serve.js`) | Chromium headless | 108 cellules rendues, 0 erreur |
| Fragment `dist/artifact-fragment.html` | comparaison binaire avec la page publiée sur claude.ai | identique |

## C. Ce qui n'a PAS été testé

- **Le son** : aucune écoute des synthés internes ; réglages de timbre choisis « sur le papier ». Ils servent de simple aperçu.
- **La sortie Web MIDI** vers du matériel ou un port virtuel (loopMIDI, IAC…) : jamais exécutée ; timing, jitter, ordre note-off/note-on, All Notes Off non vérifiés.
- **L'import des .mid dans Ableton Live 12, la MPC X, un autre logiciel** : seul mon parseur et celui des tests ont lu les fichiers.
- **Navigateurs** : seul Chromium (Playwright). Firefox/Safari non testés ; Web MIDI absent de Safari ; Firefox le gère différemment (autorisation/module).
- **Mobile / tactile réel** (seule une fenêtre de 400 px a été émulée), longues sessions (heures), très grandes longueurs (64 pas partout) en lecture.
- **Accessibilité** (lecteurs d'écran, navigation clavier complète) : attributs ARIA présents mais non audités.
- **Performances** de `renderEvents` à 64 mesures : fonctionne dans les tests, non mesuré.
- **Rechargement de projets de versions futures** : aucun mécanisme de migration (`v:1` uniquement).
- **Stabilité de `localStorage`** en navigation privée / quota plein : protégé par `try/catch`, non testé.

## D. Fonctionnalités annoncées dans l'idée initiale et **non** implémentées
Tension/résolution explicite · mutation « pendant que ça tourne » guidée par une cible · banques de patterns / organisation pour MPC X · préparation par machine (mappings, ambitus) · communication MIDI bidirectionnelle · génération de plusieurs variations d'un même pattern en un clic (hors « Créer B ») · version Max for Live / VST3 (le prototype est une page web).

## E. Choses que le prototype ne prétend pas faire
Pas de composition de morceaux (pas de sections ni d'arrangement), pas d'enregistrement audio, pas d'import MIDI, pas de MIDI CC, pas de pitch bend, pas d'automation.
