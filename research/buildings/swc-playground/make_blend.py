"""Headless Blender generator for the Carter Playground tot lot (Southwest Corridor side, next to SquashBusters) and the
seasonal Carter Field air dome.
usage: blender -b --python research/buildings/swc-playground/make_blend.py -- <tex_dir>
Writes assets/blender/columbus/swc-playground.blend (source of truth, textures packed) and
src/world/b/columbus/_swc-playground/layout.json (colliders / walkables / keep-outs read by the JS module).

Coordinates: game metres (x east, y up, z south); converted to Blender (X=x, Y=-z, Z=y) at vertex creation.
Layout: BPDA 2023 ortho + Esri (reference only) aerial crops, OSM (leisure=playground / leisure=pitch / footways),
Mapillary panoramas 2002216151152944, 1303870858539711, 1421309119795241 and the owner's photos park-1..6 (2026-12).
Materials are few on purpose (draw calls): colours ride on a colour attribute, one mesh per material."""
import bpy, math, json, os, sys, random

REPO = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..'))
TEX = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else '/tmp'
BLEND = os.path.join(REPO, 'assets/blender/columbus/swc-playground.blend')
LAYOUT = os.path.join(REPO, 'src/world/b/columbus/_swc-playground/layout.json')
rnd = random.Random(20261222)

# ------------------------------------------------------------------ colour helpers
def lin(c):
    c /= 255.0
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
def hexc(h):
    h = h.lstrip('#'); return (lin(int(h[0:2], 16)), lin(int(h[2:4], 16)), lin(int(h[4:6], 16)), 1.0)
def jit(h, a=0.06):
    c = hexc(h); k = 1 + rnd.uniform(-a, a); return (min(1, c[0] * k), min(1, c[1] * k), min(1, c[2] * k), 1.0)

# ------------------------------------------------------------------ geometry accumulator (one per material)
class Acc:
    def __init__(s, name): s.name = name; s.v = []; s.f = []; s.col = []; s.uv = []; s.smooth = []
    def mesh(s, verts, faces, col, smooth=False, uv=None):
        """verts: game (x,y,z); faces: index lists CCW seen from outside; col: rgba or per-vertex list"""
        i0 = len(s.v)
        for k, p in enumerate(verts):
            s.v.append((p[0], -p[2], p[1]))
            s.col.append(col[k] if isinstance(col, list) else col)
            s.uv.append(uv[k] if uv else (p[0] * 0.5 + p[2] * 0.13, p[1] * 0.5 + p[2] * 0.37))
        for f in faces: s.f.append([i0 + i for i in f]); s.smooth.append(smooth)

ACC = {}
def A(name):
    if name not in ACC: ACC[name] = Acc(name)
    return ACC[name]

def sub(a, b): return [a[i] - b[i] for i in range(3)]
def cross(a, b): return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
def dot(a, b): return sum(a[i] * b[i] for i in range(3))
def norm(a):
    l = math.sqrt(dot(a, a)) or 1; return [x / l for x in a]

def face(acc, pts, col, hint=None, uv=None):
    """single polygon, flipped to face `hint` if given"""
    pts = list(pts)
    if hint is not None:
        n = cross(sub(pts[1], pts[0]), sub(pts[2], pts[0]))
        if len(pts) > 3 and math.sqrt(dot(n, n)) < 1e-9: n = cross(sub(pts[2], pts[0]), sub(pts[3], pts[0]))
        if dot(n, hint) < 0: pts = pts[::-1]; uv = uv[::-1] if uv else None
    acc.mesh(pts, [list(range(len(pts)))], col, uv=uv)

def area2(poly):
    return sum(poly[i][0] * poly[(i + 1) % len(poly)][1] - poly[(i + 1) % len(poly)][0] * poly[i][1] for i in range(len(poly)))

def prism(acc, poly, y0, y1, col, top=True, bottom=False, sides=True, colTop=None, ytop=None):
    """vertical prism over a simple (x,z) polygon; ytop(x,z) optional sloped top"""
    P = list(poly)
    if area2(P) > 0: P = P[::-1]          # map-CCW (negative shoelace) -> top normal +y
    yt = (lambda x, z: y1) if ytop is None else ytop
    if top: face(acc, [(x, yt(x, z), z) for x, z in P], colTop or col, hint=[0, 1, 0])
    if bottom: face(acc, [(x, y0, z) for x, z in P], col, hint=[0, -1, 0])
    if sides:
        for i in range(len(P)):
            a, b = P[i], P[(i + 1) % len(P)]
            dx, dz = b[0] - a[0], b[1] - a[1]
            if dx * dx + dz * dz < 1e-8: continue
            face(acc, [(a[0], y0, a[1]), (b[0], y0, b[1]), (b[0], yt(*b), b[1]), (a[0], yt(*a), a[1])], col, hint=[-dz, 0, dx])

def rect(cx, cz, w, d, ang=0.0):
    """rectangle polygon centred (cx,cz), w along direction ang (radians from +x toward +z), d across"""
    c, s = math.cos(ang), math.sin(ang)
    return [(cx + c * u - s * v, cz + s * u + c * v) for u, v in ((-w / 2, -d / 2), (w / 2, -d / 2), (w / 2, d / 2), (-w / 2, d / 2))]

def box(acc, cx, y0, cz, w, h, d, ang, col, bottom=False):
    prism(acc, rect(cx, cz, w, d, ang), y0, y0 + h, col, bottom=bottom)

def ellipse(cx, cz, rx, rz, ang=0.0, n=40, wob=0.0, seed=0):
    r = random.Random(seed); ph = [r.uniform(0, 6.28) for _ in range(3)]
    c, s = math.cos(ang), math.sin(ang); out = []
    for i in range(n):
        t = 2 * math.pi * i / n
        k = 1 + wob * (0.5 * math.sin(2 * t + ph[0]) + 0.3 * math.sin(3 * t + ph[1]) + 0.2 * math.sin(5 * t + ph[2]))
        u, v = rx * math.cos(t) * k, rz * math.sin(t) * k
        out.append((cx + c * u - s * v, cz + s * u + c * v))
    return out

def frame_of(p0, p1):
    t = norm(sub(p1, p0)); ref = [0, 1, 0] if abs(t[1]) < 0.9 else [1, 0, 0]
    a = norm(cross(t, ref)); b = cross(a, t); return t, a, b

def tube(acc, path, r, col, n=8, caps=False, smooth=True):
    """sweep a circle along a 3D polyline (game coords), rotation-minimising frames"""
    rings = []
    t0, a, b = frame_of(path[0], path[1])
    for i, p in enumerate(path):
        if i == 0: t = t0
        elif i == len(path) - 1: t = norm(sub(path[i], path[i - 1]))
        else: t = norm([norm(sub(path[i + 1], p))[k] + norm(sub(p, path[i - 1]))[k] for k in range(3)])
        # project previous a onto plane normal to t
        a = norm([a[k] - dot(a, t) * t[k] for k in range(3)]); b = cross(a, t)
        rr = r(i) if callable(r) else r
        rings.append([[p[k] + rr * (math.cos(2 * math.pi * j / n) * a[k] + math.sin(2 * math.pi * j / n) * b[k]) for k in range(3)] for j in range(n)])
    verts = [v for ring in rings for v in ring]; faces = []
    for i in range(len(rings) - 1):
        for j in range(n):
            j2 = (j + 1) % n
            faces.append([i * n + j, i * n + j2, (i + 1) * n + j2, (i + 1) * n + j])
    # orientation check on the first quad (outward = away from path)
    q = faces[0]; nn = cross(sub(verts[q[1]], verts[q[0]]), sub(verts[q[2]], verts[q[0]]))
    if dot(nn, sub(verts[q[0]], path[0])) < 0: faces = [f[::-1] for f in faces]
    acc.mesh(verts, faces, col, smooth=smooth)
    if caps:
        for ring, p, sg in ((rings[0], path[0], -1), (rings[-1], path[-1], 1)):
            d = norm(sub(path[1], path[0])) if sg < 0 else norm(sub(path[-1], path[-2]))
            face(acc, ring, col, hint=[d[0] * sg, d[1] * sg, d[2] * sg])

