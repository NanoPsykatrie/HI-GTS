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
- GHI continue d'utiliser son adaptateur global historique (voir la mise à jour étape 2 ci-dessous : l'adaptateur délègue
  désormais à une instance indépendante, mais sa passerelle de compatibilité sur `tickEvents` subsiste).
- La non-mutation des événements par les filtres est une obligation de contrat, pas encore imposée par gel profond.
- Ce module ne définit pas encore les consommateurs audio, MIDI, export, ni un contrat de temps/PPQ de plugin.
- Cette étape ne prouve donc ni l'équivalence GHI OFF sur le nouveau chemin, ni l'aptitude VST3.

## Suite nécessaire

1. Tester les mêmes événements via les consommateurs live et offline.
2. Introduire un adaptateur GHI par instance, sans modifier le chemin historique.
3. Vérifier GHI OFF par égalité stricte et GHI ON par diff autorisée des seuls champs `note` / `prev` sur Acid/Lead.
4. Seulement après cela, envisager de router un consommateur pilote vers le pipeline.

## Mise à jour — étape 2 : filtre GHI par instance (2026-12-23)

Branche : `core/ghi-filter-2026-12-23` (empilée sur celle de l'étape 1). Voir `02-HI-GTS/GHI-FILTER-CONTRACT-2026-12-23.md`.

- **Implémenté et testé (Node VM sans DOM)** : `src/v3/ghi-filter.js` (`GTS3.createGhiFilter`) avec configuration, cache de
  progression, faute et destruction par instance ; aucune mutation de `tickEvents` ni d'état global dans ce fichier.
- **Implémenté et testé** : le cache de progression de `ghi-core.js` accepte une `Map` fournie par l'instance ; le cache
  historique reste le défaut. `ghi-filter.js` est intégré dans `build.js` et `tests/v3/load.js` avant `ghi-adapter.js`.
- **Implémenté et testé** : `ghi-adapter.js` délègue à une instance et conserve l'API historique `GTS3.ghi` + une unique
  passerelle de compatibilité sur `tickEvents`. `tests/v3/test-ghi-contract.js` couvre l'isolation, les caches, les pannes,
  la whitelist `note`/`prev`, l'identité OFF et l'intégration au pipeline. `tests/ghi/test-ghi.js` (67 assertions) passe
  depuis n'importe quel répertoire courant.
- **Toujours non fait** : migration des consommateurs live/export vers `GTS3.events` ; suppression du patch global de
  `tickEvents` (la passerelle de compatibilité le conserve pour l'existant) ; snapshot/gel profond et rollback du pipeline ;
  build séparé sans GHI ; benchmarks ; validation navigateur dédiée à la fabrique ; écoute, Live 12 et matériel réel.
