"""Curry east lane (Richards / Ell NE corner -> ramp -> Blackman/Mugar service yard -> Curry east court -> drive to the
rail): layout + GRADE model, shared by the Blender builder (build_blend.py) and the JS module (writes plan.json).

Owner grade map (2026-12-20): the ring of walks around Ell + Blackman + Curry is LOWER than its surroundings; a ramp
(blue arrow) comes down into this lane from the plaza between Ell, Dodge and Mugar. Evidence used for the drop (no
LiDAR / contour service reachable): owner 360 photos cur1-cur4 (ramp length ~37 m with 5% fall, Curry canopy stair
~7 risers, tent-terrace curb ~0.5 m above the drive at cur4) -> D = 1.3 m below the surrounding grade in the yard +
court, ramping linearly back to grade over L = 18 m along the drive (south) and the Science Quad roads (east).

Grade field (game coords x east, z south): y = -D inside CORE; outside: y = -D * max(0, 1 - d / L), d = distance to
CORE. Only evaluated inside MASK (the stencil-cut pit); features (ramps, dock, podium, well, stairs) override it.
usage: python3 research/buildings/site-curry-east/plan.py   (writes src/world/b/core/_site-curry-east/plan.json and
       .agent/curryeast/grade.json)
"""
import json, math, os

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, '..', '..', '..'))
D, L = 1.3, 18.0

def lerp(a, b, t): return (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)
def add(a, b, s=1.0): return (a[0] + b[0] * s, a[1] + b[1] * s)
def unit(a, b):
    dx, dz = b[0] - a[0], b[1] - a[1]; l = math.hypot(dx, dz); return (dx / l, dz / l)
def R(p): return [round(p[0], 3), round(p[1], 3)]

# ------------------------------------------------------------------ building faces on the lane (OSM / module polygons)
ELL_SE = (117.8, -1.2); ELL_N = (108.0, -20.0)                       # Ell's east face (ell-hall / blackman snap)
BLK_NE, BLK_SE = (115.3, 0.3), (138.1, 41.9)                         # Blackman east face
CUR_N1, CUR_NE, CUR_E0 = (143.1, 39.2), (148.53, 49.42), (149.85, 48.71)   # Curry NE face (curry-student-center MAIN)
ANX_NW, ANX_NE, ANX_SE = (149.85, 48.71), (160.6, 42.8), (166.6, 53.9)     # Curry loading annex N / E faces
MUG_NW, MUG_W1, MUG_W2, MUG_W3, MUG_S1 = (129.0, -14.5), (148.7, 22.5), (157.5, 17.8), (162.9, 28.1), (198.0, 9.4)
def ell_x(z): return ELL_SE[0] + (ELL_N[0] - ELL_SE[0]) * (z - ELL_SE[1]) / (ELL_N[1] - ELL_SE[1])
def mug_w(z): return MUG_NW[0] + (MUG_W1[0] - MUG_NW[0]) * (z - MUG_NW[1]) / (MUG_W1[1] - MUG_NW[1])
def mug_s(x): return MUG_W3[1] + (MUG_S1[1] - MUG_W3[1]) * (x - MUG_W3[0]) / (MUG_S1[0] - MUG_W3[0])
MUG_N = (0.8827, -0.4700)       # Mugar west face outward normal

# ------------------------------------------------------------------ ramp (blue arrow): R1 east along the plaza edge, R2 SSE
RW = 1.25                                    # half width (2.5 m concrete walk)
A, B, C2 = (117.4, -5.3), (131.8, -1.7), (142.4, 17.9)
U1 = unit(A, B); N1 = (U1[1], -U1[0])         # N1 = north (left) normal of R1
U2 = unit(B, C2); W2 = (-U2[1], U2[0])        # W2 = west normal of R2
Y_A, Y_B, Y_C = 0.0, -0.2, -D
R1 = [R(add(A, N1, RW)), R(add(B, N1, RW)), R(add(B, N1, -RW)), R(add(A, N1, -RW))]
LAND = [R(add(add(B, U1, s), N1, t)) for (s, t) in ((-RW, RW), (RW, RW), (RW, -RW), (-RW, -RW))]
# R2 + its east planting bed up to Mugar's west face
def r2_e(p): # point on Mugar face along +east normal from p
    d = (p[0] - MUG_NW[0]) * MUG_N[0] + (p[1] - MUG_NW[1]) * MUG_N[1]
    return add(p, MUG_N, -d)
R2_WALK = [R(add(B, W2, RW)), R(add(B, W2, -RW)), R(add(C2, W2, -RW)), R(add(C2, W2, RW))]

