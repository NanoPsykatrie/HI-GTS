# GTS 3.0.0-dev.3 — gel de la dev.2 levé : décisions MIDI, moteur de son, mode instrument, skins

Date : 19/12/2026. Base : dev.2 (audit-rev2). Choix de l'utilisateur : plugin **par étapes** (moteur de son + skins en HTML d'abord), **synthèse pure**, pilotage MIDI « notes, pitch, accent, slide, enveloppes, etc. », **application des 5 recommandations de docs/22**.

## 1. Les 5 limites de docs/22 — recommandations appliquées (comportement inversé par rapport à la dev.2)
| Sujet | dev.2 | dev.3 | Test |
|---|---|---|---|
| SPP (F2) en esclave | ignoré | lu (14 bits, 1 pas = 1 beat MIDI = 6 impulsions) ; Continue reprend à la position | `test-v3-midi-limites` L1, navigateur E1 |
| Continue sans SPP | repart du pas courant | reprise au pas mémorisé par l'esclave (position connue) | idem |
| Perte puis retour d'horloge | grille décalée | impulsions manquantes estimées, grille réalignée (message explicite) | L2, E2 |
| Tempo mesuré | écrit seulement si « suivre le tempo » | toujours mesuré ; durées de notes calculées sur le tempo mesuré, `S.bpm` écrit seulement si coché | L3, E3 |
| Horloge à l'arrêt (maître) | aucune | option « Horloge continue à l'arrêt » (sans Start) | E4 |
| Fausse « perte » juste après Continue | — | `Slave.last` remis à zéro à Start/Continue (défaut trouvé pendant le développement) | L9 + mutant 38 |

Le maître GTS n'envoie **jamais** Continue ni SPP (seulement Start depuis 1.1.1) : la RS7000 ignore le SPP en horloge externe.

