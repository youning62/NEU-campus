"""Curry Student Center (Northeastern, 1964/65 Ell Student Center + west glass addition) -> Blender model.

usage: blender -b --python research/buildings/curry-student-center/build_blend.py
       (writes assets/blender/core/curry-student-center.blend; export with tools/blender/blend2glb.py)

Facade-fix pass 2026-12-21 (team curry-facade). Sources: see spec.md; the south (rail-side / rear-quad) facade is new,
from the owner's dusk photo curryrear1 (taken from the Columbus footbridge) + owner 360 cur5 (SE corner):
  * ground floor = recessed, lit arcade behind a row of square concrete columns (9 bays, uplit at the base)
  * 2nd floor   = recessed ribbon of lit windows behind a solid concrete balcony parapet band
  * floors 3-5  = light grey brick upper block flush with the columns, vertical window strips in pairs (3 lights stacked,
                  dark spandrels), stepped top = central high box (BPDA 20.5-21.0) set back behind the 17.3 m parapet
  * the arcade + balcony wrap one bay round the SE corner onto the east face (cur5)
Everything else (west glass addition, NW canopy entrance in the sunken forecourt, court under the cantilever, east face,
loading annex, roofs) is the accepted round-2 design of curry-student-center.js, now built here.

Game coords: x east, y up, z south. Blender: (x, -z, y). Local building frame (u, v): u along the south facade from the
SW corner (127.4, 113.5) toward ENE, v northward.  Materials (= draw calls): 8.
"""
import bpy, math, os

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.dirname(os.path.dirname(os.path.dirname(HERE)))
OUTBLEND = os.path.join(REPO, 'assets/blender/core/curry-student-center.blend')
TEX = os.path.join(HERE, 'tex')

O, TU, NV = (127.4, 113.5), (0.8813619, -0.47244174), (-0.47244174, -0.8813619)
def W(u, v): return (O[0] + TU[0] * u + NV[0] * v, O[1] + TU[1] * u + NV[1] * v)
def vN(u): return 57.4 + (u - 2.3) * 0.7 / 46.6

G = 0.15            # threshold / arcade floor
YB = -3.0           # walls run below grade (sunken ring -1.44, forecourt -2.29, curry-east lane)
TOP, ROOF = 17.3, 16.7
HI = 21.0
PAV, DECK = 8.4, 7.4
PIT = 0.85 + 1.44   # Curry west forecourt depth below grade (ring team): canopy door group sits this much lower
# south arcade section
ARC_D, ARC_TOP = 3.0, 4.0           # arcade depth (v) / soffit
BAL_D, BAL_FL, BAL_TOP = 1.5, 4.4, 5.4   # balcony recess (v), balcony floor, parapet band top
UPB = 7.8                            # upper block soffit
FLOORS_UP = [(8.5, 10.4), (11.7, 13.6), (14.9, 16.3)]   # window lights per upper floor
NB = 9                               # arcade bays on the south face
COLS = [0.35 + k * (49.7 / NB) for k in range(NB + 1)]
EW = 5.6                             # SE corner wrap (east face, v 0..EW)

WALL, CONC, GL, GLT, DARK, ALU, RED, LAMP = ('curry_brick', 'curry_concrete', 'glassLit_curry', 'glassLit_curry_tint',
                                              'curry_dark', 'curry_alu', 'curry_red', 'lamp_curry')
TEXM = {WALL: (3.2, 3.2), CONC: (2.0, 2.0)}

class Buf:
    def __init__(self): self.v, self.f, self.uv = [], [], []
B = {k: Buf() for k in (WALL, CONC, GL, GLT, DARK, ALU, RED, LAMP)}

def sub(a, b): return (a[0] - b[0], a[1] - b[1], a[2] - b[2])
def cross(a, b): return (a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0])
def norm(a):
    L = math.sqrt(sum(c * c for c in a)) or 1e-9
    return tuple(c / L for c in a)

def face(mat, pts):
    """polygon (game xyz); UVs: world-planar, metres / texture size"""
    b = B[mat]; sx, sy = TEXM.get(mat, (1.0, 1.0))
    n = (0.0, 0.0, 0.0)
    for i in range(len(pts)):
        p, q = pts[i], pts[(i + 1) % len(pts)]
        n = (n[0] + (p[1] - q[1]) * (p[2] + q[2]), n[1] + (p[2] - q[2]) * (p[0] + q[0]), n[2] + (p[0] - q[0]) * (p[1] + q[1]))
    n = norm(n)
    uvs = []
    if abs(n[1]) > 0.7:
        uvs = [(p[0] / sx, -p[2] / sy) for p in pts]
    else:
        t = norm((-n[2], 0.0, n[0]))
        uvs = [((p[0] * t[0] + p[2] * t[2]) / sx, p[1] / sy) for p in pts]
    i0 = len(b.v)
    b.v.extend(pts); b.f.append(list(range(i0, i0 + len(pts)))); b.uv.append(uvs)

class Fr:
    """vertical facade frame: from a (x,z) along t; n = outward normal; P(s, y, d) (d > 0 = outward)"""
    def __init__(self, a, t, n):
        self.a, self.t, self.n = a, t, n
    def P(self, s, y, d=0.0):
        return (self.a[0] + self.t[0] * s + self.n[0] * d, y, self.a[1] + self.t[1] * s + self.n[1] * d)

def edge(a, b, inside):
    L = math.dist(a, b); t = ((b[0] - a[0]) / L, (b[1] - a[1]) / L)
    n = (t[1], -t[0]); m = ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)
    if (inside[0] - m[0]) * n[0] + (inside[1] - m[1]) * n[1] > 0: n = (-n[0], -n[1])
    return Fr(a, t, n), L

FS = Fr(W(0, 0), TU, (-NV[0], -NV[1]))      # south face: s = u, d = -v
FE = Fr(W(50.4, 0), (NV[0], NV[1]), TU)     # east face:  s = v, d = u - 50.4
FW = Fr(W(0, 0), (NV[0], NV[1]), (-TU[0], -TU[1]))   # west face (u = 0): s = v, d = -u

