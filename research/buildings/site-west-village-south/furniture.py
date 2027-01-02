"""West Village south SITE, round 2: furniture and lights inventory for the streetscape/lamps-furniture owner (S4).

Writes furniture.json next to this file: every lamp, bench, bin, bollard, bike rack and emergency phone found in the
site area, with its evidence, plus the site masks S4 uses to suppress its rule-based scatter. The site GLB models
none of these items (S4 places them). Run: python3 -I furniture.py

Sources (all allowed references, no photo pixels copied):
  - Boston open data streetlights      research/streets/boston_open/streetlights.json (points, game metres)
  - Northeastern campus map layers      bike racks (asset ids BR...), blue-light phones (OBJECTID), accessible entrances
  - Wikimedia Commons photos            West Village A North / A South / B / C Entrance / F, Behrakis (file titles below)
  - Mapillary                           image ids (street-side views along Ruggles St, Leon St) and map features (Mapillary's
                                        own detections of benches, trash cans and street lights, queried over the site
                                        bbox; only those inside the masks and seen in 2019 or later are used as evidence)
  - BPDA 2023 ortho                     1 ft / px, used for bench positions (white benches read as 1.6-2 m light bars)
Positions: x east, z south (game metres). heading_deg: compass bearing the item's front faces (0 = north = -z,
90 = east = +x); for racks and benches the long axis is heading_deg +- 90. y: the surface the item stands on (site
walk field at grade, or the roof-garden deck), computed from plan.json like site.js does.
"""
import base64, json, math, os, sys

HERE = os.path.dirname(os.path.abspath(__file__))
RB = os.path.normpath(os.path.join(HERE, '..', '..', '..'))
ARGS = dict(a.split('=', 1) for a in sys.argv[1:] if a.startswith('--') and '=' in a)   # --plan / --out: a dry run
PLAN = json.load(open(ARGS.get('--plan', os.path.join(RB, 'src/world/b/westvillage/_site-west-village-south/plan.json'))))

def field(f, key='cm', base=0.0):   # = site.js gridField
    b = base64.b64decode(f[key]); a = [((v + 128) % 256 - 128) / 100 for v in b]
    x0, z0, st, nx, nz = f['x0'], f['z0'], f['step'], f['nx'], f['nz']
    def at(x, z):
        fx, fz = (x - x0) / st, (z - z0) / st
        i = min(nx - 2, max(0, math.floor(fx))); j = min(nz - 2, max(0, math.floor(fz)))
        u = min(1, max(0, fx - i)); v = min(1, max(0, fz - j)); k = j * nx + i
        return base + (a[k] * (1 - u) + a[k + 1] * u) * (1 - v) + (a[k + nx] * (1 - u) + a[k + nx + 1] * u) * v
    return at

def pip(x, z, p):
    c = False
    for i in range(len(p)):
        (x1, z1), (x2, z2) = p[i], p[(i + 1) % len(p)]
        if (z1 > z) != (z2 > z) and x < (x2 - x1) * (z - z1) / (z2 - z1) + x1: c = not c
    return c

walkY, raisedY = field(PLAN['field'], 'cm'), field(PLAN['field'], 'raised')
D = PLAN['deck']
def in_mask(x, z): return sum(pip(x, z, m) for m in PLAN['masks']) % 2 == 1
def surface(x, z, base):
    if base == 'deck': return D['y']
    y = walkY(x, z)
    if any(pip(x, z, r) for r in PLAN['raised']): y = max(y, raisedY(x, z))
    return y

SL = 'boston_open/streetlights.json'
C = {   # Commons file titles (reference only)
    'A_N': 'Commons: File:West Village A North, Northeastern University.jpg (2020-03)',
    'A_S': 'Commons: File:West Village A South, Northeastern University.jpg (2020-03)',
    'A_SE': 'Commons: File:West Village A South Entrance.jpg (2020-03)',
    'B': 'Commons: File:West Village B, Northeastern University.jpg (2020-03)',
    'C': 'Commons: File:West Village C Entrance, Northeastern University.jpg (2020-03)',
    'F': 'Commons: File:West Village F, Northeastern University.jpg (2008-08)',
    'BK': 'Commons: File:Behrakis Health Sciences Center, Northeastern University.jpg (2008-08)',
}
ORTHO = 'BPDA 2023 ortho'
ACORN = 'acorn post-top lamp: black fluted cast post, single clear acorn globe, about 4 m'
ITEMS = []
def add(id_, type_, x, z, base='grade', heading=None, sub=None, ev=(), conf='data', note=None, **kw):
    it = {'id': id_, 'type': type_, 'subtype': sub, 'x': round(x, 2), 'z': round(z, 2), 'heading_deg': heading,
          'base': base, 'y': round(surface(x, z, base), 3), 'in_mask': in_mask(x, z), 'confidence': conf,
          'evidence': list(ev)}
    if note: it['note'] = note
    it.update(kw)
    ITEMS.append(it)

