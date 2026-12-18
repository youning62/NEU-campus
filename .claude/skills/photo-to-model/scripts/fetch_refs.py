#!/usr/bin/env python3
"""Fetch CC/PD reference photos from Wikimedia Commons (REFERENCE use; record attribution if ever embedded).

The MediaWiki API is often rate-limited (HTTP 429) from the shared egress IP of this sandbox, so this tool uses
plain page fetches: category HTML for listing, `action=raw` wikitext for author/license/camera location, and the
upload.wikimedia.org thumbnail path for the image.  >= 1.5 s between requests.

Usage:
  python3 -I fetch_refs.py --cats "Category:Buildings of Northeastern University"      # list subcats + files
  python3 -I fetch_refs.py --slug snell-library --cat "Category:Snell Library" [--match "Snell"] [--max 12] [--width 1280 (Commons only serves standard thumb sizes: 500, 960, 1280, 1920)]
  python3 -I fetch_refs.py --slug snell-library --files "File:A.jpg|File:B.jpg"
Writes research/buildings/<slug>/refs/NN_<name>.jpg + refs/refs.json:
  [{file, title, page, url, license, author, date, desc, lat, lon, heading, x, z}]
Camera location ({{Location}} templates) is converted to game x,z (and heading -> yaw: yaw = (360 - heading) % 360,
because game yaw 0 = north, 90 = west) -> use these as screenshot viewpoints for side-by-side comparisons.
"""
import hashlib, json, os, re, sys, time, urllib.parse, urllib.request
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import RESEARCH, UA, ll2game

BASE = 'https://commons.wikimedia.org'


def get(u, binary=False):
    for k in range(4):
        try:
            r = urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': UA}), timeout=90)
            data = r.read(); time.sleep(1.5)
            return data if binary else data.decode('utf-8', 'replace')
        except Exception as e:
            print('retry', u[:90], e, file=sys.stderr); time.sleep(10 * (k + 1))
    return None


def list_cat(cat):
    h = get(BASE + '/wiki/' + urllib.parse.quote(cat.replace(' ', '_'))) or ''
    files = sorted({urllib.parse.unquote(m).replace('_', ' ') for m in re.findall(r'href="/wiki/(File:[^"#?]+)"', h)})
    cats = sorted({urllib.parse.unquote(m).replace('_', ' ') for m in re.findall(r'href="/wiki/(Category:[^"#?]+)"', h)})
    return files, cats


LIC = [(r'cc-zero|CC0', 'CC0'), (r'PD-[\w-]+|public domain', 'Public domain'), (r'cc-by-sa-([\d.]+)', 'CC BY-SA {}'),
       (r'cc-by-([\d.]+)', 'CC BY {}'), (r'GFDL', 'GFDL'), (r'Flickr-no known copyright', 'No known copyright')]


def file_meta(title):
    raw = get(BASE + '/w/index.php?title=' + urllib.parse.quote(title.replace(' ', '_')) + '&action=raw') or ''
    lic = None
    for pat, name in LIC:
        m = re.search(pat, raw, re.I)
        if m:
            lic = name.format(*m.groups()) if m.groups() else name; break
    f = lambda k: (re.search(r'\|\s*' + k + r'\s*=\s*(.*)', raw, re.I) or [None, ''])[1].strip()
    rec = dict(title=title, page=BASE + '/wiki/' + urllib.parse.quote(title.replace(' ', '_')), license=lic,
               author=re.sub(r'\[\[(?:[^|\]]*\|)?([^\]]*)\]\]', r'\1', f('author'))[:120], date=f('date')[:40],
               desc=re.sub(r'\{\{|\}\}|\[\[|\]\]', '', f('description'))[:300])
    m = re.search(r'\{\{\s*(?:Location|Camera location)(?: dec)?\s*\|\s*([-\d.]+)\s*\|\s*([-\d.]+)(?:\s*\|\s*([^}]*))?\}\}', raw, re.I)
    m2 = re.search(r'\{\{\s*(?:Location|Camera location)\s*\|(\d+)\|(\d+)\|([\d.]+)\|([NS])\|(\d+)\|(\d+)\|([\d.]+)\|([EW])(?:\|([^}]*))?\}\}', raw, re.I)
    lat = lon = None; extra = ''
    if m2:
        g = m2.groups(); lat = (int(g[0]) + int(g[1]) / 60 + float(g[2]) / 3600) * (1 if g[3] == 'N' else -1)
        lon = (int(g[4]) + int(g[5]) / 60 + float(g[6]) / 3600) * (1 if g[7] == 'E' else -1); extra = g[8] or ''
    elif m:
        lat, lon, extra = float(m.group(1)), float(m.group(2)), m.group(3) or ''
    if lat is not None:
        x, z = ll2game(lat, lon); rec.update(lat=lat, lon=lon, x=round(x, 1), z=round(z, 1))
        hm = re.search(r'heading:([\d.]+)', extra)
        if hm:
            rec['heading'] = float(hm.group(1)); rec['yaw'] = round((360 - float(hm.group(1))) % 360, 1)
    return rec


def thumb_url(title, width):
    name = title[5:].replace(' ', '_')
    md5 = hashlib.md5(name.encode()).hexdigest()
    q = urllib.parse.quote(name)
    full = f'https://upload.wikimedia.org/wikipedia/commons/{md5[0]}/{md5[:2]}/{q}'
    th = f'https://upload.wikimedia.org/wikipedia/commons/thumb/{md5[0]}/{md5[:2]}/{q}/{width}px-{q}'
    if name.lower().endswith(('.tif', '.tiff')):
        th += '.jpg'
    return full, th


def main():
    a = sys.argv
    g = lambda k, d=None: a[a.index(k) + 1] if k in a else d
    if '--cats' in a:
        files, cats = list_cat(g('--cats'))
        print('# subcategories'); [print(c) for c in cats]
        print('# files'); [print(f) for f in files]
        return
    n = int(g('--max', '12')); width = int(g('--width', '1280'))
    titles = []
    for c in [x for x in (g('--cat') or '').split('|') if x]:
        titles += list_cat(c)[0]
    titles += [x for x in (g('--files') or '').split('|') if x]
    if g('--match'):
        titles = [t for t in titles if re.search(g('--match'), t, re.I)]
    titles = [t for t in dict.fromkeys(titles) if re.search(r'\.(jpe?g|png|tiff?)$', t, re.I)]
    d = os.path.join(RESEARCH, 'buildings', g('--slug'), 'refs'); os.makedirs(d, exist_ok=True)
    jf = os.path.join(d, 'refs.json')
    old = json.load(open(jf)) if os.path.exists(jf) else []
    have = {r['title'] for r in old}
    for t in titles:
        if len(old) >= n:
            break
        if t in have:
            continue
        rec = file_meta(t)
        if not rec['license']:
            print('skip (no free license found)', t, file=sys.stderr); continue
        full, th = thumb_url(t, width)
        data = get(th, True) or get(full, True)
        if not data or data[:3] not in (b'\xff\xd8\xff', b'\x89PN'):
            print('fail', t, file=sys.stderr); continue
        fn = f"{len(old):02d}_{re.sub(r'[^A-Za-z0-9]+', '_', t[5:])[:60]}.jpg"
        open(os.path.join(d, fn), 'wb').write(data)
        rec.update(file=fn, url=full); old.append(rec)
        print(fn, '|', rec['license'], '|', rec['author'][:40], '|', rec.get('x'), rec.get('z'), rec.get('yaw'), file=sys.stderr)
        json.dump(old, open(jf, 'w'), indent=1, ensure_ascii=False)


if __name__ == '__main__':
    main()