def rect(mat, F, s0, s1, y0, y1, d):
    face(mat, [F.P(s0, y0, d), F.P(s1, y0, d), F.P(s1, y1, d), F.P(s0, y1, d)])

def hrect(mat, F, s0, s1, d0, d1, y):
    face(mat, [F.P(s0, y, d0), F.P(s1, y, d0), F.P(s1, y, d1), F.P(s0, y, d1)])

def box(mat, F, s0, s1, y0, y1, d0, d1, bottom=True, top=True, ends=True):
    rect(mat, F, s0, s1, y0, y1, d1); rect(mat, F, s0, s1, y0, y1, d0)
    if top: hrect(mat, F, s0, s1, d0, d1, y1)
    if bottom: hrect(mat, F, s0, s1, d0, d1, y0)
    if ends:
        face(mat, [F.P(s0, y0, d0), F.P(s0, y0, d1), F.P(s0, y1, d1), F.P(s0, y1, d0)])
        face(mat, [F.P(s1, y0, d0), F.P(s1, y0, d1), F.P(s1, y1, d1), F.P(s1, y1, d0)])

def lbox(mat, u0, u1, v0, v1, y0, y1, **k):
    box(mat, FS, u0, u1, y0, y1, -v1, -v0, **k)

def cyl(mat, x, z, r, y0, y1, n=16):
    pts = [(x + r * math.cos(2 * math.pi * i / n), z + r * math.sin(2 * math.pi * i / n)) for i in range(n)]
    for i in range(n):
        a, b = pts[i], pts[(i + 1) % n]
        face(mat, [(a[0], y0, a[1]), (b[0], y0, b[1]), (b[0], y1, b[1]), (a[0], y1, a[1])])
    face(mat, [(p[0], y1, p[1]) for p in pts])

def prism_top(mat, poly, y, down=False):
    pts = [(p[0], y, p[1]) for p in poly]
    face(mat, pts[::-1] if down else pts)

def wall(mat, F, s0, s1, y0, y1, ops=(), d=0.0, reveal=None):
    """wall plane with rectangular openings ops = [(s0, s1, y0, y1, depth)], reveals in `reveal` (default mat)"""
    ss = sorted({s0, s1, *[o[0] for o in ops], *[o[1] for o in ops]})
    ys = sorted({y0, y1, *[o[2] for o in ops], *[o[3] for o in ops]})
    ss = [s for s in ss if s0 <= s <= s1]; ys = [y for y in ys if y0 <= y <= y1]
    for i in range(len(ss) - 1):
        for j in range(len(ys) - 1):
            cs, cy = (ss[i] + ss[i + 1]) / 2, (ys[j] + ys[j + 1]) / 2
            if any(o[0] < cs < o[1] and o[2] < cy < o[3] for o in ops): continue
            rect(mat, F, ss[i], ss[i + 1], ys[j], ys[j + 1], d)
    rm = reveal or mat
    for (a, b, c, e, dep) in ops:
        face(rm, [F.P(a, c, d), F.P(a, c, d - dep), F.P(a, e, d - dep), F.P(a, e, d)])
        face(rm, [F.P(b, c, d), F.P(b, e, d), F.P(b, e, d - dep), F.P(b, c, d - dep)])
        hrect(rm, F, a, b, d - dep, d, c); hrect(rm, F, a, b, d - dep, d, e)

def glazing(F, s0, s1, y0, y1, d, mat=GL, pitch=1.2, rows=(), frame=DARK, fw=0.05):
    """glass plane at depth d with dark mullions every ~pitch and transoms at rows (y values)"""
    rect(mat, F, s0, s1, y0, y1, d)
    n = max(1, round((s1 - s0) / pitch))
    for k in range(n + 1):
        s = s0 + (s1 - s0) * k / n
        box(frame, F, s - fw / 2, s + fw / 2, y0, y1, d, d + 0.04, bottom=False, ends=False)
    for y in (y0, y1, *rows):
        box(frame, F, s0, s1, y - fw / 2, y + fw / 2, d, d + 0.04, ends=False)

def window(mat, F, s0, s1, y0, y1, depth=0.18, d=0.0, panes=None, pitch=0.6, sill=True):
    """punched / strip window in a wall built with `wall(..., ops)`; panes = [(y0, y1, glass|spandrel)]"""
    for (a, b, kind) in (panes or [(y0, y1, GL)]):
        if kind == 'sp': rect(DARK, F, s0, s1, a, b, d - depth)
        else: glazing(F, s0, s1, a, b, d - depth, mat=kind, pitch=pitch, fw=0.045)
    if sill: box(CONC, F, s0 - 0.03, s1 + 0.03, y0 - 0.08, y0, d - 0.02, d + 0.05)

def text(mat, F, s_mid, y_mid, d, body, h, bold=False):
    """flat-extruded letters (Blender's built-in font) centred at (s_mid, y_mid) on face F, reading for a viewer
    outside; cap height ~h"""
    cu = bpy.data.curves.new('txt', 'FONT'); cu.body = body; cu.size = h / 0.72; cu.extrude = 0.012
    cu.align_x = 'CENTER'; cu.align_y = 'CENTER'
    if bold: cu.offset = 0.012
    ob = bpy.data.objects.new('txt', cu); bpy.context.scene.collection.objects.link(ob)
    dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(ob.evaluated_get(dg))
    r = (F.n[1], -F.n[0])          # viewer's right when looking at the face (along -n)
    def P(v):
        s = v.co.x; yy = v.co.y; dd = v.co.z
        return (F.a[0] + F.t[0] * s_mid + F.n[0] * (d + dd) + r[0] * s,
                y_mid + yy,
                F.a[1] + F.t[1] * s_mid + F.n[1] * (d + dd) + r[1] * s)
    for p in me.polygons:
        face(mat, [P(me.vertices[i]) for i in p.vertices])
    bpy.data.objects.remove(ob); bpy.data.curves.remove(cu); bpy.data.meshes.remove(me)

