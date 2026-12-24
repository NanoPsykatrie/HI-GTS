# 04 — Logique exacte des phrases Acid (et Lead)

> **Version 1.** Ce document décrit la v1 ; les écarts de la v2 (moteurs Acidcore/Tribe, évolution pure, cycle, gates) sont dans `12-V2-CHANGEMENTS-ET-CALIBRAGE.md`.

Code : `genTrack` (branche `else` finale), `stepEvent`, `pitch`, `degToSemi`, `mutateTrack`. Tout est exprimé en **pas de 16e** (`i`), le motif ayant `ml` pas, la piste `n` pas.

## 1. Hauteur : de l'étape à la note MIDI

```
degToSemi(sc, d) = sc[ ((d mod L) + L) mod L ] + 12·floor(d / L)      // L = longueur de la gamme (7 ; 5 ou 12 pour d'autres gammes)
pitch = clamp( base + S.root + degToSemi(SCALES[S.scale], step.n) + 12·step.o , 0, 127 )
```
`base` : acid **36** (C2), lead **60** (C4) ; `S.root` : tonique 0..11 (E = 4 par défaut → acid 40 = E2, lead 64 = E4). Les degrés hors de 0..L−1 passent à l'octave voisine (degré 7 en gamme de 7 notes = tonique + 12 ; degré −1 = 7ᵉ degré − 12).

## 2. Génération du motif (acid)

Données de style : `ml = min(st.motif, n)`, probabilité d'accent `st.acc`, de slide `st.sl`, densité `d = t.dens/100` (acid : 78 / 60 / 55 / 85 %).

Pour `i = 0 … ml−1`, avec `deg` = degré précédent joué (initialement 0) :

