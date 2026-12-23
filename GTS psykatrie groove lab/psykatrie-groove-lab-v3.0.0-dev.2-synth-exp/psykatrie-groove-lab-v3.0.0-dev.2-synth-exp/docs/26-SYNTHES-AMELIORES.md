# 26 — Synthés internes « améliorés » (variante expérimentale de la V3 dev.2)

> **Statut : EXPÉRIMENTAL, jamais écouté par le développeur (Claude).** Tout ce qui touche au timbre est une **hypothèse à écouter**. Ce qui est démontré, c'est la fidélité du 303 à Open303 et le bon fonctionnement technique (§5). Cette variante **n'est pas le paquet audité dev.2** : `index.html` et `dist/` diffèrent (voir §7).

## 1. Ce qui a été fait
| Élément | Avant (V2) | Maintenant (réglage « Améliorés ») | Origine |
|---|---|---|---|
| **Acid (303)** | scie + passe-bas biquad, enveloppes approximatives | **portage JavaScript d'Open303** : filtre 4 pôles « TeeBee » à rétroaction filtrée, enveloppes principale/accent avec les deux filtres RC, glissando, enveloppe d'amplitude, passe-tout / passe-haut / coupe-bande de sortie, suréchantillonnage ×4 | **Open303, Robin Schmidt, MIT** (§3) |
| Kick | sinus à balayage simple | sinus à 3 composantes de hauteur, saturation douce, claquement de bruit filtré | écrit pour GTS |
| Clap | bruit filtré, 3 rafales | 4 rafales de bruit passe-bande + queue | écrit pour GTS |
| Hat | bruit passe-haut | 6 oscillateurs carrés « métalliques » (fréquences de circuit TR-808 publiées) + bruit, filtrés ; ouvert/fermé | écrit pour GTS |
| Perc | carré/triangle | rim (2 modes + claquement) ; toms (sinus à balayage + harmonique + claquement) | écrit pour GTS |
| Lead | 2 scies désaccordées + filtre | 5 scies polyBLEP désaccordées + sous-octave carrée, filtre 24 dB, envoi delay V2 conservé | écrit pour GTS |

