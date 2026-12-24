# Egan Engineering and Science Research Center (2001, 120 Forsyth St): headless Blender generator.
# usage (repo root): blender -b --python research/buildings/egan-research-center/facades.py
#   -> assets/blender/core/egan-research-center.blend, then
#   blender -b assets/blender/core/egan-research-center.blend --python tools/blender/blend2glb.py -- assets/glb/core/egan-research-center.glb
# White granite-aggregate precast panels (NOT brick), reflective blue glass in navy frames.
# Massing: BPDA BOS-VGVSI-F9V8E-FM5VY split by the OSM footprint (w88147649). Measurements: spec.md.
import sys, os, math, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
import fkit
from fkit import Fr, Acc, G, mat, tile_image
from mathutils import Vector

random.seed(120)
SLUG = 'egan-research-center'
OUT = os.path.abspath('assets/blender/core/egan-research-center.blend')
coll = fkit.reset(SLUG)
SERIF = bpy.data.fonts.load('/usr/share/fonts/truetype/liberation/LiberationSerif-Regular.ttf')

SPECK = tile_image('egan_precast_speck', 'speck', seed=5)
M = {
    'pre':   mat('precast_granite_white', '#d9d9d3', 0.9, image=SPECK),   # overcast lit side #dee1e0
    'col':   mat('precast_column_round', '#e4e4de', 0.85, vcol=True),   # entrance drum columns
    'cope':  mat('precast_coping_weathered', '#a9aaa5', 0.85),             # coping, panel joints, sills
    'frame': mat('metal_navy_frame', '#1f2934', 0.45, 0.5),                # mullions, transoms, spandrel caps
    'glass': mat('glassEganBlue', '#41698a', 0.08, 0.55),                  # reflective blue (Commons #447090)
    'glassLit': mat('glassLitEganBlue', '#456c8b', 0.08, 0.55),
    'glassE': mat('glassLitEganEntrance', '#1c2228', 0.1, 0.3),            # shaded dark entrance glazing
    'bronze': mat('metal_bronze_letters', '#3a3833', 0.5, 0.6),
    'mech':  mat('metal_mech_grey', '#9c9fa1', 0.6, 0.4),
    'roof':  mat('roof_membrane_beige', '#bdb8ad', 0.95),
    'roofd': mat('roof_membrane_dark', '#3b3c3e', 0.95),
    'lamp':  mat('lampEgan', '#e8e4da', 0.6, emit='#fff1d0'),
}
A = Acc(M)

# ---------------------------------------------------------------- local frame & footprints (game metres)
O = (10.9, 266.5); TU = (0.71565, -0.69846); TV = (-0.69852, -0.71559)
def L(u, v): return (round(O[0] + TU[0] * u + TV[0] * v, 3), round(O[1] + TU[1] * u + TV[1] * v, 3))
M1, TW1 = (32.4, 217.1), (54.8, 205.2)
ARC = [(54.8, 196.5), (55.7, 196.1), (56.7, 195.9), (57.7, 196.0), (58.6, 196.3), (59.4, 196.9), (60.3, 197.9)]
MAIN = [M1, TW1, (61.6, 214.5), (65.6, 221.7), (48.9, 229.4), L(49.2, 0), L(49.2, 2.4), L(37.2, 2.4), L(37.2, 11.1),
        L(22.3, 11.1), L(22.3, 2.4), L(10, 2.4), L(10, 0), (10.9, 266.5), L(0, 20.4)]
LOWSE = [L(10, 0), L(49.2, 0), L(49.2, 2.4), L(37.2, 2.4), L(37.2, 11.1), L(22.3, 11.1), L(22.3, 2.4), L(10, 2.4)]
BAY = [(35.6, 204.1), (46.6, 198.1), (48.5, 201.6), (37.5, 207.6)]
STRIP = [(-7.1, 247.9), (33.4, 208.5), (36.9, 206.5), (37.5, 207.6), (48.5, 201.6), (47.8, 200.4), *ARC, (62.3, 201.3), TW1, M1, L(0, 20.4)]
TOWER = [TW1, (62.3, 201.3), (67.8, 211.6), (61.6, 214.5)]
COOL = [L(24.6, 0.9), L(31.4, 0.9), L(31.4, 7.4), L(24.6, 7.4)]
FL = [0, 4.5, 8.4, 12.3, 16.2]                   # floor levels G, 2, 3, 4, 5
JOINTS = [1.25 * k for k in range(1, 20)]        # horizontal precast panel joints (panels ~2.5 x 1.25 m)


