# ÉTAT-DES-LIEUX — HI-GTS v3.1.0-dev.1-ghi

## 1. Corrections déjà appliquées (depuis dev.0)

| Correction | Détail | Statut |
|------------|--------|--------|
| BPM Acid Tekno | 160 → 135 | ✅ |
| BPM Acid Core | 190 → 167 | ✅ |
| BPM Psytek | 170 → 147 | ✅ |
| Nouveaux styles | Psytrance, Psytek (moteurs dédiés) | ✅ |
| Nouveaux styles V3 | Grammaires Psytrance, Psytek | ✅ |
| Plus de gammes | +11 gammes (Dorien, Lydien, Mixolydien, etc.) | ✅ |
| Bouton "Exporter l'audio" | WAV hors-ligne avec synth5 | ✅ |
| Filtres Lead | LP / BP / HP, LFO rate/depth, détune | ✅ |
| Mixer par piste | 6 curseurs de gain + VU-mètres individuels | ✅ |
| VU-mètre maître | Niveau global en temps réel | ✅ |
| Thème clair/sombre | Toggle ☀/☽, mémorisé localStorage | ✅ |
| GHI interactif | Note forcée par pas (acid/lead) | ✅ |
| V3 sélecteur de grammaire | Hardtek / Psytrance / Psytek | ✅ |
| Skins CSS | 6 thèmes de couleurs par style | ✅ |
| Playhead animé | Surlignement pulsé pendant la lecture | ✅ |
| Export Ableton Live | .mid + LIVE-README.txt | ✅ |
| Export matériel | .mid + HARDWARE-README.txt + HARDWARE-PRESETS.json | ✅ |

## 2. Tests (rapport dev.1)

| Suite | Résultat |
|-------|----------|
| v2-intact | 11/11 ✅ |
| v3-portabilite | 33/33 ✅ |
| v3-unit | 126/126 ✅ |
| v3-compat | 59/59 ✅ |
| v3-musical | 14/14 ✅ |
| v3-transport | 55/55 ✅ |
| v3-cc | 33/33 ✅ |
| v3-audit | 30/30 ✅ |
| v3-midi-limites | 25/25 ✅ |
| test-engine | 41/41 ✅ |
| test-v2 | 30/30 ✅ |
| test-v21 | 17/17 ✅ |
| test-golden | 3/3 ✅ |
| test-b1 | 7/7 ✅ |
| test-b4 | 6/6 ✅ |
| test-b2-unit | 11/11 ✅ |
| synth5-core | 40/40 ✅ |
| synth5-ui | 25/25 ✅ |
| ghi | 68/68 ✅ |
| validate-midi (4 styles) | OK ✅ |
| test-browser | 0 erreur JS ✅ |
| test-browser-v2 | 0 erreur JS ✅ |
| test-browser-b4 | 35/35 ✅ |
| test-browser-b3 | 27/27 ✅ |
| test-browser-b2 | 9/9 ✅ |
| v3-browser | 39/39 ✅ |
| test-browser-midi | 44/44 ✅ |
| test-c-harness | 19/19 ✅ |
| test-browser-synth5 | 19/19 ✅ |
| test-browser-higts | 22/22 ✅ |
| contre-audit-higts | 12/12 conformes, 0 écart ✅ |

## 3. Problèmes connus

| # | Problème | Gravité | Commentaire |
|---|----------|---------|-------------|
| 1 | Monolithe HTML ~266 Ko | Élevée | Difficile à maintenir, doit être séparé en modules |
| 2 | Encodage fichier | Élevée | Problèmes de caractères spéciaux détectés (UTF-16 LE vs UTF-8) |
| 3 | Script SKIN_MAP après </html> | Moyenne | Doit être déplacé dans <body> |
| 4 | Qualité musicale non écoutée | Moyenne | Les synthés n'ont jamais été écoutés par le développeur |
| 5 | Safari/Firefox/iOS non testés | Moyenne | Secours ScriptProcessor prévu mais non vérifié |
| 6 | MIDI Out nécessite HTTPS | Élevée | Web MIDI bloqué en file://, doit être hébergé en HTTPS |

## 4. TODO — Par ordre de priorité

### Immédiat (semaine 1)
- [ ] Corriger l'encodage du fichier HTML (UTF-8 sans BOM)
- [ ] Déplacer SKIN_MAP dans <body>
- [ ] Séparer le monolithe : CSS, JS moteur, DSP, UI en fichiers séparés
- [ ] Créer package.json + script de build

### Court terme (semaine 2-3)
- [ ] Implémenter Synth Engine Étape 1 (8 voix, 2 oscillateurs, filtre SVF, 3 enveloppes, 2 LFO)
- [ ] Tester le synth engine indépendamment (Node.js)
- [ ] Intégrer le synth engine dans l'UI (panneau Synth, sélecteur de source)

### Moyen terme (semaine 4-6)
- [ ] Matrice de modulation 8 slots (Étape 2)
- [ ] Effets : distorsion, chorus, phaser, delay, reverb (Étape 3)
- [ ] Intégration GHI ↔ Synth Engine (Étape 4)
- [ ] Test sur Safari/Firefox/iOS

### Long terme (mois 2+)
- [ ] Deux parties instrumentales (Layer/Split) (Étape 5)
- [ ] Portage C++ / JUCE pour VST3/AU (voir 27-ARCHITECTURE-PLUGIN-STANDALONE.md)
- [ ] Plugin de sonde JUCE pour Live 12 (P0)

## 5. Fichiers source d'origine (OneDrive)

| Fichier | Chemin | Rôle |
|---------|--------|------|
| HIGTS-V3.1.0-dev.1-ghi.html | `C:\Users\User\OneDrive\GTS psykatrie groove lab\` | Fichier principal (tout embarqué) |
| GTS-V3-dev3-index.html | même dossier | Version V2 antérieure |
| 27-ARCHITECTURE-PLUGIN-STANDALONE.md | même dossier | Plan VST3/standalone |
| 28-GHI-HIGTS.md | même dossier | Documentation GHI |
| 29-CONTRE-AUDIT-HIGTS.md | même dossier | Audit indépendant |
| RAPPORT-TESTS-higts-dev1.txt | même dossier | Rapport de tests complet |
| SYNTH-PROPOSITION.md | `hi-gts-passport/` | Spécification moteur de synthèse |
