# 30 — Avis sincère et audit du « passeport » HI-GTS (22/12/2026)

*Auteur : Claude. Matériel : les 14 fichiers du dossier de passation. Chaque constat ci-dessous a été vérifié par un essai (Node ou Chromium headless), pas seulement par lecture. Le fichier maître (`HIGTS-V3.1.0-dev.1-ghi.html`, version OneDrive modifiée) **n'est pas dans le dossier** : tout ce qui n'est que dans ce fichier est non vérifiable ici.*

## Mon avis en bref
La **vision et la discipline sont bonnes** : GHI et synthé indépendants, fonctions pures, V2 intact, étapes testables, bonne spécification du synthé. Mais **le dossier lui-même n'est pas un projet qui tourne**, certains « ✅ » sont faux, et la méthode (réécrire des modules depuis zéro) est plus risquée que de repartir de la base modulaire testée qui existe déjà. Je ne ferais pas les 4 tâches telles quelles.

## Constats vérifiés
| # | Constat | Preuve |
|---|---|---|
| 1 | **`index.html` modulaire ne démarre pas** | Chromium : `SyntaxError: Identifier 'gcd' has already been declared` et `'clamp'` ; 0 case de séquence, 0 style dans le menu. Cause : `engine.js`, `ghi-core.js` et `synth-engine.js` sont chargés comme scripts classiques et redéclarent `gcd`, `clamp`, `pick`, `rng` |
| 2 | **`ui.js` est un squelette** | 232 lignes, ≈ 30 fonctions « TODO » (`voice`, `scheduleTick`, `buildTracks`, `ghiInit`…) : l'application n'existe pas dans ce dossier, seulement ses spécifications |
| 3 | **Les « ✅ » de `ETAT-DES-LIEUX` ne sont pas démontrés** | le tableau de tests reprend à l'identique mon rapport dev.1 ; or `engine.js` du dossier **diffère** de la V2 (empreinte différente, styles psytrance/psytek ajoutés, BPM changés, +gammes) : le test `v2-intact` (11/11) **ne peut pas** passer avec ce fichier, et les fonctions ajoutées (mixer, export WAV/Ableton/matériel, skins, styles) n'ont aucun test dans ce dossier |
| 4 | **`build.js` ne construit rien** | il affiche des messages ; `ROOT = ..` pointe hors du dossier ; `npm test` échoue (`tests/run-all.js` n'existe pas) |
| 5 | **`synth-engine.js` v1 : bugs** (mesurés sous Node) | voix **jamais libérées** (8/8 actives 1,1 s après 12 notes relâchées) ; triangle faux (plage −1 à 0, décalage continu −0,5) ; **résonance 0 = silence** ; LFO aléatoire non déterministe (`Math.random`) ; filtre LP seulement (HP/BP absents) ; **wavetable absente** ; vol de voix = « la plus grave » ; rendu échantillon par échantillon |
| 6 | **`SYNTH-PROPOSITION` coche ✅ ce qui n'existe pas** | « Wavetable (16 tables) », « filtre multimode LP/HP/BP » : absents du code |
| 7 | **« UTF-16 »** | les 14 fichiers fournis sont en UTF-8 valide ; le problème concerne le monolithe OneDrive (typiquement créé par une redirection PowerShell `>` ou `Out-File`, qui écrit en UTF-16 LE) — corrigeable en 1 commande, mais pas sans ce fichier |
| 8 | **`package.json` déclare « license: MIT »** | la licence de GTS n'a jamais été choisie (décision 1 du doc 27) ; à ne pas fixer par défaut |
| 9 | **Contradiction de règle** | « V2 intact » (engine.js ne se modifie pas) mais les nouveaux styles ont été ajoutés **dans** `engine.js`. Le bon mécanisme existe : `registerEngine` / modules V3, sans toucher au V2 |

## Ce qui est bon
`ghi-core.js` du dossier : extraction propre, **14/14** au banc sous Node ; la spécification du synthé (architecture, exigences de performance, étapes) est claire et cohérente ; les règles d'architecture sont les bonnes.

## Ce que j'ai fait (tâche 2, partielle)
`synth-engine.js` **v2** réécrit et testé : **34/34** sous Node. 8 voix libérées après le release et volées « la plus ancienne » ; 2 oscillateurs (sinus, triangle correct, saw, carré, pulse, **wavetable : 16 tables × 8 positions, bande limitée**) ; SVF **LP/HP/BP** ; 3 ADSR (reprise sans clic) ; 2 LFO (5 formes, aléatoire déterministe, synchro BPM) ; modulation vers hauteur/cutoff/résonance/volume/position wavetable ; paramètres lissés ; événements horodatés à l'échantillon ; **résultat identique quelle que soit la taille des blocs** (condition AudioWorklet, bug trouvé et corrigé) ; une seule fonction autonome (`HIGTS_SynthFactory`), **zéro variable globale** (plus de collision) ; CPU ≈ ×70 temps réel pour 8 voix tenues ; pas d'allocation par échantillon (tas +0,65 Mo sur 6 s).
**Limites** : jamais écouté ; pas encore dans l'interface ; pas de matrice 8 slots (étape 2), ni d'effets (étape 3) ; panoramique non implémenté (sortie mono) ; l'anti-repliement est mesuré (0,006 % hors harmoniques sur un do7) mais pas écouté.

## Mon plan pour les 4 tâches (et ce qu'il me faut)
| Tâche | Recommandation |
|---|---|
| 1. Nettoyage | **Repartir de la base modulaire déjà testée** (`higts-v3.1.0-dev.1-ghi.zip` : `src/`, vrai `build.js`, 68 tests GHI, suite complète) plutôt que du squelette. Extraire du monolithe OneDrive les ajouts (styles, mixer, exports, skins) en **modules V3** (sans modifier le V2), ré-encoder en UTF-8, déplacer `SKIN_MAP`, régénérer l'HTML par `build.js`. **Il me faut le fichier `HIGTS-V3.1.0-dev.1-ghi.html` modifié** (même en UTF-16 : je sais le lire) |
| 2. Synth Engine | **Fait** côté moteur (voir ci-dessus). Reste : worklet + test navigateur |
| 3. Intégration | sélecteur de source (Synth5 / Synth Engine / V2 / MIDI externe) via le même mécanisme que `ui5.js` (enveloppe de `voice`), le GHI restant avant le synthé et optionnel |
| 4. Panneau Synth | `ui7.js` : OSC 1/2, FILTER, ENVELOPES, LFO, MASTER, presets dans le projet — étape 1 seulement (modulation et effets viendront ensuite) |

Dans le dossier fourni, 1, 3 et 4 ne peuvent pas être faites correctement : il n'y a ni l'interface, ni le séquenceur, ni les tests des ajouts.
