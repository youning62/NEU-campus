"""Behrakis Health Sciences Center: every exterior facade as modelled geometry (facade campaign, 2026-12-23).
Headless, re-runnable:
  blender -b assets/blender/westvillage/behrakis-center.blend --python research/buildings/behrakis-center/facades.py
  blender -b assets/blender/westvillage/behrakis-center.blend --python tools/blender/blend2glb.py -- assets/glb/westvillage/behrakis-center.glb
Deletes the JS-imported meshes (keeps only the procedural mural strip and the portal sign decals) and rebuilds:
  * upper curtain wall (8.5-30.5 m): recessed glass panes, projecting silver mullion caps every module (~1.35 m),
    a light transom per half floor and a heavier floor transom every 4.4 m, sill nose under the first row
  * fascia 7.2-8.5 m: silver panels with open joints + drip nose; dark soffit with recessed downlights
  * ground storey (0-7.2 m) recessed 2.6 m behind round silver columns: storefront mullions every 1.5 m,
    transoms at 3.4 / 5.3 m, granite base; main entrance portal with doors, push bars, sign band
  * SE brick stair parapet (stepped coping) + stair flights + rail; teal glass shaft on the SW face
  * crown: rim cap at 30.5 m, inclined louvre screen 30.5-35.0 m (posts + blades), dark backer, penthouse 36 m,
    roof units, triangular skylight
Plan + every number: spec.md (same plan math as src/world/b/westvillage/behrakis-center.js, which keeps the
colliders / label)."""
import bpy, math, os, sys, importlib
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import bkit; importlib.reload(bkit)
from bkit import Kit, mat, dist, lerp2, unit, shift, isect, line_run, offset_poly, D2R, smooth_object

# ------------------------------------------------------------------ plan (game coords; spec.md)
C = (-194.83, 332.33); R = 29.34
NW = (-219.3, 299.3); WC = (-222.0, 314.3); SEB = (-168.2, 343.5)
GF, FASCIA, RIM, TOP, PH, PH_IN, FLOOR = 7.2, 8.5, 30.5, 35.0, 36.0, 6.0, 4.4
RECESS, CROWN_IN, GARAGE = 2.6, 0.45, 8.7
MOD = 1.35
ZC = 12.9          # zone C (floor 4 up): above the first upper floor (8.5 + 4.4)


def arc_pt(r, th):
    return (C[0] + r * math.cos(th * D2R), C[1] + r * math.sin(th * D2R))


def arc_line_theta(r, a, b):
    d = (b[0] - a[0], b[1] - a[1]); f = (a[0] - C[0], a[1] - C[1])
    A = d[0] ** 2 + d[1] ** 2; Bq = 2 * (f[0] * d[0] + f[1] * d[1]); Cq = f[0] ** 2 + f[1] ** 2 - r * r
    disc = math.sqrt(max(0, Bq * Bq - 4 * A * Cq))
    ths = [math.atan2(a[1] + d[1] * t - C[1], a[0] + d[0] * t - C[0]) / D2R for t in ((-Bq - disc) / (2 * A), (-Bq + disc) / (2 * A))]
    return max(ths)


def tangent_theta(P):
    dx, dz = P[0] - C[0], P[1] - C[1]; d = math.hypot(dx, dz)
    return (math.atan2(dz, dx) + math.acos(R / d)) / D2R


def arc_run(r, th0, th1, max_len=MOD):
    n = max(1, math.ceil(abs(th0 - th1) * D2R * r / max_len))
    return [arc_pt(r, th0 + (th1 - th0) * i / n) for i in range(n + 1)]


thT = tangent_theta(NW)
thSE = arc_line_theta(R, WC, SEB)
T = arc_pt(R, thT); SE = arc_pt(R, thSE)
arcO = arc_run(R, thSE, thT)
Ri = R - RECESS
thSEi = arc_line_theta(Ri, WC, SEB)
nA, nB = shift(T, NW, -RECESS)
NWi = isect(nA, nB, NW, WC)
arcI = arc_run(Ri, thSEi, thT, 1.5)
print('plan: thT %.1f thSE %.1f arc modules %d' % (thT, thSE, len(arcO) - 1))

