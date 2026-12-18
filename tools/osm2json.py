#!/usr/bin/env python3
"""Convert downloaded OSM XML extracts into compact JSON for the game.

Local coordinate frame (meters): origin at Centennial Common,
x = east, z = south (three.js convention, -z is north), y = up.
"""
import json, math, sys, os, re
import xml.etree.ElementTree as ET

ORIGIN_LAT, ORIGIN_LON = 42.3398, -71.0892
R = 6378137.0
KX = math.cos(math.radians(ORIGIN_LAT)) * R * math.pi / 180
KZ = R * math.pi / 180

def proj(lat, lon):
    return (round((lon - ORIGIN_LON) * KX, 1), round(-(lat - ORIGIN_LAT) * KZ, 1))

src = sys.argv[1]
out = sys.argv[2]
campus_file = os.path.join(src, 'campus.osm')
wide_files = sorted(f for f in os.listdir(src) if f.startswith('wide'))

nodes = {}
ways = {}
rels = []

def load(path):
    for ev, el in ET.iterparse(path, events=('end',)):
        if el.tag == 'node':
            tags = {t.get('k'): t.get('v') for t in el.findall('tag')}
            nodes[el.get('id')] = (float(el.get('lat')), float(el.get('lon')), tags)
            el.clear()
        elif el.tag == 'way':
            nds = [n.get('ref') for n in el.findall('nd')]
            tags = {t.get('k'): t.get('v') for t in el.findall('tag')}
            ways[el.get('id')] = (nds, tags)
            el.clear()
        elif el.tag == 'relation':
            mem = [(m.get('type'), m.get('ref'), m.get('role')) for m in el.findall('member')]
            tags = {t.get('k'): t.get('v') for t in el.findall('tag')}
            rels.append((el.get('id'), mem, tags))
            el.clear()

load(campus_file)
for f in wide_files:
    load(os.path.join(src, f))

def pts(nds):
    p = []
    for n in nds:
        if n in nodes:
            la, lo, _ = nodes[n]
            p.append(proj(la, lo))
    return p

def num(v):
    if v is None:
        return None
    m = re.match(r'\s*([0-9.]+)', v)
    if not m:
        return None
    try:
        x = float(m.group(1))
    except ValueError:
        return None
    if "'" in v or 'ft' in v:
        x *= 0.3048
    return x

def area(poly):
    a = 0
    for i in range(len(poly)):
        x1, z1 = poly[i]; x2, z2 = poly[(i + 1) % len(poly)]
        a += x1 * z2 - x2 * z1
    return a / 2

def centroid(poly):
    return (sum(p[0] for p in poly) / len(poly), sum(p[1] for p in poly) / len(poly))

CAMPUS_R = 1100  # meters, full detail radius

buildings = []
seen_b = set()

def add_building(outer, holes, tags, wid):
    if len(outer) < 4:
        return
    if outer[0] == outer[-1]:
        outer = outer[:-1]
    if len(outer) < 3:
        return
    c = centroid(outer)
    dist = math.hypot(*c)
    h = num(tags.get('height'))
    lv = num(tags.get('building:levels'))
    minh = num(tags.get('min_height')) or 0
    minlv = num(tags.get('building:min_level'))
    if h is None and lv is not None:
        h = lv * 3.6 + 1.5
    est = False
    if h is None:
        est = True
        h = 12.0
    if minh == 0 and minlv:
        minh = minlv * 3.6
    a = abs(area(outer))
    if dist > CAMPUS_R:
        # far skyline: keep only tall or big-ish buildings
        if dist > 2000 and h < 25 and a < 2500:
            return
        if dist <= 2000 and a < 60:
            return
    b = {
        'id': wid,
        'p': [list(p) for p in outer],
        'h': round(h, 1),
    }
    if est: b['est'] = 1
    if minh: b['minh'] = round(minh, 1)
    if holes: b['holes'] = [[list(p) for p in hh] for hh in holes if len(hh) >= 3]
    for k_src, k_dst in (('name', 'name'), ('building', 'type'), ('building:material', 'mat'),
                         ('building:colour', 'col'), ('roof:shape', 'roof'), ('roof:colour', 'rcol'),
                         ('roof:height', 'rh'), ('operator', 'op'), ('amenity', 'amenity'),
                         ('addr:street', 'street'), ('addr:housenumber', 'num'), ('building:part', 'part'),
                         ('alt_name', 'alt'), ('short_name', 'short')):
        if k_src in tags:
            b[k_dst] = tags[k_src]
    if b.get('rh'):
        b['rh'] = num(b['rh'])
    b['far'] = 1 if dist > CAMPUS_R else 0
    buildings.append(b)

