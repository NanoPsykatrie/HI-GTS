# 28 — HIGTS : GHI intégré à GTS V3 + synthés améliorés (version de développement 3.1.0-dev.0-ghi)

> **Statut : expérimental, jamais écouté par le développeur.** Dérivé de V3.0.0-dev.2 (dev.2 et la variante synth-exp restent intactes). Moteur V2 identique (test `v2-intact` 11/11).

## 1. Ce qui est intégré
- **GHI** (section « GHI — Intelligence harmonique géométrique ») : marche/arrêt **sans redémarrage**, comportement STABLE / TENSION / TRANSFORM / EXPLORE, tonique et structure (ou « projet »), **intensité** 0–100 %, mesures par accord (1/2/4), option « aussi pistes verrouillées », **état harmonique** (région, accord, mouvement, distances Tonnetz et quintes, horloge des 12 notes), bouton **Comparer OFF / ON** (mêmes conditions, 8 mesures).
- **Rôle** : le GHI ne change que la **hauteur** des notes Acid et Lead. Rythme, durées, vélocités, accents, slides, batterie, transport, MIDI et audio : inchangés. Les notes jouées = les notes exportées (même fonction `tickEvents`).
- **Synthés** : filtre élargi (120–9 000 Hz, mode « brillant » stabilisé), 3 Leads (Supersaw, Hoover, Pluck psy) liés au curseur Cutoff, bouton **Tester**, message d'état visible, **secours sans AudioWorklet** (ScriptProcessor).

## 2. Architecture
`GTS (S, pistes)` → `tickEvents` → **filtre** `GTS3.ghi` (seul code qui connaît S) → `GTS3.GHI` (noyau pur : `context`, `resolve`). Crochet : `GTS3.v2.installTickFilter` (core3.js). **Aucun fichier V2 modifié.** GHI OFF ou intensité 0 : le tableau d'origine est rendu tel quel.
Fichiers nouveaux : `src/v3/ghi-core.js`, `src/v3/ghi-adapter.js`, `src/ui6.js`, `tests/ghi/*`. Modifiés : `src/v3/core3.js`, `src/v3/synth5-core.js`, `src/ui5.js`, `build.js`, `tests/run-all.sh`, `tests/v3/load.js`, tests synth5.

## 3. Origine des éléments
**AUTEUR** (Áureo Puerta Carreño, livre 1) : horloge 12 = do … 11 = si ; gammes mères = cycles d'intervalle k ; miroir quartes ↔ quintes ; majeur/mineur en miroir (mi majeur ↔ do♯ mineur). **STANDARD** : Tonnetz, P/L/R (Riemann), plus court chemin entre triades, cycle des quintes. **GTS EXPÉRIMENTAL** : comportements, fonction de coût de `resolve`, poids, progression par mesures, **coordonnées du tore (visualisation du Tonnetz standard, non présentée comme formalisation démontrée du modèle original)**. L'étoile à six branches par enroulement hexagonal n'est **pas** reconstituée.

## 4. Preuves (suite complète : voir rapport/)
Noyau : 14 tests du banc ✔. Intégration (39) : OFF identique à l'octet (20 480 ticks : 4 styles × 5 graines × 64 mesures), intensité 0 identique, ON modifie 20–68 % des notes Acid/Lead selon le comportement, rythme et batterie inchangés, notes d'accord sur temps forts, TENSION plus de notes hors région, TRANSFORM/EXPLORE visitent de nombreux accords, 256 mesures avec changements de comportement à chaque mesure sans note invalide, mêmes notes quel que soit l'ordre des appels, export = lecture. Navigateur Chromium headless (18) : bascule OFF/ON/comportements **pendant la lecture**, signal présent, secours sans AudioWorklet. Synthé (40) : 303 fidèle à Open303 (corrélation ≥ 0,999), filtre monotone, 3 Leads.

## 5. Limites et écarts au plan
- **Réglages GHI non enregistrés dans le JSON de projet** (écart au plan §6 : `serialize.js` non modifié). Mémorisés dans le navigateur (localStorage), **toujours OFF au démarrage**.
- Annuler/Rétablir ne couvre pas les réglages GHI.
- Slides : deux notes liées peuvent devenir identiques après re-harmonisation (légato sur même note) ; non corrigé.
- Piste verrouillée : non filtrée par défaut (option).
- **Qualité musicale du re-pitching, des 3 Leads et du filtre brillant : hypothèses non écoutées.** Le mode brillant (au-dessus de 2,4 kHz) est une **extension GTS**, hors Open303 ; sa rétroaction est réduite pour la stabilité (mesuré : divergence sinon).
- Chromium headless uniquement ; Safari/Firefox/iOS non testés (le secours ScriptProcessor vise ces cas).
