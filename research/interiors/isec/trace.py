"""ISEC interior: trace of the official event-venue plan + georeference -> research/interiors/isec/plan.json (OWNED BY THE ISEC LEAD).

Run:  python3 -I research/interiors/isec/trace.py [--overlay]
  --overlay  also writes research/raw/interiors/isec/overlay/overlay-plan.png (plan raster warped into plan (u,v) over the
             exterior outline; reference only, git-ignored).

Source plan (REFERENCE ONLY, never commit): eventvenues.sites.northeastern.edu/files/2025/01/ISEC-Atrium_Layouts.pdf
(served by bpb-us-e1.wpmucdn.com), page 1 "ISEC Atrium Lecture", embedded raster extracted with pdfimages ->
research/raw/interiors/isec/plans/img-000.jpg (2160 x 1623 px). All pixel coordinates below are in that raster.
Scale bar (10 ft) measured on the 300 dpi page render: 195 px -> 64.0 px/m at 300 dpi -> 46.1 px/m in img-000 (216 ppi).
Furniture check: the gold banquet tables are 112 px = 2.43 m (8-ft tables, 3 chairs a side), door leaves 0.85-0.95 m.

Plan coordinates (u, v): u along the chord of the lab-block/atrium interface (exterior IFACE) from its NW end
(163.6, 218.3) toward the SE end (203.8, 252.8); v perpendicular, positive INTO the atrium (toward SW).
World: W(u, v) = O + u*TU + v*NV (x east, z south). This frame is right-handed in (x, z): local +X = +u, local +Z = +v.

Exterior reference (READ ONLY): src/world/b/columbus/isec.js. Its drum curve (Chaikin x3 + 0.36 m resample of FULL[11..41]
minus the OSM notch), outward normals, ground-glass offset GL0 = -3.2 m and door frames (doorAt) are re-computed here
exactly as the exterior does, so the interior's drum-side wall follows the exterior's glass line.
"""
import json, math, pathlib, re, sys

ROOT = pathlib.Path(__file__).resolve().parents[3]
RAW = ROOT / 'research/raw/interiors/isec'
EXT = (ROOT / 'src/world/b/columbus/isec.js').read_text()

def _arr(name):
    return json.loads(re.search(r'const %s = (\[\[.*?\]\]);' % name, EXT).group(1))

FULL = _arr('FULL'); LAB = _arr('LAB'); IFACE = _arr('IFACE')
FLOORS = json.loads(re.search(r'const FLOORS = (\[[^\]]*\]);', EXT).group(1))
ATR_ROOF = float(re.search(r'const ATR_ROOF = ([\d.]+);', EXT).group(1))
GL = float(re.search(r'const GL = (-?[\d.]+);', EXT).group(1))
GL0 = float(re.search(r'const GL0 = (-?[\d.]+);', EXT).group(1))

# ---------------------------------------------------------------- plan frame
O = tuple(IFACE[0]); _E = tuple(IFACE[-1])
_L = math.dist(O, _E)
TU = ((_E[0] - O[0]) / _L, (_E[1] - O[1]) / _L)
NV = (-TU[1], TU[0])                       # (-0.651, 0.759): toward SW = into the atrium

def W(u, v):
    return (O[0] + TU[0] * u + NV[0] * v, O[1] + TU[1] * u + NV[1] * v)

def UV(x, z):
    dx, dz = x - O[0], z - O[1]
    return (dx * TU[0] + dz * TU[1], dx * NV[0] + dz * NV[1])

# ---------------------------------------------------------------- exterior drum (port of isec.js)
def point_in_poly(x, z, poly):
    inside = False; n = len(poly)
    for i in range(n):
        (a, b), (c, d) = poly[i], poly[(i + 1) % n]
        if (b > z) != (d > z) and x < a + (z - b) * (c - a) / (d - b): inside = not inside
    return inside

def _lerp(a, b, t):
    return (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)

def smooth_resample(pts, iters, step):
    p = [tuple(q) for q in pts]
    for _ in range(iters):
        o = [p[0]]
        for i in range(len(p) - 1):
            o += [_lerp(p[i], p[i + 1], 0.25), _lerp(p[i], p[i + 1], 0.75)]
        o.append(p[-1]); p = o
    out = [p[0]]; acc = 0.0
    for i in range(1, len(p)):
        a = out[-1]; b = p[i]; L = math.dist(a, b)
        while acc + L >= step:
            t = (step - acc) / L; q = _lerp(a, b, t); out.append(q)
            a = q; L = math.dist(a, b); acc = 0.0
        acc += L
    if acc > step * 0.3: out.append(p[-1])
    else: out[-1] = p[-1]
    return out

