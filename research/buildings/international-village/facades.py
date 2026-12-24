"""International Village: every exterior facade as modelled geometry (facade campaign, 2026-12).
Headless, re-runnable:
  blender -b assets/blender/columbus/international-village.blend --python research/buildings/international-village/facades.py
  blender -b assets/blender/columbus/international-village.blend --python tools/blender/blend2glb.py -- assets/glb/columbus/international-village.glb

Replaces the round-2 procedural window atlases (iv-atlas-A/B: windows painted on flat walls) with real geometry:
recessed punched openings (reveals, glass, aluminium frames + transoms), recessed glazed bases with mullion boxes,
soffits and columns, projecting glass bays, fins, crown frame, slot windows and yellow panels, ribbed metal slab,
copings, roof units. Numbers: spec.md (section "Facade campaign") and ivdata.py; refs in mapillary/ (CC-BY-SA 4.0).

KEEPS untouched (owned by other agents / systems): the podium trees object `international-village:hedge`
(seasons system), the CAFE CROSSING sign `international-village:ivSign` and `international-village:mbtaGreen`.
Everything else in the collection is deleted and rebuilt by this script.
"""
import math, os, sys
import bpy

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import importlib, fkit, ivdata
importlib.reload(fkit); importlib.reload(ivdata)
from fkit import Kit, Frame, edges, pip, RNG
from ivdata import POLY, H, BASE, G0

KEEP = {'international-village:hedge', 'international-village:ivSign', 'international-village:mbtaGreen'}
PREFIX = 'iv_'

col = bpy.data.collections.get('international-village') or bpy.context.scene.collection
for ob in list(col.objects):
    if ob.name not in KEEP:
        me = ob.data if ob.type == 'MESH' else None
        bpy.data.objects.remove(ob, do_unlink=True)
        if me is not None and me.users == 0:
            bpy.data.meshes.remove(me)

K = Kit()
GL_DIM = '{"day":["#8ea3b4",0.18],"night":["#8ea3b4",0.03],"t0":0,"t1":1}'
GL_LIT = '{"day":["#8ea3b4",0.18],"night":["#ffd49a",1.0],"t0":0,"t1":1}'
CREAM = K.mat('precast_cream', '#d8d4ca', 0.85)          # NE tower (f3_0, f4_1, sunlit)
TERRA = K.mat('panel_terracotta', '#b77d6c', 0.8)        # SW tower (f0_0, f0_2 sunlit salmon / f2_1 tan in shade)
RUST = K.mat('panel_rust', '#8a4632', 0.75)              # NW wing + west block (f7_0)
CHAR = K.mat('panel_charcoal', '#4b4e52', 0.6, 0.2)      # north faces, north block, connector (f5_0, f6_0)
WHITE = K.mat('metal_panel_white', '#e6e7e4', 0.45, 0.1)  # Tremont wing (f2_1, f3_0)
GREY = K.mat('metal_panel_grey', '#868b8e', 0.6, 0.1)    # SW tower Tremont end slab (f1_0)
YEL = K.mat('panel_yellow', '#d6b52c', 0.5)              # Tremont wing accent panels (f2_1)
RED = K.mat('accent_red', '#c8102e', 0.55)               # jamb panels, slots, crown (f0_2, f3_0, f4_1)
GREEN = K.mat('accent_green', '#00843d', 0.55)           # fin at the Columbus Ave glass bay (f3_0)
ALU = K.mat('aluminium_frame', '#b9bcbc', 0.4, 0.6)      # window frames, mullions, copings, soffits
GLASS = K.mat('glass_iv', '#2b3d4e', 0.08, 0.5, {'neuNight': GL_DIM})
GLIT = K.mat('glassLit_iv', '#2f4356', 0.08, 0.5, {'neuNight': GL_LIT})
ROOF = K.mat('roof_membrane', '#8a8a88', 0.95)
MECH = K.mat('metal_mech', '#a8aaa7', 0.6, 0.3)

BAY_Y0, BAY_Y1 = G0 + 5 * 3.05, G0 + 9 * 3.05   # Columbus glass bay: floors 6-9 (solved f3_0 pose, match/)
BAY_FROM_N, BAY_HW = 25.4, 3.2  # bay centre from the NE corner of the Columbus face, half width (solved f3_0)
ZONE_A, ZONE_B = 8.6, 12.0     # zone A top (floors 1-2 incl. the first upper storey), zone B top (floor 3)
rng = RNG(1155)
def glass_pick(p=0.42):
    return GLIT if rng() < p else GLASS


def wbox(mat, w, h, d, x, y, z, rot, faces='nlrudb'):
    """three.js-style box: size w x h x d, base at y, centre (x, z), rotated rotY (three convention)."""
    c, s = math.cos(rot), math.sin(rot)
    ex, ez = (c, -s), (s, c)                     # local x / local z axes in world (x, z)
    a = (x - ex[0] * w / 2 + ez[0] * d / 2, z - ex[1] * w / 2 + ez[1] * d / 2)
    b = (x + ex[0] * w / 2 + ez[0] * d / 2, z + ex[1] * w / 2 + ez[1] * d / 2)
    F = Frame(a, b)
    # Frame normal is (-tz, tx); make sure it points along +local z
    sgn = 1 if (F.nx * ez[0] + F.nz * ez[1]) > 0 else -1
    if sgn > 0:
        K.box(mat, F, 0, w, y, y + h, -d, 0, faces)
    else:
        F = Frame(b, a); K.box(mat, F, 0, w, y, y + h, -d, 0, faces)