def cyl(acc, p0, p1, r, col, n=8, caps=True):
    tube(acc, [p0, p1], r, col, n=n, caps=caps, smooth=True)

def sweep_profile(acc, path, prof, col, smooth=True):
    """sweep an open 2D profile [(a,b)] (a across, b up in the local frame) along a path with a fixed world-up"""
    rings = []
    for i, p in enumerate(path):
        t = norm(sub(path[min(i + 1, len(path) - 1)], path[max(i - 1, 0)]))
        side = norm(cross(t, [0, 1, 0])); up = cross(side, t)
        rings.append([[p[k] + a * side[k] + bb * up[k] for k in range(3)] for a, bb in prof])
    m = len(prof); verts = [v for r in rings for v in r]; faces = []
    for i in range(len(rings) - 1):
        for j in range(m - 1):
            faces.append([i * m + j, i * m + j + 1, (i + 1) * m + j + 1, (i + 1) * m + j])
    acc.mesh(verts, faces, col, smooth=smooth)
    acc.mesh(verts, [f[::-1] for f in faces], col, smooth=smooth)   # thin shell: back side on its own vertices

def icorock(acc, cx, cz, r, col, seed, flat=0.6, y0=0.0):
    rr = random.Random(seed); t = (1 + 5 ** 0.5) / 2
    V = [(-1, t, 0), (1, t, 0), (-1, -t, 0), (1, -t, 0), (0, -1, t), (0, 1, t), (0, -1, -t), (0, 1, -t), (t, 0, -1), (t, 0, 1), (-t, 0, -1), (-t, 0, 1)]
    F = [(0, 11, 5), (0, 5, 1), (0, 1, 7), (0, 7, 10), (0, 10, 11), (1, 5, 9), (5, 11, 4), (11, 10, 2), (10, 7, 6), (7, 1, 8),
         (3, 9, 4), (3, 4, 2), (3, 2, 6), (3, 6, 8), (3, 8, 9), (4, 9, 5), (2, 4, 11), (6, 2, 10), (8, 6, 7), (9, 8, 1)]
    sx, sz = rr.uniform(0.8, 1.3), rr.uniform(0.8, 1.3)
    verts = []
    for x, y, z in V:
        l = math.sqrt(x * x + y * y + z * z); k = r * rr.uniform(0.82, 1.12) / l
        verts.append((cx + x * k * sx, y0 + max(-0.15 * r, y * k * flat) + 0.15 * r * flat, cz + z * k * sz))
    faces = [list(f) for f in F]
    q = faces[0]; nn = cross(sub(verts[q[1]], verts[q[0]]), sub(verts[q[2]], verts[q[0]]))
    if dot(nn, sub(verts[q[0]], (cx, y0, cz))) < 0: faces = [f[::-1] for f in faces]
    acc.mesh(verts, faces, col, smooth=False)

# ------------------------------------------------------------------ site frame
C = (0.7570, -0.6534)   # along Columbus Ave, toward NE
N = (0.6534, 0.7570)    # toward Columbus Ave (SE)
ANG_C = math.atan2(C[1], C[0])
def loc(o, s, t): return (o[0] + C[0] * s + N[0] * t, o[1] + C[1] * s + N[1] * t)

OUTLINE = [(276.2, 143.4), (300.4, 164.3), (321.3, 182.4), (292.1, 207.6), (286.7, 212.3), (282.0, 206.5), (279.0, 204.3),
           (277.0, 197.6), (275.5, 191.6), (274.2, 184.8), (273.3, 178.3), (272.7, 172.6), (272.3, 166.9), (272.2, 162.5), (273.1, 150.6)]
NE_A, NE_D = (276.2, 143.4), (0.7567, 0.6544)
def Q(t, off=1.6): return (NE_A[0] + NE_D[0] * t - 0.6544 * off, NE_A[1] + NE_D[1] * t + 0.7567 * off)
def R(u): return (320.78 - 0.757 * u, 181.79 + 0.6533 * u)            # SE fence line (0.8 m inside the edge)
F_CORNER = (319.46, 182.93)

# heights
Y_BASE, Y_BED, Y_SAND, Y_RUB, Y_CONC = 0.07, 0.085, 0.09, 0.10, 0.11

# palette (owner photos 2026-12, sunlit)
P = dict(asph='#3e4043', lav='#858bc6', green='#6e9a6a', blue='#5f86c0', conc='#b9b5ac', mulch='#4a3a2e', sand='#a99d88',
         lawn='#4f6a3c', stone='#7a7061', stone2='#5c544a', granite='#b7b1a6', brick='#8e4a37', wood='#7b5a3e', woodDeck='#8a6a4e',
         yellow='#f2b51f', navy='#1f2c46', orange='#e8761f', pink='#d9a39a', bollard='#2f7fcf', black='#1b1c1d', steel='#a7abae',
         roof='#b8bcbd', white='#e9eae6', grey='#7d8184', dome='#eceae3', rope='#d8d4c8', log='#7a4a2f', gravel='#8b8a85')

ground, paint, steel, fabric, dome, fence, chain, lamp, sign = (A('swcp_ground'), A('swcp_paint'), A('swcp_steel'), A('swcp_fabric'),
                                                               A('swcp_dome'), A('swcp_fence'), A('swcp_chain'), A('lampSwcp'), A('swcp_sign'))
L = {'colliders': {'lines': [], 'circles': [], 'polys': []}, 'walk': {'flat': [], 'fn': []}, 'keepout': {'flag': [], 'hard': []}}
def col_line(pts, y1, y0=0.0): L['colliders']['lines'].append({'p': [[round(a, 2), round(b, 2)] for a, b in pts], 'y0': y0, 'y1': y1})
def col_circle(x, z, r, y1, y0=0.0): L['colliders']['circles'].append([round(x, 2), round(z, 2), r, y0, y1])
def col_poly(p, y1, y0=0.0): L['colliders']['polys'].append({'p': [[round(a, 2), round(b, 2)] for a, b in p], 'y0': y0, 'y1': y1})
def rp(p): return [[round(a, 2), round(b, 2)] for a, b in p]

# ================================================================== 1. surfaces
prism(ground, OUTLINE, 0, Y_BASE, hexc(P['asph']), sides=True)               # asphalt walks everywhere between features

# planted beds (mulch) - flagged for LiDAR trees
BEDS = []
BED_OVAL = ellipse(286.4, 194.2, 3.7, 2.3, ANG_C + 0.25, 36, 0.05, 1); BEDS.append(BED_OVAL)
BED_SE = [R(6.0), R(31.5), loc(R(31.5), 0, -3.6), loc(R(24.0), 0, -4.4), loc(R(17.0), 0, -3.0), loc(R(9.0), 0, -3.8), loc(R(6.0), 0, -2.0)]
BEDS.append(BED_SE)
BED_NW = [(273.6, 151.0), (278.4, 147.6), Q(10.5, 2.6), (285.0, 160.6), (281.5, 162.4), (273.0, 162.3)]; BEDS.append(BED_NW)
BED_TREE = ellipse(278.6, 168.4, 4.6, 3.0, 0.15, 28, 0.06, 9); BEDS.append(BED_TREE)   # round the big tree north of the deck
BED_SW = [(279.7, 202.0), (283.3, 206.4), (285.5, 208.9), (283.6, 210.0), (281.5, 207.0), (279.2, 204.2)]; BEDS.append(BED_SW)
BED_NE = [Q(30, 2.4), Q(56.5, 2.4), loc(Q(56.5, 2.4), -1.5, -3.2) if False else Q(55.5, 5.0), Q(42, 6.4), Q(30, 4.6)]; BEDS.append(BED_NE)
for b in BEDS: prism(ground, b, 0, Y_BED, hexc(P['mulch']))
LAWN = [(275.8, 196.8), (279.6, 196.0), (281.4, 201.4), (279.0, 203.6), (277.0, 198.6)]
prism(ground, LAWN, 0, Y_BED, hexc(P['lawn']))

