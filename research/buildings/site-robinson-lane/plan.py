"""Layout of the rail-side service road behind Robinson Hall, Hurtig Hall and the Gainsborough Parking Garage
(Curry/Robinson rear -> Gainsborough St end). Pure python: writes src/world/b/core/_site-robinson-lane/plan.json, read by
the JS module (colliders, walkables, trees, keep-outs) and by build_blend.py (geometry).

Frame: u = metres along the NW cut wall of the SW Corridor (greenline/corridor.js), from its point at t = x - z ~ 131
(ruggles team boundary) toward the NE; v = metres from that wall line toward the NW (into campus).
Reference: owner's 360 photos rob1-rob7 (not committed), OSM service road / parking areas, BPDA massing, corridor.js.
usage: python3 research/buildings/site-robinson-lane/plan.py
"""
import json, math, os

REPO = os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))

# NW wall line of the cut (= corridor.js wallAt(i, false)), SW -> NE (node .agent/robinson/cutwall.mjs, rounded)
WALL = [(217.94, 92.91), (220.7, 90.01), (223.45, 87.11), (226.21, 84.21), (228.97, 81.31), (231.72, 78.41), (234.48, 75.52),
        (237.24, 72.62), (239.99, 69.72), (242.75, 66.82), (245.51, 63.92), (248.2, 61.04), (250.89, 58.09), (253.59, 55.14),
        (256.29, 52.18), (258.99, 49.23), (261.69, 46.28), (264.39, 43.33), (267.08, 40.37), (269.78, 37.42), (272.48, 34.47),
        (275.18, 31.51), (277.88, 28.56), (280.58, 25.61), (283.12, 22.69), (285.69, 19.63), (288.26, 16.56), (290.83, 13.5),
        (293.4, 10.43), (295.97, 7.37), (298.54, 4.3), (301.11, 1.24), (303.68, -1.83), (306.25, -4.89), (308.82, -7.96),
        (311.39, -11.02), (313.96, -14.09), (316.53, -17.15), (318.99, -20.17), (321.45, -23.33), (323.91, -26.48),
        (326.37, -29.63), (328.83, -32.79), (331.29, -35.94), (333.75, -39.1), (336.21, -42.25), (338.67, -45.4),
        (341.13, -48.56), (343.59, -51.71), (346.01, -54.82), (348.41, -58.02), (350.81, -61.23), (353.2, -64.43),
        (355.67, -67.66), (358.13, -70.81), (360.59, -73.96)]
CUM = [0.0]
for i in range(1, len(WALL)):
    CUM.append(CUM[-1] + math.dist(WALL[i - 1], WALL[i]))
LEN = CUM[-1]


def _seg(u):
    for i in range(len(WALL) - 1):
        if u <= CUM[i + 1] or i == len(WALL) - 2:
            return i


def P(u, v):
    """(u, v) -> game (x, z). Linear extrapolation past the ends."""
    i = _seg(u)
    a, b = WALL[i], WALL[i + 1]
    L = CUM[i + 1] - CUM[i]
    dx, dz = (b[0] - a[0]) / L, (b[1] - a[1]) / L
    t = u - CUM[i]
    # inward (NW) normal = (dz, -dx)
    return (round(a[0] + dx * t + dz * v, 3), round(a[1] + dz * t - dx * v, 3))


def UV(x, z):
    best = None
    for i in range(len(WALL) - 1):
        a, b = WALL[i], WALL[i + 1]
        L = math.dist(a, b)
        dx, dz = (b[0] - a[0]) / L, (b[1] - a[1]) / L
        t = max(0, min(L, (x - a[0]) * dx + (z - a[1]) * dz))
        px, pz = a[0] + dx * t, a[1] + dz * t
        d = math.dist((x, z), (px, pz))
        s = (x - px) * dz + (z - pz) * (-dx)
        if best is None or d < best[0]:
            best = (d, CUM[i] + t, s)
    return best[1], best[2]


