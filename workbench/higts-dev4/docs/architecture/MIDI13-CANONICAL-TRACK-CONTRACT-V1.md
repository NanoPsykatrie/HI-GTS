# MIDI13 — contrat canonique des pistes (V1)

**Portée :** contrat de données minimal pour les 13 pistes génératives HI-GTS. Ce document ne prétend pas implémenter les générateurs, le runtime, le routage ou l'export.

## Rôles et ordre canonique

| Ordre | roleId | trackId canonique | Canal MIDI par défaut |
|---:|---|---|---:|
| 1 | `kick` | `kick` | 1 |
| 2 | `bass` | `bass` | 2 |
| 3 | `snare` | `snare` | 3 |
| 4 | `clap` | `clap` | 4 |
| 5 | `closed_hat` | `closed_hat` | 5 |
| 6 | `open_hat` | `open_hat` | 6 |
| 7 | `shaker` | `shaker` | 7 |
| 8 | `cymbals` | `cymbals` | 8 |
| 9 | `percussion` | `percussion` | 9 |
| 10 | `acid_1` | `acid_1` | 10 |
| 11 | `acid_2` | `acid_2` | 11 |
| 12 | `lead_1` | `lead_1` | 12 |
| 13 | `lead_2` | `lead_2` | 13 |

Les identifiants sont stables, en minuscules et distincts. Bass n'est pas Acid ; Snare n'est pas Clap ; Closed Hat n'est pas Open Hat. Acid 1/2 et Lead 1/2 sont deux pistes et deux identités indépendantes, pas deux noms d'une même piste. PolySynth et Bassline ne font pas partie de ces 13 rôles.

## Invariants d'une piste

Chaque entrée de `S.v3tracks` porte au minimum `trackId`, `instrumentId`, `roleId`, `generator`, `pattern`, `instrument`, `mixer` et `midi`. `trackId` et `instrumentId` sont uniques dans le projet. Un rôle peut être partagé uniquement si les identités de piste et d'instrument restent distinctes. La programmation, le générateur, l'instrument, le mixage et la route MIDI restent des dimensions séparées.

La route MIDI est propre à chaque piste : port + canal (1–16). Les canaux du tableau sont les valeurs par défaut de la configuration canonique, pas une contrainte empêchant l'utilisateur de les modifier.

## Génération et compatibilité

La génération canonique doit lire et écrire les patterns des pistes ciblées dans `S.v3tracks`, sans prendre `S.tracks` comme source de vérité. Les graines sont indépendantes par piste. La sauvegarde/recharge doit préserver les 13 identités, patterns, réglages et routes. L'export SMF doit produire une piste MIDI par piste canonique.

Les rôles legacy (`hat`, `perc`, `acid`, `lead`, `bassline`, `poly-synth`, etc.) peuvent rester lisibles pendant la migration, mais ne doivent pas être silencieusement convertis en rôles canoniques ambigus. Toute migration legacy → MIDI13 doit être explicite, testée et sans perte ; en particulier, un ancien `acid` ou `lead` ne doit pas être dupliqué automatiquement en deux pistes.

## Limites de cette tranche

L'acceptation de ces `roleId` par le modèle de données ne prouve pas qu'un générateur existe, qu'une instance audio peut être créée, que la composition V3 les orchestre, que le MIDI sort par matériel ou que l'export SMF est multi-piste. Ces étapes doivent être validées séparément.