# ------------------------------------------------------------------------------------------- neighbour heights
def neighbour_runs(block, F, step=0.5):
    """[(u0, u1, h)] : height of the blocks standing outside this face (0 = open), sampled 0.4 m outward."""
    me = BASE.get(block, 0)
    out, n = [], max(2, int(F.L / step))
    for i in range(n):
        u = (i + 0.5) * F.L / n
        x, _, z = F.P(u, 0, 0.4)
        h = max([H[q] for q, pp in POLY.items() if q != block and BASE.get(q, 0) <= me + 0.1 and pip(x, z, pp)] or [0])
        u0, u1 = i * F.L / n, (i + 1) * F.L / n
        if out and abs(out[-1][2] - h) < 0.01: out[-1][1] = u1
        else: out.append([u0, u1, h])
    return out


# ------------------------------------------------------------------------------------------- facade systems
def punched(F, mat, y0, y1, wins, depth=0.15, frame=ALU, red=None, wall=True, extra_holes=()):
    """wall mat over y0..y1 of F with recessed windows wins = [(u0, u1, v0, v1, opts)].
    opts: transom (height above sill), mull (n vertical mullions), red ('l'/'r' red jamb panel 0.32 m)."""
    holes = [(a, b, c, d) for (a, b, c, d, o) in wins] + list(extra_holes)
    if wall:
        K.wall(mat, F, 0, F.L, y0, y1, holes)
    for (a, b, c, d, o) in wins:
        # detail by height (owner, 2026-12-23): zone A (to ~8 m) full frames + mullions + transoms; zone B (floor 3,
        # to ~12 m) frame + main mullions; zone C (above) one inset panel with dark glass at the measured depth.
        zone = 'A' if d <= ZONE_A + 0.05 else ('B' if c < ZONE_B else 'C')
        mu = [a + (b - a) * (k + 1) / (o.get('mull', 0) + 1) for k in range(o.get('mull', 0))]
        my = [c + o['transom']] if (o.get('transom') and zone == 'A') else []
        K.opening(F, a, b, c, d, depth, mat, glass_pick(o.get('lit', 0.42)), frame if zone != 'C' else None, 0.06,
                  mu if zone != 'C' else [], my, 0.05, sill=o.get('sill'), head=o.get('head'))
        if o.get('red') == 'l': K.quad(RED, F, a - 0.34, a - 0.02, c, d, 0.015)
        if o.get('red') == 'r': K.quad(RED, F, b + 0.02, b + 0.34, c, d, 0.015)


def grid(F, y_first, floor_h, nfl, bay, ww, sill, wh, u_from=0.0, u_to=None, stagger=False, jitter=0.0,
         skip=None, opts=None, centre=True):
    """regular window grid; returns window list. skip(u0, u1, v0, v1) -> True to leave a window out."""
    u_to = F.L if u_to is None else u_to
    span = u_to - u_from
    n = max(1, int(span / bay))
    m0 = u_from + (span - n * bay) / 2 if centre else u_from
    out = []
    for f in range(nfl):
        v0 = y_first + f * floor_h + sill
        off = bay / 2 if (stagger and f % 2) else 0.0
        for i in range(n + (1 if stagger else 0)):
            cu = m0 + bay * (i + 0.5) + off - (bay / 2 if stagger else 0) + (rng() - 0.5) * 2 * jitter
            a, b = cu - ww / 2, cu + ww / 2
            if a < u_from + 0.35 or b > u_to - 0.35: continue
            if skip and skip(a, b, v0, v0 + wh): continue
            o = dict(opts or {})
            if callable(o.get('red')): o['red'] = o['red'](f, i)
            out.append((a, b, v0, v0 + wh, o))
    return out


def storefront(F, u0, u1, depth=0.35, top=G0, glass_top=4.9, band=None, mod=1.6, transom=3.4, doors=(),
               soffit=None, cols=None, piers=None):
    """glazed base: glass at -depth from 0 to glass_top, aluminium mullion boxes every `mod`, transom, a solid band
    (material `band`) glass_top..top on the face, soffit (deep recess), doors [(u, w)], round columns [(u, r)]."""
    if u1 - u0 < 0.3: return
    gl = glass_pick(0.75)
    wb = -depth
    gt = glass_top if band else top
    K.quad(gl, F, u0, u1, 0.0, gt, wb)
    if band:
        K.quad(band, F, u0, u1, glass_top, top, 0.0)
        if depth > 0.05:
            K.poly(band, [F.P(u0, glass_top, 0), F.P(u1, glass_top, 0), F.P(u1, glass_top, wb), F.P(u0, glass_top, wb)], (0, -1, 0))
    elif soffit:
        K.poly(soffit, [F.P(u0, top, 0), F.P(u1, top, 0), F.P(u1, top, wb), F.P(u0, top, wb)], (0, -1, 0))
    n = max(1, round((u1 - u0) / mod))
    m = (u1 - u0) / n
    dset = [(du - dw / 2, du + dw / 2) for du, dw in doors]
    for k in range(n + 1):
        u = u0 + k * m
        if any(a - 0.1 < u < b + 0.1 for a, b in dset): continue
        K.box(ALU, F, u - 0.04, u + 0.04, 0, gt, wb, wb + 0.14, 'nlr')
    for a, b in _gaps(u0, u1, dset):
        K.box(ALU, F, a, b, transom - 0.05, transom + 0.05, wb, wb + 0.1, 'nud')
    K.box(ALU, F, u0, u1, 0, 0.12, wb, wb + 0.12, 'nu')                                      # sill rail
    for du, dw in doors:                                                                       # door frames
        a, b = du - dw / 2, du + dw / 2
        for x in (a, du, b):
            K.box(ALU, F, x - 0.06, x + 0.06, 0, 2.6, wb, wb + 0.16, 'nlr')
        K.box(ALU, F, a, b, 2.55, 2.7, wb, wb + 0.16, 'nd')
        for x in (du - 0.35, du + 0.35):
            K.box(ALU, F, x - 0.02, x + 0.02, 0.95, 1.1, wb + 0.16, wb + 0.24, 'nlr')       # push bars
    if depth > 0.05:
        for uu, nn in ((u0, F.T), (u1, (-F.T[0], 0, -F.T[2]))):
            K.poly(band or soffit or ALU, [F.P(uu, 0, 0), F.P(uu, 0, wb), F.P(uu, top if not band else glass_top, wb), F.P(uu, top if not band else glass_top, 0)], nn)
    for cu, r in (cols or []):
        x, _, z = F.P(cu, 0, -min(0.6, depth / 2))
        K.cyl(WHITE, x, z, r, 0, top, 12)
    for pu, pw in (piers or []):
        K.box(WHITE, F, pu - pw / 2, pu + pw / 2, 0, gt, wb, 0.02, 'nlr')