# ------------------------------------------------------------------ clean the scene
KEEP = {'Mesh_5', 'wv:behrakis-center:signs', 'bh-mural', 'bh-signs'}
for ob in list(bpy.data.objects):
    if ob.name not in KEEP and not ob.name.startswith('bh:'):
        bpy.data.objects.remove(ob, do_unlink=True)
for ob in [o for o in bpy.data.objects if o.name.startswith('bh:')]:
    bpy.data.objects.remove(ob, do_unlink=True)
# mural: keep only the low (mural) faces of the old atlas mesh, drop the louvre-texture crown faces
mural = bpy.data.objects.get('Mesh_5')
if mural:
    import bmesh
    bm = bmesh.new(); bm.from_mesh(mural.data)
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.calc_center_median().z > 7.0], context='FACES')
    bm.to_mesh(mural.data); bm.free()
    mural.name = 'bh-mural'
    mural.data.materials[0].name = 'mural_painted_brick'
    mural.data.materials[0]['neuMapSRGB'] = 1
signs = bpy.data.objects.get('wv:behrakis-center:signs')
if signs: signs.name = 'bh-signs'
for m in list(bpy.data.materials):
    if m.users == 0: bpy.data.materials.remove(m)
for me in list(bpy.data.meshes):
    if me.users == 0: bpy.data.meshes.remove(me)

# ------------------------------------------------------------------ materials (colours sampled from the refs, spec.md)
NIGHT_DIM = '{"day":["#8fb0c4",0.34],"night":["#7c99ae",0.05],"t0":0,"t1":1}'
NIGHT_LIT = '{"day":["#8fb0c4",0.34],"night":["#ffd49a",1.1],"t0":0,"t1":1}'
NIGHT_GDIM = '{"day":["#5d7680",0.14],"night":["#738693",0.05],"t0":0,"t1":1}'
NIGHT_GLIT = '{"day":["#6f8c99",0.2],"night":["#ffd49a",1.2],"t0":0,"t1":1}'
GL = mat('glass_blueteal', '#527d94', 0.08, 0.5, night=NIGHT_DIM)
GLL = mat('glassLit_blueteal', '#527d94', 0.08, 0.5, night=NIGHT_LIT)
GG = mat('glassLit_storefront', '#3b5660', 0.08, 0.45, night=NIGHT_GLIT)
GT = mat('glass_teal_shaft', '#466b76', 0.1, 0.4, night=NIGHT_GDIM)
ALU = mat('metal_silver_anodised', '#c2cad0', 0.38, 0.55)       # mullion caps, columns, portal, rim
FAS = mat('metal_panel_silver', '#9aa5ad', 0.42, 0.45)          # fascia panels (sunlit light silver in f4_0)
DRK = mat('metal_dark_grey', '#4b5157', 0.5, 0.35)              # soffit, joints, backer, louvre posts
LOU = mat('metal_louvre_light', '#d3d8db', 0.45, 0.35)          # crown screen blades
CON = mat('concrete_grey', '#a59f93', 0.85)                     # stairs, roof, penthouse, party wall
GRA = mat('granite_grey', '#8d8a86', 0.45)                      # base course, apron
LAMP = mat('lamp_downlight', '#fff1d6', 0.4, emit=('#ffe2a8', 0.05),
           night='{"day":["#ffe2a8",0.05],"night":["#ffe2a8",2.2],"t0":0,"t1":1}')
# orange-brown brick (sunlit #a26b4c, shade #6c4e3c in f1_0 / f2_0): procedural running bond, modular courses
for _old in ('wv:bhBrick',):
    if bpy.data.materials.get(_old): bpy.data.materials.remove(bpy.data.materials[_old])
brick = bkit.brick_material('brick_orange', os.path.join(HERE, 'brick_orange.jpg'))

K = Kit('bh')


