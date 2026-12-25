# 06 — Décisions qui attendent ton écoute ou ton arbitrage

Je ne peux pas écouter : **toute question de justesse sonore est à toi**. Pour chaque décision : ce qui est en jeu, ce qu'il faut écouter (fichiers dans `patterns/`), ma recommandation **[N]** (jamais un fait), et ce qui est débloqué ensuite.

## Comment écouter

Fichiers `patterns/<id>_<bpm>bpm.mid` : MIDI format 1, PPQ 480, une piste par couche ; tempo inscrit dans le fichier (modifiable : la grille est en ticks, donc le motif suit).
Canaux : **K et PERC = canal 10** (notes GM : 36 kick, 42 charley, 45 tom) · B1 = canal 1 · B2 = canal 2 · A1 / A2 (303) = canaux 3 / 4 · TEX = canal 5.
Basse de soutien : G1 (MIDI 31) ; ligne indépendante : G2 (MIDI 43) ; accents 303 = vélocité 127 ; glissé = recouvrement de 12 ticks (mono + legato pour obtenir le slide).
Les JSON jumeaux contiennent les événements, la provenance des dérivés et le `relationReport`.

## Décisions

| # | Question | À écouter | Ma recommandation [N] | Débloque |
|---|---|---|---|---|
| **D-01** | **Mental Tribe : quelles configurations de basse sont « Mental Tribe » à ton oreille ?** A (soutien seul), B (ligne seule), C (les deux + 303) ; que veut dire « mental » concrètement (densité ? répétition ? désorientation rythmique ?) | `MENTALTRIBE-A/B/C-e00` à 150 **et** 170 ; si possible un de tes propres morceaux de référence | Garder les 3 configurations exposées ; ne rien déclarer par défaut tant que tu n'as pas choisi | P-11, G-10 |
| **D-02** | Quels **invariants positifs** définissent Mental Tribe ? (kick dur simple, ruptures par temps, polymétrie basse/perc, évolution ≥ 8 mesures, erreurs conservées) | idem + `D07-independent` (polymétrie) | Valider ou retirer chaque invariant un par un | P-11, P-03 |
| **D-03** | **Entropie** : que doit-elle perturber (onsets, hauteurs, accents, vélocités, ruptures) ? sur quelles couches ? plage utile ? | `MENTALTRIBE-B/C-e00` contre `-e25` ; noter ce que tu veux laisser « dérailler » | Vecteur par dimension, graine toujours visible | P-12, G-11 |
| **D-04** | **Darkpsy « doubled-up bass kicks »** : lecture (a) sub superposé au kick, ou (b) kick doublé ? Les deux ? | `DARKPSY-layered(a)` contre `DARKPSY-doublekick(b)` (152 BPM) ; `DARKPSY-zigzag` en référence | Garder les deux comme `variants` ; ne pas trancher par défaut | P-13, G-13 |
| **D-05** | **Forest** : la spec n'a **aucune** source sur sa basse. Que sais-tu, toi, de la basse forest ? | `FOREST-structure` contre `DARKPSY-structure` (même squelette, seuls breakdown et texture changent) | Ne pas définir de basse forest sans ton témoignage ; garder « continuité + textures » (seul [F]) | P-05 |
| **D-06** | **Progressive Psytrance** : le cycle de 8 mesures à note unique est-il « roulant hypnotique » ? offbass ? Faut-il un contour de hauteur ? | `PROGPSY-onenote` contre `PROGPSY-offbass` (135) | Garder les deux ; ajouter le concept de contour (P-08) | P-08, P-05 |
| **D-07** | **Notes qui touchent l'attaque du kick** (écart 0 tick) : acceptable, ou imposer un petit écart ? Le **duck de 120 ms** étouffe-t-il la double croche au-dessus de 170 BPM ? | `D06-rolling` contre `D02-tail` (écart 60) ; `ACIDCORE-coexist` à 190 | Écart minimum explicite (`minGapTicks` obligatoire, valeur à choisir à l'oreille) ; durée de `duck` en pas | P-14, P-16 |
| **D-08** | **Rupture : bourdon ou coupure ?** Quand le kick s'arrête, le sub doit-il tenir (jusqu'à 1,55 s à 150 BPM) ou s'arrêter ? | `MENTALTRIBE-A-e00` aux mesures 4 et 8 (écouter la queue du sub) | Défaut = coupure (`cap`), bourdon = option explicite | P-14, G-14 |
| **D-09** | **Pédale trouée** (F7) : note qui continue sous le sidechain ou notes re-jouées ? | `D09-gate-pedal` (aujourd'hui : une note courte puis silence = **comportement indésirable constaté**) | `duck` seul ; `retrigger` en option | P-15, G-15 |
| **D-10** | **Acidcore** : la 303 grave coexiste-t-elle avec le soutien sans masquage ? Les deux structures (4×4, break) sont-elles plausibles ? Quelles autres structures faut-il couvrir ? | `ACIDCORE-coexist` (150/170/190), `ACIDCORE-break` (170), `ACIDTECHNO-303` contre `-303+support` | Garder la coexistence comme **capacités** ; ajouter un exemple selon ta liste | P-16, G-12 |
| **D-11** | **Progressive Trance** : profil distinct de la progressive psytrance (spec Q7) ? Tempo à fixer ? | `PROGTRANCE-offbeat` (128, choix [N], non sourcé) | Laisser sans tempo, preuve faible | spec §7-7 |
| **D-12** | **`kickRoot` contre racine GHI** : qui gagne si elles divergent ? la basse de soutien suit-elle la GHI ? | — (décision de conception) | `TonalContext` en lecture seule, source explicite ; la GHI peut fournir, jamais recevoir | P-10, G-09 |
| **D-13** | **`marginTicks`** : strict (3 doubles croches par temps) ou inclusif (1 note) ? | `D03-alternate` / `D06-rolling` (strict, seul fourni) | Strict par défaut ; l'inclusif sur demande (je peux générer ses MIDI) | P-07, G-06 |
| **D-14** | **Corpus d'écoute** : quels morceaux (les tiens ou des références) pour rendre possibles des preuves [S] sonores et [G] de corpus ? | — | 3 à 5 morceaux par profil à preuve faible (Mental Tribe, Forest, Progressive Psytrance, Progressive Trance) | tout ce qui est marqué [H] |
| **D-15** | **Suite** : quelles propositions P-xx intégrer dans un fichier **V0.2** (jamais en écrasant V0/V0.1/V0.1.1) ? | — | Lot documentaire d'abord (P-09, P-02, P-07), puis P-06/P-04/P-10 | tout |

## Ce qui ne demande pas d'arbitrage

Les correctifs purement logiques sont **sans risque musical** : P-02 (`slideIn`), P-06 (ordre R7 avec avertissement), P-09 (étiquettes), P-07 (définition normative). Ils attendent seulement ton feu vert pour partir en V0.2.

## Statut de la PR #15

Reste **ouverte et en draft**, tête inchangée (`187459a5e37ab2d2d7b119a1740cf3436946e261`). Ce dossier est sur une **branche séparée**.
