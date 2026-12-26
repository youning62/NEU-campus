"""ISEC / EXP landscape generator, step 1 (system python 3 + shapely + matplotlib + PIL).
usage: python3 research/buildings/isec-exp-landscape/make_site.py <workdir>
Writes <workdir>/mesh.json (one mesh per material, vertex colours, UVs) and <workdir>/tex/*.png, plus
src/world/b/columbus/_site-isec-exp/layout.json (colliders, walkables, keep-outs, labels) for the JS module.
Step 2: blender -b --python research/buildings/isec-exp-landscape/make_blend.py -- <workdir>
        writes assets/blender/columbus/site-isec-exp.blend (the source of truth, textures packed).

Sources: BPDA 2023 ortho (plan), MassGIS / USGS 3DEP 2021 LiDAR (levels), OSM (footways, steps, gardens, pedestrian
area, bike path, trees), owner photos isec-exp-01..24 (2026-12; private, not committed) for what stands where.
Esri imagery was used as a visual reference only."""
import math, os, sys, json, random
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
REPO = os.path.abspath(os.path.join(HERE, '..', '..', '..'))
WORK = sys.argv[1] if len(sys.argv) > 1 else os.path.join(REPO, '.agent/isec-exp/gen')
LAYOUT = os.path.join(REPO, 'src/world/b/columbus/_site-isec-exp/layout.json')
import shapely
from shapely.ops import nearest_points
from shapely.geometry import Polygon, MultiPolygon, LineString, Point, box as sbox
from shapely.ops import unary_union
from meshkit import *
from plan import *
from geom import ne_pt, e_pt, NE_T, NE_N, E_T, E_N, EXP_F, offset as eoff

R = random.Random(805)
P = dict(paveL='#9a9a96', paveM='#7d7d7a',   # round 10 (photo 14): mid-grey pavers + darker banding (was #cfcac0 / #a5a29c)
         paveD='#68696c', sett='#9d9c99', settL='#8e8c87', upPave='#b9b5ac', upPave2='#a29f98',
         terr='#6a6967', terr2='#5f5e5c', granite='#aaa69e', graniteD='#8c8984', board='#a8a49b', boardD='#8f8b83', corten='#7a3f22',
         cortenD='#5e3019', mulch='#594632', stone='#a8a296', stoneD='#7f7a71', shrub='#33482a', shrub2='#465a31', shrubB='#5d4c37', grass='#a89564',
         grass2='#8d7e57', bark='#5a524b', red='#9c2b2b', steel='#b8bcbe', black='#1c1d1f', cafe='#4a4d50', ybench='#d2cdc3', bronze='#3a3029', canopy='#161718',
         bin='#59626a', blue='#1f5fbf', pink='#d98aa6', soil='#4a3a2c', concrete='#b4b0a7', larch='#8c7440')
ground, paint, steel, meshm, sign, lamp = A('iex_ground'), A('iex_paint'), A('iex_steel'), A('iex_mesh'), A('iex_sign'), A('lampIex')
terrp = A('iex_terr')     # EXP terrace stone planks (textured, owner photo 14)
L = {'colliders': {'lines': [], 'circles': [], 'polys': []}, 'walk': {'flat': [], 'path': [], 'steps': []}, 'keepout': {'flag': [], 'hard': []}}
def rp(p, k=2): return [[round(a, k), round(b, k)] for a, b in p]
def col_line(pts, y1, y0=0.0): L['colliders']['lines'].append({'p': rp(pts), 'y0': round(y0, 2), 'y1': round(y1, 2)})
def col_circle(x, z, r, y1, y0=0.0): L['colliders']['circles'].append([round(x, 2), round(z, 2), r, round(y0, 2), round(y1, 2)])
def col_poly(p, y1, y0=0.0):
    for q in polys_of(p) if not isinstance(p, list) else [Polygon(p)]:
        q = q.simplify(0.05)
        if q.area > 0.05: L['colliders']['polys'].append({'p': rp(list(q.exterior.coords)[:-1]), 'y0': round(y0, 2), 'y1': round(y1, 2)})

def rampt(x, z): return RP.proj(x, z)
def ramp_h(x, z): return ramp_y(rampt(x, z))

# ------------------------------------------------------------------ height fields for banks (inverse-distance blend of edge values)
def blend(sources, p=2.0):
    def f(x, z):
        pt = Point(x, z); num = den = 0.0
        for line, vf in sources:
            d = max(0.03, line.distance(pt))
            if d < 0.06: return vf(x, z)
            w = 1 / d ** p; num += w * vf(x, z); den += w
        return num / den
    return f

# ---- regions ----------------------------------------------------------------------------------------------------
NR_T = [R_FLAT + k * 0.5 for k in range(int((R_END - R_FLAT) / 0.5) + 1)]
RAMP_NE = LineString([RP.off(t, RAMP_W / 2) for t in NR_T]); RAMP_SW = LineString([RP.off(t, -RAMP_W / 2) for t in NR_T])
ST_S_EDGE = LineString([st(ST_TOP, -ST_W / 2), st(ST_END, -ST_W / 2)]); ST_N_EDGE = LineString([st(ST_TOP, ST_W / 2 + 0.4), st(ST_END, ST_W / 2 + 0.4)])
PORTAL_L = (TUN_A[0] - TUN_U[1] * TUN_W / 2 * -1, 0)  # placeholder (overwritten below)
_pl = (TUN_A[0] + TUN_U[1] * TUN_W / 2, TUN_A[1] - TUN_U[0] * TUN_W / 2); _pr = (TUN_A[0] - TUN_U[1] * TUN_W / 2, TUN_A[1] + TUN_U[0] * TUN_W / 2)
PORTAL_A, PORTAL_B = (_pl, _pr) if _pl[0] < _pr[0] else (_pr, _pl)         # A: stair side, B: ramp side
# east bank (wedge between stair and ramp + the planted bank NE of the ramp down to the rain garden)
t_rg = rampt(174.1, 289.0)
BANK_E = Polygon([st(ST_TOP, -ST_W / 2), st(ST_END, -ST_W / 2), PORTAL_A, PORTAL_B, (168.5, 273.9), (171.9, 283.0), (174.1, 289.0)] +
                 [RP.off(t, RAMP_W / 2) for t in reversed(NR_T) if t <= t_rg + 1.0]).buffer(0)
# owner photos 04 / 08 + ortho: the plaza paving runs right up to the passage portal and the ramp; the planted bank is
# only the wedge beside the stair plus a narrow strip along the ramp's NE edge (board-formed retaining edge)
t_po = rampt(*PORTAL_B); BANK_W = 2.4
BANK_E = BANK_E.intersection(unary_union([RP.band(0.0, R_END, RAMP_W / 2 + BANK_W, -RAMP_W / 2),
                                          Polygon([st(ST_TOP, -ST_W / 2), st(ST_END, -ST_W / 2), PORTAL_A, PORTAL_B, RP.off(t_po, RAMP_W / 2), RP.off(R_FLAT, RAMP_W / 2)]).buffer(0)]))
BANK_E = max(polys_of(BANK_E), key=lambda g: g.area)
BOTTOM_E = LineString([st(ST_END, -ST_W / 2), PORTAL_A, PORTAL_B] + [RP.off(t, RAMP_W / 2 + BANK_W) for t in NR_T if t > t_po + 1.0])
PC = ((PORTAL_A[0] + PORTAL_B[0]) / 2, (PORTAL_A[1] + PORTAL_B[1]) / 2)
def bottom_e(x, z): return max(0.5, min(ramp_h(x, z) + 0.3, max(0.6 * ramp_h(x, z), 3.25 - 0.32 * math.hypot(x - PC[0], z - PC[1]))))
bank_e_h = blend([(RAMP_NE, lambda x, z: ramp_h(x, z) + 0.3), (ST_S_EDGE, lambda x, z: stair_pitch(ST_A and ((x - ST_A[0]) * ST_U[0] + (z - ST_A[1]) * ST_U[1])) + 0.3),
                  (BOTTOM_E, bottom_e)])
# strip between the ramp (SW side) and EXP / the terrace edge
STRIP = Polygon([RP.off(t, -RAMP_W / 2) for t in NR_T] + [e_pt(23.0, 0.4), e_pt(12.0, 0.4), e_pt(0.0, 0.4), ne_pt(43.0, 0.4), ne_pt(20.0, 0.4), ne_pt(10.0, 3.0)]).buffer(0)
STRIP = STRIP.difference(TERRACE).difference(EXP.buffer(0.4)).difference(RAMP)
STRIP = max(polys_of(STRIP), key=lambda g: g.area)
def strip_h(x, z): return ramp_h(x, z) + 0.15      # photo 19: low steel-edged bed beside the ramp head
# planted slope between the stair and the drum
UP_EDGE_SLOPE = LineString([(153.6, 238.6), (149.3, 244.0), (147.9, 250.0), st(ST_TOP, ST_W / 2 + 0.4)])
SLOPE_BOT = LineString([st(ST_END, ST_W / 2 + 0.4), (161.0, 259.6), (166.4, 256.0), (170.0, 252.0)])
slope_h = blend([(UP_EDGE_SLOPE, lambda x, z: H_UP), (SLOPE_BOT, lambda x, z: 0.3),       # photo 12: low granite kerb at the foot
                 (ST_N_EDGE, lambda x, z: stair_pitch((x - ST_A[0]) * ST_U[0] + (z - ST_A[1]) * ST_U[1]) + 0.12)], p=1.6)