# ------------------------------------------------------------------ curtain wall
def curtain(pts, y0, y1, rows, floor_rows, glass_rec=0.12, cap=0.07, cap_out=0.06, mats=(GL, GLL), lit_p=0.3,
            first_mullion=True, last_mullion=True, sill=True, zc=ZC):
    """pts: module points (facade order); rows: transom heights (absolute y) incl. y0/y1;
    floor_rows: subset that are floor transoms (heavier). Glass sits glass_rec behind the face line.
    Detail by height (brief 2026-12-23): below zc the caps are boxes (3 faces); above zc (zone C) every cap and
    transom is a single front face at its projection, so the grid and the glass recess still read from the ground."""
    n = len(pts) - 1
    gpts = offset_poly(pts, -glass_rec)
    for i in range(n):
        for r in range(len(rows) - 1):
            m = mats[1] if K.rng.random() < lit_p else mats[0]
            K.quad(m, gpts[i], gpts[i + 1], rows[r], rows[r], rows[r + 1], rows[r + 1])
    # vertical mullion caps (full height, 3 visible faces) at module joints
    for i in range(n + 1):
        if (i == 0 and not first_mullion) or (i == n and not last_mullion):
            continue
        if i == 0: t = unit(pts[0], pts[1])
        elif i == n: t = unit(pts[-2], pts[-1])
        else:
            t1 = unit(pts[i - 1], pts[i]); t2 = unit(pts[i], pts[i + 1])
            t = (t1[0] + t2[0], t1[1] + t2[1]); L = math.hypot(*t); t = (t[0] / L, t[1] / L)
        nx, nz = -t[1], t[0]
        dep = glass_rec + cap_out
        c = (pts[i][0] + nx * (cap_out - dep / 2), pts[i][1] + nz * (cap_out - dep / 2))
        yz = min(y1, max(y0, zc))
        if yz > y0:
            K.obox(ALU, c, cap, dep, y0, yz, t, skip='bk')
        if y1 > yz:
            f = (pts[i][0] + nx * cap_out, pts[i][1] + nz * cap_out)
            K.quad(ALU, (f[0] - t[0] * cap / 2, f[1] - t[1] * cap / 2), (f[0] + t[0] * cap / 2, f[1] + t[1] * cap / 2), yz, yz, y1, y1)
    # transoms per module (horizontal caps); floor transoms deeper and taller
    for r, y in enumerate(rows):
        if r == 0 and not sill:
            continue
        heavy = y in floor_rows
        h = 0.16 if heavy else 0.06
        o = cap_out + (0.03 if heavy else 0.0)
        ya, yb = (y, y + h) if r == 0 else ((y - h, y) if r == len(rows) - 1 else (y - h / 2, y + h / 2))
        if ya >= zc:
            fp = offset_poly(pts, o)
            for i in range(n):
                K.quad(ALU, fp[i], fp[i + 1], ya, ya, yb, yb)
            continue
        for i in range(n):
            K.seg_box(ALU, pts[i], pts[i + 1], -glass_rec, o, ya, yb, skip='kb' if r else 'k')
    # back-up: interior floor-edge shadow lines are implied by the glass; close the top
    return gpts


UP_ROWS = [FASCIA + k * FLOOR / 2 for k in range(11)]               # 10 glass rows (2 per 4.4 m floor)
UP_FLOORS = {FASCIA + k * FLOOR for k in range(6)}
north = line_run(T, NW, MOD)
west = line_run(NW, WC, MOD)
sw = line_run(WC, SE, MOD)
ring_up = arcO + north[1:] + west[1:]
curtain(ring_up, FASCIA, RIM, UP_ROWS, UP_FLOORS)
# SW (courtyard over the garage, unverified - same system above the garage roof deck)
SW_ROWS = [GARAGE] + [y for y in UP_ROWS if y > GARAGE + 0.5]
curtain(sw, GARAGE, RIM, SW_ROWS, UP_FLOORS | {GARAGE})
K.strip(CON, [WC, SE], 0, GARAGE)                                      # party face hidden by the garage

# ------------------------------------------------------------------ rim cap at 30.5 (silver coping, projects 0.12)
ring_all = ring_up + sw[1:]
for i in range(len(ring_all) - 1):
    K.seg_box(ALU, ring_all[i], ring_all[i + 1], -0.3, 0.14, RIM - 0.35, RIM + 0.12, skip='k')