1. **Jouer ou non** : `pOn = 1` si `i==0` ; sinon `pOn = clamp(d·(i%4==0 ? 1,25 : 0,95), 0, 1)`. Si `r() ≥ pOn` : silence (le degré courant `deg` n'est pas modifié).
2. **Degré** : `i==0` → 0 (tonique) ; sinon `deg = clamp(deg + pick([−3,−2,−1,−1,0,0,0,1,1,2,3]), −3, 9)`. C'est une **marche aléatoire pondérée et symétrique** (11 cases : −3, −2, −1, −1, 0, 0, 0, +1, +1, +2, +3) : P(rester) = 3/11, P(±1) = 4/11 au total, P(±2) = 2/11, P(±3) = 2/11. Elle est bornée à −3..9 (≈ 1,7 octave en gamme de 7 notes). Le bord inférieur (−3) est un **mur** (le degré est écrêté, pas réfléchi) ; la marche n'a aucune notion de direction mélodique ni de contour.
3. **Octave** `o` : `r()<0,12 → +1`, sinon `r()<0,08 → −1`, sinon 0 (soit 12 % / 7,0 % / 81 %).
4. **Accent** `a` : 1 si `i==0` (**toujours accentué**) ou `r() < st.acc`.
5. **Slide** `s` : `i>0` et `r() < st.sl`.
6. **Vélocité de base** `v` : `96 + rint(−6..10)` = 90..106.
7. `on = 1`, longueur `l` = 1 (inutilisée pour acid), `p` = 100.

**Recopie sur la piste** : `steps[i] = copie(motif[i % ml])`. Pour `i ≥ ml` seulement : avec prob. `0,10 + (1−d)·0,06`, une variation : une fois sur deux inverser jouée/silence (un pas rallumé reprend les valeurs vierges : degré 0, pas d'accent ni de slide, vél. 100), sinon décaler `n` de −1, +1 ou +2 (bornée −3..9). **Acidcore (motif 16 = longueur de piste) n'a donc aucune variation de recopie** ; hardtek (motif 4) en a sur 12 pas sur 16.

**Turnaround** : si `n ≥ 8` et `r() < 0,5`, le **dernier pas** est forcé joué (`on=1`) avec `n = pick([0, 4, −3])` ; ses autres champs (accent, slide, vélocité) sont conservés tels quels.

## 3. Génération lead (même fonction, `lead = true`)
- `ml = max(4, floor(n/2))` → 16 pour 32 pas : le motif est répété **deux fois**, la 2ᵉ moitié recevant les variations ci-dessus.
- Probabilité de jeu : `pOn = 1` au pas 0 ; sinon `clamp(d·(i%4==0 ? 1,25 : 0,60), 0, 1)` avec d = 16 / 12 / 24 / 10 % → lead **très clairsemé** (≈ 5–8 notes sur 32 pas).
- Degré : `pick([0,2,4,0,7,4,2,6])` (tirage indépendant, **pas de marche**) : degrés 0, 2, 4 (arpège tonique–tierce–quinte de la gamme), 7 (octave de la tonique) et 6 (septième degré). Pondération : 0 et 4 et 2 ×2 chacun, 7 et 6 ×1.
- Octave +1 avec prob. 0,40 ; **longueur** `l = pick([1,2,2,3,4])` ; vélocité `92 + rint(−8..14)` ; accent prob. 0,15 ; **pas de slide**.

## 4. Du pas à la note jouée (`stepEvent`)

| Grandeur | Règle |
|---|---|
| **Note** | `pitch(S, t, step)` |
| **Vélocité** | `a ? 127 : min(v, 112)` — l'accent est **purement une vélocité 127** ; pas de CC |
| **Gate (durée)** | acid : **0,5 pas** (60 ticks) ; si le pas suivant est joué **et** porte `s=1` : **1,12 pas** (134 ticks) ; lead : `max(0,5 ; 0,9·l)` pas (l=1 → 108 ticks, l=4 → 432 ticks) ; drums : 0,25 pas (30 ticks) |
| **Slide « entrant »** (`slideIn`) | `step.s == 1` **et** le pas précédent (modulo la longueur de la piste, donc le dernier pas pour le pas 0) est joué ; alors `prev` = hauteur du pas précédent. Utilisé **uniquement par le synthé interne** (glissando exponentiel de 60 ms depuis `prev`) |
| **Slide « sortant »** (`slideNext`) | le pas suivant est joué et porte `s=1` : la note courante est **allongée à 1,12 pas** pour chevaucher la suivante (légato). **C'est la seule représentation MIDI du slide** : pas de CC 5/65 (portamento), pas de pitch bend |
| **Probabilité** | `p<100` : le pas est tiré à chaque passage (live : `Math.random`, export : flux seedé) |
| **Fin de note** | `t + dur` ; en export, bornée à la fin de la boucle (`min(total, …)`) et au minimum 1 tick après le début |

Particularités à connaître :
- Le drapeau `s` d'un pas **n'agit que si le pas précédent est joué**. Les pourcentages de `STATS-EMPIRIQUES.md` (ex. 17,5 % en Acid Tekno) comptent les **drapeaux**, pas les slides effectifs (non mesurés séparément).
- `slideNext` teste seulement que le pas suivant est joué et porte `s=1` ; il **ne compare pas les hauteurs**. Quand la note suivante a la **même hauteur** (≈ 18–25 % des notes allongées, mesuré), les deux notes se chevauchent à l'unisson et le note-off de la première (14 ticks après le note-on de la seconde) peut couper la seconde sur un synthé monophonique. Voir doc 07, constat F2.
- L'accent est indépendant du slide : une note peut être accentuée ET glissée.
- Le MIDI exporté ne contient **aucune modulation d'accent** (pas de CC de filtre). Dans le **synthé interne seulement**, l'accent ouvre davantage le filtre et raccourcit l'enveloppe (`vAcid`).

## 5. Ce que l'inspecteur permet de modifier à la main
Note (−4..9), octave (−2..2), accent, slide, vélocité (30..127 par pas de 8), probabilité (10..100 par pas de 10). Pour lead : longueur (1..8). Pas de réglage de gate par note pour acid.

## 6. Mutation spécifique à l'acid
Voir doc 02 §3 : `k<0,34` inverse jouée ; `<0,60` note ±{1,2} ; `<0,70` octave ±1 (−1..1) ; `<0,80` accent ; `<0,90` slide ; sinon vélocité ±18. La mutation **ne respecte pas le motif** : elle casse la répétition (elle ne touche qu'un pas à la fois), ce qui est voulu (« dérive » progressive).