# sand / gravel play area with boulders and log stumps
SAND_C = (294.4, 181.6)
SAND = ellipse(SAND_C[0], SAND_C[1], 6.4, 4.3, ANG_C + 0.1, 40, 0.07, 2)
prism(ground, SAND, 0, Y_SAND, hexc(P['sand']))
for i in range(11):
    a, rr = rnd.uniform(0, 6.28), math.sqrt(rnd.uniform(0.05, 0.85))
    x, z = loc(SAND_C, 5.6 * rr * math.cos(a), 3.6 * rr * math.sin(a))
    icorock(ground, x, z, rnd.uniform(0.35, 0.75), jit(P['granite'], 0.1), 100 + i, flat=0.62, y0=Y_SAND)
    col_circle(x, z, 0.45, 0.5)
for i in range(7):
    a, rr = rnd.uniform(0, 6.28), math.sqrt(rnd.uniform(0.1, 0.8))
    x, z = loc(SAND_C, 5.4 * rr * math.cos(a), 3.4 * rr * math.sin(a)); r = rnd.uniform(0.18, 0.3); h = rnd.uniform(0.25, 0.5)
    cyl(ground, (x, Y_SAND, z), (x, Y_SAND + h, z), r, jit(P['log'], 0.12), n=9)

# concrete splash pad with blue spray bollards (park-4 / park-5)
PAD_C = (283.6, 184.8)
PAD = ellipse(PAD_C[0], PAD_C[1], 6.0, 5.8, 0.3, 48, 0.05, 3)
prism(ground, PAD, 0, Y_CONC, hexc(P['conc']))
for a in (200, 250, 300, 345, 30, 95):
    x, z = PAD_C[0] + 4.9 * math.cos(math.radians(a)), PAD_C[1] + 4.9 * math.sin(math.radians(a))
    cyl(paint, (x, Y_CONC, z), (x, Y_CONC + 0.95, z), 0.085, hexc(P['bollard']), n=10)
    cyl(paint, (x, Y_CONC, z), (x, Y_CONC + 0.05, z), 0.18, hexc(P['bollard']), n=12)
    col_circle(x, z, 0.12, 1.0)

# green rubber under the play structure, a blue patch in it
PLAY_C = (290.4, 172.6)
GREEN = ellipse(PLAY_C[0], PLAY_C[1], 9.0, 7.6, ANG_C * 0.2, 48, 0.06, 4)
prism(ground, GREEN, 0, Y_RUB, hexc(P['green']))
prism(ground, ellipse(287.6, 178.4, 2.8, 1.8, 0.5, 24, 0.1, 5), 0, Y_RUB + 0.006, hexc(P['blue']))

# lavender rubber: swing bay + merry-go-round lobe
SW_C, MG_C = (297.2, 193.0), (291.3, 199.5)
SW_DIR = (1.0, 0.0)   # aerial: the two arches sit in an E-W row (reads as an 'M' from N, SE and SSW)
def swl(s, t): return (SW_C[0] + SW_DIR[0] * s - SW_DIR[1] * t, SW_C[1] + SW_DIR[1] * s + SW_DIR[0] * t)
LAV1 = ellipse(SW_C[0], SW_C[1], 6.8, 3.9, 0.0, 44, 0.05, 6)
LAV2 = ellipse(MG_C[0], MG_C[1], 4.3, 4.0, 0.2, 40, 0.05, 7)
prism(ground, LAV1, 0, Y_RUB, hexc(P['lav'])); prism(ground, LAV2, 0, Y_RUB + 0.003, hexc(P['lav']))

# ================================================================== 2. mound (green rubber, stacked stone steps, orange slide)
MD_C, MD_RX, MD_RZ, MD_H = (307.2, 183.6), 7.4, 5.0, 1.5
def mound_h(x, z):
    dx, dz = x - MD_C[0], z - MD_C[1]
    s, t = dx * C[0] + dz * C[1], dx * N[0] + dz * N[1]
    d = math.sqrt((s / MD_RX) ** 2 + (t / MD_RZ) ** 2)
    return 0.0 if d >= 1 else MD_H * 0.5 * (1 + math.cos(math.pi * d))
NR, NA = 14, 48
mv, mc, mf = [], [], []
for i in range(NR + 1):
    d = i / NR
    for j in range(NA):
        a = 2 * math.pi * j / NA
        x, z = loc(MD_C, MD_RX * d * math.cos(a), MD_RZ * d * math.sin(a))
        mv.append((x, Y_RUB + mound_h(x, z) + (0.0 if i < NR else -0.02), z))
        s = MD_RX * d * math.cos(a)
        mc.append(hexc(P['gravel']) if 0.6 < s < 2.6 else hexc(P['green']))      # the grey strip over the top (park-1)
for i in range(NR):
    for j in range(NA):
        j2 = (j + 1) % NA
        mf.append([i * NA + j, (i + 1) * NA + j, (i + 1) * NA + j2, i * NA + j2])
# orientation: top faces must face up
q = mf[NA]; nn = cross(sub(mv[q[1]], mv[q[0]]), sub(mv[q[2]], mv[q[0]]))
if nn[1] < 0: mf = [f[::-1] for f in mf]
mfc = [mv[0]] if False else None
ground.mesh(mv, mf, mc, smooth=True)
MOUND_POLY = [loc(MD_C, MD_RX * math.cos(2 * math.pi * j / 32), MD_RZ * math.sin(2 * math.pi * j / 32)) for j in range(32)]
L['walk']['fn'].append({'kind': 'mound', 'poly': rp(MOUND_POLY), 'c': list(MD_C), 'rx': MD_RX, 'rz': MD_RZ, 'h': MD_H, 'y0': Y_RUB, 'C': list(C), 'N': list(N)})

def stone_stack(cs, ct, radii, lh, base=0.0, half=None, seed=0):
    """stacked flat stone slabs (irregular polygons); half = (a0,a1) radians restricts to a fan facing out"""
    x0, z0 = loc(MD_C, cs, ct)
    for k, r in enumerate(radii):
        y0 = base + k * lh
        n = 9; pts = []
        a0, a1 = half if half else (0, 2 * math.pi)
        rr = random.Random(seed * 31 + k)
        if half: pts.append((x0, z0))
        for j in range(n + (1 if half else 0)):
            a = a0 + (a1 - a0) * j / n
            rad = r * rr.uniform(0.86, 1.08)
            u, v = rad * math.cos(a), rad * math.sin(a) * 0.8
            pts.append(loc((x0, z0), u, v))
        prism(ground, pts, max(0.0, y0 - 0.05), y0 + lh, jit(P['stone'], 0.12), colTop=jit(P['stone'], 0.08))
        L['walk']['flat'].append({'poly': rp(pts), 'y': round(y0 + lh, 3)})
