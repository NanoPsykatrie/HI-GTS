# Event Pipeline — étape 1 (API additive)

Date : 23/12/2026  
Branche : `core/event-pipeline-foundation-2026-12-23`

## Portée

Cette étape introduit une fabrique de pipelines indépendants dans `src/v3/event-pipeline.js`. Elle ne remplace pas `tickEvents()`, ne modifie aucun consommateur audio/MIDI/export et ne migre pas encore GHI. C'est volontaire : nous validons d'abord le contrat sans changer le comportement du produit.

## Contrat actuel

- Une instance reçoit explicitement sa fonction source.
- Les filtres sont enregistrés avec un identifiant et une priorité ; l'ordre est priorité croissante, puis ordre d'enregistrement.
- Chaque instance possède sa propre liste de filtres.
- Un filtre retourne un tableau d'événements.
- Par défaut, une exception de filtre déclenche `onError` puis retourne les événements bruts (`fail-open`). `failOpen:false` permet au banc de test de vérifier le mode strict.
- `dispose()` détruit l'instance ; les appels ultérieurs à `process()` et `use()` sont refusés.

## Limites explicites

- Aucun chemin live/offline n'utilise encore ce pipeline.
- GHI continue d'utiliser son adaptateur global historique.
- La non-mutation des événements par les filtres est une obligation de contrat, pas encore imposée par gel profond.
- Ce module ne définit pas encore les consommateurs audio, MIDI, export, ni un contrat de temps/PPQ de plugin.
- Cette étape ne prouve donc ni l'équivalence GHI OFF sur le nouveau chemin, ni l'aptitude VST3.

## Suite nécessaire

1. Tester les mêmes événements via les consommateurs live et offline.
2. Introduire un adaptateur GHI par instance, sans modifier le chemin historique.
3. Vérifier GHI OFF par égalité stricte et GHI ON par diff autorisée des seuls champs `note` / `prev` sur Acid/Lead.
4. Seulement après cela, envisager de router un consommateur pilote vers le pipeline.
