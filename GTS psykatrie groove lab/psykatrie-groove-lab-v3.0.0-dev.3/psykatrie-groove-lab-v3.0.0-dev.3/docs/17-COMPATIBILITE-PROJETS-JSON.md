# Compatibilité des projets (JSON) — v2.1 → v2.2

**Principe : conserver le format n'est pas garantir l'acceptation de tous les anciens fichiers.** Le **format JSON est inchangé** (aucun champ ajouté ni retiré). Ce qui change en v2.2, c'est la **validation** à l'import et au démarrage : des fichiers acceptés par la v2.1 (parfois nocifs) peuvent être **corrigés** ou **refusés**.

## 1. Structure JSON d'un projet (inchangée ; vérifiée sur `examples/*/projet.json`)
Racine : `v` (1 ou 2), `style`, `bpm`, `swing`, `root` (0–11), `scale`, `seed`, `gen`, `tracks[6]`, `evo{on,bars,amt,ret,layers}`, `char{stab,vari,cplx,chaos}`, `morph`, `A`, `B` (instantanés `{tracks:[{id,len,steps}]}` ou `null`).
Piste (ordre imposé kick, clap, hat, perc, acid, lead) : `id, name, type, ch, notes, len, vel, base (acid/lead), steps[len], dens, lock, mute, evo, evoEvery, core[], pc, cc[]`.
Pas : `{on, v, n, o, a, s, l, p}`.
Sauvegarde automatique : `localStorage` clé `pgl1` (JSON de l'état), 400 ms après chaque changement. Export manuel : « projet-psykatrie.json ». Historique d'annulation : en mémoire seulement (40 niveaux).

## 2. Nouvelles règles de validation (`sanitizeState`, src/engine.js)
Appliquées à l'import de fichier ET à la restauration `pgl1`. Elle travaille sur une **copie** (l'entrée n'est jamais modifiée), est **idempotente** et **sans effet sur un état valide** (71 états valides vérifiés, dont les 7 exemples).

## 3. Rejets de structures invalides (aucun chargement, état courant intact, message qui nomme le champ)
| Cas | Message (extrait) |
|---|---|
| racine non objet / JSON illisible | « objet attendu » / « fichier JSON illisible » |
| `v` ∉ {1,2} | champ « v » |
| `scale` / `style` inconnu (y compris noms hérités du prototype : `constructor`, `__proto__`, `toString`) | champ « scale » / « style » |
| `evo` non objet | champ « evo » |
| `tracks` absent ou ≠ 6 éléments ; piste non objet ; `id` hors ordre | champ « tracks » |
| `steps` non tableau ; `len` ∉ {4,6,8,10,12,14,16,20,24,32,48,64} ; `steps.length ≠ len` | piste X : « steps » / « len » |
| pas non objet (`null`, nombre, tableau) | piste X : pas N invalide |
| batterie : `notes` absent, vide, > 16 entrées ou hors 0–127 | piste X : « notes » |
**Nouveaux rejets par rapport à la v2.1** : `len` hors liste (la v2.1 acceptait par ex. 7 ou 0), `notes` de batterie absentes/invalides, pas non objet, gammes/styles hérités du prototype, `tracks` de mauvais types.

## 4. Corrections automatiques de valeurs (chargement accepté, **note visible**)
| Champ | Règle |
|---|---|
| `bpm` | borné 100–220 ; non numérique → bpm par défaut du style |
| `swing` | borné 50–75 ; non numérique → 54 |
| `seed` | entier 0–999 999 ; non numérique → 303 |
| `root` | entier 0–11 |
| `evo.bars` | ramené à une valeur du menu (1, 2, 4, 8, 16, 32, 64) ; `evo.amt` 0,05–0,60 ; `evo.ret` entier 0–64 ; champs manquants → défauts |
| `char.*` | 0–1 ; manquant → défaut (v1) |
| piste : `ch` 1–16, `vel` 1–127, `base` 0–127, `dens` 0–100, `pc` −1…127, `evoEvery` 0–64, `lock/mute/evo` 0/1 | bornage ou défaut |
| `core` / `cc` | indices hors piste / contrôleurs invalides retirés (8 CC maximum) |
| pas : `v` 1–127, `n` −24…24 (batterie : modulo le nombre de notes), `o` −2…2, `l` 1–8, `p` 1–100, `on/a/s` 0/1 ; champs manquants → défauts | bornage ou défaut |
| `A` / `B` | instantané invalide écarté, `morph` remis à 0 |
Ces corrections peuvent **modifier le son** d'un ancien fichier qui contenait des valeurs hors plage : elles sont signalées (« N correction(s) automatique(s) : … »).

## 5. Démarrage tolérant (localStorage)
`pgl1` illisible ou rejeté → copie brute dans `pgl1.corrupt` (jamais écrasée si elle existe : un message le dit), `pgl1` supprimé, démarrage sur un projet neuf avec message. Une exception pendant la construction de l'interface est traitée de même. `pgl1` corrigé → restauré avec note.

## 6. Migration v1 → v2 (`migrate`, inchangée)
Complète sans rien retirer : `S.v=2`, `char` par défaut, `evo.ret/layers` = 0, par piste `evo=1`, `evoEvery=0`, `core=[]`, `pc=-1`, `cc=[]`. En v2.2 `sanitizeState` accepte `v:1` et ses champs manquants (`char`, `evo.ret`, `evo.layers`, `evoEvery`…) sans note pour les champs facultatifs v1, puis `migrate` s'applique.

## 7. Ce qui n'a été testé que par simulation
- **Aucun vrai fichier v1 n'était disponible** : la rétro-compatibilité v1 est vérifiée sur un état v1 **simulé** (`v:1` sans les champs v2).
- Les 7 projets d'exemple et 71 états valides sont des états produits par le code lui-même.
- Aucun projet réel de l'utilisateur (sauvegardes historiques) n'a été rejoué : **à faire** avant de se fier à l'acceptation de ses anciens fichiers (importer chacun, lire la note, comparer).
- Tests : `tests/test-b4.js` (logique, 63 cas de fuzz), `tests/test-browser-b4.js` (navigateur, 35 assertions : import, démarrage, quarantaine).

## 8. Éléments susceptibles d'évoluer en V3 sans casser les projets V2
Hors décision. Contraintes : tout nouveau champ doit être facultatif et défaut-compatible ; `v` devra distinguer les formats ; `sanitizeState` et `migrate` sont les points d'extension ; la reproductibilité par seed (même seed + même moteur → mêmes patterns) est un acquis à préserver explicitement (le golden en est le garde-fou).
