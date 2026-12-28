# HI-GTS V3 — Charte produit : 13 générateurs de séquences musicales

**Statut :** spécification fonctionnelle prioritaire — à implémenter et valider.  
**Branche de travail :** `feat/v3-13-generative-sequencers-2026-12-28`  
**Principe non négociable :** HI-GTS génère la musique ; il ne demande pas à l'utilisateur de programmer manuellement 13 patterns.

## 1. Intention produit

La section **Séquences** est le centre créatif de HI-GTS. Elle doit proposer treize générateurs instrumentaux spécialisés, dans la continuité des générateurs historiques Kick, Clap, Hat, Perc, Acid et Lead.

Le résultat attendu est une matière musicale générée automatiquement, exploitable immédiatement, puis transformable par variations et évolutions. L'utilisateur ne doit pas devoir remplir lui-même des grilles vides pour obtenir une composition.

HI-GTS ne cherche pas à reproduire Ableton Live ni à devenir un séquenceur généraliste. Ableton et le matériel externe restent des destinations possibles pour les séquences générées.

## 2. Les treize générateurs

| Index | Partie | Génération attendue |
|---:|---|---|
| 1 | Kick | Patterns de kick avec placement, densité, accents, variations et logique de groove |
| 2 | Bass | Lignes de basse musicales, indépendantes du kick mais conscientes du groove |
| 3 | Snare | Patterns de snare avec backbeat, déplacements et variations |
| 4 | Clap | Patterns de clap adaptés au style et à la relation avec snare |
| 5 | Closed Hat | Motifs de charley fermé, densité, vélocités et micro-variations |
| 6 | Open Hat | Ouvertures/respirations rythmiques et articulation avec closed hat |
| 7 | Shaker | Motifs continus ou syncopés, accents et variations de vélocité |
| 8 | Cymbals | Placements et ponctuations de cymbales, crash/ride selon les capacités moteur |
| 9 | Percussion | Motifs de percussions variés ; les toms sont inclus dans cette famille, pas une piste dédiée |
| 10 | TB Acid 1 | Ligne TB-303 monophonique avec accents, slides, articulation et évolution mélodique |
| 11 | TB Acid 2 | Deuxième générateur Acid réellement indépendant du premier |
| 12 | Lead 1 | Séquences mélodiques/phrases, éventuellement polyphoniques selon le moteur Lead |
| 13 | Lead 2 | Deuxième générateur Lead indépendant, avec identité et phrase propres |

Les rôles Bass et Lead sont distincts. PolySynth est un instrument/famille distincte, pas un synonyme de Lead ; il n'est pas ajouté artificiellement à cette liste de 13 parties.

## 3. Contrat commun de chaque générateur

Chaque générateur doit :
- produire une séquence non vide et musicalement structurée à partir de paramètres/préréglages pertinents ;
- proposer un contrôle clair de génération/renouvellement ;
- offrir des variations et évolutions qui modifient la séquence de façon contrôlée, sans simple randomisation incohérente ;
- préserver une identité reconnaissable de l'instrument ;
- gérer longueur, densité/activité, intensité/dynamique et complexité selon les capacités du rôle ;
- être déterministe à seed et paramètres identiques, afin de permettre reproduction et tests ;
- exposer son état et ses paramètres dans les données projet ;
- permettre de conserver/verrouiller une partie pendant que les autres évoluent ;
- fonctionner indépendamment : générer/transformer une piste ne doit pas écraser les autres ;
- participer à des règles de cohérence globale (tempo, tonalité lorsque pertinente, style/énergie, densité, relations rythmiques) sans uniformiser toutes les pistes.

Les contrôles doivent être spécialisés : un générateur de Kick ne présente pas les mêmes paramètres musicaux qu'un Acid ou un Lead. Un simple habillage UI commun ne suffit pas à démontrer une spécialisation réelle.

## 4. Composition et interaction

- Génération individuelle de chaque partie.
- Génération coordonnée d'un ensemble de parties à partir d'un contexte musical partagé.
- Régénération/variation d'une seule partie sans détruire les autres.
- Évolution sur plusieurs cycles/mesures avec continuité et développement.
- Préservation/verrouillage des séquences jugées satisfaisantes.
- Deux Acid et deux Leads ont des états, seeds, paramètres et séquences indépendants.

## 5. MIDI et moteurs : fonctions en aval

Les adaptateurs MIDI live, l'export SMF, les moteurs audio et les routes matérielles consomment les événements produits par les générateurs. Ils ne constituent pas les générateurs et ne sont pas un substitut à la création musicale.

Mapping MIDI cible :
1 Kick, 2 Bass, 3 Snare, 4 Clap, 5 Closed Hat, 6 Open Hat, 7 Shaker, 8 Cymbals, 9 Percussion, 10 TB Acid 1, 11 TB Acid 2, 12 Lead 1, 13 Lead 2.

## 6. Non-objectifs explicites

- Ne pas créer un séquenceur vide où l'utilisateur doit programmer les pas.
- Ne pas présenter l'édition de notes, l'export MIDI ou le routage 13 canaux comme la livraison du produit.
- Ne pas remplacer Ableton Live.
- Ne pas confondre « 13 pistes présentes » avec « 13 générateurs fonctionnels ».
- Ne pas utiliser un générateur aléatoire générique identique pour les 13 rôles.
- Ne pas déclarer la qualité musicale validée par les seuls tests unitaires ou fake MIDI.

## 7. Critères d'acceptation avant un build de validation utilisateur

Pour chacune des 13 parties :
1. Génération automatique déclenchée depuis la section Séquences.
2. Séquence non vide et adaptée au rôle, démontrée par événements et écoute.
3. Variations/evolutions réellement opérantes et musicalement contrôlées.
4. Indépendance : les autres pistes ne sont pas modifiées par une opération locale.
5. Sauvegarde/rechargement sans perte de paramètres ni de séquence.
6. Événements routés vers le moteur/sortie MIDI attendus.

Pour l'ensemble :
- génération coordonnée cohérente ;
- verrouillage d'une partie pendant évolution des autres ;
- Dual Acid et Dual Lead indépendants ;
- CI complète et garde-fou V2.2 intact ;
- build standalone reproductible avec SHA commit + SHA-256 archive ;
- protocole de validation et limites de preuve explicites.

La validation doit distinguer : code présent, fonction appelée, test unitaire, intégration runtime, événements observés, rendu audio mesuré et écoute humaine. Aucun niveau ne doit être inféré du précédent.

## 8. Plan de réalisation obligatoire

1. Auditer les générateurs historiques et leur intégration dans la section Séquences : identifier ce qui existe réellement, les paramètres, algorithmes, UI, évolution et tests.
2. Établir une matrice des 13 rôles : réutilisation, adaptation requise, moteur/événements, tests et lacunes.
3. Construire un contrat de données minimal pour générateurs spécialisés et contexte de composition.
4. Implémenter les générateurs manquants en petits lots, sans régression V2.2.
5. Intégrer les 13 dans la section Séquences (pas dans un éditeur MIDI parallèle).
6. Ajouter les tests d'indépendance, déterminisme, persistance, évolution et génération non vide.
7. Produire un build de validation seulement lorsque les critères fonctionnels et les preuves minimales sont atteints.

## 9. Gouvernance

Travail sur branche dédiée et PR Draft. Pas de merge dans main, pas de promotion de baseline sans approbation explicite. Chaque livraison documente base SHA, HEAD SHA, fichiers, commandes, logs CI, artefact et SHA-256.