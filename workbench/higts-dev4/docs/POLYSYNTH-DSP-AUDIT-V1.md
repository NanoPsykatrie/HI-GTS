# POLYSYNTH ENGINE V1 — AUDIT DSP ET VALIDATION DES PRIMITIVES (PHASE 1B)

**Date :** 2026-12-25  
**Branche :** `feat/polysynth-engine-v1-2026-12-25`  
**Périmètre :** `src/v3/polysynth-params.js`, `src/v3/polysynth-dsp.js`, création de `tests/polysynth/`  
**Statut :** PHASE 1B terminée (audit, tests unitaires, corrections minimales démontrées). Aucun moteur PolySynth, aucun Voice Manager, aucun AudioWorklet, aucune chaîne d'effets n'est développé ou validé ici.

---

## 1. État Git initial et final

### 1.1 État initial (reprise de la PHASE 1B)

| Élément | Valeur |
|---|---|
| Worktree de travail | `C:\DEV\HI-GTS-polysynth` (worktree isolé de `C:\DEV\HI-GTS`) |
| Branche | `feat/polysynth-engine-v1-2026-12-25` |
| HEAD initial | `517b12e64914b764e34d8907a82f7974c6e2c3b4` — `wip(polysynth): sauvegarde technique - primitives et parametres non valides` |
| Commit précédent | `3e1ea0ae62dc13b0c85678fd734d87240b113d37` — `docs(polysynth): diagnostic de compatibilite et plan d'integration V1` |
| Branche de base / merge-base | `origin/feat/v3-track-event-generation-2026-12-24` @ `dad1f52dcb446dabd7dd70c4a3719a8b41b68041` (PR #43 Draft, non fusionnée) |
| Modules audités | `src/v3/polysynth-params.js` (286 lignes), `src/v3/polysynth-dsp.js` (155 lignes), tous deux déjà commités dans le WIP `517b12e` |
| Dossier de tests POLYSYNTH | absent |
| Modifications non commitées | 3 artefacts générés préexistants : `workbench/higts-dev4/dist/artifact-fragment.html`, `workbench/higts-dev4/dist/gts3-engine.js`, `workbench/higts-dev4/index.html` |

Aucun outil de reconstruction (`node build.js`) n'a été exécuté pendant cette phase. Les trois artefacts générés n'ont été ni lus en écriture ni modifiés. Aucun autre worktree n'a été touché (`C:\DEV\HI-GTS` sur `main` @ `69ef215d`, `C:\DEV\HI-GTS-ghi-filter` sur `core/ghi-filter-2026-12-23` @ `6b829673`, `C:\DEV\HI-GTS-groove-study` sur `research/groove-intelligence-study-2026-12` @ `c18d4356`).

### 1.2 État final

| Élément | Valeur |
|---|---|
| Branche | inchangée : `feat/polysynth-engine-v1-2026-12-25` |
| Dernier commit de code/tests | `b8bfd8a4b45551755400434480fe31dd6652dc2c` — `test(polysynth): ajouter les tests unitaires au runner general` |
| Commit de ce rapport | HEAD final de la branche (commit de documentation ajouté après `b8bfd8a4` ; parent = `b8bfd8a4b45551755400434480fe31dd6652dc2c`) |
| Nouveaux fichiers suivis | `tests/polysynth/harness.js`, `tests/polysynth/fft.js`, `tests/polysynth/test-params.js`, `tests/polysynth/test-dsp.js`, `docs/POLYSYNTH-DSP-AUDIT-V1.md` |
| Fichiers sources modifiés | `src/v3/polysynth-params.js`, `src/v3/polysynth-dsp.js` |
| Runner modifié | `tests/run-all.sh` (+2 lignes `run`, aucun autre changement) |
| Modifications non commitées finales | les 3 mêmes artefacts générés préexistants, toujours seuls fichiers `M` : `dist/artifact-fragment.html` (+978/−12), `dist/gts3-engine.js` (+826/−7), `index.html` (+978/−12) ; empreintes SHA-256 finales (préfixes, à titre de traçabilité) : `FBB8437A319C96B3…`, `39027AC20EE3C774…`, `BF79A5B3110FFBA7…` |
| Sources V2 historiques (`src/engine.js`, `src/styles.js`, `src/audio.js`, `src/standalone-shim.js`) | inchangées |
| `tests/golden/*` et tests historiques | inchangés |
| Artefacts `dist/*` et `index.html` | non reconstruits, non commités, non modifiés |
| Merge / push / changement de branche | aucun |

Le rapport lui-même ne peut pas contenir son propre SHA de commit (dépendance circulaire) ; il est identifié par `git log -1 -- workbench/higts-dev4/docs/POLYSYNTH-DSP-AUDIT-V1.md`.

---

## 2. SHA des commits

| SHA | Message | Contenu |
|---|---|---|
| `dad1f52dcb446dabd7dd70c4a3719a8b41b68041` | base de branche (préexistant) | `origin/feat/v3-track-event-generation-2026-12-24` |
| `3e1ea0ae62dc13b0c85678fd734d87240b113d37` | `docs(polysynth): diagnostic de compatibilite et plan d'integration V1` (préexistant, PHASE 0) | `docs/POLYSYNTH-ENGINE-V1-PLAN.md` |
| `517b12e64914b764e34d8907a82f7974c6e2c3b4` | `wip(polysynth): sauvegarde technique - primitives et parametres non valides` (préexistant, HEAD initial) | `polysynth-params.js`, `polysynth-dsp.js` (441 insertions) |
| `2124747dd18d56821ddff125465948b50053416e` | `test(polysynth): suite unitaire params et primitives DSP` | 4 fichiers de `tests/polysynth/` : `harness.js` (50 lignes), `fft.js` (61), `test-params.js` (344), `test-dsp.js` (843) — 1298 insertions. Commité **avant** les corrections pour figer le run pré-correctif. |
| `ed1c1437fbf7933f704806f00813a4615dd2f326` | `fix(polysynth): durcir parametres et primitives DSP` | `polysynth-params.js` (+13/−4), `polysynth-dsp.js` (+31/−7). Corrections minimales des défauts démontrés. |
| `b8bfd8a4b45551755400434480fe31dd6652dc2c` | `test(polysynth): ajouter les tests unitaires au runner general` | `tests/run-all.sh` (+2 lignes : `polysynth-params`, `polysynth-dsp`) |
| HEAD final (documentation) | commit ajoutant ce rapport | `docs/POLYSYNTH-DSP-AUDIT-V1.md` ; parent `b8bfd8a4b45551755400434480fe31dd6652dc2c` |

Aucun push, aucun merge, aucun rebase, aucun amendement d'un commit déjà créé.

---

## 3. Inventaire des fonctions examinées

### 3.1 `src/v3/polysynth-params.js` (286 → 296 lignes)

Module pur exposant `GTS3.PolySynthParams` (objet figé), sans DOM, Web Audio, global V2, aléa ni horloge. Schéma : **124 descripteurs**, **16 groupes** (`master`, `voice`, `unison`, `osc1..3`, `filter`, `ampEnv`, `filterEnv`, `modEnv`, `lfo1..3`, `matrix`, `fx`, `midi`), dont **37 paramètres `fx.*`**, **13 sources** de modulation, **27 destinations** de modulation (dont **15 `fx.*`**), **12 divisions musicales** (`DIVISIONS` inclut aussi `''`), `MAX_MATRIX_ROWS = 64`.

| Fonction / donnée | Rôle | Revue |
|---|---|---|
| `ENGINE_ID`, `ENGINE_VERSION`, `SCHEMA_VERSION`, `MAX_MATRIX_ROWS` | constantes de contrat | testées |
| `WAVES`, `LFO_WAVES`, `FILTER_TYPES`, `DIVISIONS`, `MOD_SOURCES`, `MOD_DESTINATIONS` | constantes figées | testées (contenu et gel) |
| `SPEC`, `SPEC_LIST` | schéma indexé et liste ordonnée des descripteurs | testés (cohérence, gel après correction) |
| `desc`, `num`, `int`, `bool`, `en` (internes) | construction du schéma | revue statique ; validées indirectement par les 124 descripteurs |
| `defaults()` | objet de paramètres par défaut, neuf | testé (déterminisme, fraîcheur, cohérence avec chaque descripteur) |
| `validRow(row, strict)` (interne) | validation/normalisation d'une ligne de matrice | testée indirectement via `sanitize` et `applyParam` |
| `validateValue(d, value)` (interne) | validation typée, arrondi entier, bornage, matrice | testée indirectement via `sanitize` et `applyParam` |
| `sanitize(input, options)` | assainit un objet partiel, retourne `{params, notes}` | testée (entrées nulles/invalides/partielles/inconnues, NaN, ±Infinity, bornes, matrice, non-mutation, déterminisme, idempotence, `strictMissing`) |
| `applyParam(params, name, value)` | applique un paramètre sur place, retourne `{ok, value?, clamped?, error?}` | testée (succès, bornage, entier, matrice copiée, noms inconnus/prototypes, cibles invalides, absence de mutation en cas d'erreur) |
| `getDefault(name)` | valeur par défaut d'un nom (ou `undefined`) | testée (124 noms, clés inconnues/prototypes, matrice neuve) |
| `divisionCyclesPerBeat(division)` | conversion division musicale → cycles par temps | testée (12 divisions exactes + 20 cas invalides) |
| `activeOscCount(params)` | nombre d'oscillateurs actifs | testée (0/1/2/3, entrées invalides, booléens stricts) |
| `descriptors()` | copies de descripteurs pour futurs panneaux | testée (longueur, ordre, copies, mutations isolées, métadonnées) |
| `groups()` | noms de paramètres par groupe | testée (couverture exacte, cohérence avec `descriptor.group`, copies isolées) |
| `clone(v)` | copie récursive de tableaux / copie d'objets | partiellement testée (utilisée pour les instantanés d'absence de mutation et d'idempotence ; pas de test exhaustif d'objets exotiques) |

### 3.2 `src/v3/polysynth-dsp.js` (155 → 180 lignes)

Module pur exposant `GTS3.PolySynthDSP` (objet figé). Aucun chargement par `build.js` (`V3_CORE`) ni par `tests/v3/load.js` à ce stade ; les tests chargent les deux modules dans un contexte `vm` minimal `{ GTS3: {} }`.

| Fonction / méthode | Rôle | Revue |
|---|---|---|
| `PI`, `TAU`, `clamp` | constantes et borne utilitaire | `clamp` testé (3 cas) ; constantes exportées |
| `Rng(seed)`, `reseed(seed)`, `next()` | PRNG xorshift32 déterministe, sortie `[-1, 1)` | testés (déterminisme, références numériques, graines 0/négatives/>2³²/NaN, reseed, distribution 200 000 tirages, état non nul) |
| `seedMix(base, a, b, c)` | mélange déterministe de graines 32 bits | testé (valeurs de référence, unicité, 500 mélanges, entrées non numériques) |
| `polyBlep(t, dt)` | résidu PolyBLEP aux transitions | testé (formule exacte, domaine, `dt` invalide/≥0,5, continuité, antisymétrie, limites) + oscillateur saw de test naïf vs corrigé (FFT) |
| `Env` : `reset`, `kill`, `trigger`, `release`, `isActive`, `isReleasing`, `tick` | enveloppe ADSR | testée (cycle complet, timings, minima, sustain 0/1, release pendant attack, retrigger pendant release, durées extrêmes, `dt` et paramètres invalides) |
| `Lfo(seed)` : `reset`, `step` | LFO sine/triangle/square/saw/random S&H | testée (phases, formes, rebouclage positif/négatif, inc 0/extrême/invalide, profondeur, waveId, S&H, reset, constructeur, graine 0) ; synchronisation musicale testée par combinaison avec `divisionCyclesPerBeat` |
| `svfReset(ic)` | remise à zéro de l'état SVF | testée indirectement et via réponses impulsionnelles |
| `svfCoeffs(cutoff, resonance, sr)` | coefficients TPT SVF `{a1, a2, a3, k}` | testée (balayage 5 `sr` × 6 coupures × 5 résonances, `k = 1/Q`, entrées invalides, bornes) |
| `svfTick(ic, x, mode, a1, a2, a3, k)` | échantillon TPT SVF, modes 0 LP / 1 HP / 2 BP / 3 Notch | testée (réponse impulsionnelle/FFT vs formule analytique, 4 modes, 22,05/48/96 kHz, DC, sinus au cutoff Q=25, stabilité 48 configs × 3000 échantillons, entrées/état/coefficients corrompus) |
| `driveInput(x, drive)` | drive d'entrée avec compensation de gain | testée (identité à 0, continuité 0/0,5/1, symétrie impaire, gain petit signal, bornes, monotonie, entrées invalides) |
| `saturateOutput(y, sat)` | saturation de sortie avec mix | testée (identité, continuité, symétrie impaire, formule `tanh(3y)/tanh(3)`, borne, monotonie, entrées invalides) |
| `softLimit(x)` | limiteur doux transparent sous 0,9, borne < 0,999 | testée (transparence, continuité, symétrie, monotonie, borne, entrées non finies) |
| `hzFromMidi(note)` | conversion MIDI → Hz | testée (0, 57, 60, 69, 81, 127 ; NaN documenté comme propagé) |

---

## 4. Défauts identifiés

Référence : suite unitaire commitée en `2124747`, exécutée avant toute correction. Résultats pré-correctifs : **24 échecs / 324 assertions** pour les paramètres et **141 échecs / 706 assertions** pour les primitives DSP.

### 4.1 Module paramètres

| ID | Fonction | Défaut démontré | Preuve pré-corrective |
|---|---|---|---|
| P1 | `SPEC`, `SPEC_LIST`, `desc()` | Schéma exporté mutable : `SPEC` et `SPEC_LIST` non figés ; les tableaux `values` des descripteurs et le `default` matrice (`[]`) restaient mutables. | 2 échecs : `SPEC est figé`, `SPEC_LIST est figé`. |
| P2 | `validateValue` / `sanitize` / `applyParam` (type `int`) | Le bornage silencieux des entiers ne positionnait pas `clamped` : `sanitize` ne notait pas les entiers hors bornes, `applyParam` retournait `clamped:false` tout en bornant. Ex. `polyphony=999` → 64 sans note. | 7 échecs de note `hors plage` dans `sanitize` (`polyphony` 0/1000/−7, `unison.count` 0/99, `osc1.semi` 100, `osc1.octave` −100) + 2 échecs `applyParam` (`clamped:true` attendu pour `polyphony` 1000 et 0). |
| P3 | `sanitize` (branche `modMatrix`) | `modMatrix[i].depth` hors `[-64, 64]` était borné silencieusement par `validRow`, sans note indexée. | 1 échec : note `modMatrix[0]`/`modMatrix[1]` absente pour des profondeurs ±1000. |
| P4 | `applyParam(params, name, value)` | Cible non objet : exception `TypeError` sur `null`/`undefined` (accès propriété), et succès silencieux sans écriture sur primitive ou tableau (mode non strict). | 6 échecs : cibles `null`, `undefined`, `42`, `'texte'`, `true`, `[]` → attendu `{ok:false,error}` sans exception. |
| P5 | `activeOscCount(params)` | Retournait `1` quand les trois oscillateurs étaient désactivés (repli `n` sinon `1`), levait une exception sur `null`/`undefined`, et comptait les valeurs truthy non booléennes (`1`, `'oui'`). | 6 échecs : 0 oscillateur attendu 0 obtenu 1 ; entrées `null`, `undefined`, `42`, `'x'` ; `{1,'oui',true}` attendu 1 obtenu 3. |

Total paramètres : 2 + 9 + 1 + 6 + 6 = **24 échecs**.

### 4.2 Module DSP

| ID | Fonction | Défaut démontré | Preuve pré-corrective |
|---|---|---|---|
| D1 | `polyBlep(t, dt)` | Aucune garde de domaine : `dt=Infinity` donnait `−1` pour toute phase ; `dt ≥ 0,5` produisait des valeurs invalides (`polyBlep(0, 0.5) = −1`, `polyBlep(0.25, 0.5) = −0.25`) ; `t` hors `[0,1)` explosait (`t=−0.1,dt=0.1 → −4` ; `t=2 → 121` ; `t=100 → 982081` ; `t=±Infinity → ±Infinity`). | 27 échecs (phases hors `[0,1)` et `dt` invalides/≥0,5). |
| D2 | `Env.tick` (validation de `dt`) | `dt=NaN` empoisonnait `value` à `NaN` sans changer d'état ; `dt<0` faisait reculer la valeur en attaque ; `dt=Infinity` faisait sauter l'attaque à 1 et changeait d'état ; `dt=−Infinity` rendait `value` infinie ; après l'empoisonnement par `NaN`, même `dt=0` restait `NaN`. | 10 échecs : `dt` ∈ {NaN, −dt, 0, Infinity, −Infinity} × {valeur inchangée, état inchangé}. |
| D3 | `Env.tick` (paramètres non finis) | `attack=NaN` et `decay=NaN` rendaient les sorties `NaN` ; `sustain=NaN` rendait la valeur `NaN` au sustain ; les minima existants ne couvraient pas `NaN`. | 3 échecs : `attack NaN`, `decay NaN`, `sustain NaN` → sorties non finies. |
| D4 | `Lfo` (`step`, constructeur) | `inc` négatif non normalisé (`phase 0.05 + (−0.1) = −0.05` au lieu de 0.95, pas de nouveau tirage S&H sur front négatif, carré faux) ; `inc` `NaN`/`±Infinity` corrompait `phase` (`NaN`, `−Infinity`) et `Infinity` déclenchait un tirage S&H parasite ; `depth` `NaN`/`±Infinity`/`undefined` produisait `NaN`/`±Infinity` ; un `waveId` inconnu retombait sur le S&H au lieu de 0 ; `new Lfo(0)` utilisait la graine 1 (repli sur 1 quand la graine est falsy) et n'initialisait pas `sh` (contrairement à `reset(…, seed)`). | 24 échecs répartis sur inc négatif (phase, S&H, carré), inc invalides, depth non finie, waveId invalide, `Lfo(seed)`/`Lfo(0)`/`sh`. |
| D5 | `svfCoeffs(cutoff, resonance, sr)` | Entrées invalides non assainies : `sr` nul/négatif/`NaN`/`±Infinity`/non numérique produisait `a1..a3` `NaN`, infinis ou aberrants (`sr=−48000` reflétait une fréquence négative ; `sr='48000'` tolérait la chaîne) ; `cutoff` `NaN`/non numérique produisait `NaN` ou un repli à 10 Hz par coercition de `null`/`[]` à 0 ; `resonance` `NaN`/non numérique produisait `NaN`, et `resonance=±Infinity` tombait sur `k=0.04` (résonance max) au lieu d'un repli sûr. | 30 échecs : `sr` invalides (8 × 2 assertions), `cutoff` invalides (6 × 2), `resonance` invalides (7 × 2), `(NaN, NaN, NaN)` (1 échec). |
| D6 | `driveInput(x, drive)` | Discontinuité en `drive=0` : `driveInput(1, 0) = 1` mais `driveInput(1, 1e-9) = 0.761594` ; `drive > 1` non borné (le signal s'effondrait vers 0 pour `drive=1e9`) ; `NaN` propagé ; `drive=+Infinity` donnait 0 ; `x=±Infinity` non traités (`Infinity` à `drive=0`, `NaN` ailleurs). | 23 échecs : continuité/borne `drive=0` et `drive>1`, `NaN`, `±Infinity`, `drive` `NaN`/`∞`/`>1`. |
| D7 | `saturateOutput(y, sat)` | `sat=NaN`/`+Infinity` rendait `NaN` ; `sat > 1` n'était pas borné (`sat=2, y=10 → −7.99` au lieu de ~1.005) ; `y=NaN` propageait `NaN` ; `y=±Infinity` rendait `NaN` ou `Infinity` selon `sat`. | 24 échecs : `sat=∞`/`NaN`, `sat>1`, `y=NaN`, `y=±∞`. |

Total DSP : 27 + 10 + 3 + 24 + 30 + 23 + 24 = **141 échecs**.

### 4.3 Points examinés sans défaut démontré

- `Rng` / `seedMix` : déterminisme, références numériques, graine 0 → secours `2463534242`, graines négatives/≥2³²/NaN, `reseed`, distribution sur 200 000 tirages et état 32 bits non nul : tous les tests passent avant correction.
- `polyBlep` sur son domaine valide, continuité aux transitions, antisymétrie, et réduction d'énergie non harmonique de l'oscillateur de test : passent avant correction.
- `Env` sur paramètres finis : transitions, timings, minima, sustain 0/1, release pendant attack, retrigger pendant release, durées très longues/courtes : passent avant correction.
- `Lfo` sur `reset` (phase négative/≥1/NaN/±Infinity), formes d'onde valides, inc 0, S&H sur fronts positifs, reproductibilité : passent avant correction.
- `svfTick` : gardes existantes sur entrées/état/coefficients non finis et explosion : les tests de récupération passent avant correction, `svfTick` n'a donc pas été modifié.
- `softLimit` : transparence sous 0,9, continuité, symétrie impaire, borne 0,999, entrées non finies → 0 : passent avant correction.
- `hzFromMidi` : valeurs exactes sur la plage MIDI testée ; `NaN` propage `NaN` (limite documentée, non corrigée).
- `sanitize` : absence de mutation d'entrées gelées, déterminisme, idempotence, clés inconnues/prototypes, `strictMissing` : passent avant correction.
- `descriptors` / `groups` : copies isolées et cohérence : passent avant correction.
- Trois ajustements de tests ont été effectués **avant** le run pré-correctif de référence, car ils relevaient d'attentes de test erronées et non de défauts des modules : `softLimit(0.9)` est transparent (0,9 retiré de la liste « strictement > 0,9 »), tolérances d'arrondi sur le nombre d'échantillons d'attaque/decay/release et sur la limite `polyBlep` à `t→1⁻`, libellé exact du descripteur `osc1.wave` et test de pollution de prototype. Le premier brouillon de run (31/326 et 147/706) n'est pas la référence retenue.

---

## 5. Corrections effectuées

Toutes les corrections sont dans `ed1c143` (44 insertions, 11 suppressions sur les deux modules). Aucun nom, aucune arité et aucune forme de retour publique existante n'a été renommé ou supprimé. Les comportements limites modifiés sont documentés ci-dessous.

| ID | Correction minimale appliquée | Conséquence / compatibilité |
|---|---|---|
| P1 | `desc()` copie et gèle les tableaux `values` et remplace le `default` matrice par un tableau gelé ; `SPEC` et `SPEC_LIST` sont gelés après construction. | Toute tentative de mutation externe du schéma échoue (silencieusement en mode non strict, exception en mode strict) ; `defaults()`, `getDefault('modMatrix')`, `descriptors()` et `sanitize` continuent de retourner des tableaux neufs. Aucun code interne ne mute le schéma. |
| P2 | `validateValue` type `int` retourne `clamped` vrai si la valeur brute est hors de `[d.min, d.max]` (avant arrondi). | `sanitize` ajoute la note `hors plage : borné.` et `applyParam` retourne `clamped:true` pour un entier hors bornes ; valeurs stockées inchangées. |
| P3 | Dans `sanitize`, si `raw[i].depth !== r.depth`, ajout d'une note `modMatrix[i] depth hors plage : borné.` avant d'accepter la ligne. | La ligne reste bornée à ±64 (comportement inchangé) mais est désormais tracée ; `applyParam(..., 'modMatrix', …)` reste strict et refuse toute profondeur hors ±64 (test existant). |
| P4 | `applyParam` vérifie d'abord que `params` n'est ni `null`, ni non-objet, ni un tableau, puis retourne `{ ok: false, error: 'invalid params target' }`. | Plus d'exception sur cible invalide ; une cible tableau/primitive n'est plus acceptée silencieusement. Les validations de nom et de valeur suivent, dans le même ordre qu'avant. |
| P5 | `activeOscCount` retourne 0 pour une entrée non objet (`null` compris), compte uniquement `params['oscN.enabled'] === true`, et retourne `n` sans repli sur 1. | **Changement de comportement volontaire** : 0 oscillateur actif → 0 (et non 1) ; truthy non booléens ignorés. La politique du futur moteur face à 0 oscillateur actif (silence ou validation) reste à définir (voir §11) ; l'interface de la fonction est inchangée. |
| D1 | `polyBlep` retourne 0 si `!(t >= 0 && t < 1)` ou `!(dt > 0 && dt < 0.5)` ; formule inchangée sur le domaine valide. | Les phases hors `[0,1)` et les `dt` nuls/négatifs/non finis/≥0,5 ne produisent plus de valeurs aberrantes. La correction PolyBLEP n'est pas appliquée à `dt ≥ 0,5` (fréquence ≥ Nyquist/2) : le contrat d'appel (phasage borné, fréquence gérée en amont) reste à la charge du futur moteur d'oscillateur. |
| D2 | `Env.tick` : après le cas `stage === 0`, retourne `this.value` sans modifier l'état si `dt` n'est pas un nombre strictement positif fini. | Un tick à `dt` nul, négatif, `NaN` ou infini est un no-op (valeur et étape inchangées). `dt` doit être un pas d'échantillonnage positif fini. |
| D3 | `Env.tick` : `a`, `d`, `r` non finis ou sous le minimum existant → bornes minimales respectives `0.0005`, `0.001`, `0.001` ; `s` non fini → 0 puis `clamp(s, 0, 1)`. | Les paramètres d'enveloppe non finis ne produisent plus de `NaN`/infini ; `Infinity` sur une durée est traité comme une valeur invalide → borne minimale ; `sustain=±Infinity` → 0 après assainissement (les valeurs finies gardent la borne 0..1). Les valeurs finies dans les bornes sont strictement inchangées. |
| D4 | `Lfo` : constructeur `new Lfo(seed)` utilise `seed === undefined ? 1 : seed` et initialise `sh = rng.next()` ; `step` ignore un `inc` non fini (`inc=0`), normalise `p` par `floor` quand `p` sort de `[0, 1)` avec nouveau tirage S&H, ramène un `depth` non fini à 0, traite explicitement `waveId === 4` comme S&H et tout autre `waveId` inconnu comme 0. | `inc` négatif fini devient un rebouclage de phase correct avec nouveau tirage S&H ; `inc`/`depth` non finis sont sans effet/neutres ; `waveId` hors 0..4 → 0. `new Lfo(seed)` consomme un tirage pour `sh`, cohérent avec `reset(phase, seed)` ; `new Lfo(0)` utilise bien `Rng(0)` (graine de secours) et non `Rng(1)`. Sans graine, le constructeur garde la graine par défaut 1. |
| D5 | `svfCoeffs` : `sr` non numérique, non fini ou ≤ 0 → `48000` ; `cutoff` non numérique ou `NaN` → `1000` (les `±Infinity` numériques restent bornés par `clamp` à 10 / `0.49×sr`) ; `resonance` non numérique ou non finie → `0` (les valeurs finies restent bornées à 0..1). | Coefficients toujours finis pour les entrées invalides ; replis documentés : `sr` 48 kHz, coupure 1 kHz, résonance 0 (`k=2`). `svfCoeffs(1000, +5, 48000)` reste équivalent à résonance 1 ; `(1000, ±Infinity, 48000)` est traité comme résonance invalide → 0 conformément aux tests. `svfTick` et `svfReset` sont inchangés. |
| D6 | `driveInput` : assainit `x` (`NaN`/non numérique → 0, `+Infinity` → 1, `-Infinity` → −1) ; `drive` non numérique, non fini ou ≤ 0 → identité `x` ; `drive` > 1 borné à 1 ; nouveau mélange continu `pre = 1 + 15·drive`, `w = tanh(x·pre)/√pre`, `y = x·(1−drive) + w·drive`. | Continuité en `drive=0` (identité exacte), `0,5` et `1` ; gain petit signal 1 à `drive=0` et 4 à `drive=1` (choix de calibration documenté) ; sortie impaire, monotone en `x`, bornée à 0,25 en valeur absolue à `drive=1` ; `drive` non fini → identité. Le son produit par l'ancienne courbe discontinue n'est pas conservé (aucun golden audio ni intégration n'existait). |
| D7 | `saturateOutput` : assainit `y` (`NaN`/non numérique → 0, `±Infinity` → ±1) ; `sat` non numérique, non fini ou ≤ 0 → identité `y` ; `sat` > 1 borné à 1 ; mélange `y·(1−sat) + w·sat`, `w = tanh(3y)/tanh(3)`. | `sat=0` identité, continuité jusqu'à 1, `sat>1` borné à 1, `sat` non fini → identité, formule `tanh(3y)/tanh(3)` à `sat=1`, borne `1/tanh(3) ≈ 1,00497`, sortie impaire et monotone. |

Aucune correction n'a été appliquée à `svfTick`, `softLimit`, `hzFromMidi`, `Rng`, `seedMix` ni `clamp`, faute de défaut démontré.

---

## 6. Tests créés et résultats

### 6.1 Fichiers de test

| Fichier | Lignes | Contenu |
|---|---|---|
| `tests/polysynth/harness.js` | 50 | `loadPoly()` : charge les deux modules dans un contexte `vm` `{ GTS3: {} }` sans DOM/Web Audio ; `createSuite()` : assertions `ok`, `eq`, `near`, `deepEq`, `noThrow`, compteur, `finish()` avec code de sortie 0/1 et messages `ok`/`ÉCHEC` précis. |
| `tests/polysynth/fft.js` | 61 | FFT radix-2 et mesure `nonHarmonicDb` : fenêtre de Hann, lobe par défaut de 5 bins autour des harmoniques, énergie non harmonique en dB. Utilisé uniquement pour comparer saw naïve et saw + `polyBlep`. |
| `tests/polysynth/test-params.js` | 344 | **324 assertions** : API et constantes, cohérence defaults/schéma/descripteurs/groupes, `getDefault`, `divisionCyclesPerBeat`, `sanitize` (types, NaN, ±Infinity, bornes, entrées non objet, clés inconnues/prototypes, non-mutation, déterminisme, idempotence, `strictMissing`), matrice malformée/tronquée/bornée/copiée, `applyParam` (succès, erreurs, cibles invalides, `clamped`), `activeOscCount`, présence des `fx.*` et de leurs destinations. |
| `tests/polysynth/test-dsp.js` | 843 | **706 assertions** : PRNG et `seedMix`; `polyBlep` (domaine, formule, continuité, antisymétrie) et oscillateur saw de test; `Env` (cycle, timings, minima, cas limites, invalidités) ; `Lfo` (phases, formes, rebouclage, S&H, reset/constructeur, sync combinée) ; SVF (coefficients, bornes, réponse fréquentielle analytique, stabilité, sinus Q=25, récupération) ; `driveInput`, `saturateOutput`, `softLimit`, `hzFromMidi`, `clamp`. |
| `tests/run-all.sh` | +2 lignes | `run polysynth-params node tests/polysynth/test-params.js` et `run polysynth-dsp node tests/polysynth/test-dsp.js` dans la section V3, après `v3-unit`. |

Les tests sont exécutables avec Node seul, sans dépendance externe. Commandes exécutées avec Node v22.24.0 (Windows) :

```
node --check src/v3/polysynth-params.js   # exit 0
node --check src/v3/polysynth-dsp.js      # exit 0
node tests/polysynth/test-params.js       # exit 0 après correction
node tests/polysynth/test-dsp.js          # exit 0 après correction
```

### 6.2 Résultats avant / après correction

| Suite | Avant correction (`2124747`) | Après correction (`ed1c143`) | Sortie finale |
|---|---|---|---|
| `test-params.js` | **24 échecs / 324** — exit 1 | **0 échec / 324** — exit 0 | `POLYSYNTH paramètres : tout est vert (324)` |
| `test-dsp.js` | **141 échecs / 706** — exit 1 | **0 échec / 706** — exit 0 | `POLYSYNTH primitives DSP : tout est vert (706)` |
| Total | **165 échecs / 1030** | **0 échec / 1030** | 1030 assertions réussies |

Détail des échecs pré-correctifs (mêmes tests commités) :

| Suite | Famille d'échec | Échecs |
|---|---|---:|
| Paramètres | Schéma `SPEC`/`SPEC_LIST` non figé | 2 |
| Paramètres | Entiers bornés sans note (`sanitize`, 7) et `clamped` faux (`applyParam`, 2) | 9 |
| Paramètres | `modMatrix[i].depth` borné sans note | 1 |
| Paramètres | Cible invalide de `applyParam` | 6 |
| Paramètres | `activeOscCount` (0 → 1, entrées invalides, truthy) | 6 |
| DSP | `polyBlep` hors domaine | 27 |
| DSP | `Env` `dt` invalides | 10 |
| DSP | `Env` paramètres non finis | 3 |
| DSP | `Lfo` (inc, profondeur, waveId, constructeur) | 24 |
| DSP | `svfCoeffs` entrées invalides | 30 |
| DSP | `driveInput` continuité/bornes/invalides | 23 |
| DSP | `saturateOutput` sat>1 et non finis | 24 |

### 6.3 Vérifications complémentaires

- `node tests/v3/test-portabilite.js` : **47/47, tout est vert**, exit 0 — les deux modules restent sans DOM, Web Audio, aléa ou horloge système et respectent les interdits statiques de `src/v3`. Le test charge aussi le bundle existant ; aucun artefact n'a été reconstruit.
- `node tests/v3/test-v2-intact.js` : **11/11, tout est vert**, exit 0 — sources V2 historiques intactes.
- Le runner complet `tests/run-all.sh` n'a **pas** été exécuté de bout en bout pendant cette phase : sa première étape exécute `node build.js`, ce qui reconstruirait les trois artefacts générés explicitement interdits de modification. Les deux lignes ajoutées correspondent à des commandes qui passent directement. L'échec préexistant `tests/test-browser-b2.js` (1 échec sur 9 en baseline, hors périmètre) n'a pas été relancé ici.

---

## 7. Résultats numériques pertinents

### 7.1 PRNG et mélange de graines

| Mesure | Valeur observée |
|---|---|
| `Rng(1)` 6 premières sorties | `−0.9998740996234119`, `−0.9685051436536014`, `0.23280820483341813`, `−0.856762730050832`, `0.11697671608999372`, `−0.6528516039252281` |
| `Rng(123456789)` 4 premières sorties | `0.26425543846562505`, `0.042528728023171425`, `−0.41788732958957553`, `0.7788728401064873` |
| Graine 0 | état initial `2463534242`, séquence identique à `Rng(2463534242)` |
| `seedMix(0,0,0,0)` | `3515524430` |
| `seedMix(1,2,3,4)` | `2149408128` |
| `seedMix(42,7,3,1)` | `2498537869` |
| Distribution, graine `305419896`, N = 200 000 | moyenne `0.00008095` (attendu 0 ± 0,01), variance `0.33343585` (attendu 1/3 ± 0,01), proportion négative `0.499825` (attendu 0,5 ± 0,01), min `−0.99999065`, max `0.99999492`, écart max par classe de 1/16 : `207` pour `12 500` attendus, état final `2044719859` (non nul) |

### 7.2 PolyBLEP et oscillateur saw de test

Oscillateur de test uniquement (saw naïve `2p−1` vs saw `2p−1−polyBlep(p,dt)`), 48 kHz, 32 768 échantillons après 4 096 de pré-roll, énergie non harmonique mesurée par FFT de Hann avec exclusion de ±5 bins autour des harmoniques :

| Fréquence | Saw naïve | Saw + PolyBLEP | Réduction |
|---|---:|---:|---:|
| 1046,502 Hz | −15,69 dB | −31,03 dB | 15,34 dB |
| 2093,005 Hz | −12,78 dB | −28,44 dB | 15,66 dB |
| 4186,009 Hz | −9,58 dB | −23,76 dB | 14,18 dB |

La primitive `polyBlep` seule ne constitue pas un oscillateur complet anti-aliasé ; ces chiffres ne concernent que l'oscillateur de test ci-dessus, pas un futur moteur d'oscillateur PolySynth.

### 7.3 Enveloppe ADSR

- Attaque 10 ms à 48 kHz : pic atteint en ~480 échantillons (±1), monotone, borné `[0,1]`, passage en decay.
- Decay 50 ms : atteint le sustain en ~1,5×`d` (tolérance ±2 échantillons ; seuil `0.0005`), valeur à `t=d` ≈ 1 % de l'écart au sustain.
- Release 100 ms depuis sustain 0,5 : −60 dB atteint à `t=r` (tolérance 5·10⁻⁵), extinction au seuil `0.00005` en ~1,33×`r` (≈ 6 400 échantillons, tolérance ±2), puis état idle et valeur 0.
- Bornes minimales : attaque `0.0005 s` (~24 échantillons à 48 kHz), decay/release `0.001 s`.
- Release pendant attaque : valeur conservée sans saut ; retrigger pendant release : réattaque depuis la valeur courante et atteint 1 plus vite qu'une attaque complète (test `< 480 − 20` échantillons).
- Durées très longues `1e6 s` simulées sur 48 000 ticks : sorties finies dans `[0,1]`, attaque ≈ `1e−6` après 1 s.

### 7.4 LFO

- Sine : valeurs à ±10⁻¹² de `sin(2πp)` sur les phases testées ; rebouclage exact.
- Synchronisation musicale : `divisionCyclesPerBeat('1/8') = 2` cycles/temps ; à 120 BPM → 4 Hz ; après 6 000 échantillons à 48 kHz (0,125 s), phase 0,5 (±10⁻⁹) ; après 12 000 échantillons, cycle complet (phase ≈ 0 à ±10⁻⁹).
- S&H : sortie initiale = premier tirage du PRNG de la graine ; maintien entre rebouclages ; nouveau tirage à chaque front positif ou négatif ; même graine/phase/inc → séquence identique ; graine différente → séquence différente.
- Inc négatif `−0,1` depuis phase `0,05` → phase `0,95` et nouveau tirage S&H ; inc ≥ 0 et < 1 répété sur 500 pas → phase et sortie toujours finies.

### 7.5 Filtre TPT SVF

Réponse impulsionnelle (FFT) comparée à la magnitude analytique `|H|` du TPT SVF (`Ω = tan(πf/sr)/tan(πfc/sr)`), modes LP/HP/BP/Notch :

| `sr` | `N` | `fc` | `res` | Erreur absolue max sur les bins testés |
|---:|---:|---:|---:|---:|
| 48 000 | 32 768 | 1000,49 Hz | 0,3 | `3.69e−14` |
| 48 000 | 32 768 | 1000,49 Hz | 0,9 | `1.04e−12` |
| 22 050 | 16 384 | 919,20 Hz | 0,5 | `9.21e−14` |
| 96 000 | 16 384 | 4001,95 Hz | 0,5 | `9.21e−14` |

- Coefficients : `k = 1/Q` avec `Q = 0.5 + 24.5·res²` vérifié à ±10⁻¹² relatif sur 5 taux d'échantillonnage (22 050 à 192 000 Hz) × 6 coupures × 5 résonances ; `res=1` → `Q=25`.
- Réponse au cutoff (`res=0,9`) : gain LP ≈ Q, gain HP ≈ Q, gain BP ≈ 1 (±1 %), Notch < 10⁻³.
- Sinus au cutoff (`fc=1000 Hz`, `res=1`, 48 kHz, régime établi) : gain LP ≈ 25 (±1), HP ≈ 25 (±1), BP ≈ 1 (±0,02), Notch résiduel `1.74e−13`, pic de sortie max `25.00`.
- Stabilité : 48 configurations extrêmes (`sr` 22 050/48 000/96 000 × `fc` 10 Hz/0,49·sr × `res` 0/1 × 4 modes) × 3 000 échantillons de bruit déterministe : aucune NaN ni explosion.
- Récupération : entrée non finie → sortie 0 et état remis à zéro ; état interne corrompu ou coefficients `NaN` → sortie 0/état remis à zéro puis fonctionnement normal.

### 7.6 Drive, saturation, limiteur, conversions

- `driveInput` : identité exacte à `drive=0` ; continuité vérifiée en `drive` = 0⁺, 0,5 et 1 ; gain petit signal (`x=1e−5`) = 1 à `drive=0` et ≈ 4 à `drive=1` (±1 %) ; sortie impaire à ±10⁻¹² près ; sortie bornée à 0,25 en valeur absolue à `drive=1` ; `NaN → 0`, `±Infinity → ±1`, `drive` non fini/négatif → identité.
- `saturateOutput` : identité à `sat=0` ; à `sat=1`, `tanh(3y)/tanh(3)` à ±10⁻¹² ; borne `1/tanh(3) ≈ 1.00497` ; `sat>1` égal à `sat=1` ; `sat` non fini → identité ; symétrie impaire, monotonie ; `NaN → 0`, `±Infinity → ±1`.
- `softLimit` : transparent pour `|x| ≤ 0.9` ; croissant au-delà et borné `≤ 0.999` (approche 0,999 à 10⁻⁹ pour `x=1e6` et `Number.MAX_VALUE`) ; impair ; `NaN`/`±Infinity → 0`.
- `hzFromMidi` : `69 → 440`, `57 → 220`, `81 → 880`, `60 → 261.6255653005986`, `0 → 8.175798915643707`, `127 → 12543.853951415975` (tolérance 10⁻⁹ à 127) ; `NaN → NaN` (propagation assumée).
- Paramètres : 124 descripteurs, 16 groupes, 37 `fx.*`, 27 destinations dont 15 `fx.*`, 13 sources, 12 divisions musicales ; 324 assertions de contrat.

---

## 8. Fonctions validées, partiellement validées ou non validées

| Élément | Statut | Portée / justification |
|---|---|---|
| `defaults`, `getDefault`, `sanitize`, `applyParam`, `divisionCyclesPerBeat`, `activeOscCount`, `descriptors`, `groups`, `SPEC`/`SPEC_LIST` | **Validées (tests unitaires)** | Cas normaux, bornes, NaN/±Infinity (note : `±Infinity` sur `bpm` est refusé et remplacé par la valeur par défaut, car `validateValue` exige un nombre fini ; les tests de bornes portent sur des valeurs finies hors plage), types, clés inconnues/prototypes, matrice, non-mutation, déterminisme, idempotence, immutabilité du schéma. |
| `clone` | **Partiellement validée** | Utilisée et vérifiée pour les instantanés de paramètres et l'absence de mutation ; pas de suite dédiée aux objets imbriqués exotiques. |
| Paramètres `fx.*` et destinations `fx.*` | **Présence et assainissement validés ; couplage non validé** | 37 paramètres `fx.*` et 15 destinations de modulation `fx.*` présents, cohérents avec le schéma, non supprimés ; aucune chaîne d'effets n'existe dans cette phase ; responsabilité moteur/mixer à arbitrer. |
| `Rng`, `seedMix` | **Validées (primitives)** | Déterminisme, séquences de référence, graines limites, distribution approchée sur 200 000 tirages. Ne constituent pas un générateur cryptographique et la distribution n'est vérifiée que statistiquement. |
| `polyBlep` | **Validée comme primitive ; non validée comme oscillateur** | Formule, domaine, continuité, antisymétrie, cas invalides ; réduction d'aliasing mesurée sur un oscillateur saw de test seulement. Aucun oscillateur complet (sine/square/pulse/triangle/noise, FM, sync, near-Nyquist) n'est validé. |
| `Env` | **Validée (fonctionnelle et numérique)** | Transitions, timings, minima, sustain 0/1, release pendant attack, retrigger pendant release, durées extrêmes, entrées invalides. Ne valide ni le rendu subjectif ni la calibration musicale future. |
| `Lfo` | **Validée comme primitive ; synchronisation musicale partiellement validée** | Formes, phases, rebouclage, S&H, reset, constructeur, entrées limites. La synchronisation est vérifiée par la formule `divisionCyclesPerBeat` + `Lfo.step` ; il n'existe pas d'API de synchronisation intégrée dans `Lfo` (le futur moteur devra fournir l'incrément) ni de test de changement de tempo en cours de note. |
| `svfReset`, `svfTick`, `svfCoeffs` | **Validées dans le périmètre testé ; intégration partielle** | Coefficients, réponses LP/HP/BP/Notch, plusieurs `sr`, coupures basses/hautes, résonances 0..1, stabilité, récupération. Non testé : mode invalide de `svfTick` (l'implémentation retombe sur Notch), modulation paramètre par paramètre en temps réel, dénormaux, performance. |
| `driveInput`, `saturateOutput`, `softLimit` | **Validées numériquement ; qualité sonore partielle** | Continuité, bornes, symétrie, monotonie, gains, valeurs extrêmes, absence de NaN. Le choix de calibration de `driveInput` (crossfade, gain 1→4) est un choix technique documenté, non validé par écoute ni comparé à une référence sonore. |
| `hzFromMidi` | **Validée sur la plage MIDI testée ; partielle hors plage** | Notes 0..127 et A4 exactes ; `NaN` propage `NaN` (limite documentée, non corrigée) ; `±Infinity`, chaînes et très grandes valeurs ne sont pas assainis. |
| `clamp` | **Validée (cas de base)** | Trois cas seulement ; fonction utilitaire triviale. |
| Moteur PolySynth complet, Voice Manager, oscillateur complet, presets, MIDI/CC, adaptateur V3, AudioWorklet, chaîne d'effets, mixer | **Non validés / non développés** | Hors périmètre PHASE 1B ; aucun code ni test d'intégration correspondant n'a été créé. |

---

## 9. Limites des tests

- **Pas d'intégration** : les modules sont chargés isolément dans un contexte `vm` minimal ; ils ne sont pas chargés par `build.js`, `tests/v3/load.js` ni l'application. Aucun test d'intégration au bundle, au routage V3, au registre d'instruments, au `TrackModel` ou à la sérialisation n'est fourni.
- **Pas de navigateur, DOM ou Web Audio** : aucun test AudioWorklet, OfflineAudioContext, périphérique audio ou navigateur n'a été exécuté pour ces primitives. Le runner général n'a pas été lancé de bout en bout (reconstruction d'artefacts interdite en PHASE 1B) ; l'échec préexistant `test-browser-b2` (1 échec sur 9 en baseline) n'est pas réévalué ici.
- **Précision et environnement** : calculs en double précision JavaScript (Node v22.24.0, Windows) ; pas de validation en `Float32Array`, ni des dénormaux, ni des compilateurs JIT, ni de la charge CPU.
- **PRNG** : les tests de distribution sont statistiques sur 200 000 tirages avec des tolérances larges ; ils ne prouvent pas les propriétés d'un générateur cryptographique et ne testent pas tous les cycles de graines.
- **PolyBLEP** : un seul oscillateur saw de test, trois fréquences (≈1047, 2093, 4186 Hz), 48 kHz, fenêtre de Hann 32 768, exclusion de ±5 bins autour des harmoniques ; pas de mesure THD, de spectre complet, d'écoute, ni de test à 44,1/96 kHz, à `dt ≥ 0,5` (hors domaine volontairement renvoyé à 0), ni pour square/pulse/triangle/FM/sync.
- **Enveloppes** : timings mesurés en échantillons à 48 kHz pour des valeurs choisies ; la calibration (decay à 1 % pour `d`, release à −60 dB pour `r`, seuil d'extinction `0.00005`) est une convention du module, pas une vérité perceptuelle. Les durées très longues ne sont simulées que sur 48 000 ticks (1 s).
- **LFO** : la synchronisation n'est vérifiée que pour `1/8` à 120 BPM ; les autres divisions sont vérifiées dans le module paramètres, pas en évolution temporelle. Pas de test de changement de tempo, de retrigger de note, de modulation audio.
- **SVF** : réponses fréquentielles comparées à la formule analytique sur quatre configurations impulsionnelles ; stabilité testée sur 48 configurations × 3 000 échantillons de bruit, pas sur toutes les combinaisons `(fc, res, sr, mode)` ni sur des modulations rapides. Le mode invalide de `svfTick` n'est pas testé. Les tests valident le filtre en double précision hors temps réel.
- **Drive/saturation/limiteur** : validations numériques (continuité, bornes, symétrie, monotonie, gains) sans analyse spectrale de la distorsion, sans écoute humaine, sans comparaison à un modèle analogique ou au synthé legacy. La nouvelle courbe de `driveInput` n'a pas de référence sonore.
- **`hzFromMidi`** : seule la plage MIDI 0..127 est vérifiée ; `NaN` est volontairement propagé et documenté comme limite, pas corrigé.
- **Généralisation** : les tests ne préjugent pas de la réutilisation par Acid, Bass, Bassline, Lead ou Drum engines ; chaque moteur aura ses propres contraintes (temps réel, voix, événements, AudioWorklet) à valider séparément.

---

## 10. Proposition de mutualisation DSP entre moteurs HI-GTS

Cette section est une **proposition documentaire** : aucune architecture de partage n'a été créée pendant la PHASE 1B.

### 10.1 Classification A / B / C

**A. Génériques DSP réutilisables** (candidats à un futur socle commun) :

- PRNG xorshift32 (`Rng`) et dérivation de graines (`seedMix`) — aléa déterministe reproductible.
- `Env` (ADSR linéaire/exponentielle avec bornes et paramètres en secondes) — enveloppes d'amplitude, filtre, modulation, percussions.
- `Lfo` (formes sine/triangle/square/saw/random S&H, phase, profondeur, S&H déterministe).
- `polyBlep` — primitive de correction de transition pour oscillateurs, à utiliser dans des oscillateurs complets propres à chaque moteur.
- `svfReset`, `svfTick`, `svfCoeffs` — filtre TPT SVF 4 modes, état préalloué.
- `driveInput`, `saturateOutput`, `softLimit` — shapers et limiteur de sécurité.
- `clamp`, `hzFromMidi`, `divisionCyclesPerBeat` — utilitaires mathématiques et de temps musical (la propriété du tempo/sync reste en C).

**B. Spécifiques à une famille d'instruments** (ne pas imposer aux autres moteurs) :

- Schéma PolySynth : 3 emplacements `osc1..3.*` avec `wave`, `octave`, `semi`, `detune`, `phase`, `level`, `pw`, `fmSource`, `fmAmount`, `syncTo` ; `unison.*` ; `voice.stealing`, `voice.protectHeld`, `voice.repeatedNote`, `voice.glide` ; `filter.*` (coupure, résonance, drive, saturation, key tracking, envAmount) ; 3 enveloppes `ampEnv`/`filterEnv`/`modEnv` ; 3 LFO `lfo1..3.*` ; `modMatrix` avec sources/destinations PolySynth.
- Outils de contrat liés à ce schéma : `defaults`, `sanitize`, `applyParam`, `getDefault`, `descriptors`, `groups`, `activeOscCount`, `SPEC`/`SPEC_LIST`. Le *patron* générique « schéma + assainissement + descripteurs » pourra être discuté plus tard, mais ces fonctions sont aujourd'hui spécifiques à `PolySynthParams`.
- `stealing`, `repeatedNote`, `unison`, FM/sync d'oscillateurs, nombres d'oscillateurs/enveloppes/LFO : propres à la famille PolySynth/Lead polyvalent, pas imposés aux moteurs monotimbres ou percussifs.

**C. À clarifier architecturalement** (décision à prendre avec la référence HI-GTS V0.2) :

- Les **37 paramètres `fx.*`** (chorus, delay, reverb, distorsion, saturation, phaser) et les **15 destinations de modulation `fx.*`** : actuellement dans le schéma PolySynth, sans module DSP d'effets dans cette phase. Leur place (moteur PolySynth, chaîne d'effets partagée, mixer) est à arbitrer ; ils ne doivent pas être supprimés avant décision.
- `master.volume` et `master.limiter` : sortie globale de l'instrument ou bus master du mixer ?
- `bpm` et les divisions synchronisées (`lfo*.sync`, `fx.delay.sync`, `fx.delay.division`) : tempo possédé par le transport/mixer ou par l'instrument ? `divisionCyclesPerBeat` est un utilitaire mathématique, mais le contrat de tempo reste à définir.
- `midi.bendRange` et la propriété du contrôleur MIDI (CC, pitch bend, aftertouch, expression) : instrument ou couche MIDI globale ?
- `voice.pan`, `voice.level`, `unison.width` : gain/panoramique de voix dans l'instrument ou dans le mixer (loi de pan, headroom) ?
- Matrice de modulation dont certaines destinations traversent le moteur et les effets (`fx.*`) : sémantique de routage, de moyenne sur voix actives et de propriété.
- `seedMix` : contrat de dérivation des graines par moteur/voix/note à standardiser si le socle est partagé (déterminisme inter-moteurs).
- Rôle des shapers `driveInput`/`saturateOutput` (primitives A) selon qu'ils servent au filtre interne, à un étage de voix ou aux effets globaux du mixer : la primitive peut être partagée sans figer son placement.
- Versionnement des schémas, presets et sérialisation : propriété par moteur ou contrat commun.
- Emplacement physique du socle partagé et ordre de chargement dans `build.js`/`tests/v3/load.js` (les modules PolySynth n'y figurent pas encore).

### 10.2 Organisation future proposée

1. **Socle DSP commun** : regrouper les primitives de catégorie A dans un module pur unique, par exemple `src/v3/dsp-core.js` exposant `GTS3.DSP` (ou un dossier `src/v3/dsp/` si la taille le justifie), sans DOM, Web Audio, horloge ni aléa système, avec des tests dédiés partagés. Ce socle ne contient aucun schéma de paramètres, aucun Voice Manager, aucun preset, aucun effet global.
2. **Moteurs par famille** : chaque moteur (`PolySynth`, `Acid`, `Bass`, `Bassline`, `Lead`, `Drum engines`) consomme tout ou partie du socle A et conserve son propre schéma B, son Voice Manager, ses oscillateurs complets, ses presets et son adaptateur V3. Exemples : Acid/Lead → PRNG, Env, Lfo, PolyBLEP, SVF, shapers ; Bass/Bassline → PRNG, Env, SVF, shapers ; Drums → PRNG, Env (usage percussif), SVF, shapers, `softLimit`, sans imposer LFO ni `modMatrix`. Les besoins exacts seront confirmés moteur par moteur.
3. **Effets et mixer** : les effets globaux et le mixage restent hors des moteurs d'instruments, conformément à la décision « mixer indépendant des moteurs » ; les primitives A de shapers/limiteur pourront être utilisées par le mixer et les effets sans que le schéma `fx.*` de PolySynth devienne le contrat du mixer. La répartition exacte des paramètres `fx.*`, `master.*`, du tempo et du MIDI attend la confrontation avec HI-GTS V0.2.
4. **Tests partagés** : déplacer/adapter le harnais sans dépendance externe et les tests des primitives A vers un emplacement commun, chaque moteur ajoutant ses tests d'intégration et de qualité ; conserver la trace des références numériques pour prévenir les régressions.
5. **Séquencement** : d'abord arbitrage architectural (V0.2), puis extraction éventuelle du socle A avec revue des interfaces, puis intégration au chargement/bundle dans une phase dédiée avec reconstruction des artefacts et relance complète du runner. Ne pas déplacer les fichiers ni modifier `build.js` pendant la PHASE 1B.

---

## 11. Points architecturaux à arbitrer

1. **Séparation `fx.*` / mixer** : 37 paramètres `fx.*` et 15 destinations de modulation `fx.*` sont actuellement déclarés dans `PolySynthParams` ; aucun moteur d'effets n'existe dans ces deux modules et aucune suppression n'a été faite. Décider, après confrontation avec HI-GTS V0.2 de Grok, si ces paramètres restent dans le moteur PolySynth, migrent vers une chaîne d'effets partagée ou vers le mixer. Conséquences à anticiper : schéma et presets PolySynth, clés de sérialisation, panneau `descriptors()`, destinations de matrice, éventuelle compatibilité de projets existants.
2. **`master.volume` / `master.limiter`** : actuellement dans le schéma PolySynth ; vérifier s'ils relèvent du mixer master ou du moteur.
3. **Tempo et synchronisation** : propriété de `bpm`, des divisions synchronisées LFO/delay et de l'horloge musicale ; définir comment le futur moteur reçoit l'incrément de phase/le temps.
4. **MIDI et expressivité** : propriété de `midi.bendRange` et du mapping CC/aftertouch/expression entre instrument et couche MIDI V3.
5. **Gain staging et panoramique** : `voice.pan`, `voice.level`, `unison.width`, largeur stéréo et limiteur de sortie face au mixer (loi de pan, headroom, compensation d'unison).
6. **Matrice de modulation et effets** : sémantique exacte des destinations `fx.*` (valeur moyenne des voix actives selon le plan, ou autre), routage avant/après mixer, et éventuelle matrice partagée.
7. **Contrat de paramètres commun** : faut-il un contrat minimal partagé (bornes, assainissement, `clamped`/notes, schéma gelé, `applyParam` sans exception) entre PolySynth, Acid, Bass, Bassline, Lead, Drums, ou garder les schémas par moteur ? Les comportements modifiés dans cette phase (gel de `SPEC`/`SPEC_LIST`, `activeOscCount` à 0, cible invalide de `applyParam`, fallbacks non finis) devraient alors être repris tels quels ou rediscutés.
8. **Politique « zéro oscillateur actif »** : `activeOscCount` retourne désormais 0 ; le futur moteur devra décider entre silence autorisé, validation à l'édition ou repli explicite. Ne pas réintroduire un `|| 1` implicite sans décision documentée.
9. **Contrat d'appel des primitives** : `polyBlep` renvoie 0 hors de `t ∈ [0,1)` ou `dt ∈ (0,0,5)` ; le futur moteur d'oscillateur devra garantir le phasage et la gestion des fréquences proches de Nyquist. De même, `Env.tick` exige un `dt` positif fini et `svfCoeffs` possède des replis explicites (`sr` 48 kHz, cutoff 1 kHz, resonance 0) à documenter dans le contrat commun.
10. **Calibration et qualité** : les conventions d'`Env` (décroissances exponentielles calibrées), la nouvelle courbe de `driveInput` (gain 1→4, borne 0,25 à `drive=1`) et `saturateOutput` sont des choix techniques à confronter ultérieurement à des mesures spectrales et à des essais d'écoute humaine ; aucune écoute n'a été réalisée.
11. **Chargement et bundle** : les deux modules ne sont pas dans `V3_CORE` (`build.js`) ni dans `tests/v3/load.js` ; décider de leur emplacement (socle commun ou modules PolySynth), de l'ordre de chargement et du moment de reconstruction des artefacts générés, hors PHASE 1B.

---

## 12. Prochaine étape recommandée

1. **Figer et relire cette PHASE 1B** : le code, les tests et ce rapport sont commités sur la branche ; aucun merge, push ou changement de branche n'a été fait.
2. **Attendre l'arbitrage HI-GTS V0.2** sur les points du §11 avant toute extraction de socle commun ou intégration moteur, en particulier la séparation `fx.*`/mixer, `master.*`, le tempo, le MIDI et le contrat de paramètres commun.
3. **Après décision seulement** : si le socle DSP partagé (catégorie A) est retenu, extraire les primitives dans un module commun en conservant les tests et références numériques comme filet de régression, puis mettre à jour `build.js`, `tests/v3/load.js` et les artefacts générés dans une phase d'intégration dédiée (avec `node build.js` et relance complète du runner, y compris l'échec préexistant `test-browser-b2` traité séparément).
4. **Ensuite, et seulement ensuite** : reprendre le développement du moteur PolySynth (oscillateurs complets, Voice Manager, préallocation, voix, sortie stéréo, effets selon arbitrage) en réutilisant les primitives validées et en ajoutant des tests d'intégration et de qualité ; ne pas développer d'oscillateur, de Voice Manager, d'AudioWorklet ou de moteur audio dans le prolongement direct de cette phase.
5. **Avant le moteur** : décider du contrat de `polyBlep` aux hautes fréquences et ajouter, le cas échéant, des tests dédiés aux primitives communes et à la calibration des shapers.

---

## Tableau final de statut de validation

Lecture : les colonnes 1 à 4 décrivent ce qui a été fait et vérifié dans cette phase ; les colonnes 5 à 7 rappellent explicitement ce qui n'est **pas** réalisé ou validé. Un « oui » dans « Tests unitaires réussis » signifie que les assertions Node de cette phase passent, pas que le moteur ou le son sont validés.

| Élément | Code présent | Syntaxe vérifiée | Tests unitaires réussis | Propriétés mathématiques vérifiées | Intégration moteur non réalisée | Qualité sonore non évaluée | Temps réel non validé |
|---|---|---|---|---|---|---|---|
| `src/v3/polysynth-params.js` (296 lignes) | Oui | Oui (`node --check` exit 0) | Oui — 324/324 assertions (`test-params.js`, exit 0) | Oui — invariants de contrat : bornes, types, déterminisme, idempotence, non-mutation, immutabilité du schéma (pas une propriété DSP) | Oui — aucune intégration au moteur, au bundle ou au registre V3 | Oui — aucun son produit, aucune écoute | Oui — aucun traitement audio |
| `src/v3/polysynth-dsp.js` (180 lignes) | Oui | Oui (`node --check` exit 0) | Oui — 706/706 assertions (`test-dsp.js`, exit 0) | Oui — dans le domaine testé : PRNG déterministe/distribution, PolyBLEP, ADSR, LFO, TPT SVF (réponse analytique, stabilité), drive/saturation/limiteur | Oui — aucune intégration moteur, Voice Manager, oscillateur complet, effet ou AudioWorklet | Oui — mesures DSP uniquement, aucune écoute humaine, aucun avis de qualité | Oui — double précision Node hors ligne, aucune mesure de latence/CPU/underrun |
| `tests/polysynth/` (harnais + 2 suites, 1030 assertions) | Oui | Oui (tests exécutés par Node v22.24.0) | Oui — 324 + 706 = 1030 assertions, 0 échec après correction (165 échecs pré-correctifs documentés) | N/A — outillage de test, hors production | Oui — tests isolés en `vm`, non chargés par `build.js`/`tests/v3/load.js` | Oui — pas un outil d'écoute | Oui — pas un banc temps réel |
| Moteur PolySynth, Voice Manager, oscillateur complet, effets, mixer, AudioWorklet, presets, MIDI | Non — hors périmètre PHASE 1B | Non applicable | Non applicable | Non | Oui — intégration moteur non réalisée et non revendiquée | Oui — qualité sonore non évaluée | Oui — temps réel non validé |

**Rappel des non-revendications :** ce rapport valide des primitives et un contrat de paramètres par des tests unitaires et des mesures hors ligne ; il ne valide ni un instrument complet, ni une chaîne d'effets, ni une qualité sonore professionnelle, ni des performances temps réel. Les paramètres `fx.*` sont conservés et documentés ; leur séparation avec le mixer reste à arbitrer après confrontation avec HI-GTS V0.2.
