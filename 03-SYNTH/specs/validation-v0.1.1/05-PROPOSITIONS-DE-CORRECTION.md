# 05 — Propositions de correction (non appliquées)

**Aucune de ces propositions n'est appliquée.** La V0.1.1 reste intacte, comme demandé (« premier bilan avant toute modification de la spécification »). Si tu valides, elles iraient dans un **nouveau fichier** (V0.2, jamais en écrasant V0 / V0.1 / V0.1.1), sur une branche dédiée.
Chaque proposition : lacune visée, correction, **justification**, **coût/risque**, état de la preuve. Étiquettes : voir `README.md`. Toutes sont **[N]**.

| # | Vise | Résumé | Priorité | Dépend d'un arbitrage ? |
|---|---|---|---|---|
| P-01 | G-01 | Voie d'automatisation de paramètres (`ParamEvent`) | Haute | Non |
| P-02 | G-02 | Standardiser sur `slideIn` | Haute | Non |
| P-03 | G-03 | Modèle d'arrangement (sections, mutes, fills) | Haute | D-02, D-08 |
| P-04 | G-04 | Séparer F1–F10 en trois axes et publier la table de correspondance | Moyenne | Non |
| P-05 | G-08 | Leviers structurels de profil (contour, cycle, arrangement, couches) | Haute | D-04, D-05, D-06 |
| P-06 | G-05 | R7 en étapes explicites (`stage`) | Haute | Non |
| P-07 | G-06 | `marginTicks` strict par défaut + champ `inclusive` + vecteurs de test | Moyenne | Non |
| P-08 | G-08 | Concept `BassContour` indépendant du rythme | Moyenne | D-06 |
| P-09 | G-07 | Adopter le schéma d'étiquettes de la mission + `[U]` | Basse | Non |
| P-10 | G-09 | `TonalContext` : propriétaire et arbitrage de `kickRoot` | Moyenne | D-12 |
| P-11 | G-10 | Invariants **positifs** de Mental Tribe (brouillon) | Moyenne | **D-01, D-02** |
| P-12 | G-11 | Entropie en vecteur à portée déclarée | Moyenne | D-03 |
| P-13 | G-13 | Variantes alternatives dans un profil (`variants`) | Basse | D-04 |
| P-14 | G-14 | `onNoNextKick` + `minGapTicks` explicite | Moyenne | D-07, D-08 |
| P-15 | G-15 | F7 = demande `duck` ; relation `retrigger` si découpe voulue | Moyenne | D-09 |
| P-16 | G-12 | Vocabulaire de demandes de contrôle typées + drapeau `verifiable` | Moyenne | Non |

---