def pip(x, z, p):
    c = False
    for i in range(len(p)):
        j = i - 1
        if (p[i][1] > z) != (p[j][1] > z) and x < (p[j][0] - p[i][0]) * (z - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]: c = not c
    return c


class Mass:
    def __init__(s, name, poly, top, parapet, roof='roof'):
        s.name, s.poly, s.top, s.parapet, s.roofk = name, poly, top, parapet, roof
        s.F = fkit.frames(poly)
        s.jobs = []

    def near(s, x, z):
        best = None
        for i, F in enumerate(s.F):
            a, b = Vector((F.ag[0], F.ag[1])), Vector((F.bg[0], F.bg[1])); p = Vector((x, z))
            t = max(0, min(1, (p - a).dot(b - a) / max(1e-9, (b - a).length_squared)))
            dd = (a + (b - a) * t - p).length
            if best is None or dd < best[0]: best = (dd, i)
        return s.F[best[1]]


MASSES = [Mass('main', MAIN, 23.0, 0.9), Mass('low', LOWSE, 16.6, 0.9), Mass('strip', STRIP, 17.0, 0.8),
          Mass('bay', BAY, 17.6, 0.8), Mass('tower', TOWER, 25.2, 0.9, 'roofd')]
main, low, strip, bay, tower = MASSES
JOB = {}      # id(F) -> dict(F, y0, y1, u0, u1, holes, mass)
for m in MASSES:
    for F in m.F:
        px, pz = F.game(F.L / 2, 0.15)
        others = [o for o in MASSES if o is not m and pip(px, pz, o.poly)]
        if any(o.top >= m.top - 1e-3 for o in others): continue           # party wall inside a taller mass
        y0 = max([o.top for o in others], default=0.0)
        JOB[id(F)] = dict(F=F, y0=y0, y1=m.top, u0=0.0, u1=F.L, holes=[], mass=m)

# party wall with Raytheon (OSM facade 4, shared with w29806482): its podium (to 8.8 m) runs along all of it and its
# 23 m block covers t 11.5..25.9 of the line; emit only the exposed part from 8.0 m up.
RO, RB = (-7.1, 247.9), (10.9, 266.5)
def on_line(F):
    for p in (F.ag, F.bg):
        t = ((p[0] - RO[0]) * (RB[0] - RO[0]) + (p[1] - RO[1]) * (RB[1] - RO[1])) / 25.88 ** 2
        q = (RO[0] + (RB[0] - RO[0]) * t, RO[1] + (RB[1] - RO[1]) * t)
        if math.hypot(p[0] - q[0], p[1] - q[1]) > 0.2: return False
    return True
for j in JOB.values():
    if on_line(j['F']):
        F = j['F']; j['y0'] = 8.0
        def u_of_t(t):
            g = (RO[0] + (RB[0] - RO[0]) * t / 25.88, RO[1] + (RB[1] - RO[1]) * t / 25.88)
            return (G(g) - F.a).dot(F.t)
        a, b = sorted((u_of_t(0), u_of_t(11.5)))
        j['u0'], j['u1'] = max(0, a), min(F.L, b)


def hole(F, a, b, c, e, rv=0.18):
    JOB[id(F)]['holes'].append((a, b, c, e, rv))


def win(F, a, b, c, e, cols=1, rows=1, depth=0.18, sill=False, lit=None, transom=False, glass=None):
    """punched window: reveal 'depth', navy frame grid of cols x rows lites (transom: rail at 30 %)"""
    hole(F, a, b, c, e, depth)
    us = [a + (b - a) * k / cols for k in range(cols + 1)]
    ys = [c + (e - c) * k / rows for k in range(rows + 1)]
    if transom: ys = sorted(set(ys + [c + (e - c) * 0.7]))
    L0 = (random.random() < 0.5) if lit is None else lit
    A.grid(F, us, ys, -depth + 0.02, glass=glass, rows_lit=[L0] * (len(ys) - 1), fw=0.06, mw=0.05, fd=0.06)
    if sill: A.box('cope', F, a - 0.05, b + 0.05, c - 0.1, c, -0.02, 0.06)


