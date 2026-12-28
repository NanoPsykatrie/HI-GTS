# Acid preview — politique A-efface, correctifs H1 et H2

Ce document décrit uniquement le contrat implémenté par les correctifs H1 (S11) et H2 (S12). Il ne constitue ni une mesure audio ni une validation d'écoute.

## H1 — Écriture persistante locale sur une instance Dual Acid (S11)

- Un aperçu FX global (`I5.previewFx`) reste une surcouche volatile appliquée aux moteurs GTS et Dual. Il ne modifie jamais `P`, `I5.params`, les descripteurs `S.v3instances` ni le projet sérialisé.
- Une écriture persistante locale sur une instance Dual (`v3DualUpdate` / `v3DualCommit`) met à jour le descripteur et le moteur ciblés, puis efface l'overlay du paramètre concerné sur cette seule instance.
- L'exception locale est mémorisée dans `V3DUAL.previewWinners` sous la forme `instanceId|paramètre`. Elle est indépendante par instance et par paramètre. Elle reste volatile et n'entre jamais dans les descripteurs persistés ni dans la sérialisation du projet.
- `v3DualApplyPreviewFx()` et `syncFx()` ne réactivent jamais une exception locale tant que la valeur de la macro correspondante ne change pas (une resynchronisation, un rendu ou une réhydratation à valeur inchangée la conserve). Le badge Dual lit l'état réel du moteur (`getPreviewParam`) et est rafraîchi sans reconstruire les contrôles.
- Un nouveau geste explicite sur un slider FX global (`#cut` ou `#res`) retire les exceptions locales de cette macro avant d'appliquer le nouvel aperçu à toutes les instances (`v3DualPreviewGesture`). Un changement de valeur de la macro, même sans geste explicite, lève aussi ces exceptions (dernier geste gagnant).
- Le retour de la macro à sa valeur neutre (`cut 0.5`, `res 0.55`, `dly 0.25`) retire les overlays et les exceptions locales de cette macro.
- Un remplacement de projet (import, undo/redo) retire les exceptions locales avant réhydratation ; l'aperçu global actif reste alors la surcouche du nouveau projet.

## H2 — Isolation V2 / GTS (S12)

- En mode `I5.snd === 'v2'`, les sliders `#cut`, `#res`, `#dly` et `#vol` écrivent uniquement l'état historique `fx` et pilotent le son V2. Ils n'écrivent pas dans `I5.previewFx` et ne touchent ni les previews GTS/Dual ni les paramètres persistants GTS.
- En mode V2, `syncFx()` n'applique ni volume de monitoring ni overlays GTS/Dual. Un potard GTS manipulé en V2 ne met à jour que `P` GTS, `I5.params` et `gts3-sound` ; il ne déplace pas les sliders FX et ne touche pas `fx`.
- En mode `gts`, les sliders FX pilotent `I5.previewFx`, les overlays GTS et les overlays Dual selon la politique H1. Les paramètres persistants restent distincts des valeurs d'aperçu.
- Le changement de mode passe par le handler réel du sélecteur `#i5snd` (`i5SetSoundMode`). Il neutralise les aperçus volatils (overlays GTS/Dual, exceptions locales, volume de monitoring, `I5.previewFx`) sans modifier `P`, `I5.params` ni le stockage des paramètres, puis repeint les sliders selon le système actif : `fx` en V2, neutre des aperçus en GTS.
- Un moteur GTS créé après des gestes FX V2 ne reçoit aucun preview parasite.

## F1 — Entrées GTS en mode V2

- En mode V2 (`I5.snd !== 'gts'`), les pads GTS ne créent ni ne déclenchent de moteur GTS.
- En mode V2, les messages MIDI destinés au moteur GTS (Note-On, Note-Off, pitch bend, aftertouch, etc.) sont ignorés sans créer ni solliciter le moteur GTS, donc sans voix ni erreur.
- Les CC MIDI de réglage GTS restent traités en V2 comme les potards GTS (H2) : ils mettent à jour `P` GTS, `I5.params` et `gts3-sound` sans créer de voix, sans déplacer les sliders FX et sans toucher `fx` ni les moteurs Dual.
- En mode GTS, pads, Note-On/Note-Off et CC pilotent le moteur GTS comme auparavant.

## F3 — Course entre écriture locale Dual et geste global

- Le traitement différé (file `V3DUAL.pending` + `requestAnimationFrame`) est conservé.
- Un geste global (`v3DualPurgePreviewWinners`), une neutralisation (`v3DualClearPreviewFx`) ou un changement de mode marque comme obsolètes les écritures locales encore en attente.
- Au flush, la valeur persistante différée est toujours appliquée au moteur, mais une entrée obsolète ne recrée ni exception locale (`V3DUAL.previewWinners`) ni overlay : le geste global, le neutre ou le mode V2 postérieur prévaut.
- Un nouvel `input`/`change` local postérieur au geste global remplace l'entrée en attente et redevient gagnant sur sa seule instance. En V2, aucune exception H1 n'est mémorisée.

## Preuves automatisées associées

- `tests/v3/test-browser-preview-acid-live.js` : S11 et politique de réactivation/neutre.
- `tests/v3/test-browser-preview-v2-isolation.js` : S12 via le sélecteur réel, y compris création/hydratation tardive d'une paire Dual en V2.
- `tests/v3/test-browser-preview-controls.js` : overlays GTS/Dual vérifiés en mode GTS actif.
- `tests/v3/test-browser-preview-f1-v2-inputs.js` : pads et MIDI GTS en V2 (Note-On, Note-Off, CC) et en GTS.
- `tests/v3/test-browser-preview-f3-gesture-race.js` : curseurs Dual réels (événements DOM `input`/`change`) contre geste global, neutre et bascule V2, flush rAF contrôlé.

Ces tests sont des preuves navigateur L1 (état runtime, DOM, événements AudioParam simulés). Aucune mesure de signal, écoute humaine ou validation matérielle n'est revendiquée.
