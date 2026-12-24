# HI-GTS — sélection des références techniques et plan d'utilisation V1

**Date : 2026-12-24**  
**Statut : guide opérationnel de sélection — à valider avant toute intégration tierce.**  
**But :** réduire l'étude publique des projets audio/DSP à un petit ensemble de références, de prototypes et de décisions utilisables pour HI-GTS.

## 1. Principe directeur

Nous ne voulons ni réécrire tous les algorithmes connus, ni importer une application entière. Nous voulons :
1. conserver l'architecture propre HI-GTS (CORE / GHI / SYNTH / MIXER / PLUGIN) ;
2. étudier les projets reconnus là où ils ont déjà résolu des problèmes difficiles ;
3. réutiliser seulement les composants dont la qualité, la compatibilité, la licence et le coût CPU sont validés ;
4. écrire nos propres moteurs et comportements lorsque cela protège notre identité et notre architecture.

**Règle de sélection :** une référence peut être excellente à étudier sans être intégrable juridiquement ou techniquement. Ne pas confondre popularité GitHub, maturité du projet et validation sonore d'un composant précis.

## 2. Shortlist opérationnelle

| Domaine HI-GTS | Référence principale | Usage concret | Décision initiale |
|---|---|---|---|
| Moteurs BASS / LEAD / POLY SYNTH | **Surge XT** | Benchmark oscillateurs, filtres, polyphonie, voix/scène, modulation et effets | Étudier et comparer ; GPL, donc pas de copie dans le cœur avant décision de licence |
| Moteurs de percussions | **Geonkick** | Modèle multi-couches, oscillateurs, bruit, samples, FM, enveloppes, filtres, choke, sorties | Étudier la structure ; GPL, ne pas intégrer directement sans compatibilité |
| Briques DSP réutilisables | **DaisySP** | Oscillateurs, enveloppes, filtres, kick/snare/hat, basses, FM, résonateurs et effets | Candidat de réutilisation ciblée sous MIT, après contrôle fichier/dépendances et tests |
| Machines spécialisées / modèles physiques | **Mutable Instruments Plaits / Rings / Elements** | Macro-oscillateurs, résonateurs, synthèse modale et variantes de timbre | Étudier les algorithmes ; contrôler la licence de chaque module |
| Lecture de samples | **sfizz** | Support SFZ, multi-échantillons, mappings note/vélocité | Candidat de composant sous BSD-2-Clause ; prototype isolé avant adoption |
| DSP multi-cible Web/native | **Faust / faustwasm** | Prototyper filtres, oscillateurs, enveloppes et effets une fois, comparer WASM et C++ | Candidat prioritaire pour prototype ; mesurer par backend |
| Utilitaires audio | **Signalsmith DSP / Basics** | Interpolation, délais, enveloppes, FFT, chorus, limiter, reverb | Candidat MIT par composant, tests et attribution requis |
| Filtres et non-linéarités | **RBJ Cookbook + banc de filtres** ; ChowDSP en comparaison | EQ biquad, SVF, ladder, résonance, ADAA, oversampling et anti-aliasing | Implémenter nos propres filtres de base à partir de références ; ChowDSP/SST en benchmark ou audit licence |
| Modulation | **Surge XT + CLAP** | Sources par voix/scène, valeur de base distincte des offsets temporaires, modulation par note | Développer notre propre Mod Engine ; prendre CLAP comme contrat d'interopérabilité futur |
| Kits et format sample | **Hydrogen / Drumlabooh** | Organisation des kits, mappings, layers, velocity, choke et import | Étudier le modèle ; envisager import SFZ en premier, formats supplémentaires plus tard |
| Console et routage | **Ardour** puis Tracktion Engine / Zrythm | Bus, VCA, aux sends, returns, sidechains, inserts, patchbay | Implémenter une console HI-GTS à nous ; utiliser les DAW comme références de comportement |
| Plugin natif | **CLAP + VST3**, évaluer iPlug2 contre DPF | Paramètres, automation, notes, expression, packaging VST3/CLAP/standalone | Ne pas choisir le framework avant un prototype minimum et un audit licence |
| Intelligence de patterns | **TidalCycles / SuperCollider Patterns / Orca** | Composition de patterns, transformations, cycles, événements | Étudier les concepts ; pas de remplacement du CORE |
| Vue groovebox globale | **Zynthian**, puis ZicBox et SLOOP/ORBIT | Workflow multi-moteurs, performance, vues instruments/drums/mixer | Référence UX/architecture seulement ; ne pas adopter leur runtime |

## 3. Ce que nous devrions réellement construire nous-mêmes

### 3.1 Registre de moteurs et de Machines
Un registre HI-GTS déclare pour chaque moteur :
- ID stable, nom interne, version et provenance ;
- familles compatibles (Kick, Snare, Hat, Cymbal, Tom, Bell, Bass, Lead, Poly, etc.) ;
- nombre/type de sources audio ;
- paramètres, plages, unités et valeurs par défaut ;
- enveloppes, modulation et sorties prises en charge ;
- coût CPU approximatif et limites ;
- licence et attribution si le code est tiers ;
- statut distinct : conçu / implémenté / testé / mesuré / écouté / validé matériel.

L'interface ne propose que les Machines compatibles avec l'instrument/instance sélectionné.

### 3.2 Paramètres et Mod Engine communs
Chaque instance conserve sa valeur de base. Le moteur de modulation calcule séparément :
- valeur de preset/base ;
- automation écrite ;
- modulation temporaire ;
- valeur effective appliquée au DSP.