def _gaps(a, b, cuts):
    return fkit._split(a, b, cuts)


def coping(ring, y, mat=ALU, w=0.32, h=0.16):
    for F in edges(ring, 0.05):
        K.box(mat, F, 0, F.L, y, y + h, -w, 0.03, 'nu')


def roof(ring, y, cop=ALU):
    K.flat(ROOF, ring, y)
    coping(ring, y, cop)


def plain(F, mat, u0, u1, y0, y1):
    K.wall(mat, F, u0, u1, y0, y1, [])


def joints(F, mat, y0, y1, floor_h, u0=0, u1=None, step=None):
    """recessed-looking panel joints: thin dark strips are avoided (draw calls); instead 2 cm proud panel lips per
    floor line in the wall material (catch light / shadow)."""
    u1 = F.L if u1 is None else u1
    y = y0 + floor_h
    while y < y1 - 0.3:
        K.box(mat, F, u0, u1, y - 0.03, y, 0, 0.025, 'nd')
        y += floor_h


# =================================================================================================== blocks
FLOOR_T = 3.05
TOP_T = G0 + 20 * FLOOR_T        # 66.5
WIN_T = dict(transom=0.5)

def faces_of(block):
    return edges(POLY[block], 0.3)

# ---------------------------------------------------------------- NE tower T (67) + head H (71.5)
eT = faces_of('T')
for i, F in enumerate(eT):
    runs = neighbour_runs('T', F)
    for u0, u1, hn in runs:
        Fs = F.sub(u0, u1)
        if hn < G0 - 0.1:
            north = 300 < F.az or F.az < 20
            if F.L > 30 and 60 < F.az < 90:      # Columbus Ave face: lobby at the north end + canopy
                storefront(Fs, 0, Fs.L, depth=0.6, band=CREAM, doors=[(Fs.L - 5.0 - 0.0, 3.0)])
            else:
                storefront(Fs, 0, Fs.L, depth=0.4, band=CHAR if north else CREAM)
        y0 = max(hn, G0)
        if y0 >= H['T'] - 0.1: continue
        north = 300 < F.az or F.az < 20 or (240 < F.az < 260 and F.L < 13)   # north face + west face to the connector
        if north:
            wins = []
            if Fs.L > 12:
                for f in range(20):
                    v0 = G0 + f * FLOOR_T + 0.8
                    if v0 < y0: continue
                    wins.append((3.6, 4.6, v0, v0 + 1.55, WIN_T))
                    if f % 2 == 0: wins.append((9.2, 10.2, v0, v0 + 1.55, WIN_T))
            punched(Fs, CHAR, y0, H['T'], wins)
            joints(Fs, CHAR, y0, TOP_T, FLOOR_T)
            continue
        skip = None
        bay_spec = []
        if F.L > 30 and 60 < F.az < 90:
            uc = F.L - BAY_FROM_N    # glass bay centre from the north corner
            def skip(a, b, c, d, uc=uc, Fs0=u0):
                a += Fs0; b += Fs0
                in_bay = (uc - BAY_HW - 1.4 < b and a < uc + BAY_HW + 0.4 and BAY_Y0 - 1.3 < d and c < BAY_Y1 + 0.4)
                in_crown = (b > F.L - 7.3 and d > 60.2)
                return in_bay or in_crown
        wins = grid(Fs, G0, FLOOR_T, 20, 2.35, 1.15, 0.85, 1.5, skip=skip, opts=WIN_T)
        wins = [w for w in wins if w[2] >= y0 - 0.01]
        punched(Fs, CREAM, y0, H['T'], wins)
        joints(Fs, CREAM, y0, TOP_T, FLOOR_T)

# Columbus Ave glass bay (round 2): a real projecting volume. Position from the solved f3_0 pose
# (match/f3_0-pose.json, bay corners fitted in the photo): 4 storeys, floors 6-9, ~6 m wide, projects ~1.6 m with glass front AND glass sides showing the floor
# slabs, a thick white soffit slab under it and a thinner roof slab; the green panel is a 1.2 m wide band on the wall
# plane immediately south of the bay, from just below the soffit to the bay roof.
FE = next(F for F in eT if F.L > 30 and 60 < F.az < 90)
uc, y0b, y1b, dp = FE.L - BAY_FROM_N, BAY_Y0, BAY_Y1, 1.6
u0b, u1b = uc - BAY_HW, uc + BAY_HW
K.wall(CREAM, FE, u0b, u1b, y0b, y1b, [], -0.35)                     # back wall seen through the glass
K.quad(glass_pick(0.5), FE, u0b, u1b, y0b, y1b, dp)                     # front glass
for uu, nn in ((u0b, (-FE.T[0], 0, -FE.T[2])), (u1b, FE.T)):             # side glass (south / north)
    K.poly(GLASS, [FE.P(uu, y0b, 0), FE.P(uu, y0b, dp), FE.P(uu, y1b, dp), FE.P(uu, y1b, 0)], nn)