# ------------------------------------------------------------------ fascia 7.2-8.5: panels (2 modules), open joints
fas_ring = arcO + north[1:] + west[1:]
K.strip(DRK, fas_ring, GF, FASCIA, off=0.04)                             # dark backer (seen in the joints)
for i in range(0, len(fas_ring) - 1, 2):
    a = fas_ring[i]; b = fas_ring[min(i + 2, len(fas_ring) - 1)]
    if i + 2 < len(fas_ring) and i + 1 < len(fas_ring):
        # two-module panel follows the arc as 2 facets
        for j in range(i, min(i + 2, len(fas_ring) - 1)):
            p0, p1 = fas_ring[j], fas_ring[j + 1]
            t = unit(p0, p1)
            g0 = 0.012 if j == i else 0.0; g1 = 0.012 if j == i + 1 or j + 1 == len(fas_ring) - 1 else 0.0
            pa = (p0[0] + t[0] * g0, p0[1] + t[1] * g0); pb = (p1[0] - t[0] * g1, p1[1] - t[1] * g1)
            K.seg_box(FAS, pa, pb, 0.04, 0.12, GF + 0.02, FASCIA - 0.06, skip='kt')
    else:
        K.seg_box(FAS, a, b, 0.04, 0.12, GF + 0.02, FASCIA - 0.06, skip='kt')
# drip nose at the curtain-wall sill (8.44-8.56), dark reveal under it
for i in range(len(fas_ring) - 1):
    K.seg_box(ALU, fas_ring[i], fas_ring[i + 1], 0.0, 0.18, FASCIA - 0.06, FASCIA + 0.04, skip='k')

# ------------------------------------------------------------------ soffit (dark, 0.06 above GF) + downlights
soffit_poly = arcO + [NW, NWi] + list(reversed(arcI))
K.flat(DRK, soffit_poly, GF, down=True)
for p in arc_run(R - 1.3, thSE - 6, thT, 4.2) + line_run(*shift(T, NW, -1.3), 4.2)[1:]:
    K.obox(LAMP, p, 0.3, 0.3, GF - 0.03, GF - 0.005, skip='t')

# ------------------------------------------------------------------ ground storey (recessed storefront)
thE = -52.0; halfE = (5.6 / 2 / Ri) / D2R
G_ROWS = [0.4, 3.4, 5.3, GF]


def storefront(pts):
    curtain(pts, 0.4, GF, G_ROWS, {0.4, GF}, glass_rec=0.08, cap=0.08, cap_out=0.05, mats=(GG, GG), lit_p=1.0)


runs, cur = [], []
for i in range(len(arcI) - 1):
    thm = math.atan2((arcI[i][1] + arcI[i + 1][1]) / 2 - C[1], (arcI[i][0] + arcI[i + 1][0]) / 2 - C[0]) / D2R
    if abs(thm - thE) < halfE:
        if cur: runs.append(cur + [arcI[i]]); cur = []
        continue
    cur.append(arcI[i])
runs.append(cur + [arcI[-1]])
for r in runs:
    if len(r) > 1: storefront(r)
storefront(line_run(nA, NWi, 1.5))
storefront(line_run(NWi, WC, 1.5))
# granite base course 0-0.4 m, proud 0.05
for i, pts in enumerate([arcI, line_run(nA, NWi, 1.5), line_run(NWi, WC, 1.5)]):
    for j in range(len(pts) - 1):
        K.seg_box(GRA, pts[j], pts[j + 1], -0.1, 0.05, 0.0, 0.4, skip='kb')

# ------------------------------------------------------------------ main entrance portal (arc chord at -52 deg)
pa = arc_pt(Ri, thE + halfE); pb = arc_pt(Ri, thE - halfE)
W = dist(pa, pb); tP = unit(pa, pb); nP = (-tP[1], tP[0])


def P(u, w):
    return (pa[0] + tP[0] * u + nP[0] * w, pa[1] + tP[1] * u + nP[1] * w)


def pbox(m, u0, u1, y0, y1, w0, w1, skip=''):
    K.obox(m, P((u0 + u1) / 2, (w0 + w1) / 2), u1 - u0, w1 - w0, y0, y1, tP, skip)


# glazing in the portal (doors 0-2.5, transom panel, upper glass to the soffit)
door_pts = line_run(pa, pb, 0.95)
curtain(door_pts, 0.0, GF, [0.0, 2.5, 2.95, GF], {0.0, GF}, glass_rec=0.1, cap=0.09, cap_out=0.04, mats=(GG, GG),
        lit_p=1.0, sill=False)
# returns from the storefront line to the portal chord
for q, th in ((pa, thE + halfE), (pb, thE - halfE)):
    pass