OUTER = [q for i, q in enumerate(FULL[11:42]) if i != 24 - 11]
C = smooth_resample(OUTER, 3, 0.36)
N = []
for i in range(len(C)):
    a = C[max(0, i - 1)]; b = C[min(len(C) - 1, i + 1)]
    tx, tz = b[0] - a[0], b[1] - a[1]; L = math.hypot(tx, tz) or 1
    N.append([tz / L, -tx / L])
_m = len(C) // 2
if point_in_poly(C[_m][0] + N[_m][0] * 0.8, C[_m][1] + N[_m][1] * 0.8, FULL):
    N = [[-n[0], -n[1]] for n in N]
CUM = [0.0]
for i in range(1, len(C)): CUM.append(CUM[-1] + math.dist(C[i], C[i - 1]))

def endW(i):
    return min(1.0, CUM[i] / 3, (CUM[-1] - CUM[i]) / 3)

def at(i, d):
    return (C[i][0] + N[i][0] * d, C[i][1] + N[i][1] * d)

def gl0_offset(i):
    return GL + (GL0 - GL) * endW(i)        # ground glass: GL0 mid-drum, tapering to GL over the last 3 m

GLASS0 = [at(i, gl0_offset(i)) for i in range(len(C))]       # exterior ground-floor glass line (world)
GLASS_UP = [at(i, GL) for i in range(len(C))]                 # upper curtain wall line (world)

def door_at(x, z):
    bi = min(range(len(C)), key=lambda i: math.hypot(C[i][0] - x, C[i][1] - z))
    i0, i1 = max(0, bi - 4), min(len(C) - 1, bi + 4)
    a, b = at(i0, GL0 + 0.1), at(i1, GL0 + 0.1)
    return bi, a, b

# ---------------------------------------------------------------- plan raster features (img-000 px)
PX_PER_M = 46.1
COLUMNS_IFACE = [(642, 316), (1067, 301), (1497, 328)]       # round columns under the lab block's atrium face
EAST_DOOR_PX = (1885, 497)                                   # upper east door (hinge side of the swing at y 475-515)
EAST_DOOR_WORLD = ((202.1 + 200.2) / 2, (253.7 + 254.9) / 2) # exterior recess door frame centre
OUTLINE_PX = [                                                # atrium ground-floor event boundary, clockwise in the image
    (110, 281), (200, 265), (420, 234), (600, 216), (800, 203), (1000, 197), (1200, 200), (1500, 214), (1700, 238), (1917, 267),
    (1898, 470), (1875, 670), (1865, 760), (1943, 770), (1940, 880), (1888, 1135), (1873, 1155),
    (1720, 1098), (1735, 1010), (1755, 960), (1745, 925), (1700, 905), (1665, 910), (1565, 962), (1400, 1025), (1205, 1098),
    (1228, 1148), (1200, 1165), (1090, 1208), (980, 1258), (905, 1292), (890, 1258), (825, 1290), (790, 1320), (775, 1427),
    (600, 1400), (210, 1460), (140, 1030), (510, 940), (550, 1000), (520, 970), (440, 865), (385, 825),
    (354, 638), (276, 642), (256, 534), (235, 536), (210, 388), (231, 382), (226, 354), (125, 371)]
# the polygon above runs around the classroom box on the SW (it is inside the boundary in the drawing); the box is a separate room:
BOX_PX = [(140, 1030), (510, 940), (550, 1000), (585, 1090), (600, 1375), (210, 1460)]
CONCRETE_WALL_PX = [(385, 825), (440, 865), (480, 910), (520, 970), (550, 1020), (575, 1080), (585, 1090)]   # board-formed curved wall
STAIR_W_PX = [(275, 650), (355, 640), (380, 820), (310, 832)]   # straight stair, first treads; rises toward -u (west), out of the plan
HELIX_PX = {'loop_centre': (860, 1035), 'r_outer_px': 125, 'r_eye_px': 48,
            'tail': [(1205, 860), (1150, 822), (1040, 880), (960, 900), (860, 940), (800, 980)],
            'treads': [[(1150, 830), (1205, 865)], [(1120, 870), (1185, 910)], [(1095, 910), (1160, 950)]]}
CAFE_PX = {'storefront': [(1205, 1098), (1228, 1148), (1200, 1165), (1090, 1208), (980, 1258), (905, 1292), (890, 1258), (825, 1290), (790, 1320), (775, 1427)],
           'east_curve': [(1565, 962), (1665, 910), (1700, 905), (1745, 925), (1755, 960), (1735, 1010), (1720, 1098)],
           'seating_rect': [(1210, 800), (1675, 615), (1775, 860), (1280, 1050)]}
