"""West campus trees (Snell / Hayden to Ryder Hall / West Village): 2024 LiDAR crowns the game was missing.

usage (repo root): python3 -I research/streets/greenery/westcampus/make_westcampus.py
  -> src/world/streetscape/greenery/westcampus.js   (runtime data: region gate, Snell exclusion, crown table)
  -> research/streets/greenery/westcampus/crowns.json (every region crown with its status, for review)

Inputs (all in the repo): westcampus/area.json (survey region, Snell exclusion X, sub-areas A-G),
research/streets/greenery/lidar_trees_2024.json (City of Boston 2024 LiDAR tree centroids; LiDAR id = index in that file,
height / radius in feet), src/world/streetscape/greenery/data.js (BPRD inventory trees with their matched LiDAR height,
unmatched LiDAR list), research/streets/groundplan.json (city planimetrics: road_poly = carriageway, Sidewalk),
src/data/osm.json (street centrelines).

Per crown inside the region (X is outside the region by construction):
- BPRD-matched crowns (an inventory tree carries the same LiDAR height within 3.2 m) are left to the inventory pass;
- segments that are not trees skip: tall and thin (h / d > 3.6) within 3 m of a building (wall edges / roof kit), masts
  (d < 2.2 m, h > 8 m), h > 28 m at a building or with a small crown; shrubs (h < 2.5 m) skip too. A crown over 28 m on
  open ground (a real tree merged with something taller) keeps its crown and is capped at 24 m;
- 'kerb' flag: the trunk stands at the kerb (crown centre over the carriageway, or in the verge / sidewalk pit within
  ~2.5 m of it, groundplan); the runtime snaps it 0.75 m behind the drawn kerb with a pit. Otherwise the crown centre is
  the trunk seed and the runtime searches <= 3 m for ground clear of buildings, paths, drawn sidewalks and colliders;
- species / evergreen only from evidence (EVID below: leaf-off BPDA 2023 ortho + Mapillary photos, reference only);
  everything else takes the runtime's default deciduous campus mix. No evergreen without evidence.
Photos / ortho are reference only: nothing of their pixels is used; only positions, species and counts.
"""
import json, math, os, re, sys
from shapely.geometry import Polygon, Point, LineString
from shapely.ops import unary_union
from shapely.strtree import STRtree

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..', '..'))
HERE = os.path.dirname(os.path.abspath(__file__))
FT = 0.3048

A = json.load(open(f'{HERE}/area.json'))
mp = lambda rings: unary_union([Polygon(r).buffer(0) for r in rings if len(r) >= 3])
REGION, EXCL = mp(A['region']), mp(A['excl'])
SUBS = {k: mp(v['poly']) for k, v in A['sub'].items()}
sub_of = lambda x, z: next((k for k, g in SUBS.items() if g.contains(Point(x, z))), None)

raw = json.load(open(f'{ROOT}/research/streets/greenery/lidar_trees_2024.json'))
L = [dict(id=i, x=t['x'], z=t['z'], h=float(t['height']) * FT, d=2 * float(t['radius']) * FT) for i, t in enumerate(raw)]
src = open(f'{ROOT}/src/world/streetscape/greenery/data.js').read()
arr = lambda nm: [float(v) for v in re.search(r'export const %s = \[([^\]]*)\]' % nm, src).group(1).split(',') if v.strip()]
TR, LI = arr('TREES'), arr('LIDAR')
bprd = [(TR[i] / 10, TR[i + 1] / 10, TR[i + 5] / 10) for i in range(0, len(TR), 7) if TR[i + 5] > 0]
lidlist = [(LI[i] / 10, LI[i + 1] / 10) for i in range(0, len(LI), 4)]
gp = json.load(open(f'{ROOT}/research/streets/groundplan.json'))
class Layer:
    # planimetric layer as rings with even-odd fill (road_poly holds whole-network rings whose blocks are further rings)
    def __init__(self, layer, bb):
        self.rings = []
        for it in gp[layer]:
            p = it['p'] if isinstance(it, dict) else it
            if len(p) < 3: continue
            xs, zs = [q[0] for q in p], [q[1] for q in p]
            if max(xs) < bb[0] or min(xs) > bb[2] or max(zs) < bb[1] or min(zs) > bb[3]: continue
            g = Polygon(p)
            if g.is_valid and not g.is_empty: self.rings.append(g)
        self.edges = [LineString(list(g.exterior.coords)) for g in self.rings]
        self.tree = STRtree(self.rings); self.etree = STRtree(self.edges)
    def contains(self, p):
        return sum(1 for j in self.tree.query(p) if self.rings[j].contains(p)) % 2 == 1
    def distance(self, p, r=12.0):
        near = self.etree.query(p.buffer(r))
        return min([self.edges[j].distance(p) for j in near], default=99.0)