def strip3(F, s, w=1.0, d=0.0):
    """south / east upper-block strip: three stacked lights, dark spandrels between (one 0.2 m deep recess)"""
    y0, y1 = FLOORS_UP[0][0], FLOORS_UP[-1][1]
    panes = []
    for i, (a, b) in enumerate(FLOORS_UP):
        panes.append((a, b, GL))
        if i + 1 < len(FLOORS_UP): panes.append((b, FLOORS_UP[i + 1][0], 'sp'))
    window(GL, F, s - w / 2, s + w / 2, y0, y1, depth=0.22, d=d, panes=panes, pitch=0.5)
    return (s - w / 2, s + w / 2, y0, y1, 0.22)

# =====================================================================================================================
# 1. SOUTH FACE (rear quad / rail side): arcade, balcony band, upper block
# =====================================================================================================================
# upper block face (v = 0), floors 3-5
ops = []
strip_s = []
for k in range(NB):
    c = (COLS[k] + COLS[k + 1]) / 2
    for o in (-1.05, 1.05): strip_s.append(c + o)
for s in strip_s: ops.append((s - 0.5, s + 0.5, FLOORS_UP[0][0], FLOORS_UP[-1][1], 0.22))
wall(WALL, FS, 0, 50.4, UPB, TOP, ops)
for s in strip_s: strip3(FS, s)
# soffit of the upper block over the balcony (v 0..BAL_D) + its fascia edge
lbox(CONC, 0, 50.4, 0, BAL_D, UPB - 0.35, UPB, top=False)
# balcony (2nd floor): recessed wall at v = BAL_D with a continuous ribbon of lit windows
F2 = Fr(W(0, BAL_D), TU, FS.n)
rib = [(0.6, 48.9 - 0.3, BAL_FL + 0.55, UPB - 0.45, 0.12)]
wall(WALL, F2, 0, 48.9, BAL_FL, UPB - 0.35, rib, reveal=CONC)
glazing(F2, rib[0][0], rib[0][1], rib[0][2], rib[0][3], -0.12, pitch=1.4)
hrect(CONC, FS, 0, 50.4, -BAL_D, 0, BAL_FL)               # balcony floor
# parapet band (solid concrete, flush with the columns) along the south face + its west return
box(CONC, FS, 0, 50.4, ARC_TOP, BAL_TOP, -0.35, 0.0)
lbox(CONC, 0, 0.35, 0.35, BAL_D, ARC_TOP, BAL_TOP)
# arcade soffit (ceiling at ARC_TOP) and slab edge between ARC_TOP and the balcony floor
hrect(CONC, FS, 0, 50.4, -ARC_D, 0, ARC_TOP)
# arcade floor (granite pavers) + slab edge down to the sunken walk
hrect(CONC, FS, 0, 50.4, -ARC_D, 0, G)
rect(CONC, FS, 0, 50.4, YB, G, 0.0)
# arcade back wall (v = ARC_D): lit storefront glazing per bay, brick piers on the column lines, S door (u 25.4)
FA = Fr(W(0, ARC_D), TU, FS.n)
SDOOR = 25.4
bay_ops = []
for k in range(NB):
    a, b = COLS[k] + 0.35, COLS[k + 1] - 0.35
    if k == NB - 1: b = 47.4 - 0.25
    bay_ops.append((a, b, G, 3.5, 0.1))
wall(WALL, FA, 0.0, 47.4, G, ARC_TOP, bay_ops, reveal=CONC)
for (a, b, y0, y1, dep) in bay_ops:
    if a < SDOOR < b:
        glazing(FA, a, SDOOR - 1.1, y0, y1, -dep, pitch=1.3, rows=(2.5,))
        glazing(FA, SDOOR + 1.1, b, y0, y1, -dep, pitch=1.3, rows=(2.5,))
        # double glass door + transom in a dark aluminium frame
        glazing(FA, SDOOR - 1.1, SDOOR + 1.1, y0, y1, -dep - 0.05, pitch=1.1, rows=(2.6,), fw=0.09)
        box(DARK, FA, SDOOR - 0.7, SDOOR + 0.7, 1.05, 1.09, -dep - 0.05, -dep + 0.02)
    else:
        glazing(FA, a, b, y0, y1, -dep, pitch=1.3, rows=(2.6,))
# columns (square, light concrete) + uplights at their base, downlights in the soffit
for k, c in enumerate(COLS):
    lbox(CONC, c - 0.35, c + 0.35, 0.0, 0.7, G, ARC_TOP, top=False)
    lbox(LAMP, c - 0.16, c + 0.16, -0.12, 0.0, G, G + 0.1)        # uplight washing the column face
    lbox(LAMP, c - 0.2, c + 0.2, -0.006, 0.0, G + 0.1, 2.6, bottom=False, top=False, ends=False)   # its light wash (night)
for k in range(NB):
    c = (COLS[k] + COLS[k + 1]) / 2
    for o in (-1.4, 1.4):
        lbox(LAMP, c + o - 0.15, c + o + 0.15, 1.35, 1.65, ARC_TOP - 0.03, ARC_TOP - 0.005, top=False)
# low railing on the arcade edge where the sunken walk below is deep (u < 33), not at the S door stoop
def rail_u(u0, u1, v=0.12, y0=G):
    box(DARK, FS, u0, u1, y0 + 0.98, y0 + 1.04, -v - 0.03, -v + 0.03)
    box(DARK, FS, u0, u1, y0 + 0.12, y0 + 0.16, -v - 0.015, -v + 0.015, ends=False)
    n = max(1, round((u1 - u0) / 0.12))
    for i in range(1, n):
        s = u0 + (u1 - u0) * i / n
        box(DARK, FS, s - 0.008, s + 0.008, y0 + 0.16, y0 + 0.98, -v - 0.008, -v + 0.008, bottom=False, top=False)