# stacked flat-stone steps
stone_stack(4.5, 0.9, [2.5, 2.0, 1.5, 1.0], 0.3, base=Y_RUB - 0.02, seed=1)     # big stepped stack facing Columbus Ave / SW Corridor (park-1)
stone_stack(1.6, -3.7, [1.8, 1.3, 0.8], 0.28, base=Y_RUB - 0.02, seed=2)      # smaller stack on the dome side (park-1 right)
# stepping slabs ringing the west / south foot of the mound
for j in range(10):
    a = math.radians(100 + j * 16)
    x, z = loc(MD_C, (MD_RX + 0.4) * math.cos(a), (MD_RZ + 0.4) * math.sin(a))
    prism(ground, ellipse(x, z, 0.45, 0.32, a, 7, 0.15, 50 + j), 0, Y_RUB + 0.08, jit(P['stone'], 0.12))
# orange slide off the mound, top near the crest, running down to the west (aerial)
st0 = loc(MD_C, -0.9, -1.0); st1 = loc(MD_C, -4.6, -2.4)
sp = []
for k in range(13):
    f = k / 12; x, z = st0[0] + (st1[0] - st0[0]) * f, st0[1] + (st1[1] - st0[1]) * f
    sp.append((x, max(mound_h(x, z), 0) + Y_RUB + 0.35 - 0.12 * f, z))
sweep_profile(paint, sp, [(-0.36, 0.28), (-0.33, 0.02), (-0.2, -0.04), (0.2, -0.04), (0.33, 0.02), (0.36, 0.28)], hexc(P['orange']))
col_line([st0, st1], 0.6)

# ================================================================== 3. play structure (navy posts / decks, orange panels, spiral + steel slides, rope net)
PS = (289.4, 172.3)                 # park-5: its west end is ~2 m from the deck steps
def ps(s, t): return loc(PS, s, t)
decks = [(-2.6, 0.0, 1.1), (-1.2, 0.0, 1.45), (0.2, 0.0, 1.8), (1.6, -0.9, 1.2), (1.6, 0.9, 0.75)]
posts = set()
for s, t, h in decks:
    x, z = ps(s, t)
    box(paint, x, h - 0.06, z, 1.3, 0.06, 1.3, ANG_C, hexc(P['navy']), bottom=True)
    for ds in (-0.63, 0.63):
        for dt in (-0.63, 0.63): posts.add((round(s + ds, 2), round(t + dt, 2)))
for s, t in posts:
    x, z = ps(s, t); cyl(paint, (x, 0, z), (x, 3.05, z), 0.058, hexc(P['navy']), n=8)
    box(paint, x, 3.05, z, 0.14, 0.12, 0.14, ANG_C, hexc(P['navy']))
# orange perforated-look wave panels and navy emblem panels (park-4 / park-5)
for s, t, w, y0, y1, c in [(-2.6, -0.66, 1.2, 1.15, 2.1, 'orange'), (-2.6, 0.66, 1.2, 0.4, 2.0, 'orange'), (0.2, 0.66, 1.2, 1.85, 2.8, 'orange'),
                           (-1.2, -0.66, 1.2, 1.5, 3.0, 'navy'), (0.2, -0.66, 1.2, 1.85, 2.9, 'navy'), (-1.2, 0.66, 1.2, 1.5, 2.4, 'navy')]:
    x, z = ps(s, t); box(paint, x, y0, z, w, y1 - y0, 0.05, ANG_C, hexc(P[c]))
# roof canopy (navy) over the top deck
x, z = ps(0.2, 0.0); prism(paint, rect(x, z, 1.5, 1.5, ANG_C), 3.15, 3.22, hexc(P['navy']), bottom=True)
# orange climbing tower (park-5) at the west end
x, z = ps(-4.0, -0.6)
prism(paint, rect(x, z, 0.9, 0.9, ANG_C + 0.3), 0, 1.6, hexc(P['orange']), ytop=lambda X, Z: 1.6)
# spiral slide from the top deck (orange, open trough) - helix around a centre east of the structure
hc = ps(1.4, 2.4); hp = []
for k in range(31):
    f = k / 30; a = math.radians(200 - 400 * f)
    hp.append((hc[0] + 1.05 * math.cos(a), 1.8 - 1.45 * f, hc[1] + 1.05 * math.sin(a)))
sweep_profile(paint, hp, [(-0.32, 0.3), (-0.3, 0.0), (0.3, 0.0), (0.32, 0.3)], hexc(P['orange']))
cyl(paint, (hc[0], 0, hc[1]), (hc[0], 2.0, hc[1]), 0.07, hexc(P['navy']))
col_circle(hc[0], hc[1], 1.3, 2.0)
# straight steel slide off the east deck (park-2 / park-3)
s0 = ps(2.3, -0.9); s1 = ps(5.6, -1.2)
sweep_profile(steel, [(s0[0], 1.2, s0[1]), ((s0[0] + s1[0]) / 2, 0.66, (s0[1] + s1[1]) / 2), (s1[0], 0.32, s1[1]), (s1[0] + C[0] * 0.5, 0.3, s1[1] + C[1] * 0.5)],
              [(-0.3, 0.25), (-0.28, 0.0), (0.28, 0.0), (0.3, 0.25)], hexc(P['steel']))
col_line([s0, s1], 1.2)
# rope-net ring (park-5: big white ring with a black rope web) at the west end, standing in the s-y plane
rc = ps(-3.4, 1.4); ring = []
for k in range(33):
    a = 2 * math.pi * k / 32; ring.append((rc[0] + C[0] * 1.25 * math.cos(a), 1.35 + 1.25 * math.sin(a), rc[1] + C[1] * 1.25 * math.cos(a)))
tube(paint, ring, 0.05, hexc(P['white']), n=8)
for k in range(-3, 4):
    u = k * 0.33; h = math.sqrt(max(0, 1.25 ** 2 - u * u))
    cyl(paint, (rc[0] + C[0] * u, 1.35 - h, rc[1] + C[1] * u), (rc[0] + C[0] * u, 1.35 + h, rc[1] + C[1] * u), 0.018, hexc(P['black']), n=4, caps=False)
    cyl(paint, (rc[0] - C[0] * h, 1.35 + u, rc[1] - C[1] * h), (rc[0] + C[0] * h, 1.35 + u, rc[1] + C[1] * h), 0.018, hexc(P['black']), n=4, caps=False)
PS_POLY = [ps(-3.4, -1.0), ps(2.4, -1.6), ps(2.4, 1.6), ps(-3.4, 1.0)]
col_poly(PS_POLY, 3.2)
col_circle(rc[0], rc[1], 0.4, 2.6)
# "Welcome" sign post at the deck corner (park-5)
WS = (284.4, 179.4)
cyl(paint, (WS[0], 0, WS[1]), (WS[0], 1.55, WS[1]), 0.03, hexc(P['navy']), n=8)
sc = []
for k in range(24):
    a = 2 * math.pi * k / 24; sc.append((WS[0] + 0.24 * math.cos(a), 1.25 + 0.24 * math.sin(a), WS[1] - 0.04))
face(sign, sc, (1, 1, 1, 1), hint=[0, 0, -1], uv=[(0.5 - 0.5 * math.cos(2 * math.pi * k / 24), 0.5 + 0.5 * math.sin(2 * math.pi * k / 24)) for k in range(24)])   # face looks north: image u runs toward -x
face(paint, [(p[0], p[1], p[2] + 0.015) for p in sc], hexc(P['navy']), hint=[0, 0, 1])

# ================================================================== 4. swings: two yellow parabolic arches sharing a V foot, nest swings
SPAN, AH = 2.35, 3.55
arch = []
for k in range(-30, 31):
    s = 2 * SPAN * k / 30           # -4.7 .. 4.7
    sk = -SPAN if s < 0 else SPAN
    y = AH * (1 - ((s - sk) / SPAN) ** 2)
    x, z = swl(s, 0); arch.append((x, max(y, 0) + Y_RUB, z))