def band(u0, u1, v0, v1, step=3.0):
    """polygon following the wall between u0..u1 at offsets v0 (wall side) .. v1; v may be callables of u"""
    f0 = v0 if callable(v0) else (lambda u: v0)
    f1 = v1 if callable(v1) else (lambda u: v1)
    n = max(1, int(math.ceil((u1 - u0) / step)))
    us = [u0 + (u1 - u0) * k / n for k in range(n + 1)]
    return [P(u, f0(u)) for u in us] + [P(u, f1(u)) for u in reversed(us)]


def uvpoly(pts):
    return [P(u, v) for u, v in pts]


def arc(cu, cv, r, a0, a1, n=6):
    """arc in uv space (angles in degrees, 0 = +u, 90 = +v)"""
    return [(cu + r * math.cos(math.radians(a0 + (a1 - a0) * k / n)), cv + r * math.sin(math.radians(a0 + (a1 - a0) * k / n))) for k in range(n + 1)]


# ------------------------------------------------------------------ cross-section
U0 = 4.0           # ruggles boundary (t = x - z ~ 131)
# QA rail pass: the footbridge ramp (columbus-garage-footbridge) occupies the wall line up to its NE end face at
# x - z = 135.55 (a = 95.85): the ivy wall / wall-foot strip start there (they used to run 3 m into the ramp from U0),
# and greenline/corridor.js's NW picket now stops at the same t.
def _u_at_t(t):
    lo, hi = 0.0, 20.0
    for _ in range(50):
        m = (lo + hi) / 2
        x, z = P(m, 0.0)
        lo, hi = (m, hi) if x - z < t else (lo, m)
    return round((lo + hi) / 2, 3)
U_W0 = _u_at_t(135.6)
U_IVY1 = 116.0     # ivy-covered fluted wall ends (rob3: concrete pier, then concrete parapet + chain-link)
U_END = 207.0      # service road meets the Gainsborough St end (ground draws Gainsborough St beyond)
WALL_T = 0.55      # fluted wall thickness (covers corridor parapet 0..0.45 + picket at 0.22)
IVY_H = 4.6        # wall height (ruggles JOIN_NOTES / photos)
STRIP1 = 1.3       # ground-cover strip at the wall foot (curbed) ... v = WALL_T..STRIP1
STALL1 = 6.8       # perpendicular stalls v = STRIP1..STALL1 (5.5 m)
ROAD1 = 13.3       # road NW curb line (6.5 m carriageway)
# garage stretch: no stalls on the rail side; mulch bed with lilies on the wall side
GBED1 = 1.9


def road_nw(u):
    """NW edge of the carriageway (stencils / lines)"""
    if u <= 170: return ROAD1 if u < 118 else (ROAD1 + (9.0 - ROAD1) * min(1, (u - 118) / 16.0))
    return 9.0 - 1.4 * min(1, (u - 170) / 32.0)


# garage faces in uv (b = S corner of the road face, c = bend, d = E corner)
GB, GC, GD = (136.9, 38.9), (169.6, 17.3), (201.9, 9.0)
def face_v(u):
    if u <= GC[0]: return GB[1] + (GC[1] - GB[1]) * (u - GB[0]) / (GC[0] - GB[0])
    return GC[1] + (GD[1] - GC[1]) * (u - GC[0]) / (GD[0] - GC[0])


def asph_nw(u):
    """NW extent of this module's asphalt (reaches under the garage beds)"""
    if u < 118: return ROAD1 + 0.3
    if u < 137: return ROAD1
    if u < 202: return face_v(u) - 1.0
    return 8.0


def wall_side(u):
    """rail-side edge of the carriageway"""
    if u < 116: return STALL1
    if u < 128: return STALL1 + (GBED1 - STALL1) * (u - 116) / 12.0
    return GBED1


PLAN = {'u0': U0, 'mats': {}, 'slabs': [], 'curbs': [], 'lines': [], 'decals': [], 'props': [], 'walls': [], 'colliders': [],
        'trees': [], 'keepOut': [], 'labels': {}}


