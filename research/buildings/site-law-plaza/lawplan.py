"""School of Law plaza (Knowles / Stearns / Dockser / Kariotis): layout plan shared by the Blender builder
(build_blend.py) and the game module (src/world/b/westvillage/site-law-plaza.js via plan.json).

Frame: the plaza is laid out along the Knowles / Stearns south faces, which are collinear (OSM, < 0.3 m):
  origin O = Knowles SW corner (-148.4, 87.6); u = metres east-north-east along the faces, v = metres away from
  them (south-south-east). Game x = east, z = south; Blender X = x, Y = -z.
Sources: owner's 360 photos law1-law7 (reference only, never committed), OSM footways / buildings, BPDA 3D model
(deck model BOS-BW9SC-V8AFC-OE4NC: a ~4 m roof deck over the law library levels; clock base BOS-BZIQN-P56RB-YAEXL).
Levels (the game world is flat; the real deck is ~1.5 m above Huntington Ave and ~3-4 m above Leon St):
  sidewalk 0.15, Stearns/Volpe walk 0.75, deck 1.35, clock platform 2.95, sunken courtyard floor -3.2.
Run: python3 research/buildings/site-law-plaza/lawplan.py   (writes src/world/b/westvillage/_site-law-plaza/plan.json)
"""
import json, math, os

O = (-148.4, 87.6)
U = (0.8823, -0.4706)
V = (0.4706, 0.8823)

SW, WALK, DECK, PLAT, PIT = 0.15, 0.75, 1.35, 3.35, -3.2
RISE = 0.15

def P(u, v):
    return (round(O[0] + u * U[0] + v * V[0], 3), round(O[1] + u * U[1] + v * V[1], 3))

def UVof(x, z):
    d = (x - O[0], z - O[1])
    return (d[0] * U[0] + d[1] * U[1], d[0] * V[0] + d[1] * V[1])

def rect(u0, v0, u1, v1):
    return [(u0, v0), (u1, v0), (u1, v1), (u0, v1)]

def arc(cu, cv, r, a0, a1, n):
    return [(cu + r * math.cos(math.radians(a0 + (a1 - a0) * i / n)), cv + r * math.sin(math.radians(a0 + (a1 - a0) * i / n))) for i in range(n + 1)]

def lerp(a, b, t):
    return (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)

# ------------------------------------------------------------------ buildings (u, v) for reference
KAR_C, KAR_R = (-14.6, 44.5), 14.71                 # Kariotis drum (spec: circle cut by a SW chord)
DOCK_NW, DOCK_NE = (6.66, 34.3), (38.3, 33.2)       # Dockser north face
def dock_v(u):
    return DOCK_NW[1] + (u - DOCK_NW[0]) * (DOCK_NE[1] - DOCK_NW[1]) / (DOCK_NE[0] - DOCK_NW[0])

# ------------------------------------------------------------------ deck outline (u, v), counter-clockwise in (x, z)
KAR_ARC = arc(KAR_C[0], KAR_C[1], KAR_R + 1.4, -34, -129, 12)   # deck edge 1.4 m off the Kariotis drum (light well)
SW_A, SW_B = KAR_ARC[-1], (-46.5, 3.5)                          # SW edge: Kariotis W corner -> Cargill
DECK_E = 39.1                                                   # east end (Knowles' Forsyth face line)
BED_S0, BED_S1 = (DECK_E, 28.3), (6.75, 29.6)                    # deck's south edge along the Dockser bed
DECK_POLY = ([(-17.0, -11.4), (0.5, -11.4), (0.5, 0.0), (DECK_E, 0.0), BED_S0, BED_S1, (DOCK_NW[0], DOCK_NW[1]),
              (0.6, 34.4)] + KAR_ARC[1:] + [SW_B, (-47.6, 0.0), (-17.0, 0.0)])
# edges that touch a building (no retaining wall / collider): by index of the start vertex
#   0: walk steps line (-17,-11.4)->(0.5,-11.4) [stairs]; 1: Knowles W face; 2: Knowles S face; 6: Dockser NW corner; last: Cargill/Stearns S faces
EDGE_BLD = {0, 1, 2, 4, 5, 6, len(DECK_POLY) - 2, len(DECK_POLY) - 1}