DOORS_TOP_PX = [245, 560, 680, 1015, 1130, 1445, 1565, 1890]       # classroom door swings along the top wall (x)
DOOR_TL_PX = [(178, 268), (160, 362)]                               # NW vestibule doors (out to the west corridor)
EAST_ENTRY_PX = [(1940, 880), (1888, 1135)]                         # 4-leaf entrance in the east glass (no exterior door yet)
EAST_GLASS_DOOR_PX = [(1880, 570), (1870, 665)]                     # dotted (glass) door pair, east wall
INFO_DESK_PX = [(480, 868), (545, 840), (590, 935), (520, 965)]
COLUMNS_EAST_PX = [(1918, 860), (1860, 1127)]
FURN_PX = {
    'lounge_red_top': [(290, 268), (550, 250), (1590, 258), (1845, 280)],          # red armchairs + purple side tables (2 runs, ends)
    'lounge_dark': [[(720, 205), (990, 330)], [(1155, 205), (1415, 330)]],          # 'Existing Colored Furniture' clusters (bboxes)
    'tables_8ft': [[(710, 382), (822, 432)], [(855, 382), (967, 432)], [(1147, 380), (1259, 430)], [(1291, 380), (1403, 430)]],
    'sofa_groups': [[(275, 310), (525, 505)], [(1550, 310), (1805, 505)]],
}

# ---------------------------------------------------------------- fit: px -> plan (u, v), fixed scale
def iface_v(u):
    """v of the exterior IFACE polyline at plan u (IFACE bulges to negative v in the middle)."""
    P = [UV(*p) for p in IFACE]
    for (a, b), (c, d) in zip(P, P[1:]):
        if a <= u <= c: return b + (d - b) * (u - a) / (c - a)
    return P[0][1] if u < P[0][0] else P[-1][1]

def make_tf(phi, u0, v0, s=PX_PER_M):
    c, si = math.cos(phi), math.sin(phi)
    def f(px, py):
        x, y = px / s, py / s
        return (u0 + c * x - si * y, v0 + si * x + c * y)
    return f

def fit():
    best = None
    tu, tv = UV(*EAST_DOOR_WORLD)
    for k in range(-400, 401):
        phi = math.radians(k * 0.02)
        f0 = make_tf(phi, 0, 0)
        du, dv = f0(*EAST_DOOR_PX)
        u0, v0 = tu - du, tv - dv           # east door matched exactly; columns decide phi and the v offset check
        f = make_tf(phi, u0, v0)
        res = [f(*p)[1] - iface_v(f(*p)[0]) for p in COLUMNS_IFACE]
        cost = sum(r * r for r in res)
        if best is None or cost < best[0]: best = (cost, phi, u0, v0, res)
    return best