def slab(mat, poly, y1, y0=0.0, curb=None, curb_w=0.15, curb_h=0.15, closed=True):
    PLAN['slabs'].append({'mat': mat, 'poly': poly, 'y0': y0, 'y1': y1})
    if curb:
        PLAN['curbs'].append({'pts': poly, 'closed': closed, 'w': curb_w, 'h': curb_h, 'mat': curb})


# ---- asphalt: whole road corridor + lot + gap mouth (y 0.05, above core brick fill 0.04 and ground asphalt 0.02)
ASPH_Y = 0.05
slab('asphalt', band(U0, U_END, 0.3, asph_nw, step=2.0), ASPH_Y)
# gap road between Robinson and Hurtig (OSM (238,58)->(222,29)), mouth to v ~ 34
gapW = [(37.2, 13.0), (39.6, 20.0), (44.3, 34.6)]
gapE = [(51.4, 32.6), (47.0, 19.5), (46.0, 13.0)]
slab('asphalt', uvpoly([(35.0, 13.0)] + gapW + gapE + [(47.5, 13.0)]), ASPH_Y)
# Hurtig / garage lot (OSM amenity=parking (268,-25)(286,4)(324,-44)) widened to the garage's S face
LOT = uvpoly([(108.0, 13.0), (112.0, 18.0), (121.5, 41.5), (127.6, 44.9), (136.9, 38.9), (169.6, 17.3), (172.0, 9.5), (108.0, 9.5)])
slab('asphalt', LOT, ASPH_Y)

# ---- wall-foot ground-cover strip (ivy runners) along the ivy wall, mulch + lilies in the garage stretch
LAWN_Y, MULCH_Y = 0.14, 0.12
slab('groundcover', band(U_W0, U_IVY1, WALL_T - 0.05, STRIP1), MULCH_Y, curb='granite')
slab('mulch', band(U_IVY1, U_END - 1.0, 0.4, GBED1), MULCH_Y, curb='granite')

# ---- Robinson lawn (big tree, beige cabinet + bollards, lamps): between the NW curb and Robinson's SE face
# rob = [(8.0, ROAD1), (34.2, ROAD1)] + [(35.2, 14.0)] + [UV(230.4, 56.8)] + [UV(187.2, 79.9)] + arc(8.0, ROAD1 + 5.0, 5.0, 180, 270, 4)[:-1]
slab('lawn', uvpoly([(36.6, 14.2), (34.2, ROAD1), (8.0, ROAD1)] + arc(8.0, ROAD1 + 5.0, 5.0, 270, 180, 4)[1:] + [(2.4, 30.4), (35.9, 15.3)]),
     LAWN_Y, curb='granite')
# Hurtig lawn (S part, generator enclosure, tree island at the S corner) + E part with sidewalk at the E corner
slab('lawn', uvpoly([(51.6, 32.8), (47.2, 20.0), (46.8, 17.8)] + arc(51.3, 17.8, 4.5, 180, 270, 4)[1:] + [(105.8, ROAD1), (106.6, 15.4), (60.6, 32.8)]),
     LAWN_Y, curb='granite')
# Robinson side of the gap road: narrow lawn between the gap road and Robinson's NE face
slab('lawn', uvpoly([(35.3, 15.6), (36.7, 15.3), (39.0, 21.0), (43.5, 34.2), (41.9, 35.6)]), LAWN_Y, curb='granite')
# lot islands (rob3: mulch + tall grasses, DETOUR sign)
ISL1 = uvpoly([(110.5, 15.0), (115.0, 15.0), (118.5, 24.0), (114.0, 24.0)])
slab('mulch', ISL1, MULCH_Y, curb='granite')
# garage-side planting bed along the c->d face (rob4: grasses, shrubs) and along b->c (rob3: shrubs by the door)
gb = [UV(316.4, -44.9), UV(342.5, -65.2)]
def face_off(a, b, d):
    (u0, v0), (u1, v1) = a, b
    L = math.hypot(u1 - u0, v1 - v0); nu, nv = -(v1 - v0) / L, (u1 - u0) / L   # left normal
    return [(u0 + nu * d, v0 + nv * d), (u1 + nu * d, v1 + nv * d)]
