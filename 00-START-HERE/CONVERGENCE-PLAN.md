# 31 — Plan de convergence HIGTS (avant toute réintégration)

*Auteur : Claude · 23/12/2026 · **aucun fichier existant n'a été modifié, déplacé ou remplacé** pour établir ce plan. Les constats viennent d'essais sur les fichiers reçus ; ce que je n'ai pas vu est écrit « non vu ».*

## 0. Ce que je n'ai pas vu (à lire en premier)
| Élément | Statut |
|---|---|
| **`workbench/higts-dev4`** | **Non vu.** Il n'est dans aucun fichier reçu (je l'ai cherché : zéro mention de `dev4` ou `workbench`). **Je ne peux donc pas répondre factuellement à votre question 3.** Je donne ci-dessous des critères de réutilisation et un script d'inventaire en lecture seule pour que vous puissiez me transmettre son contenu sans rien envoyer d'autre qu'un JSON |
| **`HIGTS-V3.1.0-dev.1-ghi.html` d'OneDrive (modifié)** | **Non vu** (en préparation de votre côté) |
| `CORE`, `SYNTH`, `PLUGIN` comme noms de branches | Je les utilise comme **couches** (voir §6) ; si ce sont aussi des dossiers de branches chez vous, je ne les connais pas |

⚠ **Risque immédiat de confusion** : il existe déjà **deux fichiers différents portant le même nom** `HIGTS-V3.1.0-dev.1-ghi.html` : celui que j'ai produit (empreinte `eb8f471da86ce01f…`) et celui d'OneDrive, que vous décrivez comme modifié. Proposition : tout fichier distribué porte son empreinte dans le nom (`HIGTS-<version>-<branche>-<sha8>.html`).

## 1. Cartographie des versions connues
| Id | Version | Origine | Contenu | État vérifié | Empreinte (SHA-256, 16 car.) | Statut proposé |
|---|---|---|---|---|---|---|
| **V2.2** | moteur V2.2 candidate | dossier de passation (`paquets/…v2.2-candidate.zip`) | moteur historique (`engine.js`, `styles.js`, `audio.js`, `ui1/ui2`, `head.html`) | référence des hachages (11 fichiers) | zip `59e62a6d7d76ff35` ; manifeste `V2.2-reference-manifest.json` | **RÉFÉRENCE GELÉE, jamais modifiée** |
| **dev.2** | V3.0.0-dev.2 audit-rev2 | passation (zip reçu `dcf2ca05bdbadd0e`) | V2 + V3 (DNA, grammaire Hardtek, MIDI/horloge/CC) | audité, tests verts | zip interne `a9d0d415db2337cb` | **RÉFÉRENCE GELÉE pour l'audit** |
| **synth-exp** | dev.2 + synthés améliorés | ma session | + `synth5-core` (Open303) | 34+25+19 tests verts | `abb4e9b87c1c5d8b` | **absorbée** par dev.1 (ne plus faire évoluer) |
| **GHI banc** | `GTS-GHI-geometrie-harmonique.html` | ma session | prototype autonome | 14 tests | — | **absorbé** (conservé comme banc pédagogique) |
| **dev.0** | HIGTS 3.1.0-dev.0 | ma session | GHI v1 | remplacé | — | **archivée** (défauts F1–F12 corrigés dans dev.1) |
| **dev.1** | **HIGTS 3.1.0-dev.1-ghi** (ma version) | ma session | V2+V3 + GHI + synth5 + `v3ghi` + mode brillant + 3 Leads + secours | **suite complète verte** : 68 GHI, 40+25+19 synth, 22 navigateur, v2-intact 11/11, contre-audit 12/12 | zip `d517a8dddba6dd7d` ; html `eb8f471da86ce01f` | **BASE DE DÉVELOPPEMENT proposée (BASE-0)** |
| **OneDrive-dev.1** | même nom, contenu modifié | non vu | styles psytrance/psytek, +gammes, mixer, exports, skins… (d'après `ETAT-DES-LIEUX`) | non vu | — | **SOURCE DE FONCTIONNALITÉS à inventorier** |
| **passeport** | dossier modulaire `hi-gts-passport/` | reçu | docs + squelette | `index.html` : SyntaxError ; `ui.js` : TODO ; **`engine.js` ne se charge pas** (`generateAll is not defined`) | — | **DOCUMENTATION seulement** ; jamais une base de code |
| **synth-engine v2** | module DSP | ma session | 8 voix, 16 wavetables, SVF, 34 tests | non branché | `b01b3f7022268e97` | **module à intégrer** (SYNTH) |
| **dev4** | `workbench/higts-dev4` | non vu | ? | ? | ? | **À INVENTORIER avant toute décision** |

## 2. Q1 — Quelle base exacte ?
**BASE-0 = `higts-v3.1.0-dev.1-ghi.zip` (`d517a8dd…`)**, pour trois raisons mesurées : (1) c'est la seule branche que je connaisse dont **tout** est testé et vert (V2, V3, GHI, synthés, navigateur) ; (2) elle **respecte la règle V2** (hachages de `engine.js`, `styles.js`, `audio.js` identiques à la V2.2) ; (3) elle est **déjà modulaire avec un vrai `build.js`** (le passeport, lui, n'en a pas). 
**Réserve** : c'est la meilleure base **de ce que je connais**. Si `higts-dev4` ou le fichier OneDrive contiennent des travaux que dev.1 n'a pas, la décision finale se prendra après leur inventaire (§9, C1–C2), pas avant. Aucune base n'est remplacée : BASE-0 est **copiée** vers une nouvelle branche de convergence.