# light well north of R1 (gravel, condenser, basement windows on Mugar), plaza edge at z ~ -10
def r1n_at(x):
    t = (x - A[0]) / (B[0] - A[0]); return add(lerp(A, B, t), N1, RW)
WELL_Y = -0.9                                  # planted green roof over Mugar's basement (photo cur1)
WELL = [R(r1n_at(123.8)), LAND[0], LAND[1], R(r2_e(tuple(LAND[1]))), R((mug_w(-11.0), -11.0)), R((123.8, -10.0))]
# R2 walk + its east planting bed up to Mugar's west face (incl. the corner east of the landing)
# steel stair from the plaza down to Mugar's basement door on the green roof (photo cur1): along Mugar's face from WELL[4]
_wa = unit(tuple(WELL[4]), tuple(WELL[3])); _wn = (-_wa[1], _wa[0])
if (_wn[0] * (WELL[1][0] - WELL[4][0]) + _wn[1] * (WELL[1][1] - WELL[4][1])) < 0: _wn = (-_wn[0], -_wn[1])
_wo = add(add(tuple(WELL[4]), _wa, 0.15), _wn, 0.15); _wn_, _wrun = 5, 0.28
WSTAIR = {'poly': [R(_wo), R(add(_wo, _wa, _wn_ * _wrun)), R(add(add(_wo, _wa, _wn_ * _wrun), _wn, 1.0)), R(add(_wo, _wn, 1.0))],
          'o': R(_wo), 'a': [round(_wa[0], 5), round(_wa[1], 5)], 'run': _wrun, 'n': _wn_, 'y0': 0.0, 'rise': round(-WELL_Y / _wn_, 4), 'wn': [round(_wn[0], 5), round(_wn[1], 5)]}
R2 = [R(add(B, W2, RW)), LAND[1], WELL[3], R(r2_e(add(C2, W2, -RW))), R(add(C2, W2, -RW)), R(add(C2, W2, RW))]

# ------------------------------------------------------------------ Blackman loading dock (doors at v 23.7 and 44.5)
BU = unit(BLK_NE, BLK_SE); BN = (BU[1], -BU[0])          # BN = east (outward) normal of Blackman's east face
BLEN = math.hypot(BLK_SE[0] - BLK_NE[0], BLK_SE[1] - BLK_NE[1])
def blk(s, t=0.0): return add(add(BLK_NE, BU, s), BN, t)
DOCK_S0, DOCK_S1, DOCK_W = 17.0, BLEN - 0.6, 2.2
DOCK = [R(blk(DOCK_S0, 0)), R(blk(DOCK_S1, 0)), R(blk(DOCK_S1, DOCK_W)), R(blk(DOCK_S0, DOCK_W))]
DOCK_ST = {'n': 9, 'run': 0.3}  # r8: 9 risers (0.15-0.17 at the r7 depth 1.44)             # stair at the dock's north end, descending north (-BU)
DOCK_STAIR = [R(blk(DOCK_S0 - DOCK_ST['n'] * 0.3, 0.2)), R(blk(DOCK_S0, 0.2)), R(blk(DOCK_S0, DOCK_W)), R(blk(DOCK_S0 - DOCK_ST['n'] * 0.3, DOCK_W))]

# ------------------------------------------------------------------ CORE (flat -D) and MASK (stencil-cut pit outline)
CORE = [(112.0, -9.0), (130.0, -13.5), (150.5, 22.0), MUG_W2, MUG_W3, (164.6, 31.6), (162.6, 39.2), ANX_NE, ANX_NW,
        CUR_NE, CUR_N1, BLK_SE, (112.0, 0.0)]