# ---- lamps: the Boston streetlight points inside the site masks (12). The campus walks use single-acorn post-tops
# (Commons WV F photo: one at the WV F walk); Ruggles St's double-acorn posts stand on S2's sidewalk, outside the masks.
LAMPS = [(-230.12, 261.74, 'B/F/C walk, WV B to WV F'), (-237.05, 279.2, 'B/F/C walk by the WV B planter'),
         (-221.68, 282.6, 'B/F/C walk, WV F west end'), (-205.45, 295.83, 'B/F/C plaza'),
         (-195.19, 286.79, 'B/F/C plaza, WV F front'), (-179.61, 299.69, 'Behrakis forecourt'),
         (-244.43, 294.65, 'walk to the north-west stair'), (-251.9, 311.14, 'north-west stair landing walk'),
         (-259.15, 327.4, 'brick walk from Ruggles St (north end)'), (-268.89, 350.57, 'brick walk from Ruggles St (south end)'),
         (-308.83, 309.9, 'lawn edge by the Tavern drive (north)'), (-315.37, 324.05, 'lawn edge by the Tavern drive (south)')]
# Mapillary map features (detected street lights) that match a city point within 5 m
LAMP_MF = {8: 'Mapillary map feature 958478665254333 (street light, 2017-10)',
           9: 'Mapillary map feature 151965111276672 (street light, 2017-10 to 2024-04)',
           10: 'Mapillary map feature 706272329194209 (street light, 2025-10)'}
TWIN = ('acorn post-top lamp, black cast post, about 4 m; twin acorn (two globes on a crossarm) per the S4 region table '
        '(Tavern Way segment); Mapillary 1663556487513043 (2024-04) sees the head end-on, one globe visible')
for i, (x, z, where) in enumerate(LAMPS):
    ev = [f'{SL} [{x}, {z}]']
    conf = 'position: city inventory; type: photo'
    if i == 4: ev.append(C['F'] + ': single acorn post-top at the WV F walk, right edge')
    if i in LAMP_MF: ev.append(LAMP_MF[i])
    sub = ACORN
    if i >= 10:
        conf = 'position: city inventory; type: S4 region table (no close photo here)'
        sub = TWIN
        if i == 11: ev.append('Mapillary 1663556487513043 (2024-04), S4 map feature 6996386563725995')
    add(f'lamp-{i + 1:02d}', 'lamp', x, z, sub=sub, ev=ev, conf=conf, note=where, height_m=4.0)

# ---- bike racks: Northeastern campus map layer (exact points, style and spaces)
add('rack-BR106', 'bike rack', -262.77, 290.04, heading=8, sub='3D wave rack, 16 spaces', conf='data+photo',
    ev=['Northeastern bike racks BR106 (3D Wave, 16)', C['C'] + ': wave rack left of the WV C door, parallel to the facade'],
    note='long axis along the WV C north facade (bearing ~98 deg)')
add('rack-BR107', 'bike rack', -256.4, 262.6, sub='3D wave rack, 9 spaces', conf='data',
    ev=['Northeastern bike racks BR107 (3D Wave, 9)'], note='heading not documented: align with the nearest walk edge')
add('rack-BR104', 'bike rack', -177.52, 303.7, heading=315, sub='3D wave rack, 16 spaces (two units)', conf='data+photo',
    ev=['Northeastern bike racks BR104 (3D Wave, 16)', C['BK'] + ': two wave racks beside the entrance, a black litter bin between them'],
    note='heading from the photo: racks parallel to the curved Behrakis front at the entrance (approx.)')
add('rack-BR103', 'bike rack', -166.33, 321.77, sub='3D wave rack, 8 spaces, covered (under the Behrakis overhang)', conf='data',
    ev=['Northeastern bike racks BR103 (3D Wave, covered, 8)'], note='under the building overhang: no shelter to model')
add('rack-BR105', 'bike rack', -252.68, 271.75, sub='U racks, 12 spaces (6 hoops)', conf='data',
    ev=['Northeastern bike racks BR105 (U-Rack, 12)'], note='0.8 m outside the site mask, at the WV B door: listed for completeness')