# =============================== NW entrance bay (OSM facade 2, 12.5 m, az 331) — Commons "Egan Research Center"
F = bay.near(41.1, 201.1); W = F.L; mid = W / 2
RD, EH = 1.3, 4.9                                   # entrance recess depth / height
hole(F, mid - 4.1, mid + 4.1, 0, EH, 0)               # recess: side walls built below
A.box('pre', F, mid - 4.1, mid + 4.1, EH, EH + 0.001, -RD, 0, 'u')    # recess soffit
for s_ in (-1, 1):                                    # recess side walls (jambs)
    u = mid + s_ * 4.1
    A.face('pre', [F.P(u, 0, 0), F.P(u, 0, -RD), F.P(u, EH, -RD), F.P(u, EH, 0)], -F.t * s_)
# back wall: precast either side, glazing between the columns (5 bays: 2 + double door + 2, 3 rows)
GW = [mid - 2.45 + 4.9 * f for f in (0, 0.191, 0.324, 0.684, 0.831, 1.0)]
A.wall('pre', F, mid - 4.1, mid + 4.1, 0, EH, [(GW[0], GW[-1], 0, 4.75, 0.06)], d=-RD, joints=JOINTS, joint_key='cope')
A.grid(F, GW, [0, 2.4, 3.4, 4.75], -RD - 0.06, glass='glassE', fw=0.09, mw=0.07)
A.box('frame', F, mid - 0.03, mid + 0.03, 0.05, 2.35, -RD - 0.06, 0.0 - RD + 0.02, 'flr')
for u in (mid - 0.12, mid + 0.08):                    # door pulls
    A.box('mech', F, u, u + 0.04, 0.95, 1.35, -RD + 0.0, -RD + 0.06)
A.text('pre', F, '120', mid, 2.9, 0.22, -RD - 0.02, font=SERIF, extrude=0.004)   # address numerals on the glass
# two drum columns in front of the side portions: base block, shaft, ring capital (three rings)
for s_ in (-1, 1):
    p = F.P(mid + s_ * 3.0, 0, -0.6)
    A.prism('pre', [(p.x + dx, p.y + dy) for dx, dy in ((-0.6, -0.6), (0.6, -0.6), (0.6, 0.6), (-0.6, 0.6))], 0, 0.75)
    A.cyl('col', p.x, p.y, 0.45, 0.75, 4.3, 32, caps=(False, False), smooth=True)
    for (z0, z1, r) in ((4.3, 4.48, 0.52), (4.48, 4.7, 0.49), (4.7, EH, 0.54)):
        A.cyl('col', p.x, p.y, r, z0, z1, 32, caps=(True, True), smooth=True)
NOUT = F.n.copy()
A.shade['col'] = lambda nrm: (0.97 if nrm.z > 0.5 else 0.30 + 0.70 * max(0.0, 0.5 + 0.5 * Vector((nrm.x, nrm.y, 0)).normalized().dot(NOUT)) ** 1.6) if Vector((nrm.x, nrm.y, 0)).length > 1e-6 else 0.97
for s in (mid - 1.8, mid, mid + 1.8):                 # soffit downlights
    for dd in (0.4, 0.9): A.box('lamp', F, s - 0.18, s + 0.18, EH - 0.02, EH, -dd - 0.18, -dd + 0.18, 'u')