LAWN_SQ = [(168.0, 37.0), (168.0, 38.0), (174.0, 50.0), (176.0, 50.0)]   # Science Quad lawn W corner chain (OSM)
def lawn_n(x): return 37.0 + (29.0 - 37.0) * (x - 168.0) / (183.0 - 168.0)
def lawn_s(x): return 50.0 + (28.0 - 50.0) * (x - 176.0) / (217.0 - 176.0)
SP_E = [(164.0, 55.0), (183.0, 91.0)]          # Sculpture Park lawn east edge (OSM)
def sp_x(z): return 164.0 + (183.0 - 164.0) * (z - 55.0) / (91.0 - 55.0)
XQ = 182.5
# QA pass: the mask now follows Blackman's east face (ELL_SE -> BLK_NE -> BLK_SE) instead of the diagonal ELL_SE -> BLK_SE,
# which left a wedge at grade (up to 2.9 m wide) along Blackman north of the dock, so the dock stair led nowhere.
MASK = [R(add(A, N1, RW)), R(add(A, N1, -RW)), R((ell_x(add(A, N1, -RW)[1]), add(A, N1, -RW)[1])), R(ELL_SE), R(BLK_NE),
        R(BLK_SE), R(CUR_N1), R(CUR_NE), R(ANX_NW), R(ANX_NE), R(ANX_SE), R((sp_x(55.4), 55.4)), R((sp_x(62.5), 62.5)),
        R((176.8, 57.5)), R((181.0, lawn_s(181.0))), R((176.0, 50.0)), R((174.0, 50.0)), R((168.0, 38.0)), R((168.0, 37.0)),
        R((XQ, lawn_n(XQ))), R((XQ, mug_s(XQ))), R(MUG_W3), R(MUG_W2), R(MUG_W1), WELL[3], WELL[4], WELL[5], WELL[0]]
# which MASK edges are building faces (plinth walls in the building's brick) -> colour key
FACES = {2: 'ell', 3: 'ell', 4: 'blackman', 5: 'curry', 6: 'curry', 7: 'curry', 8: 'curry', 9: 'curry', 20: 'mugar', 21: 'mugar',
         22: 'mugar', 23: 'mugar', 24: 'mugar'}

# ------------------------------------------------------------------ field
def seg_d(p, a, b):
    dx, dz = b[0] - a[0], b[1] - a[1]; l2 = dx * dx + dz * dz
    t = max(0.0, min(1.0, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / l2)) if l2 else 0.0
    return math.hypot(p[0] - a[0] - dx * t, p[1] - a[1] - dz * t)
def inside(p, poly):
    c = False; n = len(poly)
    for i in range(n):
        a, b = poly[i], poly[(i + 1) % n]
        if (a[1] > p[1]) != (b[1] > p[1]) and p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0]: c = not c
    return c
def field(x, z):
    p = (x, z)
    if inside(p, CORE): return -D
    d = min(seg_d(p, CORE[i], CORE[(i + 1) % len(CORE)]) for i in range(len(CORE)))
    return -D * max(0.0, 1.0 - d / L)
def r1_y(x, z):
    t = ((x - A[0]) * U1[0] + (z - A[1]) * U1[1]) / math.hypot(B[0] - A[0], B[1] - A[1])
    return Y_A + (Y_B - Y_A) * max(0.0, min(1.0, t))
def r2_y(x, z):
    t = ((x - B[0]) * U2[0] + (z - B[1]) * U2[1]) / math.hypot(C2[0] - B[0], C2[1] - B[1])
    return Y_B + (Y_C - Y_B) * max(0.0, min(1.0, t))
def dock_stair_y(x, z):
    d = -((x - blk(DOCK_S0)[0]) * BU[0] + (z - blk(DOCK_S0)[1]) * BU[1])   # distance north of the dock end
    k = min(DOCK_ST['n'], max(0, math.ceil(d / DOCK_ST['run'] - 1e-6)))
    return -D * k / DOCK_ST['n']
def height(x, z):
    """pit floor (the JS fn in site-curry-east.js implements the same order)"""
    p = (x, z)
    if inside(p, LAND): return Y_B
    if inside(p, R1): return r1_y(x, z)
    if inside(p, R2): return r2_y(x, z)
    if inside(p, WSTAIR['poly']): return stair_y(WSTAIR, x, z)
    if inside(p, WELL): return WELL_Y
    if inside(p, DOCK): return 0.0
    if inside(p, DOCK_STAIR): return dock_stair_y(x, z)
    for pd in PODIUMS:
        if inside(p, pd['poly']): return pd['y']
    for s in STAIRS:
        if inside(p, s['poly']): return stair_y(s, x, z)
    return field(x, z)

# ------------------------------------------------------------------ Curry east entrance: canopy podium on the annex east face
AU = unit(ANX_NE, ANX_SE); AN = (AU[1], -AU[0])      # AN = east (outward) normal of the annex east face
ALEN = math.hypot(ANX_SE[0] - ANX_NE[0], ANX_SE[1] - ANX_NE[1])
def anx(s, t=0.0): return add(add(ANX_NE, AU, s), AN, t)
POD_S0, POD_S1, POD_T = 1.0, 4.0, 2.2          # podium at the door level (canopy entrance), stair runs south along the face
ST_RUN = 0.3
PODIUMS = [{'poly': [R(anx(POD_S0, 0)), R(anx(POD_S1, 0)), R(anx(POD_S1, POD_T)), R(anx(POD_S0, POD_T))], 'y': 0.0}]
STAIRS = []
def stair_y(s, x, z):
    d = (x - s['o'][0]) * s['a'][0] + (z - s['o'][1]) * s['a'][1]
    k = min(s['n'], max(0, math.ceil(d / s['run'] - 1e-6)))
    return s['y0'] - s['rise'] * k