**Réglage par défaut inchangé : « Classiques (V2) »** (panneau « Son de l'écoute » → *Synthés internes*). Le choix n'est **pas** dans le projet JSON (format inchangé). Curseurs ajoutés : *Env mod acid* et *Decay acid* ; les curseurs Cutoff, Résonance, Delay, Volume existants restent actifs (cutoff 314–2394 Hz exponentiel, plage nominale du 303 mesuré par Open303 ; résonance bornée à 92 % pour éviter l'auto-oscillation).

## 2. Comment ça marche (architecture)
- `src/v3/synth5-core.js` : **cœur DSP en JavaScript pur**, une seule fonction autonome, sans DOM ni Web Audio. Chargé tel quel par les tests Node **et** converti en texte pour un **AudioWorklet**.
- `src/ui5.js` : interface + branchement. Il **enveloppe** `voice` et `stopPlay` (comme `ui4.js` enveloppe le transport) : **`audio.js` n'est pas modifié**. Les événements envoyés au worklet sont **les mêmes** que ceux de l'export MIDI (`tickEvents`) : ce qu'on entend = ce qu'on exporte. Horodatage à l'échantillon.
- Sortie du worklet → **bus V2** (saturation + compresseur + volume) ; 2ᵉ sortie (lead) → **delay V2**.
- Chargement du worklet : URL `data:` d'abord, puis Blob. **Mesuré** : en double-clic (`file://`), Chromium refuse le Blob (origine opaque) ; l'URL `data:` fonctionne. En cas d'échec : retour automatique aux synthés V2 + message.
- Repli : tant que le worklet charge, les notes passent par les voix V2 (jamais de silence).

## 3. Sources, licences, ce qui n'a PAS été copié
- **Open303** (github.com/RobinSchmidt/Open303), licence **MIT** : algorithme porté. Texte de la licence ci-dessous (obligatoire si redistribué).
- **Firmwares FM-1 lus** : `charlesvestal/fm1-x0x` (**GPL-3.0**, qui porte lui-même Open303 + des drums 909/808 portés de 9W9/8W8/ER-99, GPL-3.0) et `megagott/mycelium-fm1` (GPL-3.0). **Aucun code GPL n'a été copié** : ils ont servi à identifier l'amont MIT (Open303) et à comprendre les choix d'adaptation. Copier du code GPL dans GTS obligerait à publier GTS sous GPL-3.0 : **décision de licence à prendre par Dr. Nano** (docs/08 : « aucune licence choisie »).
- Batterie et lead : écrits à partir de principes de synthèse publics ; **ils n'utilisent PAS les dépôts FM-1** (hypothèse de timbre, voir §6).

<details><summary>Licence MIT d'Open303 (à conserver)</summary>

```
The Open303 source code is released under the terms of the MIT license:

The MIT License

Copyright (c) 2009 Robin Schmidt (www.rs-met.com)

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
THE SOFTWARE.
```
</details>

## 4. Différences assumées avec Open303
1. Oscillateur : scie polyBLEP + « carré 303 » calculé directement (`-tanh(F·(2u−1)+O)` + polyBLEP sur son front dur) au lieu des tables mip-map FFT.
2. Décimation : filtre FIR à fenêtre de Kaiser (161 coefficients, retard 18 échantillons) au lieu de l'elliptique d'Open303.
3. Vélocité : léger gain 0,75–1,0 (Open303 n'utilise que l'accent ≥ 100). Accent = drapeau `acc` de GTS.
4. Paramètres fixes choisis par défaut (**hypothèses**) : accent 70 %, decay normal 200–2000 ms (curseur), decay d'accent 200 ms (valeur de la 303 d'origine), glissando 60 ms.
5. Équilibre des voix (`Engine.gain` : hat ×2,2, lead ×1,7 ; acid −9 dB) : **réglé par mesure RMS sur 2 exemples**, pas à l'oreille.

## 5. Preuves (niveaux : U unitaire · S simulé/headless · C Chrome réel · M matériel · Ref = comparé à Open303 compilé)
| Niveau | Contenu | Résultat |
|---|---|---|
| **Ref** | `tests/synth5/` : le **vrai Open303 (C++) compilé** (`open303-driver.cpp`) rend 3 scénarios (notes, accents, slides) ; le port JS est comparé | corrélation **0,9993 / 0,9994 / 0,9998** ; enveloppe RMS à **0,04–0,06 dB** en moyenne (pire cas 1,9 dB) ; pics à ±3 % |
| U | `test-synth5-core.js` : robustesse (paramètres extrêmes, aucune valeur NaN), horodatage à l'échantillon, déterminisme bit à bit, slide/note-off périmé, stop, accent, caractéristiques de batterie | **34 / 34** |
| S | `test-synth5-ui.js` : branchement avec faux objets (repli, messages, arrêt, échec) | **25 / 25** |
| **S** | `test-browser-synth5.js` : **Chromium headless réel** (Playwright, **une seule version**, `file://`). Exécute : chargement du worklet (pas seulement `addModule`) ; **signal mesuré sur le bus V2** (AnalyserNode) en classique puis en amélioré ; événements postés au worklet ; retour au silence après Stop ; **passage classique → amélioré pendant la lecture** (1 kick en V2 pendant le chargement, 6 ensuite par le worklet, aucun perdu ni doublé) ; retour au classique ; rendu hors-ligne par `OfflineAudioContext` ; aucune erreur JS | **19 / 19** |
| tout | suite historique (V2, V3, golden, B1–B4, validation MIDI, navigateur) | **0 échec** ; `v2-intact` 11/11 |
| **C** | Chrome de bureau + vraie carte son | **AUCUNE mesure** |
| **Écoute** | timbre, équilibre, agrément | **AUCUNE** |
Charge CPU mesurée sous Node (charge dense, 1 cœur) : ≈ 9 % d'un cœur à 44,1 kHz (×11 temps réel) ; non mesurée dans un vrai worklet.

## 6. Limites et pistes
- **Navigateurs** : seul le Chromium de Playwright (headless) a été exercé. Chrome/Edge de bureau, Firefox et Safari ne le sont pas ; le chargement par URL `data:` y est **à confirmer version par version**. Si le chargement échoue, retour automatique aux synthés V2 avec message.
- **Transition** : si on lance la lecture juste après avoir choisi « Améliorés », les toutes premières notes sortent en V2 (timbre différent) puis le worklet prend le relais ; le chargement démarre dès le choix du réglage, donc le cas est rare. À entendre.
- **Écart RMS** : 1,9 dB au pire est mesuré sur fenêtres de 10 ms du scénario slides ; les corrélations montrent la fidélité **à Open303**, pas la ressemblance avec une vraie TB-303.
- **Timbres de batterie et lead : hypothèses.** À comparer à l'oreille (Classiques / Améliorés pendant la lecture).
- Gigue de messages : les événements sont postés 120 ms à l'avance et horodatés à l'échantillon ; la gigue réelle du `postMessage` sur Chrome de bureau n'est **pas mesurée** (essai C à faire).
- Pas de compensation de latence (cf. docs/07 F5) : latence supplémentaire du FIR = 18 échantillons (0,4 ms).
- Pistes si l'écoute est concluante : modèles de circuit 808/909 réécrits depuis les publications (Werner, Abel, Smith) plutôt que depuis le GPL ; accent/slide « Devil Fish » ; mode forme d'onde carré (déjà dans le cœur : `blend`), non exposé.

## 7. Intégrité et gel de la V3
Le paquet **dev.2 gelé** (hash dans `SHA256SUMS.txt` du dossier de passation) **n'a pas été modifié**. Cette variante est une **copie** : `src/engine.js`, `styles.js`, `audio.js`, `standalone-shim.js` identiques octet pour octet à la V2.2 (test `v2-intact`). Fichiers ajoutés : `src/v3/synth5-core.js`, `src/ui5.js`, `tests/synth5/*`, `tools-render-demo.js`, ce document. `build.js` modifié (2 lignes) ; `tests/run-all.sh` (+3 tests). **L'audit indépendant doit continuer de porter sur dev.2.**

## 8. Reproduire
```
node build.js
node tests/synth5/test-synth5-core.js ; node tests/synth5/test-synth5-ui.js
NODE_PATH=$(npm root -g) node tests/synth5/test-browser-synth5.js       # Playwright + Chromium
node tools-render-demo.js examples/04-acidcore-seed666/projet.json demo/ex.wav 4   # rendu WAV (sans compresseur du bus)
# référence Open303 : g++ -fpermissive -w -include climits -include cstring -include cstdlib -I<Open303>/Source/DSPCode tests/synth5/open303-driver.cpp <Open303>/Source/DSPCode/rosic_*.cpp <...>/GlobalFunctions.cpp fft4g.o
```
