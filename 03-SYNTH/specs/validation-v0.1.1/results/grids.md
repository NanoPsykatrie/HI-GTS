# Grilles rythmiques des motifs d'audition (généré par render_grids.py)

1 caractère = une double croche (120 ticks, PPQ 480). Motifs de conception [N]/[H], pas des transcriptions. Positions hors grille (triolets) : liste en ticks.

## ACIDCORE-break — Acidcore breakbeat : kick irrégulier (cycle de 2 mesures) + soutien dérivé + 303
Tempos d'audition : [170] BPM · 4 mesures · relations : r1:reinforce(derive), r2:duck(request)

```
A1   |xxXx xxsx Xxxx xsxx|X·xx X·sx xxXx ·xsx|xxXx xxsx Xxxx xsxx|X·xx X·sx xxXx ·xsx|
B1   |o··· ··o· ··o· ····|o··· ··o· o··· ··o·|o··· ··o· ··o· ····|o··· ··o· o··· ··o·|
K    |x··· ··x· ··x· ····|x··· ··x· x··· ··x·|x··· ··x· ··x· ····|x··· ··x· x··· ··x·|
```

## ACIDCORE-coexist — Acidcore : kick + basse de soutien + 303 indépendante + 2e 303 (coexistence)
Tempos d'audition : [150, 170, 190] BPM · 4 mesures · relations : r1:reinforce(derive), r2:duck(request), r3:duck(request)

```
A1   |xxXx xxsx Xxxx xsxx|X·xx X·sx xxXx ·xsx|xxXx xxsx Xxxx xsxx|X·xx X·sx xxXx ·xsx|
A2   |··x· ·Xs· ·x·· x·X·|··x· ·Xs· ·x·· x·X·|··x· ·Xs· ·x·· x·X·|··x· ·Xs· ·x·· x·X·|
B1   |o··· o··· o··· o···|o··· o··· o··· o···|o··· o··· o··· o···|o··· o··· o··· o···|
K    |x··· x··· x··· x···|x··· x··· x··· x···|x··· x··· x··· x···|x··· x··· x··· x···|
```

## ACIDTECHNO-303+support — Acid techno : 303 + basse de soutien dérivée du kick
Tempos d'audition : [135] BPM · 4 mesures · relations : r1:reinforce(derive), r2:duck(request)

```
A1   |x·Xx ·xs· X·x· xs·x|x·x· Xx·s x·X· sx·x|x·Xx ·xs· X·x· xs·x|x·x· Xx·s x·X· sx·x|
B1   |o··· o··· o··· o···|o··· o··· o··· o···|o··· o··· o··· o···|o··· o··· o··· o···|
K    |x··· x··· x··· x···|x··· x··· x··· x···|x··· x··· x··· x···|x··· x··· x··· x···|
```

## ACIDTECHNO-303 — Acid techno : 303 seule (grave + mélodie), pas de basse séparée
Tempos d'audition : [135] BPM · 4 mesures · relations : r1:duck(request)

```
A1   |x·Xx ·xs· X·x· xs·x|x·x· Xx·s x·X· sx·x|x·Xx ·xs· X·x· xs·x|x·x· Xx·s x·X· sx·x|
K    |x··· x··· x··· x···|x··· x··· x··· x···|x··· x··· x··· x···|x··· x··· x··· x···|
```

## D01-support — Soutien du kick : sous dérivé du kick (reinforce)
Tempos d'audition : [145] BPM · 2 mesures · relations : r1:reinforce(derive)

```
B1   |o··· o··· o··· o···|o··· o··· o··· o···|
K    |x··· x··· x··· x···|x··· x··· x··· x···|
```

## D02-tail — Prolongement de la queue du kick (durée jusqu'au prochain kick - marge)
Tempos d'audition : [145] BPM · 2 mesures · relations : r1:reinforce(derive)

```
B1   |o··· o··· o··· o···|o··· o··· o··· o···|
K    |x··· x··· x··· x···|x··· x··· x··· x···|
```