COURT = (-10.0, 9.0, 20.0, 22.0)   # round 2: law1/law3/law4 put the rim at u~20 (bins + glazing), v~22          # sunken courtyard (u0, v0, u1, v1), parapet on its rim
PAR_T, PAR_H = 0.35, 1.0                 # courtyard parapet thickness / height above the deck
GLAZE_IN = 3.0                           # sloped copper glazing on the N and E sides: horizontal run

# walk between Stearns (u = -17) and Volpe / Knowles W face (u ~ 0.5), from Huntington Ave (v = -28) to the deck
WALK_POLY = rect(-17.0, -28.0, 0.5, -11.4)
WALK_STEP = (-13.5, -3.8, -12.6, -11.4)  # steps walk -> deck (u0, u1, v0, v1), rising south
HUNT_STEP = (-14.0, -4.5, -29.2, -28.0)  # steps sidewalk -> walk, rising south
STEARNS_LAND = (-17.0, -22.5, -15.4, -16.5)   # landing (u0, v0, u1, v1) at the Stearns door
STEARNS_STEP = (-15.4, -13.6)                 # steps from the landing down to the walk (u0 top, u1 bottom)
STEARNS_Y = WALK + 6 * RISE                   # 1.65

# clock tower on a stepped seating pyramid (4 tiers x 0.4 m, 0.9 m treads), top platform 5 x 5 m
CLOCK_C = (-30.0, 8.5)
PYR_TOP, PYR_TIERS, PYR_TREAD, PYR_RISE = 3.0, 5, 0.95, 0.4

# SW stairs down to the Leon St / Hallenborg Way level (law3): along the SW edge, t in [0.42, 0.8] from SW_B to SW_A
SW_STAIR_T = (0.42, 0.80)
N_SW = int(round(DECK / RISE))            # 9 risers
SW_TREAD = 0.35

# east stairs down to the Forsyth St sidewalk, and the ADA ramp along Dockser's north face
E_STAIR = (DECK_E, 16.0, 28.3)           # (u at top, v0, v1), descending east
E_TREAD = 0.3
RAMP_W = 2.0
RAMP_U = (6.7, 41.5)                     # top at the deck (west), bottom at the sidewalk (east)

# skylight drums (law3 painted figure / law5 stepped drum)
DRUMS = [{'c': (-20.4, 23.0), 'r': 1.4, 'h': 1.0, 'dome': 1.0, 'figure': True},
         {'c': (-12.5, 4.2), 'r': 1.6, 'h': 0.9, 'dome': 1.1, 'base': 2.6, 'baseh': 0.45}]