# beds hug the facade (toward the road = -v side); 1.6 m deep
def bed_along(a, b, d=1.6):
    (u0, v0), (u1, v1) = a, b
    o = [(u0, v0 - d), (u1, v1 - d)]
    return [(u0, v0 + 0.3), (u1, v1 + 0.3), o[1], o[0]]
slab('mulch', uvpoly(bed_along(UV(316.4, -44.9), UV(342.5, -65.2))), MULCH_Y, curb='granite')
slab('mulch', uvpoly(bed_along(UV(279.7, -33.8), (146.0, 33.0))), MULCH_Y, curb='granite')
slab('mulch', uvpoly(bed_along((152.0, 29.0), UV(316.4, -44.9))), MULCH_Y, curb='granite')
# kiosk bed (rob2: white kiosk + boulder + tree on mulch, against the wall) replaces two stalls
KB = band(98.5, 106.5, STRIP1 - 0.1, STALL1 - 0.6)
slab('mulch', KB, MULCH_Y, curb='granite')
# small wall-side island with tree at u~44 (rob1 right: tree in a mulch island between YMCA stalls)
TI = band(45.0, 47.6, STRIP1 - 0.1, STALL1 - 0.3)
slab('mulch', TI, MULCH_Y, curb='granite')
# granite NW road curb (open polylines) where the NW side is lawn
for a, b in [((8.0, ROAD1), (34.2, ROAD1)), ((51.0, ROAD1), (105.8, ROAD1))]:
    pass  # lawn slabs above carry their own curbs

# ---- parking stall lines (yellow) along the wall: 2.75 m stalls, perpendicular
def stall_lines(u0, u1, w=2.75, skip=()):
    u = u0
    k = 0
    while u <= u1 + 1e-6:
        if not any(a <= u <= b for a, b in skip):
            PLAN['lines'].append({'mat': 'yellow', 'a': P(u, STRIP1 + 0.2), 'b': P(u, STALL1), 'w': 0.11})
        u += w
        k += 1
# accessible stalls (blue symbol + hatched aisles) u 8..30 (rob6 / rob7), YMCA stalls beyond (rob1 / rob2)
stall_lines(8.0, 44.0)
stall_lines(48.6, 97.6)
stall_lines(107.4, 115.6)
# rail-side end line of stalls
PLAN['lines'].append({'mat': 'yellow', 'a': P(8.0, STALL1), 'b': P(115.6, STALL1), 'w': 0.10, 'dash': None, 'skip': [[44.0, 48.6], [97.6, 107.4]]})
# hatched access aisles between accessible stalls (yellow diagonal hatch) at u 10.75-13.5 and 21.75-24.5, and blue symbol stalls
HATCH = []
HATCH_U = (10.75, 21.75, 35.5)
for a in (10.75, 21.75, 35.5):
    HATCH.append([a, a + 2.75])
    for k in range(5):
        v = STRIP1 + 0.6 + k * 1.0
        PLAN['lines'].append({'mat': 'yellow', 'a': P(a + 0.15, v), 'b': P(a + 2.6, v + 0.9), 'w': 0.10})
for a in (8.0, 13.5, 19.0, 24.5, 32.75):
    PLAN['decals'].append({'tex': 'access', 'c': P(a + 1.375, STRIP1 + 3.4), 'w': 1.6, 'h': 1.6, 'rot': 'u'})
    PLAN['decals'].append({'tex': 'bluebox', 'c': P(a + 1.375, STRIP1 + 3.4), 'w': 2.1, 'h': 2.4, 'rot': 'u', 'under': True})
for a in (52.7, 60.95, 69.2, 77.45, 85.7, 107.4):
    PLAN['decals'].append({'tex': 'ymca', 'c': P(a + 1.375, STALL1 - 0.8), 'w': 2.2, 'h': 0.55, 'rot': 'u'})
# fire-lane stencils on the road near the NW curb (rob6/rob7 "FIRE LANE", rob3 "LANE"), garage ENTER (rob5)
for u in (20.0, 70.0, 150.0, 190.0):
    PLAN['decals'].append({'tex': 'firelane', 'c': P(u, road_nw(u) - 0.8), 'w': 3.6, 'h': 0.7, 'rot': 'u+'})