def _field_only(x, z): return field(x, z)
_n = 6
for _ in range(3):
    _yf = _field_only(*anx(POD_S1 + _n * ST_RUN + 0.3, POD_T / 2))
    _n = max(2, round(-_yf / 0.16))
NST = _n
STAIRS.append({'poly': [R(anx(POD_S1, 0)), R(anx(POD_S1 + NST * ST_RUN, 0)), R(anx(POD_S1 + NST * ST_RUN, POD_T)), R(anx(POD_S1, POD_T))],
               'o': R(anx(POD_S1, 0)), 'a': [round(AU[0], 5), round(AU[1], 5)], 'run': ST_RUN, 'n': NST, 'y0': 0.0,
               'rise': round(-_yf / NST, 4)})
# QA pass: stoop at Blackman's north east-face door (blackman-auditorium.js door at v 44.5 -> s ~ 2.1-3.8 here), at grade
# y 0, with a 7-riser stair down south along the face into the yard (mirrors the dock stair)
ST_S0, ST_S1, ST_T = 1.6, 4.2, 1.8
STOOP = [R(blk(ST_S0, 0)), R(blk(ST_S1, 0)), R(blk(ST_S1, ST_T)), R(blk(ST_S0, ST_T))]
PODIUMS.append({'poly': STOOP, 'y': 0.0})
STAIRS.append({'poly': [R(blk(ST_S1, 0)), R(blk(ST_S1 + 9 * 0.3, 0)), R(blk(ST_S1 + 9 * 0.3, ST_T)), R(blk(ST_S1, ST_T))],
               'o': R(blk(ST_S1, 0)), 'a': [round(BU[0], 5), round(BU[1], 5)], 'run': 0.3, 'n': 9, 'y0': 0.0, 'rise': round(D / 9, 4)})  # r8: 9 risers
# drive (asphalt) through the pit: shifted ~2 m east of the OSM centre so the canopy podium + stair fit (photo cur4)
DRIVE = [(160.5, 36.6), (166.9, 44.6), (172.3, 56.2), (174.8, 63.5)]
DRIVE_W = 4.8
QROAD_N = [(163.0, 36.4), (186.0, 24.0)]       # Science Quad north road (OSM (162,37)->(186,24))
QROAD_S = [(171.5, 56.3), (196.0, 43.0)]       # Science Quad south road (OSM (171,56)->(196,43))

if __name__ == '__main__':
    plan = {'D': D, 'L': L, 'core': [R(p) for p in CORE], 'mask': MASK, 'faces': FACES,
            'r1': {'poly': R1, 'a': R(A), 'b': R(B), 'y0': Y_A, 'y1': Y_B}, 'land': {'poly': LAND, 'y': Y_B},
            'r2': {'poly': R2, 'a': R(B), 'b': R(C2), 'y0': Y_B, 'y1': Y_C}, 'well': {'poly': WELL, 'y': WELL_Y},
            'wellStair': WSTAIR, 'dock': {'poly': DOCK, 'y': 0.0}, 'dockStair': {'poly': DOCK_STAIR, 'o': R(blk(DOCK_S0)), 'a': [round(-BU[0], 5), round(-BU[1], 5)],
                                                            'run': DOCK_ST['run'], 'n': DOCK_ST['n'], 'y0': 0.0, 'rise': round(D / DOCK_ST['n'], 4)},
            'podiums': PODIUMS, 'stairs': STAIRS, 'drive': [R(p) for p in DRIVE], 'driveW': DRIVE_W}
    out = os.path.join(REPO, 'src/world/b/core/_site-curry-east/plan.json')
    json.dump(plan, open(out, 'w'))
    # grade.json for the neighbouring teams: the field + a sampled height grid + edge heights at the joins
    g = {'note': 'Curry east lane grade (curryeast team). y = pit floor (game m) inside mask; 0 outside. '
                 'field: y=-D inside core, else -D*max(0,1-d/L) with d = distance to core. Ring floor elsewhere (Blackman/Hayden '
                 'corridor, Snell north walk) stays at the as-built y=0 with its local pits/terraces; the joins to the rail-side '
                 'service road (ruggles/robinson) are at y=0 (field reaches 0 by z~62 on the drive).',
         'D': D, 'L': L, 'core': [R(p) for p in CORE], 'mask': MASK,
         'profile_drive': [[R(p), round(height(*p), 3)] for p in [(152, 33), (163, 41), (166, 47), (168, 52), (170, 57), (173, 62), (178, 72), (188, 90), (195, 103)]],
         'profile_ramp': [[R(p), round(height(*p), 3)] for p in [A, lerp(A, B, 0.5), B, lerp(B, C2, 0.5), C2]],
         'profile_quad_north_road': [[R(p), round(height(*p), 3)] for p in [(165, 33), (170, 31), (175, 28), (180, 27), (183, 26)]],
         'profile_tent_edge': [[R(p), round(height(*p), 3)] for p in [(168, 38), (170, 42), (172, 46), (174, 50)]]}
    xs = [x * 0.5 for x in range(220, 380)]; zs = [z * 0.5 for z in range(-30, 140)]
    g['grid'] = {'x0': xs[0], 'z0': zs[0], 'step': 0.5, 'nx': len(xs), 'nz': len(zs),
                 'y': [[round(height(x, z), 2) if inside((x, z), MASK) else 0 for x in xs] for z in zs]}
    os.makedirs(os.path.join(REPO, '.agent/curryeast'), exist_ok=True)
    json.dump(g, open(os.path.join(REPO, '.agent/curryeast/grade.json'), 'w'))
    print('plan written; mask', len(MASK), 'pts; drive profile', g['profile_drive'], 'ramp', g['profile_ramp'], 'qn', g['profile_quad_north_road'])
    print('stairs', STAIRS)

