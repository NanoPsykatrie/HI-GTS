# Passation technique pour la conception V3 (état réel de la v2.2 candidate)

**Statut : documentation de l'existant, pas une spécification V3.** Aucune décision d'architecture V3 n'est prise ici. Chaque affirmation renvoie à un fichier/une fonction ; ce qui n'a pas été vérifié est signalé. Voir aussi : docs/15 (cartographie des moteurs, référence), docs/14 (tests), docs/16 (différences et limites), docs/17 (projets JSON), docs/18 (reproduction).

## 1. Architecture
**Fichiers** (`src/`, concaténés par `build.js` dans UN SEUL scope global, ordre imposé) :
| Fichier | Responsabilité |
|---|---|
| `engine.js` (387 l.) | théorie (gammes, `pitch`), état (`newState`, `migrate`, `sanitizeState`), générateurs (`genTrack`, `genLegacy`), mutation/évolution/morph, **événements** (`stepEvent`, `trackEvent`, `tickEvents`, `renderEvents`), SMF/ZIP (`midiTrack`, `smf`, `makeZip`, `exportFiles`). Pur : tourne sous Node (`module.exports`) |
| `styles.js` (189 l.) | moteurs de style ACIDCORE et TRIBE, enregistrés via `registerEngine` |
| `audio.js` (148 l.) | synthés Web Audio, scheduler (`sched`, `scheduleTick`, `startPlay`, `stopPlay`), file MIDI (`midiSend`, `midiPump`, `midiStopAll`) |
| `ui1.js` (139 l.) | grille, inspecteur, annuler/rétablir, tête de lecture, verrou B3 |
| `ui2.js` (190 l.) | panneaux (macros, morph, évolution, export, MIDI, routage), import/démarrage, **dernière ligne = démarrage de l'application** |
| `head.html`, `standalone-shim.js` | page et shim de téléchargement |
**Construction** : `node build.js` → `index.html` (autonome, avec shim) et `dist/artifact-fragment.html` (version publiable).
**Dépendances clés** : `generateAll → genTrack → ENGINES[style][piste] | genLegacy` ; `exportFiles → renderEvents → tickEvents → trackEvent → stepEvent → pitch/swingOff/nextOnDist` ; `scheduleTick → tickEvents + voice + midiSend` (**même `tickEvents` que l'export**) ; `evoBar → mutateTrack` ; import/démarrage → `sanitizeState → migrate → buildTracks`.
**État** : un objet global `S` (voir docs/17). `PS = {P,B}` créé à chaque Lecture si l'évolution est active : `P` copie des pistes qui évolue, `B` base de retour ; `S` n'est jamais modifié par l'évolution. Sauvegarde : `localStorage['pgl1']` (400 ms après changement) ; annulation : `undoStack`/`redoStack` (JSON de `S`, 40 niveaux, en mémoire).

## 2. Moteurs musicaux (détail dans docs/15)
- Aiguillage `genTrack` : moteur du style s'il définit la piste, sinon `genLegacy`. Acid Tekno et Hardtek : `genLegacy` partout ; Acidcore : moteur pour kick/clap/hat/acid ; Tribe : moteur pour les 6 pistes.
- Reproductibilité : `trackRng(S,t,salt) = rng(h32(id, salt, seed))` — un flux par piste ; la probabilité d'un pas est une fonction pure `hash01('p'+id, tick, seed)` (lecture = export).
- Macros `S.char` (stab, vari, cplx, chaos) : lues par les seuls moteurs Acidcore/Tribe (et `stab` par `mutateTrack` via `t.core`). Noyau `t.core` : indices d'identité d'une phrase, renseigné par les moteurs ; résiste à la mutation avec probabilité `stab`.
- `mutateTrack(S,t,amt,r)` : une seule fonction pour tous les styles : bascule d'activation, degré, octave, accent/slide (acid), `n` (hat/perc), vélocité ; drums « keep » (kick/clap protégés si amt < .65).
- `evolve/evoBar` : à chaque frontière de mesure, mutation d'une copie `P` par piste (flux `h32(id, mesure, seed ⊕ EVO_SALT)`), retour périodique à `B`, couches (pistes qui entrent/sortent, sauf kick).
- `morphTo(S,A,B,amt)` : choisit pas à pas A ou B par `hash01`. « Dériver B de A » : mutation d'une copie de A.
- **Limite structurelle** : les pistes sont générées **indépendamment** ; aucune ne lit une autre ; les seules relations sont les longueurs imposées (layouts) et `cycleSteps` (PPCM d'affichage).

## 3. MIDI et lecture
- `PPQ=480`, `ST=120` ticks par pas (double croche), mesure = 16 pas. Longueurs de piste dans `LENS` ; polymétrie par PPCM.
- Swing : `swingOff(S,tk) = tk impair ? 2·swing/100 − 1 : 0` (en pas), appliqué au début de note **après** le calcul des durées ; B1 calcule la durée avec la distance swinguée réelle vers la note suivante (tick absolu).
- Slides : lignes monophoniques acid/lead ; une note recouvre la suivante seulement en slide vers une **autre** hauteur sur le pas voisin (legato), sinon silence minimal (`GATE_GAP`, `B1_*`).
- **Lecture interne vs export SMF** : mêmes événements (`tickEvents`). Différences : la lecture programme en secondes (Web Audio, `when = t0 + swingOff·sd`, durée `dur·sd`) et envoie du MIDI temps réel ; l'export arrondit en ticks (`a=round(t·ST)`, fin = `a+round(dur·ST)`, bornée par la durée totale) et ajoute Program Change/CC au pas 0. Les synthés internes sont indépendants de `MIDI_HORIZON_MS`.
- Scheduler : `setInterval` 25 ms ; `sched()` programme jusqu'à 120 ms à l'avance ; `nextT`, `tick`. v2.2 : même timer appelle `midiPump()` ; horizon d'envoi `MIDI_HORIZON_MS = 60` ; après Stop, `startPlay` attend le dernier horodatage confié.
- Stop / Note-Off / changement de sortie / limites Web MIDI : docs/14 (« B2 — précisions de lecture »). Rappel : `clear()` optionnel et vide tout le port ; ordre entre horodatages différents non garanti par la spécification.
- MIDI Clock / synchronisation externe : **non implémentés** (le tempo interne pilote tout). Toute évolution MIDI Clock, scènes ou morphing live devra composer avec : le verrou B3 (D3), la file logicielle B2, et l'absence de transport MIDI.

## 4. Inventaire des fonctionnalités V2 à préserver (aucune suppression implicite)
| Fonctionnalité | Où |
|---|---|
| grille 6 pistes, inspecteur de pas (note, octave, accent, slide, gate/longueur, vélocité, probabilité) | ui1.js `buildTracks`, `tapStep`, `renderInsp` |
| longueur, densité, Gen, Mut, Lock, Mute, évolution par piste | ui1.js `buildTracks`, engine.js |
| styles (4), seed, Tout générer, Muter tout, tonalité/gamme, tempo, swing | ui2.js `bindPanels`, engine.js |
| macros Caractère (Acidcore/Tribe) | ui2.js `CH`, styles.js |
| évolution (mesures, intensité, retour, couches), « Capturer l'évolué » | engine.js `evoBar`, ui2.js |
| morph A/B, dériver | engine.js `morphTo`, ui2.js |
| annuler/rétablir ; sauvegarde auto ; import/export JSON | ui1.js, ui2.js, engine.js `sanitizeState` |
| export MIDI (ZIP de .mid par piste + multipiste + LISEZMOI), durée au cycle exact | engine.js `exportFiles`, ui2.js |
| routage MIDI : canal, Program Change, CC par piste ; sortie MIDI live | engine.js `initMsgs`, ui2.js `buildRoute`, audio.js |
| écoute interne (synthés + délai), raccourcis (Espace, Ctrl+Z/Y) | audio.js, ui2.js |

## 5. État du projet : validé / simulé / matériel / dettes
- **Validé par tests reproductibles** : non-régression v2.1 (golden), validation de projets (B4), verrou de structure (B3), durées au swing (B1, en ticks), format SMF (validation indépendante).
- **Seulement simulé** : B2 (journal `send()` + récepteur modèle), rétro-compatibilité v1.
- **Nécessite du matériel** : docs/18 §5 (H1–H10). **B2 : NON VALIDÉ POUR LE CONCERT.**
- **Dettes techniques** : `nextOnDist` ignore la probabilité des pas ; bascule d'évolution en lecture non réactive (comportement v2.1) ; trou de notes au changement de sortie MIDI ; `evo.ret` hors menu accepté ; globales partagées (un seul scope) ; pas de modules ni de typage.
- **Limites musicales** : docs/15 §6–7 (L1–L5). Hypothèses d'Acidcore et de Tribe non validées par écoute ni corpus.

## 6. Périmètre de réflexion V3 (propositions, NON décisions)
Point de départ : GTS sait générer des patterns mais n'a pas d'intelligence compositionnelle globale. Deux problèmes **distincts** :
- **P1** : Acid Tekno et Hardtek reposent encore sur `genLegacy` (grammaires non distinctes).
- **P2** : absence de coordination entre pistes (concerne les quatre styles, Acidcore et Tribe compris).
Axes à étudier, à confronter au code réel et à un corpus avant toute décision : Musical DNA (identité globale, caractère effectif pour chaque style) ; quatre grammaires distinctes ; relations kick/clap/hat/perc/acid/lead et cohérence rythmique-harmonique ; mutations adaptées au rôle et au style ; phrases, tension, résolution, transitions ; évolution à long terme et organisation de morceaux ; intelligence hybride (règles, génératif, adaptatif) avec contrôle humain prioritaire.
Contraintes à préserver : reproductibilité par seed, identité lecture/export (`tickEvents`), compatibilité des projets V2 (docs/17), golden comme garde-fou.