for k in range(5):                                                       # front mullions (4 lights)
    u = u0b + k * (u1b - u0b) / 4
    K.box(ALU, FE, u - 0.05, u + 0.05, y0b, y1b, dp - 0.02, dp + 0.08, 'nlr')
for uu in (u0b, u1b):                                                    # side mullion at mid depth
    K.box(ALU, FE, uu - 0.04, uu + 0.04, y0b, y1b, dp / 2 - 0.05, dp / 2 + 0.05, 'nlr' if uu == u0b else 'nlr')
for f in range(1, 4):                                                    # floor slab edges round the box
    y = y0b + f * FLOOR_T
    K.box(ALU, FE, u0b - 0.04, u1b + 0.04, y - 0.12, y + 0.08, 0, dp + 0.06, 'nlrud')
K.box(WHITE, FE, u0b - 0.15, u1b + 0.15, y0b - 0.7, y0b, 0, dp + 0.15, 'nlrud')    # soffit slab (f3_0: thick, light)
K.box(WHITE, FE, u0b - 0.1, u1b + 0.1, y1b, y1b + 0.3, 0, dp + 0.1, 'nlrud')       # roof slab
K.box(GREEN, FE, u0b - 1.25, u0b - 0.05, y0b - 1.2, y1b + 0.3, 0, 0.15, 'nlrud')   # green band on the wall
# red crown frame at the north corner, wrapping onto the north face (f4_1, f3_0)
FN = next(F for F in eT if 300 < F.az < 340 and F.L > 12)
K.box(RED, FE, FE.L - 7.0, FE.L + 0.35, 66.9, 67.9, 0, 0.35)
K.box(RED, FE, FE.L - 7.0, FE.L - 6.4, 60.4, 66.9, 0, 0.35)
K.box(RED, FN, -0.35, 3.5, 66.9, 67.9, 0, 0.35)
K.box(RED, FN, 2.9, 3.5, 60.4, 66.9, 0, 0.35)
K.box(RED, FE, FE.L - 0.25, FE.L + 0.35, 60.4, 66.9, 0, 0.35, 'nrd')
K.quad(glass_pick(0.6), FE, FE.L - 6.4, FE.L - 0.25, 60.4, 66.9, -0.2)
K.wall(CREAM, FE, FE.L - 7.0, FE.L, 60.4, 66.9, [(FE.L - 6.4, FE.L - 0.25, 60.4, 66.9)])
# entrance canopy (residence lobby, north end of the Columbus Ave face, f4_1)
K.box(ALU, FE, FE.L - 7.0, FE.L - 3.0, 3.55, 3.85, 0, 3.0)
# dark recessed balcony stack near the west corner of the south face (f1_0)
FS = next(F for F in eT if 130 < F.az < 160 and F.L > 10)
for f in range(14):
    y = G0 + 6 * FLOOR_T + f * FLOOR_T
    K.box(WHITE, FS, 0.6, 3.6, y - 0.2, y, -0.9, 0.05, 'nud')
roof(POLY['T'], H['T'])
for args in ((6.0, 2.4, 3.2, 22.6, 67, 508.0, -0.31), (4.0, 2.0, 2.6, 24.3, 67, 516.0, -0.31)):
    wbox(MECH, *args, faces='nlrub')

for F in faces_of('H'):
    for u0, u1, hn in neighbour_runs('H', F):
        Fs = F.sub(u0, u1)
        y0 = max(hn, H['T'])
        if y0 >= H['H'] - 0.1: continue
        east = 55 < F.az < 90
        wins = [] if not east else [(a, b, c, d, o) for (a, b, c, d, o) in grid(Fs, 67.0, 3.05, 1, 2.35, 1.15, 0.9, 1.5, opts=WIN_T) if b < Fs.L - 6.2]
        punched(Fs, CREAM if east else CHAR, y0, H['H'], wins)
        if east:
            K.box(RED, Fs, Fs.L - 6.0, Fs.L, 67.0, 71.5, 0, 0.3)
roof(POLY['H'], H['H'])
wbox(MECH, 3.2, 1.6, 7.6, 18.1, 71.5, 491.0, -0.32, 'nlrub')

# ---------------------------------------------------------------- connector J (30) + glass link N8 (8) + penthouse PH (34)
for F in faces_of('J'):
    for u0, u1, hn in neighbour_runs('J', F):
        Fs = F.sub(u0, u1); y0 = max(hn, 0)
        if y0 >= H['J'] - 0.1: continue
        if y0 < G0 - 0.1:
            storefront(Fs, 0, Fs.L, depth=0.4, band=CHAR); y0 = G0
        if 330 < F.az < 360 and Fs.L > 6:      # north: 3.2 m glazed slot strip 8-29 m (f6_0)
            c = Fs.L / 2
            wins = []
            for f in range(7):
                v0 = 8.6 + f * 3.0
                wins.append((c - 1.6, c + 1.6, v0, v0 + 2.6, dict(mull=2, transom=0.9, lit=0.5)))
            K.wall(CHAR, Fs, 0, Fs.L, y0, H['J'], [(c - 1.6, c + 1.6, 8.6, 8.6 + 6 * 3.0 + 2.6)])
            punched(Fs, CHAR, y0, H['J'], wins, depth=0.25, wall=False)
            for f in range(6):                  # spandrel panels between the slot windows (aluminium)
                v = 8.6 + f * 3.0 + 2.6
                K.box(ALU, Fs, c - 1.6, c + 1.6, v, v + 0.4, -0.25, -0.05, 'nud')
        else:
            punched(Fs, CHAR, y0, H['J'], [])