# rain garden: sunken cells east of the ramp; planted west part beside EXP's E face / the ramp foot
# round 12: the ramp walk runs on past its foot (R_END) at plaza level along the OSM footway to the Columbus Ave
# sidewalk (owner photo 02: the ramp comes down to the street end); the rain garden used to close the foot (dead end)
RAMP_RUN = RP.band(R_END - 0.5, RP.L, RAMP_W / 2, -RAMP_W / 2)
RAIN_E = RAIN_OSM.difference(RAMP.buffer(1.3)).difference(RAMP_RUN.buffer(0.3)).difference(BANK_E)
RAIN_E = max(polys_of(RAIN_E), key=lambda g: g.representative_point().x)
RAIN_W = RAIN_OSM.difference(RAMP.buffer(0.2)).difference(RAMP_RUN.buffer(0.3)).difference(RAIN_E.buffer(0.5)).difference(STRIP).difference(EXP.buffer(0.4))
RAIN_W = unary_union([g for g in polys_of(RAIN_W) if g.area > 3])
# walk under EXP's E-face overhang (grade, from the terrace end to Columbus Ave)
_k0 = min(range(len(EXP_F)), key=lambda i: (EXP_F[i][0] - e_pt(5.0, 0)[0]) ** 2 + (EXP_F[i][1] - e_pt(5.0, 0)[1]) ** 2)
_k1 = min(range(len(EXP_F)), key=lambda i: (EXP_F[i][0] - 168.0) ** 2 + (EXP_F[i][1] - 311.0) ** 2)
EWALK = Polygon(eoff(EXP_F, 0.45)[_k0:_k1 + 1] + eoff(EXP_F, -1.75)[_k0:_k1 + 1][::-1]).buffer(0).difference(TERRACE).difference(STRIP)
# upper beds (corten-edged raised planters in the loop; aerial dark ovals, OSM trees 141.8,236.3 / 131.1,247.7 / 135.3,250.2)
UBED1 = Polygon(ellipse(141.6, 235.9, 3.7, 3.0, 0.5, 28, 0.06, 11)); UBED2 = Polygon(ellipse(133.0, 247.4, 4.4, 3.0, -0.75, 30, 0.06, 12))
UBED3 = Polygon(rect(151.3, 226.4, 3.4, 1.4, math.atan2(229.2 - 223.5, 147.6 - 146.7) + 0.0)) if False else Polygon(rect(150.6, 225.0, 1.4, 3.6, -0.2))
UBED4 = Polygon(rect(153.6, 235.2, 1.4, 3.2, -0.62))
UBEDS = [UBED1, UBED2, UBED3, UBED4]

# round 12: the bridge deck beyond the deck-end line is at plaza level too -- without it edge_rails saw a drop there and
# put a mesh guard (and its collider) right across the bridge end, so you could not walk off the bridge onto the plaza
DECK_TAIL = Polygon([DE_L, DE_R, (DE_R[0] - DECK_T[0] * 6, DE_R[1] - DECK_T[1] * 6), (DE_L[0] - DECK_T[0] * 6, DE_L[1] - DECK_T[1] * 6)])
REG = [('top', TOP, lambda x, z: H_UP), ('deck', DECK_TAIL, lambda x, z: H_UP), ('stair', STAIR, lambda x, z: stair_y((x - ST_A[0]) * ST_U[0] + (z - ST_A[1]) * ST_U[1])),
       ('ramp', RAMP, ramp_h), ('bank', BANK_E, bank_e_h), ('strip', STRIP, strip_h), ('slope', SLOPE, slope_h)]
def h_at(x, z):
    pt = Point(x, z)
    if ISEC.contains(pt) or EXP.buffer(-0.05).contains(pt) and not TERRACE.contains(pt): return 99.0
    best = None
    for n, g, f in REG:
        if g.contains(pt): v = f(x, z); best = v if best is None else max(best, v)
    return best if best is not None else Y_PL

# ================================================================== 1. raised masses (with the tunnel cut through)
TUN_Y = Y_PL + TUN_H
def mass(g, y1f, col, colTop, cell=1.6, colf=None):
    out = g.difference(TUNNEL); ins = g.intersection(TUNNEL)
    solid(ground, out, 0.0, y1f, col, cell=cell, colTop=colTop, colf=colf)
    if not ins.is_empty:
        solid(ground, ins, TUN_Y, y1f, col, cell=cell, colTop=colTop, colf=colf, bottom=True)
    return out, ins
def wallcol(h): return hexc(P['corten']) if h < 0.95 else jit(P['board'], 0.03)

# upper plaza + terrace (one slab): light concrete pavers on the plaza, grey stone on the terrace
def top_col(x, z):
    return hexc(P['terr']) if TERRACE.contains(Point(x, z)) else hexc(P['upPave'])
TOP_FILL = TOP
mass(TOP_FILL, H_UP, jit(P['board'], 0.02), None, cell=3.0, colf=top_col)
for a_, b_, c_ in triangulate(TERRACE, 3.0):      # textured plank layer, planks along EXP's NE face
    pts = [(p[0], H_UP + 0.004, p[1]) for p in (a_, b_, c_)]
    face(terrp, pts, (1, 1, 1), hint=[0, 1, 0], uv=[((p[0] * NE_T[0] + p[1] * NE_T[1]) / 4.0, (p[0] * NE_N[0] + p[1] * NE_N[1]) / 4.0) for p in (a_, b_, c_)])
# ramp slab (concrete), stair (granite), banks / strip / slope (planted, mulch)
mass(RAMP, lambda x, z: ramp_h(x, z), hexc(P['board']), hexc('#b2aea6'), cell=1.0)
mass(BANK_E, bank_e_h, hexc(P['board']), hexc(P['mulch']), cell=1.4)
mass(STRIP, strip_h, hexc(P['board']), hexc('#7a6248'), cell=1.4)   # round 11 (photo 14): lighter brown mulch under the terrace rail
# round 11 (photo 14): river-cobble strip along the ramp's edge at the foot of the bed
_COB = STRIP.intersection(RAMP_SW.buffer(0.55)).difference(RAMP.buffer(0.05))
if not _COB.is_empty:
    top_surface(ground, _COB, lambda x, z: strip_h(x, z) + 0.02, hexc(P['stone']), cell=0.25, colf=lambda x, z: jit('#b8b2a6', 0.14))
solid(ground, SLOPE, 0.0, slope_h, hexc(P['board']), cell=1.4, colTop=hexc(P['mulch']))
solid(ground, RAIN_W, 0.0, 0.42, hexc('#2b2c2d'), colTop=hexc(P['mulch']))   # round 10: dark steel sides, no rust (photo 14)
for b in UBEDS:
    solid(ground, b, H_UP, H_UP + 0.5, hexc(P['corten']), colTop=hexc(P['mulch']))

# stair: two granite flights of 13 risers + landing, solid to grade, cheek walls, stainless handrails
def stp(s, d, y): return (ST_A[0] + ST_U[0] * s + ST_N[0] * d, y, ST_A[1] + ST_U[1] * s + ST_N[1] * d)
for k in range(2 * NRISE):
    s0 = ST_TOP + k * TREAD if k < NRISE else ST_F2 + (k - NRISE) * TREAD
    y = H_UP - RISE * (k + 1)
    g = Polygon([stp(s0, ST_W / 2, 0)[::2], stp(s0 + TREAD + 0.01, ST_W / 2, 0)[::2], stp(s0 + TREAD + 0.01, -ST_W / 2, 0)[::2], stp(s0, -ST_W / 2, 0)[::2]])
    solid(ground, g, 0, y, jit(P['granite'], 0.03), colTop=jit(P['granite'], 0.05))
gl = Polygon([stp(ST_F1E, ST_W / 2, 0)[::2], stp(ST_F2, ST_W / 2, 0)[::2], stp(ST_F2, -ST_W / 2, 0)[::2], stp(ST_F1E, -ST_W / 2, 0)[::2]])
solid(ground, gl, 0, H_UP - RISE * NRISE, hexc(P['granite']), colTop=hexc(P['graniteD']))
for sd in (-1, 1):
    d = sd * (ST_W / 2 + 0.2)
    ss = [ST_TOP - 0.3 + k * 0.5 for k in range(int((ST_END + 0.3 - ST_TOP) / 0.5) + 2)]
    cheek = Polygon([stp(s, d - 0.2, 0)[::2] for s in ss] + [stp(s, d + 0.2, 0)[::2] for s in reversed(ss)])
    solid(ground, cheek, 0, lambda x, z: stair_pitch((x - ST_A[0]) * ST_U[0] + (z - ST_A[1]) * ST_U[1]) + 0.25, hexc(P['granite']), cell=0.6)
    col_line([stp(ST_TOP - 0.2, d, 0)[::2], stp(ST_END, d, 0)[::2]], H_UP + 1.3)
    # handrail on the inside of each cheek wall + posts
    hr = [stp(s, d - sd * 0.32, stair_pitch(s) + 0.92) for s in [ST_TOP - 0.3] + [ST_TOP + k * 0.6 for k in range(int((ST_END - ST_TOP) / 0.6) + 1)] + [ST_END + 0.3]]
    tube(steel, hr, 0.024, hexc(P['steel']), n=6)
    for s in [ST_TOP + 0.3, (ST_TOP + ST_F1E) / 2, ST_F1E - 0.3, ST_F2 + 0.3, (ST_F2 + ST_END) / 2, ST_END - 0.2]:
        cyl(steel, stp(s, d - sd * 0.32, stair_y(s)), stp(s, d - sd * 0.32, stair_pitch(s) + 0.92), 0.022, hexc(P['steel']), n=6)