def main(argv):
    cost, phi, u0, v0, res = fit()
    f = make_tf(phi, u0, v0)
    P = lambda pts: [list(map(lambda q: round(q, 3), f(*p))) for p in pts]
    # exterior doors (world) -> plan
    ext_doors = {}
    for did, (x, z) in {'west': (149.0, 231.0), 'cafe': (181.0, 264.4)}.items():
        bi, a, b = door_at(x, z)
        ext_doors[did] = {'i': bi, 'frame_world': [a, b], 'frame_uv': [UV(*a), UV(*b)], 'normal_world': N[bi]}
    ext_doors['east_recess'] = {'frame_world': [[202.1, 253.7], [200.2, 254.9]], 'frame_uv': [UV(202.1, 253.7), UV(200.2, 254.9)]}
    # independent checks (not used in the fit)
    checks = {}
    tl = f(*OUTLINE_PX[0]); checks['plan_west_edge_u'] = round(tl[0], 2)
    box_s = f(210, 1460); checks['box_SW_corner_uv'] = [round(q, 2) for q in box_s]
    # nearest exterior ground glass distance for the box's south corner and the SE glass bits of the plan
    def glass_dist(uv):
        x, z = W(*uv)
        return min(math.hypot(x - g[0], z - g[1]) for g in GLASS0)
    checks['dist_to_ext_ground_glass'] = {name: round(glass_dist(f(*p)), 2) for name, p in
        {'box_SW_corner': (210, 1460), 'drum_glass_dotted_W_end': (600, 1400), 'drum_glass_dotted_E_end': (775, 1427),
         'SE_glass_W_end': (1720, 1098), 'SE_glass_E_corner': (1873, 1155)}.items()}
    plan = {
        'note': 'GENERATED by research/interiors/isec/trace.py from the official ISEC Atrium layouts PDF (img-000); do not edit by hand.',
        'frame': {'O': O, 'TU': TU, 'NV': NV, 'rotY': math.atan2(-TU[1], TU[0]),
                  'doc': 'W(u,v) = O + u*TU + v*NV (world x east, z south). local +X = +u, local +Z = +v (right-handed in x,z).'},
        'fit': {'px_per_m': PX_PER_M, 'phi_deg': round(math.degrees(phi), 3), 'u0': round(u0, 3), 'v0': round(v0, 3),
                'control': {'east_door': {'px': EAST_DOOR_PX, 'world': EAST_DOOR_WORLD, 'residual_m': 0.0, 'role': 'translation (exact)'},
                            'columns_on_IFACE': {'px': COLUMNS_IFACE, 'residual_v_m': [round(r, 3) for r in res], 'role': 'rotation'}},
                'rms_columns_m': round(math.sqrt(cost / len(res)), 3), 'checks': checks},
        'levels': {
            'grade': {'y': 0.0, 'src': 'game ground / plaza'},
            'floor': {'y': 0.05, 'src': 'atrium terrazzo finish (5 cm above grade, no z-fight with terrain); WALK_ top'},
            'sill': {'y': 0.15, 'src': 'door thresholds (isec-bridge Y_END = 0.15 at the west entrance)'},
            'soffit_lab': {'y': 4.6, 'src': 'wood ceiling under the lab block over the classroom frontage (photos ISEC_Atrium, neu_4f18: soffit ~1.2 m below L2 slab)'},
            'L2': {'y': FLOORS[0], 'src': 'exterior FLOORS[0] (aluminium band 5.8)'},
            'L3': {'y': FLOORS[1], 'src': 'exterior FLOORS[1]'}, 'L4': {'y': FLOORS[2], 'src': 'exterior FLOORS[2]'},
            'L5': {'y': FLOORS[3], 'src': 'exterior FLOORS[3]'}, 'L6': {'y': FLOORS[4], 'src': 'exterior FLOORS[4]'},
            'slab_soffit_drop': {'y': 0.55, 'src': 'interior slab depth; exterior wood soffit planes sit at level-0.45 (hidden inside)'},
            'atrium_ceiling': {'y': ATR_ROOF - 0.45, 'src': 'wood slat ceiling under the exterior atrium roof (28.3)'},
            'roof': {'y': ATR_ROOF, 'src': 'exterior ATR_ROOF'},
        },
        'exterior': {
            'GL': GL, 'GL0': GL0, 'floors': FLOORS, 'atr_roof': ATR_ROOF,
            'iface_uv': [list(map(lambda q: round(q, 3), UV(*p))) for p in IFACE],
            'drum_glass0_uv': [list(map(lambda q: round(q, 3), UV(*p))) for p in GLASS0],
            'drum_glass_up_uv': [list(map(lambda q: round(q, 3), UV(*p))) for p in GLASS_UP],
            'drum_outline_uv': [list(map(lambda q: round(q, 3), UV(*p))) for p in C],
            'full_uv': [list(map(lambda q: round(q, 3), UV(*p))) for p in FULL],
            'skylights_world': [[173.4, 229.6, 8, 9], [184.6, 238.4, 10.5, 11], [193.0, 246.6, 8, 9]],
            'skylights_uv': [list(map(lambda q: round(q, 3), UV(x, z))) + [a, b] for x, z, a, b in [[173.4, 229.6, 8, 9], [184.6, 238.4, 10.5, 11], [193.0, 246.6, 8, 9]]],
            'doors': ext_doors,
        },
        'plan_uv': {
            'outline': P(OUTLINE_PX), 'box': P(BOX_PX), 'concrete_wall': P(CONCRETE_WALL_PX), 'stair_w_first_treads': P(STAIR_W_PX),
            'helix': {'loop_centre': list(map(lambda q: round(q, 3), f(*HELIX_PX['loop_centre']))),
                      'r_outer': round(HELIX_PX['r_outer_px'] / PX_PER_M, 2), 'r_eye': round(HELIX_PX['r_eye_px'] / PX_PER_M, 2),
                      'tail': P(HELIX_PX['tail']), 'treads': [P(t) for t in HELIX_PX['treads']]},
            'cafe_storefront': P(CAFE_PX['storefront']), 'cafe_east_curve': P(CAFE_PX['east_curve']), 'cafe_seating': P(CAFE_PX['seating_rect']),
            'doors_top_u': [round(f(x, 230)[0], 2) for x in DOORS_TOP_PX], 'doors_nw': P(DOOR_TL_PX),
            'east_entry': P(EAST_ENTRY_PX), 'east_glass_door': P(EAST_GLASS_DOOR_PX), 'east_door': P([EAST_DOOR_PX]),
            'columns_iface': P(COLUMNS_IFACE), 'columns_east': P(COLUMNS_EAST_PX), 'info_desk': P(INFO_DESK_PX),
            'furniture': {k: ([P(b) for b in v] if isinstance(v[0], list) else P(v)) for k, v in FURN_PX.items()},
        },
    }
    plan['bcdc'] = {
        'source': 'BPDA/BCDC Briefing Package, ISEC (Payette, 2013), Figures 3-11 Level One Plan (pdf p.31) + 3-12 Level Two Plan (p.32), scale 1/32"=1\'-0" (reduced); raw: research/raw/interiors/isec/bpda/isec_bcdc.pdf (www.bostonplans.org)',
        'fit_p300': {'px_per_m': 31.421, 'phi_deg': 5.914, 'u0': -17.886, 'v0': -39.802,
                     'control': 'least squares on 3 IFACE columns + auditorium NE corner + west stair foot (event-plan uv); residuals 0.87/0.24/0.62/1.07/0.40 m (rms 0.70 m); scale bar says 30.70 px/m (-2.3 %)'},
        'use': 'TOPOLOGY ONLY for the west part (u < 16): it is a pre-construction schematic. East of u 16 the as-built event plan wins (BCDC helix is ~10 m E of the as-built one, its envelope is 2-3 m larger to the S/W than the exterior)',
        'findings': ['L1 west: auditorium (tiered, stage W, AV E) fills the drum W of the atrium; back-of-house rooms + the wide west stair between it and the lab block; loading dock + staging in the NW (outside the atrium); the event plan NW vestibule doors open onto the BCDC back-of-house corridor',
                     'L1 print room with a glass front on the atrium = the event plan west wall glass (u 16.2..16.9, v 1.05..3.42)',
                     'L2 (2013 concept): bridge entry at L2 on the W between lab block and drum; the as-built bridge (2019, lane A) ramps to a GRADE west door instead -> ground west door kept, no L2 bridge door',
                     'L2: west stair (two runs, "DN") arrives at the W end of the lab-side L2 floor; drum side of L2 = ring of offices with a corridor on the atrium side + pods; consistent with the walkable L2 proposal (drum-side corridor/balcony + W end plate)',
                     'L2 lab side: BCDC has a ~4 m study-seating balcony in front of the lab block; the as-built photos show the lab curtain wall on IFACE with the wood arcade soffit at 4.6 -> not adopted'],
    }
    plan['layout'] = layout(plan)
    out = ROOT / 'research/interiors/isec/plan.json'
    out.write_text(json.dumps(plan, indent=1))
    print('[fit] phi %.3f deg, u0 %.2f, v0 %.2f, column residuals %s m, rms %.3f m' % (math.degrees(phi), u0, v0, [round(r, 2) for r in res], math.sqrt(cost / 3)))
    print('[checks]', json.dumps(checks))
    print('[out]', out)
    if '--overlay' in argv: overlay(f, plan)