tube(paint, arch, 0.075, hexc(P['yellow']), n=10, caps=True)
for s in (-2 * SPAN, 0, 2 * SPAN):
    x, z = swl(s, 0); cyl(paint, (x, Y_RUB, z), (x, Y_RUB + 0.06, z), 0.16, hexc(P['yellow'])); col_circle(x, z, 0.16, 2.0)
for sk in (-SPAN, SPAN):
    top = AH + Y_RUB - 0.08
    cx, cz = swl(sk, 0)
    rim = []
    for k in range(25):
        a = 2 * math.pi * k / 24; rim.append((cx + 0.55 * math.cos(a), 0.62, cz + 0.55 * math.sin(a)))
    tube(paint, rim, 0.05, hexc(P['navy']), n=6)
    disc = [(cx + 0.53 * math.cos(2 * math.pi * k / 16), 0.6, cz + 0.53 * math.sin(2 * math.pi * k / 16)) for k in range(16)]
    face(paint, disc, hexc('#2a3550'), hint=[0, 1, 0]); face(paint, disc, hexc('#2a3550'), hint=[0, -1, 0])
    for hs in (-0.3, 0.3):
        hx, hz = cx + SW_DIR[0] * hs, cz + SW_DIR[1] * hs
        for k in (0, 1):
            a = math.atan2(hz - cz, hx - cx) + (k - 0.5) * 1.3
            cyl(steel, (hx, top, hz), (cx + 0.55 * math.cos(a), 0.64, cz + 0.55 * math.sin(a)), 0.012, hexc(P['steel']), n=4, caps=False)

# ================================================================== 5. inclusive merry-go-round
cyl(steel, (MG_C[0], Y_RUB - 0.02, MG_C[1]), (MG_C[0], Y_RUB + 0.05, MG_C[1]), 1.6, hexc('#8d9296'), n=40)
tube(paint, [(MG_C[0] + 1.6 * math.cos(2 * math.pi * k / 40), Y_RUB + 0.035, MG_C[1] + 1.6 * math.sin(2 * math.pi * k / 40)) for k in range(41)], 0.04, hexc(P['pink']), n=6)
cyl(paint, (MG_C[0], Y_RUB, MG_C[1]), (MG_C[0], 0.9, MG_C[1]), 0.12, hexc(P['bollard']), n=12)
cyl(steel, (MG_C[0], 0.9, MG_C[1]), (MG_C[0], 0.98, MG_C[1]), 0.42, hexc(P['steel']), n=24)
col_circle(MG_C[0], MG_C[1], 0.3, 1.0)
for k in range(4):
    a = math.radians(45 + 90 * k); ca, sa = math.cos(a), math.sin(a)
    def mp(r, da=0.0, y=0.0): return (MG_C[0] + r * math.cos(a + da), y, MG_C[1] + r * math.sin(a + da))
    # pink back panel, steel seat, tubular frame with arm rails
    p0, p1 = mp(1.25, -0.33), mp(1.25, 0.33)
    face(paint, [(p0[0], 0.32, p0[2]), (p1[0], 0.32, p1[2]), (p1[0], 0.72, p1[2]), (p0[0], 0.72, p0[2])], hexc(P['pink']), hint=[-ca, 0, -sa])
    face(paint, [(p0[0], 0.32, p0[2]), (p1[0], 0.32, p1[2]), (p1[0], 0.72, p1[2]), (p0[0], 0.72, p0[2])], hexc(P['pink']), hint=[ca, 0, sa])
    s0_, s1_ = mp(0.8, -0.3), mp(0.8, 0.3)
    face(steel, [(p0[0], 0.42, p0[2]), (s0_[0], 0.42, s0_[2]), (s1_[0], 0.42, s1_[2]), (p1[0], 0.42, p1[2])], hexc(P['steel']), hint=[0, 1, 0])
    frame = [mp(1.3, -0.36, Y_RUB + 0.05), mp(1.3, -0.36, 0.8), mp(1.3, 0.36, 0.8), mp(1.3, 0.36, Y_RUB + 0.05)]
    tube(steel, frame, 0.022, hexc(P['steel']), n=6)
    for da in (-0.36, 0.36):
        tube(steel, [mp(1.3, da, 0.6), mp(0.75, da * 0.8, 0.6), mp(0.75, da * 0.8, Y_RUB + 0.05)], 0.02, hexc(P['steel']), n=6)

# ================================================================== 6. curved stacked-stone seat walls with granite caps
def seat_wall(pts, h=0.46, th=0.42, cap=0.1, seed=0):
    rr = random.Random(seed)
    for i in range(len(pts) - 1):
        a, b = pts[i], pts[i + 1]
        dx, dz = b[0] - a[0], b[1] - a[1]; l = math.hypot(dx, dz) or 1; nx, nz = -dz / l * th / 2, dx / l * th / 2
        # coursed stone: 4 courses with jittered colour
        for c in range(4):
            y0, y1 = h * c / 4, h * (c + 1) / 4
            prism(ground, [(a[0] - nx, a[1] - nz), (b[0] - nx, b[1] - nz), (b[0] + nx, b[1] + nz), (a[0] + nx, a[1] + nz)], y0, y1,
                  jit(P['stone'] if (c + i) % 2 else P['stone2'], 0.12), top=False)
        k = 1.15
        prism(ground, [(a[0] - nx * k, a[1] - nz * k), (b[0] - nx * k, b[1] - nz * k), (b[0] + nx * k, b[1] + nz * k), (a[0] + nx * k, a[1] + nz * k)],
              h, h + cap, jit(P['granite'], 0.04))
    col_line(pts, h + cap)
def arc(cx, cz, rx, rz, a0, a1, rot, n=16):
    return [loc((cx, cz), rx * math.cos(math.radians(a0 + (a1 - a0) * k / n)), rz * math.sin(math.radians(a0 + (a1 - a0) * k / n))) if rot else
            (cx + rx * math.cos(math.radians(a0 + (a1 - a0) * k / n)), cz + rz * math.sin(math.radians(a0 + (a1 - a0) * k / n))) for k in range(n + 1)]
W1 = arc(286.4, 194.2, 4.4, 3.1, -40, 150, True, 18)        # round the oval bed, between bed and merry-go-round (park-2)
seat_wall(W1, seed=1)
W2 = arc(SAND_C[0], SAND_C[1], 7.0, 4.9, 60, 165, True, 14)  # long wall in front of the boulders (park-4)
seat_wall(W2, seed=2)
W3 = arc(SAND_C[0], SAND_C[1], 7.0, 4.9, 195, 235, True, 6)  # short wall by the plaza (park-2 middle)
seat_wall(W3, seed=3)
# stone bench: stacked-stone ends + granite slab (park-5)
SB = (289.4, 183.0); ang = ANG_C + 0.9
for e in (-1.0, 1.0):
    x, z = SB[0] + math.cos(ang) * e, SB[1] + math.sin(ang) * e
    for c in range(3): box(ground, x, Y_CONC + c * 0.13, z, 0.42, 0.13, 0.5, ang, jit(P['stone'], 0.12))
box(ground, SB[0], Y_CONC + 0.39, SB[1], 2.6, 0.1, 0.55, ang, hexc(P['granite']))
col_line([(SB[0] - math.cos(ang) * 1.3, SB[1] - math.sin(ang) * 1.3), (SB[0] + math.cos(ang) * 1.3, SB[1] + math.sin(ang) * 1.3)], 0.5)