# centre rail
cr = [stp(s, 0, stair_pitch(s) + 0.92) for s in [ST_TOP + 0.3 + k * 0.6 for k in range(int((ST_END - 0.3 - ST_TOP - 0.3) / 0.6) + 1)]]
tube(steel, cr, 0.024, hexc(P['steel']), n=6)
for s in [ST_TOP + 0.4, ST_F1E - 0.2, ST_F2 + 0.2, ST_END - 0.4]: cyl(steel, stp(s, 0, stair_y(s)), stp(s, 0, stair_pitch(s) + 0.92), 0.022, hexc(P['steel']), n=6)
L['walk']['steps'].append({'poly': rp(list(STAIR.exterior.coords)[:-1]), 'o': list(ST_A), 'u': [round(ST_U[0], 5), round(ST_U[1], 5)], 'top': ST_TOP, 'f1e': ST_F1E,
                           'f2': ST_F2, 'end': ST_END, 'rise': round(RISE, 5), 'tread': TREAD, 'n': NRISE, 'y0': H_UP, 'y1': Y_PL})

# ================================================================== 2. tunnel (lower passage to EXP's lower door) + portal
solid(ground, TUNNEL, 0, Y_PL, hexc(P['paveM']))
L['walk']['flat'].append({'poly': rp(list(TUNNEL.exterior.coords)[:-1]), 'y': Y_PL})
# portal: board-formed frame proud of the face, lintel
pu = (PORTAL_B[0] - PORTAL_A[0], PORTAL_B[1] - PORTAL_A[1]); pl_ = math.hypot(*pu); pu = (pu[0] / pl_, pu[1] / pl_)
pn = (-TUN_U[0], -TUN_U[1])                    # out of the portal (toward the plaza)
for sg, pt_ in ((-1, PORTAL_A), (1, PORTAL_B)):
    c = (pt_[0] + pu[0] * sg * 0.25 + pn[0] * 0.12, pt_[1] + pu[1] * sg * 0.25 + pn[1] * 0.12)
    obox(ground, (c[0], 0, c[1]), pu, pn, 0.5, TUN_Y + 0.45, 0.24, jit(P['boardD'], 0.02))
obox(ground, (PC[0] + pn[0] * 0.12, TUN_Y, PC[1] + pn[1] * 0.12), pu, pn, TUN_W + 1.0, 0.45, 0.24, jit(P['boardD'], 0.02))
# door at the far end (glazed pair in a dark frame), on EXP's ground-floor glazing line
du = (TUN_U[1], -TUN_U[0])
dc = (TUN_DOOR[0] - TUN_U[0] * 0.02, TUN_DOOR[1] - TUN_U[1] * 0.02)
obox(paint, (dc[0], Y_PL, dc[1]), du, TUN_U, TUN_W - 0.1, TUN_H - 0.02, 0.06, hexc('#2c3034'))
col_line([(TUN_DOOR[0] + du[0] * 1.6, TUN_DOOR[1] + du[1] * 1.6), (TUN_DOOR[0] - du[0] * 1.6, TUN_DOOR[1] - du[1] * 1.6)], 2.8, 0)

# ================================================================== 3. rails (stainless top + bottom rail, posts, mesh infill)
RAILS = []
def rail(pts3, y0col=0.0, h=1.07, posts=1.6, mesh=True, collide=True):
    """pts3: [(x, ybase, z)] along the edge"""
    if len(pts3) < 2: return
    top = [(x, y + h, z) for x, y, z in pts3]; bot = [(x, y + 0.1, z) for x, y, z in pts3]
    # open variant (EXP terrace, owner photo 14 close-up): one flat stainless top bar (~60 x 15 mm) on flat-bar posts,
    # no infill (the mesh in the photo belongs to the walk's guard beyond)
    if mesh:
        tube(steel, top, 0.026, hexc(P['steel']), n=6); tube(steel, bot, 0.016, hexc(P['steel']), n=5)
    else:
        L_, R_, Lb, Rb = [], [], [], []
        for i, (x, y, z) in enumerate(top):
            a = top[max(0, i - 1)]; b = top[min(len(top) - 1, i + 1)]; dx, dz = b[0] - a[0], b[2] - a[2]; l = math.hypot(dx, dz) or 1
            nx, nz = -dz / l * 0.03, dx / l * 0.03
            L_.append((x + nx, y, z + nz)); R_.append((x - nx, y, z - nz)); Lb.append((x + nx, y - 0.015, z + nz)); Rb.append((x - nx, y - 0.015, z - nz))
        quad_strip(steel, R_, L_, hexc(P['steel']), double=True)     # top face
        quad_strip(steel, Lb, L_, hexc(P['steel']), double=True)     # side faces
        quad_strip(steel, Rb, R_, hexc(P['steel']), double=True)
        # round 9 (photo 14 close crop): a second, low flat bar runs along the paver edge ~0.3 m up
        lo = [(x, y + 0.3, z) for x, y, z in pts3]
        quad_strip(steel, [(x, y - 0.04, z) for x, y, z in lo], lo, hexc(P['steel']), double=True)
    acc = 0.0
    for i, p in enumerate(pts3):
        if i: acc += math.hypot(p[0] - pts3[i - 1][0], p[2] - pts3[i - 1][2])
        if i == 0 or i == len(pts3) - 1 or acc >= (posts if mesh else 1.5):
            cyl(steel, p, (p[0], p[1] + h, p[2]), 0.022 if mesh else 0.02, hexc(P['steel']), n=6 if mesh else 4, caps=False); acc = 0.0
    if mesh:
        A_ = [(x, y + 0.12, z) for x, y, z in pts3]; B_ = [(x, y + h - 0.06, z) for x, y, z in pts3]
        u = [0.0]
        for i in range(1, len(pts3)): u.append(u[-1] + math.hypot(pts3[i][0] - pts3[i - 1][0], pts3[i][2] - pts3[i - 1][2]))
        quad_strip(meshm, A_, B_, (1, 1, 1, 1), double=False, uvf=lambda i: [(u[i] / 0.6, 0), (u[i + 1] / 0.6, 0), (u[i + 1] / 0.6, (h - 0.18) / 0.6), (u[i] / 0.6, (h - 0.18) / 0.6)])
    if collide:
        # chunks of ~6 m with their own y range; lifted over the tunnel
        k = 0
        while k < len(pts3) - 1:
            seg = pts3[k:k + 13]
            over = any(TUNNEL.contains(Point(x, z)) for x, y, z in seg)
            col_line([(x, z) for x, y, z in seg], max(y for x, y, z in seg) + h + 0.1, TUN_Y + 0.05 if over else y0col)
            k += 12
    RAILS.append(pts3)

def dens(ring, step=0.5):
    out = []
    for a, b in zip(ring, ring[1:]):
        L_ = math.hypot(b[0] - a[0], b[1] - a[1]); n = max(1, math.ceil(L_ / step))
        for k in range(n): out.append((a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n))
    out.append(ring[-1]); return out

_TB = TERRACE.buffer(0.6)
def _onterr(run): return sum(_TB.contains(Point(x, z)) for x, y, z in run) > 0.5 * len(run)
def edge_rails(g, hf, inset=0.12, drop=0.45, skip=None):
    """rail along the parts of g's boundary that drop > `drop` to the outside"""
    for p in polys_of(g):
        p = shapely.geometry.polygon.orient(p, 1.0)
        for ring in [list(p.exterior.coords)]:
            pts = dens(ring, 0.5); run = []
            for i in range(len(pts) - 1):
                a, b = pts[i], pts[i + 1]; dx, dz = b[0] - a[0], b[1] - a[1]; l = math.hypot(dx, dz) or 1
                m = ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2); o = (m[0] + dz / l * 0.6, m[1] - dx / l * 0.6)
                ins = (m[0] - dz / l * inset, m[1] + dx / l * inset)
                need = (hf(*m) - h_at(*o) > drop) and h_at(*o) < 90 and not (skip and skip(*m))
                if need: run.append((ins[0], hf(*ins), ins[1]))
                elif run: rail(run, mesh=not _onterr(run)); run = []
            if run: rail(run, mesh=not _onterr(run))

edge_rails(TOP, lambda x, z: H_UP)
# ramp: rails on both sides from where it leaves the plaza down to the foot; owner photo 19: the north-east rail starts
# ~1.2 m before the slope (along the bed with the 'ramp is for pedestrian traffic only' sign)
for sd in (1, -1):
    pts = [(*RP.off(t, sd * (RAMP_W / 2 - 0.12)),) for t in ([R_FLAT - 1.2, R_FLAT - 0.6] if sd > 0 else []) + NR_T if t < R_END - 0.4]
    rail([(x, ramp_h(x, z), z) for x, z in pts])

# ================================================================== 4. Columbus Ave plaza paving: curved light / mid / dark bands
import numpy as np
import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
BEDS_G = [DRUM_BED, RAIN_E, HALFMOON, ISEC_SE_BED, ISEC_SE_BED2]
MASS_ALL = unary_union([TOP, STAIR, RAMP, BANK_E, STRIP, SLOPE, RAIN_W, TUNNEL] + [g.buffer(0.01) for g in BEDS_G])
PAVE = unary_union([SITE_G, EWALK]).difference(MASS_ALL)
SETT_C = [(168.8, 269.4), (176.3, 280.0), (183.9, 284.6)]       # Y-bench sett circles (aerial), trees: OSM nodes beside them
SETT_R = 3.3
SETTS = unary_union([Point(c).buffer(SETT_R, 32) for c in SETT_C])
ISEC_SE_SETT = ISEC.buffer(6.5).difference(ISEC.buffer(0.0)).intersection(Polygon([(214.0, 268.0), (233.0, 250.0), (242.0, 256.0), (224.0, 274.0)]))
PAVE_B = PAVE.difference(SETTS).difference(ISEC_SE_SETT)
gx = np.arange(150, 245, 0.25); gz = np.arange(235, 320, 0.25); X, Z = np.meshgrid(gx, gz)
D = shapely.distance(ISEC, shapely.points(X.ravel(), Z.ravel())).reshape(X.shape)
TH = np.arctan2(Z - 238.0, X - 187.0)
Fv = D + 1.25 * np.sin(0.23 * D + 2.4 * TH) + 0.6 * np.sin(0.09 * D - 1.3 * TH)
PAT = [('L', 1.7), ('D', 0.45), ('M', 1.1), ('D', 0.32), ('L', 2.3), ('M', 0.75)]
levels = [-5.0]; kinds = []
while levels[-1] < Fv.max() + 1:
    for k, w in PAT: levels.append(levels[-1] + w); kinds.append(k)
