# HI-GTS — Dossier de passation pour ChatGPT

**Projet :** HI-GTS (Harmonic Intelligent Generative Tekno Sequencer)  
**Sous-projet :** Psykatrie Groove Lab  
**Version :** 3.1.0-dev.1-ghi  
**Statut :** En développement actif  
**Auteur initial :** Claude (Anthropic) / Dr. Nano  
**Date :** 22 décembre 2026

---

## 1. Présentation du projet

HI-GTS est une application musicale basée sur navigateur (HTML/CSS/JS pur, un seul fichier autonome) qui génère des motifs de musique électronique (tekno, acid, psytrance, psytek, acidcore, tribe, hardtek). Elle combine :

- Un **séquenceur polymétrique** (6 pistes avec longueurs indépendantes)
- Des **générateurs de style** dédiés (avec moteurs spécifiques par style)
- Une **intelligence harmonique géométrique (GHI)** qui re-harmonise les lignes Acid et Lead via Tonnetz, transformations P/L/R (Riemann), et 4 comportements (STABLE, TENSION, TRANSFORM, EXPLORE)
- Un **mode V3** de composition coordonnée (grammaires, relations entre rôles KICK/CLAP/HAT, DNA)
- Une **section audio** avec synthèse Web Audio (Open303-like, batterie, leads)
- Un **mixer par piste** avec VU-mètres, filtres Lead, LFO, détune
- Export MIDI (.zip), export audio WAV hors-ligne, export clip Ableton Live, export vers matériel
- Sortie MIDI live via Web MIDI API (nécessite HTTPS)

**Fichier maître :** `src/index.html` (tout embarqué : moteur, UI, DSP, export)

---

## 2. Structure du dossier

```
hi-gts-passport/
├── README.md                 # Ce fichier : guide pour ChatGPT
├── ARCHITECTURE.md           # Architecture technique détaillée
├── ETAT-DES-LIEUX.md         # Ce qui fonctionne, bugs, TODO, corrections apportées
├── SYNTH-PROPOSITION.md      # Spécification complète du moteur de synthèse sonore (Étape 1-5)
├── src/
│   └── index.html            # Fichier principal HI-GTS (tout embarqué)
├── docs/
│   ├── bpm-corrections.md    # Corrections BPM appliquées
│   └── styles-nouveaux.md    # Nouveaux styles (psytrance, psytek)
└── tests/
    └── (vide pour l'instant)
```

---

## 3. Ce qui a déjà été fait (état actuel)

### ✅ Implémenté et fonctionnel

| Domaine | Détails |
|---------|---------|
| **Séquenceur** | 6 pistes (KICK, CLAP, HAT, PERC, ACID, LEAD), longueurs indépendantes (polymétrie), grid clicable, accents, slides, verrouillage (LOCK), mute |
| **Génération** | 6 styles : Acid Tekno, Hardtek, Tribe, Acidcore, Psytrance, Psytek. Moteurs dédiés pour acidcore, tribe, psytrance, psytek. |
| **Gammes** | 19 gammes dont Phrygien, Mineur, Phrygien dominant, Mineur harmonique, Pentatonique, Locrien, Chromatique, Acidcore, Dorien, Lydien, Mixolydien, Mineur mélodique, Gitan, Blues, Japonais In, Arabien, Persan, Byzantin, Égyptien |
| **Édition** | Mutation, morph A ⇄ B, évolution automatique (couches qui entrent/sortent, retour au pattern initial), undo/redo (40 niveaux), seed |
| **GHI** | Re-harmonisation Acid/Lead via Tonnetz, P/L/R, 4 comportements, notes forcées par pas, isolation de panne (ne peut pas casser GTS), réglages sauvegardés dans le projet (`v3ghi`) |
| **Mode V3** | Grammaires Hardtek, Psytrance, Psytek, DNA (énergie, syncope, remplissage), relations entre rôles, Recomposer / Recoordonner / Comparer V2/V3 |
| **Audio** | Synthèse Web Audio : Acid 303-like, batterie (kick, clap, hat, perc), 3 Leads (Supersaw, Hoover, Pluck psy), filtres, delay, compresseur, mixer par piste avec gain, VU-mètres individuels + maître, LFO Lead, filtre Lead (LP/BP/HP), détune |
| **Export** | MIDI .zip (un par piste + multipiste), WAV hors-ligne, clip Ableton Live, export matériel (presets TR-808/909, Sub 37, Minilogue, MicroFreak) |
| **MIDI** | Sortie MIDI live (Web MIDI), Program Change, CC configurables, routage multi-ports, horloge maître/esclave |
| **UI** | Skins par style (6 thèmes de couleurs), thème clair/sombre, playhead animé, section GHI en haut de page, responsive partiel |
| **Qualité** | Tests : v2-intact 11/11, v3-unit 126/126, ghi 68/68, contre-audit 12/12 conformes, synth5-core 40/40, synth5-ui 25/25, navigateur 22/22 |

