# HI-GTS — MIDI13 Preview P0 (essai interne)

## Identification
- Candidate runtime : PR #108, commit `d40d79ed5cb4f17f012e200cd26db2e3dd9085f7`.
- Validation candidate : PR #109 (SHA final à lire sur la PR et dans le paquet).
- Statut : preview expérimentale, non fusionnée, non promue.
- V2 reste le mode par défaut.

## Lancement
1. Extraire `HI-GTS-MIDI13-PREVIEW-P0.zip`.
2. Ouvrir un terminal dans le dossier extrait qui contient directement `index.html`.
3. Lancer `python -m http.server 8000`.
4. Ouvrir `http://localhost:8000/index.html?midi13Preview=1` dans Chromium/Chrome.
5. Le panneau « Essai MIDI13 · expérimental » doit apparaître.
6. Cliquer « Initialiser les 13 pistes », puis « Lecture » et « Stop ».
7. Sans le paramètre `?midi13Preview=1`, le panneau d'essai doit être absent et le comportement normal V2 conservé.

Le bouton Initialiser applique `GTS3.Midi13Project.apply()` dans `S.v3tracks`. Il régénère les patterns canoniques existants en conservant les identifiants et les choix MIDI/port présents. Ne pas utiliser cette commande sur un projet dont les patterns MIDI13 doivent être préservés sans sauvegarde préalable.

## Protocole humain (10 à 15 minutes)
- Vérifier le lancement, la lecture, Stop, puis reprise.
- Essayer successivement les styles Acid Techno (147 BPM), Hardtek (167 BPM), Mental/Tribe (163 BPM), Acidcore (155 BPM). Après changement de style, réinitialiser les 13 pistes.
- Pour chaque style, écouter au moins 60 secondes et noter stabilité, régularité, articulation, densité et éventuels clics/coupures.
- Vérifier que Stop coupe le son et que la reprise repart sans notes bloquées ni doublons.
- Vérifier dans l'interface existante que le mode V2 reste utilisable après avoir retiré le paramètre d'essai et rechargé la page.
- Vérifier la console navigateur : aucune exception JavaScript.
- Relever navigateur/OS, périphérique audio, fréquence d'échantillonnage, buffer si connu, latence ressentie et anomalies.

### Mute / Solo (diagnostic temporaire via console développeur)
Les contrôles Mute/Solo MIDI13 ne sont pas encore exposés dans l'interface. Pour un diagnostic non persistant, ouvrir DevTools > Console :
```js
// Mute Kick
S.v3tracks.find(t => t.roleId === 'kick').mixer.mute = true;
// Solo Acid 1 (les autres pistes sont alors filtrées par TrackModel)
S.v3tracks.forEach(t => { t.mixer.solo = t.roleId === 'acid_1'; });
// Réinitialiser Mute/Solo
S.v3tracks.forEach(t => { t.mixer.mute = false; t.mixer.solo = false; });
```
Stopper puis reprendre après chaque changement afin que le résultat soit facile à identifier.

## Classification des preuves
- **CI / Chromium headless** : preuve logicielle du chemin d'exécution uniquement.
- **Écoute navigateur** : preuve humaine subjective, à consigner séparément.
- **Audio mesuré** : non réalisé par ce paquet ; nécessite une capture/mesure audio dédiée.
- **MIDI matériel** : non validé. Le routage logiciel par piste existe (`midi.enabled` + port + canal, chemin dédié `i5Midi13Send`, sans repli sur les routes V2) et n'est testé qu'avec des ports factices.
- **Indépendance instrumentale** : non démontrée ; Acid 1/2 et Lead 1/2 utilisent encore un mapping provisoire vers les voix historiques.
- **Export SMF 13 pistes** : non disponible dans ce P0.
- **Sauvegarde/rechargement runtime** : données MIDI13 persistées à tester séparément ; reconstruction des destinations instrumentales non démontrée.

## Règles de sécurité
- Ne pas fusionner cette PR.
- Ne pas promouvoir le paquet en version stable.
- Initialiser est non destructif : une piste canonique existante garde phrase, paramètres, routage et identifiants ; seules les pistes absentes sont créées. La régénération passe par `Midi13Project.regenerateTrack(S, roleId, options)` (action explicite et ciblée, sans bouton dans ce P0).
- Les pistes MIDI13 n'émettent du MIDI que si `midi.enabled === true` et si le port nommé existe ; sinon aucun message n'est envoyé (jamais de repli sur le port V2 par défaut). Matériel non validé.
- V2 reste le comportement par défaut.