# inscribed lintel band (projects 0.25 m) with bronze letters
A.box('pre', F, 0.9, W - 0.9, EH, 6.45, -0.01, 0.25)
A.box('cope', F, 0.9, W - 0.9, EH, EH + 0.06, 0.25, 0.27, 'fu')
A.text('bronze', F, 'MAUREEN AND RICHARD J. EGAN', mid, 5.95, 0.24, 0.265, font=SERIF, extrude=0.02, spacing=1.6, width=4.75)
A.text('bronze', F, 'ENGINEERING \u2022 SCIENCE RESEARCH CENTER', mid, 5.48, 0.24, 0.265, font=SERIF, extrude=0.02, spacing=1.6, width=6.5)
# two-storey window: 6 columns (narrow, 4 wide, narrow) x 6 rows, recessed 0.35 in the pier frame
s0, s1 = mid - 4.15, mid + 4.15
hole(F, s0, s1, 6.45, 13.4, 0.35)
us = [s0 + (s1 - s0) * f for f in (0, 0.122, 0.312, 0.492, 0.683, 0.868, 1.0)]
ys = [6.45 + 6.95 * f for f in (0, 0.156, 0.406, 0.484, 0.656, 0.82, 1.0)]
A.grid(F, us, ys, -0.33, fw=0.09, mw=0.07, rows_lit=[False, True, False, True, False, True])
A.box('pre', F, s0 - 0.35, s1 + 0.35, 13.4, 14.0, -0.01, 0.12)                 # head band
for (p0, p1) in ((s0 - 1.25, s0), (s1, s1 + 1.25)):                           # projecting piers flanking the window
    A.box('pre', F, p0, p1, 6.45, 13.4, 0, 0.12, 'flr')
    for yj in (7.6, 8.85, 10.1, 11.35, 12.6): A.box('cope', F, p0, p1, yj, yj + 0.035, 0.12, 0.124, 'f')
A.box('cope', F, -0.05, W + 0.05, 17.6 - 0.45, 17.6, -0.01, 0.12)               # weathered coping
for f in (0.25, 0.5, 0.75):                                                     # attic panel joints
    A.box('cope', F, W * f - 0.012, W * f + 0.012, 14.0, 17.15, 0, 0.004, 'f')
A.box('cope', F, 0, W, 15.6, 15.625, 0, 0.004, 'f')

# =============================== NW strip (4 storeys): long NW face, facade 1, curved N corner, NE end ===========
F = strip.near(13, 228); n = 15; bw = F.L / n        # 56.6 m NW face: NO usable imagery (assumed from the bay flanks)
for k in range(n):
    c = (k + 0.5) * bw
    win(F, c - 1.3, c + 1.3, 1.0, 3.7, cols=2, transom=True)
    for f in (1, 2, 3): win(F, c - 1.3, c + 1.3, FL[f] + 0.85, FL[f] + 3.1, cols=2, transom=True, sill=True)
for y in (FL[1] - 0.2, FL[2] - 0.2, FL[3] - 0.2): A.box('pre', F, 0, F.L, y, y + 0.2, -0.01, 0.05, 'ftu')
F = strip.near(51.3, 198.4)                            # facade 1 (between the bay and the drum)
for c in (F.L * 0.29, F.L * 0.69):
    win(F, c - 0.75, c + 0.75, FL[1] + 0.6, FL[3] - 0.4, rows=4, depth=0.2)
    win(F, c - 0.75, c + 0.75, 0.9, 3.9, rows=2, depth=0.2)
    win(F, c - 0.75, c + 0.75, FL[3] + 0.9, FL[3] + 3.0, transom=True, depth=0.2)
for Fk in strip.F:                                     # curved N corner: continuous curved glass, floors 2 to 4
    mx, mz = (Fk.ag[0] + Fk.bg[0]) / 2, (Fk.ag[1] + Fk.bg[1]) / 2
    if Fk.L > 1.3 or math.hypot(mx - 57.6, mz - 197.5) > 3.5: continue
    ct, cb = 15.5, FL[1] + 0.3
    hole(Fk, 0, Fk.L, cb, ct, 0.12); hole(Fk, 0, Fk.L, 0.9, 3.9, 0.12)
    A.grid(Fk, [0, Fk.L], [cb + (ct - cb) * r / 5 for r in range(6)], -0.1, fw=0.05, mw=0.06, lit_p=0.4)
    A.grid(Fk, [0, Fk.L], [0.9, 2.9, 3.9], -0.1, fw=0.05, mw=0.06, lit_p=0.7)
    A.box('pre', Fk, -0.02, Fk.L + 0.02, ct + 0.35, ct + 0.6, -0.01, 0.12, 'ftu')   # ring band on the white drum
