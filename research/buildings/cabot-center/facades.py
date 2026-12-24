# Cabot Physical Education Center (400 Huntington Ave, 1954) - facade geometry, headless Blender.
# usage (repo root): blender -b --python research/buildings/cabot-center/facades.py
#   -> assets/blender/westvillage/cabot-center.blend   (then tools/blender/blend2glb.py -> assets/glb/westvillage/cabot-center.glb)
# Spec + measurements: research/buildings/cabot-center/spec.md. Every element is geometry; the only colour data are
# per-face vertex colours on the printed athletics wrap (a mosaic of flat tiles, no image).
import bpy, sys, os, math, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bkit
from bkit import Acc, Fr, mat, prism, ring, wbox, cyl, offset, G
from mathutils import Vector

SLUG = 'cabot-center'
OUT = 'assets/blender/westvillage/cabot-center.blend'
random.seed(1954)
bkit.reset_scene(SLUG)

# ------------------------------------------------------------------ materials (one draw call each)
M = dict(
    block=mat('block_cream', '#d8d2c3', 0.88),                 # pale cream concrete block base (Huntington)
    paint=mat('masonry_white_painted', '#e4e2dc', 0.9),        # Forsyth base, SE wall, annex
    sill=mat('precast_sill', '#cfc9bb', 0.8),                  # sill ledges, copings, joint band
    glass=mat('glassLit_cabot_hall', '#435d74', 0.12, 0.2,
              night={'day': ['#a7bed2', 0.42], 'night': ['#ffd49a', 1.1]}),
    steel=mat('steel_bronze', '#7d6c58', 0.55, 0.35),          # curtain-wall columns, mullions, transoms, door frames
    fascia=mat('metal_fascia_grey', '#55595c', 0.6, 0.3),      # roof edge, gable infill, annex roof, roof vents
    roof=mat('roof_membrane_white', '#d9d9d5', 0.92),
    wrap=mat('wrap_graphic', '#ffffff', 0.7),                  # printed wraps (vertex colours)
    gl2=mat('glass_cabot_annex', '#2f3a44', 0.15, 0.25),       # annex ribbon windows / door glass (dims at night)
    timber=mat('timber_lattice_brown', '#5e4634', 0.8),        # Forsyth clerestory lattice (dark-brown timber, f0_0)
    dark=mat('glass_cabot_clerestory', '#2a2826', 0.3, 0.1,   # dark interior seen through the lattice
             night={'day': ['#000000', 0.0], 'night': ['#ffd49a', 0.6]}),
    lamp=mat('lamp_cabot', '#fff1d0', 0.4, night={'day': ['#ffe2a8', 0.05], 'night': ['#ffe2a8', 2.2]}),
)
A = Acc()

# ------------------------------------------------------------------ measured constants (spec.md)
EAVE, RIDGE, ANNEX_H = 11.4, 12.9, 7.8
MOD, ROWS = 1.93, 5
N, W, E, S = (-38.2, -9.1), (-88.4, 19.5), (-12.33, 36.63), (-63.37, 63.65)
HALL = [N, W, S, E]
A_NW, A_N, A_E, A_S = (-18.4, 25.9), (-2.3, 16.7), (4.1, 28.1), (-62.1, 65.9)
ANNEXP = [A_NW, (-11.7, 22.0), A_N, A_E, A_S, S, E]


def curtain(F, u0, u1, y0, y1, ledge=True):
    """bronze steel curtain wall: glass 0.12 behind the frame face, a heavy column every 2nd module (0.22 x 0.30),
    slim mullions between (0.10 x 0.18), transoms every pane row (0.09 high), sill ledge below."""
    gd = -0.12
    F.quad(M['glass'], u0, u1, y0, y1, gd)
    n = max(1, round((u1 - u0) / MOD)); du = (u1 - u0) / n
    for k in range(n + 1):
        u = u0 + k * du
        heavy = (k % 2 == 0)
        w = 0.11 if heavy else 0.05
        F.box(M['steel'], max(u0, u - w), min(u1, u + w), y0, y1, gd, 0.18 if heavy else 0.06, 'flr')
    dy = (y1 - y0) / ROWS
    for r in range(ROWS + 1):
        y = y0 + r * dy
        F.box(M['steel'], u0, u1, max(y0, y - 0.045), min(y1, y + 0.045), gd, 0.02, 'udf')
    # a few slim intermediate verticals inside panes (f5_3)
    for k in range(n):
        for r in range(ROWS):
            if random.random() < 0.15 and y0 + (r + 1) * dy <= 8.5:   # zone A/B only (detail by height)
                u = u0 + (k + 0.5) * du
                F.box(M['steel'], u - 0.025, u + 0.025, y0 + r * dy, y0 + (r + 1) * dy, gd, gd + 0.05, 'flr')
    if ledge:
        F.box(M['sill'], u0, u1, y0 - 0.16, y0, gd, 0.22, 'udflr')


