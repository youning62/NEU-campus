# Dana Research Center (110 Forsyth St): headless Blender generator for the facade geometry.
# usage (repo root): blender -b --python research/buildings/dana-research-center/facades.py
#   -> assets/blender/core/dana-research-center.blend, then
#   blender -b assets/blender/core/dana-research-center.blend --python tools/blender/blend2glb.py -- assets/glb/core/dana-research-center.glb
# Measurements and sources: research/buildings/dana-research-center/spec.md
import sys, os, math, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import fkit
from fkit import Fr, Acc, G, mat, tile_image
from mathutils import Vector

random.seed(110)
SLUG = 'dana-research-center'
OUT = os.path.abspath('assets/blender/core/dana-research-center.blend')
coll = fkit.reset(SLUG)

BRICK = tile_image('dana_brick_tile', 'brick', seed=3)
M = {
    'brick': mat('brick_grey_light', '#c4c0b8', 0.9, image=BRICK),     # light warm-grey brick (Commons sunlit #b3ada8)
    'panel': mat('panel_spandrel_grey', '#a8aaa7', 0.6, 0.2),          # spandrel panels in the NW/SE strips
    'frame': mat('frame_dark_alu', '#2c2e30', 0.45, 0.5),              # window frames, door, handrails
    'alu':   mat('alu_coping', '#b9bcbd', 0.5, 0.4),                   # parapet coping
    'conc':  mat('concrete_light', '#c8c7c2', 0.85),                   # canopy, landing, steps, ramp
    'red':   mat('metal_red_cladding', '#b4503c', 0.55, 0.3),          # penthouse cladding
    'mech':  mat('metal_mech_grey', '#9ea2a5', 0.6, 0.3),              # rooftop units, louvres
    'roof':  mat('roof_membrane_grey', '#5d5e5f', 0.95),
    'roofd': mat('roof_membrane_dark', '#3c3d3e', 0.95),
    'glass': mat('glassDana', '#3a4248', 0.12, 0.35),                  # dims at night
    'glassLit': mat('glassLitDana', '#434b51', 0.12, 0.35),            # glows warm at night
    'lamp':  mat('lampDana', '#f2efe6', 0.5, emit='#ffe2a8'),
}
A = Acc(M)

# ---------------------------------------------------------------- massing (OSM w29948394, BPDA BOS-SOXGL)
N, W, S, E = (2.4, 168.4), (-34.7, 189.6), (-20.3, 216.0), (17.7, 193.9)
Y1, ROOF, T = 18.5, 17.4, 0.3          # parapet top, roof membrane, parapet thickness
FNW, FSW, FSE = Fr(N, W), Fr(W, S), Fr(S, E)   # NE (E -> N) is the party wall with Snell Engineering: not emitted
ROWS = [(1.0, 3.4), (4.6, 6.6), (7.8, 9.8), (11.0, 13.0), (14.2, 16.3)]   # glass rows in a strip (G + 4 floors)
SB, ST = 0.85, 16.45                    # strip opening bottom / top


def strip_face(F, centres, w=1.0, rec=0.3):
    """NW / SE faces: continuous recessed vertical strips. Each strip: grey spandrel panels between the floors,
    a dark-framed window per floor (lower hopper sash rail), a brick sill at the foot and a head reveal."""
    holes = [(c - w / 2, c + w / 2, SB, ST) for c in centres]
    A.wall('brick', F, 0, F.L, 0, Y1, holes, reveal=rec)
    for c in centres:
        a, b = c - w / 2, c + w / 2
        ys = [SB] + [v for r in ROWS for v in r] + [ST]
        for k in range(0, len(ys), 2):                       # spandrel panels between the glass rows
            if ys[k + 1] > ys[k] + 1e-3: A.quad('panel', F, a, b, ys[k], ys[k + 1], -rec)
        for k in range(len(ROWS) - 1):                       # panel joint reglets at each floor
            y = (ROWS[k][1] + ROWS[k + 1][0]) / 2
            A.box('frame', F, a, b, y - 0.015, y + 0.015, -rec, -rec + 0.01, 'f')
        for (y0, y1) in ROWS:
            A.window(F, a, b, y0, y1, -rec - 0.04, rails=[y0 + (y1 - y0) * 0.38], fw=0.055, fd=0.06)
        A.box('alu', F, a - 0.04, b + 0.04, SB - 0.06, SB, -rec, 0.05, 'ftlr')   # metal sill flashing


# ---- NW face (f0, az 330): 12 strips, pitch 3.266, first centre 3.4 m from the N corner (Commons fit) ----
strip_face(FNW, [3.4 + k * 3.266 for k in range(12)])
# ---- SE face (f2, az 150): NO photograph; mirrored from NW (12 strips, pitch 3.3, centred) ----
strip_face(FSE, [FSE.L / 2 + (k - 5.5) * 3.3 for k in range(12)])