## D03-alternate — Alternance : source dense (toutes doubles croches) masquée aux ticks du kick
Tempos d'audition : [140] BPM · 2 mesures · relations : r1:alternate(mask)

```
B2   |·xxx ·xxx ·xxx ·xxx|·xxx ·xxx ·xxx ·xxx|
K    |x··· x··· x··· x···|x··· x··· x··· x···|
```

## D04-offbeat — Contretemps : une croche après le kick
Tempos d'audition : [138] BPM · 2 mesures · relations : r1:gate(move)

```
B2   |··x· ··x· ··x· ··x·|··x· ··x· ··x· ··x·|
K    |x··· x··· x··· x···|x··· x··· x··· x···|
```

## D05-syncope — Syncope : onsets décalés hors temps (pas 2,5,10,13)
Tempos d'audition : [140] BPM · 2 mesures · relations : r1:gate(move)

```
B2   |··x· ·x·· ··x· ·x··|··x· ·x·· ··x· ·x··|
K    |x··· x··· x··· x···|x··· x··· x··· x···|
```

## D06-rolling — Roulement : 3 doubles croches après chaque kick, 1re atténuée
Tempos d'audition : [145] BPM · 2 mesures · relations : r1:alternate(mask), r2:gate(move), r3:duck(request)

```
B2   |·xxx ·xxx ·xxx ·xxx|·xxx ·xxx ·xxx ·xxx|
K    |x··· x··· x··· x···|x··· x··· x··· x···|
```

## D07-independent — Motif indépendant : cellule de 5 pas sur grille de 16 (polymétrie, boucle = 5 mesures)
Tempos d'audition : [140] BPM · 5 mesures · relations : r1:alternate(mask)

```
B2   |··xx ·x·x ··x· ·x·x|·xx· ··xx ·x·x ··x·|·x·x ·xx· ··xx ·x·x|··x· ·x·x ·xx· ··xx|
K    |x··· x··· x··· x···|x··· x··· x··· x···|x··· x··· x··· x···|x··· x··· x··· x···|
```

## D08-triplet — Triolets : notes à +160 et +320 par temps
Tempos d'audition : [145] BPM · 2 mesures · relations : r1:gate(move)

```
B2   |···· ···· ···· ····|···· ···· ···· ····|  hors-grille(ticks dans la mesure): [160, 320, 640, 800, 1120, 1280]
K    |x··· x··· x··· x···|x··· x··· x··· x···|
```

## D09-gate-pedal — Pédale tenue trouée : notes longues, raccourcies avant chaque kick
Tempos d'audition : [135] BPM · 2 mesures · relations : r1:gate(move), r2:duck(request)

```
B2   |x··· ···· ···· ····|x··· ···· ···· ····|
K    |x··· x··· x··· x···|x··· x··· x··· x···|
```

## DARKPSY-doublekick(b) — Darkpsy variante (b) : kick doublé (deux frappes par temps)
Tempos d'audition : [152] BPM · 4 mesures · relations : r1:alternate(mask), r2:gate(move)

```
B2   |·x·x ·x·x ·x·x ·x·x|·x·x ·x·x ·x·x ·x·x|·x·x ·x·x ·x·x ·x·x|·x·x ·x·x ·x·x ·x·x|
K    |x·x· x·x· x·x· x·x·|x·x· x·x· x·x· x·x·|x·x· x·x· x·x· x·x·|x·x· x·x· x·x· x·x·|
```

## DARKPSY-layered(a) — Darkpsy variante (a) : sub superposé au kick + rolling
Tempos d'audition : [152] BPM · 4 mesures · relations : r1:reinforce(derive), r2:alternate(mask), r3:gate(move)

```
B1   |o··· o··· o··· o···|o··· o··· o··· o···|o··· o··· o··· o···|o··· o··· o··· o···|
B2   |·xxx ·xxx ·xxx ·xxx|·xxx ·xxx ·xxx ·xxx|·xxx ·xxx ·xxx ·xxx|·xxx ·xxx ·xxx ·xxx|
K    |x··· x··· x··· x···|x··· x··· x··· x···|x··· x··· x··· x···|x··· x··· x··· x···|
```