HEART = {'c': (0.0, 3.9), 'base_r': 1.75, 'base_h': 0.32, 'h': 2.6}
IVY = [{'c': (28.0, 23.4)}]          # law1: directly behind the camera; law2: right-front
BENCH_U = (7.0, 21.5)                # zig-zag bench run along the Dockser bed (law1: from beside the camera ~15 m west)
PAVILION = {'u0': 16.05, 'u1': 23.05, 'v1': 4.6, 'h': 4.6, 'cols_v': 7.0, 'cols_u': [14.8, 17.6, 21.5, 24.3]}
FLAGS = [(28.5, 1.6), (30.3, 1.6), (32.1, 1.6)]
CANOPY = (26.0, 8.0, 36.0, 17.0)
VOLPE = {'v0': -21.6, 'v1': -18.6}       # Volpe Hall door portal on Knowles' west face
BEDS = [  # raised planting beds: (poly(u,v), top y, kind)
    (rect(-17.0, -15.9, -13.5, -12.6), DECK + 0.05, 'stearns'),    # Stearns entrance bed with boulders (law6)
    (rect(-3.8, -18.2, 0.4, -12.6), WALK + 0.45, 'volpe'),          # hostas + trees by the Volpe door (law6)
    (rect(-17.0, -30.6, -14.0, -28.0), WALK, 'hunt_w'),             # Huntington mouth, west bed (U sculpture, law7)
    (rect(-4.5, -31.6, 0.8, -28.0), WALK, 'hunt_e'),                # Huntington mouth, east bed (law7)
    (rect(-5.4, -27.9, 0.5, -22.7), WALK + 0.45, 'volpe_n'),         # law6: dense juniper / tree strip + picket fence
    (rect(-16.6, -4.6, -12.2, -0.25), DECK + 0.5, 'deck_grass'),     # law5 left: grasses against Stearns' SE corner
    (rect(-8.2, -3.8, -2.6, 1.0), DECK + 0.5, 'deck_shrub'),         # law5 ahead-left: junipers, shrubs, boulders
    (rect(2.2, 0.25, 9.6, 2.1), DECK + 0.55, 'deck_maple'),          # law5: red Japanese maple bed behind the heart
]
# planter boxes on casters (green wood) with a small tree: (u, v, yaw deg, red maple?)
PLANTERS = [(-14.0, 19.8, 10, False), (-8.8, 5.6, 0, False), (-2.2, 7.3, 25, False), (-22.0, 13.5, 0, False),
            (1.6, 6.9, 0, True), (24.0, 23.3, 0, False), (33.5, 24.0, 0, False), (-19.0, 4.0, 0, False),
            # law1: the Dockser walk's north side, Japanese maples on casters
            (19.0, 24.4, 3, True), (13.6, 24.5, 0, True), (8.2, 24.6, 4, True), (2.6, 24.7, 0, True), (-3.4, 25.0, 6, False),
            (-9.0, 25.4, 0, True), (-16.5, 26.0, 0, False),
            # more clusters (law3 / law4 / law5)
            (-17.0, 15.0, 0, False), (-18.5, 21.5, 15, False), (11.0, 6.5, 0, False), (6.0, 6.6, 0, True), (30.0, 6.0, 0, False)]
CHAIRS = [(-12.0, 21.0, 200), (-13.3, 18.0, 160), (-9.5, 7.3, 30), (-12.6, 8.2, 300), (-3.6, 7.6, 280), (0.2, 8.3, 120),
          (14.6, 22.75, 80), (16.2, 22.95, 260), (22.6, 23.0, 250), (27.5, 19.5, 180), (29.0, 17.8, 30), (33.5, 19.0, 300), (31.0, 9.0, 0),
          (24.0, 13.2, 130), (-5.5, 23.6, 70), (16.9, 24.5, 210), (-15.0, 13.0, 40), (-16.2, 11.8, 160), (-19.5, 17.0, 90),
          (5.0, 3.3, 200), (6.4, 3.6, 330), (13.0, 7.6, 20), (8.8, 7.4, 180), (25.5, 7.0, 90), (27.0, 6.2, 270),
          (-21.5, 25.2, 300), (-4.0, 4.2, 150)]
TABLES = [(28.3, 18.6), (32.3, 18.0), (31.5, 10.4), (24.8, 12.2), (15.4, 23.3), (-15.6, 12.4), (5.7, 3.4), (26.2, 6.6), (11.0, 8.0)]
# teal round picnic tables with attached seats at walk level (law6): (u, v, y)
PICNIC = [(-7.4, -21.9, WALK), (-2.4, -20.6, WALK + 0.3), (-7.7, -26.6, WALK)]
LOUNGERS = []  # filled from the pyramid tiers below
BINS = [(19.4, 22.95, 'compost'), (20.4, 22.95, 'belly'), (21.35, 22.95, 'belly'), (-11.0, 24.5, 'belly'),
        (-13.2, -22.9, 'belly', WALK), (-12.35, -22.9, 'belly', WALK)]
SBENCH = [(17.4, 23.3, 20)]
# colourful walk sculptures (law6 / law7)
SCULPT = {'arch': (-11.0, -25.0, 0), 'capsule': (-14.2, -22.2), 'ball': (-7.2, -18.8), 'pole': (-6.3, -24.0), 'U': (-15.4, -29.6)}

# ------------------------------------------------------------------ trees (greenery ctx.siteTrees)
TREES = []
for (u, v) in [(-6.5, 13.5), (-2.0, 18.5), (2.5, 13.5), (-7.0, 19.0), (6.5, 19.0), (10.5, 13.8), (14.0, 18.8), (17.2, 13.2)]:   # weeping birches in the courtyard
    TREES.append({'uv': (u, v), 'y': PIT + 0.3, 'a': 'honeylocust', 'h': 12.0, 'd': 5.0, 'col': 1})