# ---- emergency phones: Northeastern blue-light layer. One freestanding tower in the site; wall units on the facades.
add('phone-209', 'emergency phone', -265.73, 343.39, sub='blue-light tower, freestanding', conf='data+photo',
    ev=['Northeastern blue-light phones OBJECTID 209 (Freestanding)', 'Mapillary 924940501628639 (2021-02, brick walk from Ruggles St)'])
for oid, x, z, what in ((156, -311.94, 298.45, 'West Village A Lo-Rise Ext.'), (161, -256.72, 290.1, 'West Village C Ext.'),
                        (170, -201.59, 279.08, 'West Village F Front'), (163, -168.43, 323.16, 'Behrakis Hall Lobby'),
                        (211, -326.52, 255.7, 'WV A South, west wall (no description)')):
    add(f'phone-{oid}', 'emergency phone', x, z, sub='blue-light unit, wall-mounted', conf='data', mount='wall',
        ev=[f'Northeastern blue-light phones OBJECTID {oid} (Wall Mounted): {what}'],
        note='on the building wall: not a post; place only if walls carry them')

# ---- benches seen in photos AND found on the 2023 ortho as light 1.6-2 m bars
add('bench-qA-n1', 'bench', -287.3, 232.6, heading=180, sub='white slatted backed bench', conf='photo+ortho',
    ev=[ORTHO + ': light bar at the north edge of the asphalt pad', C['A_N'] + ': two white benches right of the diagonal walk end'])
add('bench-qA-n2', 'bench', -282.0, 232.6, heading=180, sub='white slatted backed bench', conf='photo+ortho',
    ev=[ORTHO + ': light bar at the north edge of the asphalt pad', C['A_N'] + ': two white benches right of the diagonal walk end'])
add('bench-qA-nw1', 'bench', -299.2, 240.6, heading=135, sub='white slatted backed bench', conf='photo+ortho',
    ev=[ORTHO + ': light bar on the outer edge of the ring walk', C['A_N'] + ': two white benches far left, in front of the glass base'])
add('bench-qA-nw2', 'bench', -303.5, 246.2, heading=110, sub='white slatted backed bench', conf='photo+ortho',
    ev=[ORTHO + ': light bar on the outer edge of the ring walk', C['A_N'] + ': two white benches far left, in front of the glass base'])

# ---- benches from Mapillary map features seen in 2026 panoramas (Leon St, 2026-11-23). The map feature position is
# Mapillary's multi-image fix; G2's own two-panorama triangulation agrees within 1 m.
BK26 = 'Mapillary 1629599392298434 and 1478939990838726 (Leon St panoramas, 2026-11-23)'
add('bench-BK-door', 'bench', -166.62, 300.56, heading=50, sub='white slatted backed benches, two side by side', conf='photo 2026 + map feature',
    ev=['Mapillary map feature 1442735394692797 (bench, 2026-11-23; images 1878325046915919, 1478939990838726, 1919095629081804, 1629599392298434)',
        BK26 + ': two white benches against the Behrakis front, left of the entrance; triangulated (-166.1, 299.8)'],
    note='heading approx. (+-30 deg): backs to the Behrakis front, facing the forecourt / Leon St', count=2, gap=2.0)

# ---- bins
add('bin-C-door', 'litter bin', -266.7, 288.9, heading=8, sub='twin solar compactor bins: two dark units side by side, the left one with a blue recycling panel',
    conf='photo (+-1 m from the door)', ev=[C['C'] + ': twin units immediately right of the door',
    'Northeastern accessible entrance WVC (-265.06, 289.63)'])
add('bin-ruggles-strip', 'litter bin', -190.3, 400.4, sub='dark green square litter receptacle', conf='photo 2026 + map feature',
    ev=['Mapillary map feature 1442735521359451 (trash can, 2026-11-23; images 1174703745017655, 1529412895638172, 1727112832322438) at (-190.07, 396.3)',
        'Mapillary 1174703745017655: the bin stands on the sidewalk slab at its back edge, against the lawn'],
    note='on the Ruggles St sidewalk at its back edge, 0.3 m outside the site mask: the map feature point lies 3.5 m into the '
         'lawn, the photo puts it on the sidewalk; y left to the street surface')
ITEMS[-1]['y'] = None