RAIL_SPANS = []
for k in range(NB):
    a, b = COLS[k] + 0.35, COLS[k + 1] - 0.35
    if a > 33.5: break
    if a < SDOOR < b:
        RAIL_SPANS += [(a, SDOOR - 1.75), (SDOOR + 1.75, b)]
    else:
        RAIL_SPANS.append((a, min(b, 33.5)))
for (a, b) in RAIL_SPANS: rail_u(a, b)

# =====================================================================================================================
# 2. SE CORNER WRAP + EAST FACE (u = 50.4)
# =====================================================================================================================
# upper block on the east face, v 0..46.5: strips on a 2.6 m pitch (same vocabulary as the south)
ops, es = [], []
for k in range(14):
    s = 2.2 + k * 2.6
    if s > 33.5: break
    es.append(s); ops.append((s - 0.5, s + 0.5, FLOORS_UP[0][0], FLOORS_UP[-1][1], 0.22))
wall(WALL, FE, 0, 46.5, UPB, TOP, ops)
for s in es: strip3(FE, s)
# corner wrap: upper block soffit, balcony + parapet band, arcade (v 0..EW)
box(CONC, FE, BAL_D, EW, UPB - 0.35, UPB, -BAL_D, 0.0, top=False, ends=False)
F2e = Fr(W(50.4 - BAL_D, 0), (NV[0], NV[1]), TU)
wall(WALL, F2e, BAL_D, EW, BAL_FL, UPB - 0.35, [(BAL_D + 0.3, EW - 0.3, BAL_FL + 0.55, UPB - 0.45, 0.12)], reveal=CONC)
glazing(F2e, BAL_D + 0.3, EW - 0.3, BAL_FL + 0.55, UPB - 0.45, -0.12, pitch=1.4)
hrect(CONC, FE, BAL_D, EW, -BAL_D, 0, BAL_FL)
box(CONC, FE, 0.35, EW, ARC_TOP, BAL_TOP, -0.35, 0.0)
# return wall of the balcony recess at v = EW (faces south)
Fr5 = Fr(W(50.4 - BAL_D, EW), TU, FS.n)
rect(WALL, Fr5, 0, BAL_D, BAL_FL, UPB - 0.35, 0.0)
# arcade wrap: ceiling, floor, back walls u = 47.4 (v ARC_D..EW) and v = EW (u 47.4..50.4)
hrect(CONC, FE, ARC_D, EW, -ARC_D, 0, ARC_TOP); hrect(CONC, FE, ARC_D, EW, -ARC_D, 0, G)
F47 = Fr(W(47.4, 0), (NV[0], NV[1]), TU)
wall(WALL, F47, ARC_D, EW, G, ARC_TOP, [(ARC_D + 0.3, EW - 0.3, G, 3.5, 0.1)], reveal=CONC)
glazing(F47, ARC_D + 0.3, EW - 0.3, G, 3.5, -0.1, pitch=1.2, rows=(2.6,))
FEw = Fr(W(47.4, EW), TU, FS.n)
rect(WALL, FEw, 0, 3.0, G, ARC_TOP, 0.0)
rect(CONC, FE, 0, EW, YB, G, 0.0)
lbox(CONC, 49.7, 50.4, EW - 0.7, EW, G, ARC_TOP, top=False)   # second column on the east face
lbox(LAMP, 50.4, 50.52, EW - 0.51, EW - 0.19, G, G + 0.1)
for v in (1.5, 4.3): lbox(LAMP, 48.75, 49.05, v - 0.15, v + 0.15, ARC_TOP - 0.03, ARC_TOP - 0.005, top=False)
# east face below the upper block, v EW..46.5: 2nd-floor punched windows, ground-floor windows, service door
ops = []
for s in es:
    if s - 0.5 > EW + 0.3: ops.append((s - 0.5, s + 0.5, 5.0, 7.2, 0.18))
low = [(s - 0.9, s + 0.9, 1.0, 3.3, 0.18) for s in (9.5, 14.7, 19.9, 25.1)]
door_e = (27.0 + 0.6, 28.6 + 0.6, G, G + 2.2, 0.1)
wall(WALL, FE, EW, 46.5, YB, UPB, ops + low + [door_e])
for o in ops: window(GL, FE, o[0], o[1], o[2], o[3], pitch=0.5)
for o in low: window(GL, FE, o[0], o[1], o[2], o[3], pitch=0.9)
rect(DARK, FE, door_e[0], door_e[1], door_e[2], door_e[3], -0.1)
box(CONC, FE, EW, 46.5, UPB - 0.3, UPB, 0.0, 0.06, ends=False)          # floor-line band
# NE return (W(50.4,46.5) -> W(48.9,46.5)) with a steel door
Fne, L = edge(W(50.4, 46.5), W(48.9, 46.5), W(49, 40))
wall(WALL, Fne, 0, L, YB, TOP)
# NE face (u = 48.9, v 46.5..58.1) on the Curry east lane court (cur3): steel door
Fs50, L = edge(W(48.9, 46.5), (143.1, 39.2), W(25, 30))
wall(WALL, Fs50, 0, L, YB, TOP, [(L / 2 - 0.5, L / 2 + 0.5, G, G + 2.2, 0.1)])
rect(DARK, Fs50, L / 2 - 0.5, L / 2 + 0.5, G, G + 2.2, -0.1)

# =====================================================================================================================
# 3. NORTH (party wall with Blackman) + seams above the canopy block
# =====================================================================================================================
Fn, L = edge((143.1, 39.2), W(4.8, vN(4.8)), W(25, 30))
wall(WALL, Fn, 0, L, 0.0, TOP)
F48, L = edge(W(4.8, vN(4.8)), W(4.8, 49), W(25, 30)); wall(WALL, F48, 0, L, 10.0, TOP)
F49, L = edge(W(4.8, 49), W(2.3, 49), W(3.5, 30)); wall(WALL, F49, 0, L, 10.0, TOP)
# main u = 2.3 face, v 46..49: steel service door + louver (photo 2020 / owner photo 2)
Fwc, L = edge(W(2.3, 49), W(2.3, 46), W(10, 47))
sd = 49 - 47.3
wall(WALL, Fwc, 0, L, YB, TOP, [(sd - 0.48, sd + 0.48, G, G + 2.2, 0.08), (sd - 0.45, sd + 0.45, 11.5, 16.4, 0.15)])
rect(DARK, Fwc, sd - 0.48, sd + 0.48, G, G + 2.2, -0.08)
rect(ALU, Fwc, sd - 0.45, sd + 0.45, 11.5, 16.4, -0.15)
for k in range(24): box(ALU, Fwc, sd - 0.45, sd + 0.45, 11.6 + k * 0.2, 11.64 + k * 0.2, -0.15, -0.05, ends=False)

