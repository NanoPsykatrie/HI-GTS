# Contre-audit de la V3 (3.0.0-dev.1 → 3.0.0-dev.2) — relecture critique

**Méthode.** Relecture du code de transport, de la file MIDI, des CC, des relations, de la composition et du collage interface, comme si je ne l'avais pas écrit, en partant du principe qu'il contenait des erreurs. Pour chaque soupçon : une sonde exécutable (sans correction préalable). Seuls les défauts **reproduits** sont corrigés. Chaque correction a un test de non-régression (`tests/v3/test-v3-audit.js`, plus deux ajouts navigateur dans `test-browser-midi.js`) et un mutant dans `tools/mutation-check.js` qui prouve que le test échoue sans la correction.

**Limite de l'exercice.** C'est l'auteur qui s'audite : les sondes, les mutants et les modèles (ex. « modèle Web MIDI ») viennent du même esprit que le code. Un audit réellement indépendant reste utile (ChatGPT, ou toi sur le matériel).

## Défauts confirmés et corrigés

| # | Défaut (sonde) | Gravité | Correction |
|---|---|---|---|
| 1 | **Note bloquée à l'arrêt.** Un Note-On déjà confié au port avec un horodatage futur (≤ 60 ms) jouait *après* le Note-Off immédiat de `stopAll`, et `stopPlay` poussait encore des notes futures juste avant. La v2.2 traitait ce cas (B2) ; la V3 l'avait réintroduit. Sonde : note encore tenue après l'arrêt. | Haute (note qui sonne indéfiniment sur la machine) | Note-Off (et CC123) horodatés sur le Note-On futur (note de durée nulle) ; à l'arrêt, seul le transport est vidé vers le port (`pump(filtre)`). Test A1 + test navigateur (10 arrêts à des instants variés, modèle d'ordre effectif) ; l'ancienne assertion `offs ≥ ons`, trop faible pour voir ce défaut, est conservée mais ne suffisait pas. |
| 2 | **Clés héritées.** Un projet avec `grammar:"__proto__"` (ou `constructor`…) faisait lever une exception au chargement : la recherche de grammaire lisait une propriété héritée. Idem pour une portée de relation. Trouvé par fuzz de mutation. | Moyenne (projet illisible ; pas d'exécution de code) | Recherches limitées aux clés propres (`dna.js`, `relations.js`, `compose.js`). Une portée inconnue est désormais **signalée** au lieu d'être remplacée en silence. Tests A2, A3 (3 000 projets mutés ; 40 000 en sonde) : 0 exception, idempotence, projet encore composable/jouable/exportable. |
| 3 | **Longueur écrasée en silence.** « Recomposer » remplaçait la longueur polymétrique d'une piste (ex. KICK 24) par 32 sans le dire, contre « la machine propose, le musicien décide ». | Moyenne | Signalé dans le rapport et dans le message (« ⚠ KICK : longueur 24 → 32 »). Pas de note pour la longueur 16 (défaut V2). Piste verrouillée : longueur conservée. Test A5. |
| 4 | **Décalage fixe de 30 ms en esclave**, non réglable : audible face à la machine maître. | Moyenne | Réglage « Avance (ms) » 0–100 (défaut 30 inchangé). La latence irréductible (entrée/sortie USB, machine) n'est pas compensable. Tests A6 + navigateur. |
| 5 | **Gigue de conversion audio → temps MIDI en esclave.** Mesure sous Chromium headless : `performance.now() − ac.currentTime` varie de **12 ms** (paliers de `currentTime`). Le maître utilisait un décalage fixe (stable mais sans suivi de dérive) ; l'esclave convertissait à chaque pas (gigue jusqu'à ~10 ms). | Moyenne | Un seul estimateur : minimum glissant 20 s, pente ≤ 200 ppm, échantillonné aussi à l'arrêt. Écart mesuré entre deux pas d'horloge : **20 µs** (test navigateur, tolérance ± 30 µs). Dérive réelle d'une carte son : **non mesurée** (le conteneur n'a pas de matériel audio). |
| 6 | **Maître qui rejoint en cours de lecture.** Passer en « Maître » pendant la lecture envoyait Start au milieu d'une mesure : la machine repartait de son pas 1 hors phase. | Moyenne | Start retardé jusqu'à la prochaine frontière de 16 pas (les CC continuent). Test navigateur (délai mesuré 792 ms pour un changement au pas 9). |

| 7 | **Test navigateur instable sous charge** (révélé par la relance depuis l'extraction propre : « tempo suivi » 124–128 au lieu de 130 quand plusieurs navigateurs tournent en parallèle). Cause : le faux générateur d'horloge horodatait chaque F8 à l'instant de *distribution* JavaScript ; Web MIDI réel donne l'heure de *réception*. Défaut du **test**, pas du produit ; l'esclave dépend toutefois de `event.timeStamp` (non vérifié sur un Chrome réel). | Test | Faux générateur corrigé (horodatage = instant prévu). 8 exécutions simultanées : 8/8 vertes (6/8 rouges avant). |

## Défauts non corrigés (limites assumées, ajoutées à la doc 20 §7)
- **Song Position Pointer (F2) ignoré, Continue redémarre au début** : une MPC X ou une RS7000 qui reprend au milieu d'un morceau n'est pas suivie. Chantier à part (la lecture V2 n'a pas de reprise à une position).
- **Pas de NRPN/RPN, ni CC 14 bits, ni pitch-bend/aftertouch** : à confirmer machine par machine (je n'ai **pas** pu vérifier les documentations officielles ; aucun profil prédéfini).
- **`clockWhenStopped`** : sans effet dans l'application (ni interface, ni appel à l'arrêt).
- **Esclave avec « Suivre le tempo » décoché** : durées de gate et swing calculées sur le tempo interne.
- **Ordre des messages de même horodatage** à l'arrêt : suppose que Chrome respecte l'ordre d'envoi (même hypothèse que la v2.2).

## Réserves sur mes propres résultats
- Le jeu de **34 mutants** est choisi par moi : « tous tués » prouve que ces régressions-là sont vues, pas que tout est vu.
- Les tests MIDI restent **simulés** (faux Web MIDI) : aucun résultat ici ne remplace les tests H-SYNC / H-ROUTE / H-CC / H-WEBMIDI sur tes machines.
- **Musique** : sur trois graines affichées, les hats sont **peu denses** (la relation « hat évite kick » à 70 % vide beaucoup de pas, ex. une mesure presque sans hat). C'est une conséquence mesurée de la grammaire, pas un bogue ; à juger à l'oreille, et réglable (force de la relation, énergie).