## 2. Moteur de son (`src/synth3.js`) — Web Audio, synthèse pure
Voix : kick, clap, hat (ouvert/fermé, choke), perc FM, **ACID** (mono, 2 filtres passe-bas en cascade, accent, slide legato sans retrig d'enveloppe, drive), **LEAD** (8 voix supersaw + sub, ADSR, chorus). FX : delay ping-pong calé sur le pas, réverbe convolution (IR synthétique graine fixe). Chaîne master : saturation → HP 20 Hz → compresseur → volume → limiteur → écrêtage ≤ 0,98.
Paramètres : schéma unique (`SCHEMA`), boutons dans le panneau « Son » (souris, molette, flèches, double-clic = défaut), presets export/import JSON validés. Réglages stockés dans `localStorage` (`gts3-sound`, `gts3-inst`, `gts3-skin`), **pas** dans le format de projet (inchangé). Le son « v2 » (ancien) reste sélectionnable.

## 3. Mode instrument (piloté par le DAW)
Entrée MIDI choisie, canal → cible (défaut 1 = acid, 2 = lead, 10 = batterie). Note on/off, vélocité, accent par seuil, pitch bend (±plage), mod wheel → cutoff, CC mappables avec Learn (défauts : 74 cutoff, 71 résonance, 75 decay, 76 env mod, 77 slide, 78 drive, 79 wave, 7 volume, 10 pan, 91 réverbe, 94 delay, 73/72/70 ADS, 80 sub, 81 detune, 93 chorus), CC123/120 = all notes off. Option « prise de contrôle » : les pistes mappées sur l'instrument ne jouent plus la voix du séquenceur.
**Les numéros CC par défaut sont les nôtres** (aucune machine supposée) ; le mappage est modifiable.

## 4. Skins
Atelier (défaut, aspect existant), Freeparty, Darkpsy, Industriel, Labo, LCD. Génériques : **aucune reproduction du Vibe FM**.
« Vibe FM Mk1 » : non identifié avec certitude. Hypothèse (non vérifiée) : M-VAVE FM-1 (workbench web open.m-vave.com/fm1-workbench). Le panneau est de style « façade matérielle » mais n'imite pas cet appareil.

## 5. Mesuré / non mesuré
Mesuré (OfflineAudioContext, Chromium headless, `test-browser-synth` 36 assertions) : fréquence fondamentale du kick, balayage, tenue, 3 rafales du clap, choke des hats, hauteur acid/lead, fermeture du filtre, accent ×1,31, glide 110→163 Hz sans retrig, polyphonie, crête ≤ 1, mappage CC, pitch bend. Synthé : 37 assertions. Navigateur dev.3 : 45 assertions. Mutation : 38/38 tués.
**Non fait / non démontré** : écoute (la qualité sonore n'est PAS jugée), test sur Chrome réel et casque, DAW réel (loopMIDI + Ableton), matériel (C/M/L de docs/23, 25). Constats : (1) à réglages extrêmes (feedback 0,9, tout au maximum) deux rendus peuvent diverger ; (2) **boucle de delay (feedback) non reproductible à l'échantillon dans Chromium** : mesuré sur un graphe Web Audio minimal sans code GTS (écart max 0,1–0,4 ; 1er écho à la même position ; énergie ±0,6 %). Ce n'est pas un aléa de GTS ; le test borne l'énergie avec feedback et exige l'identité (< 5e-3) sans feedback. Écoute non effectuée : impact audible non évalué (probablement nul).
**Plugin natif (VST3/CLAP/M4L)** : non réalisé — impossible à compiler/tester ici. Étape suivante : wrapper (ex. M4L / WebView / JUCE) autour de `dist/gts3-engine.js` + `synth3.js`.

---

## 6. Correctif audio (retour d'essai de l'utilisateur, 19/12/2026)
Retour : « audio qui lag, grésille ; cutoff et résonance de l'acid, delay du lead et volume master sans effet audible ». Les 37 premiers tests du synthé passaient tout en laissant ces défauts : **ils mesuraient le son avec les paramètres posés à la création, jamais l'effet d'une commande tournée pendant la lecture**, et jamais le niveau avant limiteur. Mesures faites ensuite dans la vraie page, en temps réel (Chromium sans tête, sortie capturée) :

| Constat (avant correctif) | Mesure | Correctif |
|---|---|---|
| Chemin potard → moteur | **correct** : valeur, `I5.params`, `eng.P` et gain du nœud audio suivent (clavier et souris) | aucun ; test K2 (nœuds réels) ajouté |
| Cutoff acid inaudible | enveloppe = cutoff + env mod × 7000 Hz **absolus** : avec l'env mod par défaut, cutoff 0 → 1 = écart ≈ 0 dB (> 4 kHz : −22,5 / −22,3 / −21,9 dB) | enveloppe en **octaves au-dessus du cutoff** : > 4 kHz −36 → −28 → −23 → −20 dB (cutoff 0 → 0,2 → 0,38 → 0,8) |
| Cutoff/résonance changés pendant une note | pris en compte à la note suivante seulement ; et `gateOff` posé à la planification : jamais appliqué aux notes du séquenceur | `acidLive` (cutoff, résonance, molette) ; lead idem ; test « pendant une note tenue » : −9 → +11,6 dB |
| Volume master « sans effet » | oui au-delà de 0,8 : +1,4 dB pour +3,5 dB de gain (limiteur) ; mélange par défaut RMS 0,38, crête 1,39 **avant** compresseur, compression moyenne 5,2 dB, le compresseur Web Audio ajoute lui-même un gain de compensation | marge de niveau ×0,35 avant saturation ; RMS 0,25, crête 0,86, compression moyenne 2,5 dB, limiteur ≈ 0 ; volume 0,8 → 1,2 = +2,9 dB |
| Delay du lead peu audible | envoi 0,3 × retour 0,55 ≈ −16 dB sous le signal sec | défauts : envoi lead 0,4, retour delay 0,8 (réglables) ; test : écho 1,3e-2 RMS contre 1,5e-5 sans envoi |
| Grésillements | 105 sauts d'échantillon > 0,5 en 6 s (compression/écrêtage du limiteur), Q du filtre acid modifié par saut | **5** sauts en 6 s ; Q lissé |
| CPU / lag | rendu du pattern réel = 0,18 × temps réel sur 1 cœur de la machine d'essai ; le charleston = 0,128 (6 oscillateurs + bruit + 2 filtres recréés à chaque coup, ~18 ms/coup) | banque de charleston persistante : 0,042 ; coût total ≈ 0,10 |

**Non résolu / non démontré** : le grésillement et le lag **sur ta machine** (je n'ai ni ta carte son, ni ta charge CPU, ni d'écoute). Le panneau affiche maintenant un diagnostic réel : tampon et latence de sortie, charge audio moyenne/pic et coupures (`AudioContext.renderCapacity`, Chrome récent seulement), et le nombre de notes envoyées en retard à l'ordonnanceur (avance de 0,12 s, timer de 25 ms : `audio.js`, gelé). Si « notes en retard » > 0 : problème d'ordonnancement (thread principal) ; si « coupures » > 0 : charge audio. Limites connues : l'AudioContext est créé par `audio.js` (V2, gelé) en latence « interactive » par défaut ; pas d'AudioWorklet (graphe Web Audio natif).
Tests ajoutés : synthé 45 (dont effet audible des commandes, cutoff en cours de note, banque de charleston), navigateur dev.3 52 (K2 : potard → nœud audio ; D1 : diagnostic). Mutants manuels (réintroduction des défauts) : 5/5 tués.