# ---- sightings: items seen in photos whose position the ortho does not confirm (approximate, accuracy_m).
# S4 may place them (at the nearest free spot on the named edge) or skip them.
SIGHT = []
def sight(type_, x, z, acc, sub, ev, where, heading=None, count=1, gap=None):
    SIGHT.append({'type': type_, 'subtype': sub, 'x': round(x, 1), 'z': round(z, 1), 'accuracy_m': acc, 'count': count, 'gap': gap,
                  'heading_deg': heading, 'base': 'grade', 'y': round(surface(x, z, 'grade'), 2), 'in_mask': in_mask(x, z), 'where': where, 'evidence': ev})
sight('bollard light', -280.0, 275.8, 3, 'black cylindrical bollard light, ~1 m, louvred head', [C['A_N']],
      'quad A diagonal walk, west side, near its south end (beside the walk, on the lawn)')
sight('bollard light', -279.0, 262.0, 5, 'black cylindrical bollard light, ~1 m', [C['A_N']],
      'quad A diagonal walk, east side, mid-way (on the lawn)')
sight('bollard light', -292.0, 278.0, 4, 'black cylindrical bollard light, ~1 m', [C['A_S'], ORTHO + ': dark speck south of the cross walk'],
      'quad A cross walk (WV A South door to the diagonal walk), lawn edge', count=3, gap=8.0)
sight('bollard light', -271.0, 252.0, 5, 'steel bollard lights, ~1.1 m', [C['A_N']],
      'quad A, inner edge of the ring walk, east side', count=2, gap=10.0)
sight('bollard light', -265.5, 258.0, 5, 'black bollard lights, ~1 m', [C['B']],
      'walk along the WV B base, facing quad A', count=3, gap=8.0)
sight('bollard light', -284.0, 289.0, 4, 'black bollard light, ~1 m', [C['C']], 'lawn corner south of quad A, by the asphalt ring')
sight('bollard light', -213.0, 283.5, 5, 'black bollard lights, ~0.9 m', [C['F']], 'lawn strip along the WV F front (2008 photo; the 2023 ortho shows a paved plaza there: may be gone)', count=2, gap=8.0)
sight('bench', -306.5, 272.0, 4, 'white slatted backed bench', [C['A_S']], 'beside the big tree at the WV A South quad door')
sight('bench', -256.0, 288.5, 3, 'white slatted backed bench', [C['C']], 'WV C forecourt, in front of the east planting bed')
sight('bench', -283.0, 291.0, 5, 'white slatted backed bench', [C['C']], 'planting bed edge along the curved WV C lo-rise')
sight('bench', -292.0, 289.5, 5, 'white slatted backed bench', [C['C']], 'south lawn edge by the asphalt ring (a blue chair beside it)')
sight('bench', -264.5, 262.0, 5, 'white slatted backed benches', [C['B']], 'walk along the WV B base', count=2, gap=4.0)
sight('bench', -214.0, 283.0, 5, 'white slatted backed benches (2008 photo)', [C['F']], 'WV F front, west part (2008 photo; may be gone, see the ortho)', count=3, gap=2.3)
sight('bench', -180.5, 305.5, 4, 'aluminium curved-back benches with arm rests', [C['BK']], 'Behrakis entrance forecourt, left of the door (2008 photo; superseded by bench-BK-door, 2026)', count=2, gap=2.2)
sight('litter bin', -292.0, 231.5, 4, 'solar compactor pair: a dark unit with a blue recycling unit', [C['A_N']], 'quad A north end, by the passage through WV A North')
sight('litter bin', -177.0, 304.5, 3, 'round black slatted metal bin', [C['BK']], 'between the two Behrakis wave racks (2008 photo)')
sight('litter bin', -187.5, 275.0, 5, 'black bin (2008 photo)', [C['F']], 'beside the WV F corner door (2008 photo)')
sight('litter bin', -167.6, 301.8, 3, 'dark square litter receptacle', [BK26],
      'beside the Behrakis door benches (bench-BK-door), on the entrance side (2026)')
sight('litter bin', -175.6, 283.4, 4, 'dark square litter receptacle',
      [BK26 + ': triangulated (-176.8, 282.9)', 'Mapillary map feature 1462616871256058 (trash can, 2017-10) at (-174.44, 283.86)'],
      'beside the tree at the west end of the WV F front lawn, on the walk side (2026)')
sight('bench', -189.0, 268.0, 6, 'white slatted backed bench', [BK26 + ': in front of the WV F glazed base, two-panorama fix poor (10 deg)'],
      'WV F front, by the east entrance (2026): position uncertain, not for placement')