## DARKPSY-structure — Darkpsy : 16 mesures avec breakdown (mesures 9-10 sans kick ni basse)
Tempos d'audition : [152] BPM · 16 mesures · relations : r1:alternate(mask), r2:gate(move)

```
B2   |·xxx ·xxx ·xxx ·xxx|·xxx ·xxx ·xxx ·xxx|·xxx ·xxx ·xxx ·xxx|·xxx ·xxx ·xxx ·xxx|
K    |x··· x··· x··· x···|x··· x··· x··· x···|x··· x··· x··· x···|x··· x··· x··· x···|
```

## DARKPSY-zigzag — Darkpsy : rolling rapide, zigzag d'octave
Tempos d'audition : [152] BPM · 4 mesures · relations : r1:alternate(mask), r2:gate(move), r3:duck(request)

```
B2   |·xxx ·xxx ·xxx ·xxx|·xxx ·xxx ·xxx ·xxx|·xxx ·xxx ·xxx ·xxx|·xxx ·xxx ·xxx ·xxx|
K    |x··· x··· x··· x···|x··· x··· x··· x···|x··· x··· x··· x···|x··· x··· x··· x···|
```

## FOREST-structure — Forest : mêmes 16 mesures sans breakdown + couche de texture ambiante
Tempos d'audition : [155] BPM · 16 mesures · relations : r1:alternate(mask), r2:gate(move)

```
B2   |·xxx ·xxx ·xxx ·xxx|·xxx ·xxx ·xxx ·xxx|·xxx ·xxx ·xxx ·xxx|·xxx ·xxx ·xxx ·xxx|
K    |x··· x··· x··· x···|x··· x··· x··· x···|x··· x··· x··· x···|x··· x··· x··· x···|
TEX  |·x·· ··x· ···· ····|···· ·x·· x··· ····|···· ···· x··· ···x|···x x··· ···· ····|
```

## FULLON-moving — Full-On : même squelette rolling, ligne mobile sur plusieurs octaves
Tempos d'audition : [144] BPM · 4 mesures · relations : r1:alternate(mask), r2:gate(move), r3:duck(request)

```
B2   |·xxx ·xxx ·xxx ·xxx|·xxx ·xxx ·xxx ·xxx|·xxx ·xxx ·xxx ·xxx|·xxx ·xxx ·xxx ·xxx|
K    |x··· x··· x··· x···|x··· x··· x··· x···|x··· x··· x··· x···|x··· x··· x··· x···|
```

## HARDTEK-basic — Hardtek : kick martelant + soutien court + contretemps simple
Tempos d'audition : [160] BPM · 4 mesures · relations : r1:reinforce(derive), r2:gate(move)

```
B1   |o··· o··· o··· o···|o··· o··· o··· o···|o··· o··· o··· o···|o··· o··· o··· o···|
B2   |··x· ··x· ··x· ··x·|··x· ··x· ··x· ··x·|··x· ··x· ··x· ··x·|··x· ··x· ··x· ··x·|
K    |x··· x··· x··· x···|x··· x··· x··· x···|x··· x··· x··· x···|x··· x··· x··· x···|
PERC |··x· ··x· ··x· ··x·|··x· ··x· ··x· ··x·|··x· ··x· ··x· ··x·|··x· ··x· ··x· ··x·|
```

## MENTALTRIBE-A-e00 — Mental Tribe, configuration A (soutien du kick seul), entropie 0.0
Tempos d'audition : [150, 170] BPM · 8 mesures · relations : r1:reinforce(derive)

```
B1   |o··· o··· o··· o···|o··· o··· o··· o···|o··· o··· o··· o···|o··· o··· ···· ····|
K    |x··· x··· x··· x···|x··· x··· x··· x···|x··· x··· x··· x···|x··· x··· ···· ····|
PERC |x·xx ··x· ·xx· x·xx|··x· ·xx· x·xx ··x·|·xx· x·xx ··x· ·xx·|x·xx ··x· ·xx· x·xx|
```

