# -*- coding: utf-8 -*-
'use strict';
"""Construit les annexes (YAML d'annotation, tableaux markdown/CSV) depuis les sorties JSON v3.
Aucune mesure n'est recalculée ici : script de mise en forme uniquement."""
import os, sys, json, csv
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from track_meta import TRACKS, LABELS

SRC = os.path.join(HERE, 'audio', 'analysis_v3')
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, 'annex_out')
os.makedirs(OUT, exist_ok=True)

rows = json.load(open(os.path.join(SRC, 'summary.json'), encoding='utf-8'))
by = {r['label']: r for r in rows}
win = json.load(open(os.path.join(SRC, 'window_analyses.json'), encoding='utf-8'))
man = json.load(open(os.path.join(HERE, 'audio', 'analysis_v2', 'manifest_probe.json'), encoding='utf-8'))


def rnd(x, n=4):
    if x is None: return None
    return round(float(x), n)

def yaml_scalar(x):
    if x is None: return 'null'
    if x is True: return 'true'
    if x is False: return 'false'
    if isinstance(x, (int, float)): return json.dumps(x)
    return json.dumps(str(x), ensure_ascii=False)

def yaml_dump(obj, indent=0):
    sp = ' ' * indent
    lines = []
    if isinstance(obj, dict):
        for k, v in obj.items():
            if isinstance(v, dict) and v:
                lines.append(f'{sp}{k}:')
                lines.append(yaml_dump(v, indent + 2))
            elif isinstance(v, list) and v and any(isinstance(i, (dict, list)) for i in v):
                lines.append(f'{sp}{k}:')
                lines.append(yaml_dump(v, indent + 2))
            else:
                lines.append(f'{sp}{k}: {inline(v)}')
    elif isinstance(obj, list):
        for item in obj:
            if isinstance(item, dict):
                sub = yaml_dump(item, indent + 2).split('\n')
                sub[0] = ' ' * indent + '- ' + sub[0].lstrip()
                lines.extend(sub)
            else:
                lines.append(f'{sp}- {inline(item)}')
    else:
        lines.append(sp + inline(obj))
    return '\n'.join(lines)

def inline(v):
    if isinstance(v, dict):
        return '{' + ', '.join(f'{k}: {inline(x)}' for k, x in v.items()) + '}'
    if isinstance(v, list):
        return '[' + ', '.join(inline(x) for x in v) + ']'
    return yaml_scalar(v)

