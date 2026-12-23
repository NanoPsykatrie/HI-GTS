# Exemples générés

Générés par `node tools/make-examples.js` (déterministe : mêmes seeds => mêmes fichiers).

Chaque dossier : `projet.json` (à recharger avec « Charger un projet »), `export.zip` (identique au bouton « Exporter les MIDI »), `midi/` (zip extrait), `patterns.txt` (grille), `events.txt` (premiers événements MIDI).

- **01-acid-tekno-seed303** — Acid Tekno, 160 BPM, 6 mesures. État initial de l’application (moteur v1 conservé pour ce style). Durée = cycle exact des pistes.
- **02-hardtek-seed1313** — Hardtek, 178 BPM, 2 mesures. Kick « rolling », motif acid de 4 pas répété (moteur v1 conservé pour ce style).
- **03-mental-tribe-seed2606** — Mental / Tribe, 168 BPM, 15 mesures. NOUVEAU MOTEUR TRIBE : PERC 24 pas en groupes additifs, lead 20 pas, basse sur 3+3+2. Cycle exact = 15 mesures : toutes les pistes rebouclent en phase.
- **04-acidcore-seed666** — Acidcore, 190 BPM, 2 mesures. NOUVEAU MOTEUR ACIDCORE : 190 BPM, 4/4 martelé, 303 quasi continue sur 2 mesures, cellule répétée, tension b2/b5, résolution sur la tonique.
- **05-evolution-acidcore-seed77** — Acidcore, 190 BPM, 16 mesures. Évolution incluse dans l’export : 25 % toutes les 2 mesures, retour au pattern initial toutes les 8 mesures. Identique à ce qu’on entend en lecture.
- **06-morph-hardtek-seed1313** — Hardtek, 178 BPM, 2 mesures. A = pistes générées ; B = A muté à 50 % ; export à la position de morph 60 %.
- **07-tribe-couches-seed2606** — Mental / Tribe, 168 BPM, 32 mesures. Tribe avec évolution par couches : des pistes (hors kick) entrent et sortent toutes les 4 mesures, retour au pattern initial à la mesure 16.
