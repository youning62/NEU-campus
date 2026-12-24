"""Dockser Hall (NEU School of Law, 65 Forsyth St): headless rebuild of every exterior facade as geometry.

run:  blender -b --python research/buildings/dockser-hall/facades.py
      (writes assets/blender/westvillage/dockser-hall.blend; then export with tools/blender/blend2glb.py)
Measurements: research/buildings/dockser-hall/spec.md + facade-*.json + pavilion.json (all in metres).
Frame (must match src/world/b/westvillage/dockser-hall.js): origin E0 = N corner, u along Forsyth (south),
v away from Forsyth (west).
"""
import os, sys, json
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import facadelib as fl
from facadelib import Geo, F

REPO = os.path.abspath(os.path.join(HERE, '..', '..', '..'))
OUT = os.path.join(REPO, 'assets', 'blender', 'westvillage', 'dockser-hall.blend')

E0, E1, E2 = (-99.0, 98.9), (0.4774, 0.8787), (-0.8787, 0.4774)
G = lambda u, v: (E0[0] + u * E1[0] + v * E2[0], E0[1] + u * E1[1] + v * E2[1])
UL, VL = 38.6, 31.5
ROOF, COP0, TOP = 18.0, 18.85, 19.1
PAV = dict(u0=UL, u1=UL + 5.0, v0=0.0, v1=6.8, glass=4.7, top=5.35, over=0.9)
TER = dict(u0=-3.0, u1=0.0, v0=4.5, v1=31.5, y=1.05, stair_v0=1.7, risers=7)

fl.reset_scene()
g = Geo(seed=65)
BRICK = g.mat('brick_white', '#d3d1cb', 0.88)
BASE = g.mat('concrete_base', '#b9b6ae', 0.9)
COP = g.mat('aluminium_coping', '#a6aaad', 0.45, 0.6)
FRAME = g.mat('aluminium_bronze_dark', '#2f3236', 0.45, 0.5)
GLASS = g.mat('glass_blue', '#4f6f8c', 0.12, 0.3)
GLIT = g.mat('glassLit_blue', '#5a7790', 0.12, 0.3)
ROOFM = g.mat('roof_membrane', '#c4c4c0', 0.92)
FASC = g.mat('metal_fascia_grey', '#767b81', 0.5, 0.5)
MECH = g.mat('mech_equipment', '#9b9ea0', 0.6, 0.3)
CONC = g.mat('concrete', '#a9a7a1', 0.92)
RAIL = g.mat('steel_black', '#1d1e20', 0.5, 0.6)
LAMP = g.mat('lampDockser', '#fff1d6', 0.5, 0.0, emit='#ffe2b0', emit_strength=1.0)

POLY = [G(0, 0), G(UL, 0), G(UL, VL), G(0, VL)]

# ---------------------------------------------------------------- the four brick faces
FLOOR_T = [4.60, 8.35, 12.10]                       # slab lines: heavy spandrel bars
TRANS = [1.70, 3.00, 5.85, 7.10, 9.60, 10.85, 13.35, 14.60]
SW, SZ0, SZ1, REC = 1.10, 0.45, 15.60, 0.25