# ---- SW face (f1, az 241, lawn toward Forsyth St): pier-and-slot relief (hand-rectified Mapillary f1_0) ----
F = FSW
DR, CH = 0.75, 17.0                     # slot recess, slot top (continuous parapet band 17.0-18.5 above)
UP = [(4.8, 6.9), (8.0, 10.1), (11.2, 13.3), (14.4, 16.5)]
GR = (0.6, 3.4)
FULL = [2.9, 5.95, 9.05, 18.3, 21.25, 24.2, 27.1]      # 24.2 sits behind the tree in every photo: inferred
UPPER = [12.15, 14.9]                                   # above the entrance canopy
SW_ = 0.55
ER0, ER1, EH = 11.6, 16.0, 3.3                          # entrance recess
holes = [(c - SW_, c + SW_, 0, CH) for c in FULL] + [(c - SW_, c + SW_, 3.6, CH) for c in UPPER] + [(ER0, ER1, 0, EH)]
A.wall('brick', F, 0, F.L, 0, Y1, holes, reveal=DR)
# slot back walls: light brick between the stacked single-pane windows, windows recessed 0.1 more
for c in FULL + UPPER:
    a, b = c - SW_, c + SW_
    y0 = 0 if c in FULL else 3.6
    rows = ([GR] if c in FULL else []) + UP
    wh = [(a + 0.06, b - 0.06, r0, r1) for (r0, r1) in rows]
    A.wall('brick', F, a, b, y0, CH, wh, reveal=0.1, d=-DR)
    for (wa, wb, r0, r1) in wh:
        A.window(F, wa, wb, r0, r1, -DR - 0.1, rails=[r0 + (r1 - r0) * 0.3], fw=0.06)
        A.box('brick', F, wa - 0.02, wb + 0.02, r0 - 0.08, r0, -DR - 0.1, -DR + 0.04, 'ftlr')   # brick rowlock sill
# entrance recess: slot-4 window, blank brick, bronze-dark glass door with sidelight
YD = 0.45
eh = [(11.65, 12.65, 0.9, 3.0), (14.45, 15.95, YD, 3.05)]
A.wall('brick', F, ER0, ER1, 0, EH, eh, reveal=0.12, d=-DR)
A.window(F, 11.65, 12.65, 0.9, 3.0, -DR - 0.12, rails=[1.6], lit=True)
A.window(F, 14.45, 15.95, YD, 3.05, -DR - 0.12, mullions_u=[15.2], rails=[2.45], fw=0.08, mw=0.07, lit=True)
for u in (15.05, 15.35):                                   # door pulls
    A.box('alu', F, u - 0.015, u + 0.015, 1.0, 1.9, -DR - 0.07, -DR - 0.02)
A.box('brick', F, ER0, ER1, EH - 0.001, EH, -DR, 0, 'u')   # recess soffit (under the canopy)
# flat light-grey concrete canopy slab at 3.3-3.6, spanning the recess and projecting 1.5 m
A.box('conc', F, 11.4, 16.2, 3.3, 3.6, -DR, 1.5)
A.box('frame', F, 11.4, 16.2, 3.6, 3.66, 1.42, 1.5, 'ftlr')                 # metal edge flashing
A.box('lamp', F, 14.6, 15.8, 3.28, 3.3, 0.2, 1.0, 'u')                     # downlight
# landing at +0.45 (into the recess) with 2 steps in front; ramp 1:12 along the facade toward W (t 10.4 -> 14.0)
A.box('conc', F, 14.0, 16.3, 0, YD, -DR, 1.5)
A.box('conc', F, 14.0, 16.3, 0, 0.30, 1.5, 1.85, 'ftlr')
A.box('conc', F, 14.0, 16.3, 0, 0.15, 1.85, 2.2, 'ftlr')
RT0, RT1, RY0 = 10.4, 14.0, 0.15
P = F.P
A.face('conc', [P(RT0, RY0, 0.02), P(RT1, YD, 0.02), P(RT1, YD, 1.5), P(RT0, RY0, 1.5)], Vector((0, 0, 1)))
A.face('conc', [P(RT0, 0, 1.5), P(RT1, 0, 1.5), P(RT1, YD, 1.5), P(RT0, RY0, 1.5)], F.n)
A.face('conc', [P(RT0, 0, 0.02), P(RT0, 0, 1.5), P(RT0, RY0, 1.5), P(RT0, RY0, 0.02)], -F.t)
ry = lambda t: RY0 + (YD - RY0) * min(1, max(0, (t - RT0) / (RT1 - RT0)))
t = RT0 + 0.1
while t <= RT1 + 0.3:                                    # pipe rail posts on the ramp's outer edge
    A.box('frame', F, t - 0.025, t + 0.025, ry(t), ry(t) + 0.95, 1.4, 1.45, 'fblr')
    t += 1.2