# =====================================================================================================================
# 4. CANOPY ENTRANCE BLOCK E1 (u 2.3..4.8, v 49..57.4, 10 m) — doors in the sunken forecourt
# =====================================================================================================================
F1, L1 = edge((102.3, 61.8), W(2.3, 49), W(3.5, 53))
g = G - PIT
s, dw, dh = 57.4 - 52.0, 3.4, 3.2
wall(WALL, F1, 0, L1, YB, 10.0, [(s - dw / 2, s + dw / 2, g, g + dh, 0.35)], reveal=CONC)
glazing(F1, s - dw / 2, s, g, g + 2.35, -0.35, pitch=0.85, fw=0.07)
glazing(F1, s, s + dw / 2, g, g + 2.35, -0.35, pitch=0.85, fw=0.07)
glazing(F1, s - dw / 2, s + dw / 2, g + 2.35, g + dh, -0.35, pitch=0.85, fw=0.07)
hrect(CONC, F1, s - dw / 2, s + dw / 2, -0.36, 0.0, g)
box(CONC, F1, s - dw / 2 - 0.9, s - dw / 2, -PIT, g + dh + 0.1, -0.01, 0.18)
box(CONC, F1, s + dw / 2, s + dw / 2 + 1.0, -PIT, g + dh + 0.1, -0.01, 0.18)
c0 = s - dw / 2 - 0.9; c1 = c0 + 5.6; cm = c0 + 2.7; y0, y1, D = 3.35 - PIT, 4.45 - PIT, 1.4
box(ALU, F1, c0, cm, y0, y1, 0, D); box(RED, F1, cm, c1, y0, y1, 0, D)
text(LAMP, F1, (c0 + cm) / 2, (y0 + y1) / 2 + 0.03, D, 'Curry', 0.42, bold=True)
text(LAMP, F1, (cm + c1) / 2, (y0 + y1) / 2, D, 'Student Center', 0.3)
box(DARK, F1, s + dw / 2 + 1.15, s + dw / 2 + 1.45, 2.3 - PIT, 2.75 - PIT, 0, 0.14)
box(LAMP, F1, s + dw / 2 + 1.17, s + dw / 2 + 1.43, 2.32 - PIT, 2.4 - PIT, 0.01, 0.15)
for o in (-1.2, 0, 1.2): box(LAMP, F1, s + o - 0.12, s + o + 0.12, y0 - 0.01, y0, 0.6, 0.84, top=False)
box(DARK, F1, -0.05, L1, 9.9, 10.05, -0.01, 0.06)
E1 = [W(2.3, 49), W(4.8, 49), W(4.8, vN(4.8)), (102.3, 61.8)]
prism_top(ALU, E1, 9.4)
for (a, b) in zip(E1, E1[1:] + E1[:1]):
    Fi, Li = edge(a, b, W(3.5, 53)); rect(WALL, Fi, 0, Li, 9.4, 10.0, -0.3)

# =====================================================================================================================
# 5. ENTRANCE COURT UNDER THE CANTILEVER (u 0..7, v 41..46) + cantilevered upper block
# =====================================================================================================================
Fv46, L = edge(W(2.3, 46), W(7.0, 46), W(4, 47.5)); wall(WALL, Fv46, 0, L, YB, 10.6)     # sunlit return wall (faces S? into court)
Fv41, L = edge(W(7.0, 41), W(0, 41), W(4, 30)); wall(WALL, Fv41, 0, L, YB, 10.6)
Fct, L = edge(W(7.0, 46), W(7.0, 41), W(20, 43))          # back wall u = 7.0, s from v = 46
a, b = 46 - 45.8, 46 - 44.9
b0, b1 = 46 - 44.5, 46 - 41.3
DB, L1c, H = 1.4, G + 0.45, 4.6
wall(WALL, Fct, 0, L, YB, 10.6, [(a, b, G, 10.4, 0.2), (b0 + 0.45, b1 - 0.45, G, H - 0.9, 0.05)])
window(GL, Fct, a, b, G, 10.4, depth=0.2, panes=[(G, 3.0, GL), (3.0, 5.6, GL), (5.6, 6.0, 'sp'), (6.0, 10.2, ALU), (10.2, 10.4, 'sp')], sill=False)
for k in range(20): box(DARK, Fct, a, b, 6.1 + k * 0.2, 6.14 + k * 0.2, -0.2, -0.12, ends=False)
box(CONC, Fct, b0, b0 + 0.45, 0, H, 0, DB); box(CONC, Fct, b1 - 0.45, b1, 0, H, 0, DB)
box(CONC, Fct, b0, b1, H - 0.9, H, 0, DB)
rect(DARK, Fct, b0 + 0.45, b1 - 0.45, L1c, H - 0.9, DB - 0.25)
glazing(Fct, b0 + 0.75, b1 - 0.75, L1c, L1c + 2.3, DB - 0.24, pitch=0.85, fw=0.07)
box(CONC, Fct, b0 + 0.45, b1 - 0.45, G, L1c, 0, DB - 0.25)
RUN = 0.35
box(CONC, Fct, b0 - 0.4, b1 + 0.4, 0, L1c, DB - 0.25, DB + 0.3, bottom=False)
for k in (1, 2): box(CONC, Fct, b0 - 0.4, b1 + 0.4, 0, L1c - k * 0.15, DB + 0.3 + (k - 1) * RUN, DB + 0.3 + k * RUN, bottom=False)
dEnd = DB + 0.3 + 2 * RUN
for ss in (b0 - 0.2, b1 + 0.2):
    box(ALU, Fct, ss - 0.03, ss + 0.03, L1c + 0.88, L1c + 0.93, DB, dEnd + 0.3)
    for dd in (DB + 0.1, dEnd + 0.25): box(ALU, Fct, ss - 0.025, ss + 0.025, 0, L1c + 0.9, dd - 0.025, dd + 0.025)