def lattice(F, u0, u1, y0, y1, ledge=True):
    """Forsyth (SW) clerestory: dark-brown timber lattice in front of a dark interior (photos f0_0 Cabot / Barletta,
    f6_2): heavy posts every 1.93 m (0.16 x 0.30), light posts between (0.08 x 0.18), rails at 5 rows (0.12),
    X braces in every 3rd module of the lowest row. Interior plane 0.25 m behind."""
    gd = -0.25
    F.quad(M['dark'], u0, u1, y0, y1, gd)
    n = max(1, round((u1 - u0) / MOD)); du = (u1 - u0) / n
    for k in range(2 * n + 1):
        u = u0 + k * du / 2
        heavy = k % 2 == 0
        w = 0.08 if heavy else 0.04
        F.box(M['timber'], max(u0, u - w), min(u1, u + w), y0, y1, gd, 0.05 if heavy else -0.07, 'flr')
    dy = (y1 - y0) / ROWS
    for r in range(ROWS + 1):
        y = y0 + r * dy
        F.box(M['timber'], u0, u1, max(y0, y - 0.06), min(y1, y + 0.06), gd, -0.02, 'udf')
    P = F.P
    for k in range(0, n, 3):                     # X braces, lowest row
        ua, ub = u0 + k * du + 0.08, u0 + (k + 1) * du - 0.08; ya, yb = y0 + 0.06, y0 + dy - 0.06
        for (a, b) in [((ua, ya), (ub, yb)), ((ua, yb), (ub, ya))]:
            A.face(M['timber'], [P(a[0] - 0.05, a[1], -0.06), P(b[0] - 0.05, b[1], -0.06), P(b[0] + 0.05, b[1], -0.06), P(a[0] + 0.05, a[1], -0.06)], F.n)
    if ledge:
        F.box(M['sill'], u0, u1, y0 - 0.16, y0, gd, 0.12, 'udflr')


# ================================================================== HALL FACADES
# NW - Huntington Ave (a = N, b = W): cream block base 0-4.8 with the photo-collage wrap 0-3.3, glazing 4.8-eave
fNW = Fr(A, N, W)
fNW.quad(M['block'], 0, fNW.len, 0, 4.64)
curtain(fNW, 0, fNW.len, 4.8, EAVE)
# wrap: 3 mm vinyl on the block, 0.6 m in from each corner: a mosaic of photo-like tiles (muted blue/white/grey, few reds)
PAL = ['#5b6f8a', '#7f93ab', '#3f5470', '#d9dbdc', '#eeeeec', '#9aa1a8', '#6b6f73', '#2e3640', '#b8c3cf', '#c9cdd1']
u = 0.6
while u < fNW.len - 0.6:
    w = min(random.uniform(0.35, 1.3), fNW.len - 0.6 - u)
    y = 0.05
    while y < 3.3 - 0.01:
        h = min(random.uniform(0.3, 1.1), 3.3 - y)
        c = '#a3313b' if random.random() < 0.08 else random.choice(PAL)
        fNW.quad(M['wrap'], u, u + w, y, y + h, 0.012, col=c)
        y += h
    u += w

# NE - quad side (a = E, b = N): annex covers u 0..12.33 below 7.8; base 0-3.3; terrazzo panel + EXPERIENCE at the N corner
fNE = Fr(A, E, N)
uAn = (G(A_NW) - G(E)).length
fNE.quad(M['block'], uAn, fNE.len, 0, 3.14)
curtain(fNE, uAn, fNE.len, 3.3, EAVE)
curtain(fNE, 0, uAn, ANNEX_H + 0.12, EAVE, ledge=False)
# speckled dark granite / terrazzo wrap 12.8 x 3.0 m (flat-tile speckle: 3 tones) + red EXPERIENCE panel 5.1 m
t0 = fNE.len - 13.0
for i in range(26):
    for j in range(6):
        light = i >= 18          # the corner part reads as light speckled granite (f3_0)
        c = random.choice(['#8a8a88', '#7c7d7c', '#959593', '#838482'] if light else ['#4a4a4a', '#444546', '#525252', '#3c3c3d'])
        fNE.quad(M['wrap'], t0 + i * 0.492, t0 + (i + 1) * 0.492, 0.2 + j * 0.5, 0.2 + (j + 1) * 0.5, 0.015, col=c)