cs = plt.contourf(X, Z, Fv, levels=levels)
BAND = {'L': [], 'M': [], 'D': []}
for i, path in enumerate(cs.get_paths()):
    if i >= len(kinds): break
    acc_g = None
    for ring in path.to_polygons(closed_only=True):
        if len(ring) < 4: continue
        pg = Polygon(ring).buffer(0)
        acc_g = pg if acc_g is None else acc_g.symmetric_difference(pg)
    if acc_g is not None and not acc_g.is_empty: BAND[kinds[i]].append(acc_g)
plt.close('all')
BCOL = {'L': P['paveL'], 'M': P['paveM'], 'D': P['paveD']}
for k, gs in BAND.items():
    g = unary_union(gs).buffer(0).intersection(PAVE_B)
    top_surface(ground, g, lambda x, z: Y_PL, hexc(BCOL[k]))
# sett circles (dark granite setts, light rim) and the setts along ISEC's Columbus Ave face
for c in SETT_C:
    disk = Point(c).buffer(SETT_R, 32).intersection(PAVE)
    top_surface(ground, disk.difference(Point(c).buffer(SETT_R - 0.35, 32)), lambda x, z: Y_PL, hexc(P['settL']))
    top_surface(ground, disk.intersection(Point(c).buffer(SETT_R - 0.35, 32)), lambda x, z: Y_PL, hexc(P['sett']),
                colf=lambda x, z: jit(P['sett'], 0.08))
top_surface(ground, ISEC_SE_SETT.intersection(PAVE), lambda x, z: Y_PL, hexc(P['sett']), cell=2.0, colf=lambda x, z: jit(P['sett'], 0.08))
# the paving slab's edge (bike path side etc.) as a 0.15 kerb face
for p in polys_of(PAVE):
    p = shapely.geometry.polygon.orient(p, 1.0); ring_walls(ground, p.exterior.coords, lambda x, z: 0.0, lambda x, z: Y_PL, hexc(P['paveM']))
for p in polys_of(PAVE):
    if p.area > 30: L['walk']['flat'].append({'poly': rp(list(p.simplify(0.1).exterior.coords)[:-1]), 'y': Y_PL})

# ================================================================== 5. beds at grade
def edged_bed(g, top, edge_h, edge_col, soil_col, w=0.18):
    ring = g.difference(g.buffer(-w))
    solid(ground, ring, 0.0, edge_h, edge_col)
    solid(ground, g.buffer(-w), 0.0, top, soil_col, top=True, sides=False)
    col_poly(g, edge_h + 0.9)
# round 10 (photo 14): soft-edged beds, no rust kerb: a thin dark steel strip flush with the paving, mulch just below
edged_bed(DRUM_BED, Y_PL - 0.02, Y_PL + 0.015, hexc('#2b2c2d'), hexc(P['mulch']), w=0.03)
edged_bed(ISEC_SE_BED, Y_PL - 0.02, Y_PL + 0.015, hexc('#2b2c2d'), hexc(P['mulch']), w=0.03)
edged_bed(ISEC_SE_BED2, Y_PL - 0.02, Y_PL + 0.015, hexc('#2b2c2d'), hexc(P['mulch']), w=0.03)
edged_bed(HALFMOON, 0.5, 0.6, hexc(P['concrete']), hexc(P['mulch']), w=0.3)        # raised concrete planter by the bike path
# rain garden: sunken planted cells divided by river-stone runnels, corten edge
solid(ground, RAIN_E.difference(RAIN_E.buffer(-0.04)), 0.0, Y_PL + 0.015, hexc('#2b2c2d'))   # round 10: flush dark steel strip (photo 14)
inner = RAIN_E.buffer(-0.04)
rc = RAIN_E.centroid
runs = [LineString([(rc.x + 14 * math.cos(a), rc.y + 14 * math.sin(a)), (rc.x - 14 * math.cos(a), rc.y - 14 * math.sin(a))]) for a in (0.35, 1.45, 2.4)]
runnel = unary_union([r.buffer(0.35) for r in runs]).intersection(inner)
top_surface(ground, runnel, lambda x, z: 0.04, hexc(P['stone']), colf=lambda x, z: jit(P['stone'], 0.1))
top_surface(ground, inner.difference(runnel), lambda x, z: 0.06, hexc(P['mulch']))
col_poly(RAIN_E, 1.2)
col_poly(RAIN_W, 1.3)

# ================================================================== 6. planting
# Trees, conifers and shrubs are built in Blender by the shared kit tools/blender/treekit.py (make_blend.py reads
# 'plants' from mesh.json): fine twig-card silhouettes, two materials for all of them. Only grass clumps stay here.
PLANTS = []
def scatter(g, density, yf, kinds, seed):
    rr = random.Random(seed); x0, z0, x1, z1 = g.bounds; n = int(g.area * density)
    tries = 0; placed = 0
    while placed < n and tries < n * 6:
        tries += 1; x, z = rr.uniform(x0, x1), rr.uniform(z0, z1)
        if not g.contains(Point(x, z)): continue
        y = yf(x, z); kd = rr.random()
        if kd < kinds[0]:   # winter shrubs: evergreen boxwood / rhodo and bare twiggy deciduous ones (photos 12/15/17)
            k = rr.random(); kind = 'boxwood' if k < 0.45 else ('rhodo' if k < 0.62 else 'winter_bare')
            PLANTS.append(['shrub', round(x, 2), round(y - 0.04, 2), round(z, 2), rr.randint(0, 99999), kind, round(rr.uniform(0.55, 1.05) * (1.25 if kind == 'winter_bare' else 1.0), 2)])
        else:
            tuft(ground, x, y, z, rr.uniform(0.2, 0.32), rr.uniform(0.3, 0.55), jit(rr.choice([P['grass'], P['grass2']]), 0.08, rr), seed=rr.randint(0, 9999), blades=9)
        placed += 1
# winter planting (owner photos 02/03/05/06/12/15/17): dark mulch, sparse rounded shrubs, a few tan grass clumps
scatter(DRUM_BED.buffer(-0.4), 0.3, lambda x, z: Y_PL - 0.02, (0.75,), 1)
scatter(ISEC_SE_BED.buffer(-0.4), 0.3, lambda x, z: Y_PL - 0.02, (0.75,), 2)
scatter(ISEC_SE_BED2.buffer(-0.3), 0.35, lambda x, z: Y_PL - 0.02, (0.8,), 9)
scatter(HALFMOON.buffer(-0.5), 0.25, lambda x, z: 0.5, (0.7,), 3)
scatter(inner.difference(runnel.buffer(0.2)), 0.4, lambda x, z: 0.06, (0.55,), 4)
scatter(RAIN_W.buffer(-0.3), 0.3, lambda x, z: 0.42, (0.7,), 5)
scatter(BANK_E.buffer(-0.5).difference(TUNNEL.buffer(0.3)), 0.22, bank_e_h, (0.8,), 6)
scatter(BANK_E.buffer(-0.5).intersection(TUNNEL.buffer(0.3)), 0.22, bank_e_h, (0.8,), 61)
scatter(STRIP.buffer(-0.4), 0.4, strip_h, (0.8,), 7)          # photo 14: dense shrubs under the terrace rail
scatter(SLOPE.buffer(-0.5).difference(ISEC.buffer(-0.5)), 0.2, slope_h, (0.8,), 8)
# owner photo 19: low steel-edged bed along EXP's glass from the ramp head to the entrance canopy (groundcover + shrubs)
FBED = Polygon([ne_pt(s, -4.1) for s in (6.0, 17.5)] + [ne_pt(17.5 - k * 0.5, -4.0 + 2.6 * math.sin(math.pi * (11.5 - k * 0.5) / 11.5) ** 0.5) for k in range(24)]).buffer(0)
FBED = FBED.intersection(TERRACE.buffer(-0.05))
if not FBED.is_empty:
    solid(ground, FBED.difference(FBED.buffer(-0.08)), H_UP, H_UP + 0.15, hexc(P['canopy']))
    solid(ground, FBED.buffer(-0.08), H_UP, H_UP + 0.1, hexc(P['mulch']), sides=False)
    scatter(FBED.buffer(-0.3), 0.6, lambda x, z: H_UP + 0.1, (0.6,), 30)
    col_poly(FBED, H_UP + 0.9, H_UP)
