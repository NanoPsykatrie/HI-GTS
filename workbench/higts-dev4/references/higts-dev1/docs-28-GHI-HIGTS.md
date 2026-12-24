# 28 — HIGTS 3.1.0-dev.1-ghi : GHI intégré à GTS V3 + synthés améliorés (après contre-audit)

> **Statut : expérimental, jamais écouté par le développeur.** Dérivé de V3.0.0-dev.2 (dev.2, la variante synth-exp et HIGTS dev.0 restent intactes). Fichiers V2 identiques (test `v2-intact` 11/11). Suit le contre-audit `29-CONTRE-AUDIT-HIGTS.md`.

## 1. Fonctions
- **Section GHI** (repliée, juste sous « Machine » ; la ligne de titre indique `GHI … · OFF` ou `comportement intensité`) : GHI ON/OFF sans redémarrage, comportement STABLE / TENSION / TRANSFORM / EXPLORE, tonique et structure (ou « projet »), intensité, mesures par accord (1/2/4), cibles **Acid / Lead**, option pistes verrouillées, **état harmonique** (région, accord, mouvement, distances) avec horloge des 12 notes, **Comparer OFF / ON** (mêmes conditions).
- Le GHI ne change que la **hauteur** des notes Acid/Lead ; rythme, durées, vélocités, accents, slides, batterie, transport, MIDI, audio inchangés ; notes jouées = notes exportées (`tickEvents`).
- **Réglages enregistrés dans le projet** (`v3ghi`, clé facultative comme `v3midi` ; supprimée à l'export compatible V2).
- **Synthés** (Son de l'écoute → Synthés internes → Améliorés) : acid d'après Open303 + mode « brillant » (120–9 000 Hz), 3 Leads (Supersaw / Hoover / Pluck psy) liés au Cutoff, bouton Tester, message visible, secours sans AudioWorklet.

## 2. Suivi du contre-audit (29)
| # | Constat | Traitement | Preuve |
|---|---|---|---|
| F1 | distances non exploitées | **corrigé** : les mouvements sont pondérés par la distance de Tonnetz (accords) et de quintes (régions) à l'accord/la tonique de départ, vers une distance visée croissante avec l'énergie | distance moyenne croissante avec l'énergie : TRANSFORM 1,58 < 2,67 < 3,32 ; EXPLORE 2,20 < 2,97 < 3,31 ; TENSION 1,13 < 2,68 < 3,17 |
| F2 | config corrompue casse la lecture | **corrigé** : clés propres (`__proto__`, `constructor`… refusés), ancre validée, **isolation de panne** (événements d'origine rendus, GHI désactivé, message), interface protégée | tests U + navigateur (panne simulée en lecture) |
| F3 | rupture au changement de comportement | **corrigé** : ancre à la mesure courante ; l'état suivant est exactement un mouvement du nouveau comportement depuis l'état courant | 156/156 ; distance moyenne 1,80 contre 2,85 sans ancre |
| F4 | 2 gammes non reconnues | **corrigé** : `chromatique`, `acidcore` ajoutées | toutes les gammes V2 reconnues |
| F5 | mode V3 absent de la suite | **corrigé** | OFF identique ; ON 47 % de notes modifiées, rythme intact |
| F6 | avis MIT incomplet | **corrigé** dans `synth5-core.js` (donc dans le HTML) | test |
| F7 | réglages hors projet | **corrigé** (`v3ghi`) | aller-retour V2/V3, projet hostile assaini |
| F8 | section enterrée, marque | **corrigé** : section en haut, repliée, titre d'état, h1 « HIGTS · … », canvas neutre | test navigateur |
| F9 | enveloppe toujours installée | **documenté** : `installTickFilter` réaffecte `tickEvents` au chargement ; OFF rend les mêmes événements (vérifié, évolution et V3 compris) | A4 |
| F10 | qualité des tests | **partiel** : seuils arbitraires remplacés par des critères exacts (F3) ou relatifs ; tests de distance indépendants ; le test « STABLE ≈ 100 % » reste en partie circulaire | — |
| F11 | docs périmées | **corrigé** | A11 |
| F12 | synthés non écoutés | **non résolu** (écoute requise) ; reproduction indépendante des rendus Open303 toujours recommandée | — |

## 3. Origine des éléments
**AUTEUR** (Áureo Puerta Carreño, livre 1) : horloge, gammes mères, miroir quartes/quintes, majeur/mineur en miroir. **STANDARD** : Tonnetz, P/L/R, plus court chemin, cycle des quintes. **GTS EXPÉRIMENTAL** : comportements, coût de `resolve`, poids, distances visées, progression, coordonnées 3D du tore (visualisation du Tonnetz standard, **non** présentée comme formalisation démontrée du modèle original). Étoile hexagonale par enroulement : non reconstituée.

## 4. Limites connues
- **Qualité musicale non écoutée** : re-pitching, Leads, filtre brillant (extension GTS hors Open303, stabilisée empiriquement).
- Les mouvements de TENSION sont volontairement larges (diamètre du graphe de Tonnetz = 5).
- Annuler/Rétablir ne couvre pas le GHI. Deux notes liées en slide peuvent devenir identiques après re-harmonisation.
- Rendus de référence Open303 produits par un pilote C++ du même auteur : reproduction indépendante recommandée.
- Chromium headless uniquement ; Safari/Firefox/iOS non testés (secours ScriptProcessor vérifié par simulation).
- Charge : ≈ 57 µs par pas avec GHI (budget ≈ 79 000 µs à 190 BPM).

## 5. Tests (rapport complet : `rapport/RAPPORT-TESTS-higts-dev1.txt`)
Suite historique + `tests/ghi/test-ghi.js` **68/68** (14 du banc, OFF identique 4 styles × 5 graines × 64 mesures, évolution, mode V3, projet, panne, continuité, distances) ; navigateur **22/22** ; synthés **40/40**, **25/25**, **19/19** ; `tests/audit/contre-audit-higts.js` **12 conformes / 0 écart**.
Reproduire : `node build.js && bash tests/run-all.sh` (≈ 5 min ; navigateur : NODE_PATH avec Playwright + Chromium).
