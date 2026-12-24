"""Marino Recreation Center: every exterior facade as modelled geometry (facade campaign, 2026-12-23).
Headless, re-runnable:
  blender -b assets/blender/westvillage/marino-center.blend --python research/buildings/marino-center/facades.py
  blender -b assets/blender/westvillage/marino-center.blend --python tools/blender/blend2glb.py -- assets/glb/westvillage/marino-center.glb
Deletes the JS-imported meshes (keeps only the sign decals 'mr-signs') and rebuilds from spec.md / facade-*.json:
  * coursed buff ashlar walls (0.6 m courses as recessed joints), rock-faced base courses projecting 0.07 m,
    parapets with projecting light copings
  * curved glass corner + facade 0 curtain walls (8 rows, 1.5 / 1.31 m modules) with dark mullion caps, recessed
    storefronts, dark fascia band, round columns, the louvred entrance canopy, the stone pier
  * Huntington colonnade: 6 round columns with capitals, dark fins, glass canopy on beams
  * Gainsborough wing: recessed storefronts between square piers, ribbon windows with reveals, sills and mullions
  * sign wall with pylon and glass slots; rear (facade 2) punched base windows + clerestory band
  * roof: membrane, gym barrel vault with ribs, glazed arch clerestory, stone gable, sloped skylight, rooftop units
  * forecourt granite wall + planting bed
Frame: u along facade 0 (Huntington) from its west end A0, w inward. P(u, w) = A0 + T*u - N*w."""
import bpy, bmesh, math, os, sys, importlib
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import bkit; importlib.reload(bkit)
from bkit import Kit, mat, dist, lerp2, unit, shift, isect, line_run, offset_poly, D2R, wall, opening

# ------------------------------------------------------------------ plan (game coords; spec.md)
A0 = (-95.0, -24.4); T = (0.89489646, -0.44627382); N = (0.44627382, 0.89489646)


def P(u, w):
    return (A0[0] + T[0] * u - N[0] * w, A0[1] + T[1] * u - N[1] * w)


E0B, E1B, E2B, E3B, E4B = (-56.9, -43.4), (-60.0, -49.1), (-58.8, -49.9), (-84.7, -97.7), (-131.6, -72.5)
E5B, E6B, E7B, E8B = (-121.1, -53.4), (-117.3, -45.8), (-120.3, -44.1), (-119.0, -25.6)
CURVE = [E8B, (-117.3, -24.7), (-115.8, -24.2), (-113.8, -23.7), (-111.1, -23.2), (-107.6, -23.0), (-104.0, -23.1),
         (-100.8, -23.3), (-97.8, -23.7), A0]
FOOT = CURVE[:-1] + [A0, E0B, E1B, E2B, E3B, E4B, E5B, E6B, E7B]
TOP, PAR, SPRING, CREST, GF = 14.0, 0.5, 17.2, 19.0, 4.6
WS, UW = 6.6, 5.0


def uE(w): return 43.8 + (41.9 - 43.8) * (w - 6.7) / (61.0 - 6.7)
def wN(u): return 59.4 + (u + 11.3) * (1.6 / 53.2)
def vaultY(s): return SPRING + (CREST - SPRING) * (1 - (2 * s - 1) ** 2)


def seg(a, b, u0, u1):
    L = dist(a, b); return lerp2(a, b, u0 / L), lerp2(a, b, u1 / L)


# ------------------------------------------------------------------ clean the scene
KEEP = {'wv:marino-center:signs', 'mr-signs'}
for ob in list(bpy.data.objects):
    if ob.name not in KEEP:
        bpy.data.objects.remove(ob, do_unlink=True)
sg = bpy.data.objects.get('wv:marino-center:signs')
if sg: sg.name = 'mr-signs'
for m in list(bpy.data.materials):
    if m.users == 0: bpy.data.materials.remove(m)
for me in list(bpy.data.meshes):
    if me.users == 0: bpy.data.meshes.remove(me)