# owner photo 14: the bed between the terrace rail and the ramp is a low mulch bed with sparse low bare shrubs
# (0.5-0.8 m boxwood clumps, round 6) and a few bare saplings; the ramp and its rail read clearly beyond it
_ER = STRIP.intersection(TERRACE.buffer(2.2)).buffer(-0.25)
_rs = random.Random(91); _n = int(_ER.area * 0.27); _k = 0; _bx = _ER.bounds
while _k < _n and not _ER.is_empty:
    x, z = _rs.uniform(_bx[0], _bx[2]), _rs.uniform(_bx[1], _bx[3])
    if not _ER.contains(Point(x, z)): continue
    yb = strip_h(x, z); sz = _rs.uniform(0.5, 0.8)
    PLANTS.append(['shrub', round(x, 2), round(yb - 0.04, 2), round(z, 2), _rs.randint(0, 99999), 'boxwood', round(sz, 2)]); _k += 1   # round 6: dark-green low boxwood clumps
for i, b in enumerate(UBEDS): scatter(b.buffer(-0.3), 0.35, lambda x, z: H_UP + 0.5, (0.75,), 20 + i)
# owner photo 19: at the ramp head the bed on the ramp's south-west side starts with a clump of ~1.2-1.6 m evergreen
# shrubs (they hide the ramp's south-west rail from the plaza)
_TIP = STRIP.intersection(Point(*RP.off(13.0, -3.2)).buffer(3.5)).buffer(-0.35)
_rs2 = random.Random(93); _k = 0; _bx = _TIP.bounds if not _TIP.is_empty else None; _tries = 0; _pl = []
while _bx and _k < 6 and _tries < 2000:
    _tries += 1; x, z = _rs2.uniform(_bx[0], _bx[2]), _rs2.uniform(_bx[1], _bx[3])
    if not _TIP.contains(Point(x, z)) or any(math.hypot(x - a, z - c) < 1.1 for a, c in _pl): continue
    _pl.append((x, z)); PLANTS.append(['shrub', round(x, 2), round(strip_h(x, z) - 0.04, 2), round(z, 2), _rs2.randint(0, 99999), 'boxwood' if _k % 3 else 'rhodo', round(_rs2.uniform(1.2, 1.6), 2)]); _k += 1
print('ramp-head shrubs', _k)

# ---- trees (treekit specs; greenery places none in the site). Colliders on the trunks.
TREES = []
def bare_tree(x, y, z, h, seed, dbh=0.08, form='oval', bark=None):
    PLANTS.append(['tree', round(x, 2), round(y, 2), round(z, 2), seed, round(h, 2), dbh, form, bark])
    TREES.append((round(x, 2), round(z, 2), round(h, 1))); col_circle(x, z, dbh / 2 + 0.06, y + 3.0, 0.0)
def multistem(x, y, z, h, seed):   # photo 15: bare multi-stem shrub (serviceberry-like)
    PLANTS.append(['tree', round(x, 2), round(y, 2), round(z, 2), seed, round(h, 2), 0.05, 'multistem', '#6b5d52'])
def larch(x, y, z, h, seed):
    PLANTS.append(['conifer', round(x, 2), round(y, 2), round(z, 2), seed, round(h, 2), 'larch_gold'])
    TREES.append((round(x, 2), round(z, 2), round(h, 1))); col_circle(x, z, 0.15, y + 3.0, 0.0)
def spots(g, n, seed, gap=3.5, inset=0.8):
    rr = random.Random(seed); g2 = g.buffer(-inset); out = []; x0, z0, x1, z1 = g2.bounds; tries = 0
    while len(out) < n and tries < 4000 and not g2.is_empty:
        tries += 1; x, z = rr.uniform(x0, x1), rr.uniform(z0, z1)
        if g2.contains(Point(x, z)) and all(math.hypot(x - a, z - b) > gap for a, b in out): out.append((x, z))
    return out
_seed = [100]
def trees_in(g, n, hf, hr, gap=3.5, kind=bare_tree, **kw):
    for x, z in spots(g, n, _seed[0], gap):
        _seed[0] += 1; rr = random.Random(_seed[0]); kind(x, hf(x, z), z, rr.uniform(*hr), _seed[0], **kw)
trees_in(SLOPE.difference(ISEC.buffer(1.0)), 4, slope_h, (3.2, 4.2), 4.5, dbh=0.06)              # photo 12: thin young trees on the bank
trees_in(BANK_E.difference(TUNNEL.buffer(0.5)), 5, bank_e_h, (3.8, 5.5), 3.5, dbh=0.07)           # photo 17
_s0 = _seed[0]   # round 6 (owner photo 14): only 2-3 slim saplings in the strip; later beds keep their seeds
trees_in(STRIP.difference(_ER.buffer(1.0)), 3, strip_h, (3.0, 3.8), 5.0, dbh=0.05)                # photo 17/19 (fewer, slimmer)
trees_in(STRIP.difference(_ER.buffer(1.0)), 3, strip_h, (2.2, 2.8), 3.0, kind=multistem)          # photo 15: bare multi-stem shrubs
_seed[0] = _s0 + 14
trees_in(DRUM_BED, 6, lambda x, z: Y_PL - 0.02, (4.5, 6.5), 4.0, dbh=0.1)                               # photo 04/05
trees_in(RAIN_W, 3, lambda x, z: 0.42, (4.0, 5.0), 3.5, dbh=0.08, form='multistem', bark='#d6d2c8')   # birch clumps
trees_in(HALFMOON, 4, lambda x, z: 0.5, (6.5, 8.0), 4.0, dbh=0.2, form='vase')                   # photo 03: honey-locust-like street trees
trees_in(ISEC_SE_BED, 1, lambda x, z: Y_PL - 0.02, (4.5, 5.5), dbh=0.09)
for b in UBEDS: trees_in(b, 1, lambda x, z: H_UP + 0.5, (4.0, 5.0), dbh=0.08)                    # upper corten beds
trees_in(_ER, 3, strip_h, (2.6, 3.4), 3.5, dbh=0.04)                                              # photo 14: 2-3 slim saplings in the bed
for i, (c, r0) in enumerate(zip(SETT_C, (0.4, 1.1, 0.2))):                                         # photos 04/06: a young tree in each sett circle
    a = r0 + math.pi / 3 + 0.45; bare_tree(c[0] + math.cos(a) * 2.85, Y_PL, c[1] + math.sin(a) * 2.85, 5.4 + 0.4 * i, 300 + i, dbh=0.11)   # clear of the stools
bare_tree(*(lambda p: (p[0], Y_PL, p[1]))((216.7 + 0.7614 * 6.0 + 0.6494 * 4.4, 267.3 - 0.6494 * 6.0 + 0.7614 * 4.4)), 5.5, 310, dbh=0.12)  # photo 01 setts tree
_lp = nearest_points(RAIN_E.buffer(-1.0), Point(174.5, 292.5))[0]; larch(_lp.x, 0.06, _lp.y, 6.5, 320)   # photos 02/05
print('trees', len(TREES), 'plants', len(PLANTS))


# ================================================================== 7. furniture, lights, signs, sculpture
def ybench(c, rot):
    for k in range(3):
        a = rot + k * 2 * math.pi / 3; u = (math.cos(a), math.sin(a)); v = (-u[1], u[0])
        cc = (c[0] + u[0] * 1.35, c[1] + u[1] * 1.35)
        obox(paint, (cc[0], Y_PL, cc[1]), u, v, 2.1, 0.46, 0.56, jit(P['ybench'], 0.03))
        col_poly(Polygon(rect(cc[0], cc[1], 2.1, 0.56, a)), 0.5 + Y_PL)
    solid(paint, Point(c).buffer(0.42, 6), Y_PL, Y_PL + 0.46, jit(P['ybench'], 0.03))
for c, r0 in zip(SETT_C, (0.4, 1.1, 0.2)):
    ybench(c, r0)
    for k in range(3):   # stools between the arms
        a = r0 + (k + 0.5) * 2 * math.pi / 3
        x, z = c[0] + math.cos(a) * 2.2, c[1] + math.sin(a) * 2.2
        cyl(paint, (x, Y_PL, z), (x, Y_PL + 0.45, z), 0.22, jit(P['ybench'], 0.03), n=10); col_circle(x, z, 0.25, 0.6)
# cafe tables + chairs by Caffe Strega (drum west / south walk), black metal
_TRL = LineString(TERR_RAIL)
def _off_rail(x, z, dd=1.0):
    """put (x, z) at least dd in from the terrace rail line, on the terrace side"""
    n = _TRL.interpolate(_TRL.project(Point(x, z))); i = min(range(len(TERR_RAIL) - 1), key=lambda k: LineString(TERR_RAIL[k:k + 2]).distance(n))
    (ax, az), (bx, bz) = TERR_RAIL[i], TERR_RAIL[i + 1]; l = math.hypot(bx - ax, bz - az); nx, nz = -(bz - az) / l, (bx - ax) / l
    if TERRACE.contains(Point(n.x + nx * 0.5, n.y + nz * 0.5)) is False: nx, nz = -nx, -nz
    side = (x - n.x) * nx + (z - n.y) * nz
    return (x, z) if side >= dd else (n.x + nx * dd, n.y + nz * dd)
