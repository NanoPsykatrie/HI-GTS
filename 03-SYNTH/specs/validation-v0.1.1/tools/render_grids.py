#!/usr/bin/env python3
"""Rend des grilles ASCII (16 pas / mesure) à partir des JSON de ../patterns -> ../results/grids.md. Stdlib seule.
Légende : K=kick, x=note, X=note accentuée, s=note avec glissé entrant, o=note dérivée par relation (origin=relation), ·=vide, ~=triolet/hors grille 16 (position en ticks listée)."""
import json, glob, os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); PAT = os.path.join(HERE, "..", "patterns"); OUT = os.path.join(HERE, "..", "results", "grids.md")
STEP = 120; BAR = 1920
def cell(es):
    if not es: return "·"
    e = es[0]
    if e["origin"] == "relation": return "o"
    if e.get("slideIn"): return "s"
    if e.get("accent"): return "X"
    return "x"
def main():
    lines = ["# Grilles rythmiques des motifs d'audition (généré par render_grids.py)", "",
             "1 caractère = une double croche (120 ticks, PPQ 480). Motifs de conception [N]/[H], pas des transcriptions. Positions hors grille (triolets) : liste en ticks.", ""]
    for f in sorted(glob.glob(os.path.join(PAT, "*.json"))):
        d = json.load(open(f)); ev = d["events"]; layers = sorted({e["layerId"] for e in ev})
        lines += [f"## {d['id']} — {d['title']}", f"Tempos d'audition : {d['bpm_audition']} BPM · {d['bars']} mesures · relations : " + (", ".join(f"{r['id']}:{r['type']}({r['kind']}{'' if r['enabled'] else ', OFF'})" for r in d['relations']) or "aucune"), "", "```"]
        nb = min(d["bars"], 4)
        for L in layers:
            row = []; off = []
            for b in range(nb):
                s = ""
                for st in range(16):
                    t = b * BAR + st * STEP; es = [e for e in ev if e["layerId"] == L and e["tick"] == t]; s += cell(es)
                    if st % 4 == 3: s += " "
                row.append(s)
                off += [e["tick"] - b * BAR for e in ev if e["layerId"] == L and b * BAR <= e["tick"] < (b + 1) * BAR and e["tick"] % STEP]
            lines.append(f"{L:5s}|" + "|".join(r.rstrip() for r in row) + "|" + (f"  hors-grille(ticks dans la mesure): {sorted(set(off))[:6]}" if off else ""))
        lines += ["```", ""]
    os.makedirs(os.path.dirname(OUT), exist_ok=True); open(OUT, "w").write("\n".join(lines)); print("écrit", OUT, len(lines), "lignes")
main()