# ------------------------------------------------------------------ materials (sampled, spec.md)
# round 2 (lead review of compare-f0-huntington): light blue-green reflective glass with white/silver mullions,
# sampled on f0_1 (sunlit sky reflection #8fc1d0 / #86b1c1) and f0_2; the colonnade glazing likewise.
ND = '{"day":["#8fc1d0",0.30],"night":["#8fc1d0",0.04],"t0":0,"t1":1}'
NL = '{"day":["#8fc1d0",0.30],"night":["#ffd49a",1.1],"t0":0,"t1":1}'
NS = '{"day":["#7fa9b2",0.22],"night":["#ffd49a",1.2],"t0":0,"t1":1}'
GL = mat('glass_bluegreen_reflective', '#5f8f98', 0.06, 0.55, night=ND)
GLL = mat('glassLit_bluegreen_reflective', '#5f8f98', 0.06, 0.55, night=NL)
GS = mat('glassLit_storefront_bluegreen', '#4a7077', 0.08, 0.45, night=NS)
STONE = mat('precast_ashlar_buff', '#d6c8ad', 0.85)
ROCK = mat('precast_rockface_buff', '#c3b49d', 0.95)
LIGHT = mat('precast_coping_light', '#ddd3c1', 0.75)
MULL = mat('metal_mullion_silver', '#c9cfd2', 0.38, 0.55)                 # white/silver mullions (f0_1, f0_2)
DARK = mat('metal_steel_dark', '#2f363b', 0.5, 0.4)
GRAN = mat('granite_grey', '#8f8c86', 0.5)
ROOF = mat('roof_membrane_white', '#d4d5d1', 0.9)
VAULT = mat('metal_standing_seam_dark', '#464b4d', 0.6, 0.3)
PLANT = mat('planting_bed', '#5a7038', 0.95)
LAMP = mat('lamp_canopy', '#fff1d6', 0.4, emit=('#ffe2a8', 0.05),
           night='{"day":["#ffe2a8",0.05],"night":["#ffe2a8",2.2],"t0":0,"t1":1}')

K = Kit('mr')
COURSE = 0.6


def stone_wall(a, b, y0, y1, holes=(), base=4.0, parapet=True, cap=True):
    """buff ashlar wall with rock-faced base courses (0.5 m, proud 0.07) up to `base`, smooth coursed ashlar above,
    parapet top y1 (+PAR when parapet) with projecting light coping"""
    top = y1 + (PAR if parapet else 0.0)
    if base and base > y0:
        bh = [h for h in holes if h[2] < base]
        wall(K, ROCK, a, b, y0, base, bh, course=0.5, joint=0.03, jdepth=0.03, off=0.07)
        # wash (sloped top of the base) back to the wall face
        t = unit(a, b); n = (-t[1], t[0]); L = dist(a, b)
        K.face(ROCK, [bkit.B(a, base), bkit.B(b, base), bkit.B((b[0] + n[0] * 0.07, b[1] + n[1] * 0.07), base - 0.05),
                      bkit.B((a[0] + n[0] * 0.07, a[1] + n[1] * 0.07), base - 0.05)][::-1])
    wall(K, STONE, a, b, max(y0, base or y0), top, [h for h in holes if h[3] > (base or y0)], course=COURSE)
    if cap:
        K.seg_box(LIGHT, a, b, -0.35, 0.06, top, top + 0.12, skip='')


def coping_ends(a, b, y):
    pass


# ================================================================== 1. curved glass corner + facade 0 u 0..4.6
CORNER = CURVE + [P(4.6, 0)]


