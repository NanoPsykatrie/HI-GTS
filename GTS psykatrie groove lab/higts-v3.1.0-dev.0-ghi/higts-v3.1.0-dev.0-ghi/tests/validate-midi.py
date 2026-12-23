#!/usr/bin/env python3
"""Validation indépendante des fichiers exportés (Python 3 standard, aucune dépendance).

    python3 tests/validate-midi.py chemin/vers/export.zip   (ou un .mid)

Vérifie : zip intègre (CRC), en-tête MThd, PPQ, chaque piste MTrk (longueur déclarée = longueur réelle,
terminée par End Of Track), note-on/note-off appariés, durée de piste identique entre fichiers.
Affiche tempo, signature rythmique, nombre de notes, plage de notes et canaux par piste.
"""
import io, struct, sys, zipfile


def vlq(d, i):
    v = 0
    while True:
        b = d[i]; i += 1; v = (v << 7) | (b & 127)
        if not b & 128:
            return v, i


def parse(name, d):
    assert d[:4] == b'MThd', 'MThd manquant'
    fmt, ntrk, ppq = struct.unpack('>HHH', d[8:14])
    i, out = 14, []
    for ti in range(ntrk):
        assert d[i:i + 4] == b'MTrk', 'MTrk manquant'
        L = struct.unpack('>I', d[i + 4:i + 8])[0]; j, end, t = i + 8, i + 8 + L, 0
        info = dict(name='', tempo=None, sig=None, notes=0, chans=set(), lo=None, hi=None, ticks=0, eot=False)
        open_ = {}; bad = 0
        while j < end:
            dt, j = vlq(d, j); t += dt; s = d[j]
            if s == 0xFF:
                ty = d[j + 1]; l, k = vlq(d, j + 2); body = d[k:k + l]; j = k + l
                if ty == 3: info['name'] = body.decode('utf8', 'replace')
                elif ty == 0x51: info['tempo'] = round(6e7 / int.from_bytes(body, 'big'), 3)
                elif ty == 0x58: info['sig'] = '%d/%d' % (body[0], 2 ** body[1])
                elif ty == 0x2F: info['eot'] = True; break
            else:
                n, v = d[j + 1], d[j + 2]; j += 3; ch = s & 15; k2 = (ch, n)
                if s & 0xF0 == 0x90 and v > 0:
                    open_[k2] = open_.get(k2, 0) + 1; info['notes'] += 1; info['chans'].add(ch + 1)
                    info['lo'] = n if info['lo'] is None else min(info['lo'], n); info['hi'] = n if info['hi'] is None else max(info['hi'], n)
                else:
                    open_[k2] = open_.get(k2, 0) - 1
                    if open_[k2] < 0: bad += 1
        assert j == end and info['eot'], 'piste %d : longueur déclarée incohérente ou pas de End Of Track' % ti
        assert bad == 0 and all(v == 0 for v in open_.values()), 'piste %d : notes non appariées' % ti
        info['ticks'] = t; out.append(info); i = end
    return fmt, ppq, out


def main(p):
    files = []
    if p.lower().endswith('.zip'):
        z = zipfile.ZipFile(p); assert z.testzip() is None, 'zip corrompu (CRC)'
        files = [(n, z.read(n)) for n in z.namelist() if n.endswith('.mid')]
    else:
        files = [(p, open(p, 'rb').read())]
    lens = set()
    for n, d in files:
        fmt, ppq, tr = parse(n, d)
        print('%-26s format %d  PPQ %d  %d piste(s)' % (n, fmt, ppq, len(tr)))
        for t in tr:
            lens.add(t['ticks'])
            print('    %-8s tempo=%s sig=%s notes=%-3d canaux=%s ambitus=%s..%s ticks=%d' % (t['name'], t['tempo'], t['sig'], t['notes'], sorted(t['chans']) or '-', t['lo'], t['hi'], t['ticks']))
    print('Durées de piste distinctes :', sorted(lens), '->', 'OK (identiques)' if len(lens) == 1 else 'DIFFÉRENTES')
    return 0 if len(lens) == 1 else 1


if __name__ == '__main__':
    sys.exit(main(sys.argv[1]))