Sources initiales : vélocité, gate, enveloppes, LFO, random/S&H, key tracking, CC, pitch bend, macros et événements d'automation. Les sources par note et par piste/scène doivent rester distinctes.

### 3.3 Modèle audio et console
Un objet Track/Instance ne doit pas être confondu avec la famille d'instrument. Un modèle de mixage dynamique gère :
- pistes et channel strips ;
- groupes/subgroups ;
- bus et VCA distincts ;
- sends/returns pré/post-fader ;
- inserts ;
- sidechain ;
- master et sorties ;
- matrice de routage audio séparée de la Mod Matrix.

### 3.4 Banc de qualité sonore
Tous les candidats et moteurs HI-GTS doivent être évalués avec les mêmes conditions :
- sample rate, block size, version et paramètres consignés ;
- rendu offline déterministe ;
- tests pitch/accordage, enveloppes, transitoires ;
- réponse filtre, résonance, stabilité, modulation ;
- aliasing, DC, clipping, oversampling/ADAA ;
- coût CPU/mémoire et latence ;
- A/B à niveau perçu comparable ;
- écoute de la voix seule puis dans un mix.

Un test mathématique n'est pas une écoute. Une écoute n'est pas un test DAW/hardware. Les rapports doivent conserver ces catégories séparées.

## 4. Ordre de travail recommandé

### R0 — Droits et provenance (bloquant avant intégration)
- Décider et publier la licence de HI-GTS.
- Clarifier les droits sur les contributions existantes/futures.
- Ajouter THIRD-PARTY-NOTICES et un inventaire de licences.
- Vérifier le code, les sous-modules, les presets, samples et wavetables séparément.
- Ne pas intégrer une dépendance GPL avant décision de compatibilité.

À la date de cette étude, les chemins habituels LICENSE, LICENSE.md, LICENSE.txt et COPYING à la racine de main renvoyaient 404. La licence globale n'est donc pas établie par ces fichiers.

### R1 — Préserver et écouter GTS Synth dev.3
- Réintégrer la base modulaire sans écraser Simple V2.
- Préserver skins, presets, MIDI, FX existants.
- Établir des rendus et une écoute de référence avant de modifier le DSP.

### R2 — Prototypes isolés
1. Geonkick/DaisySP comme modèles de DrumVoice et de couches.
2. Surge/Plaits comme benchmarks de BASS, LEAD, POLY et modulation.
3. Faust comme banc de prototypes partagés Web/native.
4. sfizz pour le prototype de lecture SFZ.
5. Signalsmith pour quelques utilitaires/FX.
6. RBJ + filtres tests pour l'EQ et les filtres de base.

Chaque prototype est indépendant du CORE/GHI, avec tests et licence consignés.

### R3 — Intégration par sélection
Pour chaque brique, comparer :
- besoin produit satisfait ;
- qualité sonore et écoute ;
- coût CPU/latence ;
- maturité et maintenance ;
- API et dépendances ;
- compatibilité de licence ;
- coût d'entretien à long terme.

Intégrer uniquement si le gain est démontré. Sinon, garder la référence comme benchmark et écrire notre propre version.

### R4 — Console et plugin
- Console HI-GTS dynamique et graph-based.
- Routing audio et Mod Matrix distincts.
- CLAP/VST3 comme formats cibles à tester.
- Évaluer iPlug2 et DPF par un petit plugin expérimental.
- Choisir une architecture DSP qui permet Web/standalone/plugin sans dépendre de l'UI.

## 5. Garde-fous produit

- Au moins huit rôles instrumentaux ; aucune limite architecturale de huit pistes.
- Pistes/instances duplicables et indépendantes.
- Drumkit hybride : le moteur est sélectionné par voix, jamais imposé à tout le kit.
- Le profil sonore ne modifie aucun pattern, groove, style ou arrangement.
- BASS, BASSLINE, ACID, POLY SYNTH et LEAD sont des concepts distincts.
- Chaque voix n'expose que les paramètres qu'elle implémente réellement.
- La modulation ne remplace jamais l'automation ni les valeurs de preset.
- Le mixer ne modifie pas les décisions musicales du CORE/GHI.
- Aucun composant tiers ne rentre dans une branche runtime avant licence, provenance, tests et autorisation.
- Aucun son n'est déclaré validé sans écoute réelle.

## 6. Références détaillées

Pour le catalogue complet, les URLs, descriptions et limites de chaque projet, voir :
- PUBLIC-AUDIO-DSP-PROJECTS-REFERENCE-SURVEY-V0.md

Pour les spécifications HI-GTS déjà retenues :
- GTS-DRUMKIT-ENGINE-ARCHITECTURE-V0.md
- GTS-TONAL-SYNTH-ENGINE-ARCHITECTURE-V0.md
- GTS-SYNTH-MODULATION-AND-DAW-INSTRUMENT-V1.md
- GTS-MIXER-ROUTING-FX-MASTER-ARCHITECTURE-V0.md

**Conclusion opérationnelle :** garder Surge XT et Geonkick comme références fonctionnelles majeures, DaisySP/Plaits comme sources de briques spécialisées à auditer, Faust comme candidat de prototypage DSP multi-cible, sfizz/Signalsmith comme candidats ciblés, Ardour comme référence de console et CLAP/VST3 comme contrats plugin. Le reste reste une bibliothèque d'idées et de comparaison, pas une liste de dépendances.