## MENTALTRIBE-A-e25 — Mental Tribe, configuration A (soutien du kick seul), entropie 0.25
Tempos d'audition : [150, 170] BPM · 8 mesures · relations : r1:reinforce(derive)

```
B1   |o··· o··· o··· o···|o··· o··· o··· o···|o··· o··· o··· o···|o··· o··· ···· ····|
K    |x··· x··· x··· x···|x··· x··· x··· x···|x··· x··· x··· x···|x··· x··· ···· ····|
PERC |x·x· ··x· ·xx· ··xx|··x· ·xx· x·xx ··x·|·xx· x·xx ··x· ·xx·|x·xx ··x· ·xx· x·xx|
```

## MENTALTRIBE-B-e00 — Mental Tribe, configuration B (ligne indépendante seule), entropie 0.0
Tempos d'audition : [150, 170] BPM · 8 mesures · relations : r2:alternate(mask), r3:gate(move)

```
B2   |···x ··x· ··x· ·x··|···x ··x· ·x·· ····|··x· ··x· ·x·· ··x·|···x ··x· ·x·· x···|
K    |x··· x··· x··· x···|x··· x··· x··· x···|x··· x··· x··· x···|x··· x··· ···· ····|
PERC |x·xx ··x· ·xx· x·xx|··x· ·xx· x·xx ··x·|·xx· x·xx ··x· ·xx·|x·xx ··x· ·xx· x·xx|
```

## MENTALTRIBE-B-e25 — Mental Tribe, configuration B (ligne indépendante seule), entropie 0.25
Tempos d'audition : [150, 170] BPM · 8 mesures · relations : r2:alternate(mask), r3:gate(move)

```
B2   |···x ··x· ··x· ·x··|···x ··x· ·x·· ····|··x· ··x· ·x·· ··x·|···x ···· ·x·· x···|
K    |x··· x··· x··· x···|x··· x··· x··· x···|x··· x··· x··· x···|x··· x··· ···· ····|
PERC |x·xx ··x· ·xx· x·xx|··x· ·xx· x·x· ··x·|··x· x·xx ··x· ·xx·|x·xx ··x· ·xx· x·xx|
```

## MENTALTRIBE-C-e00 — Mental Tribe, configuration C (soutien + ligne indépendante + 303 optionnelle), entropie 0.0
Tempos d'audition : [150, 170] BPM · 8 mesures · relations : r1:reinforce(derive), r2:alternate(mask), r3:gate(move), r4:duck(request)

```
A1   |xxXx xxsx Xxxx xsxx|X·xx X·sx xxXx ·xsx|xxXx xxsx Xxxx xsxx|X·xx X·sx xxXx ·xsx|
B1   |o··· o··· o··· o···|o··· o··· o··· o···|o··· o··· o··· o···|o··· o··· ···· ····|
B2   |···x ··x· ··x· ·x··|···x ··x· ·x·· ····|··x· ··x· ·x·· ··x·|···x ··x· ·x·· x···|
K    |x··· x··· x··· x···|x··· x··· x··· x···|x··· x··· x··· x···|x··· x··· ···· ····|
PERC |x·xx ··x· ·xx· x·xx|··x· ·xx· x·xx ··x·|·xx· x·xx ··x· ·xx·|x·xx ··x· ·xx· x·xx|
```

## MENTALTRIBE-C-e25 — Mental Tribe, configuration C (soutien + ligne indépendante + 303 optionnelle), entropie 0.25
Tempos d'audition : [150, 170] BPM · 8 mesures · relations : r1:reinforce(derive), r2:alternate(mask), r3:gate(move), r4:duck(request)

```
A1   |x·Xx xxsx Xxxx xsxx|X·xx X·sx xxXx ·xsx|xxXx x·sx Xxxx xsxx|··xx X·sx ·x·· ·xsx|
B1   |o··· o··· o··· o···|o··· o··· o··· o···|o··· o··· o··· o···|o··· o··· ···· ····|
B2   |···x ···· ··x· ·x··|···x ··x· ·x·· ····|··x· ··x· ·x·· ··x·|···x ··x· ·x·· x···|
K    |x··· x··· x··· x···|x··· x··· x··· x···|x··· x··· x··· x···|x··· x··· ···· ····|
PERC |x·x· ··x· ·xx· x·x·|··x· ·xx· x·xx ··x·|·xx· x·xx ··x· ·xx·|x·xx ··x· ·xx· x·xx|
```