def _inset_line(pts_world, d):
    """offset an open world polyline by d to its LEFT (a->b) using per-vertex averaged normals"""
    out = []
    n = len(pts_world)
    for i in range(n):
        a = pts_world[max(0, i - 1)]; b = pts_world[min(n - 1, i + 1)]
        tx, tz = b[0] - a[0], b[1] - a[1]; L = math.hypot(tx, tz) or 1
        out.append((pts_world[i][0] - tz / L * d, pts_world[i][1] + tx / L * d))
    return out

def _r(pts):
    return [[round(a, 3), round(b, 3)] for a, b in pts]

def layout(plan):
    """Interpreted layout in plan (u, v) for the zone specialists. conf: 'plan' (traced), 'ext' (exterior module), 'inferred'."""
    pu = plan['plan_uv']
    # interior face of the drum ground glass: 0.15 m inside the exterior GL0 line, every 3rd sample (~1.1 m)
    idx = list(range(0, len(C), 3)) + ([len(C) - 1] if (len(C) - 1) % 3 else [])
    drum_in0 = [UV(*at(i, gl0_offset(i) - 0.15)) for i in idx]
    drum_in_up = [UV(*at(i, GL - 0.15)) for i in idx]
    e0 = at(0, GL); e1 = at(len(C) - 1, GL)
    east_conn = [(203.8, 252.8), (202.1, 253.7), (200.2, 254.9), e0]       # exterior glassWall (world), full height 0..28.3
    nw_conn = [e1, (161.3, 221.8), (162.2, 220.5), (163.6, 218.3)]
    # which side is inside? test with the drum centre
    def inset_inside(line, d=0.15):
        a = _inset_line(line, d); b = _inset_line(line, -d)
        cx, cz = W(30, 8)
        da = min(math.dist(q, (cx, cz)) for q in a); db = min(math.dist(q, (cx, cz)) for q in b)
        return a if da < db else b
    east_in = [UV(*q) for q in inset_inside(east_conn)]
    nw_in = [UV(*q) for q in inset_inside(nw_conn)]
    top = [p for p in pu['outline'][:10]]                                   # classroom frontage wall, u 13.9 .. 53.0 (plan)
    west_top = [[13.889, -4.655], [14.069, -2.684]]                        # NW notch corner (plan)
    iface = plan['exterior']['iface_uv']
    floor_poly = ([list(p) for p in drum_in0[::-1]] if drum_in0[0][0] > drum_in0[-1][0] else [list(p) for p in drum_in0])
    # floor slab outline: drum (W->E is reversed order in the exterior), east connector, frontage wall E->W, NW notch, IFACE W part, NW connector
    dr = [list(p) for p in drum_in0]                 # exterior order: index 0 = E end (recess), last = NW end
    slab = dr[::-1] + [list(p) for p in nw_in[::-1]][:0]
    slab = [list(p) for p in nw_in] [::-1]           # NW connector from IFACE start toward the drum
    slab = [[0.0, -0.15 + iface[0][1]]] + [list(p) for p in reversed(nw_in)][1:] + dr[::-1] + [list(p) for p in east_in][::-1][1:] + top[::-1] + [[13.889, -4.655], [13.9, -2.55], [0.0, -2.4]]
    L = {}
    L['frame_note'] = 'all coordinates are plan (u, v); y in metres. conf: plan = traced from the official layout, ext = exterior module, inferred = no drawing (photos/logic only)'
    L['perimeter'] = {
        'drum_in0': {'pts': _r(drum_in0), 'conf': 'ext', 'doc': 'interior face of the ground-floor drum glass, 0.15 m inside the exterior GL0 line (exterior index order: E end first, NW end last)'},
        'drum_in_up': {'pts': _r(drum_in_up), 'conf': 'ext', 'doc': 'interior face of the upper drum curtain wall (exterior GL line - 0.15), levels L2..roof'},
        'east_connector_in': {'pts': _r(east_in), 'conf': 'ext', 'doc': 'interior face of the exterior full-height glass connector at the E recess (main entry), 0..28.3'},
        'nw_connector_in': {'pts': _r(nw_in), 'conf': 'ext', 'doc': 'interior face of the exterior glass connector at the NW end of the drum'},
        'frontage': {'pts': top, 'conf': 'plan', 'doc': 'classroom frontage wall under the lab block (doors on it: doors.classroom), u 13.9 .. 53.0'},
        'iface': {'pts': iface, 'conf': 'ext', 'doc': 'lab block atrium face (exterior IFACE); ground: round columns on it; above 4.6: lab curtain wall'},
    }
    L['slab_outline'] = {'pts': _r(slab), 'conf': 'ext+plan', 'doc': 'whole ground-floor walkable footprint (shell cuts rooms out of it)'}
    def drum_slice(ua, ub):
        """drum_in0 points on the S side with ua <= u <= ub, ordered from ua to ub"""
        pts = [p for p in drum_in0 if min(ua, ub) <= p[0] <= max(ua, ub) and p[1] > 8]
        pts.sort(key=lambda p: p[0], reverse=ua > ub)
        return [list(p) for p in pts]
    def drum_west_tip():
        """drum_in0 points of the W tip from the S side (u <= 2.3) round to the NW connector, in exterior order"""
        k = next(i for i, p in enumerate(drum_in0) if p[0] <= 2.3 and p[1] > 8)
        return [list(p) for p in drum_in0[k:]]
    store = pu['cafe_storefront']                     # W end (26.4, 21.2) ... E (36.3, 14.8), listed E->W in the plan outline
    store_we = store[::-1]
    cafe = store_we + [[40.602, 13.508]] + pu['cafe_east_curve'] + drum_slice(47.4, 26.4)
    # West part (u < ~16): BCDC Level One plan (Figure 3-11, Payette 2013, schematic; see BCDC_* notes in plan['bcdc']):
    # auditorium ISEC 102 fills the drum from the west lobby (u 4) to the event plan's box east wall (u 22.9); between it and
    # the lab block: back-of-house rooms (print room with a glass front on the atrium, waste/chem/recycling rooms) around
    # the west straight stair; a 2.2 m back-of-house corridor along the lab block (v -2.4 .. -0.2) links the NW vestibule
    # doorway to the drum's west tip, where the exterior's west (bridge-side) door opens into a small lobby.
    def dedupe(P):
        out = []
        for q in P:
            if not out or math.dist(out[-1], q) > 0.05: out.append([round(q[0], 3), round(q[1], 3)])
        return out
    AUD_N = [[4.0, 11.2], [13.337, 11.596], [21.485, 10.242]]          # BCDC v ~ 11 (west) + event plan box N edge
    aud = dedupe(AUD_N + pu['box'][2:5] + drum_slice(22.7, 4.0) + [[4.0, 17.69]])
    box = aud                                                              # the event plan's "box" is the auditorium's east end
    stair_w = [[8.1, 3.45], [18.9, 3.45], [18.9, 7.6], [8.1, 7.6]]
    service = [[4.0, -0.2], [11.6, -0.2], [11.6, 3.45], [8.1, 3.45], [8.1, 7.6], [18.965, 7.554], [20.091, 8.507],
               [21.485, 10.242], [13.337, 11.596], [4.0, 11.2]]
    print_room = [[11.6, -0.2], [16.184, -0.2], [16.184, 1.062], [16.641, 1.052], [16.9, 3.42], [11.6, 3.45]]
    west_hall = dedupe([[0.15, -2.4], [13.9, -2.55], [14.069, -2.684], [16.184, -2.18], [16.184, -0.2], [4.0, -0.2], [4.0, 11.2],
                        [4.0, 17.69]] + drum_slice(4.0, 2.3) + drum_west_tip() + [list(p) for p in reversed(nw_in)][1:])
    L['rooms'] = {
        'atrium': {'poly': pu['outline'], 'conf': 'plan', 'doc': 'event boundary of the official layout = the open atrium floor (the classroom box and the cafe are separate rooms)'},
        'arcade': {'conf': 'plan', 'doc': 'strip between the frontage wall (v ~ -5) and the IFACE column line (v ~ -3..-1.4), wood soffit at levels.soffit_lab'},
        'class_box': {'poly': box, 'conf': 'SAME AS aud_102 (kept for compatibility)', 'doc': 'the event plan box is the E end of auditorium ISEC 102 (BCDC L1): use rooms.aud_102; do not build a separate box'},
        'cafe': {'poly': cafe, 'storefront': store_we, 'east_curve': pu['cafe_east_curve'],
                 'conf': 'plan (storefront, E curve) / inferred (inside)', 'doc': 'Caffe Strega: between the storefront line and the drum glass, u 26.4 .. 48.4; the exterior cafe door (doors.cafe) opens into it; counter + back bar inferred; one 3 m opening in the storefront toward the atrium (u 37.5 .. 40.5)'},
        'east_vestibule': {'conf': 'plan', 'doc': 'E end: recess door (ext) + glass door pair (plan, u ~51.5, v 4.4..6.5) + 4-leaf plaza entry (plan, v 11.2..16.7; NO exterior door yet: requests.md)'},
        'west_stair': {'poly': stair_w, 'conf': 'plan (first treads) + inferred run', 'doc': 'footprint of the straight stair (rises -u); closed under its upper part'},
        'west_hall': {'poly': west_hall, 'conf': 'BCDC L1 (schematic) + exterior; low-medium',
                      'doc': 'back-of-house corridor along the lab block (u 0.15..16.2, v -2.4..-0.2, BCDC corridor v -1.65..-0.03) from the NW vestibule doorway west to a small lobby in the drum W tip (u < 4) where the exterior west door (bridge side) opens; closed doors off it: service rooms (v -0.2), loading dock/staging (N, u ~2), auditorium rear (W wall u 4, v ~14)'},
        'aud_102': {'poly': aud, 'conf': 'BCDC L1 (W wall moved to u 4 for the west lobby) + event plan box (E end); medium',
                    'doc': 'auditorium ISEC 102 (275 seats, tiered, stage + screen at the W end, AV booth at the E end per BCDC). Closed block: outer walls, door pair on the E side (atrium, u ~22.8, v 14..16) + one on the W wall (lobby, v ~14)'},
        'service': {'poly': service, 'conf': 'BCDC L1', 'doc': 'closed back-of-house rooms (asset disposal, recycling, flammable chem, waste, cylinder storage) + the closed space under the west stair; opaque walls, 2-3 closed doors on the corridor (v -0.2, u ~6 and ~10)'},
        'print_room': {'poly': print_room, 'conf': 'BCDC L1 + event plan (glass front u 16.2..16.9, v 1.05..3.42)', 'doc': 'business print room: closed, glass front on the atrium side, closed door on the corridor (u ~14, v -0.2)'},
    }
    L['doors'] = {
        'east_recess': {'frame': _r(plan['exterior']['doors']['east_recess']['frame_uv']), 'conf': 'ext + plan (fit anchor)', 'y': 0.05},
        'west': {'frame': _r(plan['exterior']['doors']['west']['frame_uv']), 'conf': 'ext', 'y': 0.05, 'doc': 'exterior doorAt(149,231); bridge lands at y 0.15'},
        'cafe': {'frame': _r(plan['exterior']['doors']['cafe']['frame_uv']), 'conf': 'ext', 'y': 0.05, 'doc': 'exterior doorAt(181,264.4), Caffe Strega'},
        'east_plaza': {'frame': pu['east_entry'], 'conf': 'plan, no exterior door', 'doc': 'build the 4-leaf frame ON the exterior glass line (drum_in0) at the same v; lane-A request'},
        'east_glass_pair': {'frame': pu['east_glass_door'], 'conf': 'plan'},
        'classroom_u': pu['doors_top_u'], 'nw_vestibule': pu['doors_nw'],
    }
    hx = pu['helix']
    L['stairs'] = {
        'helix': {'centre': hx['loop_centre'], 'r_outer': hx['r_outer'], 'r_eye': hx['r_eye'], 'tail': hx['tail'], 'first_treads': hx['treads'],
                  'conf': 'plan (footprint) + photos', 'doc': 'white helical stair, ground -> L6; first flight sweeps from the NE tip (u 36.6, v 9.6) westward into the loop; ccw/cw from photos (circulation decides, document it)'},
        'west_straight': {'first_treads': pu['stair_w_first_treads'], 'width': 4.1, 'rise_dir': [-1, 0], 'top': 'L2', 'conf': 'plan (first treads) + photo ISEC_Atrium + inferred run',
                          'doc': 'wide straight stair beside the board-formed concrete wall, rising WEST from u 18.9 to L2 5.8 (36 x 0.161 m risers, 0.30 m treads -> top near u 8.1; a mid landing is allowed)'},
    }
    L['void'] = {
        'doc': 'open atrium above the ground floor: between the lab curtain wall (IFACE) and the drum balcony edge; u ~11 .. 48. Balcony edge default = drum_in_up offset 6.0 m inward, joined to IFACE by curved end plates; per-level variation +-1 m allowed (photos)',
        'edge_default': [[11.0, -2.6], [12.2, 2.0], [14.5, 5.5], [19.5, 9.2], [24.0, 13.6], [29.0, 18.4], [34.0, 17.6], [39.0, 16.2], [43.5, 13.6], [46.6, 9.5], [48.0, 4.0], [47.6, -1.4]],
        'conf': 'inferred from photos (neu_m0413673f, neu_m041r602r, 080924, neu_4f18) + exterior wood soffit depth 4 m',
    }
    L['walkable'] = {'ground': 'levels.floor (0.05)', 'L2': 'drum-side + end plates of L2 (5.8), reached by helix flight 1 and the west straight stair; L3..L6 visual only (COL_ stop on the helix at L2)'}
    return L