# cantilever R(-7.3, 7.0, 39.5, 46), 10.6..17.3: fascia band, soffit, tall windows on W and N faces
Fcw, L = edge(W(-7.3, 46), W(-7.3, 39.5), W(0, 43))        # s from v = 46
Fcn, L2 = edge(W(2.3, 46), W(-7.3, 46), W(0, 43))           # s from u = 2.3
Fcs, L3 = edge(W(-7.3, 39.5), W(0, 39.5), W(0, 43))
def tallw(F, s, y0=11.6, y1=15.8, w=1.1):
    h = (y1 - y0) / 3
    window(GL, F, s - w / 2, s + w / 2, y0, y1, depth=0.2, panes=[(y0, y0 + h, GL), (y0 + h, y0 + 2 * h, GL), (y0 + 2 * h, y1, GL)], pitch=0.55)
    return (s - w / 2, s + w / 2, y0, y1, 0.2)
ops = [(46 - v - 0.55, 46 - v + 0.55, 11.6, 15.8, 0.2) for v in (41.5, 44.1)]
wall(WALL, Fcw, 0, L, 11.4, TOP, ops); wall(CONC, Fcw, 0, L, 10.6, 11.4)
for v in (41.5, 44.1): tallw(Fcw, 46 - v)
ops = [(2.3 - u - 0.55, 2.3 - u + 0.55, 11.6, 15.8, 0.2) for u in (-4.5, -1.5)]
wall(WALL, Fcn, 0, L2, 11.4, TOP, ops); wall(CONC, Fcn, 0, L2, 10.6, 11.4)
for u in (-4.5, -1.5): tallw(Fcn, 2.3 - u)
wall(WALL, Fcs, 0, L3, 11.4, TOP); wall(CONC, Fcs, 0, L3, 10.6, 11.4)
prism_top(CONC, [W(-7.3, 41), W(7.0, 41), W(7.0, 46), W(-7.3, 46)], 10.6, down=True)
prism_top(CONC, [W(-7.3, 39.5), W(0, 39.5), W(0, 41), W(-7.3, 41)], 10.6, down=True)

# =====================================================================================================================
# 6. WEST FACE OF THE MAIN BLOCK (u = 0): above the addition + SW stub (v 0..10.6)
# =====================================================================================================================
ops = [(17.0 + k * 2.75 - 0.55, 17.0 + k * 2.75 + 0.55, 9.0, 16.2, 0.2) for k in range(9)]
wall(WALL, FW, 10.6, 41.0, PAV, TOP, ops)
for k in range(9): tallw(FW, 17.0 + k * 2.75, 9.0, 16.2)
# SW stub: upper block (strip at v 2.4 + tall window at v 9.4), 2nd floor (punched v 2.4... v >= BAL_D), ground (door v 6)
wall(WALL, FW, 0, 10.6, UPB, TOP, [(2.4 - 0.5, 2.4 + 0.5, FLOORS_UP[0][0], FLOORS_UP[-1][1], 0.22), (9.4 - 0.55, 9.4 + 0.55, 9.0, 16.2, 0.2)])
strip3(FW, 2.4); tallw(FW, 9.4, 9.0, 16.2)
wall(WALL, FW, BAL_D, 10.6, ARC_TOP, UPB, [(2.6 - 0.5 + 0.4, 2.6 + 0.5 + 0.4, 5.0, 7.2, 0.18)])
window(GL, FW, 2.5, 3.5, 5.0, 7.2, pitch=0.5)
SWD = 6.0
wall(WALL, FW, ARC_D, 10.6, G, ARC_TOP, [(SWD - 1.0, SWD + 1.0, G, G + 3.1, 0.3)], reveal=CONC)
glazing(FW, SWD - 1.0, SWD + 1.0, G, G + 3.1, -0.3, pitch=1.0, rows=(G + 2.6,), fw=0.08)
box(CONC, FW, SWD - 1.3, SWD - 1.0, G, G + 3.45, 0, 0.1); box(CONC, FW, SWD + 1.0, SWD + 1.3, G, G + 3.45, 0, 0.1)
box(CONC, FW, SWD - 1.3, SWD + 1.3, G + 3.1, G + 3.45, 0, 0.1)
box(DARK, FW, SWD - 1.6, SWD + 1.6, 3.45, 3.6, 0, 1.2)
rect(WALL, FW, 0, 10.6, YB, G, 0.0)

# =====================================================================================================================
# 7. WEST GLASS ADDITION (u -11.5..0, two storeys + roof terrace)
# =====================================================================================================================
PAVP = [W(-4.4, 10.6), W(0, 10.6), W(0, 41), W(-11.5, 41), W(-11.5, 16.6), W(-4.5, 16.6)]
LO, UP = (G, 3.6), (4.3, 6.8)
def glass_wall(a, b, door=None, trim=0.1):
    F, L = edge(a, b, W(-5, 30))
    s0, s1 = trim, L - trim
    wall(CONC, F, 0, L, YB, PAV, [(s0, s1, LO[0], LO[1], 0.12), (s0, s1, UP[0], UP[1], 0.12)])
    for (y0, y1) in (LO, UP):
        if door is not None and y0 < 1:
            glazing(F, s0, door - 1.2, y0, y1, -0.12, mat=GLT, pitch=1.2, rows=())
            glazing(F, door + 1.2, s1, y0, y1, -0.12, mat=GLT, pitch=1.2, rows=())
            glazing(F, door - 1.2, door + 1.2, y0, y0 + 2.4, -0.12, mat=GL, pitch=1.2, fw=0.08)
            glazing(F, door - 1.2, door + 1.2, y0 + 2.4, y1, -0.12, mat=GLT, pitch=1.2)
        else:
            glazing(F, s0, s1, y0, y1, -0.12, mat=GLT, pitch=1.2)
    box(CONC, F, -0.45, L + 0.45, LO[1], UP[0], 0.0, 0.45)             # slab-edge band (overlaps at the corners)
    box(CONC, F, -0.55, L + 0.55, UP[1], PAV, 0.0, 0.55)               # granite fascia
    return F, L