# ================================================================== 7. wooden deck beside SquashBusters, railings, steps
DECK = [(273.0, 172.8), (282.6, 172.8), (282.6, 177.6), (273.3, 177.6)]
DY = 0.62
prism(ground, DECK, 0, DY, hexc(P['woodDeck']), colTop=hexc(P['woodDeck']))
prism(ground, [(p[0] + (0.05 if p[0] > 278 else -0.02), p[1] + (0.05 if p[1] > 170 else -0.05)) for p in DECK], 0, 0.42, hexc(P['stone2']), top=False)
L['walk']['flat'].append({'poly': rp(DECK), 'y': DY})
for k, (y, dz) in enumerate(((0.41, 0.35), (0.2, 0.7))):
    st = [(277.6, 177.6), (281.8, 177.6), (281.8, 177.6 + dz), (277.6, 177.6 + dz)]
    prism(ground, st, 0, y, hexc(P['stone']), colTop=hexc(P['granite']))
    L['walk']['flat'].append({'poly': rp(st), 'y': y})
def railing(pts, h=1.0, sp=0.16):
    for i in range(len(pts) - 1):
        a, b = pts[i], pts[i + 1]; l = math.hypot(b[0] - a[0], b[1] - a[1]); n = max(1, int(l / sp)); ang = math.atan2(b[1] - a[1], b[0] - a[0])
        for e in (a, b): box(ground, e[0], DY, e[1], 0.12, h + 0.06, 0.12, ang, hexc(P['wood']))
        box(ground, (a[0] + b[0]) / 2, DY + h - 0.07, (a[1] + b[1]) / 2, l, 0.09, 0.14, ang, hexc(P['wood']))
        box(ground, (a[0] + b[0]) / 2, DY + 0.08, (a[1] + b[1]) / 2, l, 0.07, 0.08, ang, hexc(P['wood']))
        for k in range(1, n):
            f = k / n; box(ground, a[0] + (b[0] - a[0]) * f, DY + 0.1, a[1] + (b[1] - a[1]) * f, 0.045, h - 0.18, 0.045, ang, hexc(P['wood']))
    col_line(pts, DY + h, 0.0)
railing([(273.3, 177.6), (277.6, 177.6)]); railing([(281.8, 177.6), (282.6, 177.6), (282.6, 176.6)]); railing([(282.6, 174.5), (282.6, 172.8), (273.0, 172.8)])
# low steps on the east side toward the play structure (gap 174.5..176.6)
for k, (y, dx) in enumerate(((0.41, 0.35), (0.2, 0.7))):
    st = [(282.6, 174.5), (282.6 + dx, 174.5), (282.6 + dx, 176.6), (282.6, 176.6)]
    prism(ground, st, 0, y, hexc(P['stone']), colTop=hexc(P['granite'])); L['walk']['flat'].append({'poly': rp(st), 'y': y})

# ================================================================== 8. shade structures (navy hip canopy + light-blue sail) on black posts
SH = (278.5, 188.8); sang = math.radians(77)   # one long navy hip canopy along SquashBusters (park-2/4/5)
def shp(u, v): return (SH[0] + math.cos(sang) * u - math.sin(sang) * v, SH[1] + math.sin(sang) * u + math.cos(sang) * v)
for u in (-7.0, 0.0, 7.0):
    for v in (-2.1, 2.1):
        x, z = shp(u, v); cyl(paint, (x, 0, z), (x, 3.1, z), 0.075, hexc(P['black']), n=8); col_circle(x, z, 0.1, 3.0)
eave = [shp(-7.8, -2.8), shp(7.8, -2.8), shp(7.8, 2.8), shp(-7.8, 2.8)]
ridge = [shp(-5.4, 0), shp(5.4, 0)]
E = [(x, 3.05, z) for x, z in eave]; Rg = [(x, 4.05, z) for x, z in ridge]
for quad in ([E[0], E[1], Rg[1], Rg[0]], [E[2], E[3], Rg[0], Rg[1]]):
    face(fabric, quad, hexc(P['navy']), hint=[0, 1, 0]); face(fabric, quad, hexc(P['navy']), hint=[0, -1, 0])
for tri in ([E[1], E[2], Rg[1]], [E[3], E[0], Rg[0]]):
    face(fabric, tri, hexc(P['navy']), hint=[0, 1, 0]); face(fabric, tri, hexc(P['navy']), hint=[0, -1, 0])
for a, b in ((0, 1), (1, 2), (2, 3), (3, 0)): cyl(paint, E[a], E[b], 0.05, hexc(P['black']), n=6, caps=False)
# sail: warped quad over the plaza's west edge
SA = [(281.0, 2.95, 182.0), (284.2, 2.45, 182.6), (283.4, 2.95, 187.6), (280.3, 2.45, 187.0)]
sv = []; sf = []
for i in range(7):
    for j in range(7):
        u, v = i / 6, j / 6
        p = [(1 - u) * (1 - v) * SA[0][k] + u * (1 - v) * SA[1][k] + u * v * SA[2][k] + (1 - u) * v * SA[3][k] for k in range(3)]
        p[1] -= 0.25 * math.sin(math.pi * u) * math.sin(math.pi * v); sv.append(p)
for i in range(6):
    for j in range(6):
        sf.append([i * 7 + j, (i + 1) * 7 + j, (i + 1) * 7 + j + 1, i * 7 + j + 1])
fabric.mesh(sv, sf, hexc('#3f8bd0'), smooth=True); fabric.mesh(sv, [f[::-1] for f in sf], hexc('#3f8bd0'), smooth=True)
for p in SA:
    cyl(paint, (p[0], 0, p[2]), (p[0], p[1] + 0.1, p[2]), 0.07, hexc(P['black']), n=8); col_circle(p[0], p[2], 0.1, 3.0)

# benches (wood slats on black frames)
def bench(x, z, ang):
    c, s = math.cos(ang), math.sin(ang)
    for k in range(3): box(ground, x - s * (k * 0.13 - 0.13), 0.44, z + c * (k * 0.13 - 0.13), 1.8, 0.04, 0.11, ang, hexc(P['wood']))
    box(ground, x + s * 0.24, 0.62, z - c * 0.24, 1.8, 0.28, 0.05, ang, hexc(P['wood']))
    for e in (-0.75, 0.75): box(paint, x + c * e, 0, z + s * e, 0.06, 0.44, 0.5, ang, hexc(P['black']))
    col_line([(x - c * 0.9, z - s * 0.9), (x + c * 0.9, z + s * 0.9)], 0.5)
bench(*shp(-3.6, -1.1), sang); bench(*shp(3.6, -1.1), sang); bench(290.0, 189.0, ANG_C + math.pi)

# ================================================================== 9. pavilion (hip roof, brick piers, timber soffit) + brick-pier gateway
PV = (291.3, 205.1); PH = 2.2      # over the OSM entrance footway (Mapillary 2002216151152944 / 1421309119795241 bearings)
def pv(s, t): return loc(PV, s, t)
for s in (-PH, PH):
    for t in (-PH, PH):
        x, z = pv(s * 0.88, t * 0.88)
        box(ground, x, 0, z, 0.55, 2.55, 0.55, ANG_C, jit(P['brick'], 0.05)); col_circle(x, z, 0.35, 2.5)
        box(ground, x, 2.55, z, 0.62, 0.08, 0.62, ANG_C, hexc(P['granite']))
prism(ground, [pv(-PH, -PH), pv(PH, -PH), pv(PH, PH), pv(-PH, PH)], 2.63, 2.9, hexc(P['wood']), bottom=True)
O = 0.55
eav = [pv(-PH - O, -PH - O), pv(PH + O, -PH - O), pv(PH + O, PH + O), pv(-PH - O, PH + O)]
ap = (PV[0], 4.35, PV[1]); Ev = [(x, 2.85, z) for x, z in eav]
for a in range(4):
    face(steel, [Ev[a], Ev[(a + 1) % 4], ap], hexc(P['roof']), hint=[0, 1, 0])