### 🔴 À corriger en priorité

| # | Problème | Gravité |
|---|----------|---------|
| 1 | Le fichier HTML est un monolithe de ~266 Ko, difficile à maintenir | Élevée |
| 2 | Encodage du fichier HTML à vérifier (problèmes de caractères spéciaux détectés) | Élevée |
| 3 | Le script `SKIN_MAP` se retrouve après `</html>` au lieu d'être dans `<body>` (à déplacer) | Moyenne |
| 4 | Qualité musicale des synthés internes jamais écoutée par le développeur | Moyenne |
| 5 | Safari / Firefox / iOS non testés (secours ScriptProcessor prévu mais non vérifié) | Moyenne |

---

## 4. Ce que ChatGPT doit faire (priorités)

### Priorité 1 — Nettoyage et stabilisation (immédiat)

1. **Corriger l'encodage du fichier HTML** : s'assurer qu'il est en UTF-8 sans BOM, sans caractères spéciaux corrompus
2. **Déplacer le script `SKIN_MAP`** à l'intérieur de `<body>` (avant `</body>`)
3. **Séparer le monolithe** : extraire le CSS dans `src/styles.css`, le JS moteur dans `src/engine.js`, le DSP dans `src/synth-engine.js`, l'UI dans `src/ui.js`
4. **Créer un `package.json`** et un script de build simple (concaténation des fichiers pour produire le HTML monolithe distribuable)

### Priorité 2 — Moteur de synthèse sonore (Étape 1 de la proposition)

Implémenter `src/synth-engine.js` basé sur `SYNTH-PROPOSITION.md` :

- 8 voix de polyphonie (préallouées, pas d'allocation dans la boucle audio)
- 2 oscillateurs par voix (Sinus, Triangle, Saw, Square, Pulse)
- Bibliothèque wavetable de 16 tables
- Filtre multimode SVF par voix (LP, HP, BP, 12 dB/oct)
- 3 enveloppes ADSR (Amplitude, Filtre, Modulation)
- 2 LFO (Sin, Triangle, Saw, Square, S&H)
- Gestion Note On/Note Off, Pitch Bend, CC
- AudioWorklet pour le traitement audio (thread séparé)
- Pas de dépendance au GHI (peut fonctionner seul)

### Priorité 3 — Intégration GHI ↔ Synth Engine

- Le GHI reste indépendant (ne connaît pas le synth)
- Le synth reçoit des événements MIDI (du séquenceur GTS ou d'un DAW externe)
- Sélecteur dans l'UI : source audio = Synth5 classique / Nouveau Synth Engine / MIDI externe

### Priorité 4 — Interface utilisateur

- Panneau Synth avec sections : OSC 1/2, FILTER, ENVELOPES, LFO, MODULATION, EFFECTS, MASTER
- Sauvegarde/chargement de presets dans le projet JSON
- Automatisation et MIDI CC pour tous les paramètres du synth

---

## 5. Contraintes importantes

- **Ne jamais modifier le moteur GHI** pour le rendre dépendant du synthétiseur
- **Le GHI doit rester utilisable avec des instruments externes** (MIDI out)
- **Le synthétiseur doit pouvoir fonctionner sans le GHI**
- **Le fichier V2 (`engine.js`, `styles.js`, `audio.js`) ne doit pas être modifié** (test `v2-intact` doit rester vert)
- **Le projet JSON doit rester compatible V2/V3** (export compatible V2 obligatoire)
- **Toutes les fonctions doivent rester pures** (même graine = même résultat, lecture = export)

---

## 6. Comment tester

1. Ouvrir `src/index.html` dans Chrome ou Edge (Web MIDI nécessite HTTPS)
2. Pour le MIDI Out : héberger sur Netlify Drop (HTTPS), brancher une interface MIDI
3. Tester les 6 styles, le mode V3, le GHI, le mixer, l'export WAV/MIDI
4. Ouvrir la console du navigateur pour vérifier qu'il n'y a pas d'erreurs JS

---

## 7. Liens et références

- Fichier principal : `C:\Users\User\OneDrive\GTS psykatrie groove lab\HIGTS-V3.1.0-dev.1-ghi.html`
- Contre-audit : `29-CONTRE-AUDIT-HIGTS.md`
- Rapport tests : `RAPPORT-TESTS-higts-dev1.txt`
- Architecture plugin : `27-ARCHITECTURE-PLUGIN-STANDALONE.md`
- Proposition synth : `SYNTH-PROPOSITION.md` (dans ce dossier)

---

## 8. Contact

**Décideur :** Dr. Nano  
**Objectif :** Faire de HI-GTS un instrument musical intelligent autonome, capable de générer des compositions cohérentes et de produire ses propres sons, avec une voie claire vers un plugin VST3/AU.