for (u, v) in [(8.4, 31.0), (11.0, 30.6), (13.6, 31.2), (16.2, 30.6), (18.8, 31.1), (21.4, 30.6), (26.0, 30.9), (32.0, 30.7)]:   # small maples / dogwoods in the Dockser hosta bed (law1)
    TREES.append({'uv': (u, v), 'y': DECK + 0.45, 'a': 'zelkova', 'h': 6.5, 'd': 4.8, 'col': 3})
for (u, v, a, h, d) in [(-2.4, -26.2, 'zelkova', 8.0, 6.0), (-3.4, -23.6, 'linden', 7.0, 5.0), (-4.4, -26.9, 'spruce', 4.0, 2.2),
                        (-1.2, -24.6, 'spruce', 4.5, 2.4)]:                       # law6 strip north of the Volpe door
    TREES.append({'uv': (u, v), 'y': WALK + 0.45, 'a': a, 'h': h, 'd': d, 'col': 2})
TREES.append({'uv': (5.6, 1.2), 'y': DECK + 0.55, 'a': 'cherry', 'h': 4.6, 'd': 6.0, 'col': 7})    # law5 red Japanese maple
TREES.append({'uv': (-5.4, -1.4), 'y': DECK + 0.5, 'a': 'cherry', 'h': 4.0, 'd': 3.5, 'col': 1})   # law5 left bed
for (u, v) in [(-2.0, -14.2), (-1.2, -17.0)]:                                       # Volpe bed
    TREES.append({'uv': (u, v), 'y': WALK + 0.45, 'a': 'zelkova', 'h': 9.0, 'd': 7.0, 'col': 2})
for (u, v, yw, red) in PLANTERS:
    TREES.append({'uv': (u, v), 'y': DECK + 0.85, 'a': 'cherry' if red else 'zelkova', 'h': 3.8 if red else 4.6, 'd': 2.6 if red else 2.4, 'col': 7 if red else 1})

SPECIES = {'honeylocust': 0, 'londonplane': 1, 'pinoak': 2, 'linden': 3, 'zelkova': 4, 'small': 5, 'spruce': 6, 'oak': 7, 'willow': 8}

# ------------------------------------------------------------------ helpers for the JS export
def clip(poly, a, b, c):
    """Sutherland-Hodgman: keep a*u + b*v <= c"""
    out = []
    n = len(poly)
    for i in range(n):
        p, q = poly[i], poly[(i + 1) % n]
        fp, fq = a * p[0] + b * p[1] - c, a * q[0] + b * q[1] - c
        if fp <= 0: out.append(p)
        if (fp < 0 < fq) or (fq < 0 < fp):
            t = fp / (fp - fq); out.append((p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t))
    return out

def deck_pieces():
    """deck minus the courtyard, as simple polygons"""
    u0, v0, u1, v1 = COURT
    D = DECK_POLY
    parts = [clip(D, 0, 1, v0), clip(D, 0, -1, -v1)]
    mid = clip(clip(D, 0, -1, -v0), 0, 1, v1)
    parts += [clip(mid, 1, 0, u0), clip(mid, -1, 0, -u1)]
    return [p for p in parts if len(p) >= 3]

def pyr_y_fn_spec():
    return {'c': P(*CLOCK_C), 'u': U, 'v': V, 'top': PYR_TOP, 'tiers': PYR_TIERS, 'tread': PYR_TREAD, 'rise': PYR_RISE, 'base': DECK}

def stair_spec(poly_uv, o_uv, dir_uv, y0, rise, tread, n):
    """walkable fn: y = y0 + rise * min(n, floor(d / tread) + 1)? -> we export o, a (unit, in x,z) and let JS step it:
    y(d) = y0 - rise * clamp(ceil(d / tread), 0, n) where d = distance from the top edge along a (downhill)."""
    a = (dir_uv[0] * U[0] + dir_uv[1] * V[0], dir_uv[0] * U[1] + dir_uv[1] * V[1])
    return {'poly': [P(*q) for q in poly_uv], 'o': P(*o_uv), 'a': a, 'y0': y0, 'rise': rise, 'run': tread, 'n': n}