roof(POLY['J'], H['J'])

for F in faces_of('N8'):
    for u0, u1, hn in neighbour_runs('N8', F):
        Fs = F.sub(u0, u1)
        if hn >= H['N8'] - 0.1: continue
        storefront(Fs, 0, Fs.L, depth=0.3, top=H['N8'], glass_top=7.4, band=CHAR, transom=3.4)
        for k in range(1, 4):
            pass
roof(POLY['N8'], H['N8'])

for F in faces_of('PH'):
    wins = []
    if F.L > 20:
        wins = [(F.L * t - 0.6, F.L * t + 0.6, 30.4, 32.0, WIN_T) for t in (0.2, 0.45, 0.7)]
    punched(F, CHAR, H['A'], H['PH'], wins)
roof(POLY['PH'], H['PH'])
wbox(MECH, 5.6, 1.5, 5.6, -10.0, 34, 500.2, -0.71, 'nlrub')

# ---------------------------------------------------------------- NW wing A (29.5): rust panels, jittered windows
FLOOR_A, TOP_A = 3.1, G0 + 7 * 3.1   # 27.2; 2.3 m parapet band
for F in faces_of('A'):
    for u0, u1, hn in neighbour_runs('A', F):
        Fs = F.sub(u0, u1); y0 = max(hn, 0)
        if y0 >= H['A'] - 0.1: continue
        northf = 300 < F.az < 340 and F.L > 40
        if y0 < G0 - 0.1:
            if northf:
                storefront(Fs, 0, Fs.L, depth=1.5, soffit=WHITE, doors=[(12.0, 2.4), (44.0, 2.4)],
                           piers=[(u, 0.5) for u in (0.4, 14.5, 28.5, 42.5, Fs.L - 0.4)])
            else:
                storefront(Fs, 0, Fs.L, depth=0.4, band=RUST)
            y0 = G0
        lounge = (28.5, 34.0, G0 + 3.1, G0 + 4 * 3.1) if northf else None
        skip = (lambda a, b, c, d, L=lounge: L and a < L[1] + 0.2 and b > L[0] - 0.2 and d > L[2] and c < L[3])
        wins = grid(Fs, G0, FLOOR_A, 7, 3.1, 1.35, 0.8, 1.6, jitter=0.6, skip=skip, opts=dict(transom=0.55))
        wins = [w for w in wins if w[2] >= y0]
        extra = [(lounge[0], lounge[1], lounge[2], lounge[3])] if lounge else []
        punched(Fs, RUST, y0, H['A'], wins, depth=0.18, extra_holes=extra)
        if lounge:
            a, b, c, d = lounge
            K.opening(Fs, a, b, c, d, 0.35, WHITE, glass_pick(0.6), WHITE, 0.15,
                      [a + (b - a) * k / 4 for k in range(1, 4)], [c + 3.1 * k for k in (1, 2)], 0.1)
        joints(Fs, RUST, y0, TOP_A, FLOOR_A)
roof(POLY['A'], H['A'])

# ---------------------------------------------------------------- west block C (44.5)
FLOOR_C = 3.1
for F in faces_of('C'):
    for u0, u1, hn in neighbour_runs('C', F):
        Fs = F.sub(u0, u1); y0 = max(hn, 0)
        if y0 >= H['C'] - 0.1: continue
        west = 200 < F.az < 260
        mat = RUST if west or (140 < F.az < 160) else CHAR
        if y0 < G0 - 0.1:
            storefront(Fs, 0, Fs.L, depth=0.4, band=mat); y0 = G0
        if west or Fs.L > 4:
            nc = 2 if Fs.L > 6 else 1
            us = [Fs.L * (k + 1) / (nc + 1) for k in range(nc)]
            wins = [(u - 0.65, u + 0.65, G0 + f * FLOOR_C + 0.8, G0 + f * FLOOR_C + 2.4, dict(transom=0.55))
                    for f in range(12) for u in us if G0 + f * FLOOR_C + 0.8 >= y0]
        else:
            wins = []
        punched(Fs, mat, y0, H['C'], wins, depth=0.18)
roof(POLY['C'], H['C'])
wbox(MECH, 6, 2.6, 4, -37.0, 44.5, 537.6, -1.04, 'nlrub')

# ---------------------------------------------------------------- SW tower: north block D (63, charcoal)
for F in faces_of('D'):
    for u0, u1, hn in neighbour_runs('D', F):
        Fs = F.sub(u0, u1); y0 = max(hn, G0)
        if y0 >= H['D'] - 0.1: continue
        us = [3.5, 8.7] if Fs.L > 10 else [Fs.L / 2]
        wins = [(u - 0.4, u + 0.4, G0 + f * FLOOR_T + 0.8, G0 + f * FLOOR_T + 2.35, {})
                for f in range(18) for u in us if G0 + f * FLOOR_T + 0.8 >= y0]
        punched(Fs, CHAR, y0, H['D'], wins)
        joints(Fs, CHAR, y0, G0 + 18 * FLOOR_T, FLOOR_T)
roof(POLY['D'], H['D'])