def curtain(pts, y0, y1, rows, glass_rec=0.1, cap=0.06, out=0.07, lit_p=0.3, mats=(GL, GLL), frame=MULL,
            heavy=(), zc=12.0):
    """curtain wall; detail by height: caps/transoms are boxes below zc, single front faces above (zone C)"""
    n = len(pts) - 1
    g = offset_poly(pts, -glass_rec)
    for i in range(n):
        for r in range(len(rows) - 1):
            K.quad(mats[1] if K.rng.random() < lit_p else mats[0], g[i], g[i + 1], rows[r], rows[r], rows[r + 1], rows[r + 1])
    for i in range(n + 1):
        if i == 0: t = unit(pts[0], pts[1])
        elif i == n: t = unit(pts[-2], pts[-1])
        else:
            t1 = unit(pts[i - 1], pts[i]); t2 = unit(pts[i], pts[i + 1]); t = (t1[0] + t2[0], t1[1] + t2[1])
            l = math.hypot(*t); t = (t[0] / l, t[1] / l)
        nx, nz = -t[1], t[0]; d = glass_rec + out
        yz = min(y1, max(y0, zc))
        if yz > y0:
            K.obox(frame, (pts[i][0] + nx * (out - d / 2), pts[i][1] + nz * (out - d / 2)), cap, d, y0, yz, t, skip='bk')
        if y1 > yz:
            f = (pts[i][0] + nx * out, pts[i][1] + nz * out)
            K.quad(frame, (f[0] - t[0] * cap / 2, f[1] - t[1] * cap / 2), (f[0] + t[0] * cap / 2, f[1] + t[1] * cap / 2), yz, yz, y1, y1)
    for r, y in enumerate(rows):
        h = 0.12 if (y in heavy or r in (0, len(rows) - 1)) else 0.05
        ya, yb = (y, y + h) if r == 0 else ((y - h, y) if r == len(rows) - 1 else (y - h / 2, y + h / 2))
        if ya >= zc:
            fp = offset_poly(pts, out)
            for i in range(n):
                K.quad(frame, fp[i], fp[i + 1], ya, ya, yb, yb)
            continue
        for i in range(n):
            K.seg_box(frame, pts[i], pts[i + 1], -glass_rec, out, ya, yb, skip='k')


def resample(poly, mod):
    """resample a polyline into ~mod long modules, keeping its vertices"""
    out = [poly[0]]
    for i in range(len(poly) - 1):
        out += line_run(poly[i], poly[i + 1], mod)[1:]
    return out


UP_ROWS = [GF + k * (TOP - GF) / 8 for k in range(9)]                # 8 rows, transoms every 1.175 m
corner_mod = resample(CORNER, 1.5)
curtain(corner_mod, GF, TOP, UP_ROWS)
# top: the glass runs up to a slim dark metal cap (f5_1: no buff band over the curved corner), 14.0-14.35
for i in range(len(CORNER) - 1):
    K.seg_box(DARK, CORNER[i], CORNER[i + 1], -0.3, 0.09, TOP, TOP + 0.35, skip='k')
    K.seg_box(LIGHT, CORNER[i], CORNER[i + 1], -1.2, -0.3, TOP, TOP + PAR, skip='kb')   # parapet behind the cap
# ground: storefront recessed 1.6 m, dark fascia band 4.3-4.6 + soffit, 5 round columns 0.65 behind the glass line
rc = offset_poly(CORNER, -1.6)
curtain(resample(rc, 1.45), 0.0, GF - 0.3, [0.0, 3.45, GF - 0.3], glass_rec=0.06, out=0.05, lit_p=1.0, mats=(GS, GS))
for i in range(len(CORNER) - 1):
    K.seg_box(DARK, CORNER[i], CORNER[i + 1], -0.02, 0.03, GF - 0.3, GF + 0.02, skip='k')
K.flat(DARK, CORNER + list(reversed(rc)), GF - 0.3, down=True)
for i in range(len(rc) - 1):
    K.seg_box(GRAN, rc[i], rc[i + 1], -0.05, 0.04, 0.0, 0.3, skip='kb')
Lc = [0.0]
for i in range(1, len(CORNER)): Lc.append(Lc[-1] + dist(CORNER[i - 1], CORNER[i]))
d = 2.2
while d < Lc[-1] - 1.5:
    i = 1
    while i < len(Lc) - 1 and Lc[i] < d: i += 1
    a, b = CORNER[i - 1], CORNER[i]; t = unit(a, b); u = d - Lc[i - 1]
    c = (a[0] + t[0] * u + t[1] * 0.65, a[1] + t[1] * u - t[0] * 0.65)
    K.cyl(LIGHT, c, 0.26, 0.0, GF - 0.3, 16, top=False)
    d += (Lc[-1] - 4.4) / 4