def export():
    J = {'frame': {'O': O, 'U': U, 'V': V}, 'levels': {'sw': SW, 'walk': WALK, 'deck': DECK, 'plat': PLAT, 'pit': PIT}}
    J['deck'] = [[P(*q) for q in p] for p in deck_pieces()]
    J['deckOutline'] = [P(*q) for q in DECK_POLY]
    J['walk'] = [P(*q) for q in WALK_POLY]
    J['court'] = [P(*q) for q in rect(*COURT)]
    cu0, cv0, cu1, cv1 = COURT
    J['courtInner'] = [P(*q) for q in rect(cu0 + 0.05, cv0 + 0.05, cu1 - 0.05, cv1 - 0.05)]
    # stairs (walkable step functions)
    st = []
    u0, u1, v0, v1 = WALK_STEP
    st.append(stair_spec(rect(u0, v0, u1, v1 + 0.02), (u0, v1), (0, -1), DECK, RISE, 0.3, 4))
    u0, u1, v0, v1 = HUNT_STEP
    st.append(stair_spec(rect(u0, v0, u1, v1 + 0.02), (u0, v1), (0, -1), WALK, RISE, 0.3, 4))
    lu0, lv0, lu1, lv1 = STEARNS_LAND
    st.append(stair_spec(rect(STEARNS_STEP[0] - 0.02, lv0, STEARNS_STEP[1], lv1), (STEARNS_STEP[0], lv0), (1, 0), STEARNS_Y, RISE, 0.3, 6))
    eu, ev0, ev1 = E_STAIR
    st.append(stair_spec(rect(eu - 0.02, ev0, eu + 8 * E_TREAD, ev1), (eu, ev0), (1, 0), DECK, RISE, E_TREAD, 8))
    # SW stairs: along the SW edge, outward normal
    A, B = SW_B, SW_A
    ta, tb = SW_STAIR_T
    pa, pb = lerp(A, B, ta), lerp(A, B, tb)
    eu_, ev_ = (B[0] - A[0], B[1] - A[1]); L = math.hypot(eu_, ev_); eu_, ev_ = eu_ / L, ev_ / L
    nu, nv = -ev_, eu_   # outward? deck interior is +u side of the SW edge -> outward = toward -u
    if nu > 0: nu, nv = -nu, -nv
    depth = N_SW * SW_TREAD
    sw_poly = [pa, pb, (pb[0] + nu * depth, pb[1] + nv * depth), (pa[0] + nu * depth, pa[1] + nv * depth)]
    sw_in = [(pa[0] - nu * 0.05, pa[1] - nv * 0.05), (pb[0] - nu * 0.05, pb[1] - nv * 0.05), sw_poly[2], sw_poly[3]]
    st.append(stair_spec(sw_in, pa, (nu, nv), DECK, RISE, SW_TREAD, N_SW))
    # passage stair between Dockser and Kariotis (down to the south)
    st.append(stair_spec(rect(0.6, 34.38, 6.6, 34.4 + N_SW * 0.3), (0.6, 34.4), (0, 1), DECK, RISE, 0.3, N_SW))
    J['stairs'] = st
    J['swStair'] = {'poly': [P(*q) for q in sw_poly]}
    # Stearns landing + Volpe landing (flat)
    J['flats'] = [{'poly': [P(*q) for q in rect(lu0, lv0, lu1, lv1)], 'y': STEARNS_Y},
                  {'poly': [P(*q) for q in rect(-1.6, VOLPE['v0'] - 0.3, 0.45, VOLPE['v1'] + 0.3)], 'y': WALK + 0.3}]
    # ramp along Dockser
    r0, r1 = RAMP_U
    J['ramp'] = {'poly': [P(*q) for q in [(r0, dock_v(r0) - RAMP_W), (r1, dock_v(r1) - RAMP_W), (r1, dock_v(r1) + 0.1), (r0, dock_v(r0) + 0.1)]],
                 'o': P(r0, 0), 'a': (U[0], U[1]), 'len': r1 - r0, 'y0': DECK, 'y1': SW}
    J['pyramid'] = pyr_y_fn_spec()
    pyr_half = PYR_TOP + (PYR_TIERS - 1) * PYR_TREAD
    J['pyramidPoly'] = [P(*q) for q in rect(CLOCK_C[0] - pyr_half, CLOCK_C[1] - pyr_half, CLOCK_C[0] + pyr_half, CLOCK_C[1] + pyr_half)]
    # colliders: deck edges (drops), courtyard parapet, beds, objects
    col = []
    n = len(DECK_POLY)
    def seg_in(a, b, gaps):
        """split segment a-b (uv) removing parameter intervals in gaps"""
        out, t = [], 0.0
        for g0, g1 in sorted(gaps):
            if g0 > t: out.append((lerp(a, b, t), lerp(a, b, g0)))
            t = max(t, g1)
        if t < 1: out.append((lerp(a, b, t), b))
        return out
    for i in range(n):
        if i in EDGE_BLD or i == 0: continue
        a, b = DECK_POLY[i], DECK_POLY[(i + 1) % n]
        gaps = []
        if (a, b) == ((DECK_E, 0.0), BED_S0):
            gaps.append(((E_STAIR[1]) / 28.3, 1.0))
        if (a, b) == (SW_A, SW_B):
            gaps.append((1 - SW_STAIR_T[1], 1 - SW_STAIR_T[0]))
        if (a, b) == ((DOCK_NW[0], DOCK_NW[1]), (0.6, 34.4)):
            gaps.append((0.0, 1.0))
        for (p, q) in seg_in(a, b, gaps):
            col.append({'pts': [P(*p), P(*q)], 'y0': 0.0, 'y1': DECK + 1.05})
    # bed edge (deck side) + ramp outer edge along the bed: low wall
    col.append({'pts': [P(*BED_S1), P(*BED_S0)], 'y0': 0.0, 'y1': DECK + 0.5})
    # walk: Stearns / Knowles faces are building colliders; Huntington mouth: beds
    cu0, cv0, cu1, cv1 = COURT
    col.append({'pts': [P(*q) for q in rect(*COURT) + [rect(*COURT)[0]]], 'y0': PIT - 0.2, 'y1': DECK + PAR_H})
    for (poly, top, kind) in BEDS:
        col.append({'pts': [P(*q) for q in poly + [poly[0]]], 'y0': 0.0, 'y1': top + (0.6 if kind == 'volpe_n' else 0.4)})
    # walk -> deck steps side cheeks: the beds above cover them; the deck lip between beds and Stearns/Volpe faces
    col.append({'pts': [P(-17.0, -11.4), P(WALK_STEP[0], -11.4)], 'y0': 0.0, 'y1': DECK + 0.3})
    col.append({'pts': [P(WALK_STEP[1], -11.4), P(0.5, -11.4)], 'y0': 0.0, 'y1': DECK + 0.3})
    # walk north edge outside the steps and beds (low wall)
    # Stearns landing cheeks
    col.append({'pts': [P(-17.0, -22.5), P(-13.6, -22.5)], 'y0': 0.0, 'y1': STEARNS_Y + 1.0})
    col.append({'pts': [P(-17.0, -16.5), P(-13.6, -16.5)], 'y0': 0.0, 'y1': STEARNS_Y + 1.0})
    # ramp: outer rail along the bed side
    r0, r1 = RAMP_U
    col.append({'pts': [P(r0, dock_v(r0) - RAMP_W), P(r1 - 3.0, dock_v(r1 - 3.0) - RAMP_W)], 'y0': 0.0, 'y1': DECK + 1.0})
    # pyramid: no colliders (stepped); clock tower legs
    cu, cv = CLOCK_C
    for du in (-2.7, 2.7):
        for dv in (-2.7, 2.7):
            x, z = P(cu + du, cv + dv); col.append({'circle': [x, z, 0.25], 'y0': PLAT, 'y1': PLAT + 9})
    for d in DRUMS:
        x, z = P(*d['c']); col.append({'circle': [x, z, d.get('base', d['r'])], 'y0': DECK, 'y1': DECK + d['h'] + d.get('baseh', 0) + 0.8})
    x, z = P(*HEART['c']); col.append({'circle': [x, z, HEART['base_r']], 'y0': DECK, 'y1': DECK + 3})
    for c in IVY:
        x, z = P(*c['c']); col.append({'circle': [x, z, 1.9], 'y0': DECK, 'y1': DECK + 4})
    for (u, v, yw, red) in PLANTERS:
        x, z = P(u, v); col.append({'circle': [x, z, 0.75], 'y0': DECK, 'y1': DECK + 1.2})
    for (u, v, y) in PICNIC:
        x, z = P(u, v); col.append({'circle': [x, z, 0.9], 'y0': y, 'y1': y + 0.8})
    for b in BINS:
        x, z = P(b[0], b[1]); y = b[3] if len(b) > 3 else DECK; col.append({'circle': [x, z, 0.35], 'y0': y, 'y1': y + 1.3})
    pv = PAVILION
    col.append({'pts': [P(pv['u0'], 0), P(pv['u0'], pv['v1']), P(pv['u1'], pv['v1']), P(pv['u1'], 0)], 'y0': 0, 'y1': DECK + pv['h']})
    for cu_ in pv['cols_u']:
        x, z = P(cu_, pv['cols_v']); col.append({'circle': [x, z, 0.4], 'y0': 0, 'y1': DECK + 4.5})
    for (fu, fv) in FLAGS:
        x, z = P(fu, fv); col.append({'circle': [x, z, 0.15], 'y0': 0, 'y1': DECK + 10})
    cu0_, cv0_, cu1_, cv1_ = CANOPY
    for (a_, b_) in [(cu0_, cv0_), (cu1_, cv0_), (cu1_, cv1_), (cu0_, cv1_)]:
        x, z = P(a_, b_); col.append({'circle': [x, z, 0.2], 'y0': DECK, 'y1': DECK + 5})
    for k, s in SCULPT.items():
        x, z = P(s[0], s[1]); r = {'arch': 0, 'capsule': 0.6, 'ball': 1.1, 'pole': 0.25, 'U': 0}[k]
        if r: col.append({'circle': [x, z, r], 'y0': 0, 'y1': 4})
    # arch legs
    au, av, _ = SCULPT['arch']
    for du in (-1.6, 1.6):
        x, z = P(au + du, av); col.append({'circle': [x, z, 0.45], 'y0': 0, 'y1': 3})
    J['colliders'] = col
    J['pit'] = {'mask': [P(*q) for q in rect(*COURT)], 'y': PIT}
    # keep-out for legacy scatter / greenery (deck, walk, Huntington mouth beds)
    ko = [[P(*q) for q in DECK_POLY], [P(*q) for q in rect(-17.5, -32.0, 1.0, -11.0)],
          [P(*q) for q in [(DECK_E, 14.0), (DECK_E + 3.5, 14.0), (DECK_E + 3.5, dock_v(DECK_E) + 0.2), (DECK_E, dock_v(DECK_E) + 0.2)]],
          [P(*q) for q in [(RAMP_U[0], dock_v(RAMP_U[0]) - RAMP_W), (RAMP_U[1], dock_v(RAMP_U[1]) - RAMP_W), (RAMP_U[1], dock_v(RAMP_U[1])), (RAMP_U[0], dock_v(RAMP_U[0]))]]]
    # SW stairs + light well along Kariotis
    ko.append(J['swStair']['poly'])
    J['keepOut'] = ko
    J['trees'] = [{'x': P(*t['uv'])[0], 'z': P(*t['uv'])[1], 'y': t['y'], 'a': t['a'], 'h': t['h'], 'd': t['d'], 'col': t['col']} for t in TREES]
    J['labels'] = {'plaza': P(10, 14), 'clock': P(*CLOCK_C), 'heart': P(*HEART['c']), 'walk': P(-8, -20)}
    out = os.path.join(os.path.dirname(__file__), '..', '..', '..', 'src', 'world', 'b', 'westvillage', '_site-law-plaza', 'plan.json')
    with open(out, 'w') as f:
        json.dump(J, f, separators=(',', ':'))
    print('wrote', os.path.normpath(out), os.path.getsize(out))

if __name__ == '__main__':
    export()