## PROGPSY-offbass — Progressive Psytrance : variante offbass (contretemps long)
Tempos d'audition : [135] BPM · 8 mesures · relations : r1:gate(move)

```
B2   |··x· ··x· ··x· ··x·|··x· ··x· ··x· ··x·|··x· ··x· ··x· ··x·|··x· ··x· ··x· ··x·|
K    |x··· x··· x··· x···|x··· x··· x··· x···|x··· x··· x··· x···|x··· x··· x··· x···|
```

## PROGPSY-onenote — Progressive Psytrance : rolling à note unique, boucle longue (8 mesures)
Tempos d'audition : [135] BPM · 8 mesures · relations : r1:alternate(mask), r2:gate(move), r3:duck(request)

```
B2   |·xxx ·xxx ·xxx ·xxx|·xxx ·xxx ·xxx ·xxx|·xxx ·xxx ·xxx ·xxx|·xxx ·xxx ·xxx ·xxx|
K    |x··· x··· x··· x···|x··· x··· x··· x···|x··· x··· x··· x···|x··· x··· x··· x···|
```

## PROGTRANCE-offbeat — Progressive Trance : basse en contretemps (+240) + ducking
Tempos d'audition : [128] BPM · 4 mesures · relations : r1:gate(move), r2:duck(request)

```
B2   |··x· ··x· ··x· ··x·|··x· ··x· ··x· ··x·|··x· ··x· ··x· ··x·|··x· ··x· ··x· ··x·|
K    |x··· x··· x··· x···|x··· x··· x··· x···|x··· x··· x··· x···|x··· x··· x··· x···|
```

## PSY-generic-kbbb — Psytrance générique : kick à chaque noire + 3 doubles croches
Tempos d'audition : [145] BPM · 4 mesures · relations : r1:alternate(mask), r2:gate(move), r3:duck(request)

```
B2   |·xxx ·xxx ·xxx ·xxx|·xxx ·xxx ·xxx ·xxx|·xxx ·xxx ·xxx ·xxx|·xxx ·xxx ·xxx ·xxx|
K    |x··· x··· x··· x···|x··· x··· x··· x···|x··· x··· x··· x···|x··· x··· x··· x···|
```

## PSY-generic-offbeat — Psytrance générique : variante contretemps
Tempos d'audition : [145] BPM · 4 mesures · relations : r1:gate(move)

```
B2   |··x· ··x· ··x· ··x·|··x· ··x· ··x· ··x·|··x· ··x· ··x· ··x·|··x· ··x· ··x· ··x·|
K    |x··· x··· x··· x···|x··· x··· x··· x···|x··· x··· x··· x···|x··· x··· x··· x···|
```

## PSY-generic-triplet — Psytrance générique : variante triolets
Tempos d'audition : [145] BPM · 4 mesures · relations : r1:gate(move)

```
B2   |···· ···· ···· ····|···· ···· ···· ····|···· ···· ···· ····|···· ···· ···· ····|  hors-grille(ticks dans la mesure): [160, 320, 640, 800, 1120, 1280]
K    |x··· x··· x··· x···|x··· x··· x··· x···|x··· x··· x··· x···|x··· x··· x··· x···|
```

## REF-rollingtechno — Référence : rolling techno (S17) : note répétée sauf 1re double croche du temps
Tempos d'audition : [130] BPM · 4 mesures · relations : r1:alternate(mask), r2:duck(request)

```
B2   |·xxx ·xxx ·xxx ·xxx|·xxx ·xxx ·xxx ·xxx|·xxx ·xxx ·xxx ·xxx|·xxx ·xxx ·xxx ·xxx|
K    |x··· x··· x··· x···|x··· x··· x··· x···|x··· x··· x··· x···|x··· x··· x··· x···|
```
