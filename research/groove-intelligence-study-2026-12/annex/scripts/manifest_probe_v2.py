'use strict';
import os, json, hashlib, subprocess
HERE = os.path.dirname(os.path.abspath(__file__))
RAW = os.path.join(HERE, 'audio', 'raw'); UNZ = os.path.join(RAW, 'unzipped')
FFPROBE = os.environ.get('FFPROBE', 'ffprobe')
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
out = {}
for label, p in tracks:
    h = hashlib.sha256(open(p, 'rb').read()).hexdigest()
    m = hashlib.md5(open(p, 'rb').read()).hexdigest()
    q = subprocess.run([FFPROBE, '-v', 'error', '-show_entries', 'format=duration,bit_rate,size:format_tags=artist,title,album,date:stream=sample_rate,channels', '-of', 'json', p], capture_output=True, text=True)
    j = json.loads(q.stdout)
    fmt = j.get('format', {})
    out[label] = {'path': os.path.relpath(p, HERE).replace(os.sep, '/'), 'size_bytes': os.path.getsize(p), 'sha256': h, 'md5': m, 'tags': fmt.get('tags'), 'duration_ffprobe_s': fmt.get('duration'), 'bit_rate': fmt.get('bit_rate'), 'streams': [(s.get('sample_rate'), s.get('channels')) for s in j.get('streams', [])]}
    print('===', label, os.path.getsize(p), 'bytes md5', m, 'sha256', h)
    print('  tags', fmt.get('tags'), 'dur', fmt.get('duration'), 'br', fmt.get('bit_rate'), 'streams', out[label]['streams'])
with open(os.path.join(HERE, 'audio', 'analysis_v2', 'manifest_probe.json'), 'w', encoding='utf-8') as f:
    json.dump(out, f, indent=2, ensure_ascii=False)