for wid, (nds, tags) in ways.items():
    if ('building' in tags or 'building:part' in tags) and nds and nds[0] == nds[-1]:
        if tags.get('building') in ('roof',) and 'height' not in tags:
            pass
        add_building(pts(nds), None, tags, 'w' + wid)

def ring_join(ws):
    """join member ways into closed rings"""
    segs = [list(w) for w in ws if w]
    rings = []
    while segs:
        cur = segs.pop(0)
        changed = True
        while cur[0] != cur[-1] and changed:
            changed = False
            for i, s in enumerate(segs):
                if s[0] == cur[-1]:
                    cur += s[1:]; segs.pop(i); changed = True; break
                if s[-1] == cur[-1]:
                    cur += s[::-1][1:]; segs.pop(i); changed = True; break
        if cur[0] == cur[-1]:
            rings.append(cur)
    return rings

areas = []
for rid, mem, tags in rels:
    if tags.get('type') != 'multipolygon':
        continue
    outers = [ways[r][0] for t, r, role in mem if t == 'way' and role == 'outer' and r in ways]
    inners = [ways[r][0] for t, r, role in mem if t == 'way' and role == 'inner' and r in ways]
    orings = [pts(r) for r in ring_join(outers)]
    irings = [pts(r)[:-1] for r in ring_join(inners)]
    if 'building' in tags or 'building:part' in tags:
        for o in orings:
            add_building(o, irings, tags, 'r' + rid)
    else:
        for o in orings:
            areas.append((o, irings, tags, 'r' + rid))

# dedupe exact duplicate building ids
uniq = {}
for b in buildings:
    uniq.setdefault(b['id'], b)
buildings = list(uniq.values())

# ---------- linear features within campus radius ----------
ROAD_W = {
    'motorway': 14, 'trunk': 14, 'primary': 13, 'secondary': 11, 'tertiary': 9,
    'residential': 8, 'unclassified': 7, 'service': 5, 'living_street': 6,
    'pedestrian': 6, 'footway': 2.5, 'path': 2, 'cycleway': 2, 'steps': 2.5,
    'primary_link': 7, 'secondary_link': 7, 'tertiary_link': 6, 'trunk_link': 7, 'motorway_link': 7,
}
LINE_R = 1500
roads, rails, barriers = [], [], []
for wid, (nds, tags) in ways.items():
    p = pts(nds)
    if len(p) < 2:
        continue
    if min(math.hypot(*q) for q in p) > LINE_R:
        continue
    hw = tags.get('highway')
    if hw in ROAD_W:
        if tags.get('area') == 'yes':
            areas.append((p, [], tags, 'w' + wid)); continue
        r = {'p': [list(q) for q in p], 't': hw, 'w': ROAD_W[hw]}
        lanes = num(tags.get('lanes'))
        if lanes and hw not in ('footway', 'path', 'cycleway', 'steps'):
            r['w'] = max(r['w'], lanes * 3.3 + 1)
        if tags.get('width'):
            w = num(tags.get('width'))
            if w: r['w'] = w
        for k, d in (('name', 'name'), ('oneway', 'oneway'), ('bridge', 'bridge'), ('tunnel', 'tunnel'),
                     ('layer', 'layer'), ('footway', 'fw'), ('surface', 'surf')):
            if k in tags: r[d] = tags[k]
        roads.append(r)
    elif tags.get('railway') in ('tram', 'light_rail', 'rail', 'subway', 'platform'):
        r = {'p': [list(q) for q in p], 't': tags['railway']}
        for k, d in (('name', 'name'), ('tunnel', 'tunnel'), ('bridge', 'bridge'), ('layer', 'layer'),
                     ('service', 'service'), ('usage', 'usage'), ('embedded', 'embedded'), ('ref', 'ref')):
            if k in tags: r[d] = tags[k]
        rails.append(r)
    elif tags.get('public_transport') == 'platform' and nds[0] == nds[-1]:
        rails.append({'p': [list(q) for q in p], 't': 'platform', 'name': tags.get('name', '')})
    elif 'barrier' in tags and tags['barrier'] in ('fence', 'wall', 'hedge', 'retaining_wall'):
        barriers.append({'p': [list(q) for q in p], 't': tags['barrier']})
    elif nds and nds[0] == nds[-1] and any(k in tags for k in ('landuse', 'leisure', 'natural', 'amenity', 'parking', 'waterway', 'water', 'man_made')):
        areas.append((p, [], tags, 'w' + wid))

