'use strict';
import os, sys, json, warnings, statistics
warnings.filterwarnings('ignore')
import librosa, numpy as np
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import groove_measure_v2 as gm
RAW = os.path.join(HERE, 'audio', 'raw'); UNZ = os.path.join(RAW, 'unzipped')
OUT = os.path.join(HERE, 'audio', 'analysis_v3'); os.makedirs(OUT, exist_ok=True)
FRACS = (0.15, 0.40, 0.65); WLEN = 45.0
tracks = [
    ('emix-foxybrown', os.path.join(RAW, 'emix-foxybrown.mp3')),
    ('tura-lacedemone', os.path.join(RAW, 'tura-lacedemone.mp3')),
    ('davidoid-insanity', os.path.join(RAW, 'davidoid-insanity.mp3')),
    ('hardwarist-panic-room15', os.path.join(RAW, 'hardwarist-panic-room15.mp3')),
    ('quimtek-mental-tekno-tribes', os.path.join(RAW, 'quimtek-mental-tekno-tribes.mp3')),
    ('craptop-corrosive', os.path.join(RAW, 'craptop-corrosive.mp3')),
    ('mascalito-rhythmical-disorder', os.path.join(UNZ, 'mascalito', '01 - Mascalito - Rhythmical Disorder.mp3')),
    ('intrafrekishvoid-void-momentum', os.path.join(UNZ, 'intrafrekishvoid', '01 - Intra Frekish Void - Void Momentum.mp3')),
    ('golomp-carnival-station', os.path.join(UNZ, 'golomp', '01 - Golomp - Carnival Station.mp3')),
    ('codetherapy-scape-from-reality', os.path.join(UNZ, 'codetherapy', '01 - Code Therapy - Scape From Reality.mp3')),
    ('marcburt-aerial-photograph-a', os.path.join(RAW, 'marcburt-aerial-photograph-a.mp3')),
]
def med(xs): return round(float(statistics.median(xs)), 4)
def mr(xs): return [round(float(min(xs)), 4), round(float(max(xs)), 4)]
all_windows = {}; summary = []
for label, path in tracks:
    y, _ = librosa.load(path, sr=gm.SR, mono=True); dur = len(y) / gm.SR
    wins = []
    for frac in FRACS:
        w0 = max(0.0, min(dur - WLEN, frac * dur))
        yw = y[int(w0 * gm.SR):int((w0 + WLEN) * gm.SR)]
        r = gm.analyze(yw, len(yw) / gm.SR, label=label)
        r['window_fraction'] = frac
        r['window_start_s'] = round(w0, 2); r['window_end_s'] = round(w0 + WLEN, 2)
        r['duration_s'] = round(dur, 2)
        wins.append(r)
    all_windows[label] = wins
    bpms = [w['pulse_bpm'] for w in wins]; rs = [w['pulse_autocorr_r'] for w in wins]
    stable = (max(bpms) - min(bpms)) <= 1.0
    def med_band(k): return med([w[k] for w in wins])
    shares = {k: med([w['band_energy_shares'][k] for w in wins]) for k in wins[0]['band_energy_shares']}
    shares_range = {k: mr([w['band_energy_shares'][k] for w in wins]) for k in wins[0]['band_energy_shares']}
    sb = [w['band_energy_shares']['sub'] + w['band_energy_shares']['bass'] for w in wins]
    mh = [w['band_energy_shares']['mid'] + w['band_energy_shares']['high'] for w in wins]
    # median profiles (per window already normalized 0..1)
    profiles = {}
    for band in ['sub', 'bass', 'lowmid', 'mid', 'high', 'air', 'full']:
        avg = np.median(np.array([w['profiles_16'][band] for w in wins]), axis=0)
        profiles[band] = [round(float(x), 4) for x in avg]
    dist4 = {}
    for band in ['sub', 'bass', 'lowmid', 'mid', 'high', 'air', 'full']:
        dist4[band] = [round(float(statistics.median([w['flux_distribution_4points'][band][i] for w in wins])), 4) for i in range(4)]
    contrast = {k: med([w['profile_contrast_max_min_over_max'][k] for w in wins]) for k in wins[0]['profile_contrast_max_min_over_max']}
    contrast_range = {k: mr([w['profile_contrast_max_min_over_max'][k] for w in wins]) for k in wins[0]['profile_contrast_max_min_over_max']}
    agg = {
        'label': label, 'file': os.path.basename(path), 'duration_s': round(dur, 2),
        'analysis_method': '3 fenêtres de 45 s à 15 %, 40 %, 65 % de la durée ; synthèse = médiane [min–max] ; aucune écoute',
        'windows': [{'fraction': w['window_fraction'], 'start_s': w['window_start_s'], 'end_s': w['window_end_s']} for w in wins],
        'pulse_bpm_windows': bpms, 'pulse_autocorr_r_windows': rs,
        'pulse_bpm_median_if_stable': med(bpms) if stable else None, 'pulse_bpm_range': mr(bpms),
        'bpm_status': 'stable' if stable else 'ambiguous_octave_or_unstable',
        'band_energy_shares_median': shares, 'band_energy_shares_range': shares_range,
        'sub_plus_bass_share_median': med(sb), 'sub_plus_bass_share_range': mr(sb),
        'mid_plus_high_share_median': med(mh), 'mid_plus_high_share_range': mr(mh),
        'profiles_16_median_normalized': profiles,
        'flux_distribution_4points_median': dist4,
        'profile_contrast_median': contrast, 'profile_contrast_range': contrast_range,
        'triplet_offbeat_to_binary_mid_flux_ratio_median': med([w['triplet_offbeat_to_binary_mid_flux_ratio'] for w in wins]),
        'triplet_subdiv_vs_binary_subdiv_flux_ratio_median': med([w['triplet_subdiv_vs_binary_subdiv_flux_ratio'] for w in wins]),
        'triplet_subdiv_vs_binary_subdiv_flux_ratio_range': mr([w['triplet_subdiv_vs_binary_subdiv_flux_ratio'] for w in wins]),
        'triplet_grid_closer_share_median': med([w['triplet_grid_closer_share'] for w in wins]),
        'onsets_per_s_median': med([w['onsets_per_s'] for w in wins]), 'onsets_per_s_range': mr([w['onsets_per_s'] for w in wins]),
        'onset_grid_resid_ms_std_median': med([w['onset_grid_resid_ms_std'] for w in wins]),
        'onset_abs_resid_ms_median_median': med([w['onset_abs_resid_ms_median'] for w in wins]),
        'onset_share_within_15ms_median': med([w['onset_share_within_15ms'] for w in wins]),
        'sub_band_sustain_fraction_within_12db_median': med([w['sub_band_sustain_fraction_within_12db'] for w in wins]),
        'sub_band_sustain_fraction_within_12db_range': mr([w['sub_band_sustain_fraction_within_12db'] for w in wins]),
        'sub_band_min_relative_db_median_median': med([w['sub_band_min_relative_db_median'] for w in wins]),
    }
    summary.append(agg)
    print(f"{label}: bpm {bpms} | sub+bass {agg['sub_plus_bass_share_median']:.3f} {agg['sub_plus_bass_share_range']} | mid+high {agg['mid_plus_high_share_median']:.3f} {agg['mid_plus_high_share_range']} | sustain {agg['sub_band_sustain_fraction_within_12db_median']:.3f} {agg['sub_band_sustain_fraction_within_12db_range']} | onset/s {agg['onsets_per_s_median']:.2f} {agg['onsets_per_s_range']}", flush=True)
with open(os.path.join(OUT, 'summary.json'), 'w', encoding='utf-8') as f:
    json.dump(summary, f, indent=2, ensure_ascii=False)
with open(os.path.join(OUT, 'window_analyses.json'), 'w', encoding='utf-8') as f:
    json.dump(all_windows, f, indent=2, ensure_ascii=False)
print('done', len(summary))