F = strip.near(61.3, 199.6)                            # NE end of the strip: one window stack
if F.L > 2.5:
    for f in (0, 1, 2, 3): win(F, F.L / 2 - 0.7, F.L / 2 + 0.7, FL[f] + 0.9, FL[f] + 3.1, transom=True)

# =============================== main bar (23.0 m) ===============================
F = main.near(*L(5, 0))                                # SE face SW part (u 0..10): punched stack + narrow slot
for f in (1, 2, 3): win(F, 7.6, 8.9, FL[f] + 1.0, FL[f] + 2.6, sill=True)
win(F, 2.2, 2.75, FL[1] + 0.5, FL[4] - 0.5, rows=6)
for (q, a0, a1) in [(main.near(*L(51, 0)), 0.4, -0.3), (main.near(57.2, 225.6), 0.5, -0.6)]:   # ribbons G-4
    a1 = q.L + a1; nn = max(1, round((a1 - a0) / 1.55))
    for f in (0, 1, 2, 3):
        y0, y1 = FL[f] + (0.95 if f else 0.8), FL[f] + 3.0
        hole(q, a0, a1, y0, y1, 0.2)
        A.grid(q, [a0 + (a1 - a0) * k / nn for k in range(nn + 1)], [y0, y0 + (y1 - y0) * 0.7, y1], -0.18,
               fw=0.06, mw=0.05, fd=0.06)
        A.box('cope', q, a0 - 0.05, a1 + 0.05, y0 - 0.1, y0, -0.02, 0.06)
F = main.near(63.6, 218.1)                             # OSM facade 7
for f in (1, 2, 3): win(F, 0.6, F.L - 0.6, FL[f] + 0.95, FL[f] + 3.0, cols=4, transom=True, sill=True)
F = main.near(*L(25, 20.4)); nb = 13; bwn = F.L / nb   # set-back wall above the strip: floor-5 windows
for k in range(nb): win(F, (k + 0.5) * bwn - 1.2, (k + 0.5) * bwn + 1.2, FL[4] + 0.9, FL[4] + 3.0, cols=2, transom=True)
for j in JOB.values():                                 # main-bar bands: top cornice line and floor-5 line
    if j['mass'] is not main: continue
    for (y0, y1) in ((21.75, 21.9), (FL[4] - 0.15, FL[4] + 0.05)):
        if y0 >= j['y0']: A.box('pre', j['F'], j['u0'], j['u1'], y0, y1, -0.01, 0.04, 'ftu')

# =============================== low SE front (16.6 m): curtain wall + NORTHEASTERN UNIVERSITY ===============
F = low.near(*L(30, 0))
c0, c1 = 0.6, 37.8                                    # curtain wall u 10.6 .. 47.8 (Commons Ruggles aerial)
hole(F, c0, c1, 0.9, FL[3] + 0.2, 0.25)
nm = 24; du = (c1 - c0) / nm
A.grid(F, [c0 + k * du for k in range(nm + 1)], [0.9, 2.9, FL[1], FL[1] + 2.1, FL[2], FL[2] + 2.1, FL[3] + 0.2], -0.23,
       fw=0.08, mw=0.06, fd=0.07)
for y in (FL[1], FL[2]): A.box('frame', F, c0, c1, y - 0.12, y + 0.12, -0.25, -0.1, 'ftu')       # spandrel caps
for k in range(0, nm + 1, 4): A.box('frame', F, c0 + k * du - 0.05, c0 + k * du + 0.05, 0.9, FL[3] + 0.2, -0.25, -0.08, 'flr')
A.box('pre', F, c0 - 0.4, c1 + 0.4, FL[3] + 0.2, FL[3] + 0.55, -0.01, 0.15)                     # lettering band
A.text('cope', F, 'NORTHEASTERN', c0 + (c1 - c0) * 0.31, 14.15, 1.0, 0.004, font=SERIF, extrude=0.008, spacing=2.2, width=11.0)
A.text('cope', F, 'UNIVERSITY', c0 + (c1 - c0) * 0.70, 14.15, 1.0, 0.004, font=SERIF, extrude=0.008, spacing=2.2, width=9.2)

