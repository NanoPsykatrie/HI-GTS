# 29 — Contre-audit de HIGTS 3.1.0-dev.0-ghi

*Auditeur : Claude, en posture d'auditeur indépendant (le paquet a été produit par une autre session de Claude ; je ne m'appuie sur aucune de ses affirmations non vérifiées). Date : 20/12/2026. Matériel audité : `higts-v3.1.0-dev.0-ghi.zip` (+ docs 26–28, rapport de tests). Aucun correctif n'a été appliqué : ce rapport constate.*

**Méthode** : lecture du code, puis 12 essais indépendants (`tests/audit/contre-audit-higts.js`, fourni) qui vérifient chaque affirmation par un moyen absent de la suite existante, plus un essai sur projets en mode V3, une injection de panne et une mesure de mise en page mobile (390 px).

## Verdict

**Intégration technique saine, mais deux affirmations centrales sont surévaluées et une panne n'est pas isolée.** Le paquet ne doit pas être décrit comme « stable » ni comme « utilisant les distances harmoniques » tant que les points F1 et F2 ne sont pas traités.

## Ce qui résiste à l'audit (vérifié)

| Affirmation | Mon essai | Résultat |
|---|---|---|
| GHI OFF = comportement existant | 4 096 ticks avec **évolution active** (absent de la suite) + 6 144 ticks en **mode V3** (genVersion 3 + DNA) | identique à l'octet |
| Le GHI ne change que la hauteur | comparaison de tous les champs hors `note`/`prev`, 10 248 notes en mode V3 | rythme, durées, vélocités, accents intacts ; 0 note invalide |
| Piste verrouillée non filtrée par défaut | 512 ticks, option off/on | 0 note changée / 303 avec l'option |
| « Tension/résolution » en fin de mesure | part des notes des pas 13–15 appartenant à l'accord suivant | OFF 28,6 % → TENSION 51,0 % → STABLE 59,5 % : l'effet existe |
| Coût temps réel | 8 192 ticks | ≈ 41 µs par tick (budget ≈ 79 000 µs à 190 BPM) |
| Le ZIP est autonome | extraction ailleurs, tests rejoués | 11/11, 39/39, 40/40 |
| `audio.js`, `engine.js`, `styles.js` non modifiés | hachages (test `v2-intact`) | conformes *(voir F9 : le comportement à l'exécution, lui, est enveloppé)* |

## Constats

### F1 — ÉCART (haut) : les distances harmoniques ne servent pas à choisir les mouvements
Le plan (§4.4), la présentation de livraison et la demande initiale affirment que les changements d'accord sont « choisis en fonction de la distance de Tonnetz et de quintes ». **Faux dans le code** : `nextRegion` ne référence ni `tdist` ni `fdist` ; les mouvements (P/L/R, ±quinte, miroir…) sont tirés avec des poids fixes. Les distances ne sont **qu'affichées** dans l'état. L'exigence n° 4 de la demande (« exploiter les distances harmoniques ») est donc **partiellement non satisfaite** ; ce qui fonctionne réellement : le contour, la fonction de l'accord sur les temps forts, l'attraction vers l'accord suivant.
*Correction attendue* : soit pondérer les mouvements par la distance (ex. en TRANSFORM/STABLE, favoriser les voisins à 1 pas ; en EXPLORE, favoriser l'éloignement progressif), soit **retirer l'affirmation** des documents et de la présentation.

### F2 — DÉFAUT (haut) : une configuration corrompue arrête le séquenceur
`sane()` accepte `structure: '__proto__'` (la clé existe sur `Object.prototype`) ; ensuite `SCALES[name].map` lève une exception. Reproduit : `tickEvents` **lève**, et dans le planificateur de lecture (`scheduleTick`) cela interrompt la lecture. Chemin réaliste : valeur corrompue dans `localStorage` (clé `gts-ghi`), ou version future. Famille identique au correctif `__proto__` de dev.2.
*Corrections attendues* : (1) `Object.prototype.hasOwnProperty` dans `sane()` ; (2) **isolation de panne** : `try/catch` dans `installTickFilter`, repli sur les événements d'origine et désactivation du GHI avec message. Le principe « le GHI ne doit jamais pouvoir casser GTS » n'est pas garanti aujourd'hui.

### F3 — LIMITE (moyen) : changer de comportement ne part pas de l'état harmonique courant
La progression est recalculée depuis la mesure 0 avec le nouveau comportement. Mesuré : passer d'EXPLORE à STABLE à la mesure b place l'accord d'arrivée à **plus de 2 pas de Tonnetz** de l'accord de départ dans **64 %** des cas. Pas de plantage (le test existant le vérifie) mais **rupture harmonique audible probable**, contraire à l'esprit « modes de comportement » (« TRANSFORM : se déplacer entre structures liées »). Le plan avait annoncé le calcul pur depuis la mesure 0 sans signaler cette conséquence.
*Piste* : ancrer la progression sur un point de départ (mesure de bascule) mémorisé dans les réglages, tout en restant pure.

### F4 — ÉCART (moyen) : la région « projet » n'est pas toujours celle du projet
2 gammes V2 ne sont pas reconnues par le GHI et sont remplacées par majeure/mineure : **Chromatique**, **Acidcore (phrygien + b5)** — cette dernière est la gamme du style **core**. Avec « projet / projet », le GHI harmonise donc dans une autre gamme que celle affichée par GTS pour ce style. Non signalé dans la documentation.

### F5 — LACUNE (moyen) : la suite ne teste pas le mode V3
La suite d'intégration n'active jamais `genVersion = 3`. Mon essai manuel (V3 + DNA) est favorable (OFF identique, rythme intact, 0 note invalide) mais **n'est pas dans la suite** ; le plan promettait « les 4 styles V2 et la grammaire V3 ».

### F6 — ÉCART (moyen, juridique) : avis MIT incomplet dans le HTML distribué
Le code porté d'Open303 est présent dans le HTML avec le copyright cité, mais **le texte de permission MIT n'y figure pas** (il n'est que dans `docs/26`, à l'intérieur du ZIP). Un HTML diffusé seul ne respecte pas strictement la condition de conservation de l'avis. *Correction* : inclure le texte complet en commentaire de `synth5-core.js` (donc dans tous les artefacts).

### F7 — ÉCART au plan (moyen) : réglages non enregistrés dans le projet
`serialize.js` n'a pas été modifié ; les réglages GHI sont en `localStorage`, hors annulation. Documenté (docs/28 §5), mais **c'était un engagement du plan** et une exigence implicite (« reproductible avec une seed identique » suppose que les réglages voyagent avec le projet : aujourd'hui, partager un projet ne partage pas le GHI).

### F8 — UX (moyen) : la section GHI est difficile à trouver
Sur téléphone (390 px) elle se trouve à ≈ 6 000 px du haut de page, dans la carte « Sortie MIDI / Son interne », ouverte par défaut (472 px de haut). Le titre de page reste « Psykatrie Groove Lab » (HIGTS n'apparaît que dans l'onglet). Le canvas sombre détonne en thème clair. Pas de débordement horizontal (bon point).

### F9 — Précision (faible) : « V2 intact » est vrai pour les fichiers, pas pour le comportement à l'exécution
`installTickFilter` **réaffecte** `tickEvents` à chaque chargement. GHI OFF rend les mêmes tableaux (vérifié), mais l'enveloppe est toujours installée, y compris dans le bundle portable `dist/gts3-engine.js`. À documenter.

### F10 — Qualité des tests (faible/moyen)
Certains seuils ont été fixés **après** observation des résultats (diamètre du graphe = 5 ; `minR + 3` pour TRANSFORM/EXPLORE) ; le test « STABLE : 100 % dans la région » est en partie circulaire (la fonction de coût pénalise déjà les notes hors région) ; les tests navigateur prouvent un signal (RMS > seuil), pas que Acid/Lead sont rendus par le synthé voulu (partiellement compensé par le comptage des messages).

### F11 — Documentation périmée (faible)
`docs/26` annonce 34/34, 25/25, 19/19 ; la suite compte maintenant 40, 25, 19 (+ 18 pour HIGTS).

### F12 — Synthés : ce qui n'est pas démontré
Aucune écoute. Le mode « brillant » est une **extension non fidèle à Open303**, stabilisée empiriquement (divergence constatée sans la réduction de rétroaction). Le secours ScriptProcessor est testé **uniquement** en simulant l'absence d'AudioWorklet dans Chromium, pas sur Safari/iOS. Les trois Leads, l'équilibre des voix et le filtre sont des **hypothèses de timbre**. Les rendus de référence d'Open303 ont été produits par le pilote C++ du même auteur (compilé avec `-fpermissive`) : une reproduction indépendante est recommandée.

## Synthèse chiffrée
Conforme : 5 · Écart : 4 (F1, F4, F6, F11/F7 selon lecture) · Lacune : 1 (F5) · Limite : 1 (F3) · Défaut : 1 (F2).

## Corrections recommandées avant toute qualification « stable »
1. **F2** : assainir avec `hasOwnProperty` + isoler la panne (repli automatique sur les événements d'origine).
2. **F1** : exploiter réellement les distances **ou** corriger la documentation et les messages.
3. **F3** : progression ancrée sur l'état courant au changement de comportement.
4. **F6** : avis MIT complet dans le code distribué.
5. **F4/F5/F7** : reconnaître toutes les gammes V2 ; ajouter le mode V3 à la suite ; enregistrer les réglages dans le projet.
6. **F8/F11** : déplacer/replier la section GHI, nommer l'application, mettre la documentation à jour.
7. Écoute comparative OFF/ON et des trois Leads par l'utilisateur ; essai sur Safari/iOS du secours.

## Limites de cet audit
Navigateur : Chromium headless uniquement. Aucune écoute. Pas de test sur matériel MIDI. Les essais mesurent des propriétés ; ils ne jugent pas la qualité musicale. Je n'ai pas audité le texte du livre d'Áureo Puerta Carreño au-delà de ce qui est cité par la documentation du paquet.
