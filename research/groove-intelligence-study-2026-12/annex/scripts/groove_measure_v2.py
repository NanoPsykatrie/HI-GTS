'use strict';
"""Mesures computationnelles de groove (PAS d'écoute).
Usage: python groove_measure_v2.py <audio_or_mp3> <label> [sortie_json]
Méthode: STFT 2048/128 (sr 22050); flux spectral positif par bandes;
période de pouls par autocorrélation du flux basse fréquence normalisé (30-250 Hz);
phase de référence = premier harmonique du flux pleine bande à cette période;
profils de 16 points par période; ratios de flux; continuité de la bande sub.
"""
import sys, os, json, warnings
warnings.filterwarnings('ignore')
import numpy as np
import librosa
from scipy.signal import find_peaks

SR = 22050
N_FFT = 2048
HOP = 128
FRAME_S = HOP / SR

BANDS = {'sub': (30, 90), 'bass': (90, 250), 'lowmid': (250, 600),
         'mid': (600, 2000), 'high': (2000, 8000), 'air': (8000, 11000)}


def band_flux(S, freqs, lo, hi):
    sel = (freqs >= lo) & (freqs < hi)
    lm = S[sel, :]
    d = np.diff(lm, axis=1, prepend=lm[:, :1])
    f = np.maximum(d, 0).sum(axis=0)
    return np.convolve(f, np.ones(3) / 3.0, mode='same')


def estimate_period(flux, frame_times, lo=0.25, hi=0.90):
    f0 = flux - flux.mean()
    ac = np.correlate(f0, f0, 'full')[len(f0) - 1:]
    ac = ac / (ac[0] + 1e-12)
    lag_frames = np.arange(len(ac)) * FRAME_S
    sel = (lag_frames >= lo) & (lag_frames <= hi)
    idx = np.where(sel)[0]
    cand = []
    for i in idx:
        if ac[i] > ac[i - 1] and ac[i] >= ac[i + 1] and ac[i] > 0:
            coh = float(abs(np.sum(flux * np.exp(-2j * np.pi * frame_times / lag_frames[i]))) / (np.sum(flux) + 1e-12))
            cand.append((float(lag_frames[i]), float(ac[i]), coh))
    if not cand:
        i = idx[np.argmax(ac[idx])]
        coh = float(abs(np.sum(flux * np.exp(-2j * np.pi * frame_times / lag_frames[i]))) / (np.sum(flux) + 1e-12))
        return float(lag_frames[i]), float(ac[i]), coh, []
    maxcoh = max(c for _, _, c in cand)
    qual = [(l, r, c) for l, r, c in cand if c >= 0.30 * maxcoh]
    maxr = max(r for _, r, _ in qual)
    for lag, r, coh in sorted(qual):
        if r >= 0.88 * maxr:
            return lag, r, coh, cand
    lag, r, coh = max(qual, key=lambda x: x[1])
    return lag, r, coh, cand


def circular_phase(flux, frame_times, period):
    z = np.sum(flux * np.exp(-2j * np.pi * frame_times / period))
    return float((-np.angle(z) / (2 * np.pi) * period) % period)


def sample_frac(env, period, phase, wlen, frac):
    vals = []
    k = 0
    while phase + (k + 0.5) * period < wlen + 0.5 * period:
        t = phase + k * period + frac * period
        i = int(round(t / FRAME_S))
        if 2 <= i < len(env) - 2:
            vals.append(float(env[i - 2:i + 5].max()))
        k += 1
    return float(np.mean(vals)) if vals else 0.0, len(vals)


def sample_profile(env, period, phase, wlen, n=16):
    acc = np.zeros(n)
    k = 0
    while phase + (k + 1) * period <= wlen:
        for s in range(n):
            i = int(round((phase + k * period + s * period / n) / FRAME_S))
            if 2 <= i < len(env) - 2:
                acc[s] += float(env[i - 2:i + 5].max())
        k += 1
    p = acc / max(k, 1)
    m = p.max() if p.max() > 0 else 1.0
    return (p / m), k