pbox(ALU, -0.4, 0.05, 0, 3.45, -0.1, 0.45)                 # jambs
pbox(ALU, W - 0.05, W + 0.4, 0, 3.45, -0.1, 0.45)
pbox(ALU, -0.4, W + 0.4, 2.95, 3.6, -0.1, 0.5)             # sign band / head
pbox(GRA, -0.5, W + 0.5, 0, 0.03, 0, 2.0, skip='b')        # granite apron
d0 = W / 2 - 2.3
for u in (d0, d0 + 0.9, d0 + 1.8, W - d0 - 1.8, W - d0 - 0.9, W - d0):
    pbox(ALU, u - 0.06, u + 0.06, 0, 2.45, 0.0, 0.12, skip='b')        # door stiles
pbox(ALU, d0 - 0.06, d0 + 1.86, 2.4, 2.5, 0.0, 0.12); pbox(ALU, W - d0 - 1.86, W - d0 + 0.06, 2.4, 2.5, 0.0, 0.12)
for u in (d0, d0 + 0.9, W - d0 - 1.8, W - d0 - 0.9):
    pbox(ALU, u, u + 0.9, 0.0, 0.22, 0.0, 0.1, skip='b')                # kick plates
for u in (d0 + 0.45, d0 + 1.35, W - d0 - 1.35, W - d0 - 0.45):
    pbox(ALU, u - 0.2, u + 0.2, 1.0, 1.04, 0.0, 0.16)                   # push bars
for u in (0.8, W / 2, W - 0.8):
    K.obox(LAMP, P(u, 0.25), 0.25, 0.25, 2.9, 2.95, tP, skip='t')

# ------------------------------------------------------------------ columns under the overhang (d 0.75, 16 sides)
col_at = [arc_pt(R - 0.9, th) for th in (thE + 7.4, thE - 7.4, thE + 7.4 + 16.6, thE + 7.4 + 33.2, thE - 7.4 - 16.6)]
cA, cB = shift(T, NW, -0.9); Lc = dist(cA, cB)
u = 6.0
while u < Lc - 1.5:
    col_at.append(lerp2(cA, cB, u / Lc)); u += 8.5
for c in col_at:
    K.cyl(ALU, c, 0.375, 0.0, GF, 20, top=False)
    K.cyl(ALU, c, 0.43, 0.0, 0.12, 20)                                  # base ring
print('columns', len(col_at))

# ------------------------------------------------------------------ SE brick stair parapet + stairs (f1_0 f2_0 f3_0)
th0 = -24.0; rS = R - 0.7; run = 32 * 0.29; thStairEnd = th0 + (run / rS) / D2R


def stairY(th):
    return 0 if th <= th0 else min(32, math.floor(((th - th0) * D2R * rS) / 0.29) + 1) * 0.17


def wallTop(th):
    # f2_0: the parapet top is a continuous slope following the stair pitch (not stepped), flat 6.5 m past the landing
    if th >= thStairEnd: return 6.5
    s_ = max(0.0, (th - th0) * D2R * rS)
    return max(1.1, min(6.5, 1.1 + s_ * 0.17 / 0.29))


ths = []
th = thSE
while th > th0 - 4.01:
    ths.append(th); th -= 0.6
outer = [arc_pt(R + 0.6, t) for t in ths]; inner = [arc_pt(R + 0.3, t) for t in ths]
top = [wallTop(t) for t in ths]
K.strip(brick, outer, 0, lambda i: top[i])
K.strip(brick, list(reversed(inner)), 0, lambda i: top[len(ths) - 1 - i])
# thin metal coping following the sloped top (0.05 m proud each side)
for i in range(len(ths) - 1):
    oa, ob_ = arc_pt(R + 0.65, ths[i]), arc_pt(R + 0.65, ths[i + 1])
    ia, ib = arc_pt(R + 0.25, ths[i]), arc_pt(R + 0.25, ths[i + 1])
    y0, y1 = top[i], top[i + 1]
    K.face(DRK, [bkit.B(oa, y0 + 0.06), bkit.B(ob_, y1 + 0.06), bkit.B(ib, y1 + 0.06), bkit.B(ia, y0 + 0.06)][::-1])
    K.quad(DRK, oa, ob_, y0 - 0.06, y1 - 0.06, y0 + 0.06, y1 + 0.06)
    K.quad(DRK, ib, ia, y1 - 0.06, y0 - 0.06, y1 + 0.06, y0 + 0.06)