# =============================== NE core tower (25.2 m) ===============================
F = tower.near(65.1, 206.5); win(F, F.L / 2 - 0.8, F.L / 2 + 0.8, FL[1], 25.2 - 2.0, rows=9)
F = tower.near(64.7, 213.1); win(F, F.L / 2 - 0.8, F.L / 2 + 0.8, FL[1] + 0.8, FL[4] + 2.6, rows=6)
c = G(((TOWER[0][0] + TOWER[2][0]) / 2, (TOWER[0][1] + TOWER[2][1]) / 2))
r = 0.8; ang = math.pi / 4 + 0.47                        # white diamond roof hatch (Esri)
A.prism('cope', [(c.x + r * math.cos(ang + k * math.pi / 2) * 1.414, c.y + r * math.sin(ang + k * math.pi / 2) * 1.414) for k in range(4)], 25.2 - 0.9, 25.2 - 0.55)

# =============================== walls, joints, parapets, roofs ===============================
for j in JOB.values():
    A.wall('pre', j['F'], j['u0'], j['u1'], j['y0'], j['y1'], j['holes'], joints=JOINTS, joint_key='cope', joint_h=0.035)
    m = j['mass']; ry = m.top - m.parapet
    if j['y1'] > ry:
        A.quad('pre', j['F'], j['u0'], j['u1'], max(ry, j['y0']), m.top, -0.3, facing=-1)
        A.box('cope', j['F'], j['u0'] - 0.03, j['u1'] + 0.03, m.top, m.top + 0.08, -0.33, 0.06, 'ftu')
for m in MASSES:
    A.slab(m.roofk, [tuple(G(p))[:2] for p in m.poly], m.top - m.parapet)

# =============================== cooling-tower court & rooftop equipment ===============================
HL, HC = 16.6, 24.75
for F in fkit.frames(COOL):
    a, b = 0.3, F.L - 0.3
    A.wall('pre', F, 0, F.L, HL - 0.9, HC, [(a, b, HL + 1.0, HC - 0.9, 0.15)])
    A.quad('mech', F, a, b, HL + 1.0, HC - 0.9, -0.15)
    y = HL + 1.05
    while y < HC - 0.95:                                     # louvre blades
        A.box('mech', F, a, b, y, y + 0.06, -0.15, -0.02, 'ft'); y += 0.32
    for k in range(1, max(2, round((b - a) / 1.1))):          # louvre posts
        u = a + (b - a) * k / max(2, round((b - a) / 1.1)); A.box('mech', F, u - 0.03, u + 0.03, HL + 1.0, HC - 0.9, -0.15, -0.01, 'flr')
A.slab('mech', [tuple(G(p))[:2] for p in COOL], HC - 0.4)
for du_ in (-1.7, 1.7):
    p = G(L(28 + du_, 4.15))
    A.cyl('mech', p.x, p.y, 1.45, HC - 0.4, HC + 0.15, 12)
    A.cyl('frame', p.x, p.y, 1.25, HC + 0.15, HC + 0.19, 12)
yR = 23.0 - 0.9
for k in range(8): p = G(L(38.5 + k * 1.4, 4.0 + (k % 2) * 0.6)); A.cyl('mech', p.x, p.y, 0.28, yR, yR + 2.6, 10)
for k in range(6): p = G(L(12.0 + k * 1.6, 4.0)); A.cyl('mech', p.x, p.y, 0.25, yR, yR + 2.2, 10)
for k in range(5): p = G(L(14 + k * 2.2, 15.5)); A.cyl('mech', p.x, p.y, 0.3, yR, yR + 2.0, 10)
def ubox(u, v, w, d, h):
    A.prism('mech', [tuple(G(L(u + du_, v + dv)))[:2] for du_, dv in ((-w / 2, -d / 2), (w / 2, -d / 2), (w / 2, d / 2), (-w / 2, d / 2))], yR, yR + h)
ubox(42, 10, 3.2, 2.0, 1.6); ubox(56, 8, 2.4, 2.4, 1.4); ubox(30, 15, 4.0, 2.2, 1.8); ubox(8, 12, 2.6, 2.0, 1.4); ubox(62.5, 14.5, 4.5, 2.2, 1.3)

n, tris = A.write(coll, SLUG)
fkit.save(OUT)