BB = (REGION.bounds[0] - 30, REGION.bounds[1] - 30, REGION.bounds[2] + 30, REGION.bounds[3] + 30)
ROAD = Layer('road_poly', BB); SWALK = Layer('Sidewalk', BB)
osm = json.load(open(f'{ROOT}/src/data/osm.json'))
VEH = {'primary', 'secondary', 'tertiary', 'residential', 'unclassified', 'trunk', 'living_street', 'primary_link', 'secondary_link', 'tertiary_link'}
streets = [(r.get('name'), LineString(r['p'])) for r in osm['roads'] if r.get('t') in VEH and len(r['p']) > 1 and not r.get('tunnel')]
streets = [s for s in streets if s[1].distance(REGION) < 20]
ruggles = [g for n, g in streets if n == 'Ruggles Street']
BLD = [Polygon(b['p']).buffer(0) for b in osm['buildings'] if not b.get('far') and len(b['p']) > 2]
BLD = [g for g in BLD if g.distance(REGION) < 30]
BTREE = STRtree(BLD)
def bld_dist(p):
    near = BTREE.query(p.buffer(12))
    return min([BLD[j].distance(p) for j in near], default=99.0)

EVER, KERB, SPEC = 1, 2, 4
# ---------------------------------------------------------------- evidence (species / evergreen)
# selector -> (ARCH index, COLS index, flags, note). ARCH: 0 honeylocust 1 londonplane 2 pinoak (upright) 3 linden 4 zelkova
# 5 cherry 6 spruce (the only evergreen) 7 oak 8 willow. COLS index as in greenery/index.js (8 = conifer green).
def ruggles_north(t):
    if not (-350 < t['x'] < -180) or not ruggles: return False
    p = Point(t['x'], t['z'])
    g = min(ruggles, key=lambda g: g.distance(p))
    if g.distance(p) > 16: return False
    s = g.project(p); a = g.interpolate(max(0, s - 1)); b = g.interpolate(min(g.length, s + 1))
    ex, ez = b.x - a.x, b.y - a.y
    nx, nz = -ez, ex                      # a normal of the centreline; flip it to point north (-z)
    if nz > 0: nx, nz = -nx, -nz
    return (t['x'] - a.x) * nx + (t['z'] - a.y) * nz > 0
EVID = [
    (lambda t: t['id'] in (20345, 20346), 6, 8, EVER | SPEC,
     'Cargill Hall west walk: dense dark-green conifer crowns on the leaf-off BPDA 2023 ortho; tall dark conifer at the Cargill '
     'corner in Mapillary 1507322141244304 (2026-11-18) and 2441193296628117 (2026-11-23)'),
    (lambda t: t['id'] in (20582, 20638), 6, 8, EVER | SPEC,
     'Cabot Center west / south-west beds: conical dark conifers (spruce / fir form) in Mapillary 1620918306717514 '
     '(2026-11-23), 1115574537962177 and 1688781356172537 (2026-11-18); green crowns on the leaf-off ortho'),
    (lambda t: t['id'] == 20265, 2, 2, SPEC,
     'Forsyth St at Dockser Hall: tree in white bloom in Mapillary 775499106490886 (2021-04-29) and already in leaf on the '
     'early-spring ortho: Callery pear (inventory map: upright form, col 2)'),
    (ruggles_north, 2, 2, SPEC,
     'Ruggles St north lawn strip (West Village A South / C): double row of upright oaks holding brown leaves into late '
     'November (pin oak): Mapillary 3235479186622724 (2026-11-04), 1135538752803665 and 3168858186658119 (2026-11-23), '
     '466730417894122 (2017-10-12), 2625119527780575 (2018-07-14)'),
]
# trunk seeds read off the ortho where the trunk is not under the crown centre: Leon St east tree pits (dark squares at
# the kerb of the Leon St halls' sidewalk; the young crowns lean west over the street). Mapillary 1059635883819172
# (2026-11-23) shows the open mulch pits at the kerb.
SEED = {19975: (-142.5, 172.2), 19771: (-143.1, 183.0), 19703: (-144.0, 196.2), 19676: (-144.6, 206.6)}