# ================================================================== 2. facade 0: entrance, pier, colonnade, end block
a, b = P(4.6, 0), P(8.3, 0)
curtain(line_run(a, b, 1.5), GF, TOP, UP_ROWS)
K.seg_box(LIGHT, a, b, -0.3, 0.04, TOP, TOP + PAR, skip='k'); K.seg_box(LIGHT, a, b, -0.35, 0.08, TOP + PAR, TOP + PAR + 0.1)
ra, rb = shift(a, b, -1.4)
curtain(line_run(ra, rb, 1.2), 0.0, GF - 0.3, [0.0, 2.4, GF - 0.3], glass_rec=0.06, out=0.05, lit_p=1.0, mats=(GS, GS))
K.seg_box(DARK, a, b, -1.4, 0.03, GF - 0.3, GF + 0.02, skip='k')
K.flat(DARK, [a, b, rb, ra], GF - 0.3, down=True)
K.seg_box(ROCK, P(4.6, 0), P(4.62, 0), -1.4, 0.0, 0, GF - 0.3)        # west return reveal
for u in (5.0, 6.2, 7.4):                                              # door push bars
    K.seg_box(MULL, P(u - 0.25, 0), P(u + 0.25, 0), -1.34, -1.26, 1.0, 1.05)
# steel louvre canopy u 4.3-8.6, 2.8 m out: box fascia + 7 louvre blades + 3 downlights
K.seg_box(DARK, P(4.3, 0), P(8.6, 0), 0.0, 2.8, GF - 0.15, GF + 0.42, skip='')
for k in range(7):
    w0 = 2.6 - k * 0.36
    K.seg_box(DARK, P(4.4, 0), P(8.5, 0), w0 - 0.14, w0, GF - 0.45, GF - 0.15, skip='t')
for u in (5.2, 6.5, 7.8):
    K.seg_box(LAMP, P(u - 0.15, 0), P(u + 0.15, 0), 1.05, 1.35, GF - 0.47, GF - 0.45, skip='t')
# stone pier u 8.3-10.4 (projects 0.45; rock face to 4.6, ashlar to 14.8, cap)
pa_, pb_ = P(8.3, -0.45), P(10.4, -0.45)
wall(K, ROCK, pa_, pb_, 0, GF, course=0.5, joint=0.03, jdepth=0.03, off=0.0)
wall(K, STONE, pa_, pb_, GF, TOP + PAR + 0.3, course=COURSE)
for (u, s) in ((8.3, -1), (10.4, 1)):
    q0, q1 = (P(u, 0), P(u, -0.45)) if s < 0 else (P(u, -0.45), P(u, 0))
    wall(K, ROCK, q0, q1, 0, GF, course=0.5, joint=0.03, jdepth=0.03)
    wall(K, STONE, q0, q1, GF, TOP + PAR + 0.3, course=COURSE)
K.seg_box(LIGHT, P(8.25, 0), P(10.45, 0), 0.0, 0.5, TOP + PAR + 0.3, TOP + PAR + 0.42)
K.flat(STONE, [P(8.3, 0), P(10.4, 0), P(10.4, -0.45), P(8.3, -0.45)], TOP + PAR + 0.3)
# colonnade u 10.4-40.0: storefront (module 1.31, transom 3.45) + curtain wall (8 rows), fins, columns, glass canopy
c0, c1 = P(10.4, 0), P(40.0, 0)
curtain(line_run(c0, c1, 1.31), 0.0, GF, [0.0, 3.45, GF], glass_rec=0.06, out=0.05, lit_p=1.0, mats=(GS, GS), heavy=(GF,))
curtain(line_run(c0, c1, 1.31), GF, TOP, UP_ROWS, heavy=(GF,))
K.seg_box(LIGHT, c0, c1, -0.3, 0.04, TOP, TOP + PAR, skip='k'); K.seg_box(LIGHT, c0, c1, -0.35, 0.08, TOP + PAR, TOP + PAR + 0.1)
K.seg_box(GRAN, c0, c1, -0.05, 0.08, 0.0, 0.3, skip='kb')
for k in range(5):                                                     # dark fins between the bays
    u = 10.9 + 5.24 * k + 2.62
    K.seg_box(DARK, P(u - 0.1, 0), P(u + 0.1, 0), 0.0, 0.3, GF, 13.6, skip='kb')