sight('movable chair', -178.0, 270.0, 6, 'Adirondack chairs (blue, orange), movable', [BK26],
      'WV F front lawn, north-east part (2026); positions change')
sight('movable chair', -287.0, 262.0, 8, 'Adirondack chairs (green, blue, orange, white), movable', [C['A_N'], C['A_S'], C['B'], ORTHO],
      'quad A lawns (the ortho shows 10-14 chairs in small groups); positions change', count=12)
sight('bollard', -252.0, 358.0, 5, 'yellow steel pipe bollards, about 1 m, two flanking the security booth and two flanking a yellow gate pedestal',
      ['Mapillary 822293535377450 (2021-02)', 'Mapillary map feature 1307454020163576 at (-252.61, 360.34), typed trash can: it is the yellow gate pedestal'],
      'security booth at the walk entrance from Ruggles St, against the building front; position uncertain, not for placement', count=4)
SIGHT[-1]['place'] = False

OUT = {
    'note': 'generated by research/buildings/site-west-village-south/furniture.py; do not edit by hand',
    'site': 'site-west-village-south',
    'owner_of_items': 'streetscape/lamps-furniture (S4) places every item; the site GLB models none of them',
    'coords': 'game metres, x east, z south, y up. heading_deg = compass bearing the item front faces (0 = north = -z, 90 = east = +x); '
              'benches and racks run along heading_deg +- 90; null = not documented (align with the nearest walk edge). '
              'base grade: y is the site walk field (lawns: the raised field); base deck: the roof-garden paver level.',
    'masks': {
        'doc': 'The site surface: plan.json "masks" (even-odd over all rings: a point is site ground when it lies inside an odd '
               'number of rings) plus the roof-garden "deck" polygons on the garage roof (y = deck_y). Suppress rule-based '
               'lamps / benches / bins / bollards / racks inside them; place "items" (and, at S4\'s choice, "sightings") instead. '
               'Source of truth: src/world/b/westvillage/_site-west-village-south/plan.json (same rings).',
        'rule': 'even-odd',
        'rings': PLAN['masks'],
        'deck': D['polys'],
        'deck_y': D['y'],
    },
    'items': ITEMS,
    'sightings': SIGHT,
    'not_in_site': [
        {'what': 'double-acorn post lamps (two globes, ornate black post) on the Ruggles St north sidewalk',
         'evidence': ['Mapillary 924940501628639', 'Mapillary 479578060026660', SL + ' points along Ruggles St'],
         'owner': 'S2 sidewalk / S4 street lamps'},
        {'what': 'freestanding blue-light tower at (-312.36, 325.34), Northeastern OBJECTID 210', 'owner': 'outside the site masks (Tavern drive side)'},
        {'what': 'security booth (blue, glazed) at the brick walk entrance from Ruggles St', 'evidence': ['Mapillary 924940501628639', 'Mapillary 605348044268287', 'Mapillary 822293535377450'],
         'owner': 'not modelled yet (a small building, not furniture)'},
    ],
    'drawn_by_s4': [
        {'what': 'white metal bench on the Behrakis / WV F walk at (-178.55, 289.88)', 'evidence': ['Mapillary map feature 287034197552947 (2017-10 to 2026-11)', BK26],
         'note': 'inside the site masks; in the S4 photo list, which the masks do not suppress: not repeated here so it is drawn once'},
        {'what': 'dark wood bench on the Ruggles St lawn strip at (-182.67, 397.74)', 'evidence': ['Mapillary map feature 456106426953588 (2024-04 to 2025-10)'],
         'note': 'inside the site masks; in the S4 photo list: not repeated here'},
    ],
    'mapillary_before_2019': 'map features inside the masks seen only in 2017-2018 (not used): benches 1535630197223490 (-332.4, 323.4), '
                             '1462616901256055 (-187.6, 292.8); trash cans 958478678587665 (-260.0, 345.1), 1462616854589393 (-171.6, 306.4)',
    'no_evidence': 'No Mapillary images inside quad A, the B/F/C quad or on the roof garden; the Commons photos and the ortho are '
                   'the only interior evidence. Lamps inside quad A: none in the city inventory; the photos show bollard lights there.',
}
json.dump(OUT, open(ARGS.get('--out', os.path.join(HERE, 'furniture.json')), 'w'), indent=1)
print('items', len(ITEMS), 'sightings', len(SIGHT), 'outside mask:', [i['id'] for i in ITEMS if not i['in_mask']])