def cafe_set(x, z, a, bar=False, y0=Y_PL):
    """owner photos 04 / 14: black wire(-mesh) bistro chairs (slatted seat + back), round grey table tops on black bases"""
    ht = 1.05 if bar else 0.74; blk = hexc(P['black'])
    cyl(paint, (x, y0, z), (x, y0 + 0.03, z), 0.25, blk, n=10)
    cyl(paint, (x, y0, z), (x, y0 + ht, z), 0.035, blk, n=6, caps=False)
    cyl(paint, (x, y0 + ht - 0.03, z), (x, y0 + ht, z), 0.36, hexc('#55585b'), n=16)   # round 11: grey-silver metal top (was reading white)
    col_circle(x, z, 0.4, y0 + ht, y0)
    for k in range(2 if bar else 3):
        b = a + k * 2 * math.pi / (2 if bar else 3)
        cx, cz = x + math.cos(b) * 0.68, z + math.sin(b) * 0.68
        sh = 0.75 if bar else 0.45
        u = (math.cos(b), math.sin(b)); v = (-u[1], u[0])
        for su in (-1, 1):                      # legs (splayed)
            for sv in (-1, 1):
                px, pz = cx + u[0] * su * 0.2 + v[0] * sv * 0.2, cz + u[1] * su * 0.2 + v[1] * sv * 0.2
                qx, qz = cx + u[0] * su * 0.17 + v[0] * sv * 0.17, cz + u[1] * su * 0.17 + v[1] * sv * 0.17
                cyl(paint, (px, y0, pz), (qx, y0 + sh, qz), 0.009, blk, n=4, caps=False)
        for t in (-0.15, -0.075, 0.0, 0.075, 0.15):   # seat slats (front-back)
            p0 = (cx + v[0] * t - u[0] * 0.19, y0 + sh, cz + v[1] * t - u[1] * 0.19); p1 = (cx + v[0] * t + u[0] * 0.19, y0 + sh, cz + v[1] * t + u[1] * 0.19)
            cyl(paint, p0, p1, 0.008, blk, n=3, caps=False)
        bx, bz = cx + u[0] * 0.2, cz + u[1] * 0.2
        for t in (-0.18, -0.09, 0.0, 0.09, 0.18):     # back: vertical wires, slightly reclined, top bar
            cyl(paint, (bx + v[0] * t, y0 + sh, bz + v[1] * t), (bx + v[0] * t + u[0] * 0.06, y0 + sh + 0.42, bz + v[1] * t + u[1] * 0.06), 0.008, blk, n=3, caps=False)
        cyl(paint, (bx - v[0] * 0.2 + u[0] * 0.06, y0 + sh + 0.42, bz - v[1] * 0.2 + u[1] * 0.06), (bx + v[0] * 0.2 + u[0] * 0.06, y0 + sh + 0.42, bz + v[1] * 0.2 + u[1] * 0.06), 0.012, blk, n=4, caps=False)
for (x, z, a) in [(169.4, 262.2, 0.3), (171.8, 263.6, 1.2), (174.2, 264.4, 2.0)]:
    cafe_set(x, z, a)
# EXP terrace: bar tables along the rail, cafe sets under the overhang
# (owner photo 19: none north of the entrance canopy, where the walk runs past a planted bed along the glass)
for s, d, bar in [(28, 2.5, False), (32, 2.5, False), (36, 2.5, False), (39.5, 2.3, False),
                  (29, -2.2, True), (33.5, -2.2, True), (38, -2.2, True)]:
    if d > 0 and s >= 32: continue          # round 9: replaced along the rail by the photo-14 sets below
    x, z = _off_rail(*ne_pt(s, d)); cafe_set(x, z, s * 0.7, bar=bar, y0=H_UP)
# round 9, owner photo 14: the four round sets along the rail, back-projected from the photo at the solved pose (table top 0.74 m),
# round 10: held only 0.6 m in from the slab edge (clear of the rail); the photo's tables stand right inside the guard
for (x, z), dd in [((153.8, 278.81), 0.4), ((155.71, 280.52), 0.4), ((157.15, 281.98), 0.45), ((157.88, 283.49), 0.45)]:   # round 11: 0.4 m (accept the photo)   # round 10: eye-1.5 pose; only cleared of the rail (0.6 m), see isec-exp-14.md
    x, z = _off_rail(x, z, dd); cafe_set(x, z, x * 1.7, y0=H_UP)
# owner photo 14: more round cafe sets out in the bulge of the curved terrace edge (only where the slab is wide)
for s, d in [(20, 5.0), (24, 5.4), (27.5, 5.2), (31, 4.9), (34.5, 4.6), (22, 7.6), (26, 7.8)]:
    x, z = ne_pt(s, d)
    if TERRACE.buffer(-1.2).contains(Point(x, z)): cafe_set(x, z, s * 1.3, y0=H_UP)
# bollards by the terrace doors (dark, stainless cap)
for s in (17.0, 19.0, 22.0, 24.0):
    x, z = ne_pt(s, 3.0); cyl(paint, (x, H_UP, z), (x, H_UP + 0.9, z), 0.1, hexc('#2a2c2e'), n=10); col_circle(x, z, 0.12, H_UP + 1.0, H_UP)
# black rounded canopy over the terrace door (photo: seen from the upper plaza)
cu = NE_T; cv = NE_N
def cpt(u, v): x, z = ne_pt(20.5 + u, v); return (x, z)
can = Polygon([cpt(-3.6, -4.0), cpt(3.6, -4.0), cpt(3.6, 2.2), cpt(-3.6, 2.2)]).buffer(-1.6).buffer(1.6, 16)
solid(paint, can, H_UP + 3.3, H_UP + 3.75, hexc(P['canopy']), bottom=True)
for u in (-3.0, 3.0):
    x, z = cpt(u, 1.2); cyl(paint, (x, H_UP, z), (x, H_UP + 3.3, z), 0.05, hexc(P['canopy']), n=8); col_circle(x, z, 0.08, H_UP + 3.3, H_UP)
# board-formed wall beside the door with the cut-metal "Northeastern University / EXP" sign
wx, wz = ne_pt(25.6, -TERR_REC + 0.12)
obox(ground, (wx, H_UP, wz), NE_T, NE_N, 3.6, 3.4, 0.24, jit(P['board'], 0.02))
col_poly(Polygon(rect(wx, wz, 3.6, 0.24, math.atan2(NE_T[1], NE_T[0]))), H_UP + 3.4, H_UP)
SIGNQ = []   # (corners 3D, atlas uv rect)
def sign_quad(c, u, w, h, y0, uvr, out):
    """vertical textured quad centred c (x,z), along u, facing `out` (unit), uvr = (u0, v0, u1, v1) in atlas"""
    a = (c[0] - u[0] * w / 2 + out[0] * 0.01, c[1] - u[1] * w / 2 + out[1] * 0.01); b = (c[0] + u[0] * w / 2 + out[0] * 0.01, c[1] + u[1] * w / 2 + out[1] * 0.01)
    u0, v0, u1, v1 = uvr
    face(sign, [(a[0], y0, a[1]), (b[0], y0, b[1]), (b[0], y0 + h, b[1]), (a[0], y0 + h, a[1])], (1, 1, 1, 1), hint=[out[0], 0, out[1]],
         uv=[(u0, v0), (u1, v0), (u1, v1), (u0, v1)])
# glazed door pair at the tunnel end (atlas glass tile), facing into the passage
for sg in (-0.62, 0.62):
    c = (dc[0] + du[0] * sg - TUN_U[0] * 0.035, dc[1] + du[1] * sg - TUN_U[1] * 0.035)
    sign_quad(c, du, 1.1, 2.2, Y_PL + 0.05, (0.375, 0.0, 0.5, 0.5), (-TUN_U[0], -TUN_U[1]))
# sign faces toward the terrace (+NE_N); u runs so the text reads left->right seen from outside
sw_ = (wx + NE_N[0] * 0.12, wz + NE_N[1] * 0.12)
sign_quad(sw_, (-NE_T[0], -NE_T[1]), 3.0, 1.5, H_UP + 1.4, (0.5, 0.5, 1.0, 1.0), NE_N)
# hare sculptures (owner photos 08/09: two bronze hares on dark pyramids in concrete box planters with river stones,
# at the stair foot / drum west side) - stylised impression only
bz = hexc(P['bronze'])
def hare(HX, HZ, rot, seed):
    c, sn = math.cos(rot), math.sin(rot)
    def T(u, y, v): return (HX + c * u - sn * v, y + (0.25 if y > 1.7 else 0.1), HZ + sn * u + c * v)   # box 0.7 m, pyramid apex 2.0 m (photo 08)
    box(ground, HX, 0, HZ, 2.1, 0.7, 2.1, rot, hexc(P['concrete']))
    top_surface(ground, Polygon(rect(HX, HZ, 1.85, 1.85, rot)), lambda x, z: 0.66, hexc(P['stone']), colf=lambda x, z: jit(P['stone'], 0.12))
    col_poly(Polygon(rect(HX, HZ, 2.0, 2.0, rot)), 2.0)
    # pyramid
    base = [T(-0.85, 0.6, -0.8), T(0.85, 0.6, -0.8), T(0.85, 0.6, 0.8), T(-0.85, 0.6, 0.8)]; apex = T(0, 1.75, 0)
    for i in range(4): face(paint, [base[i], base[(i + 1) % 4], apex], hexc('#2a2826'), hint=[base[i][0] + base[(i + 1) % 4][0] - 2 * HX, 0.3, base[i][2] + base[(i + 1) % 4][2] - 2 * HZ])
    # standing hare on the apex: legs, long body, head, ears, raised arms with a cymbal
    tube(paint, [T(0, 1.75, 0), T(0.05, 2.15, 0), T(0.0, 2.65, 0), T(-0.05, 3.05, 0)], lambda i: [0.07, 0.12, 0.15, 0.1][i], bz, n=8, caps=True)
    blob(paint, *T(-0.06, 3.05, 0), 0.11, 0.13, 0.1, bz, seg=7, rings=3, seed=seed)
    for e in (-0.05, 0.05):
        tube(paint, [T(-0.06, 3.25, e), T(-0.12, 3.6, e * 1.8), T(-0.2, 3.85, e * 2.4)], lambda i: [0.035, 0.04, 0.015][i], bz, n=6)
    for e, up in ((-1, 1), (1, 0)):
        tube(paint, [T(0, 2.85, e * 0.12), T(0.12, 3.05 + 0.25 * up, e * 0.35), T(0.15, 3.25 + 0.35 * up, e * 0.42)], 0.035, bz, n=6)
    cyl(paint, T(0.15, 3.25 + 0.35, -0.42), T(0.17, 3.25 + 0.35, -0.47), 0.2, bz, n=12)
