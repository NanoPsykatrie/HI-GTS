# HI-GTS — Passport pour ChatGPT

## ⚡ Vue rapide

| Élément | Détail |
|---------|--------|
| **Nom** | HI-GTS (Harmonic Intelligent Generative Tekno Sequencer) |
| **Version** | 3.1.0-dev.1-ghi |
| **Type** | Application musicale Web (HTML/CSS/JS pur) |
| **Fichier maître original** | `C:\Users\User\OneDrive\GTS psykatrie groove lab\HIGTS-V3.1.0-dev.1-ghi.html` |
| **Dossier de passation** | `hi-gts-passport/` |

---

## 📁 Contenu du dossier

```
hi-gts-passport/
├── README.md                      # Guide complet pour ChatGPT
├── ARCHITECTURE.md                # Architecture technique détaillée
├── ETAT-DES-LIEUX.md              # Ce qui fonctionne, bugs, TODO
├── SYNTH-PROPOSITION.md           # Spécification moteur de synthèse (Étape 1-5)
├── HI-GTS-PASSPORT-SUMMARY.md     # Ce fichier (aperçu rapide)
├── .gitignore
├── package.json                   # Métadonnées + scripts
├── build.js                       # Script de build (placeholder)
├── src/
│   ├── index.html                 # HTML modulaire (référence les modules JS)
│   ├── styles.css                 # CSS propre (skins, mixer, VU-mètres)
│   ├── engine.js                  # Moteur GTS V2 (générateurs, séquenceur, MIDI, export)
│   ├── ghi-core.js                # Noyau GHI pur (Tonnetz, P/L/R, resolve)
│   ├── synth-engine.js            # NOUVEAU : Moteur de synthèse (Étape 1)
│   └── ui.js                      # Interface utilisateur (structure de base)
└── tests/                         # (vide)
```

---

## 🎯 Ce que ChatGPT doit faire (priorités)

### 1. Corriger et stabiliser (immédiat)
- Corriger l'encodage du fichier HTML original (UTF-16 → UTF-8)
- Déplacer le script `SKIN_MAP` de après `</html>` vers `<body>`
- Séparer le monolithe en modules (déjà commencé dans ce dossier)

### 2. Moteur de synthèse sonore (Étape 1)
Le fichier `src/synth-engine.js` est créé avec :
- 8 voix de polyphonie
- 2 oscillateurs par voix (sine, triangle, saw, square, pulse)
- Filtre SVF multimode (LP, HP, BP)
- 3 enveloppes ADSR (amplitude, filtre, modulation)
- 2 LFO (sine, triangle, saw, square, random)
- Gestion Note On/Note Off, voice stealing
- Rendu par blocs (compatible AudioWorklet)

**À faire :** Tester sous Node.js, intégrer dans l'UI, connecter au séquenceur GTS.

### 3. Intégration GHI ↔ Synth
- Le GHI (`src/ghi-core.js`) est déjà séparé et pur
- Le synth doit recevoir des événements MIDI du séquenceur GTS OU d'un DAW externe
- Sélecteur de source audio dans l'UI

### 4. Interface utilisateur
- Panneau Synth (OSC 1/2, FILTER, ENVELOPES, LFO, MODULATION, EFFECTS, MASTER)
- Sauvegarde/chargement de presets dans le projet JSON
- Automatisation et MIDI CC

---

## 🔗 Fichiers importants (OneDrive)

| Fichier | Chemin |
|---------|--------|
| Fichier maître original | `C:\Users\User\OneDrive\GTS psykatrie groove lab\HIGTS-V3.1.0-dev.1-ghi.html` |
| Contre-audit | `... \29-CONTRE-AUDIT-HIGTS.md` |
| Rapport tests | `... \RAPPORT-TESTS-higts-dev1.txt` |
| Architecture plugin | `... \27-ARCHITECTURE-PLUGIN-STANDALONE.md` |

---

## 🧪 Comment tester

1. Ouvrir `hi-gts-passport/src/index.html` dans Chrome/Edge
2. Pour le MIDI Out : héberger sur Netlify Drop (HTTPS requis pour Web MIDI)
3. Ouvrir la console navigateur pour vérifier l'absence d'erreurs JS
4. Tester les 6 styles, le mode V3, le GHI, le mixer, l'export

---

## 📋 Règles d'or (à ne jamais violer)

1. **V2 intact** : `engine.js` ne doit pas casser le test `v2-intact` (11/11)
2. **Fonctions pures** : même graine = même résultat, lecture = export
3. **GHI indépendant** : ne connaît ni l'audio, ni le transport, ni le MIDI
4. **Synth indépendant** : fonctionne sans le GHI
5. **Compatibilité projet** : export V2/V3 must work both ways

---

## 💬 Comment m'aider

Dites-moi par quoi commencer :
1. "Nettoie le fichier HTML et sépare les modules"
2. "Implémente le Synth Engine Étape 1"
3. "Intègre le GHI avec le Synth"
4. "Crée l'interface du panneau Synth"
5. "Prépare le build pour VST3/JUCE"

Je suis prêt à exécuter dès que tu me donnes la priorité.