face(ground, Ev, hexc(P['wood']), hint=[0, -1, 0])                     # timber soffit (park-3)
for a in range(4): cyl(steel, Ev[a], ap, 0.04, hexc('#9da1a2'), n=5, caps=False)   # hip caps
for a in range(4):                                                               # standing seams
    p0, p1 = Ev[a], Ev[(a + 1) % 4]
    for k in range(1, 9):
        f = k / 9; b = [p0[i] + (p1[i] - p0[i]) * f for i in range(3)]
        g = 1 - abs(f - 0.5) * 2; e = [b[i] + (ap[i] - b[i]) * (0.98 * g) for i in range(3)]
        e2 = [b[i] + (ap[i] - b[i]) * min(0.97, 0.97 * min(f, 1 - f) * 2) for i in range(3)]
        cyl(steel, [b[0], b[1] + 0.02, b[2]], [e2[0], e2[1] + 0.02, e2[2]], 0.012, hexc('#a3a7a8'), n=3, caps=False)
GP = [R(32.4), R(30.0)]                              # Columbus Ave gate, just NE of the pavilion
GP2 = [(286.5, 211.6), (288.0, 210.3)]                # corner gate by the SquashBusters drive (park-6)
for x, z in GP + GP2:
    box(ground, x, 0, z, 0.8, 0.25, 0.8, ANG_C, hexc(P['granite']))
    box(ground, x, 0.25, z, 0.7, 1.75, 0.7, ANG_C, jit(P['brick'], 0.05))
    box(ground, x, 2.0, z, 0.86, 0.14, 0.86, ANG_C, hexc(P['granite']))
    if (x, z) in GP: col_circle(x, z, 0.45, 2.1)   # corner piers: no collider (keeps the LiDAR oak at 286.1,209.8)

# ================================================================== 10. fences
def fence_run(pts, h=1.5, post_sp=2.4, kind='ring', collide=True):
    acc = fence if kind == 'ring' else chain
    tile = 1.2 if kind == 'ring' else 0.5
    for i in range(len(pts) - 1):
        a, b = pts[i], pts[i + 1]; l = math.hypot(b[0] - a[0], b[1] - a[1])
        u0 = 0.0
        quad = [(a[0], 0.02, a[1]), (b[0], 0.02, b[1]), (b[0], h, b[1]), (a[0], h, a[1])]
        vmax = h / (1.5 if kind == 'ring' else tile)
        uv = [(u0, 0), (l / tile, 0), (l / tile, vmax), (u0, vmax)]
        acc.mesh(quad, [[0, 1, 2, 3]], (1, 1, 1, 1), uv=uv)
        n = max(1, round(l / post_sp))
        for k in range(n + 1):
            f = k / n; x, z = a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f
            if kind == 'ring': box(paint, x, 0, z, 0.08, h + 0.06, 0.08, math.atan2(b[1] - a[1], b[0] - a[0]), hexc(P['black']))
            else: cyl(paint, (x, 0, z), (x, h + 0.05, z), 0.04, hexc(P['black']), n=6)
        if kind == 'chain':
            cyl(paint, (a[0], h, a[1]), (b[0], h, b[1]), 0.025, hexc(P['black']), n=5, caps=False)
    if collide: col_line(pts, h)
SE_RUN = [F_CORNER, R(30.0 - 0.45)]
fence_run(SE_RUN, kind='ring')
fence_run([R(32.4 + 0.45), loc(PV, PH * 0.88, PH * 0.88)], kind='ring')
fence_run([loc(PV, -PH * 0.88, PH * 0.88), (288.0 + 0.4, 210.3 - 0.35)], kind='ring')
fence_run([(286.5 - 0.25, 211.6 - 0.45), (284.4, 208.3)], kind='ring', collide=False)   # past the oak (no collider)
fence_run([(284.4, 208.3), (282.6, 207.3), (279.9, 203.8)], kind='ring')
fence_run([(273.4, 150.7), Q(4.0), F_CORNER], kind='chain')
# gate leaves standing open inward at the brick-pier gateway (park-6), ring pattern
for (x, z), sg in ((GP[0], 1), (GP[1], -1), (GP2[0], -0.5), (GP2[1], 0.5)):
    hx, hz = x - N[0] * 0.0 + C[0] * 0.4 * sg, z + C[1] * 0.4 * sg
    ex, ez = hx - N[0] * 1.35, hz - N[1] * 1.35
    fence.mesh([(hx, 0.05, hz), (ex, 0.05, ez), (ex, 1.45, ez), (hx, 1.45, hz)], [[0, 1, 2, 3]], (1, 1, 1, 1), uv=[(0, 0), (1.35 / 1.2, 0), (1.35 / 1.2, 1.4 / 1.5), (0, 1.4 / 1.5)])

# ================================================================== 11. lights: black post-top lamps (park-1) + one tall field-light pole
LAMPS = [(286.6, 202.9), (296.6, 186.6), (300.8, 167.0), (311.0, 194.8), (285.6, 160.6), (277.4, 171.0 - 9.0)]
for x, z in LAMPS:
    cyl(paint, (x, 0, z), (x, 0.5, z), 0.1, hexc(P['black']), n=10)
    cyl(paint, (x, 0.5, z), (x, 4.1, z), 0.06, hexc(P['black']), n=8)
    cyl(lamp, (x, 4.1, z), (x, 4.32, z), 0.2, hexc('#fff2d0'), n=14)
    cyl(paint, (x, 4.32, z), (x, 4.42, z), 0.28, hexc(P['black']), n=14)
    col_circle(x, z, 0.12, 4.0)
FP = loc(F_CORNER, -2.2, -2.6)
cyl(steel, (FP[0], 0, FP[1]), (FP[0], 21.0, FP[1]), lambda i: 0.24 if i == 0 else 0.15, hexc(P['grey']), n=10)
box(steel, FP[0] + N[0] * 0.3, 2.2, FP[1] + N[1] * 0.3, 0.45, 1.6, 0.35, ANG_C, hexc('#8a8e90'))     # equipment box (park-1)
box(paint, FP[0], 20.6, FP[1], 2.6, 0.08, 0.1, ANG_C, hexc(P['grey']))
for k in range(4):
    for row in (0, 1):
        x, z = loc(FP, -0.95 + k * 0.63, -0.25); box(lamp, x, 20.75 + row * 0.55, z, 0.5, 0.45, 0.22, ANG_C, hexc('#f4f1e6'))
col_circle(FP[0], FP[1], 0.3, 21)

# ================================================================== 12. Carter Field air dome (seasonal, late Nov - Mar): 72 ft = 21.9 m,
# footprint = the north turf field (OSM leisure=pitch, BPDA 2023 ortho shows the dome up), transverse cable ribs
DC = (305.9, 118.7); DU = (0.745, 0.667); DV = (-0.667, 0.745)     # DU long axis (to SE), DV across (to SW = playground side)
DA, DB, DH = 52.4, 35.6, 21.9
def dome_pt(u, k, inset=0.0):
    w = DB * (1 - abs(u) ** 5) ** 0.2
    x = DC[0] + DU[0] * DA * u + DV[0] * w * k
    z = DC[1] + DU[1] * DA * u + DV[1] * w * k
    h = DH * math.sqrt(max(0.0, 1 - abs(u) ** 6)) * math.sqrt(max(0.0, 1 - k * k))
    return x, h, z, w