fNE.box(M['wrap'], t0 + 0.2, t0 + 8.6, 0.25, 3.2, 0.015, 0.025, 'f')   # dark swoosh band (graphic)
A.c[M['wrap']][-1] = '#1c1c1e'
fNE.box(M['wrap'], t0 + 8.45 - 2.55, t0 + 8.45 + 2.55, 3.2 - 0.75 - 0.78, 3.2 - 0.75, 0.025, 0.07, 'flrud')
for k in range(5): A.c[M['wrap']][-1 - k] = '#d23a2f'
# EXPERIENCE: 10 letters as thin raised white-outlined strokes (outline frame of each glyph cell; not legible at game scale)
for k in range(10):
    lu = t0 + 8.45 - 2.3 + k * 0.47; ya, yb = 3.2 - 0.75 - 0.64, 3.2 - 0.75 - 0.14
    for (a, b, c_, d_) in [(lu, lu + 0.05, ya, yb), (lu, lu + 0.32, yb - 0.05, yb), (lu, lu + 0.32, ya, ya + 0.05), (lu, lu + 0.26, (ya + yb) / 2 - 0.025, (ya + yb) / 2 + 0.025)]:
        fNE.quad(M['wrap'], a, b, c_, d_, 0.072, col='#f6e3df')
# "powered by Northeastern" small white line under the sign
fNE.quad(M['wrap'], t0 + 8.45 - 2.45, t0 + 8.45 - 0.6, 3.2 - 0.75 - 0.78 - 0.32, 3.2 - 0.75 - 0.78 - 0.2, 0.02, col='#d8d8d8')

# SW - Forsyth St (a = W, b = S): white-painted base 0-3.6, glazing 3.6-eave; Barletta's 4.9 m block abuts from u 26.8
fSW = Fr(A, W, S)
uBar = (G((-75.2, 42.8)) - G(W)).length
fSW.quad(M['paint'], 0, uBar, 0, 3.46)
lattice(fSW, 0, uBar, 3.6, EAVE)
fSW.quad(M['paint'], uBar, fSW.len, 4.9, 5.0)
lattice(fSW, uBar, fSW.len, 5.0, EAVE, ledge=False)
# three white generator enclosures on the Forsyth side (f0_0): one in front of Cabot, two in front of Barletta's block
rotSW = math.atan2(fSW.t.y, fSW.t.x)


def generator(F, u, d):
    F.box(M['paint'], u - 1.1, u + 1.1, 0.15, 2.5, d - 0.8, d + 0.8, 'udbflr')
    F.box(M['fascia'], u - 0.8, u + 0.8, 1.9, 2.3, d + 0.8, d + 0.82, 'f')     # louvre strip
    F.box(M['fascia'], u - 1.05, u + 1.05, 0.0, 0.15, d - 0.75, d + 0.75, 'flr')   # skid
fBF = Fr(A, (-88.4, 49.9), (-77.2, 71.3))     # Barletta front block line (az 242)
# generator A: re-placed in round 2 from the solved f0_0 pose (front face 92 x 94 px at 12.5 m): just north-west of
# the front block's NW corner, not 7 m up Cabot's base as in round 1
generator(fBF, -1.4, 3.2)
for s in (3.0, 6.0): generator(fBF, s, 2.6)

# steel corner posts close the glass corners (0.12 m glass recess on both faces)
rotH = math.atan2(fNW.t.y, fNW.t.x)
for (c, y0) in [(N, 3.3), (W, 3.6), (S, 5.0), (E, ANNEX_H)]:
    wbox(A, M['steel'], c[0], c[1], 0.36, 0.36, y0, EAVE - 0.02, rot=rotH, faces='bflr')

# SE - above the annex strip (faces Barletta 2-3 m away; no photo -> white-painted like the rear walls)
fSE = Fr(A, S, E)
fSE.quad(M['paint'], 0, fSE.len, ANNEX_H, EAVE)

# ================================================================== HALL ROOF: low gable, ridge parallel to Huntington
O = offset(HALL, 0.6)
near = lambda p: min(O, key=lambda q: (q[0] - p[0]) ** 2 + (q[1] - p[1]) ** 2)
No, Wo, Eo, So = near(N), near(W), near(E), near(S)
mid = lambda a, b: ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)
RNE, RSW = mid(No, Eo), mid(Wo, So)
V = lambda p, y: G(p) + Vector((0, 0, y))
up = Vector((0, 0, 1))
A.face(M['roof'], [V(No, EAVE), V(Wo, EAVE), V(RSW, RIDGE), V(RNE, RIDGE)], up)
A.face(M['roof'], [V(RNE, RIDGE), V(RSW, RIDGE), V(So, EAVE), V(Eo, EAVE)], up)
# soffit (underside of the 0.6 m overhang): pale, between the wall line and the fascia
for (p, q, po, qo) in [(N, W, No, Wo), (W, S, Wo, So), (S, E, So, Eo), (E, N, Eo, No)]:
    A.face(M['sill'], [V(p, EAVE - 0.02), V(q, EAVE - 0.02), V(qo, EAVE - 0.02), V(po, EAVE - 0.02)], -up)