def face(a, b, n, first, module=2.5, z0=SZ0, z0_of=None, base_y0=0.0):
    f = F.auto(g, a, b, POLY)
    holes = []
    for i in range(n):
        c = first + i * module
        zz = z0_of(i) if z0_of else z0
        holes.append(dict(u0=c - SW / 2, u1=c + SW / 2, y0=zz, y1=SZ1, depth=REC, sill_mat=COP))
    # base course (0.3 m concrete, 2 cm proud) under the brick
    f.wall(BASE, 0, f.L, base_y0, 0.30, [h for h in holes if h['y0'] < 0.30], d=0.02)
    f.squad(BASE, 0, base_y0, 0.30, 0, 0.02, -1); f.squad(BASE, f.L, base_y0, 0.30, 0, 0.02, 1)
    f.hquad(BASE, 0, f.L, 0, 0.02, 0.30, 1)
    f.wall(BRICK, 0, f.L, 0.30, COP0, holes, d=0.0)
    for h in holes:
        u0, u1, y0, y1 = h['u0'], h['u1'], h['y0'], h['y1']
        d = -REC
        ts = [t for t in TRANS if y0 + 0.3 < t < min(y1 - 0.2, fl.ZC)]   # zone C (above 11 m): no small transoms
        f.window(u0, u1, y0, y1, d, FRAME, GLASS, fw=0.07, fd=0.10, mull_u=(), trans_y=ts, mw=0.05,
                 glass_lit=GLIT, lit_p=0.35, per_pane=True)
        # heavy spandrel bars at the slab lines (dark aluminium, 0.28 m tall, slightly proud of the glass)
        for t in FLOOR_T:
            if y0 + 0.3 < t < y1:
                f.box(FRAME, u0 + 0.05, u1 - 0.05, t - 0.14, t + 0.14, d - 0.06, d + 0.03, skip=('back',))
        # metal sill flashing at the strip bottom, head flashing at the top
        f.sill(COP, u0, u1, y0 + 0.02, h=0.05, out=0.05, back=d, ext=0.0)
    # coping: light aluminium fascia 18.85-19.1, 6 cm proud, capping the parapet
    f.box(COP, -0.06, f.L + 0.06, COP0, TOP, -0.35, 0.06, skip=('back',))
    # parapet inner face (seen from the roof)
    f.quad(BRICK, 0.3, f.L - 0.3, ROOF, COP0, -0.30, -1)
    return f


# Forsyth (east): a = S corner, 13 strips, first centre 4.3 (3.75 m margins)
face(G(UL, 0), G(0, 0), 13, 4.3)
# north: a = Forsyth corner, 10 strips, first centre 4.5; terrace (+1.05) in front -> strips start above it
face(G(0, 0), G(0, VL), 10, 4.5, z0=TER['y'] + 0.45)
# west: a = N corner, 13 strips centred
face(G(0, VL), G(UL, VL), 13, 4.3)
# south: a = W corner, 10 strips from 3.0; strip 10 (centre 25.5) stands on the pavilion roof
face(G(UL, VL), G(UL, 0), 10, 3.0, z0_of=lambda i: PAV['top'] + 0.25 if i == 9 else SZ0)

# roof membrane + parapet top inside
inner = [G(0.3, 0.3), G(UL - 0.3, 0.3), G(UL - 0.3, VL - 0.3), G(0.3, VL - 0.3)]
g.prism(ROOFM, inner, ROOF - 0.01, ROOF, top=True, sides=False)


# ---------------------------------------------------------------- roof equipment
def uvbox(mat, u0, u1, v0, v1, y0, y1, top=True):
    g.prism(mat, [G(u0, v0), G(u1, v0), G(u1, v1), G(u0, v1)], y0, y1, top=top)


# condenser / fan enclosure (4 x 3 fans): louvred box + fan shrouds
uvbox(MECH, 2.5, 9.5, 25.0, 30.5, ROOF, 21.0)
for i in range(4):
    for j in range(3):
        cu, cv = 3.4 + i * 1.75, 26.0 + j * 1.75
        p = G(cu, cv)
        g.cylinder(FRAME, p[0], p[1], 0.7, 21.0, 21.8, n=10)
# screened mechanical yard: louvre screen (four sides, open top) with packaged units inside
SY = (10.5, 33.5, 23.5, 30.5)
for (a, b) in [((SY[0], SY[2]), (SY[1], SY[2])), ((SY[1], SY[2]), (SY[1], SY[3])),
               ((SY[1], SY[3]), (SY[0], SY[3])), ((SY[0], SY[3]), (SY[0], SY[2]))]:
    fa, fb = G(*a), G(*b)
    sf = F(g, fa, fb, 1)
    sf.box(MECH, 0, sf.L, ROOF, 22.3, -0.08, 0.08)
    for k in range(int(sf.L / 0.6)):          # louvre ribs (screen read)
        sf.box(FASC, k * 0.6 + 0.25, k * 0.6 + 0.33, ROOF + 0.3, 22.2, 0.08, 0.13, skip=('back', 'top', 'bot'))