# ---------------------------------------------------------------- SW tower E (59): terracotta, grey Tremont slab
TOP_E = G0 + 17 * FLOOR_T     # 57.35
for F in faces_of('E'):
    for u0, u1, hn in neighbour_runs('E', F):
        Fs = F.sub(u0, u1); y0 = max(hn, 0)
        if y0 >= H['E'] - 0.1: continue
        tremont = 130 < F.az < 160 and F.L > 12
        ruggles = 225 < F.az < 255 and F.L > 20
        if y0 < G0 - 0.1:
            if tremont:   # glazed ground floor recessed behind white round columns (f1_0)
                storefront(Fs, 0, Fs.L, depth=2.0, soffit=WHITE, cols=[(u, 0.32) for u in (0.6, 4.9, 9.2, 13.5)])
            elif ruggles:
                storefront(Fs, 0, Fs.L, depth=0.5, band=TERRA, piers=[(u, 0.45) for u in (0.4, 6.4, 12.4, 18.4, 24.4, Fs.L - 0.4)])
            else:
                storefront(Fs, 0, Fs.L, depth=0.4, band=TERRA)
            y0 = G0
        if tremont:
            # grey standing-seam slab: small windows at 3.0 / 12.9 m, tall 2-light windows at 9.6 m; red notch top-left
            wins = []
            for f in range(17):
                v = G0 + f * FLOOR_T
                wins += [(2.65, 3.35, v + 0.9, v + 2.2, {}), (12.55, 13.25, v + 0.9, v + 2.2, {}),
                         (9.0, 10.2, v + 0.35, v + 2.55, dict(mull=1, transom=1.1))]
            wins = [w for w in wins if not (w[0] < 3.6 and w[3] > 51.0)]
            notch = (0.0, 3.6, 51.0, TOP_E)
            punched(Fs, GREY, y0, H['E'], wins, depth=0.12, extra_holes=[notch])
            K.opening(Fs, 0.0, 3.6, 51.0, TOP_E, 1.2, RED, glass_pick(0.5), ALU, 0.08, [1.8], [51.0 + 3.05 * k for k in (1, 2)])
            for s0, s1 in fkit._split(0.3, Fs.L - 0.3, [(2.4, 3.6), (8.8, 10.4), (12.3, 13.5)]):
                k = 0
                u = s0 + 0.3
                while u < s1 - 0.2:
                    K.box(GREY, Fs, u - 0.03, u + 0.03, y0, TOP_E, 0, 0.05, 'nlr')
                    u += 0.6
            continue
        # terracotta: 2.75 m bays, 1.2 x 1.55 windows staggered half a bay on alternate floors, red jamb panels
        boxes = []
        if ruggles:
            boxes = [(6.5, 11.5, G0 + 2 * FLOOR_T, G0 + 5 * FLOOR_T, 1.0),       # lower projecting glass box (f0_2)
                     (20.0, 25.5, G0 + 13 * FLOOR_T, G0 + 17 * FLOOR_T, 0.6)]     # upper glass box in a red recess
            slot = (5.2, 5.9, G0 + FLOOR_T, G0 + 5 * FLOOR_T)
            band = (0.0, 13.5, G0, G0 + FLOOR_T)                               # grey metal storey (f0_2)
        def skip(a, b, c, d):
            for (p, q, r, s, _) in boxes:
                if a < q + 0.3 and b > p - 0.3 and d > r and c < s: return True
            if ruggles and a < slot[1] + 0.3 and b > slot[0] - 0.3 and c < slot[3] and d > slot[2]: return True
            if ruggles and a < band[1] + 0.3 and c < band[3]: return True
            return False
        red = (lambda f, i: 'l' if (f + i) % 3 == 0 else ('r' if (f * 2 + i) % 5 == 0 else None))
        wins = grid(Fs, G0, FLOOR_T, 17, 2.75, 1.2, 0.85, 1.55, stagger=True, skip=skip, opts=dict(transom=0.5, red=red))
        wins = [w for w in wins if w[2] >= y0]
        holes = [(p, q, r, s) for (p, q, r, s, _) in boxes] + ([slot, band] if ruggles else [])
        punched(Fs, TERRA, y0, H['E'], wins, extra_holes=holes)
        joints(Fs, TERRA, y0, TOP_E, FLOOR_T)
        for (p, q, r, s, dp) in boxes:
            if dp >= 0.9:   # projecting box: glass front + sides, slab under, roof slab over, mullion grid
                K.wall(TERRA, Fs, p, q, r, s, [], -0.6)
                K.quad(glass_pick(0.55), Fs, p, q, r, s, dp)
                K.poly(GLASS, [Fs.P(p, r, 0), Fs.P(p, r, dp), Fs.P(p, s, dp), Fs.P(p, s, 0)], (-Fs.T[0], 0, -Fs.T[2]))
                K.poly(GLASS, [Fs.P(q, r, 0), Fs.P(q, r, dp), Fs.P(q, s, dp), Fs.P(q, s, 0)], Fs.T)
                for k in range(5):
                    u = p + k * (q - p) / 4
                    K.box(ALU, Fs, u - 0.05, u + 0.05, r, s, dp, dp + 0.08, 'nlr')
                for f in range(5):
                    y = r + f * FLOOR_T
                    K.box(ALU, Fs, p - 0.08, q + 0.08, y - 0.18, y + 0.06, 0, dp + 0.1, 'nlrud')
                for f in range(1, 4):   # the 4 hidden faces of the reveal (wall behind)
                    pass
                K.poly(TERRA, [Fs.P(p, r, 0), Fs.P(p, r, -0.6), Fs.P(p, s, -0.6), Fs.P(p, s, 0)], Fs.T)
                K.poly(TERRA, [Fs.P(q, r, 0), Fs.P(q, r, -0.6), Fs.P(q, s, -0.6), Fs.P(q, s, 0)], (-Fs.T[0], 0, -Fs.T[2]))
            else:            # recessed red-lined bay with a glass box pushed forward
                K.opening(Fs, p, q, r, s, 1.4, RED, GLASS, None)
                K.quad(glass_pick(0.55), Fs, p + 0.3, q - 0.3, r + 0.3, s - 0.3, -1.4 + 1.6)
                for side, uu in ((0, p + 0.3), (1, q - 0.3)):
                    nn = (-Fs.T[0], 0, -Fs.T[2]) if side == 0 else Fs.T
                    K.poly(GLASS, [Fs.P(uu, r + 0.3, -1.4), Fs.P(uu, r + 0.3, 0.2), Fs.P(uu, s - 0.3, 0.2), Fs.P(uu, s - 0.3, -1.4)], nn)
                for f in range(5):
                    y = r + 0.3 + f * (s - r - 0.6) / 4
                    K.box(ALU, Fs, p + 0.25, q - 0.25, y - 0.05, y + 0.05, -1.4, 0.26, 'nud')
                for k in range(4):
                    u = p + 0.3 + k * (q - p - 0.6) / 3
                    K.box(ALU, Fs, u - 0.05, u + 0.05, r + 0.3, s - 0.3, 0.2, 0.27, 'nlr')
        if ruggles:   # grey metal first storey with paired windows over the north part (f0_2)
            bw = [(u - 0.95, u - 0.1, G0 + 0.6, G0 + 2.5, dict(transom=0.6)) for u in (2.2, 4.6, 8.2, 10.6, 13.0)] + \
                 [(u + 0.1, u + 0.95, G0 + 0.6, G0 + 2.5, dict(transom=0.6)) for u in (2.2, 4.6, 8.2, 10.6)]
            K.wall(GREY, Fs, band[0], band[1], band[2], band[3], [w[:4] for w in bw], 0.06)
            punched(Fs, GREY, band[2], band[3], bw, depth=0.2, wall=False)
            K.box(GREY, Fs, band[1] - 0.01, band[1], band[2], band[3], 0, 0.06, 'r')
        if ruggles:   # red-lined vertical glazed slot left of the lower box (f0_2)
            K.opening(Fs, slot[0], slot[1], slot[2], slot[3], 0.5, RED, glass_pick(0.5), ALU, 0.05, [], [G0 + k * FLOOR_T for k in range(1, 6)])