glass_wall(PAVP[0], PAVP[1], trim=0.1)
glass_wall(PAVP[2], PAVP[3])
FPw, LPw = glass_wall(PAVP[3], PAVP[4], door=13.4)
glass_wall(PAVP[4], PAVP[5]); glass_wall(PAVP[5], PAVP[0])
prism_top(CONC, PAVP, DECK)
for (a, b) in zip(PAVP, PAVP[1:] + PAVP[:1]):
    Fi, Li = edge(a, b, W(-5, 30))
    if abs(a[0] - W(0, 10.6)[0]) < 0.01 and abs(a[1] - W(0, 10.6)[1]) < 0.01: continue   # shared with the main block
    rect(CONC, Fi, 0, Li, DECK, PAV, -0.3); hrect(CONC, Fi, 0, Li, -0.3, 0.55, PAV)
for k in range(6):
    p = FPw.P(0.6 + k * 4.64, 0, 0.35); cyl(CONC, p[0], p[2], 0.42, -1.6, UP[1], 16)
for u in (-6.3, -0.8):
    p = W(u, 41.35); cyl(CONC, p[0], p[1], 0.42, -1.6, UP[1], 16)
p = W(-4.75, 10.95); cyl(CONC, p[0], p[1], 0.42, -1.6, UP[1], 16)
text(DARK, FPw, 7.6, 7.6, 0.56, 'CURRY STUDENT CENTER', 0.46)
def railing(pts, t=0.25):
    for a, b in zip(pts, pts[1:]):
        F, L = edge(a, b, W(-5, 30))
        d = -t; y0 = PAV
        for yy in (y0 + 0.35, y0 + 0.7): box(ALU, F, 0, L, yy, yy + 0.04, d - 0.02, d + 0.02, ends=False)
        box(ALU, F, 0, L, y0 + 1.0, y0 + 1.05, d - 0.04, d + 0.04, ends=False)
        n = max(1, round(L / 1.6))
        for k in range(n + 1):
            s = L * k / n; box(ALU, F, s - 0.03, s + 0.03, y0, y0 + 1.05, d - 0.03, d + 0.03, bottom=False)
railing([W(-4.4, 10.6), W(-0.3, 10.6)])
railing([W(-11.5, 41), W(-11.5, 16.6), W(-4.5, 16.6), W(-4.4, 10.6)])
railing([W(-0.3, 41), W(-11.5, 41)])

# =====================================================================================================================
# 8. LOADING ANNEX (u 50.4..62.7, v 34..46.6, 5 m)
# =====================================================================================================================
Fae, L = edge(W(62.7, 34), W(62.7, 46.6), W(55, 40))
wall(WALL, Fae, 0, L, YB, 5.0, [(1.5, 4.5, G, 3.75, 0.15), (5.7, 8.7, G, 3.75, 0.15), (10.1, 11.1, G, G + 2.2, 0.1)])
for (a, b) in ((1.5, 4.5), (5.7, 8.7)):
    rect(DARK, Fae, a, b, G, 3.75, -0.15)
    for k in range(9): box(ALU, Fae, a, b, G + 0.4 * k + 0.3, G + 0.4 * k + 0.33, -0.15, -0.13, ends=False)
    box(DARK, Fae, a - 0.1, b + 0.1, 3.75, 3.95, 0, 0.08)
rect(DARK, Fae, 10.1, 11.1, G, G + 2.2, -0.1)
box(DARK, Fae, 1.0, 9.2, 4.0, 4.2, 0, 1.5)
box(DARK, Fae, -0.05, L + 0.05, 4.9, 5.05, -0.01, 0.06)
Fas, L = edge(W(50.4, 34), W(62.7, 34), W(55, 40)); wall(WALL, Fas, 0, L, YB, 5.0)
Fan, L = edge(W(62.7, 46.6), W(50.4, 46.6), W(55, 40)); wall(WALL, Fan, 0, L, YB, 5.0)
ANX = [W(50.4, 34), W(62.7, 34), W(62.7, 46.6), W(50.4, 46.6)]
prism_top(ALU, ANX, 4.6)
for (a, b) in zip(ANX, ANX[1:] + ANX[:1]):
    Fi, Li = edge(a, b, W(55, 40)); rect(WALL, Fi, 0, Li, 4.6, 5.0, -0.3); hrect(DARK, Fi, 0, Li, -0.3, 0.04, 5.0)

# =====================================================================================================================
# 9. ROOFS: main ring at 16.7 (parapet 17.3), central high box 21.0 (stepped top), penthouse, PV, equipment
# =====================================================================================================================
MAIN = [W(0, 0), W(50.4, 0), W(50.4, 46.5), W(48.9, 46.5), (143.1, 39.2), W(4.8, vN(4.8)), W(4.8, 49), W(2.3, 49),
        W(2.3, 46), W(7.0, 46), W(7.0, 41), W(0, 41)]
prism_top(ALU, MAIN, ROOF)
for (a, b) in zip(MAIN, MAIN[1:] + MAIN[:1]):
    Fi, Li = edge(a, b, W(25, 25))
    rect(WALL, Fi, 0, Li, ROOF, TOP, -0.3)
    box(ALU, Fi, -0.0, Li, TOP, TOP + 0.08, -0.3, 0.04, bottom=False, ends=False)