PLAN['decals'].append({'tex': 'enter', 'c': P(203.0, 6.0), 'w': 3.4, 'h': 0.9, 'rot': 'v'})
# yellow centre-ish edge line along the NW curb in the garage stretch (rob5: solid yellow line)
PLAN['lines'].append({'mat': 'yellow', 'a': P(170.0, road_nw(170) - 0.35), 'b': P(206.0, road_nw(206) - 0.35), 'w': 0.12})
# garage-side stalls nose-in to the b->c face (rob3 left)
gb_a, gb_b = UV(279.7, -33.8), UV(316.4, -44.9)
for k in range(1, 12):
    t = k / 12.0
    u = gb_a[0] + (gb_b[0] - gb_a[0]) * t; v = gb_a[1] + (gb_b[1] - gb_a[1]) * t
    if 146 <= u <= 152: continue
    PLAN['lines'].append({'mat': 'yellow', 'a': P(u, v - 1.7), 'b': P(u + 0.2, v - 6.6), 'w': 0.10})

# ---- walls
# ivy-covered fluted wall along the rail side (rob1, rob2, rob6, rob7)
PLAN['walls'].append({'kind': 'ivy', 'pts': [P(u, 0.0) for u in [U_W0 + k * (U_IVY1 - U_W0) / 40 for k in range(41)]],
                      't': WALL_T, 'h': IVY_H})
# concrete pier where the ivy wall ends (rob3 180)
PLAN['props'].append({'kind': 'box', 'mat': 'concrete', 'c': P(U_IVY1 + 0.5, 0.25), 'w': 1.0, 'd': 0.9, 'h': 3.2, 'rot': 'u'})
# chain-link fence on the corridor parapet from U_IVY1 to the end (rob3, rob4, rob5): posts every 3 m, top rail at 2.6
PLAN['walls'].append({'kind': 'chain', 'pts': [P(u, 0.22) for u in [U_IVY1 + k * (LEN - U_IVY1) / 30 for k in range(31)]],
                      'y0': 1.0, 'y1': 2.75, 'post': 3.0})

# ---- props
def prop(kind, u, v, **kw):
    d = {'kind': kind, 'c': P(u, v)}
    d.update(kw)
    PLAN['props'].append(d)

# lamp posts (black lantern posts, ~4.2 m): Robinson lawn edge, Hurtig lawn, garage islands
for u, v in [(14.0, ROAD1 + 0.9), (33.0, ROAD1 + 0.9), (39.0, 22.5), (58.0, ROAD1 + 0.9), (80.0, ROAD1 + 0.9), (103.0, ROAD1 + 0.9),
             (143.0, 33.9), (185.0, 12.5), (199.0, 9.0)]:
    prop('lamp', u, v)
# beige utility cabinet with 5 bollards on the Robinson lawn (rob6 +90)
prop('cabinet', 27.5, 17.6, w=2.3, d=1.0, h=1.75, rot='u')
for k, (u, v) in enumerate([(25.6, 16.0), (27.0, 15.6), (28.6, 15.6), (30.0, 16.0), (30.6, 17.6)]):
    prop('bollard', u, v)
# dark green generator enclosure along Hurtig's SE face (rob1 0 / -90) + blue tarp
prop('genset', 68.0, 27.0, w=9.5, d=2.6, h=2.4, rot={'along': [P(60.6, 32.3), P(106.4, 15.8)]})
# white nitrogen tank with chain-link pen near Hurtig's E part (rob2 180: tank with "EGS")
prop('tank', 97.0, 16.6, r=0.9, h=3.8)
# white kiosk with pitched roof, against the wall in the kiosk bed (rob2 +90)
prop('kiosk', 101.0, 3.5, w=1.9, d=1.9, h=2.4, rot='u')
prop('boulder', 104.0, 4.6, s=0.8)
# grey storage container + bench at the wall (rob1 180, left)
prop('container', 40.6, 2.6, w=2.4, d=1.6, h=2.2, rot='u')
# orange delineator posts at the lawn-island corner (rob1 -90), at the gap mouth and along the YMCA row
for u, v in [(46.6, 14.1), (47.4, 14.4), (48.2, 14.8), (49.4, 7.3), (57.6, 7.3), (66.0, 7.3)]:
    prop('delineator', u, v)