**P-01 — Automatisation de paramètres (G-01).**
*Correction* : ajouter à §6 un type `ParamEvent { layerId, param, tick, value, curve }` (lane d'automatisation) distinct de `NoteEvent`. `param ∈ {cutoff, resonance, envMod, decay, accentAmount, …}` défini par l'instrument.
*Justification* : S2 [F] et §4.1/4.2 donnent ces paramètres pour centraux ; sans eux, la 303 du modèle est une ligne de notes. Un événement séparé évite de gonfler `NoteEvent` et reste compatible avec « routage ≠ signaux de contrôle » (D9) : le routage **transporte** la lane, il ne la fabrique pas.
*Risque* : élargit le modèle ; à borner (pas de forme d'onde de LFO dans V0.2).
*Preuve* : lacune démontrée ; solution **non testée**.

**P-02 — `slideIn` (G-02).**
*Correction* : remplacer `slideTo` par `slideIn` partout ; décrire le glissé comme « glissé arrivant sur cette note, la note précédente étant tenue ». Conserver `slideTo` uniquement comme alias de lecture, si besoin, jamais comme champ stocké.
*Justification* : contrat historique et moteur existants ; deux sens opposés sont une cause de bug silencieuse. Le prototype fonctionne avec `slideIn` (12 ticks de recouvrement **[N]**, à confirmer par le moteur de la 303).

**P-03 — Arrangement (G-03).**
*Correction* : ajouter `Arrangement { sections: [{ startBar, bars, label, layerPlan: [{layerId, mute|keepBeats|variant}], fills }] }`, appliqué **avant** les relations.
*Justification* : sans lui, ruptures (Mental Tribe), breakdown (darkpsy), continuité (forest) et montées (progressive) retombent en paramètres de basse. Le champ minimal utilisé par mes exemples (`layerId`, `bars`, `keepBeats`) suffit à reproduire les ruptures 4/2/1.
*Risque* : risque de réinventer une structure de morceau complète ; limiter V0.2 à mute/keepBeats/variant.
*Preuve* : mécanisme **exercé** par `MENTALTRIBE-*` et `DARKPSY/FOREST-structure` ; que ce soit **musicalement suffisant** : non vérifié.

**P-04 — F1–F10 sur trois axes (G-04).**
*Correction* : séparer **rôle** (F1/F2 → `kick-support`, F9 → `low-foundation` + `family: acid303`, F10 → `independent-line`), **organisation de motif** (F4 offbeat, F5 rolling, F6 moving, F7 pedal, F8 triplet → `motifType`) et **traitement** (F3 kick-drive → demande de bus/saturation commune, pas un rôle). Publier la table.
*Justification* : permet « rôle = low-foundation, motif = rolling, traitement = bus commun » ; supprime la redondance rôle/fonction. Zéro nouvelle fonctionnalité.

**P-05 — Leviers structurels de profil (G-08).**
*Correction* : un `StyleProfile` déclare **cinq** familles de champs, pas seulement des paramètres : `layerSet`, `cycleBars` (par couche), `contour` (P-08), `arrangementTemplate` (P-03), `tempoBehaviours` (liste de règles conditionnelles au BPM).
*Justification* : mesuré, quatre profils partagent des onsets identiques ; leur différence est dans ces cinq endroits. C'est la réponse directe à « ne pas se contenter de presets ».
*Risque* : `tempoBehaviours` est le plus flou ; ne définir ici que la **forme** (condition → effet), pas des valeurs.

**P-06 — R7 en étapes (G-05).**
*Correction* : relation avec champ `stage ∈ {preDerive (défaut), postDerive}`. Ordre : (1) `preDerive` modify/mask/move sur événements du motif ; (2) derive (sources d'origine `pattern` uniquement, R3 inchangé) ; (3) `postDerive` modify/mask/move, **autorisé à cibler** une couche dérivée, journalisé. Une relation ciblant une couche dérivée avec `stage: preDerive` produit un **avertissement** dans le `RelationReport`, jamais un silence.
*Justification* : corrige le cas démontré (8 dérivés qui recouvrent le kick) sans toucher R3/R4/R5. R3 (profondeur 1) reste intacte car `postDerive` ne crée pas d'événements.
*À tester* : l'interaction avec R5 (désactiver une dérivation doit retirer aussi ses modifications `postDerive`) n'est pas encore vérifiée.

**P-07 — `marginTicks` (G-06).**
*Correction* : définition normative « exclut les événements avec |dt| < marginTicks » ; champ optionnel `inclusive: false` ; ajouter à la spec les deux **vecteurs de test** (24 contre 9 notes).
*Justification* : la lecture stricte reproduit le motif [P S6] de 3 doubles croches par temps ; l'inclusive donne 1 note par temps. Les chiffres sont mesurés.

**P-08 — `BassContour` (G-08).**
*Correction* : séparer **rythme** (masque d'onsets) et **contour** (suite de hauteurs avec son propre cycle). Le Full-On [F S8 : multi-octaves] devient « rolling 3×16e + contour de 12 notes » ; le darkpsy « rolling + zigzag [H] ».
*Justification* : démontré par `FULLON-moving`, qui n'est que le roulement générique avec une suite de hauteurs ; sans ce concept, le profil se réduirait à un paramètre « amplitude d'octave ».
*Risque* : un contour de cycle différent de celui du rythme crée de la polymétrie ; c'est aussi un outil pour Mental Tribe.

**P-09 — Étiquettes (G-07).** Adopter le schéma de la mission ([F] [S] [P] [G] [H] [N]) plus **[U]** pour ta parole ; garder `[R]` comme annotation de décision de relecture. Correspondance : `README.md`. *Justification* : supprime la collision ; coût nul.

**P-10 — `TonalContext` (G-09).**
*Correction* : définir `TonalContext { kickRoot, source ∈ {kick-engine, user, external} }`, lu en **lecture seule** par les relations. La GHI peut **fournir** une valeur `external` via le routage ; aucune relation n'écrit dans la GHI (§5.7 préservé).
*Justification* : donne un propriétaire à `kickRoot` sans coupler les moteurs ; rend l'arbitrage explicite (qui gagne si la racine du kick et celle de la GHI divergent ?).

**P-11 — Mental Tribe, invariants positifs (G-10) — brouillon, non à appliquer sans toi.**
Candidats **[N]**, à confirmer par ton écoute : (i) kick simple et dur (S5, tribe) ; (ii) grammaire de **ruptures** (le kick se retire par temps, pas seulement par mesure) ; (iii) **polymétrie** basse/percussions (cycle de basse ≠ cycle de kick) ; (iv) **échelle d'évolution** longue (≥ 8 mesures) ; (v) erreurs conservées (entropie à portée déclarée, P-12).
*Justification* : sans positifs, le profil est indiscernable d'un profil vide (G-10). *Preuve* : tous testés au niveau des événements, **aucun** validé à l'oreille.

**P-12 — Entropie (G-11).**
*Correction* : `entropy: { onsets, pitch, velocity, accent, rupture }` (chacun ∈ [0,1], défaut 0), **graine** obligatoire, et **liste de couches concernées** déclarée par le profil.
*Justification* : rend l'« improvisation reproductible » (démontrée : même graine → mêmes événements) **et** lisible : on sait ce qui peut dérailler.

**P-13 — Variantes (G-13).** Champ `variants: [{id, evidence: "ambiguous"|…, relations…}]` dans un profil, avec lecture par défaut **non imposée**. *Justification* : S7 (« doubled-up ») et S5 (« kick bassline ») sont ambigus ; les deux lectures de S7 existent déjà (`(a)`, `(b)`) et attendent ton écoute.

**P-14 — Pas de kick suivant (G-14).**
*Correction* : paramètre `onNoNextKick ∈ {cap, drone, skip}` ; défaut **`cap`** (durée plafonnée à un temps moins `gapTicks`) ; `drone` explicite. Rendre `minGapTicks` **obligatoire** (pas de défaut implicite 0).
*Justification* : supprime le bourdon involontaire de 1 550 ms ; rend l'effet de bourdon *possible* mais choisi. **Le défaut `cap` est un choix de prudence à valider à l'écoute** (D-08).

**P-15 — Pédale (G-15).** Décider que F7 = demande `duck` sur une note tenue (pas de `gate`) ; ajouter une relation `retrigger` (derive) pour obtenir des segments rejoués après chaque kick, si voulu. *Justification* : `gate` raccourcit, il ne troue pas ; S15 décrit une note qui continue.

**P-16 — Demandes de contrôle typées (G-12).**
*Correction* : vocabulaire fermé `ControlRequest.kind ∈ {duck, highpass, lowpass, saturate, phase-align, register-split}` avec `verifiable: false` tant qu'aucune mesure audio n'existe, et durées exprimées **aussi en fractions de pas** (pas seulement en ms).
*Justification* : (a) rend visible qu'un partage de registre 303/soutien est **demandé**, pas **obtenu** ; (b) corrige la constante de 120 ms (1,04 contre 1,52 double croche).
*Preuve* : arithmétique démontrée ; effet audible **non vérifié**.

---

## Ordre d'implémentation suggéré (si tu valides)
P-09, P-02, P-07 (documentaires, sans risque) → P-06, P-04, P-10 → P-01, P-03, P-08, P-05 → P-11, P-12 (après ton écoute) → P-13, P-14, P-15, P-16.
Chaque lot : nouveau fichier V0.2 + prototype de validation ré-exécuté ; **aucun développement dans CORE/synthés** avant autorisation explicite.