def overlay(f, plan):
    """Warp img-000 into plan (u, v) (10 px/m) and draw the exterior lines on top. Output: research/raw only."""
    from PIL import Image, ImageDraw
    src = Image.open(RAW / 'plans/img-000.jpg').convert('RGB')
    S = 10.0; U0, V0, U1, V1 = -15, -8, 62, 32
    Wd, Hd = int((U1 - U0) * S), int((V1 - V0) * S)
    # inverse similarity (plan -> px)
    phi = math.radians(plan['fit']['phi_deg']); u0, v0 = plan['fit']['u0'], plan['fit']['v0']; s = PX_PER_M
    c, si = math.cos(phi), math.sin(phi)
    # px = s * R(-phi) (uv - uv0)
    def inv(u, v):
        du, dv = u - u0, v - v0
        return (s * (c * du + si * dv), s * (-si * du + c * dv))
    # affine for PIL: output (X,Y) -> input; X = (u-U0)*S, Y=(v-V0)*S
    a = s * c / S; b = s * si / S; cc = s * (c * (U0 - u0) + si * (V0 - v0))
    d = -s * si / S; e = s * c / S; ff = s * (-si * (U0 - u0) + c * (V0 - v0))
    warped = src.transform((Wd, Hd), Image.AFFINE, (a, b, cc, d, e, ff), resample=Image.BILINEAR, fillcolor=(255, 255, 255))
    img = Image.blend(Image.new('RGB', (Wd, Hd), 'white'), warped, 0.75); dr = ImageDraw.Draw(img)
    T = lambda uv: ((uv[0] - U0) * S, (uv[1] - V0) * S)
    ex = plan['exterior']
    dr.line([T(p) for p in ex['full_uv']] + [T(ex['full_uv'][0])], fill=(0, 0, 0), width=2)
    dr.line([T(p) for p in ex['drum_glass0_uv']], fill=(0, 120, 255), width=2)
    dr.line([T(p) for p in ex['iface_uv']], fill=(255, 0, 255), width=2)
    for u, v, A, B in ex['skylights_uv']:
        r = (A + B) / 4; dr.ellipse([T((u - r, v - r)), T((u + r, v + r))], outline=(255, 160, 0), width=2)
    for k, dd in ex['doors'].items():
        a_, b_ = dd['frame_uv']; dr.line([T(a_), T(b_)], fill=(255, 0, 0), width=5)
    dr.line([T(p) for p in plan['plan_uv']['outline']] + [T(plan['plan_uv']['outline'][0])], fill=(0, 170, 0), width=1)
    for u in range(-15, 63, 5):
        dr.line([T((u, V0)), T((u, V0 + 0.6))], fill=(0, 0, 0)); dr.text(T((u + 0.1, V0 + 0.1)), str(u), fill=(0, 0, 0))
    for v in range(-5, 33, 5):
        dr.line([T((U0, v)), T((U0 + 0.6, v))], fill=(0, 0, 0)); dr.text(T((U0 + 0.7, v - 0.4)), str(v), fill=(0, 0, 0))
    o = RAW / 'overlay'; o.mkdir(parents=True, exist_ok=True)
    img.save(o / 'overlay-plan.png'); print('[overlay]', o / 'overlay-plan.png')

if __name__ == '__main__':
    main(sys.argv[1:])