# traffic cones (rob1, rob2)
for u, v in [(55.0, 4.2), (60.5, 4.0), (88.0, 4.3), (104.6, 7.9)]:
    prop('cone', u, v)
# fire hydrants (yellow top, rob3 / rob5)
for u, v in [(121.0, 1.4), (203.5, 8.0)]:
    prop('hydrant', u, v)
# signs (post + face): accessible signs on the ivy wall (blue), DETOUR (rob3), no-right-turn (rob5), fire-lane on garage (rob4)
for u in (9.4, 14.9, 20.4, 25.9, 34.1):
    prop('wallsign', u, WALL_T + 0.03, tex='accsign', y=1.7, w=0.32, h=0.45, rot='wall')
prop('signpost', 112.5, 17.5, tex='detour', w=0.6, h=0.6, y=1.9, rot='face_u')
prop('signpost', 205.5, 1.4, tex='noright', w=0.6, h=0.6, y=2.0, rot='face_v')
PLAN['props'].append({'kind': 'facesign', 'tex': 'firelane_sign', 'c': P(186.0, 13.4), 'w': 0.55, 'h': 0.4, 'y': 1.9,
                      'face': [P(176.0, 14.2), P(196.0, 10.2)]})
# red no-parking post signs on the Robinson lawn (rob6 180)
prop('signpost', 36.0, 14.2, tex='nopark', w=0.3, h=0.45, y=1.8, rot='face_u')

# ---- construction zone at the NE end (rob5): concrete stair from the road end up to a footbridge deck over the cut
# (OSM steps (352,-76)->(357,-70), footway (357,-70)->(380,-50)), stair wrapped in a sidewalk-shed scaffold with an
# orange-edged deck, jersey barriers in front, chain-link mesh panels. Deck y = BR_Y.
BR_Y = 5.2
STAIR = {'a': P(216.5, 9.0), 'b': P(214.0, 0.6), 'w': 2.6, 'y0': 0.15, 'y1': BR_Y}      # bottom (road side) -> top (wall)
BRIDGE = {'a': P(214.0, 0.6), 'b': (380.0, -50.0), 'w': 3.2, 'y': BR_Y}
PLAN['stair'] = STAIR; PLAN['bridge'] = BRIDGE
PLAN['props'].append({'kind': 'scaffold', 'a': P(219.0, 10.0), 'b': P(212.0, -1.0), 'w': 6.0, 'h': 4.4})
# QA rail pass: the 4th barrier used to stand square across the stair foot (u 215.2..217.8) and, with the stair's side
# colliders, made the stair + footbridge unreachable; it is shifted 4.9 m NE so a 1.2 m gap is left at the stair's SW side
for u_j in (206.6, 209.8, 213.0, 217.9):
    prop('jersey', u_j, 9.6, rot='u')
# ---- trees (greenery ctx.siteTrees): big lawn trees + islands, photo positions (rob1, rob2, rob6, rob7)
def tree(u, v, a, h, d):
    x, z = P(u, v)
    PLAN['trees'].append({'x': x, 'z': z, 'a': a, 'h': h, 'd': d})
tree(17.0, 22.0, 'linden', 13.0, 11.0)       # rob6 big tree on Robinson lawn
tree(50.5, 21.0, 'linden', 13.5, 12.0)       # rob1 tree on the lawn island at Hurtig's S corner
tree(46.3, 4.2, 'honeylocust', 12.0, 10.0)   # rob1 right: tree in the wall-side island
tree(103.0, 2.4, 'londonplane', 13.0, 11.0)  # rob2: big tree beside the kiosk
tree(92.0, 18.0, 'cherry', 6.0, 5.0)         # rob7 180: small tree on Hurtig lawn
tree(114.5, 19.5, 'zelkova', 7.5, 6.0)       # rob3 lot island
tree(150.0, 22.5, 'spruce', 7.0, 3.5)        # rob3: conifer by the door
tree(176.0, 14.4, 'zelkova', 7.0, 5.0)       # rob4: young tree on the face bed
tree(124.0, 1.2, 'londonplane', 10.0, 9.0)   # rob3 180: tree at the end of the ivy wall