# placed in the open paving SW of the drum, clear of the passage portal (owner photos 07/08: open plaza around them)
hare(165.6, 264.0, 0.5, 3); hare(166.8, 260.8, 0.5, 4)
# "805" pylon at ISEC's Columbus Ave corner
# owner photo 01: the pylon stands ~2.8 m off the Columbus Ave face, ~11 m from ISEC's SW corner, beside a corten bed
def sef(a, o): return (216.7 + 0.7614 * a + 0.6494 * o, 267.3 - 0.6494 * a + 0.7614 * o)
PY = sef(11.0, 2.8); pang = math.atan2(252.8 - 267.3, 233.7 - 216.7); pu_ = (math.cos(pang), math.sin(pang)); pn_ = (pu_[1], -pu_[0])
obox(paint, (PY[0], Y_PL, PY[1]), pu_, pn_, 0.7, 3.3, 0.32, hexc('#2b2d30'))
col_poly(Polygon(rect(PY[0], PY[1], 0.7, 0.32, pang)), 3.5)
for sg in (1, -1):
    out = (pn_[0] * sg, pn_[1] * sg); uu = (-out[1], out[0])
    sign_quad((PY[0] + out[0] * 0.16, PY[1] + out[1] * 0.16), (uu[0] * -1, uu[1] * -1) if sg < 0 else uu, 0.62, 0.62, Y_PL + 2.4, (0.0, 0.5, 0.25, 1.0), out)