# palette swatches (one 16 px cell each in tex/palette.png, 16 x 16 grid) for all plain-coloured parts -> one material
PAL = {'granite': '#a7a39b', 'granite_d': '#8d8a84', 'conc': '#b9b4ab', 'conc_d': '#9d988f', 'ell': '#c8c7c2',
       'blackman': '#c8c7c2', 'curry': '#cccbc6', 'mugar': '#bdb09f', 'wood': '#7d6048', 'wood_d': '#5f4836',
       'plant': '#3f6331', 'plant2': '#557a3a', 'plant3': '#2f5228', 'mulch': '#3b2a20', 'lawn': '#58793a',
       'flower1': '#8a5fb0', 'flower2': '#d8d2e6', 'flower3': '#c94f6b', 'red': '#c8312a', 'yellow': '#e0b22a',
       'blue': '#2a63b0', 'white': '#ecebe6', 'unit': '#c9cbc8', 'unit_d': '#7d8082', 'rust': '#8a4b2c',
       'bronze': '#5f5247', 'dumpster': '#2f4a3a', 'sett': '#6f6c68', 'ivy': '#355a2a', 'ivy2': '#4a7034',
       'boulder': '#9a958c', 'boulder2': '#86817a', 'egg': '#2c2b2a', 'chair': '#c23b2e', 'booth': '#2f62b5',
       'booth_w': '#e8e8e4', 'tent': '#f1f1ee', 'tentframe': '#c9cacc', 'black': '#1d1f21', 'lamp': '#e8dcc0',
       'galv': '#9ea3a6', 'sedum': '#7d8f45', 'sedum2': '#9a8a4c', 'hosta': '#7fa654', 'grass': '#a7a466', 'hedge': '#4c7a35',
       'hedge2': '#5b8a3d', 'rhodo': '#35603a', 'maple': '#8e2b24', 'signblue': '#1f4fa0', 'door': '#4d5a60',
       # curryrear r2: koi pond (Goshen stone, koi colours, pond bed, lilies, horsetail, fire pit)
       'goshen': '#8e8a7b', 'goshen2': '#7b7869', 'goshen3': '#a09a86', 'pondbed': '#1b211b', 'pondwall': '#2a2e29',
       'koi_o': '#ff7417', 'koi_w': '#f1ede4', 'koi_r': '#e23a1e', 'koi_g': '#f6bb2c', 'koi_k': '#1e1e1f',
       'lily': '#3f6b2c', 'lily2': '#55803a', 'lilyfl': '#f2d3dc', 'horsetail': '#5f7f3a', 'moss': '#4d6a2c', 'firepit': '#3f3d3a',
       'foam': '#dfe7e6', 'adirondack': '#c4352b'}
PAL_KEYS = list(PAL.keys())
def pal_uv(name):
    i = PAL_KEYS.index(name); return ((i % 16 + 0.5) / 16.0, 1 - (i // 16 + 0.5) / 16.0)