tree(141.0, face_v(141.0) - 0.9, 'cherry', 5.5, 4.5)       # rob3: small tree left of the garage door
tree(156.0, face_v(156.0) - 0.9, 'zelkova', 6.5, 5.0)      # rob3: shrubby tree right of the door
tree(186.0, face_v(186.0) - 0.9, 'honeylocust', 7.0, 4.5)  # rob4: young trees on the c->d bed
tree(196.0, face_v(196.0) - 0.9, 'honeylocust', 6.5, 4.0)

# ---- round 2: lot rows + curbed median island (rob3: nose-in cars both sides of a mulch island, lamp on it)
LOT_U0, LOT_U1, ROW, ISW = 120.0, 144.0, 5.3, 1.6
def lot_base(u): return road_nw(u)
isl = [(u, lot_base(u) + ROW) for u in (LOT_U0, 126.0, 132.0, 138.0, LOT_U1)]
isl += [(u, lot_base(u) + ROW + ISW) for u in (LOT_U1, 138.0, 132.0, 126.0, LOT_U0)]
slab('mulch', uvpoly(isl), MULCH_Y, curb='granite')
prop('lamp', 132.0, lot_base(132.0) + ROW + ISW / 2)
lot_stalls = []
u = LOT_U0
while u + 2.75 <= LOT_U1 + 1e-6:
    for (v0, v1, nose) in ((lot_base(u) + 0.2, lot_base(u) + ROW, +1), (lot_base(u) + ROW + ISW, lot_base(u) + 2 * ROW + ISW - 0.2, -1)):
        lot_stalls.append((u + 1.375, (v0 + v1) / 2, nose))
    u += 2.75
uu = LOT_U0
while uu <= LOT_U1 + 1e-6:
    PLAN['lines'].append({'mat': 'yellow', 'a': P(uu, lot_base(uu) + 0.3), 'b': P(uu, lot_base(uu) + ROW), 'w': 0.10})
    PLAN['lines'].append({'mat': 'yellow', 'a': P(uu, lot_base(uu) + ROW + ISW), 'b': P(uu, lot_base(uu) + 2 * ROW + ISW - 0.3), 'w': 0.10})
    uu += 2.75
PLAN['keepOut'].append(uvpoly(isl))

# ---- parked cars (consumed by life/traffic.js through ctx.siteParked): ~75 % of the stalls
import random
RP = random.Random(7)
PLAN['parked'] = []
def park(u, v, nose, p=0.75):
    if RP.random() > p: return
    x, z = P(u, v); x2, z2 = P(u, v + nose)
    L = math.hypot(x2 - x, z2 - z)
    t = RP.choice(['sedan', 'sedan', 'suv', 'suv', 'hatch', 'sedan', 'suv', 'pickup'])
    PLAN['parked'].append({'x': round(x, 2), 'z': round(z, 2), 'hx': round((x2 - x) / L, 4), 'hz': round((z2 - z) / L, 4), 'type': t})
VC = (STRIP1 + STALL1) / 2 + 0.25
acc = (8.0, 13.5, 19.0, 24.5, 32.75)
for (a, b) in ((8.0, 44.0), (48.6, 97.6), (107.4, 115.6)):
    u = a
    while u + 2.75 <= b + 1e-6:
        if not any(h <= u + 0.1 < h + 2.75 for h in HATCH_U):
            park(u + 1.375, VC, -1, 0.35 if any(abs(u - c) < 0.1 for c in acc) else 0.78)
        u += 2.75