e0, e1 = outer[-1], inner[-1]
K.quad(brick, e1, e0, 0, 0, top[-1], top[-1])
# stair flights (32 risers 0.17 / treads 0.29) between the parapet and the recessed glass, landing at the deck end
for k in range(32):
    ta = th0 + ((k * 0.29) / rS) / D2R; tb = th0 + (((k + 1) * 0.29) / rS) / D2R; tm = (ta + tb) / 2
    c = arc_pt(rS, tm)
    tt = (math.sin(tm * D2R), -math.cos(tm * D2R))
    K.obox(CON, c, 0.3, 2.0, 0, (k + 1) * 0.17, tt, skip='b')
th = thStairEnd
while th < thSE:
    c = arc_pt(rS, th + 0.6)
    K.obox(CON, c, 0.65, 2.0, 0, 5.44, (math.sin((th + 0.6) * D2R), -math.cos((th + 0.6) * D2R)), skip='b')
    th += 1.2
# handrail on the glass side: posts + top rail following the stair pitch
rail = []
for k in range(0, 33, 2):
    t = th0 + ((k * 0.29 + 0.15) / rS) / D2R; p = arc_pt(R - 1.7, t)
    yb = stairY(t); rail.append((p, yb + 1.0))
    K.obox(ALU, p, 0.05, 0.05, yb, yb + 1.0, skip='b')
for i in range(len(rail) - 1):
    (p0, y0), (p1, y1) = rail[i], rail[i + 1]
    K.quad(ALU, p0, p1, y0 - 0.04, y1 - 0.04, y0, y1, double=True)

# ------------------------------------------------------------------ teal glass shaft on the SW face (BPDA 23.5-24 m)
tW = unit(WC, SE); nW = (-tW[1], tW[0])
us = dist(WC, (-181.3, 336.4))
sc = (WC[0] + tW[0] * us + nW[0] * 1.0, WC[1] + tW[1] * us + nW[1] * 1.0)   # centre, 1 m proud of the SW face
K.obox(GT, sc, 1.5, 2.0, GARAGE, 24.0, tW, skip='b')
for y in [GARAGE + 3.0 * k for k in range(1, 6)]:
    K.obox(ALU, sc, 1.58, 2.08, y - 0.04, y + 0.04, tW)
for s in (-1, 1):
    for q in (-1, 1):
        K.obox(ALU, (sc[0] + tW[0] * 0.75 * s + nW[0] * 1.0 * q, sc[1] + tW[1] * 0.75 * s + nW[1] * 1.0 * q),
               0.06, 0.06, GARAGE, 24.05, tW)
K.obox(ALU, sc, 1.6, 2.1, 24.0, 24.25, tW)

# ------------------------------------------------------------------ crown: inclined louvre screen 30.5-35.0, inset 0.45
Rc = R - CROWN_IN
ncA, ncB = shift(T, NW, -CROWN_IN); wcA, wcB = shift(NW, WC, -CROWN_IN); scA, scB = shift(WC, SE, -CROWN_IN)
NWc = isect(ncA, ncB, wcA, wcB); WCc = isect(wcA, wcB, scA, scB)
thSEc = arc_line_theta(Rc, scA, scB)
crown_out = ring_all                                              # rim line (outer)


_RN = None


def ring_at(inset):
    """crown ring polyline inset from the rim; same vertex count for every inset (fixed per-run counts)"""
    global _RN
    r = R - inset
    a, b = shift(T, NW, -inset); c, d = shift(NW, WC, -inset); e, f = shift(WC, SE, -inset)
    nwp = isect(a, b, c, d); wcp = isect(c, d, e, f)
    th_se = arc_line_theta(r, e, f)
    if _RN is None:
        _RN = (math.ceil(abs(th_se - thT) * D2R * r / MOD), math.ceil(dist(a, nwp) / MOD),
               math.ceil(dist(nwp, wcp) / MOD), math.ceil(dist(wcp, arc_pt(r, th_se)) / MOD))
    n0, n1, n2, n3 = _RN
    arc = [arc_pt(r, th_se + (thT - th_se) * i / n0) for i in range(n0 + 1)]
    ln = lambda p, q, n: [lerp2(p, q, i / n) for i in range(n + 1)]
    return arc + ln(a, nwp, n1)[1:] + ln(nwp, wcp, n2)[1:] + ln(wcp, arc[0], n3)[1:]