# gable infill triangles in the NE and SW wall planes (dark metal)
cen = sum((G(p) for p in HALL), Vector()) / 4
for (a, b) in [(E, N), (W, S)]:
    m_ = mid(a, b)
    tri = [V(a, EAVE), V(b, EAVE), V(m_, RIDGE - 0.05)]
    A.face(M['fascia'], tri, (sum(tri, Vector()) / 3 - cen) * Vector((1, 1, 0)))
# fascia band 0.48 m along the roof edge, following the gable slope (front face + bottom lip)
rg = [(No, EAVE), (RNE, RIDGE), (Eo, EAVE), (So, EAVE), (RSW, RIDGE), (Wo, EAVE)]
for i in range(len(rg)):
    (p, yp), (q, yq) = rg[i], rg[(i + 1) % len(rg)]
    pts = [V(p, yp - 0.4), V(q, yq - 0.4), V(q, yq + 0.08), V(p, yp + 0.08)]
    mm = (G(p) + G(q)) / 2
    A.face(M['fascia'], pts, (mm - cen) * Vector((1, 1, 0)))
    # inner face of the fascia (seen from below at the corners)
    A.face(M['fascia'], [V(p, yp - 0.4), V(q, yq - 0.4), V(q, yq - 0.02), V(p, yp - 0.02)], -(mm - cen) * Vector((1, 1, 0)))
# roof vents (two round domes in the BPDA ortho)
nNW = -Vector((fNW.n.x, -fNW.n.y, 0))   # inward, game (x, z)


def roofY(x, z):
    d = (x - N[0]) * nNW.x + (z - N[1]) * nNW.y; D = 52.0
    return EAVE + (RIDGE - EAVE) * (1 - abs(d - D / 2) / (D / 2))
for (x, z) in [(-43.3, 13.1), (-66.1, 26.1)]:
    y = roofY(x, z) - 0.15
    cyl(A, M['fascia'], x, z, 0.95, y, y + 0.55, 10)
    cyl(A, M['fascia'], x, z, 0.75, y + 0.55, y + 0.75, 10)

# ================================================================== ANNEX (7.8 m, white-painted masonry)
# north face (towards the quad), a = A_N, b = A_NW: ground window ribbon + glass double door at the west end
F = Fr(A, A_N, A_NW); L = F.len
r0, r1, h1, REC = 9.5, L - 0.6, 2.7, 0.18
F.wall(M['paint'], 0, L, 0, ANNEX_H, holes=[(r0, r1, 0.0, h1)], reveal=M['paint'], rdepth=REC)
dr0, dr1 = 14.75, 16.65          # door centred u 15.7 = the interior's 'Quad Annex Entrance' trigger (-16.0, 21.8)
mull = [dr0, dr0 + 0.95, dr1] + [dr1 + (r1 - dr1) * (k + 1) / 4 for k in range(3)] + [r0 + (dr0 - r0) * (k + 1) / 3 for k in range(2)]
F.window(r0, r1, 0.0, h1, REC, M['steel'], M['gl2'], vpos=sorted(mull), hpos=[0.45, 2.25], fw=0.07, mw=0.07, fd=0.07)
for u in (dr0 + 0.85, dr0 + 1.05):         # door pulls
    F.box(M['steel'], u - 0.02, u + 0.02, 0.9, 1.9, -REC + 0.07, -REC + 0.12, 'flr')
F.box(M['sill'], 0, L, 3.0, 3.12, 0, 0.04, 'udf')                  # horizontal joint band (f3_0)
F.box(M['lamp'], 15.7 - 0.18, 15.7 + 0.18, h1 + 0.15, h1 + 0.21, 0, 0.2, 'udflr')
F.box(M['fascia'], 15.7 - 0.2, 15.7 + 0.2, h1 + 0.21, h1 + 0.3, 0, 0.22, 'uflr')
# east face (a = A_E, b = A_N): plain (only seen obliquely through trees)
F2 = Fr(A, A_E, A_N)
F2.quad(M['paint'], 0, F2.len, 0, ANNEX_H)
# coping all round the annex + dark roof + small units (aerials)
ring(A, M['sill'], ANNEXP, ANNEX_H, ANNEX_H + 0.12, out=0.05, inn=0.30)
prism(A, M['fascia'], ANNEXP, ANNEX_H - 0.2, ANNEX_H + 0.02, sides=False)
for (x, z, w, d, h) in [(-6.0, 25.5, 2.2, 1.6, 1.1), (-1.5, 28.0, 1.2, 1.2, 0.8), (-11.0, 31.0, 1.4, 1.0, 0.7), (-30.0, 51.5, 1.2, 0.9, 0.6)]:
    wbox(A, M['fascia'], x, z, w, d, ANNEX_H, ANNEX_H + h, rot=math.radians(29.7), faces='ubflr')

bkit.bake(A, SLUG, 'cabot_export')
bkit.save(OUT)
