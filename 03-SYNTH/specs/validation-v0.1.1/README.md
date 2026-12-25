# Validation musicale de la spécification Bass Engines & Style Engines V0.1.1

**Statut : premier bilan (rapport de validation). La spécification n'est PAS modifiée.**
Documents historiques conservés intacts : `../BASS-ENGINES-AND-STYLE-ENGINES-SPEC-V0.md`, `…-V0.1.md`, `…-V0.1.1.md`.
Référence validée : PR #15, branche `docs/bass-engines-style-spec-2026-12-24`, SHA `187459a5e37ab2d2d7b119a1740cf3436946e261` (PR toujours ouverte et en draft).

## Contenu

| Fichier | Livrable demandé |
|---|---|
| [`01-ANALYSE-PAR-STYLE.md`](01-ANALYSE-PAR-STYLE.md) | 1. Analyse par style (Mental Tribe, Acidcore, Psytrance générique, Full-On, Progressive Psytrance, Darkpsy, Forest + notes sur Hardtek / Acid techno / Progressive Trance / Psygressive) |
| [`02-RELATIONS-KICK-BASSE.md`](02-RELATIONS-KICK-BASSE.md) | 1 et 2. Relations kick/basse D01–D09, avec grilles et ticks |
| [`results/grids.md`](results/grids.md) + [`patterns/`](patterns/) | 2. Exemples rythmiques reproductibles (33 motifs : JSON + 41 fichiers MIDI) |
| [`03-COMPARAISON-DES-PROFILS.md`](03-COMPARAISON-DES-PROFILS.md) | 3. Comparaison des profils (mesures calculées) |
| [`04-LACUNES-V0.1.1.md`](04-LACUNES-V0.1.1.md) | 4. Incohérences et lacunes (G-01 … G-15) |
| [`05-PROPOSITIONS-DE-CORRECTION.md`](05-PROPOSITIONS-DE-CORRECTION.md) | 5. Propositions de correction, chacune justifiée (non appliquées) |
| [`06-DECISIONS-POUR-NANO.md`](06-DECISIONS-POUR-NANO.md) | 6. Décisions qui demandent ton écoute ou ton arbitrage, avec la liste des fichiers à écouter |
| [`tools/`](tools/) | Outils reproductibles (Python 3, bibliothèque standard uniquement) |
| [`results/`](results/) | `validate-output.txt` (sortie brute des tests), `metrics.json`, `comparison.md`, `grids.md` |

## Honnêteté : ce que cette validation est, et n'est pas

- **Aucune écoute, aucune analyse audio, aucun corpus de morceaux.** Je ne peux pas écouter. Il n'y a donc **aucune observation sonore** (`[S]` au sens « observation sonore ») et **aucune généralisation de corpus** (`[G]`) dans ce dossier.
- Tous les motifs MIDI sont des **propositions de conception `[N]` ou des hypothèses `[H]`**, pas des transcriptions de morceaux réels. Ils servent à **ton** écoute, qui est la seule validation musicale possible.
- Ce qui est **démontré** ici est de nature **logique et structurelle** : la spécification, appliquée à la lettre, produit-elle des événements cohérents (provenance, absence de récursion, absence de doublon, pas de chevauchement du kick) ? Distingue-t-elle les profils par autre chose que des valeurs de paramètres ? Se contredit-elle ?
- Les sources sont celles de la spec (S1–S21), **déjà consultées** ; je n'ai pas élargi le corpus de sources pour cette étape (voir « Sources » plus bas).

## Étiquettes de preuve (celles de la mission) et correspondance avec la V0.1.1

La V0.1.1 utilise d'autres sens pour les mêmes lettres (lacune **G-07**). Dans **tout ce dossier**, les étiquettes ont le sens de la mission :

| Étiquette | Sens utilisé ici |
|---|---|
| **[F]** | Fait documenté : énoncé par une source descriptive consultée (encyclopédique ou équivalente, S1–S5, S9, S10, S14, S20) |
| **[S]** | Énoncé par une source unique non encyclopédique (forum, blog, billet) **ou** observation sonore. *Aucune observation sonore n'a été faite.* |
| **[P]** | Pratique de production décrite par un praticien (tutoriels : S6, S15, S16, S17, S21) |
| **[G]** | Généralisation issue d'un corpus. **Non disponible ici** (pas de corpus). Employé uniquement pour dire « non établi » |
| **[H]** | Hypothèse (y compris ce que la V0.1.1 appelle `[G]`, « connaissance générale non sourcée ») |
| **[N]** | Proposition de conception |
| **[U]** | *(seul ajout)* Déclaration de Nano sur son identité artistique (ce que la V0.1.1 appelle `[N]` quand il s'agit de ta parole) |

Correspondance V0.1.1 → ce dossier : `[S Wikipedia/guides]` → [F] ; `[F forum]` → [S] ; `[P]` → [P] ; `[G]` → [H] ; `[N]` → [U] si c'est ta parole, [N] si c'est une proposition de conception ; `[H]` → [H] ; `[R]` (décision de relecture) → conservé tel quel comme annotation.

## Reproduire (depuis `tools/`)

```
python3 gen_patterns.py        # écrit ../patterns/*.json et *.mid (déterministe, graine 303)
python3 validate.py            # 32 contrôles ; code retour ≠ 0 si un contrôle échoue ; écrit results/metrics.json et comparison.md
python3 render_grids.py        # écrit results/grids.md
```

Python ≥ 3.8, aucune dépendance. Les deux motifs de même nom produisent des octets identiques d'une exécution à l'autre (contrôle « déterminisme »).

**Nature des outils.** `tools/relations_proto.py` n'est **pas** un moteur : c'est un prototype jetable qui applique **littéralement** la §5.4 et les règles R1–R7 pour voir si elles tiennent. Il ne touche ni CORE, ni les synthés, ni `workbench/`.

## Sources

Aucune nouvelle source n'a été ajoutée pour cette étape. Les affirmations documentaires s'appuient sur les sources S1–S21 déjà listées en §9 de la V0.1.1 (Wikipedia psytrance / acid techno / hardcore / free tekno, miroir Hardtek, Bonedo, tipworld, Psytrance Guide, 12edit, EDMProd, last.fm, PsyFYI, forums Psynews et KVR, DoubleBlind, MusicRadar ×3, Attack Magazine, Mixmag, Roland). **Limite connue** : ces sources ont été lues lors de la rédaction de la V0.1.1 ; je ne les ai pas relues ici, et je ne cite donc que ce que la V0.1.1 en rapporte. Une vérification indépendante des citations reste à faire.