CANTP = [W(-7.3, 39.5), W(7.0, 39.5), W(7.0, 46), W(-7.3, 46)]
prism_top(ALU, [W(-7.3, 39.5), W(0, 39.5), W(0, 46), W(-7.3, 46)], ROOF)
for (a, b) in ((CANTP[3], CANTP[0]), (W(-7.3, 39.5), W(0, 39.5)), (W(2.3, 46), W(-7.3, 46))):
    Fi, Li = edge(a, b, W(0, 43))
    rect(WALL, Fi, 0, Li, ROOF, TOP, -0.3); box(ALU, Fi, 0, Li, TOP, TOP + 0.08, -0.3, 0.04, bottom=False, ends=False)
# central high box (BPDA 20.5-21.0) set back from the south parapet -> stepped top in curryrear1
HB = (9.5, 37.8, 5.8, 54.7)
lbox(WALL, HB[0], HB[1], HB[2], HB[3], ROOF, HI, bottom=False, top=False)
HBP = [W(HB[0], HB[2]), W(HB[1], HB[2]), W(HB[1], HB[3]), W(HB[0], HB[3])]
prism_top(ALU, HBP, HI - 0.5)
for (a, b) in zip(HBP, HBP[1:] + HBP[:1]):
    Fi, Li = edge(a, b, W(20, 30))
    rect(WALL, Fi, 0, Li, HI - 0.5, HI, -0.3); box(ALU, Fi, 0, Li, HI, HI + 0.06, -0.3, 0.04, bottom=False, ends=False)
# high-box south face: a band of clerestory windows (lit at night above the parapet line in curryrear1)
Fhb = Fr(W(0, HB[2]), TU, FS.n)
for k in range(8):
    s = HB[0] + 1.8 + k * 3.55
    box(GL, Fhb, s - 0.9, s + 0.9, 18.4, 19.9, 0.0, 0.02, bottom=False)
lbox(WALL, 12.5, 17.4, 15.3, 19.5, HI - 0.5, 22.6)
lbox(ALU, 12.45, 17.45, 15.25, 19.55, 22.6, 22.68, bottom=False)
ROT = math.atan2(-TU[1], TU[0])
for r in range(6):
    v0 = 24 + r * 3.6
    for (u0, u1) in ((13.5, 22.8), (24.0, 34.0)):
        Fp = Fr(W(u0, v0), TU, FS.n)
        y0, y1 = HI - 0.5 + 0.4, HI - 0.5 + 1.1
        face(DARK, [Fp.P(0, y0, 0.95), Fp.P(u1 - u0, y0, 0.95), Fp.P(u1 - u0, y1, -0.95), Fp.P(0, y1, -0.95)])
        lbox(ALU, u0, u1, v0 + 0.55, v0 + 0.65, HI - 0.5, y0 + 0.02, top=True)
for (u0, u1, v0, v1, h) in ((40.5, 44.5, 22, 46, 2.0), (41, 45, 8, 14, 1.4), (3.0, 6.5, 30, 34, 1.2), (3.5, 6.0, 14, 18, 1.0)):
    lbox(ALU, u0, u1, v0, v1, ROOF, ROOF + h, bottom=False)

# =====================================================================================================================
# write the .blend: one object per material
# =====================================================================================================================
bpy.ops.wm.read_factory_settings(use_empty=True)
def material(name, color, rough=0.8, metal=0.0, image=None, emit=None):
    m = bpy.data.materials.new(name); m.use_nodes = True; m.use_backface_culling = False
    b = m.node_tree.nodes.get('Principled BSDF')
    c = tuple(int(color[i:i + 2], 16) / 255.0 for i in (1, 3, 5))
    b.inputs['Base Color'].default_value = (c[0] ** 2.2, c[1] ** 2.2, c[2] ** 2.2, 1)
    b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    if emit:
        e = tuple(int(emit[i:i + 2], 16) / 255.0 for i in (1, 3, 5))
        b.inputs['Emission Color'].default_value = (e[0] ** 2.2, e[1] ** 2.2, e[2] ** 2.2, 1)
        b.inputs['Emission Strength'].default_value = 1.0
    if image:
        img = bpy.data.images.load(os.path.join(TEX, image)); img.pack()
        t = m.node_tree.nodes.new('ShaderNodeTexImage'); t.image = img
        m.node_tree.links.new(t.outputs['Color'], b.inputs['Base Color'])
    return m
MATS = {
    WALL: material(WALL, '#ffffff', 0.9, image='brick.png'),
    CONC: material(CONC, '#ffffff', 0.85, image='concrete.png'),
    GL: material(GL, '#66737c', 0.1, 0.35),          # bright window glass (glows warm at night: glassLit prefix)
    GLT: material(GLT, '#3c4650', 0.06, 0.5),        # west addition curtain wall: dark reflective, lit at night
    DARK: material(DARK, '#383c40', 0.5, 0.45),       # mullions, spandrels, copings, doors, PV, bronze letters
    ALU: material(ALU, '#c4c6c6', 0.55, 0.3),        # aluminium, canopy, rails, roof membrane, equipment
    RED: material(RED, '#cf3b2c', 0.7),
    LAMP: material(LAMP, '#f2eee4', 0.4, emit='#ffe2b0'),
}
col = bpy.data.collections.new('curry-student-center'); bpy.context.scene.collection.children.link(col)
tot = 0
for name, b in B.items():
    if not b.f: continue
    me = bpy.data.meshes.new('curry_' + name)
    me.from_pydata([(p[0], -p[2], p[1]) for p in b.v], [], b.f)
    uvl = me.uv_layers.new(name='UVMap')
    for fi, poly in enumerate(me.polygons):
        for li, loop in enumerate(poly.loop_indices):
            uvl.data[loop].uv = b.uv[fi][li]
    me.validate(); me.update()
    me.materials.append(MATS[name])
    ob = bpy.data.objects.new('curry_' + name, me); col.objects.link(ob)
    tot += len(me.polygons)
    print('  ', name, len(me.polygons))
os.makedirs(os.path.dirname(OUTBLEND), exist_ok=True)
bpy.ops.wm.save_as_mainfile(filepath=OUTBLEND)
print('SAVED', OUTBLEND, 'objects', len(col.objects), 'faces', tot)