for k in range(5):
    u0 = 11.5 + k * 4.3
    uvbox(MECH, u0, u0 + 3.2, 24.5, 29.5, ROOF, 20.4)
    p = G(u0 + 1.6, 27.0)
    g.cylinder(FRAME, p[0], p[1], 0.6, 20.4, 20.8, n=10)
# roof hatches / skylights
uvbox(MECH, 14.0, 15.2, 8.0, 9.2, ROOF, 18.7)
uvbox(GLASS, 22.0, 24.4, 10.0, 12.4, ROOF, 18.5)

# ---------------------------------------------------------------- glass entrance pavilion (SE corner)
pv = [G(PAV['u0'], PAV['v0']), G(PAV['u1'], PAV['v0']), G(PAV['u1'], PAV['v1']), G(PAV['u0'], PAV['v1'])]
# faces: Forsyth side (a = S end), south side (a = W end, door), west side (a = N end, against lawn)
pf = [F.auto(g, G(PAV['u1'], 0), G(PAV['u0'], 0), pv),               # east, 5.0 m
      F.auto(g, G(PAV['u1'], PAV['v1']), G(PAV['u1'], 0), pv),       # south, 6.8 m
      F.auto(g, G(PAV['u0'], PAV['v1']), G(PAV['u1'], PAV['v1']), pv)]  # west, 5.0 m
for k, f in enumerate(pf):
    L, gl = f.L, PAV['glass']
    n = max(1, round(L / 1.25))
    mul = [L * i / n for i in range(1, n)]
    door = None
    if k == 1:                                   # door centre 4.1 m from the Forsyth edge
        dc = L - 4.1
        door = (dc - 0.95, dc + 0.95)
        mul = [m for m in mul if not (door[0] - 0.3 < m < door[1] + 0.3)] + [door[0], door[1]]
    # curb (0.25 m dark base rail) and head rail; glass between mullions
    f.box(FRAME, 0, L, 0, 0.25, -0.05, 0.05, skip=('back',))
    f.box(FRAME, 0, L, gl - 0.12, gl, -0.05, 0.05, skip=('back',))
    f.box(FRAME, 0, L, 3.05, 3.12, -0.04, 0.05, skip=('back', 'left', 'right'))
    us = [0] + sorted(mul) + [L]
    for i in range(len(us) - 1):
        a, b = us[i] + 0.035, us[i + 1] - 0.035
        isdoor = door and abs(a - 0.035 - door[0]) < 1e-6
        if isdoor:
            # double door: frames, glass leaves, push bars; transom glass above 2.5
            f.quad(GLIT, a, b, 2.55, 3.05, -0.02)
            f.quad(GLIT, a, b, 3.12, gl - 0.12, -0.02)
            f.box(FRAME, a, b, 2.45, 2.55, -0.06, 0.06, skip=('back',))
            for (p, q) in [(a, (a + b) / 2), ((a + b) / 2, b)]:
                f.box(FRAME, p, q, 0.05, 2.45, -0.08, -0.03, skip=('back',))
                f.quad(GLIT, p + 0.09, q - 0.09, 0.15, 2.37, -0.025)
                f.box(COP, p + 0.15, q - 0.15, 1.0, 1.05, -0.025, 0.04, skip=('back',))
        else:
            f.quad(GLIT if k == 1 else GLASS, a, b, 0.25, 3.05, -0.02)
            f.quad(GLASS, a, b, 3.12, gl - 0.12, -0.02)
    for m in [0] + mul + [L]:
        f.box(FRAME, m - 0.035, m + 0.035, 0.25, gl - 0.12, -0.06, 0.06, skip=('back', 'top', 'bot'))
