# SYNTH-PROPOSITION — Moteur de synthèse sonore HI-GTS

**Version :** 1.0  
**Date :** 22 décembre 2026  
**Basé sur :** Proposition utilisateur "HI-GTS — Proposition d'intégration d'un moteur de synthèse sonore"

---

## 1. Objectif général

HI-GTS doit disposer de son propre moteur de synthèse sonore pour produire des sons de qualité professionnelle sans dépendre obligatoirement de synthétiseurs externes.

**Contraintes fondamentales :**
- Le moteur GHI et le moteur sonore restent **deux modules distincts** (ni ne dépend de l'autre)
- Le synthétiseur doit pouvoir fonctionner **sans le GHI**
- Le GHI doit rester utilisable avec des instruments externes (MIDI out)
- Architecture évolutive vers un plugin VST3/AU

---

## 2. Architecture du synthétiseur

### A. Oscillateurs (Étape 1)

| Spécification | Détail |
|---------------|--------|
| Polyphonie | 8 voix (préallouées, évolutives vers 16) |
| Oscillateurs par voix | 2 indépendants |
| Formes d'ondes | Sinus, Triangle, Saw, Square, Pulse |
| Wavetable | 1 oscillator wavetable, 16 tables prégénérées, interpolation fluide |
| Anti-aliasing | Bande limitée ou oversampling ×4 |
| Contrôle wavetable | Potentiomètre, enveloppe, LFO, modulation MIDI |

### B. Filtre (Étape 1)

| Spécification | Détail |
|---------------|--------|
| Type | Multimode par voix |
| Modes | Low-pass, High-pass, Band-pass |
| Pente | 12 dB/octave (SVF - State Variable Filter) |
| Paramètres | Cutoff, Résonance, Modulation du cutoff |
| Comportement | Musical, adapté aux basses, acid-lines, sons tekno agressifs |

### C. Enveloppes (Étape 1)

| Enveloppe | Rôle | Type |
|-----------|------|------|
| Amplitude | Contrôle du volume de chaque note | ADSR |
| Filtre | Modulation du cutoff | ADSR |
| Modulation | Assignable à différentes destinations | ADSR |

### D. LFO (Étape 1)

| Spécification | Détail |
|---------------|--------|
| Nombre | 2 LFO indépendants |
| Formes | Sinus, Triangle, Saw, Square, Random/Sample & Hold |
| Synchronisation | BPM du séquenceur ou du DAW |
| Destinations | Hauteur oscillateurs, position wavetable, cutoff, résonance, volume, panoramique |

### E. Matrice de modulation (Étape 2)

| Spécification | Détail |
|---------------|--------|
| Slots | 8 (évolutif vers 16) |
| Par slot | Source, Destination, Intensité |
| But | Sons vivants, évolutifs, complexes sans interface surchargée |

### F. Effets (Étape 3)

| Effet | Placement | Notes |
|-------|-----------|-------|
| Distortion / Saturation | Par partie instrumentale | |
| Chorus | Bus partagé | |
| Flanger / Phaser | Bus partagé | |
| Delay | Bus partagé | |
| Reverb | Bus partagé | |
| Automatisation | Tous les paramètres | |

---

## 3. Flux de données

```
GTS Séquenceur MIDI
     ↓
[Optionnel] GHI — Intelligence harmonique
     ↓
Génération ou transformation des événements MIDI
     ↓
Synth Engine — Gestion des voix et synthèse sonore
     ↓
Mixer / Effets (bus partagés)
     ↓
Sortie Audio
```

**Sources de notes possibles pour le Synth Engine :**
1. **Interne** : depuis `tickEvents` (séquenceur GTS)
2. **Externe** : depuis Web MIDI (DAW comme Ableton Live)
3. **Sélecteur UI** : choisir la source active

---

## 4. Deux parties instrumentales (Étape 5 — vision à long terme)

| Partie | Exemple d'utilisation |
|--------|----------------------|
| Partie A | Basse acid / bassline |
| Partie B | Lead / nappes / textures |

**Fonctionnalités prévues :**
- Superposition (Layer)
- Répartition clavier (Split)
- Deux patches indépendants
- Arpégiateur indépendant par partie

---

## 5. Exigences de performance (priorité absolue)

| Exigence | Détail |
|----------|--------|
| Traitement par blocs | Oui, pas échantillon par échantillon |
| Buffers préalloués | Oui, pas d'allocation dans la boucle audio |
| Pas d'allocation dans la boucle audio | Zéro création/destruction d'objets par note |
| Interpolation des paramètres | Pour éviter les clics |
| Gestion Note On/Note Off | Propre, avec release |
| Notes simultanées | Gérées correctement (polyphonie) |
| Contrôle CPU | Mesuré et optimisé |
| Indépendance UI | Le moteur DSP ne dépend pas de l'interface graphique |

---

## 6. Plan de développement par étapes

### Étape 1 — Synth Engine (priorité immédiate)

```
✅ 8 voix de polyphonie
✅ 2 oscillateurs par voix
✅ Formes d'onde classiques (Sin, Tri, Saw, Square, Pulse)
✅ Première bibliothèque Wavetable (16 tables)
✅ Filtre multimode SVF (LP, HP, BP, 12 dB/oct)
✅ 3 enveloppes ADSR (Amp, Filtre, Mod)
✅ 2 LFO (Sin, Tri, Saw, Square, S&H)
✅ Gestion des voix et des notes MIDI
🔲 AudioWorklet pour le traitement audio
🔲 Test sous Node.js (déterministité)
```

### Étape 2 — Modulation

```
🔲 Matrice de 8 slots
🔲 Modulation de la position Wavetable
🔲 Synchronisation BPM
🔲 Automatisation et MIDI CC
```

### Étape 3 — Effets

```
🔲 Distortion / Saturation
🔲 Chorus
🔲 Phaser
🔲 Delay (bus partagé)
🔲 Reverb (bus partagé)
```

### Étape 4 — Intégration GHI / GTS

```
🔲 Réception des événements du séquenceur
🔲 Compatibilité avec les transformations harmoniques
🔲 Réception MIDI externe (Web MIDI)
🔲 Fonctionnement indépendant du GHI
🔲 Sélecteur de source audio dans l'UI
```

### Étape 5 — Évolutions

```
🔲 Deux parties instrumentales (Layer / Split)
🔲 Deux arpégiateurs indépendants
🔲 Polyphonie 16 voix
🔲 Bibliothèque Wavetable enrichie (32+ tables)
```

---

## 7. Interface utilisateur (spécification)

### Sections visuelles indépendantes

| Section | Contrôles |
|---------|-----------|
| OSC 1 | Forme, octave, détune, volume, wavetable pos |
| OSC 2 | Forme, octave, détune, volume, wavetable pos |
| FILTER | Type (LP/BP/HP), Cutoff, Résonance, Envelope amount |
| ENVELOPES | Amp (A/D/S/R), Filtre (A/D/S/R), Mod (A/D/S/R) |
| LFO | 2× (Forme, Rate, Depth, Destination) |
| MODULATION | 8 slots (Source, Destination, Intensité) |
| EFFECTS | Distorsion, Chorus, Delay, Reverb (send/return) |
| MASTER | Volume, Limiter, VU-mètre |

### Fonctionnalités supplémentaires

- Sauvegarde des presets dans le projet JSON
- Chargement des presets
- Export/import des patches (.json)
- Automatisation de tous les paramètres
- Pilotage MIDI CC pour chaque paramètre

---

## 8. Intégration avec l'existant

### Fichiers concernés

| Fichier | Rôle dans l'intégration |
|---------|------------------------|
| `src/synth-engine.js` | Nouveau moteur (à créer) |
| `src/index.html` | UI : panneau Synth, sélecteur de source audio |
| `src/styles.css` | Styles du panneau Synth |
| `src/engine.js` | GTS V2 : inchangé (source d'événements MIDI) |
| `src/ghi-core.js` | GHI : inchangé (indépendant du synth) |

### Point d'intégration

Le synth engine reçoit des événements via une fonction `noteOn(note, vel, channel)` et `noteOff(note, channel)` qui peuvent être appelées :
- Depuis `tickEvents` (séquenceur interne)
- Depuis Web MIDI (entrée externe)

Le GHI transforme les hauteurs **avant** qu'elles n'atteignent le synth, mais le synth peut aussi recevoir des notes brutes sans passer par le GHI.

---

## 9. Ce qui N'est PAS dans la première version

- ❌ WebAssembly (garder pour plus tard si nécessaire)
- ❌ Plugin VST3/AU natif (voir architecture séparée)
- ❌ 16 voix de polyphonie (commencer à 8)
- ❌ 32+ tables wavetable (commencer à 16)
- ❌ Matrice 16 slots (commencer à 8)
- ❌ Deux parties instrumentales (Étape 5)

---

## 10. Critères de validation (Étape 1)

- [ ] 8 voix polyphoniques fonctionnent sans craquements
- [ ] Chaque forme d'onde produit un son distinct et correct
- [ ] Le filtre SVF réagit musicalement au cutoff/résonance
- [ ] Les 3 enveloppes ADSR modifient correctement le son
- [ ] Les 2 LFO modulent les destinations prévues
- [ ] Le wavetable interpolation ne produit pas d'artefacts audibles
- [ ] Le synth fonctionne sous Node.js (test déterministique)
- [ ] Le synth fonctionne dans l'AudioWorklet du navigateur
- [ ] Note On/Note Off gèrent correctement le release
- [ ] Aucune allocation mémoire dans la boucle audio (mesurable)