def main():
    bprd_hit = set()
    for (bx, bz, bh) in bprd:
        best = None
        for t in L:
            if abs(t['x'] - bx) > 3.2 or abs(t['z'] - bz) > 3.2: continue
            dd = math.hypot(t['x'] - bx, t['z'] - bz)
            if dd < 3.2 and abs(t['h'] - bh) < 0.11 and (best is None or dd < best[0]): best = (dd, t['id'])
        if best: bprd_hit.add(best[1])
    rows, table = [], []
    for t in L:
        if not REGION.contains(Point(t['x'], t['z'])): continue
        x, z, h, d = t['x'], t['z'], t['h'], t['d']
        rec = dict(id=t['id'], x=round(x, 2), z=round(z, 2), h=round(h, 2), d=round(d, 2), sub=sub_of(x, z))
        inlist = any(abs(x - a) < 0.15 and abs(z - b) < 0.15 for a, b in lidlist)
        rec['in_data_js'] = inlist
        if t['id'] in bprd_hit: rec['status'] = 'bprd'; table.append(rec); continue
        bd = bld_dist(Point(x, z)); rec['to_building'] = round(bd, 1)
        if (h / d > 3.6 and bd < 3.0) or (d < 2.2 and h > 8) or (h > 28 and (bd < 2.0 or d < 5)):
            rec['status'] = 'not-a-tree'; table.append(rec); continue
        if h < 2.5 or d < 1.2: rec['status'] = 'shrub'; table.append(rec); continue
        if h > 28: rec['h_capped'] = 24.0; h = 24.0
        flags, sp, note = 0, -1, ''
        for sel, a, c, f, nt in EVID:
            if sel(t): sp, flags, note = a * 10 + c, flags | f, nt; break
        p = Point(x, z)
        near_st = min((g.distance(p) for n, g in streets), default=99)
        if near_st < 14:
            in_road = ROAD.contains(p); in_sw = SWALK.contains(p); dr = 0 if in_road else ROAD.distance(p)
            kerb = in_road or (in_sw and dr < 1.8) or (not in_sw and dr < 2.5 and SWALK.distance(p) < 2.5 and not beyond_sidewalk(p))
            if kerb: flags |= KERB
            rec['street'] = dict(centre=round(near_st, 1), in_road=in_road, in_sidewalk=in_sw, to_road=round(dr, 2))
        tx, tz = SEED.get(t['id'], (x, z))
        if t['id'] in SEED: flags |= KERB; rec['seed'] = [tx, tz]
        rec.update(status='west', flags=flags, sp=sp)
        if note: rec['evidence'] = note
        table.append(rec)
        rows.append([t['id'], round(x * 10), round(z * 10), round(h * 10), round(d * 10), round(tx * 10), round(tz * 10), sp, flags])
    # species evidence for crowns the earlier passes already plant (data.js LIDAR): same table, the runtime looks them up
    rows.sort(key=lambda r: r[0])
    reg = REGION.simplify(0.02, preserve_topology=True); exc = EXCL.simplify(0.02, preserve_topology=True)
    flat = lambda g: [v for x, z in list(g.exterior.coords)[:-1] for v in (round(x * 100), round(z * 100))]
    st = {}
    for r in table: st[r['status']] = st.get(r['status'], 0) + 1
    nk = sum(1 for r in rows if r[8] & KERB); ne = sum(1 for r in rows if r[8] & EVER); ns = sum(1 for r in rows if r[7] >= 0)
    hdr = ('// GENERATED by research/streets/greenery/westcampus/make_westcampus.py (do not edit by hand).\n'
           '// West campus trees (Snell / Hayden to Ryder Hall / West Village): 2024 City of Boston LiDAR crowns inside the survey\n'
           '// region (westcampus/area.json) that no inventory tree stands for. Game metres x 10 (x east, z south).\n'
           f'// {len(rows)} crowns ({nk} kerb trees, {ns} with species evidence, {ne} evergreen); region crowns: '
           + ', '.join(f'{k} {v}' for k, v in sorted(st.items())) + '.\n'
           '// WC_REGION / WC_EXCL: region (Snell exclusion X cut out) and X, flat [x, z] x 100, simplified 0.02 m.\n'
           '// WEST: stride 9 [lidarId, x, z, h, d, trunkX, trunkZ, sp, flags] (x10); lidarId = index in\n'
           '// research/streets/greenery/lidar_trees_2024.json; sp = ARCH * 10 + COLS index (-1 = default campus mix);\n'
           '// flags 1 evergreen (evidence), 2 kerb tree (pit / verge at the kerb), 4 species from photo evidence.\n')
    js = hdr + f'export const WC_REGION = [{",".join(map(str, flat(reg)))}];\n' + f'export const WC_EXCL = [{",".join(map(str, flat(exc)))}];\n'
    js += 'export const WEST = [\n' + ''.join('  ' + ','.join(map(str, r)) + ',\n' for r in rows) + '];\n'
    open(f'{ROOT}/src/world/streetscape/greenery/westcampus.js', 'w').write(js)
    json.dump(dict(note='west campus region crowns (2024 LiDAR), status: bprd = inventory tree stands for it; not-a-tree; shrub; '
                   'west = in WEST (runtime decides: planted / already represented / rejected)', evidence=[e[4] for e in EVID],
                   seeds=SEED, crowns=table), open(f'{HERE}/crowns.json', 'w'), indent=0)
    print('region crowns', len(table), st, 'WEST rows', len(rows), 'kerb', nk, 'species', ns, 'evergreen', ne)


def beyond_sidewalk(p):
    # the point lies behind a sidewalk (on the building side): the nearest sidewalk is closer than the nearest carriageway
    # and the carriageway is further than the sidewalk's far edge -> not a verge
    return SWALK.distance(p) + 1.5 < ROAD.distance(p) - 1.0


if __name__ == '__main__':
    main()