## 3. Q2 — Fonctionnalités existantes absentes de BASE-0
Établi par comparaison de `index.html` et recherche dans dev.1 (28 identifiants d'interface du passeport n'existent pas dans dev.1) et par diff de `engine.js`. **La source de code de chacune est le fichier OneDrive ou dev4 (non vus) — le `engine.js` du passeport ne peut pas servir de source fiable (il ne se charge pas).**
| Fonction (d'après `ETAT-DES-LIEUX`) | Dans dev.1 ? | Couche cible | Risque d'intégration |
|---|---|---|---|
| Styles **Psytrance, Psytek** (générateurs dédiés) | non | CORE (extension V3) | moyen : doit passer par le registre de moteurs, sans modifier `engine.js` |
| Grammaires V3 Psytrance/Psytek + sélecteur de grammaire | non (Hardtek seule) | CORE (V3) | moyen |
| **+11 gammes** (8 → 19) | non | CORE (extension) | faible |
| **BPM par défaut** changés (acid 160→135, core 190→167, psytek 170→147) | non | décision (§8, D2) | **moyen** : modifier `STYLES` casserait la V2 |
| Mixer 6 pistes + VU par piste + VU maître | non | UI + SYNTH | faible |
| Filtre Lead LP/BP/HP, LFO, détune | non (3 Leads + cutoff) | SYNTH + UI | moyen (chevauche mes Leads) |
| Thème clair/sombre ; skins par style ; playhead animé | non | UI | faible |
| **Export WAV** hors-ligne | non | EXPORT/SYNTH | moyen (doit utiliser le moteur choisi) |
| **Export clip Ableton Live**, **export matériel** (+ presets 808/909/Sub 37…) | non | EXPORT | faible |
| GHI « **note forcée par pas** » (`setForced`, `ghiNote`) | non | GHI + CORE | **élevé** (voir §8, D3) |
| Section GHI en haut, isolation de panne, `v3ghi` | **oui (dev.1)** | — | — |

**Perte inverse à éviter** : le passeport **n'a pas** (et dev.1 **a**) : routage/horloge/CC MIDI V3, sérialisation V2/V3, `v3ghi` + ancre, secours AudioWorklet, tout le dispositif de tests. Repartir du passeport perdrait ces fonctions.

## 4. Q3 — Que réutiliser de `workbench/higts-dev4` ?
**Je ne peux pas le dire sans l'avoir vu.** Voici la règle de décision, appliquée à chaque fichier de dev4 après inventaire :
| Un élément de dev4 est réutilisable si… | sinon |
|---|---|
| il se charge sous Node et sans erreur de syntaxe | à réparer ou à écarter |
| il n'ajoute **aucun nom global** qui entre en collision (test statique) | à encapsuler (fonction autonome) |
| il ne modifie pas un fichier V2 (hachage) | à réécrire comme module V3 |
| **CORE** ne dépend pas de lui, **GHI** ne l'importe pas (règles du §6) | dépendance inversée → refusée |
| il est couvert par un test, ou on peut en écrire un | pas intégré tant qu'il n'est pas testé |
**Pour me donner l'état de dev4 sans rien déplacer** : lancer `node higts-inventory.js workbench/higts-dev4` (script fourni, **lecture seule**, validé sur le passeport et sur dev.1) et m'envoyer le `higts-inventory.json`. Il donne par fichier : empreinte, encodage (UTF-8/UTF-16), syntaxe, déclarations globales, marqueurs de fonctionnalités (GHI, psytrance, synth, exports…), comparaison aux hachages V2.2, test de chargement de `engine.js` et collisions de noms.

## 5. Q4 — Préserver la compatibilité avec le moteur V2
Mécanismes, du plus fort au plus souple :
1. **Barrière de hachage** : `v2-intact` contre `V2.2-reference-manifest.json` ; aucune branche n'est « verte » si `engine.js`, `styles.js`, `audio.js`, `standalone-shim.js` changent d'un octet (les écarts autorisés de `ui1/ui2/head.html` = 9 lignes V3 balisées, déjà vérifiées).
2. **Toute extension passe par le V3, jamais par le V2** : nouveaux styles, moteurs et gammes via un point d'extension **à créer dans `core3.js`** (`GTS3.v2.registerStyle / registerScale`), qui enrichit les registres existants (`STYLES`, `SCALES`, `ENGINES`) **à l'exécution**, sans changer les fichiers V2. (À vérifier à l'implémentation : les tests qui énumèrent tous les styles verront les nouveaux ; c'est additif.)
3. **Défauts de tempo = préréglages V3** appliqués par l'interface après `applyStyle`, au lieu de modifier `STYLES` (la V2 et ses tests dorés restent exacts).
4. **Format de projet** : seules des clés **facultatives** préfixées `v3…` (`v3midi`, `v3ghi`, futur `v3synth`) ; l'export compatible V2 les retire ; le test d'aller-retour V2↔V3 reste bloquant. **Un projet V2 ancien doit toujours se charger.**
5. **Tests dorés** (`golden-v21.json`) : même graine, mêmes notes, avec tous les ajouts **désactivés**.
6. **Ce que le `engine.js` du passeport représente** : un moteur **non V2** (1 148 lignes contre 387 ; `generateAll`, `h32`, `trackRng` absents ; 19 gammes ; styles dédiés). Il sert de **source de lecture** pour extraire les ajouts (diff : ≈ 1 100 lignes), pas de moteur.

## 6. Q5 — Architecture cible : un instrument, quatre couches
```
 CORE   moteur V2 (gelé) + V3 (compose, grammaires, DNA, MIDI/transport) + extensions (styles, gammes)
   │  tickEvents(S,P,B,tk) → événements (contrat unique, versionné)
   ▼
 GHI    filtre pur sur les événements Acid/Lead (hauteur seulement) — ne connaît ni audio, ni MIDI, ni transport
   │  événements finaux
   ▼
 SORTIES  (choisies par l'utilisateur, indépendantes du GHI)
   ├─ MIDI live / export .mid / Ableton / matériel            ← CORE (inchangé)
   ├─ SYNTH : routeur de sources  « V2 · Synth5 (Open303) · Synth Engine · MIDI externe »
   └─ PLUGIN (plus tard) : coque JUCE/CLAP autour de CORE+GHI+SYNTH, mêmes modules
```
**Règles de dépendance (testées statiquement)** : `GHI` n'importe ni `SYNTH`, ni DOM, ni MIDI ; `SYNTH` n'importe pas `GHI` ; `CORE/V3` n'accède pas au DOM et lit le V2 **uniquement** via `GTS3.v2` ; l'UI appelle des fonctions, ne contient aucune logique musicale ; `PLUGIN` n'ajoute que de l'adaptation (transport hôte, MIDI hôte).
**Contrat unique d'événement** (à figer en `docs/` avec un numéro de version) : `{t, id, ch, note, vel, dur, acc, slideIn, prev, n}` tel que produit par `tickEvents` ; c'est la seule interface entre CORE, GHI, SYNTH, MIDI et export.
**Routeur de synthé** : `GTS3.synth.registerSource(id, {init, noteOn, noteOff, stop, setParams})` ; chaque source reçoit les mêmes événements via un adaptateur (comme `s5Messages` aujourd'hui). `synth5` (acid/batterie/lead) et `HIGTS_SynthFactory` (polyphonique) deviennent deux sources ; la voix V2 reste la source par défaut. **Deux parties (A/B)** = deux instances du Synth Engine (acid → A, lead → B) : compatible avec le Layer/Split futur, sans réécriture.

## 7. Fichiers de référence et dépendances (état proposé, **sans les déplacer**)
| Couche | Fichiers (BASE-0) | Dépend de | Statut |
|---|---|---|---|
| CORE-V2 | `src/engine.js`, `styles.js`, `audio.js`, `standalone-shim.js` | — | **gelé (hachage)** |
| CORE-V3 | `src/v3/core3.js` … `ports.js`, `serialize.js` | CORE-V2 via `GTS3.v2` | évolutif |
| CORE-ext | *(à créer)* `src/v3/styles-ext.js` (psytrance, psytek, gammes) | CORE-V3 | à extraire du monolithe |
| GHI | `src/v3/ghi-core.js`, `ghi-adapter.js` | CORE-V3 (adaptateur seul) | évolutif |
| SYNTH | `src/v3/synth5-core.js`, *(à ajouter)* `synth-engine.js` v2 | **aucune** | évolutif |
| UI | `src/ui1…ui6.js`, `head.html` | tout (appelle) | évolutif ; ajouts : mixer, thème, skins, exports (UI/EXPORT) |
| BUILD | `build.js` | — | une seule chaîne de construction |
| TESTS | `tests/**` | — | voir §8 |
La structure de dossiers de BASE-0 **n'est pas renommée au début** (diffs lisibles) ; les couches sont imposées par des **tests de dépendance**, pas par un déplacement de fichiers.

## 8. Fonctionnalités conservées — le garde-fou « rien ne se perd »
Je propose un fichier **`features.json`** (liste exhaustive : identifiants d'interface, fonctions, exports, styles, gammes, formats d'export, avec leur source) et un test qui vérifie que **chaque entrée est présente dans l'HTML construit**. Il est rempli **dès maintenant** avec : (a) ce que dev.1 fournit (déjà testé) ; (b) les 28 identifiants du passeport absents de dev.1 ; (c) ce que l'inventaire d'OneDrive et de dev4 ajoutera. Une fonction ne peut alors disparaître **sans qu'un test rouge ne le dise**.

**Tests nécessaires (portes d'acceptation)**
| Porte | Test | Existe ? |
|---|---|---|
| G0 | hachages V2.2 (`v2-intact`) | oui |
| G1 | tests dorés V2, suite historique complète | oui |
| G2 | GHI 68 + contre-audit 12 (non-régression) | oui |
| G3 | synthés : `synth5` 40/25/19 + `synth-engine` 34 | oui |
| G4 | **collisions de noms globaux** entre modules (aurait attrapé le passeport) | **à créer** |
| G5 | **règles de dépendance** (GHI↛SYNTH, V3↛DOM…) | **à créer** |
| G6 | **`features.json` présent dans l'HTML** | **à créer** |
| G7 | extensions : psytrance/psytek déterministes, projets V2 anciens chargés, aller-retour V2↔V3 avec nouvelles clés | **à créer** |
| G8 | GHI OFF identique avec **chaque** nouveau style/gamme | **à créer** |
| G9 | source de synthé : bascule en lecture, aucun événement perdu, mêmes notes que l'export | à étendre |
| G10 | encodage : tout fichier source UTF-8 sans BOM | **à créer** |

**Décisions à prendre (vous)**
- **D1** Source de vérité pour les fonctionnalités : fichier OneDrive, dev4, ou les deux (et laquelle gagne en cas de conflit) ?
- **D2** BPM par défaut : préréglages V3 (recommandé, V2 intacte) ou modification des styles V2 (casse la règle V2) ?
- **D3** « Note forcée par pas » : la stocker dans le projet sous `v3ghi.forced = {piste:{tick:note}}` (recommandé : les pas V2 restent inchangés et `sanitizeState` ne les efface pas) plutôt que dans les pas (`ghiNote`) ?
- **D4** Nommage : `HIGTS-<version>-<branche>-<sha8>.html`, une branche = un dossier, jamais écrasé.
- **D5** Licence de GTS (le `package.json` du passeport déclare MIT sans décision prise ; Open303 est MIT, VST3 SDK est MIT, les firmwares FM-1 sont GPL-3.0).
- **D6** Reste-t-on sur JavaScript pour CORE/GHI/SYNTH jusqu'au plugin, conformément au doc 27 (noyau C++ validé par le JS comme oracle) ?

## 9. Étapes de convergence (rien n'est écrasé ; chaque étape produit un nouveau dossier + manifeste de hachages)
| Étape | Contenu | Sortie / critère de sortie |
|---|---|---|
| **C0** | geler : empreintes de **toutes** les bases (déjà fait pour celles que j'ai) ; figer le nom des branches | tableau §1 validé par vous |
| **C1** | **inventaires** : `higts-inventory.js` sur `dev4` et sur le fichier OneDrive (je sais lire l'UTF-16) | deux JSON + liste des fichiers/fonctions de chaque branche |
| **C2** | **table de décision** fonction par fonction (source, couche, risque) remplie avec vous ; `features.json` figé | décisions D1–D6 prises |
| **C3** | créer la branche `higts-conv` = **copie** de BASE-0 ; ajouter les tests G4–G6, G10 **avant** tout code | tests rouges attendus puis verts sans changer le comportement |
| **C4** | extraire par petits lots les ajouts de CORE (styles, gammes, grammaires) en modules V3 ; à chaque lot : G0–G2, G7–G8 | un lot = un commit testé |
| **C5** | SYNTH : intégrer `synth-engine` v2 comme source du routeur ; worklet + secours ; G3, G9 | bascule de source sans erreur |
| **C6** | UI : panneau Synth, mixer, exports, thème/skins ; chaque contrôle listé dans `features.json` | G6 vert |
| **C7** | rapport final : suite complète, comparaison fonction par fonction avec chaque base d'origine, **les bases d'origine restent intactes** | « rien perdu » démontré par `features.json` |
**Retour arrière** : chaque étape est un dossier séparé ; abandonner une étape = supprimer son dossier, pas défaire des modifications.

## 10. Limites de ce plan
Fondé sur les fichiers reçus et sur mes propres versions ; **dev4 et le fichier OneDrive restent à inventorier** et pourraient modifier le choix de la base (§2) ou la liste des fonctions (§3). Les risques d'intégration indiqués sont des estimations. Aucune écoute, aucun test sur Safari/Firefox/iOS, aucune validation sur Live 12 à ce stade.