for k in range(6):                                                     # round columns, base + capital
    c = P(10.9 + 5.24 * k, -1.3)
    # f0_2: the colonnade columns read warm tan precast, darker than the ashlar (rock-face colour)
    K.cyl(ROCK, c, 0.34, 0.15, 13.3, 20, top=False)
    K.cyl(ROCK, c, 0.42, 0.0, 0.15, 20)
    K.cyl(ROCK, c, 0.40, 13.3, 13.5, 20)
    K.cyl(DARK, c, 0.26, 13.5, 13.65, 12)
K.seg_box(GL, P(8.3, 0), P(40.3, 0), 0.0, 2.5, 13.65, 13.7, skip='')                 # glass canopy
K.seg_box(DARK, P(8.3, 0), P(40.3, 0), 2.4, 2.6, 13.55, 13.8)                        # front edge beam
u = 8.4
while u <= 40.3:
    K.seg_box(DARK, P(u - 0.05, 0), P(u + 0.05, 0), 0.0, 2.5, 13.6, 13.68, skip='t'); u += 2.62
# east end block u 40-42.6 + its returns
stone_wall(P(40.0, 0), E0B, 0, TOP)
stone_wall(E0B, E1B, 0, TOP)
stone_wall(E1B, E2B, 0, TOP)

# ================================================================== 3. facade 1 (east gym side wall) - no reference: plain
stone_wall(E2B, E3B, 0, SPRING, parapet=False)