roof(POLY['E'], H['E'])
wbox(MECH, 7.0, 3.4, 3.6, -19.5, 59, 556.8, -1.04, 'nlrub')
for x, z, h in ((-27.5, 548.5, 7), (-24.0, 551.0, 5.5), (-14.5, 557.0, 6.5)):
    K.cyl(MECH, x, z, 0.12, 59, 59 + h, 6, True)

# ---------------------------------------------------------------- Tremont wing F (21.5) + low step F2 (16.5)
FLOOR_F = 3.0
def slots(Fs, y_first, nfl, seed, u_from=0.4, u_to=None):
    """slot windows on a 1.7 m module, irregular per floor (0.75 / 1.05 m wide, sill 0.35, 2.25 tall) with ~1 m
    yellow panels beside some of them (f2_1)."""
    r = RNG(seed)
    u_to = Fs.L - 0.4 if u_to is None else u_to
    n = int((u_to - u_from) / 1.7)
    wins, yel = [], []
    for f in range(nfl):
        v0 = y_first + f * FLOOR_F + 0.35
        for i in range(n):
            if r() < 0.22: continue
            w = 0.75 if r() < 0.45 else 1.05
            a = u_from + i * 1.7 + (1.7 - w) * r()
            wins.append((a, a + w, v0, v0 + 2.25, dict(transom=1.25)))
            if r() < 0.13:
                side = a + w + 0.15 if a + w + 1.15 < u_from + (i + 1) * 1.7 + 0.5 else a - 1.15
                yel.append((side, side + 1.0, v0, v0 + 2.25))
    return wins, yel

eF = faces_of('F')
for idx, F in enumerate(eF):
    for u0, u1, hn in neighbour_runs('F', F):
        Fs = F.sub(u0, u1); y0 = max(hn, 0)
        if y0 >= H['F'] - 0.1: continue
        tremont = 140 < F.az < 160 and F.L > 30
        corner = 50 < F.az < 65 and 13 < F.L < 16
        if y0 < G0 - 0.1:
            if tremont:
                storefront(Fs, 0, Fs.L, depth=1.8, soffit=WHITE, doors=[(19.5, 2.4), (Fs.L - 9.0, 2.4)],
                           piers=[(0.3, 0.6), (Fs.L - 0.3, 0.6)])
            elif corner:
                storefront(Fs, 0, Fs.L, depth=0.4, band=WHITE, doors=[(8.1, 2.5)])
            else:
                storefront(Fs, 0, Fs.L, depth=0.4, band=WHITE)
            y0 = G0
        if corner:
            # NE end (f3_0, f3_1): floor 2 glazed 0-4.6 m from the corner, red slot 4.6-5.6 m (0.6 deep),
            # white box (floor 3) cantilevering 1.0 m over 5.6-10.6, glass box floors 4-5 projecting 1.2 m
            glz = (0.0, 4.6, G0, G0 + FLOOR_F)
            slot = (4.6, 5.6, G0, G0 + 5 * FLOOR_F)
            wbx = (5.6, 10.6, G0 + FLOOR_F, G0 + 2 * FLOOR_F)
            gbx = (5.6, 10.6, G0 + 2 * FLOOR_F, G0 + 4 * FLOOR_F)
            wins, yel = slots(Fs, G0, 5, 31 + idx, u_from=10.9)
            wins = [w for w in wins]
            wins += [(1.0, 1.75, G0 + f * FLOOR_F + 0.35, G0 + f * FLOOR_F + 2.6, dict(transom=1.25)) for f in (1, 2, 3, 4)]
            K.wall(WHITE, Fs, 0, Fs.L, y0, H['F'], [glz, slot, (5.6, 10.6, G0 + FLOOR_F, G0 + 4 * FLOOR_F)] + [w[:4] for w in wins])
            punched(Fs, WHITE, y0, H['F'], wins, wall=False)
            K.opening(Fs, *glz, 0.3, WHITE, glass_pick(0.7), ALU, 0.06, [1.6, 3.2], [])
            K.opening(Fs, *slot, 0.6, RED, RED, None)
            K.box(WHITE, Fs, 5.6, 10.6, wbx[2], wbx[3], -0.2, 1.0)
            K.quad(glass_pick(0.5), Fs, 6.0, 10.2, wbx[2] + 0.9, wbx[2] + 2.3, 1.01)
            K.box(WHITE, Fs, 5.6, 10.6, gbx[3], gbx[3] + 0.3, -0.2, 1.2, 'nlrud')
            K.quad(glass_pick(0.6), Fs, 5.6, 10.6, gbx[2], gbx[3], 1.2)
            for p in (5.6, 10.6):
                nn = (-Fs.T[0], 0, -Fs.T[2]) if p < 6 else Fs.T
                K.poly(GLASS, [Fs.P(p, gbx[2], 0), Fs.P(p, gbx[2], 1.2), Fs.P(p, gbx[3], 1.2), Fs.P(p, gbx[3], 0)], nn)
            for k in range(5):
                u = 5.6 + k * 1.25
                K.box(ALU, Fs, u - 0.04, u + 0.04, gbx[2], gbx[3], 1.2, 1.28, 'nlr')
            K.box(ALU, Fs, 5.6, 10.6, gbx[2] + FLOOR_F - 0.08, gbx[2] + FLOOR_F + 0.08, 1.2, 1.28, 'nud')
            for (a, b, c, d) in yel: K.quad(YEL, Fs, a, b, c, d, 0.02)
            continue
        wins, yel = slots(Fs, G0, 5, 11 + idx * 7)
        wins = [w for w in wins if w[2] >= y0]
        yel = [w for w in yel if w[2] >= y0 and w[0] > 0.2 and w[1] < Fs.L - 0.2]
        punched(Fs, WHITE, y0, H['F'], wins, depth=0.2)
        for (a, b, c, d) in yel: K.quad(YEL, Fs, a, b, c, d, 0.02)
        joints(Fs, WHITE, y0, G0 + 5 * FLOOR_F, FLOOR_F)