NU, NK = 168, 44
dv, dfc = [], []
RIB = 3.3
for i in range(NU + 1):
    u = -1 + 2 * i / NU
    rib = abs(((u * DA) / RIB) - round((u * DA) / RIB)) < 0.12
    for j in range(NK + 1):
        a = -math.pi / 2 + math.pi * j / NK; k = math.sin(a)
        x, h, z, w = dome_pt(u, k)
        if rib and h > 0.3:   # cable lines pull the membrane in a little
            nx, nz = (x - DC[0]) * 0.0, 0
            h -= 0.18
            x -= DV[0] * 0.12 * k; z -= DV[1] * 0.12 * k
        dv.append((x, max(0.0, h), z))
for i in range(NU):
    for j in range(NK):
        dfc.append([i * (NK + 1) + j, (i + 1) * (NK + 1) + j, (i + 1) * (NK + 1) + j + 1, i * (NK + 1) + j + 1])
mid = dfc[(NU // 2) * NK + NK // 2]; nn = cross(sub(dv[mid[1]], dv[mid[0]]), sub(dv[mid[2]], dv[mid[0]]))
if nn[1] < 0: dfc = [f[::-1] for f in dfc]
dome.mesh(dv, dfc, hexc(P['dome']), smooth=True)
DOME_POLY = []
for i in range(48):
    a = 2 * math.pi * i / 48; u = math.cos(a); k = 1 if math.sin(a) >= 0 else -1
    x, h, z, w = dome_pt(u, k); DOME_POLY.append((x, z))
col_poly(DOME_POLY, 22.0)
# entry vestibule (revolving-door box) on the playground side (park-2 / park-4: small white box at the dome foot)
ex, eh, ez, ew = dome_pt(0.74, 1.0)
box(ground, ex + DV[0] * 1.2, 0, ez + DV[1] * 1.2, 3.2, 3.0, 2.8, math.atan2(DU[1], DU[0]), hexc('#dcdcd6'))
box(paint, ex + DV[0] * 2.62, 0.05, ez + DV[1] * 2.62, 1.6, 2.2, 0.04, math.atan2(DU[1], DU[0]), hexc('#2d5f9a'))
col_poly(rect(ex + DV[0] * 1.2, ez + DV[1] * 1.2, 3.2, 2.8, math.atan2(DU[1], DU[0])), 3.0)

# ================================================================== keep-outs (greenery: whole site flagged, hard zones block)
L['outline'] = rp(OUTLINE)
L['keepout']['flag'] = [rp(OUTLINE)] + [rp(b) for b in BEDS]
def grow(poly, k):
    cx = sum(p[0] for p in poly) / len(poly); cz = sum(p[1] for p in poly) / len(poly)
    return [(cx + (p[0] - cx) * k, cz + (p[1] - cz) * k) for p in poly]
# blocking keep-outs = equipment footprints only (tree crowns may overhang the rubber, the deck and the plaza, as they do)
L['keepout']['hard'] = [rp(grow(PS_POLY, 1.15)), rp(ellipse(SW_C[0], SW_C[1], 5.6, 1.3, 0.0, 16)), rp(ellipse(MG_C[0], MG_C[1], 2.0, 2.0, 0, 16)),
                        rp(grow(MOUND_POLY, 0.75)), rp([pv(-PH - O, -PH - O), pv(PH + O, -PH - O), pv(PH + O, PH + O), pv(-PH - O, PH + O)]),
                        rp(eave), rp(DOME_POLY)]
L['dome'] = {'poly': rp(DOME_POLY), 'h': DH, 'c': list(DC)}
L['labelAt'] = [292.0, 186.0]
L['teleport'] = {'x': 300.5, 'z': 212.0, 'yaw': 0.32}   # radians, 0 = north, + = toward west
os.makedirs(os.path.dirname(LAYOUT), exist_ok=True)
json.dump(L, open(LAYOUT, 'w'), separators=(',', ':'))

# ================================================================== build Blender scene
bpy.ops.wm.read_factory_settings(use_empty=True)
def mat(name, rough=0.9, metal=0.0, vcol=True, img=None, clip=False, double=False, emit=None, props=None):
    m = bpy.data.materials.new(name); m.use_nodes = True
    nt = m.node_tree; bs = nt.nodes['Principled BSDF']
    bs.inputs['Roughness'].default_value = rough; bs.inputs['Metallic'].default_value = metal
    if vcol:
        ca = nt.nodes.new('ShaderNodeVertexColor'); ca.layer_name = 'Col'; nt.links.new(ca.outputs['Color'], bs.inputs['Base Color'])
    if img:
        im = bpy.data.images.load(img); im.pack()
        tx = nt.nodes.new('ShaderNodeTexImage'); tx.image = im
        nt.links.new(tx.outputs['Color'], bs.inputs['Base Color'])
        if clip:
            rd = nt.nodes.new('ShaderNodeMath'); rd.operation = 'ROUND'
            nt.links.new(tx.outputs['Alpha'], rd.inputs[0]); nt.links.new(rd.outputs[0], bs.inputs['Alpha'])
    if emit:
        bs.inputs['Emission Color'].default_value = emit; bs.inputs['Emission Strength'].default_value = 1.0
    m.use_backface_culling = not double
    for k, v in (props or {}).items(): m[k] = v
    return m
MATS = {
    'swcp_ground': mat('swcp_ground', 0.92),
    'swcp_paint': mat('swcp_paint', 0.5, 0.15),
    'swcp_steel': mat('swcp_steel', 0.35, 0.85),
    'swcp_fabric': mat('swcp_fabric', 0.85),
    'swcp_dome': mat('swcp_dome', 0.62, props={'neuNight': json.dumps({'day': ['#000000', 0], 'night': ['#fff1dc', 0.32], 't0': 0.35, 't1': 0.95})}),
    'swcp_fence': mat('swcp_fence', 0.5, 0.3, vcol=False, img=os.path.join(TEX, 'fence-ring.png'), clip=True, double=True),
    'swcp_chain': mat('swcp_chain', 0.6, 0.1, vcol=False, img=os.path.join(TEX, 'chainlink.png'), clip=True, double=True),
    'lampSwcp': mat('lampSwcp', 0.4, emit=(1.0, 0.86, 0.62, 1.0)),
    'swcp_sign': mat('swcp_sign', 0.6, vcol=False, img=os.path.join(TEX, 'welcome.png'), clip=True),
}
OBJN = {'swcp_ground': 'site_ground_walls_stone', 'swcp_paint': 'play_equipment_paint', 'swcp_steel': 'steel_roof_slides', 'swcp_fabric': 'shade_sails',
        'swcp_dome': 'carter_field_air_dome', 'swcp_fence': 'fence_ornamental_ring', 'swcp_chain': 'fence_chainlink', 'lampSwcp': 'lamp_heads', 'swcp_sign': 'welcome_sign'}
coll = bpy.context.scene.collection
for name, acc in ACC.items():
    if not acc.f: continue
    me = bpy.data.meshes.new(OBJN[name])
    me.from_pydata(acc.v, [], acc.f)
    assert len(me.polygons) == len(acc.f), (name, len(me.polygons), len(acc.f))
    attr = me.color_attributes.new('Col', 'FLOAT_COLOR', 'CORNER')
    uvl = me.uv_layers.new(name='UVMap')
    for poly, sm in zip(me.polygons, acc.smooth): poly.use_smooth = sm
    for poly in me.polygons:
        for li in poly.loop_indices:
            vi = me.loops[li].vertex_index
            attr.data[li].color = acc.col[vi]; uvl.data[li].uv = acc.uv[vi]
    me.materials.append(MATS[name])
    ob = bpy.data.objects.new(OBJN[name], me); coll.objects.link(ob)
    print(f'{OBJN[name]}: {len(me.polygons)} polys, {len(me.vertices)} verts')
os.makedirs(os.path.dirname(BLEND), exist_ok=True)
bpy.ops.wm.save_as_mainfile(filepath=BLEND, compress=True)
print('SAVED', BLEND)
