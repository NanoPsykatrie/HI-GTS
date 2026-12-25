'use strict';
import re, json, urllib.request, os, time
UA = {'User-Agent': 'Mozilla/5.0 (research; groove-study)'}
def get(url, timeout=40):
    req = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return r.read()

out = {'ektoplazm': {}, 'archive': {}}
ekt = [
    'https://ektoplazm.com/free-music/mascalito-the-twilight-zone',
    'https://ektoplazm.com/free-music/intra-frekish-void-synthetik-innards',
    'https://ektoplazm.com/free-music/golomp-tribos-do-mato',
    'https://ektoplazm.com/free-music/code-therapy-scape-from-reality',
]
for u in ekt:
    try:
        h = get(u).decode('utf-8', 'replace')
        title = re.search(r'<title>(.*?)</title>', h, re.S)
        styles = sorted(set(re.findall(r'/style/([a-z0-9-]+)/', h)))
        # restrict to release styles shown in the article header area
        lic = re.search(r'creativecommons\.org/licenses/([a-z-]+/\d\.\d)', h)
        tracks = re.findall(r'(\d{2})\s*-\s*([^<]+?)\s*\((\d+(?:\.\d+)?)\s*BPM\)', h)
        date = re.search(r'Released by ([^<]+)|Posted by Basilisk', h)
        desc = re.search(r'<meta name="description" content="([^"]*)"', h)
        out['ektoplazm'][u] = {'title': (title.group(1).strip() if title else ''), 'license_found': lic.group(1) if lic else None,
                               'tracks': tracks, 'styles_all_on_page': styles, 'meta_description': desc.group(1) if desc else None}
        print('EKT', u, '| lic', out['ektoplazm'][u]['license_found'], '| tracks', tracks[:3], '| styles', styles)
    except Exception as e:
        print('ERR', u, e)
ids = ['Emix-ConsolidatedEp-Tk018', 'Tura-ReversConnectionEp-tk043', 'Davidoid-MechanicsNeurotomyEp-tk032', 'RSKP016',
       'Quimtekquimtektribeonit2014b1', 'craptop_corrosive_2018-2019', 'tou220']
for i in ids:
    try:
        j = json.loads(get('https://archive.org/metadata/' + i).decode('utf-8', 'replace'))
        md = j.get('metadata', {})
        out['archive'][i] = {k: md.get(k) for k in ('identifier', 'title', 'creator', 'date', 'licenseurl', 'subject', 'description', 'collection')}
        out['archive'][i]['files'] = [f.get('name') for f in j.get('files', []) if f.get('name', '').lower().endswith('.mp3')]
        print('ARC', i, '|', out['archive'][i]['title'], '|', out['archive'][i]['date'], '|', out['archive'][i]['licenseurl'])
    except Exception as e:
        print('ERR', i, e)
with open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'release_meta.json'), 'w', encoding='utf-8') as f:
    json.dump(out, f, indent=2, ensure_ascii=False)
print('saved')