def resid_ms(onsets, grid):
    if len(onsets) == 0 or len(grid) < 2:
        return np.array([])
    idx = np.searchsorted(grid, onsets)
    idx = np.clip(idx, 1, len(grid) - 1)
    left = grid[idx - 1]; right = grid[idx]
    return np.where(np.abs(onsets - left) <= np.abs(right - onsets), onsets - left, onsets - right) * 1000.0


def analyze(y, wlen, label='', file=''):
    S = np.abs(librosa.stft(y, n_fft=N_FFT, hop_length=HOP))
    freqs = librosa.fft_frequencies(sr=SR, n_fft=N_FFT)
    nfr = S.shape[1]
    ft = np.arange(nfr) * FRAME_S
    flux = {k: band_flux(S, freqs, lo, hi) for k, (lo, hi) in BANDS.items()}
    full_flux = band_flux(S, freqs, 30, 11000)
    low_flux = flux['sub'] / (flux['sub'].std() + 1e-9) + flux['bass'] / (flux['bass'].std() + 1e-9)
    period, ac_r, ac_coh, cand = estimate_period(low_flux, ft)
    phase = circular_phase(full_flux, ft, period)
    bpm = 60.0 / period

    profiles = {}; contrasts = {}; nbeats = 0
    for k, env in list(flux.items()) + [('full', full_flux)]:
        p, nbeats = sample_profile(env, period, phase, wlen, 16)
        profiles[k] = [round(float(x), 4) for x in p]
        contrasts[k] = round(float((p.max() - p.min()) / p.max()), 4) if p.max() > 0 else None

    # 4-point flux distribution at 0, 1/4, 1/2, 3/4 of the pulse period, normalized to max
    dist4 = {}
    for k, env in list(flux.items()) + [('full', full_flux)]:
        vals = np.array([sample_frac(env, period, phase, wlen, f)[0] for f in (0.0, 0.25, 0.5, 0.75)])
        dist4[k] = [round(float(v / (vals.max() + 1e-12)), 4) for v in vals]

    # low-band flux at ternary (1/3,2/3) vs binary intermediate (1/4,1/2,3/4) positions
    f13 = sample_frac(low_flux, period, phase, wlen, 1 / 3)[0]
    f23 = sample_frac(low_flux, period, phase, wlen, 2 / 3)[0]
    f12 = sample_frac(low_flux, period, phase, wlen, 1 / 2)[0]
    f14 = sample_frac(low_flux, period, phase, wlen, 1 / 4)[0]
    f34 = sample_frac(low_flux, period, phase, wlen, 3 / 4)[0]
    triplet_offbeat_to_binary_mid = round((f13 + f23) / (2 * f12 + 1e-12), 3)
    triplet_subdiv_vs_binary_subdiv = round((f13 + f23) / (f12 + f14 + f34 + 1e-12) * 1.5, 3)

    # band energy shares
    P = (S ** 2).mean(axis=1)
    tot = float(P[(freqs >= 30) & (freqs < 11000)].sum())
    shares = {k: round(float(P[(freqs >= lo) & (freqs < hi)].sum() / tot), 4) for k, (lo, hi) in BANDS.items()}

    # onset grid analysis
    grid16 = []
    for k0 in range(-1, int(wlen / period) + 2):
        for s in range(16):
            t = phase + k0 * period + s * period / 16.0
            if -0.05 <= t <= wlen + 0.05:
                grid16.append(t)
    grid16 = np.array(grid16)
    grid12 = np.array([phase + k0 * period + s * period / 12.0
                       for k0 in range(-1, int(wlen / period) + 2) for s in range(12)])
    norm_flux = full_flux / (np.percentile(full_flux, 99) + 1e-12)
    pk, _ = find_peaks(norm_flux, prominence=0.06, distance=int(0.05 / FRAME_S))
    onsets = ft[pk]
    res16 = resid_ms(onsets, grid16)
    r16abs = np.abs(res16)
    res12abs = np.abs(resid_ms(onsets, grid12))

    # sub-band energy continuity
    sel = (freqs >= 30) & (freqs < 90)
    env = np.sqrt((S[sel, :] ** 2).mean(axis=0))
    env_db = 20 * np.log10(np.maximum(env, 1e-9))
    frac_above = []; min_rel = []
    for k in range(int(wlen / period)):
        a = int((phase + k * period) / FRAME_S); z = int((phase + (k + 1) * period) / FRAME_S)
        seg = env_db[a:z]
        if len(seg) < 5:
            continue
        peakv = seg.max()
        frac_above.append(float(np.mean(seg > peakv - 12.0)))
        min_rel.append(float(seg.min() - peakv))

    return {
        'label': label, 'file': file,
        'analysis_sr_hz': SR, 'n_fft': N_FFT, 'hop_length': HOP,
        'frame_hop_ms': round(FRAME_S * 1000, 2), 'stft_window_ms': round(N_FFT / SR * 1000, 1),
        'pulse_period_s': round(period, 4), 'pulse_bpm': round(bpm, 2),
        'pulse_autocorr_r': round(ac_r, 3), 'pulse_phase_coherence': round(ac_coh, 4),
        'pulse_autocorr_candidates_top5': [(round(l, 3), round(r, 3), round(c, 4)) for l, r, c in sorted(cand, key=lambda x: -x[1])[:5]],
        'pulse_reference_phase_s': round(phase, 4),
        'window_beats_analysed': int(nbeats),
        'band_energy_shares': shares,
        'profiles_16': profiles,
        'flux_distribution_4points': dist4,
        'profile_contrast_max_min_over_max': contrasts,
        'triplet_offbeat_to_binary_mid_flux_ratio': triplet_offbeat_to_binary_mid,
        'triplet_subdiv_vs_binary_subdiv_flux_ratio': triplet_subdiv_vs_binary_subdiv,
        'onsets_per_s': round(len(onsets) / wlen, 3),
        'n_onsets': int(len(onsets)),
        'onset_grid_resid_ms_mean': round(float(np.mean(res16)), 2) if len(res16) else None,
        'onset_grid_resid_ms_std': round(float(np.std(res16)), 2) if len(res16) else None,
        'onset_abs_resid_ms_median': round(float(np.median(r16abs)), 2) if len(res16) else None,
        'onset_share_within_15ms': round(float(np.mean(r16abs <= 15)), 3) if len(res16) else None,
        'onset_share_within_30ms': round(float(np.mean(r16abs <= 30)), 3) if len(res16) else None,
        'triplet_grid_closer_share': round(float(np.mean(res12abs < r16abs)), 3) if len(onsets) else None,
        'sub_band_sustain_fraction_within_12db': round(float(np.mean(frac_above)), 3) if frac_above else None,
        'sub_band_min_relative_db_median': round(float(np.median(min_rel)), 1) if min_rel else None,
    }


def main():
    path = sys.argv[1]; label = sys.argv[2]
    wlen_req = float(sys.argv[3]) if len(sys.argv) > 3 else 60.0
    out = sys.argv[4] if len(sys.argv) > 4 else None
    y_full, _ = librosa.load(path, sr=SR, mono=True)
    dur = len(y_full) / SR
    wstart = max(0.0, min(dur - wlen_req, 0.45 * dur))
    wend = min(dur, wstart + wlen_req)
    y = y_full[int(wstart * SR):int(wend * SR)]
    res = analyze(y, len(y) / SR, label=label, file=path)
    res['duration_s'] = round(dur, 2)
    res['window_start_s'] = round(wstart, 2)
    res['window_end_s'] = round(wend, 2)
    if out:
        os.makedirs(os.path.dirname(out), exist_ok=True)
        with open(out, 'w', encoding='utf-8') as f:
            json.dump(res, f, indent=2, ensure_ascii=False)
    print(json.dumps(res, ensure_ascii=False))


if __name__ == '__main__':
    main()