area_out = []
for o, holes, tags, wid in areas:
    if len(o) < 3: continue
    if min(math.hypot(*q) for q in o) > LINE_R: continue
    kind = None
    for k in ('leisure', 'landuse', 'natural', 'amenity', 'highway', 'water', 'man_made', 'parking'):
        if k in tags:
            kind = k + '=' + tags[k]; break
    if kind is None: continue
    a = {'p': [list(q) for q in o], 'k': kind}
    if holes: a['holes'] = [[list(q) for q in h] for h in holes]
    if 'name' in tags: a['name'] = tags['name']
    if 'surface' in tags: a['surf'] = tags['surface']
    area_out.append(a)

# ---------- POIs ----------
pois = []
trees = []
lamps = []
stops = []
for nid, (la, lo, tags) in nodes.items():
    if not tags: continue
    x, z = proj(la, lo)
    if math.hypot(x, z) > LINE_R: continue
    if tags.get('natural') == 'tree':
        trees.append([x, z]); continue
    if tags.get('highway') == 'street_lamp':
        lamps.append([x, z]); continue
    if tags.get('railway') in ('tram_stop', 'station', 'halt', 'subway_entrance') or tags.get('public_transport') in ('stop_position', 'station'):
        stops.append({'x': x, 'z': z, 'name': tags.get('name', ''), 't': tags.get('railway') or tags.get('public_transport')})
    if 'shop' in tags or tags.get('amenity') in ('restaurant', 'cafe', 'fast_food', 'bank', 'pharmacy', 'bar', 'pub', 'ice_cream', 'cinema', 'theatre', 'library', 'post_office', 'fuel', 'atm') or 'tourism' in tags:
        if 'name' not in tags: continue
        pois.append({'x': x, 'z': z, 'name': tags['name'], 'kind': tags.get('shop') and 'shop=' + tags['shop'] or (tags.get('amenity') and 'amenity=' + tags['amenity']) or 'tourism=' + tags.get('tourism', ''),
                     'street': tags.get('addr:street', ''), 'num': tags.get('addr:housenumber', '')})

# POIs encoded on building ways
for wid, (nds, tags) in ways.items():
    if ('shop' in tags or tags.get('amenity') in ('restaurant', 'cafe', 'fast_food', 'bank', 'pharmacy', 'bar')) and 'name' in tags and nds:
        p = pts(nds)
        if not p: continue
        c = centroid(p)
        if math.hypot(*c) > LINE_R: continue
        pois.append({'x': round(c[0], 1), 'z': round(c[1], 1), 'name': tags['name'], 'kind': 'shop=' + tags['shop'] if 'shop' in tags else 'amenity=' + tags['amenity'], 'street': tags.get('addr:street', ''), 'num': tags.get('addr:housenumber', '')})

data = {
    'origin': [ORIGIN_LAT, ORIGIN_LON],
    'buildings': buildings, 'roads': roads, 'rails': rails, 'areas': area_out,
    'barriers': barriers, 'pois': pois, 'trees': trees, 'lamps': lamps, 'stops': stops,
    'attribution': '© OpenStreetMap contributors, ODbL',
}
with open(out, 'w') as f:
    json.dump(data, f, separators=(',', ':'))
print('buildings', len(buildings), 'far', sum(b['far'] for b in buildings), 'roads', len(roads), 'rails', len(rails),
      'areas', len(area_out), 'pois', len(pois), 'trees', len(trees), 'lamps', len(lamps), 'stops', len(stops),
      'size', os.path.getsize(out))
