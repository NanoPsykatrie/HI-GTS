# 06 — Règles explicites ou hasard ?

> **Version 1.** Ce document décrit la v1 ; les écarts de la v2 (moteurs Acidcore/Tribe, évolution pure, cycle, gates) sont dans `12-V2-CHANGEMENTS-ET-CALIBRAGE.md`.

Légende : **R** = règle déterministe (aucun tirage) · **P** = règle probabiliste *structurée* (le hasard est borné/pondéré par une règle musicale) · **H** = hasard quasi uniforme sans contrainte musicale · **∅** = non implémenté.

## 1. Tableau par fonctionnalité

| Fonction | Élément | Nature | Détail |
|---|---|---|---|
| Kick | temps forts (4/4 ou pas 0 et 8) | **R** | toujours présents à la génération (protégés en mutation < 65 %) |
| Kick | roulements / syncopes | **P** | probabilité fonction de la densité et de l'emplacement (`b==3`, `{3,6,7,10,11,14}`…) |
| Clap | backbeat pas 4 et 12 | **R** | idem, protégé |
| Clap | fills, ghost notes | **P** | emplacements restreints (dernier temps), probabilités `0,4·d`, `0,06·d` |
| Hat | hat ouvert sur contretemps de croche | **P** (92 %) | quasi fixe |
| Hat | 16es « off » | **P** | prob. = densité |
| Perc | nombre de frappes | **R** | `round(2 + d·n/2)` |
| Perc | répartition | **R** (quasi-euclidienne) | formule modulaire |
| Perc | rotation, voix, vélocité, probabilité de 70 % | **H** | tirages uniformes |
| Polymétrie | longueurs 12/16/20/32 | **R** | choisies par style |
| Acid | première note = tonique accentuée | **R** | |
| Acid | présence d'une note | **P** | prob. `d`, majorée sur les temps (`i%4==0` : ×1,25) |
| Acid | hauteur | **P** | marche aléatoire symétrique bornée −3..9, pondérée vers 0/±1 |
| Acid | octave | **H** pondéré | 12 % +1, 7 % −1 |
| Acid | accent, slide | **H** (prob. de style) | sans lien avec la place dans la phrase ni avec l'intervalle mélodique |
| Acid | répétition d'un motif court | **R** | motif de 4/8/16 pas recopié |
| Acid | variations de recopie | **P** | 10–16 % par pas, ±1/+2 degrés ou on/off |
| Acid | dernier pas (turnaround) | **P** | 50 % ; degré ∈ {0, 4, −3} |
| Acid | **tension / résolution, contour mélodique, cadence, intervalles « acid » caractéristiques** | **∅** | non modélisés |
| Lead | hauteurs | **H** pondéré | liste de 8 degrés d'accord, tirage indépendant |
| Lead | octave, longueur, accent | **H** | 40 % / `[1,2,2,3,4]` / 15 % |
| Gamme | choix par style | **R** | table `STYLES` |
| Harmonie | progression, accords, relations lead ↔ acid | **∅** | les deux lignes sont indépendantes (même gamme/tonique, rien d'autre) |
| Swing | décalage des 16es impairs | **R** | réglage |
| Seed | reproductibilité de la génération | **R** | Mulberry32 (sous réserve de verrous/longueurs/densités identiques) |
| Mutation | choix du pas touché | **H** | prob. `0,85·amt + 0,02` par pas |
| Mutation | type de changement | **P** | cascade de seuils |
| Mutation | protection kick/clap | **R** | si `amt < 0,65` |
| Évolution | déclenchement | **R** | toutes les N mesures |
| Évolution | contenu | **H** | = mutation ; non reproductible en live |
| Morph | tout | **R** | fonction pure de (A, B, seed, position) |
| Dérivation de B | contenu | **H** | = mutation |
| Locks | exclusion des pistes | **R** | |
| Export MIDI | tout (hors probabilités de pas et évolution) | **R** | déterministe ; probabilités/évolution seedées |

## 2. Synthèse honnête

**Ce qui relève de vraies règles musicales** : le squelette rythmique (kick 4/4 ou brisé, backbeat de clap, hat ouvert sur contretemps), le nombre de frappes de PERC et sa polymétrie, le choix des gammes par style, la première note acid accentuée, la structure « motif court recopié + variations », le turnaround, la protection du squelette en mutation, et le morph.

**Ce qui est essentiellement du hasard borné** : tout le détail de l'acid (hauteurs, octaves, accents, slides), le lead, la rotation et les voix de PERC, les vélocités, le choix des pas mutés, le contenu de l'évolution.

**Ce qui est absent** (et que le brief « moteurs par style » devrait traiter) : toute notion de phrase (début/milieu/fin, contour, répétition vs contraste), de tension harmonique, de relation entre lignes, de sections et de transitions, d'accentuation dépendante du contexte (p. ex. accent sur les sauts d'octave ou sur les notes après un silence), de groove propre à chaque genre.

**Conséquence pratique** : deux seeds différents donnent des phrases acid qui ont le même *caractère statistique* mais aucun contrôle de qualité musicale ; c'est la sélection par l'oreille, le LOCK et la mutation progressive qui font le travail créatif. Ceci est cohérent avec la devise de l'outil (« la machine propose, le musicien décide ») mais **n'est pas** un moteur stylistique.