# ================================================================== 4. facade 2 (rear): gym part + wing part
L4 = dist(E3B, E4B); gymL = 36.9
g0, g1 = seg(E3B, E4B, 0, gymL); w0, w1 = seg(E3B, E4B, gymL, L4)
base_w = lambda L: [(1.0 + 3.6 * k, 2.1 + 3.6 * k, 1.5, 2.6) for k in range(int((L - 2) // 3.6))]
cl = [(1.5 + 1.5 * k + 0.03, 1.5 + 1.5 * k + 1.47, 13.95, 16.05) for k in range(int((gymL - 3) // 1.5))]
hg = base_w(gymL) + cl
stone_wall(g0, g1, 0, SPRING, hg, parapet=False)
for (u0, u1, v0, v1) in hg:
    opening(K, g0, g1, u0, u1, v0, v1, 0.18, STONE, GL, MULL, sill_m=LIGHT, lit=GLL if v0 > 10 else None,
            mod=None, sill_proj=0.04 if v0 < 10 else 0.0)
hw = base_w(L4 - gymL)
stone_wall(w0, w1, 0, TOP, hw)
for (u0, u1, v0, v1) in hw:
    opening(K, w0, w1, u0, u1, v0, v1, 0.18, STONE, GL, MULL, sill_m=LIGHT, sill_proj=0.04)

# ================================================================== 5. facade 3 Gainsborough wing (E4B->E5B->E6B)
RUNS = [(0.6, 9.85), (10.45, 19.7), (20.3, 29.7)]
SHOPS = [(0.5, 7.1), (7.9, 14.5), (15.3, 21.8), (22.6, 29.8)]
L5 = dist(E4B, E5B)
for (a, b, off) in ((E4B, E5B, 0.0), (E5B, E6B, L5)):
    Ls = dist(a, b)
    clip = lambda lst: [(max(x0, off) - off, min(x1, off + Ls) - off) for (x0, x1) in lst if min(x1, off + Ls) - max(x0, off) > 0.5]
    run, shop = clip(RUNS), clip(SHOPS)
    holes = [(u0, u1, 0.0, 3.7) for (u0, u1) in shop] + [(u0, u1, 8.0, 9.3) for (u0, u1) in run] + \
            [(u0, u1, 12.2, 13.4) for (u0, u1) in run]
    # piers: rock base course to 0.6 only (spec), ashlar above
    stone_wall(a, b, 0, TOP, holes, base=0.6)
    for (u0, u1, v0, v1) in holes:
        if v0 == 0.0:
            opening(K, a, b, u0, u1, v0, v1, 0.6, STONE, GS, MULL, mod=1.65, transoms=(2.875,), lit=GS)
        else:
            opening(K, a, b, u0, u1, v0, v1, 0.4, STONE, GL, MULL, sill_m=LIGHT, mod=(1.5 if v0 < 12 else 99), lit=GLL, sill_proj=0.05)
    # plain sign/awning band 3.7-5.0 (left for marino-huntington-shops): flush, no joints -> handled by coursing

# ================================================================== 6. glass slots + pylon + facade 4 sign wall
SLOT_ROWS = [0.0, 3.5, 7.0, 10.5, TOP]
curtain(line_run(E6B, E7B, 0.9), 0.0, TOP, SLOT_ROWS, lit_p=0.3)
K.seg_box(LIGHT, E6B, E7B, -0.3, 0.04, TOP, TOP + PAR, skip='k'); K.seg_box(LIGHT, E6B, E7B, -0.35, 0.08, TOP + PAR, TOP + PAR + 0.1)
L8 = dist(E7B, E8B)
s0, s1 = seg(E7B, E8B, 1.0, 3.6); ww0, ww1 = seg(E7B, E8B, 3.6, L8 - 0.6); d0, d1 = seg(E7B, E8B, L8 - 0.6, L8)
for (p, q) in ((s0, s1), (d0, d1)):
    curtain(line_run(p, q, 0.9), 0.0, TOP, SLOT_ROWS, lit_p=0.3)
    K.seg_box(LIGHT, p, q, -0.3, 0.04, TOP, TOP + PAR, skip='k'); K.seg_box(LIGHT, p, q, -0.35, 0.08, TOP + PAR, TOP + PAR + 0.1)
stone_wall(ww0, ww1, 0, TOP)
# pylon u 0-1.0, 0.35 proud, to 17.0 + cap
p0, p1 = seg(E7B, E8B, 0, 1.0)
t8 = unit(E7B, E8B); n8 = (-t8[1], t8[0])
pp = lambda p, o: (p[0] + n8[0] * o, p[1] + n8[1] * o)
wall(K, STONE, pp(p0, 0.35), pp(p1, 0.35), 0, 17.0, course=COURSE)
wall(K, STONE, pp(p0, -0.6), pp(p0, 0.35), 0, 17.0, course=COURSE)
wall(K, STONE, pp(p1, 0.35), pp(p1, -0.6), 0, 17.0, course=COURSE)
K.seg_box(LIGHT, p0, p1, -0.65, 0.4, 17.0, 17.15)
K.seg_box(LIGHT, lerp2(p0, p1, -0.05), lerp2(p0, p1, 1.05), -0.65, 0.4, 17.0, 17.15)

# ================================================================== 7. roof, gym vault, clerestory, skylight, units
K.flat(ROOF, FOOT, TOP + 0.02)
# gym west wall above the wing roof (stone, to the springing) + its coping
gw0, gw1 = P(UW, wN(UW)), P(UW, WS)
wall(K, STONE, gw0, gw1, TOP, SPRING, course=COURSE)
K.seg_box(LIGHT, gw0, gw1, -0.1, 0.1, SPRING - 0.25, SPRING)
NSEG = 24
S, Nn = [], []
for i in range(NSEG + 1):
    s = i / NSEG; y = vaultY(s)
    us = UW + s * (uE(WS) - UW)
    w = 60.0
    for _ in range(3): w = wN(UW + s * (uE(w) - UW))
    un = UW + s * (uE(w) - UW)
    S.append((us, y, P(us, WS))); Nn.append((un, w, y, P(un, w)))
for i in range(NSEG):
    (ua, ya, pa1), (ub, yb, pb1) = S[i], S[i + 1]
    (_, _, yc, pc), (_, _, yd, pd) = Nn[i + 1], Nn[i]
    K.face(VAULT, [bkit.B(pa1, ya), bkit.B(pb1, yb), bkit.B(pc, yc), bkit.B(pd, yd)])
    # arch clerestory glass from the podium roof to the vault edge (south face)
    K.quad(GL if i % 3 else GLL, pa1, pb1, TOP, TOP, ya - 0.45, yb - 0.45)
    # light fascia along the arch (0.5 m, 0.1 proud) + eave
    oa, ob = P(ua, WS - 0.1), P(ub, WS - 0.1)
    K.quad(LIGHT, oa, ob, ya - 0.45, yb - 0.45, ya + 0.05, yb + 0.05)
    K.face(LIGHT, [bkit.B(oa, ya + 0.05), bkit.B(ob, yb + 0.05), bkit.B(P(ub, WS + 0.3), yb + 0.05), bkit.B(P(ua, WS + 0.3), ya + 0.05)][::-1])
    K.face(LIGHT, [bkit.B(oa, ya - 0.45), bkit.B(ob, yb - 0.45), bkit.B(P(ub, WS), yb - 0.45), bkit.B(P(ua, WS), ya - 0.45)])
    # north gable (stone) on the facade-2 line + light verge
    K.face(STONE, [bkit.B(pc, SPRING), bkit.B(pd, SPRING), bkit.B(pd, yd), bkit.B(pc, yc)])
    t2 = unit(E3B, E4B); n2 = (-t2[1], t2[0])
    q = lambda p, o: (p[0] + n2[0] * o, p[1] + n2[1] * o)
    K.face(LIGHT, [bkit.B(q(pc, 0.08), yc - 0.3), bkit.B(q(pd, 0.08), yd - 0.3), bkit.B(q(pd, 0.08), yd + 0.05), bkit.B(q(pc, 0.08), yc + 0.05)])
    K.face(LIGHT, [bkit.B(q(pc, 0.08), yc + 0.05), bkit.B(q(pd, 0.08), yd + 0.05), bkit.B(pd, yd + 0.05), bkit.B(pc, yc + 0.05)])
# standing-seam ribs across the vault every ~1.5 m (u direction)
nr = int((uE(WS) - UW) / 1.5)
for k in range(1, nr):
    s = k / nr
    us = UW + s * (uE(WS) - UW)
    w = 60.0
    for _ in range(3): w = wN(UW + s * (uE(w) - UW))
    un = UW + s * (uE(w) - UW)
    y = vaultY(s)
    a_, b_ = P(us, WS), P(un, w)
    t = unit(a_, b_); nx = (-t[1], t[0])
    K.quad(VAULT, (a_[0] - nx[0] * 0.03, a_[1] - nx[1] * 0.03), (b_[0] - nx[0] * 0.03, b_[1] - nx[1] * 0.03), y + 0.01, y + 0.01, y + 0.07, y + 0.07, double=True)
# clerestory mullions + transom (arch face)
FSa, FSb = P(UW, WS), P(uE(WS), WS)
Ls = dist(FSa, FSb); u = 1.5
while u < Ls - 0.5:
    s = u / Ls
    K.seg_box(MULL, lerp2(FSa, FSb, (u - 0.03) / Ls), lerp2(FSa, FSb, (u + 0.03) / Ls), 0.0, 0.07, TOP, vaultY(s) - 0.45, skip='k')
    u += 1.5
K.seg_box(MULL, FSa, FSb, 0.0, 0.07, 15.58, 15.66, skip='k')
K.seg_box(LIGHT, FSa, FSb, 0.0, 0.12, TOP, TOP + 0.35, skip='k')
# sloped skylight (BPDA 15-16.7 m): glazed slope with glazing bars + frame
u0, u1, wa, wb, ya, yb = -13.4, 4.4, 26.3, 29.3, TOP + 0.6, 16.7
K.face(GL, [bkit.B(P(u0, wa), ya), bkit.B(P(u1, wa), ya), bkit.B(P(u1, wb), yb), bkit.B(P(u0, wb), yb)][::-1])
for k in range(11):
    uu = u0 + (u1 - u0) * k / 10
    K.face(DARK, [bkit.B(P(uu - 0.05, wa), ya + 0.05), bkit.B(P(uu + 0.05, wa), ya + 0.05), bkit.B(P(uu + 0.05, wb), yb + 0.05), bkit.B(P(uu - 0.05, wb), yb + 0.05)][::-1])
K.seg_box(DARK, P(u1, wa), P(u0, wa), -0.1, 0.0, TOP, ya, skip='b')
K.seg_box(DARK, P(u0, wb), P(u1, wb), -0.1, 0.0, TOP, yb, skip='b')
for uu in (u0, u1):
    K.face(DARK, [bkit.B(P(uu, wa), TOP), bkit.B(P(uu, wb), TOP), bkit.B(P(uu, wb), yb), bkit.B(P(uu, wa), ya)])
# rooftop units (Esri/BPDA): [u, w, lenU, lenW, h] - box + darker grille top
for (uu, w, lu, lw, h) in ((-3.0, 54.9, 7, 2.5, 2.8), (-2.4, 50.1, 9, 3, 3.0), (-1.3, 38.8, 10, 3, 3.2), (-2.3, 34.0, 9, 3, 3.0),
                           (2.3, 44.5, 2.5, 7, 2.6), (-4.0, 44.5, 6, 6, 1.1), (-8.5, 15.5, 2.2, 2.2, 1.0), (-3.0, 19.0, 1.4, 1.4, 0.8)):
    c = P(uu, w)
    K.obox(ROOF, c, lu, lw, TOP, TOP + h, T, skip='b')
    if lu * lw > 10:
        K.obox(DARK, c, lu * 0.5, lw * 0.6, TOP + h, TOP + h + 0.05, T, skip='b')

# ================================================================== 8. forecourt: curved granite wall + planting bed
G0, H, TH, OFF, BED = 0.15, 0.95, 0.45, 7.0, 1.7
pts = []
for i in range(2, 8):
    p, q0, q1 = CURVE[i], CURVE[i - 1], CURVE[i + 1]
    tx, tz = q1[0] - q0[0], q1[1] - q0[1]; l = math.hypot(tx, tz)
    pts.append((p[0] - tz / l * OFF, p[1] + tx / l * OFF))
for i in range(len(pts) - 1):
    a, b = pts[i], pts[i + 1]; t = unit(a, b)
    a2, b2 = (a[0] - t[0] * 0.12, a[1] - t[1] * 0.12), (b[0] + t[0] * 0.12, b[1] + t[1] * 0.12)
    K.seg_box(GRAN, a2, b2, -TH, 0.0, G0, G0 + H, skip='b')
    K.seg_box(GRAN, a2, b2, -TH - 0.04, 0.04, G0 + H, G0 + H + 0.08)
    K.seg_box(GRAN, a2, b2, BED, BED + 0.25, G0, G0 + 0.35, skip='b')
    K.seg_box(PLANT, a, b, 0.0, BED, G0, G0 + 0.42, skip='bk')

# ------------------------------------------------------------------ flush + save
stats = K.flush()
tot = sum(stats.values())
sg = bpy.data.objects.get('mr-signs')
if sg: tot += sum(len(p.vertices) - 2 for p in sg.data.polygons)
for o in bpy.data.objects:
    if 'column' in o.name: bkit.smooth_object(o)
print('STATS', stats, 'TOTAL tris', tot, 'objects', len(bpy.data.objects))
bpy.ops.wm.save_mainfile()