# roof slab with a dark fascia, 0.9 m overhang on the three free sides, light soffit with downlights
o = PAV['over']
slab = [G(PAV['u0'], -o), G(PAV['u1'] + o, -o), G(PAV['u1'] + o, PAV['v1'] + o), G(PAV['u0'], PAV['v1'] + o)]
g.prism(FASC, slab, PAV['glass'], PAV['top'], top=True, bottom=False, top_mat=ROOFM)
g.face(COP, [(x, PAV['glass'], z) for (x, z) in slab])           # soffit (double sided material)
for (u, v) in [(39.8, 1.6), (39.8, 5.2), (42.4, 1.6), (42.4, 5.2), (43.8, 3.4)]:
    p = G(u, v)
    g.box(LAMP, p[0] - 0.15, p[0] + 0.15, PAV['glass'] - 0.02, PAV['glass'] - 0.005, p[1] - 0.15, p[1] + 0.15)
# interior floor visible through the glass
g.face(CONC, [(x, 0.02, z) for (x, z) in pv])

# ---------------------------------------------------------------- north terrace, retaining wall, stair, railing
# 2026-12-24 integration: the terrace is gone in the game: the School of Law plaza (b/westvillage/site-law-plaza, owner
# photos law1/law2) has its ADA ramp + hosta bed there. The committed .blend/GLB were edited headless to match
# (terrace concrete + rails removed); set TERRACE = True to emit it again.
TERRACE = False
if TERRACE:
    T = TER
    ty = T['y']
    # terrace slab (u -3..0, v 4.5..31.5) + retaining wall faces
    tpoly = [G(T['u0'], T['v0']), G(T['u1'], T['v0']), G(T['u1'], T['v1']), G(T['u0'], T['v1'])]
    g.prism(CONC, tpoly, 0, ty, top=True)
    # stair from the Forsyth sidewalk (v = 1.7) rising west to the terrace edge (v = 4.5)
    trd = (T['v0'] - T['stair_v0']) / T['risers']
    for k in range(T['risers']):
        v0 = T['stair_v0'] + k * trd
        g.prism(CONC, [G(T['u0'] + 0.3, v0), G(T['u1'], v0), G(T['u1'], T['v0']), G(T['u0'] + 0.3, T['v0'])],
                0, (k + 1) * ty / T['risers'], top=True)
    # stair cheek wall (outer side) + coping
    g.prism(CONC, [G(T['u0'], T['stair_v0']), G(T['u0'] + 0.3, T['stair_v0']), G(T['u0'] + 0.3, T['v0']), G(T['u0'], T['v0'])],
            0, ty + 0.15)


    def railing(a, b, y0, y1, h=1.07, pitch=0.13):
        rf = F(g, a, b, 1)
        L = rf.L
        rf.box(RAIL, 0, L, y1 + h - 0.05, y1 + h, -0.025, 0.025)              # top rail
        rf.box(RAIL, 0, L, y0 + 0.10, y0 + 0.14, -0.015, 0.015, skip=('top', 'bot'))  # bottom rail
        for k in range(int(L / pitch) + 1):
            u = min(L, k * pitch)
            yb = y0 + (y1 - y0) * u / L
            rf.box(RAIL, u - 0.008, u + 0.008, yb + 0.1, yb + h, -0.008, 0.008, skip=('top', 'bot'))
        for k in range(int(L / 2.4) + 1):
            u = min(L - 0.03, k * 2.4)
            rf.box(RAIL, u, u + 0.04, y0, y1 + h, -0.02, 0.02, skip=('bot',))


    railing(G(T['u0'] + 0.05, T['v0']), G(T['u0'] + 0.05, T['v1']), ty, ty)            # terrace outer edge
    railing(G(T['u0'] + 0.15, T['stair_v0']), G(T['u0'] + 0.15, T['v0']), ty * 0.15, ty)  # along the stair

ob, used = g.build('dockser_hall')
ob = fl.join_and_save([ob], 'dockser_hall', OUT)
tris, mats = fl.stats(ob)
print('DOCKSER tris', tris, 'materials', mats)