# long zig-zag concrete bench on the setts between ISEC's Columbus Ave face and the bike path (owner photo 01; ortho puts the path at ~5-9 m off the face)
for a0, o0, a1, o1 in [(0.8, 4.5, 3.0, 3.9), (3.0, 3.9, 6.6, 3.9), (6.6, 3.9, 8.4, 4.6)]:
    p0, p1 = sef(a0, o0), sef(a1, o1); L_ = math.hypot(p1[0] - p0[0], p1[1] - p0[1]); u = ((p1[0] - p0[0]) / L_, (p1[1] - p0[1]) / L_)
    obox(paint, ((p0[0] + p1[0]) / 2, Y_PL, (p0[1] + p1[1]) / 2), u, (-u[1], u[0]), L_ + 0.5, 0.5, 0.5, jit(P['ybench'], 0.02))
    col_poly(Polygon(rect((p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2, L_ + 0.5, 0.5, math.atan2(u[1], u[0]))), 0.65)
# red "Ramp is for Pedestrian Traffic Only" sign at the ramp top (on a post, facing up-slope travellers)
rx, rz = RP.off(R_FLAT + 1.0, RAMP_W / 2 + 0.35); _x, _z, tx, tz = RP.at(R_FLAT + 1.0)
cyl(steel, (rx, H_UP, rz), (rx, H_UP + 2.1, rz), 0.03, hexc(P['steel']), n=6); col_circle(rx, rz, 0.06, H_UP + 2.1, H_UP)
obox(paint, (rx, H_UP + 1.45, rz), (tz, -tx), (tx, tz), 0.46, 0.62, 0.02, hexc(P['red']))
sign_quad((rx - tx * 0.012, rz - tz * 0.012), (-tz, tx), 0.44, 0.6, H_UP + 1.46, (0.0, 0.0, 0.25, 0.5), (-tx, -tz))
# blue emergency call pole by the bridge landing (owner photo 20)
EX, EZ = 128.4, 250.6
cyl(paint, (EX, H_UP, EZ), (EX, H_UP + 2.7, EZ), 0.15, hexc(P['blue']), n=10); col_circle(EX, EZ, 0.18, H_UP + 2.7, H_UP)
cyl(lamp, (EX, H_UP + 2.7, EZ), (EX, H_UP + 2.95, EZ), 0.12, hexc('#9fc0ff'), n=10)
sign_quad((EX - 0.155, EZ), (0, -1), 0.24, 0.9, H_UP + 1.4, (0.25, 0.0, 0.375, 0.5), (-1, 0))
sign_quad((EX + 0.155, EZ), (0, 1), 0.24, 0.9, H_UP + 1.4, (0.25, 0.0, 0.375, 0.5), (1, 0))
# second emergency pole at grade by the ramp foot / bike path (owner photo 02)
EX, EZ = 170.2, 308.6
cyl(paint, (EX, Y_PL, EZ), (EX, Y_PL + 2.7, EZ), 0.15, hexc(P['blue']), n=10); col_circle(EX, EZ, 0.18, Y_PL + 2.7)
cyl(lamp, (EX, Y_PL + 2.7, EZ), (EX, Y_PL + 2.95, EZ), 0.12, hexc('#9fc0ff'), n=10)
sign_quad((EX + 0.155, EZ), (0, 1), 0.24, 0.9, Y_PL + 1.4, (0.25, 0.0, 0.375, 0.5), (1, 0))
# pink rain-garden sign (blank panel: its text is not readable in the photos)
pkx, pkz = 176.5, 288.0
cyl(steel, (pkx, Y_PL, pkz), (pkx, Y_PL + 1.0, pkz), 0.025, hexc(P['steel']), n=6)
obox(paint, (pkx, Y_PL + 0.75, pkz), (0.6, -0.8), (0.8, 0.6), 0.6, 0.45, 0.02, hexc(P['pink']))
# light poles (plaza), bollard lights (upper garden), Bigbelly bins, bike hoops
for x, z in [(190.5, 279.5), (205.5, 271.0), (180.5, 293.0), (218.0, 262.5), (163.8, 270.4)]:
    cyl(steel, (x, Y_PL, z), (x, Y_PL + 5.2, z), 0.075, hexc('#5d6266'), n=8); col_circle(x, z, 0.12, 5.4)
    obox(paint, (x, Y_PL + 5.2, z), (1, 0), (0, 1), 0.55, 0.12, 0.28, hexc('#3b3e41'))
    obox(lamp, (x, Y_PL + 5.17, z), (1, 0), (0, 1), 0.45, 0.03, 0.2, hexc('#fff1d6'))
for x, z in [(149.2, 228.9), (151.6, 233.0), (154.6, 237.6), (144.0, 241.6), (137.0, 251.6), (129.8, 244.0)]:
    cyl(paint, (x, H_UP, z), (x, H_UP + 0.85, z), 0.09, hexc('#2f3235'), n=10); col_circle(x, z, 0.12, H_UP + 0.9, H_UP)
    cyl(lamp, (x, H_UP + 0.62, z), (x, H_UP + 0.8, z), 0.095, hexc('#fff1d6'), n=10, caps=False)
for x, z in [(186.8, 276.4), (213.8, 272.4), (147.2, 255.2)]:
    y0 = H_UP if TOP.contains(Point(x, z)) else Y_PL
    box(paint, x, y0, z, 0.66, 1.25, 0.66, 0.6, hexc(P['bin'])); box(paint, x, y0 + 1.25, z, 0.7, 0.05, 0.7, 0.6, hexc('#20262c'))
    col_circle(x, z, 0.45, y0 + 1.3, y0)
for k in range(5):
    x, z = 187.0 + k * 1.05 * 0.86, 298.6 - k * 1.05 * 0.51
    a = math.atan2(-0.51, 0.86) + math.pi / 2
    u = (math.cos(a), math.sin(a))
    pts = [(x - u[0] * 0.4, Y_PL, z - u[1] * 0.4), (x - u[0] * 0.4, Y_PL + 0.75, z - u[1] * 0.4), (x - u[0] * 0.25, Y_PL + 0.9, z - u[1] * 0.25),
           (x + u[0] * 0.25, Y_PL + 0.9, z + u[1] * 0.25), (x + u[0] * 0.4, Y_PL + 0.75, z + u[1] * 0.4), (x + u[0] * 0.4, Y_PL, z + u[1] * 0.4)]
    tube(steel, pts, 0.03, hexc(P['steel']), n=6); col_line([(pts[0][0], pts[0][2]), (pts[-1][0], pts[-1][2])], 1.0)

# ================================================================== 8. colliders for masses, walkables, keep-outs
for g, hf in [(BANK_E, bank_e_h), (STRIP, strip_h), (SLOPE, slope_h)]:
    out = g.difference(TUNNEL); ins = g.intersection(TUNNEL)
    for p in polys_of(out):
        hm = max(hf(x, z) for x, z in p.exterior.coords); col_poly(p, hm + 1.0)
    for p in polys_of(ins):
        hm = max(hf(x, z) for x, z in p.exterior.coords); col_poly(p, hm + 1.0, TUN_Y + 0.05)
for b in UBEDS: col_poly(b, H_UP + 1.4, H_UP - 0.5)
# terrace slab / plaza slab sides facing grade (where not railed: next to banks they are covered by the bank colliders)
L['walk']['flat'].append({'poly': rp(list(TOP.simplify(0.05).exterior.coords)[:-1]), 'y': H_UP})
L['walk']['flat'].append({'poly': rp(list(EWALK.exterior.coords)[:-1]) if isinstance(EWALK, Polygon) else [], 'y': Y_PL})
# ramp as path chunks (height by projection on the centreline)
k = 0; TT = [k * 0.5 for k in range(int(R_END / 0.5) + 2)]
while k < len(TT) - 1:
    seg = TT[k:k + 13]
    poly = [RP.off(t, RAMP_W / 2 + 0.05) for t in seg] + [RP.off(t, -RAMP_W / 2 - 0.05) for t in reversed(seg)]
    L['walk']['path'].append({'poly': rp(poly), 'pts': [[round(RP.at(t)[0], 3), round(RP.at(t)[1], 3), round(ramp_y(t), 3)] for t in seg]})
    k += 12
# greenery keep-outs
TREE_PITS = [Point(x, z).buffer(1.2, 12) for x, z in [(185.4, 282.6), (174.8, 279.4), (170.0, 268.4)]]
TREE_PITS.append(Point(_sef_t := (216.7 + 0.7614 * 6.0 + 0.6494 * 4.4, 267.3 - 0.6494 * 6.0 + 0.7614 * 4.4)).buffer(1.0, 12))
# all trees in the site are hand-modelled in the GLB (coordinator review): no greenery opt-in, every bed is a hard keep-out
# (the tree pits sit within 1.5 m of bench colliders, so greenery could not place there anyway)
FLAG = []
OUTLINE = unary_union([SITE_G, TOP, SLOPE, BANK_E, STRIP, RAMP, STAIR, RAIN_W, RAIN_OSM, EWALK]).buffer(0.3).buffer(-0.3)
OUTLINE = max(polys_of(OUTLINE), key=lambda g: g.area)
HARD = OUTLINE.difference(unary_union(FLAG))
def holefree(g, depth=0):
    out = []
    for p in polys_of(g):
        if p.area < 0.5: continue
        if not p.interiors or depth > 6: out.append(Polygon(p.exterior)); continue
        x0, z0, x1, z1 = p.bounds
        if x1 - x0 > z1 - z0: m = (x0 + x1) / 2; parts = [sbox(x0 - 1, z0 - 1, m, z1 + 1), sbox(m, z0 - 1, x1 + 1, z1 + 1)]
        else: m = (z0 + z1) / 2; parts = [sbox(x0 - 1, z0 - 1, x1 + 1, m), sbox(x0 - 1, m, x1 + 1, z1 + 1)]
        for q in parts: out += holefree(p.intersection(q), depth + 1)
    return out
L['keepout']['flag'] = [rp(list(g.simplify(0.05).exterior.coords)[:-1]) for g in FLAG]
L['keepout']['hard'] = [rp(list(g.simplify(0.05).exterior.coords)[:-1]) for g in holefree(HARD)]
# owner photo 24 (winter): the two unmatched 2024-LiDAR crowns beside the bridge's elevator landing (72.2,187.6 h6.1 /
# 75.3,185.8 h6.4) render as leafy greenery crowns; they are bare deciduous trees. Keep greenery out and plant them
# here as bare treekit trees (base at plaza grade).
# Round 5: the photo shows no tree in front of the tower's glass slot, so the first crown is kept out but not planted.
for (_x, _z, _h, _sd) in [(72.2, 187.6, 6.1, 9101), (75.3, 185.8, 6.4, 9102)]:
    L['keepout']['hard'].append(rp(list(Point(_x, _z).buffer(2.6, 8).exterior.coords)[:-1]))
    if _sd != 9101: PLANTS.append(['tree', _x, 0.0, _z, _sd, _h, 0.16, 'oval', None])
L['outline'] = rp(list(OUTLINE.simplify(0.2).exterior.coords)[:-1])
L['upper'] = rp(list(TOP.simplify(0.2).exterior.coords)[:-1])
L['teleport'] = {'x': 196.0, 'z': 292.0, 'yaw': round(math.atan2(16, 30), 3)}         # radians, 0 = north, + = toward west
L['teleportUpper'] = {'x': 130.0, 'z': 251.0, 'yaw': round(math.atan2(-20, -7), 3)}
L['labelAt'] = [180.0, 282.0]
L['levels'] = {'upper': H_UP, 'plaza': Y_PL, 'stair': [ST_A, ST_U, ST_TOP, ST_END], 'rampFoot': list(RP.at(R_END)[:2])}
os.makedirs(os.path.dirname(LAYOUT), exist_ok=True)
json.dump(L, open(LAYOUT, 'w'), separators=(',', ':'))

# ================================================================== 9. textures (sign atlas, stainless mesh)
from PIL import Image, ImageDraw, ImageFont
os.makedirs(os.path.join(WORK, 'tex'), exist_ok=True)
FONT = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
def font(sz):
    for f in (FONT, '/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf'):
        if os.path.exists(f): return ImageFont.truetype(f, sz)
    return ImageFont.load_default()
at = Image.new('RGBA', (1024, 1024), (0, 0, 0, 0)); d = ImageDraw.Draw(at)
# atlas v runs bottom->top in the uv convention used above (v0 = bottom); PIL y runs top->bottom, so slot (u0,v0,u1,v1) maps
# to pixels x = u*1024, y = (1 - v)*1024
def slot(u0, v0, u1, v1): return (int(u0 * 1024), int((1 - v1) * 1024), int(u1 * 1024), int((1 - v0) * 1024))
x0, y0, x1, y1 = slot(0.0, 0.5, 0.25, 1.0)          # "805" (pylon)
d.rectangle([x0, y0, x1, y1], fill=(43, 45, 48, 255)); d.text(((x0 + x1) / 2, (y0 + y1) / 2), '805', font=font(150), fill=(236, 236, 232, 255), anchor='mm')
x0, y0, x1, y1 = slot(0.0, 0.0, 0.25, 0.5)          # red ramp sign
d.rectangle([x0, y0, x1, y1], fill=(156, 43, 43, 255))
for i, t in enumerate(['RAMP', 'IS FOR', 'PEDESTRIAN', 'TRAFFIC', 'ONLY']):
    d.text(((x0 + x1) / 2, y0 + 80 + i * 82), t, font=font(44 if len(t) > 8 else 56), fill=(250, 250, 250, 255), anchor='mm')
x0, y0, x1, y1 = slot(0.25, 0.0, 0.375, 0.5)        # blue emergency pole label (vertical text)
d.rectangle([x0, y0, x1, y1], fill=(31, 95, 191, 255))
tmp = Image.new('RGBA', (y1 - y0, x1 - x0), (0, 0, 0, 0)); ImageDraw.Draw(tmp).text(((y1 - y0) / 2, (x1 - x0) / 2), 'EMERGENCY', font=font(64), fill=(255, 255, 255, 255), anchor='mm')
at.alpha_composite(tmp.rotate(90, expand=True), (x0, y0))
x0, y0, x1, y1 = slot(0.5, 0.5, 1.0, 1.0)           # cut-metal letters (alpha) "Northeastern University / EXP"
d.text(((x0 + x1) / 2, y0 + 110), 'Northeastern University', font=font(40), fill=(200, 203, 205, 255), anchor='mm')
d.text(((x0 + x1) / 2, y0 + 300), 'EXP', font=font(210), fill=(200, 203, 205, 255), anchor='mm')
x0, y0, x1, y1 = slot(0.375, 0.0, 0.5, 0.5)         # door glass tile
d.rectangle([x0, y0, x1, y1], fill=(34, 46, 56, 255)); d.rectangle([x0, y0, x1, y1], outline=(150, 156, 160, 255), width=10)
at.save(os.path.join(WORK, 'tex', 'iex-signs.png'))
mt = Image.new('RGBA', (256, 256), (0, 0, 0, 0)); dm = ImageDraw.Draw(mt)
for k in range(-8, 9):                               # diamond (woven stainless rope mesh): 8 diagonals per 0.6 m tile (~75 mm)
    dm.line([(k * 32 - 32, 0), (k * 32 + 32, 256)], fill=(205, 208, 210, 255), width=2)
    dm.line([(k * 32 + 32, 0), (k * 32 - 32, 256)], fill=(205, 208, 210, 255), width=2)
mt.save(os.path.join(WORK, 'tex', 'iex-mesh.png'))
# EXP terrace paving, round 11 (owner photo 14): grey stone pavers 0.6 x 0.3 m in running bond, visible dark joints, small
# tone variation; 4 m seamless tile (long side along EXP's NE face)
rt = random.Random(77); ppm = 256; tp = Image.new('RGB', (1024, 1024), (58, 60, 63)); dt = ImageDraw.Draw(tp)
PL_, PW_ = 1024 / 7, 1024 / 14          # 0.57 x 0.29 m so the 4 m tile wraps seamlessly in running bond
for row in range(14):
    y = row * PW_; off_ = (row % 2) * PL_ / 2; x = -PL_ + off_
    while x < 1024:
        g = rt.randint(96, 118)
        for sy in (0,):
            for sh in (0, -1024, 1024): dt.rectangle([x + sh + 2, y + sy + 2, x + sh + PL_ - 3, y + sy + PW_ - 3], fill=(g, g + 2, g + 5))
        x += PL_
for k in range(40000):
    px_, py_ = rt.randrange(1024), rt.randrange(1024); c = tp.getpixel((px_, py_))
    if c[0] > 80: d_ = rt.randint(-10, 10); tp.putpixel((px_, py_), (c[0] + d_, c[1] + d_, c[2] + d_))
tp.save(os.path.join(WORK, 'tex', 'iex-terrace.png'))

json.dump({'acc': [a.dump() for a in ACC.values() if a.f], 'plants': PLANTS}, open(os.path.join(WORK, 'mesh.json'), 'w'), separators=(',', ':'))
print({a.name: a.tris() for a in ACC.values()}, 'total', sum(a.tris() for a in ACC.values()))
print('colliders', {k: len(v) for k, v in L['colliders'].items()}, 'walk', {k: len(v) for k, v in L['walk'].items()}, 'ko', len(L['keepout']['flag']), len(L['keepout']['hard']))