# ---------- YAML annotations ----------
annotations = []
for label in LABELS:
    r = by[label]; m = man[label]; tm = TRACKS[label]
    s = r['band_energy_shares_median']; sr = r['band_energy_shares_range']; c = r['profile_contrast_median']; cr = r['profile_contrast_range']
    windows = [{'fraction': w['fraction'], 'start_s': w['start_s'], 'end_s': w['end_s']} for w in r['windows']]
    ann = {
        'track': {
            'id': label,
            'artist': tm['artist'], 'title': tm['title'], 'version': tm['version'], 'year': tm['year'],
            'style_label': tm['style_label'], 'style_tags': tm['style_tags'], 'style_label_source': tm['style_label_source'],
            'style_confidence': tm['style_confidence'], 'scene_region_period': tm['scene_region_period'],
            'source_url': tm['source_url'], 'license': tm['license'],
            'listened': False, 'listening_source': None,
            'audio_version': f"MP3 ; {m['size_bytes']} octets ; {m['duration_ffprobe_s']} s (ffprobe) ; débit {m['bit_rate']} bit/s ; flux : " + ', '.join(f"{st[0]} Hz/{st[1]} canaux" if st[0] else 'flux annexe (image de pochette)' for st in m['streams']),
            'audio_sha256': m['sha256'], 'audio_md5': m['md5'],
            'declared_bpm': tm['declared_bpm'], 'declared_bpm_source': tm['declared_bpm_source'],
            'measured_pulse_bpm_windows': r['pulse_bpm_windows'],
            'measured_bpm_retained': r['pulse_bpm_median_if_stable'],
            'bpm_status': r['bpm_status'],
            'bpm_autocorr_windows': r['pulse_autocorr_r_windows'],
            'meter': None,
            'notes': tm['window_note'] or None,
        },
        'measurement': {
            'tool': 'Python 3.13.17 ; librosa 1.1.0 ; numpy 2.5.5 ; scipy 1.18.1 ; script groove_measure_v2.py (agrégation aggregate_v3.py)',
            'params': 'sr=22050 Hz mono ; n_fft=2048 (92,9 ms) ; hop=128 (5,8 ms) ; bandes sub 30-90, bass 90-250, lowmid 250-600, mid 600-2000, high 2000-8000, air 8000-11000 Hz ; 3 fenêtres de 45 s aux fractions 15 %, 40 %, 65 % de la durée ; synthèse par médiane [min-max] ; aucune écoute',
            'windows': windows,
            'summary': {
                'pulse_bpm_windows': r['pulse_bpm_windows'],
                'pulse_autocorr_r_windows': r['pulse_autocorr_r_windows'],
                'band_energy_shares_median': {k: rnd(v, 3) for k, v in s.items()},
                'band_energy_shares_range': {k: [rnd(x, 3) for x in sr[k]] for k in sr},
                'low_end_share_median': rnd(r['sub_plus_bass_share_median'], 3),
                'low_end_share_range': [rnd(x, 3) for x in r['sub_plus_bass_share_range']],
                'mid_plus_high_share_median': rnd(r['mid_plus_high_share_median'], 3),
                'sub_band_continuity_median': rnd(r['sub_band_sustain_fraction_within_12db_median'], 3),
                'sub_band_continuity_range': [rnd(x, 3) for x in r['sub_band_sustain_fraction_within_12db_range']],
                'sub_band_min_relative_db_median': rnd(r['sub_band_min_relative_db_median_median'], 1),
                'onset_density_per_s_median': rnd(r['onsets_per_s_median'], 2),
                'onset_density_per_s_range': [rnd(x, 2) for x in r['onsets_per_s_range']],
                'profile_contrast_median': {k: rnd(v, 3) for k, v in c.items()},
                'profile_contrast_range_sub': [rnd(x, 3) for x in cr['sub']],
                'triplet_subdiv_vs_binary_flux_ratio_median': rnd(r['triplet_subdiv_vs_binary_subdiv_flux_ratio_median'], 3),
                'triplet_subdiv_vs_binary_flux_ratio_range': [rnd(x, 3) for x in r['triplet_subdiv_vs_binary_subdiv_flux_ratio_range']],
                'reliability': tm['rel'],
            },
        },
        'listening': {'performed': False, 'summary': 'Aucune écoute humaine effectuée. Toutes les observations ci-dessous sont des mesures computationnelles sur les fenêtres indiquées.'},
        'observations': [
            {
                'scope': 'track', 'time': f"fenêtres {', '.join(str(w['start_s']) + '-' + str(w['end_s']) + ' s' for w in windows)}",
                'axis': o['axis'], 'layer_or_role': 'mix_audio_non_separe',
                'observation': o['text'], 'observation_type': 'measurement', 'evidence_level': 'E1',
                'interpretation': tm['interpretation'] if i == 0 else None,
                'confidence': 'medium' if tm['rel'].startswith('Métriques robustes') else 'low',
            } for i, o in enumerate(tm['observations'])
        ],
        'segments': [
            {'start': f"{w['start_s']:.2f}", 'end': f"{w['end_s']:.2f}", 'section_function': 'analysis_window', 'observations': []}
            for w in windows
        ],
        'limitations': [x.strip() for x in tm['limits'].split(' ; ')] + ['Aucune écoute : les interprétations de fonction (kick, basse, sub) sont des hypothèses non validées par écoute ou séparation de sources.'],
    }
    annotations.append(ann)

with open(os.path.join(OUT, 'track-annotations.yaml'), 'w', encoding='utf-8', newline='\n') as f:
    f.write('# Annotations du corpus — étude groove 2026-12\n# listened: false pour tous les morceaux ; observations = mesures computationnelles, pas des écoutes.\n')
    f.write('study: "groove-intelligence-study-2026-12"\n')
    f.write('annotation_schema: "v0.2-proposal"\n')
    f.write('listening_performed: false\n')
    f.write('tracks:\n')
    for a in annotations:
        block = yaml_dump([a], 2)
        f.write(block + '\n')

# ---------- CSV summary ----------
cols = ['label', 'duration_s', 'w1_start', 'w1_end', 'w2_start', 'w2_end', 'w3_start', 'w3_end',
        'bpm_window_1', 'bpm_window_2', 'bpm_window_3', 'bpm_status', 'bpm_retained',
        'sub_share', 'bass_share', 'lowmid_share', 'mid_share', 'high_share', 'air_share',
        'low_end_share', 'low_end_min', 'low_end_max', 'sub_continuity', 'sub_continuity_min', 'sub_continuity_max',
        'sub_min_rel_db', 'onset_per_s', 'onset_min', 'onset_max', 'contrast_sub', 'contrast_bass', 'contrast_high',
        'triplet_ratio', 'triplet_min', 'triplet_max', 'autocorr_1', 'autocorr_2', 'autocorr_3']
