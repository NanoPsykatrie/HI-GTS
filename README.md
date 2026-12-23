# HI-GTS — dépôt de travail et archives

Ce dépôt rassemble les sources, prototypes, audits, rapports, presets et exports produits au fil du développement de GTS / HI-GTS et de ses différents assistants IA.

## Point de départ

**Le dépôt n'est pas encore un monorepo propre ni une version de production.** Plusieurs branches de développement coexistent. Les fichiers de documentation contiennent parfois des affirmations de tests qui doivent être reproduites avant d'être considérées comme validées.

### Carte des contenus

| Chemin | Contenu | Statut prudent |
|---|---|---|
| `GTS psykatrie groove lab/higts-v3.1.0-dev.1-ghi/` | Paquet HI-GTS dev.1 avec GHI, sources, tests, exemples et HTML | Snapshot de référence HI-GTS à auditer ; ne pas supposer que tous les tests documentés sont rejoués ici |
| `GTS psykatrie groove lab/psykatrie-groove-lab-v3.0.0-dev.2-synth-exp/` | Base GTS V3 dev.2 + expérimentation synth5 | Branche expérimentale distincte ; utile pour DSP et architecture, ne pas confondre avec le paquet gelé/audité |
| `GTS psykatrie groove lab/psykatrie-groove-lab-v3.0.0-dev.3/` | Itération V3 dev.3 | Snapshot historique ; conserver pour comparaison |
| `GTS psykatrie groove lab/higts-v3.1.0-dev.0-ghi/` | HI-GTS dev.0 avec GHI | Snapshot historique antérieur à dev.1 |
| `GTS psykatrie groove lab/hi-gts-passport/` | Tentative de modularisation OpenCode : moteur, GHI, synthèse et UI séparés | Prototype de migration incomplet ; ne pas utiliser comme build de production sans correction et tests |
| `GTS psykatrie groove lab/GTS-GHI-geometrie-harmonique.html` | Banc autonome d'expérimentation GHI | Référence expérimentale GHI |
| `presets GTS3 dev3/` | Preset(s) GTS3 | Données utilisateur/projet à préserver |

## Règles de conservation

1. **Ne pas supprimer les snapshots de versions** tant que leurs différences fonctionnelles et leurs tests n'ont pas été comparés.
2. Les copies binaires identiques entre dev.0, dev.1, dev.2 et dev.3 sont souvent intentionnelles : elles rendent chaque paquet autonome et reproductible. Un SHA identique ne suffit donc pas à justifier leur suppression.
3. Garder les fichiers MIDI, JSON, WAV, rendus de référence, tests, manifests, rapports d'audit et documents de validation matérielle.
4. Distinguer systématiquement : **implémenté**, **testé automatiquement**, **simulé**, **écouté**, **validé sur matériel**, **proposé**.
5. Le dossier `hi-gts-passport/` est une migration exploratoire, pas la preuve que l'architecture modulaire est déjà fonctionnelle.

## Ordre de lecture conseillé

1. Le README et le guide auditeur du snapshot concerné.
2. Le document de limites / non-testé.
3. Les rapports de tests et manifests de hashes.
4. Le code source et le script de build.
5. Les prototypes et propositions d'architecture, en les traitant comme des propositions tant qu'ils ne sont pas implémentés.

## État du nettoyage

- [x] Sauvegarde de l'état initial créée sur la branche `backup/pre-cleanup-2026-12-23`.
- [x] Index de navigation ajouté à la racine.
- [ ] Audit des différences entre snapshots et sélection d'une base de développement active.
- [ ] Vérification des archives ZIP et de leur contenu avant toute suppression.
- [ ] Déduplication ciblée des seuls fichiers réellement redondants et non nécessaires à l'autonomie des paquets.
- [ ] Mise en place d'une structure de travail claire séparée des archives historiques.

Aucune version historique ni aucun export n'est supprimé dans cette première passe. C'est volontaire : les paquets sont imbriqués et plusieurs sont des livrables autonomes ; supprimer des fichiers uniquement parce que leur hash est identique pourrait casser leur reproductibilité.
