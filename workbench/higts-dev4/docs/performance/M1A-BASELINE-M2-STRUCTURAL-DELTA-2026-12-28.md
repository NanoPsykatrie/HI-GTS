# HI-GTS — baseline performance M1a et delta structurel M2

Date : 2026-12-28  
Référence historique M1a : `cbac2bae409d7498e1098a53133263591ee9edfd` (PR #82)  
Référence M2 de ce relevé : branche `feat/m2-midi13-live-output-2026-12-28`, commit source MIDI live à relever au HEAD courant.  
Nature : analyse statique / tailles de sources. Aucun benchmark navigateur ou mesure audio.

## 1. Baseline M1a fournie

Les deux rapports de performance transmis par Nano établissent, au SHA M1a :

| Artefact | Taille rapportée | Mesure |
|---|---:|---|
| `dist/gts3-engine.js` | ~224 Ko | taille d'artefact |
| `dist/artifact-fragment.html` | ~404 Ko | taille d'artefact |
| `index.html` | ~406 Ko | taille d'artefact |

Le profil audio est structurel : timer JavaScript 25 ms, lookahead audio ~120 ms, nœuds Web Audio créés par note, pas d'AudioWorklet observé. Temps de parse, FPS, CPU, heap et underruns non mesurés. Ces chiffres ne doivent pas être extrapolés comme benchmark M2.

## 2. Delta M2 observé dans les sources

Tailles UTF-8 calculées sur les contenus source présents dans la branche M2 lors de l'inventaire :

| Fichier | Octets |
|---|---:|
| `src/v3/midi13-live.js` | 5 428 |
| `src/ui8-midi13.js` | 11 769 |
| `tests/v3/test-midi13-live.js` | 3 021 |
| `src/v3/track-model.js` | 9 623 |
| `build.js` | 4 098 |

Ces tailles sont un instantané antérieur aux derniers petits correctifs de scheduler/tests ; elles ne sont pas les tailles du bundle généré final. Le scheduler M2 est un chemin MIDI séparé, cadencé par un timer UI de 10 ms dans l'interface et utilisant des timestamps Web MIDI. Il ne remplace pas le scheduler audio V2.2.

## 3. Points de vigilance M2 identifiés pendant la revue

- Web MIDI `output.clear()` est utilisé à l'arrêt lorsque disponible afin d'annuler les événements horodatés encore en attente ; le lecteur envoie ensuite les Note-Off de sécurité et CC123 sur les canaux qu'il a effectivement utilisés.
- Si une sortie n'expose pas `clear()`, l'arrêt ne peut pas garantir l'annulation des événements futurs déjà confiés au port ; le flush est repoussé après le dernier timestamp programmé. C'est une limite explicite à tester sur les navigateurs cibles.
- La probabilité de step et l'accent sont traduits dans le chemin MIDI (tirage probabiliste ; accent = hausse de vélocité plafonnée à 127). Les ratchets sont répartis dans la durée du pas.
- Le flag slide Acid n'a pas encore de sémantique MIDI dédiée. Pas de preuve de legato/glide TB-303.
- Le port MIDI sélectionné est partagé par les 13 parties ; la séparation se fait par canaux 1–13. `midi.port` par piste n'est pas encore utilisé pour sélectionner plusieurs sorties physiques.
- Le CC123 ciblé peut affecter tout autre instrument qui écouterait le même canal sur le même port. Le routage studio doit donc réserver les canaux HI-GTS ou accepter cette portée.

## 4. Mesures encore requises

1. Rebuild sur le HEAD M2 final et relever les octets exacts de `index.html`, `artifact-fragment.html` et `gts3-engine.js`.
2. Chrome Performance : 10–20 s, 13 pistes actives, BPM 167, pattern dense ; relever tâches longues et coût du pump.
3. Essai loopMIDI/Ableton : vérifier les 13 canaux, arrêt avec notes longues, Stop/restart, déconnexion/reconnexion.
4. Distinguer latence/jitter MIDI de la charge Web Audio V2.2 ; ne pas déduire l'un de l'autre.

## 5. Verdict

La baseline M1a ne montre pas de raison de réduire le bundle avant l'essai studio. Le delta M2 ajoute un scheduler MIDI et une surface UI modestes en taille source. Aucune conclusion de performance temps réel ne peut être tirée sans rebuild et profil navigateur ; aucun test Ableton des 13 parties n'est revendiqué ici.