roof(POLY['F'], H['F'])
# set-back top storey (BPDA 24.5) with slot windows + rooftop units (f1/f2 refs)
PHF = [[-2.7, 541.2], [28.0, 520.6], [31.3, 531.2], [3.2, 550.0]]
for F in edges(PHF):
    wins, yel = slots(F, 21.5, 1, 77, u_from=0.6, u_to=F.L - 0.6)
    wins = [(a, b, 21.85, 23.9, o) for (a, b, c, d, o) in wins]
    punched(F, WHITE, 21.5, 24.5, wins, depth=0.15)
roof(PHF, 24.5)
for args in ((6.0, 2.0, 2.6, 16.0, 24.5, 532.5, 0.6), (4.0, 1.6, 2.4, 6.0, 24.5, 540.0, 0.58)):
    wbox(MECH, *args, faces='nlrub')
# guard rail along the wing's terrace edge (Tremont side)
eTr = next(F for F in eF if 140 < F.az < 160 and F.L > 30)
K.box(ALU, eTr, 0.3, eTr.L - 0.3, 22.5, 22.6, -0.45, -0.35, 'nu')

for idx, F in enumerate(faces_of('F2')):
    for u0, u1, hn in neighbour_runs('F2', F):
        Fs = F.sub(u0, u1); y0 = max(hn, 0)
        if y0 >= H['F2'] - 0.1: continue
        if y0 < G0 - 0.1:
            storefront(Fs, 0, Fs.L, depth=1.8 if Fs.L > 8 else 0.4, soffit=WHITE if Fs.L > 8 else None,
                       band=None if Fs.L > 8 else WHITE)
            y0 = G0
        wins, yel = slots(Fs, G0, 3, 91 + idx)
        wins = [w for w in wins if w[2] >= y0]
        punched(Fs, WHITE, y0, H['F2'], wins, depth=0.2)
        for (a, b, c, d) in yel: K.quad(YEL, Fs, a, b, c, d, 0.02)
roof(POLY['F2'], H['F2'])

# ---------------------------------------------------------------- podium P (5.5): exposed glazed edges + courtyard
for F in faces_of('P'):
    for u0, u1, hn in neighbour_runs('P', F):
        Fs = F.sub(u0, u1)
        if hn >= G0 - 0.1: continue
        tremont = 130 < F.az < 160
        if tremont:   # entrance pavilion between the SW tower and the low step (f1_0): glass + white columns + canopy
            storefront(Fs, 0, Fs.L, depth=0.5, band=WHITE, doors=[(4.6, 2.4)], cols=[(0.8, 0.3), (Fs.L - 0.8, 0.3)])
            K.box(WHITE, Fs, 2.4, 6.8, 3.3, 3.6, 0, 2.2)
        else:
            storefront(Fs, 0, Fs.L, depth=0.4, band=WHITE)
roof(POLY['P'], G0, WHITE)
# courtyard planters (concrete); trees + shrubs stay in the kept `hedge` object
for x, z in ((-12, 520), (-3, 512), (6, 506), (-18, 530), (-8, 532), (2, 524), (10, 516), (-14, 540)):
    wbox(MECH, 4.2, 0.6, 2.2, x, G0, z, -0.71, 'nlrub')

objs = K.write(col, PREFIX)
for ob in objs:
    ob['neuSource'] = 'research/buildings/international-village/facades.py'
bpy.data.orphans_purge(do_recursive=True)
print('IV_FACADES tris', K.tris, 'objects', len(objs), {m: len(f) for m, (v, f) in K.buf.items()})
bpy.ops.wm.save_mainfile()
