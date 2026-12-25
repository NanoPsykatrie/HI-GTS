# GHI — Modes de transformation

Contrat des quatre comportements GHI. Toute évolution doit mettre à jour ce tableau **et** le test associé dans la suite de tests.

| Mode | Transformation réellement implémentée dans le démonstrateur v2 | Champs modifiés | Test associé |
|---|---|---|---|
| `STABLE` | Interpolation arrondie vers la fondamentale (`root`) avec un poids de `0.2 × amount` | `note`, `prev_note` | `test_stable_interpolation` |
| `TENSION` | Interpolation arrondie vers `root + 1` avec un poids de `0.5 × amount` | `note`, `prev_note` | `test_tension_interpolation` |
| `TRANSFORM` | Transposition entière de `floor(2 × amount)` demi-tons | `note`, `prev_note` | `test_transform_transpose` |
| `EXPLORE` | Déplacement pseudo-aléatoire entier `[-3..+3]`, dérivé de `(seed, index)` | `note`, `prev_note` | `test_explore_deterministic` |

> Important : STABLE et TENSION sont des interpolations vers une hauteur cible, pas une re-quantification dans une gamme. Le nom historique est conservé comme identifiant de mode. Les transformations de `note` et `prev_note` sont calculées séparément avec la même règle ; cela ne garantit pas la préservation de l'intervalle de slide pour STABLE/TENSION.

## Invariants transversaux

1. **Pitch-only** : seuls `note` et `prev_note` (quand non-null) peuvent changer. `tick`, `velocity`, `duration_ticks`, `accent`, `slide_in` et `extensions` doivent rester invariants.
2. **Pistes ciblées** : seules les pistes `Acid` et `Lead` sont transformées ; les autres événements sont copiés.
3. **Idempotence** : appliquer deux fois le filtre à un batch déjà marqué doit être un no-op. Le démonstrateur utilise un `WeakSet` module-level ; ce mécanisme n'est pas une preuve d'idempotence persistante/serialisable.
4. **Déterminisme** : même `(behavior, amount, seed, contexte, index)` donne la même sortie. EXPLORE dépend de l'index dans le batch ; réordonner les événements peut donc changer le résultat.
5. **Slides** : `prev_note` non-null subit la même fonction de transformation que `note`, mais les transformations STABLE/TENSION peuvent modifier l'intervalle.
6. **Rollback** : si un filtre lève une exception, le pipeline renvoie une copie du snapshot d'entrée et ne doit pas muter le batch brut fourni.

## Limites de preuve

Ce document décrit le démonstrateur autonome `hi-gts-demo-v2.html`. Il ne prouve pas que ces comportements sont intégrés au CORE/GHI réel du dépôt. Les tests de démonstration ne remplacent pas leur portage dans la CI du produit.