with open(os.path.join(OUT, 'summary_table.csv'), 'w', encoding='utf-8', newline='') as f:
    wr = csv.writer(f)
    wr.writerow(cols)
    for label in LABELS:
        r = by[label]; s = r['band_energy_shares_median']; c = r['profile_contrast_median']
        w = r['windows']
        wr.writerow([label, r['duration_s'], w[0]['start_s'], w[0]['end_s'], w[1]['start_s'], w[1]['end_s'], w[2]['start_s'], w[2]['end_s'],
                     r['pulse_bpm_windows'][0], r['pulse_bpm_windows'][1], r['pulse_bpm_windows'][2], r['bpm_status'], r['pulse_bpm_median_if_stable'] or '',
                     s['sub'], s['bass'], s['lowmid'], s['mid'], s['high'], s['air'],
                     r['sub_plus_bass_share_median'], r['sub_plus_bass_share_range'][0], r['sub_plus_bass_share_range'][1],
                     r['sub_band_sustain_fraction_within_12db_median'], r['sub_band_sustain_fraction_within_12db_range'][0], r['sub_band_sustain_fraction_within_12db_range'][1],
                     r['sub_band_min_relative_db_median_median'], r['onsets_per_s_median'], r['onsets_per_s_range'][0], r['onsets_per_s_range'][1],
                     c['sub'], c['bass'], c['high'], r['triplet_subdiv_vs_binary_subdiv_flux_ratio_median'],
                     r['triplet_subdiv_vs_binary_subdiv_flux_ratio_range'][0], r['triplet_subdiv_vs_binary_subdiv_flux_ratio_range'][1],
                     r['pulse_autocorr_r_windows'][0], r['pulse_autocorr_r_windows'][1], r['pulse_autocorr_r_windows'][2]])

# ---------- markdown window table ----------
lines = ['| Morceau | Fenêtre | Début–fin (s) | BPM | r | Sub % | Bass % | Low-mid % | Mid % | High % | 30–250 Hz % | Continuité sub % | Min rel. dB | Onsets/s | Ratio 1/3–2/3 vs 1/2 |',
         '|---|---:|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|']
for label in LABELS:
    for w in win[label]:
        s = w['band_energy_shares']
        lines.append('| {} | {:.0f} % | {:.2f}–{:.2f} | {:.2f} | {:.3f} | {:.1f} | {:.1f} | {:.1f} | {:.1f} | {:.1f} | {:.1f} | {:.1f} | {:.1f} | {:.2f} | {:.2f} |'.format(
            label, 100 * w['window_fraction'], w['window_start_s'], w['window_end_s'], w['pulse_bpm'], w['pulse_autocorr_r'],
            100 * s['sub'], 100 * s['bass'], 100 * s['lowmid'], 100 * s['mid'], 100 * s['high'],
            100 * (s['sub'] + s['bass']), 100 * w['sub_band_sustain_fraction_within_12db'], w['sub_band_min_relative_db_median'],
            w['onsets_per_s'], w['triplet_subdiv_vs_binary_subdiv_flux_ratio']))
with open(os.path.join(OUT, 'window_table.md'), 'w', encoding='utf-8', newline='\n') as f:
    f.write('\n'.join(lines) + '\n')

# ---------- markdown summary table ----------
lines = ['| Morceau | Durée (s) | BPM par fenêtre (r) | Statut | Sub % | Bass % | Mid % | High % | 30–250 Hz % [min–max] | Continuité sub % [min–max] | Min rel. dB | Onsets/s [min–max] |',
         '|---|---:|---|---|---:|---:|---:|---:|---|---|---:|---|']
for label in LABELS:
    r = by[label]; s = r['band_energy_shares_median']
    bpm = ' / '.join(f'{b:.1f}' for b in r['pulse_bpm_windows'])
    rr = ' / '.join(f'{x:.2f}' for x in r['pulse_autocorr_r_windows'])
    sb = r['sub_plus_bass_share_range']; su = r['sub_band_sustain_fraction_within_12db_range']; on = r['onsets_per_s_range']
    lines.append('| {} | {:.1f} | {} ({}) | {} | {:.1f} | {:.1f} | {:.1f} | {:.1f} | {:.1f} [{:.1f}–{:.1f}] | {:.1f} [{:.1f}–{:.1f}] | {:.1f} | {:.2f} [{:.2f}–{:.2f}] |'.format(
        label, r['duration_s'], bpm, rr, r['bpm_status'], 100 * s['sub'], 100 * s['bass'], 100 * s['mid'], 100 * s['high'],
        100 * r['sub_plus_bass_share_median'], 100 * sb[0], 100 * sb[1],
        100 * r['sub_band_sustain_fraction_within_12db_median'], 100 * su[0], 100 * su[1],
        r['sub_band_min_relative_db_median_median'], r['onsets_per_s_median'], on[0], on[1]))
with open(os.path.join(OUT, 'summary_table.md'), 'w', encoding='utf-8', newline='\n') as f:
    f.write('\n'.join(lines) + '\n')
print('wrote annex_out:', os.listdir(OUT))