for (t0, t1) in [(RT0, RT1)]:                            # sloped top rail + mid rail
    for h in (0.92, 0.5):
        q = [P(t0, ry(t0) + h, 1.4), P(t1, ry(t1) + h, 1.4), P(t1, ry(t1) + h + 0.045, 1.4), P(t0, ry(t0) + h + 0.045, 1.4)]
        A.face('frame', q, -F.n); A.face('frame', [x + F.n * 0.05 for x in q], F.n)
        A.face('frame', [q[3], q[2], q[2] + F.n * 0.05, q[3] + F.n * 0.05], Vector((0, 0, 1)))
A.box('frame', F, RT1, 14.3, YD + 0.92, YD + 0.965, 1.4, 1.45)

# ---- parapet: inner faces, aluminium coping, roof membrane ----
for Fp in (FNW, FSW, FSE):
    A.quad('brick', Fp, 0, Fp.L, ROOF, Y1, -T, facing=-1)
    A.box('alu', Fp, -0.03, Fp.L + 0.03, Y1, Y1 + 0.1, -T - 0.03, 0.06, 'ftu')
# party-wall side: the Snell Engineering wall rises above; close the parapet top there
FNE = Fr(E, N)
A.quad('brick', FNE, 0, FNE.L, ROOF, Y1, -T, facing=-1)
A.slab('roof', [tuple(G(p))[:2] for p in (N, E, S, W)], ROOF)

# ---- penthouse (BPDA 21.5-22 m, red metal cladding), local frame u along NW from N, v inward ----
Lnw = math.hypot(W[0] - N[0], W[1] - N[1])
uu = ((W[0] - N[0]) / Lnw, (W[1] - N[1]) / Lnw)
vv = (-uu[1], uu[0])
if (-12.8 - N[0]) * vv[0] + (193.5 - N[1]) * vv[1] < 0: vv = (-vv[0], -vv[1])
PP = lambda a, b: (N[0] + uu[0] * a + vv[0] * b, N[1] + uu[1] * a + vv[1] * b)
rect = lambda a0, a1, b0, b1: [PP(a0, b0), PP(a1, b0), PP(a1, b1), PP(a0, b1)]
PH = 21.7
ph = fkit.frames(rect(7, 33, 3, 24), ROOF)
for Fp in ph:
    H = PH - ROOF
    is_nw = abs(Fp.n.dot(FNW.n) - 1) < 1e-3
    louv = [(2 + k * 3.6, 2 + k * 3.6 + 1.3, 0.6, 1.2) for k in range(7)] if is_nw else []
    A.wall('red', Fp, 0, Fp.L, 0, H, louv, reveal=0.08)
    for (a, b, c, e) in louv:
        A.quad('mech', Fp, a, b, c, e, -0.08)
        for k in range(4):
            y = c + 0.07 + k * 0.14
            A.box('mech', Fp, a, b, y, y + 0.03, -0.08, -0.01, 'ft')
    for y in (1.45, 2.75, 3.55):                       # horizontal panel joints (Commons: banded metal panels)
        A.box('red', Fp, -0.01, Fp.L + 0.01, y, y + 0.04, 0, 0.02, 'ftu')
    k = 1
    while k * 3.0 < Fp.L - 0.5:                         # vertical panel joints
        A.box('red', Fp, k * 3.0, k * 3.0 + 0.04, 0, H - 0.1, 0, 0.015, 'flr'); k += 1
    A.box('red', Fp, -0.04, Fp.L + 0.04, H - 0.1, H + 0.08, -0.35, 0.04, 'ftu')   # coping
    A.quad('red', Fp, 0, Fp.L, H - 0.3, H, -0.3, facing=-1)
A.slab('roofd', [tuple(G(p))[:2] for p in rect(7, 33, 3, 24)][::-1], PH - 0.3)
A.prism('roofd', [tuple(G(p))[:2] for p in rect(33, 35.5, 8, 16)], ROOF, PH, side_key='red')
A.prism('mech', [tuple(G(p))[:2] for p in rect(26, 31, 5, 16)], PH - 0.3, 24.2)        # tall mechanical box (BPDA 24.2)
for b in (7, 13, 21):                                                                   # rooftop units at the N end
    A.prism('mech', [tuple(G(p))[:2] for p in rect(2.4, 4.8, b - 1.2, b + 1.2)], ROOF, ROOF + 1.8)
for (a, b) in [(12, 8), (17, 8), (12, 19), (17, 19), (22, 19)]:                         # exhaust fans on the penthouse
    p = G(PP(a, b)); A.cyl('mech', p.x, p.y, 0.55, PH - 0.3, PH + 0.6, 12)

# antenna mast with a diagonal strut near the W end of the roof (Commons photo, projected with the solved pose)
mb, ms = G(PP(36, 6)), G(PP(39.2, 6))
A.cyl('mech', mb.x, mb.y, 0.07, ROOF, 26.8, 8)
A.beam('mech', (mb.x, mb.y, 25.8), (ms.x, ms.y, 23.0), 0.04)
A.beam('mech', (ms.x, ms.y, ROOF), (ms.x, ms.y, 23.0), 0.04)

n, tris = A.write(coll, SLUG)
fkit.save(OUT)