for (u, v, nose) in lot_stalls: park(u, v, nose, 0.75)
for k in range(1, 11):   # garage nose-in stalls (between the 11 painted lines)
    t0, t1 = k / 12.0, (k + 1) / 12.0
    ua = gb_a[0] + (gb_b[0] - gb_a[0]) * (t0 + t1) / 2; va = gb_a[1] + (gb_b[1] - gb_a[1]) * (t0 + t1) / 2
    if 145 <= ua <= 153: continue
    park(ua + 0.1, va - 4.2, +1, 0.75)

# ---- QA rail pass: wall-side shuttle bus (static GLB prop, rob3/rob4: white cutaway shuttle facing NE) and the black
# pickup parked in front of it (rob3: nose to the SW) on the garage stretch, against the wall-side mulch bed
SHUTTLE = {'c': P(150.0, GBED1 + 1.45), 'head': P(151.0, GBED1 + 1.45), 'L': 7.6, 'W': 2.35, 'H': 3.0}
PLAN['props'].append({'kind': 'shuttle', **SHUTTLE})
px_, pz_ = P(134.0, GBED1 + 1.3); hx_, hz_ = P(133.0, GBED1 + 1.3)
PLAN['parked'].append({'x': round(px_, 2), 'z': round(pz_, 2), 'hx': round(hx_ - px_, 4), 'hz': round(hz_ - pz_, 4), 'type': 'pickup', 'color': 0x141516})
# ---- QA rail pass: planting beds get merged low-poly shrub / grass masses (build_blend.py -> foliage.py)
#  rob4: grasses + shrubs along the garage base beds, young shrubs in the wall-side bed; rob3: tall grasses on ISL1
PLAN['beds'] = [
    {'poly': uvpoly(bed_along(UV(316.4, -44.9), UV(342.5, -65.2))), 'density': 0.9, 'rmin': 0.35, 'rmax': 0.7, 'grass': 0.55, 'light': 0.35},
    {'poly': uvpoly(bed_along(UV(279.7, -33.8), (146.0, 33.0))), 'density': 0.8, 'rmin': 0.35, 'rmax': 0.75, 'grass': 0.45, 'light': 0.3},
    {'poly': uvpoly(bed_along((152.0, 29.0), UV(316.4, -44.9))), 'density': 0.85, 'rmin': 0.35, 'rmax': 0.75, 'grass': 0.5, 'light': 0.3},
    {'poly': band(U_IVY1 + 1.0, U_END - 2.0, 0.55, GBED1 - 0.1), 'density': 0.45, 'rmin': 0.3, 'rmax': 0.6, 'grass': 0.35, 'light': 0.25},
    {'poly': ISL1, 'density': 0.8, 'rmin': 0.35, 'rmax': 0.6, 'grass': 0.75, 'light': 0.2},
    {'poly': uvpoly(isl), 'density': 0.35, 'rmin': 0.3, 'rmax': 0.55, 'grass': 0.4, 'light': 0.3},
    {'poly': KB, 'density': 0.25, 'rmin': 0.35, 'rmax': 0.6, 'grass': 0.2, 'light': 0.2},
    {'poly': TI, 'density': 0.3, 'rmin': 0.3, 'rmax': 0.5, 'grass': 0.3, 'light': 0.2},
]

# keep greenery's own data trees off the carriageway / stalls / lot
PLAN['keepOut'].append(band(U0, U_END, 0.3, lambda u: road_nw(u) - 0.2))
PLAN['keepOut'].append(LOT)

# ---- colliders: ivy wall / chain-link are on the corridor wall line (corridor.js already blocks it); props
PLAN['labels'] = {'road': P(60.0, 10.0), 'end': P(200.0, 5.0)}

# ---- hide the OSM service road & parking strip this module redraws
PLAN['hidesRoads'] = [{'near': [238, 58], 'near2': [351, -67], 'r': 3}]

out = os.path.join(REPO, 'src/world/b/core/_site-robinson-lane/plan.json')
os.makedirs(os.path.dirname(out), exist_ok=True)
json.dump(PLAN, open(out, 'w'), separators=(',', ':'))
print('wrote', out, 'slabs', len(PLAN['slabs']), 'lines', len(PLAN['lines']), 'props', len(PLAN['props']), 'trees', len(PLAN['trees']))