ring_lo = ring_at(0.0); ring_hi = ring_at(CROWN_IN)
assert len(ring_lo) == len(ring_hi)
for i in range(len(ring_lo) - 1):
    a0, a1, b0, b1 = ring_lo[i], ring_lo[i + 1], ring_hi[i], ring_hi[i + 1]
    L = dist(a0, a1); n = max(1, round(L / 0.3))
    t = unit(a0, a1); nx, nz = -t[1], t[0]
    for k in range(n):
        f = (k + 0.5) / n
        p0 = lerp2(a0, a1, f); p1 = lerp2(b0, b1, f)
        q0 = (p0[0] - t[0] * 0.025, p0[1] - t[1] * 0.025); q1 = (p0[0] + t[0] * 0.025, p0[1] + t[1] * 0.025)
        r0 = (p1[0] - t[0] * 0.025, p1[1] - t[1] * 0.025); r1 = (p1[0] + t[0] * 0.025, p1[1] + t[1] * 0.025)
        y0, y1 = RIM + 0.12, TOP - 0.2
        K.face(LOU, [bkit.B(q0, y0), bkit.B(q1, y0), bkit.B(r1, y1), bkit.B(r0, y1)])      # front
    for (pa_, pb_, y, d) in ((a0, a1, RIM + 0.12, 0.0), (lerp2(a0, b0, 0.5), lerp2(a1, b1, 0.5), (RIM + TOP) / 2, 0.0)):
        K.quad(LOU, pa_, pb_, y, y, y + 0.12, y + 0.12)                                # rail (zone C: front face)
ring_top = ring_at(CROWN_IN)
for i in range(len(ring_top) - 1):
    K.seg_box(LOU, ring_top[i], ring_top[i + 1], -0.15, 0.1, TOP - 0.25, TOP + 0.05, skip='kb')
# dark backer wall 1.2 m behind the rim (what the louvres reveal), roof at TOP inside
ring_back = ring_at(1.6)
K.strip(DRK, ring_back, RIM, TOP - 0.2)
K.flat(CON, ring_back[:-1], TOP - 0.2)
K.flat(CON, ring_all[:-1], RIM + 0.12)                                # rim deck (ring outside the backer)
# penthouse 36 m, 6 m set back: metal panel walls with horizontal reveals
ring_p = ring_at(PH_IN)
K.strip(DRK, ring_p, TOP - 0.2, PH)
for y in (TOP + 0.3,):
    for i in range(len(ring_p) - 1):
        K.seg_box(LOU, ring_p[i], ring_p[i + 1], 0.0, 0.05, y, y + 0.08, skip='k')
K.flat(CON, ring_p[:-1], PH)
for i in range(len(ring_p) - 1):
    K.seg_box(LOU, ring_p[i], ring_p[i + 1], -0.1, 0.06, PH - 0.05, PH + 0.15, skip='kb')

# roof items (2023 ortho): triangular skylight, mech box, round vent, small unit
tri = [(-196.6, 317.0), (-194.6, 323.8), (-198.6, 323.8)]
for i in range(3):
    K.quad(GG, tri[i], tri[(i + 1) % 3], PH, PH, PH + 0.7, PH + 0.7)
K.flat(GG, tri, PH + 0.7)
for (x, z, w, d, h) in ((-186.0, 321.0, 3.0, 2.6, 2.2), (-182.5, 326.0, 1.3, 1.3, 1.1)):
    K.obox(CON, (x, z), w, d, PH, PH + h, skip='b')
    K.obox(DRK, (x, z), w * 0.6, d * 0.6, PH + h, PH + h + 0.25, skip='b')
K.cyl(CON, (-186.5, 326.0), 1.0, PH, PH + 1.5, 16)

# ------------------------------------------------------------------ flush + save
stats = K.flush()
for n in ('bh:metal_silver_anodised',):
    ob = bpy.data.objects.get(n)
tot = sum(stats.values())
for o in bpy.data.objects:
    if o.name in ('bh-mural', 'bh-signs'):
        tot += sum(len(p.vertices) - 2 for p in o.data.polygons)
print('STATS', stats, 'TOTAL tris', tot, 'objects', len(bpy.data.objects))
bpy.ops.wm.save_mainfile()
