"""Ell Hall (1947, 346 Huntington Ave): every exterior facade as real geometry (facade campaign 2026-12-23).

Headless, idempotent rebuild of assets/blender/core/ell-hall.blend (wipes the file's objects/meshes/materials/images
and rebuilds them), then export with tools/blender/blend2glb.py:
  blender -b assets/blender/core/ell-hall.blend --python research/buildings/ell-hall/facades.py
  blender -b assets/blender/core/ell-hall.blend --python tools/blender/blend2glb.py -- assets/glb/core/ell-hall.glb
Every number: research/buildings/ell-hall/spec.md ("Facade campaign" section). No photo textures: the only images are a
procedural running-bond brick map (light grey, generated below) and a procedural US flag.

Frames: each facade is an edge a->b of the OSM footprint, a = left end seen from outside. s = metres along the edge from a,
y = metres above grade (plaza top G = 0.15), d = metres along the outward normal (d < 0 = into the building).
Game coords x east / z south; Blender X east / Y north (= -z) / Z up.
"""
import bpy, bmesh, math, os
import numpy as np
from mathutils import Vector, Matrix

# ------------------------------------------------------------------ measurements (spec.md)
G = 0.15                     # plaza / sidewalk top
TER = G + 1.6                # entrance terrace = main floor
TOP = 19.5                   # cornice top (BPDA main roof 19.5-20.0)
ATTIC = 22.3                 # attic parapet top (BPDA 22.1-22.5)
SB = 3.2                     # attic setback (refs/00 attic width -> 2.9 m; Esri 2.7-3.6; BPDA ring 4.1)
NE, NW, SW, SE = (108.3, -19.7), (67.4, 2.3), (76.6, 21.1), (117.8, -1.2)
RING = [NE, NW, SW, SE]      # facade order N, W, S, E (a = left end seen from outside)
PITCH, SW_ = 3.85, 2.45      # round 2: strip 2.45 + pier 1.40, corner piers 2.74 (refs/00 frontal + solved refs/02)
STRIP_Y0, STRIP_Y1 = 2.5, 17.05   # round 2: strip head 17.05 from the solved refs/00 pose (was 16.8)
WALL_TOP = 18.65             # brick frieze top (stone band 18.65-18.92, dark metal cornice 18.92-19.5; refs/00 rows)
# glazing zones in the strips: (y0, y1, rows); the 0.2 m gaps between them are solid grey-metal transom panels
ZONES = [(2.5, 4.3, 2), (4.5, 8.2, 5), (8.4, 12.2, 5), (12.4, 16.85, 6)]   # 18 pane rows in total (refs/00: 0.79 m rows)
ZONES_ENT = [(6.8, 8.2, 2), (8.4, 12.2, 5), (12.4, 16.85, 6)]          # entrance bays: slate panel TER..6.6 below
DOOR_W, DOOR_H = 1.70, 3.20                                            # bronze double door + transom (refs 00/02)
LOBBY_W, LOBBY_D, LOBBY_H = 12.0, 10.3, 6.4                            # vestibule behind the doors (husky statue d=-7.5)

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.dirname(os.path.dirname(os.path.dirname(HERE)))


# ------------------------------------------------------------------ frames
class Fr:
    def __init__(self, a, b):
        self.a = a; dx, dz = b[0] - a[0], b[1] - a[1]
        self.L = math.hypot(dx, dz); self.t = (dx / self.L, dz / self.L)
        self.n = (-self.t[1], self.t[0])          # outward for the ring order NE -> NW -> SW -> SE
        self.T = Vector((self.t[0], -self.t[1], 0)); self.N = Vector((self.n[0], -self.n[1], 0)); self.U = Vector((0, 0, 1))

    def g(self, s, d):                             # game (x, z)
        return (self.a[0] + self.t[0] * s + self.n[0] * d, self.a[1] + self.t[1] * s + self.n[1] * d)

    def P(self, s, y, d):
        x, z = self.g(s, d); return Vector((x, -z, y))


FN, FW, FS, FE = [Fr(RING[i], RING[(i + 1) % 4]) for i in range(4)]
MID = FN.L / 2
cK = lambda k: MID + (k - 5) * PITCH


def bl(p, y):                                      # game (x,z) + height -> Blender
    return Vector((p[0], -p[1], y))


def offset_poly(poly, off):
    """miter offset of the convex ring (game coords), off > 0 = outward"""
    n = len(poly); out = []
    lines = []
    for i in range(n):
        f = Fr(poly[i], poly[(i + 1) % n])
        lines.append(((poly[i][0] + f.n[0] * off, poly[i][1] + f.n[1] * off), f.t))
    for i in range(n):
        (p1, t1), (p2, t2) = lines[i - 1], lines[i]
        den = t1[0] * t2[1] - t1[1] * t2[0]
        u = ((p2[0] - p1[0]) * t2[1] - (p2[1] - p1[1]) * t2[0]) / den
        out.append((p1[0] + t1[0] * u, p1[1] + t1[1] * u))
    return out


# ------------------------------------------------------------------ geometry accumulator (one mesh per material)
GEO = {}


def _g(m):
    return GEO.setdefault(m, {'v': [], 'f': [], 'uv': {}})


def face(m, pts, nrm=None, uv=None):
    g = _g(m); pts = [Vector(p) for p in pts]
    if nrm is not None:
        c = (pts[1] - pts[0]).cross(pts[2] - pts[0])
        if c.length < 1e-12 and len(pts) > 3: c = (pts[2] - pts[0]).cross(pts[3] - pts[0])
        if c.dot(Vector(nrm)) < 0:
            pts = pts[::-1]
            if uv: uv = uv[::-1]
    i0 = len(g['v']); g['v'].extend(pts); g['f'].append(tuple(range(i0, i0 + len(pts))))
    if uv: g['uv'][len(g['f']) - 1] = uv


def quadF(m, F, s0, s1, y0, y1, d, nrm=None, uv=None):
    """rectangle in the facade plane at depth d (normal +N unless nrm)"""
    face(m, [F.P(s0, y0, d), F.P(s1, y0, d), F.P(s1, y1, d), F.P(s0, y1, d)], F.N if nrm is None else nrm, uv)


def box(m, F, s0, s1, y0, y1, d0, d1, skip=()):
    P = F.P
    if 'front' not in skip: face(m, [P(s0, y0, d1), P(s1, y0, d1), P(s1, y1, d1), P(s0, y1, d1)], F.N)
    if 'back' not in skip: face(m, [P(s0, y0, d0), P(s1, y0, d0), P(s1, y1, d0), P(s0, y1, d0)], -F.N)
    if 'left' not in skip: face(m, [P(s0, y0, d0), P(s0, y0, d1), P(s0, y1, d1), P(s0, y1, d0)], -F.T)
    if 'right' not in skip: face(m, [P(s1, y0, d0), P(s1, y0, d1), P(s1, y1, d1), P(s1, y1, d0)], F.T)
    if 'top' not in skip: face(m, [P(s0, y1, d0), P(s1, y1, d0), P(s1, y1, d1), P(s0, y1, d1)], F.U)
    if 'bottom' not in skip: face(m, [P(s0, y0, d0), P(s1, y0, d0), P(s1, y0, d1), P(s0, y0, d1)], -F.U)


def prism(m, poly, y0, y1, top=True, bottom=False, sides=True, inward=False, top_m=None):
    """vertical prism over a game-coord polygon"""
    n = len(poly); cx = sum(p[0] for p in poly) / n; cz = sum(p[1] for p in poly) / n
    if sides:
        for i in range(n):
            p, q = poly[i], poly[(i + 1) % n]
            mx, mz = (p[0] + q[0]) / 2 - cx, (p[1] + q[1]) / 2 - cz
            nr = Vector((mx, -mz, 0)) * (-1 if inward else 1)
            face(m, [bl(p, y0), bl(q, y0), bl(q, y1), bl(p, y1)], nr)
    if top: face(top_m or m, [bl(p, y1) for p in poly], (0, 0, 1))
    if bottom: face(m, [bl(p, y0) for p in poly], (0, 0, -1))


def annulus(m, outer, inner, y, up=True):
    n = len(outer)
    for i in range(n):
        j = (i + 1) % n
        face(m, [bl(outer[i], y), bl(outer[j], y), bl(inner[j], y), bl(inner[i], y)], (0, 0, 1 if up else -1))


def ring(m, off_out, off_in, y0, y1, top=True, bottom=True, top_m=None, poly=None):
    """projecting band round the building: outer faces at off_out, top/bottom annuli back to off_in"""
    base = poly or RING
    o = offset_poly(base, off_out); i_ = offset_poly(base, off_in)
    prism(m, o, y0, y1, top=False)
    if top: annulus(top_m or m, o, i_, y1, True)
    if bottom: annulus(m, o, i_, y0, False)


def wall_holes(m, F, s0, s1, y0, y1, holes, d=0.0, nrm=None):
    """flat wall rectangle with rectangular holes (s0,s1,y0,y1), decomposed into column strips"""
    hs = [(max(a, s0), min(b, s1), c, e) for (a, b, c, e) in holes if b > s0 and a < s1]
    xs = sorted(set([s0, s1] + [h[0] for h in hs] + [h[1] for h in hs]))
    for xa, xb in zip(xs, xs[1:]):
        if xb - xa < 1e-6: continue
        cov = sorted((h[2], h[3]) for h in hs if h[0] <= xa + 1e-6 and h[1] >= xb - 1e-6)
        y = y0
        for c, e in cov:
            if c > y + 1e-6: quadF(m, F, xa, xb, y, min(c, y1), d, nrm)
            y = max(y, e)
        if y1 > y + 1e-6: quadF(m, F, xa, xb, y, y1, d, nrm)


def reveal(F, s0, s1, y0, y1, d0, d1, jamb, head=None, sill=None, skip=()):
    """inner faces of a rectangular opening between depths d0 (outer) and d1 (inner, more negative)"""
    P = F.P
    if 'left' not in skip: face(jamb, [P(s0, y0, d0), P(s0, y0, d1), P(s0, y1, d1), P(s0, y1, d0)], F.T)
    if 'right' not in skip: face(jamb, [P(s1, y0, d0), P(s1, y0, d1), P(s1, y1, d1), P(s1, y1, d0)], -F.T)
    if 'head' not in skip: face(head or jamb, [P(s0, y1, d0), P(s1, y1, d0), P(s1, y1, d1), P(s0, y1, d1)], -F.U)
    if 'sill' not in skip: face(sill or jamb, [P(s0, y0, d0), P(s1, y0, d0), P(s1, y0, d1), P(s0, y0, d1)], F.U)


def tube(m, p0, p1, r, seg=8, caps=False):
    p0, p1 = Vector(p0), Vector(p1); ax = (p1 - p0).normalized()
    u = ax.cross(Vector((0, 0, 1)) if abs(ax.z) < 0.9 else Vector((1, 0, 0))).normalized(); v = ax.cross(u)
    ring0 = [p0 + (u * math.cos(2 * math.pi * k / seg) + v * math.sin(2 * math.pi * k / seg)) * r for k in range(seg)]
    ring1 = [p + (p1 - p0) for p in ring0]
    for k in range(seg):
        j = (k + 1) % seg; mid = (ring0[k] + ring0[j]) / 2 - p0
        face(m, [ring0[k], ring0[j], ring1[j], ring1[k]], mid - ax * mid.dot(ax))
    if caps:
        face(m, ring1, ax); face(m, ring0, -ax)


def frustum(m, F, s, y0, y1, d, w0, w1):
    """square frustum (lantern cap): bottom w0, top w1, centred on (s, d)"""
    b = [F.P(s - w0 / 2, y0, d - w0 / 2), F.P(s + w0 / 2, y0, d - w0 / 2), F.P(s + w0 / 2, y0, d + w0 / 2), F.P(s - w0 / 2, y0, d + w0 / 2)]
    t = [F.P(s - w1 / 2, y1, d - w1 / 2), F.P(s + w1 / 2, y1, d - w1 / 2), F.P(s + w1 / 2, y1, d + w1 / 2), F.P(s - w1 / 2, y1, d + w1 / 2)]
    c = F.P(s, (y0 + y1) / 2, d)
    for i in range(4):
        j = (i + 1) % 4; nr = (b[i] + b[j] + t[i] + t[j]) / 4 - c; nr.z = 0
        face(m, [b[i], b[j], t[j], t[i]], nr + Vector((0, 0, 0.3)))
    face(m, t, (0, 0, 1)); face(m, b, (0, 0, -1))


# ------------------------------------------------------------------ materials
def srgb(h):
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c) + (1.0,)


def brick_image():
    """procedural light-grey running-bond brick (US modular 203 x 68 mm incl. 10 mm joints): 4 bricks x 8 courses"""
    W = H = 512; rng = np.random.default_rng(1947)
    img = np.zeros((H, W, 3))
    mortar = np.array([214, 213, 207]) / 255
    img[:] = mortar
    ch = H / 8; bw = W / 4; jy = 9; jx = 6
    for r in range(8):
        y0 = int(round(r * ch)); y1 = int(round((r + 1) * ch)) - jy
        off = (bw / 2) * (r % 2)
        for k in range(-1, 5):
            x0 = int(round(k * bw + off)); x1 = int(round((k + 1) * bw + off)) - jx
            tone = 1 + rng.normal(0, 0.03)
            base = np.array([200, 199, 194]) / 255 * tone
            if rng.random() < 0.18: base = base * np.array([1.03, 1.01, 0.96])        # a few buff bricks (photo 00)
            xs = np.arange(x0, x1) % W
            img[y0:y1][:, xs] = base
    img *= (1 + 0.05 * (rng.random((H, W)) - 0.5))[..., None]                       # speckle
    img = np.clip(img, 0, 1)
    name = 'brick_grey_light_tile'
    old = bpy.data.images.get(name)
    if old: bpy.data.images.remove(old)
    im = bpy.data.images.new(name, W, H)
    lin = img                                     # byte image: pixels are stored sRGB values
    im.pixels.foreach_set(np.concatenate([lin[::-1], np.ones((H, W, 1))], axis=2).astype(np.float32).ravel())
    im.file_format = 'PNG'; im.pack()
    return im


def flag_image():
    W, H = 380, 200
    img = np.zeros((H, W, 3))
    for i in range(13):
        y0, y1 = int(i * H / 13), int((i + 1) * H / 13 + 0.5)
        img[y0:y1] = np.array([178, 34, 52]) / 255 if i % 2 == 0 else np.array([242, 242, 242]) / 255
    img[:int(H * 7 / 13), :int(W * 0.4)] = np.array([60, 59, 110]) / 255
    for r in range(9):
        for k in range(6 if r % 2 == 0 else 5):
            x = int(8 + k * 25 + (12 if r % 2 else 0)); y = int(6 + r * 11.5)
            img[y:y + 4, x:x + 4] = 1
    name = 'flag_us_tile'
    old = bpy.data.images.get(name)
    if old: bpy.data.images.remove(old)
    im = bpy.data.images.new(name, W, H)
    lin = img
    im.pixels.foreach_set(np.concatenate([lin[::-1], np.ones((H, W, 1))], axis=2).astype(np.float32).ravel())
    im.file_format = 'PNG'; im.pack()
    return im


def mat(name, hexc, rough=0.8, metal=0.0, image=None, alpha=1.0, emit=None, double=False):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree; b = nt.nodes.get('Principled BSDF')
    b.inputs['Base Color'].default_value = srgb(hexc)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    if image is not None:
        tx = nt.nodes.new('ShaderNodeTexImage'); tx.image = image
        nt.links.new(tx.outputs['Color'], b.inputs['Base Color'])
    if alpha < 1:
        b.inputs['Alpha'].default_value = alpha
        try: m.surface_render_method = 'BLENDED'
        except Exception: m.blend_method = 'BLEND'
    if emit:
        b.inputs['Emission Color'].default_value = srgb(emit); b.inputs['Emission Strength'].default_value = 1.0
    m.use_backface_culling = not double
    return m


# ------------------------------------------------------------------ build
def wipe():
    for o in list(bpy.data.objects): bpy.data.objects.remove(o, do_unlink=True)
    for c in (bpy.data.meshes, bpy.data.materials, bpy.data.images, bpy.data.curves, bpy.data.fonts):
        for x in list(c):
            if x.users == 0 or c is not bpy.data.fonts: c.remove(x)


wipe()
GEO.clear()
M = {}
M['brick'] = 'brick_grey_light'; M['lime'] = 'limestone_buff'; M['gran'] = 'granite_grey'
M['sash'] = 'metal_window_light'; M['glass'] = 'glassLit_window'; M['glassd'] = 'glass_window'; M['dglass'] = 'glass_door'
M['slate'] = 'panel_slate_blue'; M['black'] = 'metal_black'; M['bronze'] = 'metal_bronze'; M['brass'] = 'metal_brass'
M['roof'] = 'roof_membrane'; M['lamp'] = 'lamp_lantern'; M['flag'] = 'flag_us'; M['hvac'] = 'metal_hvac_grey'
BR, LI, GR, SA, GL, DG, SL, BK, BZ, BS, RF, LP, FL, HV = (M[k] for k in
    ['brick', 'lime', 'gran', 'sash', 'glass', 'dglass', 'slate', 'black', 'bronze', 'brass', 'roof', 'lamp', 'flag', 'hvac'])

GD = M['glassd']
import random as _random
_rng = _random.Random(1947)

# ---------------------------------------------------------------- window units (real frames, mullions, muntins)
FRAME_W, FRAME_P = 0.07, 0.07      # perimeter frame width / projection in front of the glass
MULL_W, MUNT_W, MUNT_P = 0.06, 0.035, 0.045
FLAT_W = 0.08                      # flat grid line width (zones B/C)


def glazing(F, s0, s1, zones, depth, y_top=None, y_bot=None, mullion=True):
    """steel sash at depth: glass + frames per zone, centre mullion, horizontal muntins; grey solid transom panels
    in the gaps between zones (and from y_bot/to y_top)"""
    dg = -depth; df = dg + FRAME_P; dm = dg + MUNT_P
    ys = [z[0] for z in zones] + [z[1] for z in zones]
    lo = y_bot if y_bot is not None else min(ys); hi = y_top if y_top is not None else max(ys)
    prev = lo
    for (y0, y1, rows) in zones:
        if y0 - prev > 1e-3: box(SA, F, s0, s1, prev, y0, dg, dg + 0.09, skip=('back',))   # transom/spandrel panel
        prev = y1
        quadF(GL if _rng.random() < 0.45 else GD, F, s0, s1, y0, y1, dg)   # some rooms lit at night
        # detail by height (FACADE_CAMPAIGN.md "detail follows height"): zone A (< ~8 m) frames + mullion + muntins,
        # zone B (floor 3, 8.4-12.2) frame + main mullion, zone C (12.4+) one inset glass panel only
        zone = 'A' if y0 < 8.3 else ('B' if y0 < 12.3 else 'C')
        if zone == 'C':
            # flat light grid just in front of the glass (cheap quads): frame, centre mullion, pane rails
            dq = dg + 0.012; c = (s0 + s1) / 2
            for a_, b_ in [(s0, s0 + FRAME_W), (s1 - FRAME_W, s1), (c - MULL_W / 2, c + MULL_W / 2)]:
                quadF(SA, F, a_, b_, y0, y1, dq)
            for y in [y0 + FRAME_W / 2, y1 - FRAME_W / 2] + [y0 + (y1 - y0) * r / rows for r in range(1, rows)]:
                quadF(SA, F, s0 + FRAME_W, s1 - FRAME_W, y - FLAT_W / 2, y + FLAT_W / 2, dq)
            continue
        box(SA, F, s0, s0 + FRAME_W, y0, y1, dg, df, skip=('back', 'top', 'bottom'))
        box(SA, F, s1 - FRAME_W, s1, y0, y1, dg, df, skip=('back', 'top', 'bottom'))
        box(SA, F, s0 + FRAME_W, s1 - FRAME_W, y1 - FRAME_W, y1, dg, df, skip=('back', 'left', 'right'))
        box(SA, F, s0 + FRAME_W, s1 - FRAME_W, y0, y0 + FRAME_W, dg, df, skip=('back', 'left', 'right'))
        c = (s0 + s1) / 2
        if mullion: box(SA, F, c - MULL_W / 2, c + MULL_W / 2, y0 + FRAME_W, y1 - FRAME_W, dg, df, skip=('back', 'top', 'bottom'))
        if zone == 'B':
            for r in range(1, rows):                                   # flat pane rails
                y = y0 + (y1 - y0) * r / rows
                quadF(SA, F, s0 + FRAME_W, s1 - FRAME_W, y - FLAT_W / 2, y + FLAT_W / 2, dg + 0.012)
            continue
        for r in range(1, rows):
            y = y0 + (y1 - y0) * r / rows
            if mullion:
                box(SA, F, s0 + FRAME_W, c - MULL_W / 2, y - MUNT_W / 2, y + MUNT_W / 2, dg, dm, skip=('back', 'left', 'right'))
                box(SA, F, c + MULL_W / 2, s1 - FRAME_W, y - MUNT_W / 2, y + MUNT_W / 2, dg, dm, skip=('back', 'left', 'right'))
            else:
                box(SA, F, s0 + FRAME_W, s1 - FRAME_W, y - MUNT_W / 2, y + MUNT_W / 2, dg, dm, skip=('back', 'left', 'right'))
    if hi - prev > 1e-3: box(SA, F, s0, s1, prev, hi, dg, dg + 0.09, skip=('back',))


def strip(F, s0, s1, y0, y1, zones, depth, sill=LI):
    """recessed full-height window strip: brick jambs + head, stone sill, steel glazing"""
    reveal(F, s0, s1, y0, y1, 0, -depth, BR, head=BR, sill=sill)
    glazing(F, s0, s1, zones, depth, y_top=y1, y_bot=y0)


def basement_window(F, c, w=1.5, y0=0.5, y1=1.7, depth=0.2):
    reveal(F, c - w / 2, c + w / 2, y0, y1, 0, -depth, BR, sill=LI)
    box(LI, F, c - w / 2 - 0.05, c + w / 2 + 0.05, y0 - 0.08, y0, -0.02, 0.05, skip=('back',))
    glazing(F, c - w / 2, c + w / 2, [(y0, y1, 2)], depth)


# ---------------------------------------------------------------- NORTH (front, Krentzman Quad / Huntington Ave side)
F = FN
holes = []
for k in range(11):
    c = cK(k); s0, s1 = c - SW_ / 2, c + SW_ / 2
    if 4 <= k <= 6: holes.append((s0, s1, TER, STRIP_Y1))
    else:
        holes.append((s0, s1, STRIP_Y0, STRIP_Y1)); holes.append((c - 0.75, c + 0.75, 0.5, 1.7))
wall_holes(BR, F, 0, F.L, 0, WALL_TOP, holes)
for k in range(11):
    c = cK(k); s0, s1 = c - SW_ / 2, c + SW_ / 2
    if 4 <= k <= 6:
        continue
    strip(F, s0, s1, STRIP_Y0, STRIP_Y1, ZONES, 0.30)
    basement_window(F, c)
# stone water table under the outer strips (= their sill), runs round the corners onto the end facades
ent_l, ent_r = cK(4) - SW_ / 2 - 1.15, cK(6) + SW_ / 2 + 1.15        # outer edges of the piers flanking the entrance
for a, b in [(-0.07, ent_l), (ent_r, F.L + 0.07)]:
    box(LI, F, a, b, 2.22, STRIP_Y0, 0, 0.07, skip=('back',))

# entrance bays (k = 4, 5, 6): recessed slate panel with a bronze glass double door + transom, glazing above
DP = -0.30                     # panel plane (= glazing plane)
DD = -0.48                     # door plane
for k in (4, 5, 6):
    c = cK(k); s0, s1 = c - SW_ / 2, c + SW_ / 2
    reveal(F, s0, s1, TER, STRIP_Y1, 0, DP, BR, head=BR, skip=('sill',))
    face(GR, [F.P(s0, TER, 0), F.P(s1, TER, 0), F.P(s1, TER, DP), F.P(s0, TER, DP)], F.U)     # recess floor
    l, r = c - DOOR_W / 2 - 0.06, c + DOOR_W / 2 + 0.06
    wall_holes(SL, F, s0, s1, TER, 6.6, [(l, r, TER, TER + DOOR_H + 0.06)], d=DP)
    # architrave round the door + panel border mouldings (refs 00/02)
    box(SL, F, l - 0.10, l, TER, TER + DOOR_H + 0.16, DP, DP + 0.03, skip=('back',))
    box(SL, F, r, r + 0.10, TER, TER + DOOR_H + 0.16, DP, DP + 0.03, skip=('back',))
    box(SL, F, l, r, TER + DOOR_H + 0.06, TER + DOOR_H + 0.16, DP, DP + 0.03, skip=('back',))
    box(SL, F, s0, s1, 6.45, 6.6, DP, DP + 0.04, skip=('back',))
    glazing(F, s0, s1, ZONES_ENT, -DP, y_top=STRIP_Y1, y_bot=6.6)
    # door opening through the wall (reveal DP..DD), door frame, leaves, transom
    reveal(F, l, r, TER, TER + DOOR_H + 0.06, DP, DD, SL, skip=('sill',))
    face(GR, [F.P(l, TER, DP), F.P(r, TER, DP), F.P(r, TER, DD), F.P(l, TER, DD)], F.U)
    hw = DOOR_W / 2
    quadF(DG, F, c - hw, c + hw, TER, TER + 2.45, DD + 0.02)                         # leaves (glass)
    quadF(DG, F, c - hw, c + hw, TER + 2.55, TER + DOOR_H, DD + 0.02)                # transom (2 lights)
    f0, f1 = DD, DD + 0.10
    box(BZ, F, l, c - hw, TER, TER + DOOR_H + 0.06, f0, f1)                           # jambs
    box(BZ, F, c + hw, r, TER, TER + DOOR_H + 0.06, f0, f1)
    box(BZ, F, c - hw, c + hw, TER + DOOR_H, TER + DOOR_H + 0.06, f0, f1, skip=('top',))   # head
    box(BZ, F, c - hw, c + hw, TER + 2.45, TER + 2.55, f0, f1)                        # transom bar
    box(BZ, F, c - 0.02, c + 0.02, TER + 2.55, TER + DOOR_H, f0, f1 - 0.02, skip=('top', 'bottom'))
    for e0, e1 in [(c - hw, c - hw + 0.11), (c - 0.11, c + 0.11), (c + hw - 0.11, c + hw)]:   # leaf stiles
        box(BZ, F, e0, e1, TER, TER + 2.45, f0 + 0.01, f1 - 0.01, skip=('top', 'bottom', 'back'))
    for side in (-1, 1):
        a0, a1 = (c - hw + 0.11, c - 0.11) if side < 0 else (c + 0.11, c + hw - 0.11)
        box(BZ, F, a0, a1, TER, TER + 0.28, f0 + 0.01, f1 - 0.01, skip=('back', 'bottom'))    # bottom rail
        box(BZ, F, a0, a1, TER + 2.33, TER + 2.45, f0 + 0.01, f1 - 0.01, skip=('back',))      # top rail
        box(BS, F, a0 + 0.06, a1 - 0.06, TER + 1.0, TER + 1.04, f1 - 0.01, f1 + 0.05, skip=('back',))   # push bar
    if k == 5:
        pass  # lettering below

# granite pier bases at the entrance (4 piers k3|4 .. k6|7), refs 00/02
for k in range(3, 7):
    p0, p1 = cK(k) + SW_ / 2, cK(k + 1) - SW_ / 2
    box(GR, F, p0 - (0.07 if k == 3 else 0), p1 + (0.07 if k == 6 else 0), TER - 0.1, TER + 0.9, 0, 0.04, skip=('back',))

# ---------------------------------------------------------------- end facades W / E: plain 5.2 m north corner + 4 strips
SIDE_STRIPS = [6.4, 10.2, 14.0, 17.8]
for F, from_n in [(FW, lambda s, L: s), (FE, lambda s, L: L - s)]:
    cs = [from_n(sn, F.L) for sn in SIDE_STRIPS]
    holes = []
    for c in cs:
        holes += [(c - 1.2, c + 1.2, STRIP_Y0, STRIP_Y1), (c - 0.75, c + 0.75, 0.5, 1.7)]
    wall_holes(BR, F, 0, F.L, 0, WALL_TOP, holes)
    for c in cs:
        strip(F, c - 1.2, c + 1.2, STRIP_Y0, STRIP_Y1, ZONES, 0.35)
        basement_window(F, c)
    box(LI, F, -0.07, F.L + 0.07, 2.22, STRIP_Y0, 0, 0.07, skip=('back',))

# ---------------------------------------------------------------- SOUTH (party wall above Blackman Auditorium; unverified)
F = FS
cs = [F.L / 2 + (k - 5) * PITCH for k in range(11)]
wall_holes(BR, F, 0, F.L, 0, WALL_TOP, [(c - SW_ / 2, c + SW_ / 2, 12.4, STRIP_Y1) for c in cs])
for c in cs:
    strip(F, c - SW_ / 2, c + SW_ / 2, 12.4, STRIP_Y1, [(12.4, 16.85, 6)], 0.25)

# ---------------------------------------------------------------- frieze lettering, plaque
FONT = None
for fp in ['/usr/share/fonts/truetype/liberation/LiberationSerif-Regular.ttf', '/usr/share/fonts/truetype/freefont/FreeSerif.ttf']:
    if os.path.exists(fp): FONT = bpy.data.fonts.load(fp); break


def letters(F, text, s0, s1, y_base, cap, d, m, spacing=1.0):
    """text as real geometry (flat letter faces), fitted between s0 and s1, cap height cap, at depth d"""
    cu = bpy.data.curves.new('txt', 'FONT'); cu.body = text
    if FONT: cu.font = FONT
    cu.size = 1.0; cu.space_character = spacing; cu.resolution_u = 2; cu.fill_mode = 'FRONT'
    ob = bpy.data.objects.new('txt', cu); bpy.context.scene.collection.objects.link(ob)
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(ob.evaluated_get(dg))
    xs = [v.co.x for v in me.vertices]; ys = [v.co.y for v in me.vertices]
    capk = cap / 0.66                                    # Liberation Serif cap height = 0.66 em
    sx = (s1 - s0) / (max(xs) - min(xs)); x0 = min(xs)
    print("letters", text, "x-scale", round(sx, 3), "y-scale", round(capk, 3))
    bm = bmesh.new(); bm.from_mesh(me)
    bmesh.ops.triangulate(bm, faces=bm.faces[:])                 # concave glyph n-gons -> triangles
    for fc in bm.faces:
        pts = [F.P(s0 + (v.co.x - x0) * sx, y_base + v.co.y * capk, d) for v in fc.verts]
        face(m, pts, F.N)
    bm.free(); bpy.data.objects.remove(ob); bpy.data.curves.remove(cu); bpy.data.meshes.remove(me)


# measured on refs/00 (scale 0.0545 m/px, frieze centre 18.0 m): NORTHEASTERN MID-10.28..MID-0.22, UNIVERSITY MID+1.57..MID+9.68
letters(FN, 'NORTHEASTERN', MID - 10.28, MID - 0.22, 18.0 - 0.31, 0.62, 0.006, BK, 1.8)
letters(FN, 'UNIVERSITY', MID + 1.57, MID + 9.68, 18.0 - 0.31, 0.62, 0.006, BK, 1.85)
c5 = cK(5)
letters(FN, 'ELL HALL', c5 - 0.55, c5 + 0.55, 5.46, 0.17, DP + 0.012, BS, 1.3)
letters(FN, '346', c5 - 0.17, c5 + 0.17, TER + 2.80, 0.15, DD + 0.035, BS, 1.0)

# ---------------------------------------------------------------- wall lanterns (black, on the 4 piers flanking the doors)
def lantern(F, s, y):
    box(BK, F, s - 0.07, s + 0.07, y - 0.10, y + 0.34, 0, 0.04, skip=('back',))       # wall plate
    box(BK, F, s - 0.03, s + 0.03, y + 0.25, y + 0.31, 0.04, 0.38, skip=('back',))    # bracket arm
    tube(BK, F.P(s, y + 0.06, 0.04), F.P(s, y + 0.27, 0.30), 0.015, 6)                 # brace
    box(LP, F, s - 0.11, s + 0.11, y - 0.18, y + 0.20, 0.26, 0.48)                     # glass body
    for ds, dd in [(-0.12, 0.25), (0.12, 0.25), (-0.12, 0.49), (0.12, 0.49)]:          # corner posts
        box(BK, F, s + ds - 0.015, s + ds + 0.015, y - 0.2, y + 0.22, dd - 0.015, dd + 0.015, skip=('top', 'bottom'))
    frustum(BK, F, s, y + 0.20, y + 0.40, 0.37, 0.36, 0.08)                              # roof
    box(BK, F, s - 0.15, s + 0.15, y - 0.25, y - 0.18, 0.22, 0.52)                     # base
    frustum(BK, F, s, y - 0.40, y - 0.25, 0.37, 0.04, 0.16)                              # bottom finial
    tube(BK, F.P(s, y + 0.40, 0.37), F.P(s, y + 0.52, 0.37), 0.015, 6, caps=True)


for k in range(3, 7):
    lantern(FN, cK(k) + PITCH / 2, 5.0)

# ---------------------------------------------------------------- entrance terrace, steps, cheek blocks, handrails
# (dimensions = the walkable in src/world/b/core/ell-hall.js: half width 5.5, landing 2.6, 9 x 0.16 / 0.35)
F = FN
HALF, LAND, RISE, RUN, NST = 5.5, 2.6, 0.16, 0.35, 9
s0, s1 = MID - HALF, MID + HALF
box(GR, F, s0, s1, 0, TER, 0, LAND, skip=('back', 'bottom', 'left', 'right'))
for j in range(1, NST + 1):
    box(GR, F, s0, s1, 0, TER - j * RISE, LAND + (j - 1) * RUN, LAND + j * RUN, skip=('back', 'bottom', 'left', 'right'))
DEND = LAND + NST * RUN
for a, b in [(s0 - 1.1, s0), (s1, s1 + 1.1)]:
    box(GR, F, a, b, 0, TER + 0.85, 0, 3.4, skip=('back', 'bottom'))
    box(LI, F, a - 0.04, b + 0.04, TER + 0.85, TER + 0.97, -0.02, 3.44, skip=('back',))       # cap
    box(GR, F, a, b, 0, G + 0.85, 3.4, DEND + 0.4, skip=('back', 'bottom'))
    box(LI, F, a - 0.04, b + 0.04, G + 0.85, G + 0.97, 3.4, DEND + 0.44, skip=('back',))
for off in (-3.7, 0.0, 3.7):                                                                     # 3 pipe rails (aerial 01)
    s = MID + off; dA, dB = LAND - 0.3, DEND - 0.1
    yA, yB = TER + 0.9, G + 0.9 + RISE
    tube(BK, F.P(s, yA, dA), F.P(s, yB, dB), 0.025, 8)
    tube(BK, F.P(s, yA, dA - 0.9), F.P(s, yA, dA), 0.025, 8)
    for d, y0, y1 in [(dA - 0.9, TER, yA), (dA + 0.15, TER, yA), (dB, TER - NST * RISE, yB)]:
        yb = TER if d < LAND else TER - math.ceil((d - LAND) / RUN) * RISE
        tube(BK, F.P(s, yb, d), F.P(s, y1 + 0.02, d), 0.022, 6)

# ---------------------------------------------------------------- lobby vestibule behind the doors (walkable; husky statue)
lo, hi = MID - LOBBY_W / 2, MID + LOBBY_W / 2
dl0, dl1 = DD, -LOBBY_D
door_holes = [(cK(k) - DOOR_W / 2 - 0.06, cK(k) + DOOR_W / 2 + 0.06, TER, TER + DOOR_H + 0.06) for k in (4, 5, 6)]
wall_holes(LI, F, lo, hi, TER, LOBBY_H, door_holes, d=dl0, nrm=-F.N)                            # inner face of the front wall
face(GR, [F.P(lo, TER, dl0), F.P(hi, TER, dl0), F.P(hi, TER, dl1), F.P(lo, TER, dl1)], F.U)    # floor
face(RF, [F.P(lo, LOBBY_H, dl0), F.P(hi, LOBBY_H, dl0), F.P(hi, LOBBY_H, dl1), F.P(lo, LOBBY_H, dl1)], -F.U)
face(RF, [F.P(lo, LOBBY_H + 0.02, dl0), F.P(hi, LOBBY_H + 0.02, dl0), F.P(hi, LOBBY_H + 0.02, dl1), F.P(lo, LOBBY_H + 0.02, dl1)], F.U)   # shadow caster
quadF(LI, F, lo, hi, TER, LOBBY_H, dl1)                                                          # back wall (faces +N)
face(LI, [F.P(lo, TER, dl0), F.P(lo, TER, dl1), F.P(lo, LOBBY_H, dl1), F.P(lo, LOBBY_H, dl0)], F.T)
face(LI, [F.P(hi, TER, dl0), F.P(hi, TER, dl1), F.P(hi, LOBBY_H, dl1), F.P(hi, LOBBY_H, dl0)], -F.T)
box(BZ, F, lo, hi, TER, TER + 1.0, dl1, dl1 + 0.03, skip=('back',))                             # wainscot (back)
for k in (4, 5, 6):                                                                              # doors to Blackman
    c = cK(k)
    box(BZ, F, c - 0.95, c + 0.95, TER, TER + 2.7, dl1 + 0.03, dl1 + 0.06, skip=('back',))
    box(BS, F, c - 0.6, c + 0.6, TER + 2.75, TER + 2.95, dl1, dl1 + 0.04, skip=('back',))
for side in (lo, hi):
    sg = 1 if side == lo else -1
    for d0_, d1_ in [(dl1, dl0)]:
        face(BZ, [F.P(side + sg * 0.03, TER, d0_), F.P(side + sg * 0.03, TER, d1_), F.P(side + sg * 0.03, TER + 1.0, d1_), F.P(side + sg * 0.03, TER + 1.0, d0_)], F.T * sg)

# ---------------------------------------------------------------- cornice, main roof
# refs/00 (below): light stone band 18.75-19.2 under a dark fascia with a shadowed soffit; aerial 01 (above): the white
# membrane runs to the cornice edge, thin dark metal edge
ring(LI, 0.05, 0.0, WALL_TOP, 18.92, top=False)                    # light stone band (0.27 m)
ring(LI, 0.45, 0.05, 18.92, 18.94, top=False, bottom=True)         # soffit (reads dark: shadow)
ring(BK, 0.45, 0.0, 18.94, TOP, top=False, bottom=False)           # dark metal fascia (0.56 m)
ring(BK, 0.47, 0.30, TOP, TOP + 0.04, top=True, bottom=True)       # metal edge / gravel stop
annulus(RF, offset_poly(RING, 0.30), offset_poly(RING, -SB), TOP)  # membrane to the edge

# ---------------------------------------------------------------- attic (brick ring set back 4.0 m, stone top band, coping)
inner = offset_poly(RING, -SB)
prism(BR, inner, TOP - 0.06, ATTIC - 0.4, top=False)
prism(LI, inner, ATTIC - 0.4, ATTIC, top=False)
ring(BK, 0.05, -0.35, ATTIC, ATTIC + 0.1, top=True, bottom=True, poly=inner)
YIN = 20.1
prism(LI, offset_poly(inner, -0.3), YIN, ATTIC, top=False, inward=True)
face(RF, [bl(p, YIN) for p in offset_poly(inner, -0.3)], (0, 0, 1))

# rooftop (aerial 01 / Esri): brick bulkhead penthouse (east-rear), long grey AHU, copper units + duct, dark units, flagpole
F = FN
dR = -(20.8 - SB)
# top 23.6: one storey over the attic roof (aerial 01) and hidden behind the attic from the quad (refs/00)
box(BR, F, SB + 0.3, SB + 7.0, YIN, 23.6, dR + 0.3, dR + 5.0, skip=('bottom',))
box(LI, F, SB + 0.25, SB + 7.05, 23.6, 23.72, dR + 0.25, dR + 5.05, skip=('bottom',))
box(BK, F, SB + 2.2, SB + 3.3, YIN, YIN + 2.2, dR + 5.0, dR + 5.04, skip=('back', 'bottom'))    # bulkhead door
box(HV, F, SB + 4.5, SB + 6.0, 23.72, 24.3, dR + 1.0, dR + 2.0, skip=('bottom',))
# AHU: aerial 01 puts its east end ~2 m east of the flagpole (s 23.6) and its west end ~8 m west of it
box(HV, F, 23.3, 31.8, YIN, YIN + 2.3, dR + 1.2, dR + 3.7, skip=('bottom',))                   # long AHU
box(HV, F, 21.3, 23.3, YIN, YIN + 2.6, dR + 1.2, dR + 3.7, skip=('bottom',))                   # fan section
for k_ in range(4):
    tube(BK, F.P(21.8 + (k_ % 2) * 1.0, YIN + 2.6, dR + 1.8 + (k_ // 2) * 1.3), F.P(21.8 + (k_ % 2) * 1.0, YIN + 2.75, dR + 1.8 + (k_ // 2) * 1.3), 0.4, 10, caps=True)
for q in range(6):
    box(BK, F, 23.9 + q * 1.4, 23.98 + q * 1.4, YIN + 0.1, YIN + 2.25, dR + 3.7, dR + 3.74, skip=('back',))
for (a, b, d0, d1, h) in [(14.0, 16.4, -11.5, -9.6, 0.9), (16.8, 18.6, -12.2, -10.4, 1.1), (19.2, 22.8, -10.6, -9.2, 0.8),
                          (23.4, 25.6, -12.0, -10.2, 1.0), (26.2, 28.4, -11.4, -9.8, 0.9), (15.0, 26.5, -12.9, -12.3, 0.45)]:
    box(BZ, F, a, b, YIN, YIN + h, d0, d1, skip=('bottom',))
box(BZ, F, 28.8, 30.4, YIN, YIN + 0.9, -12.6, -11.0, skip=('bottom',))
box(BK, F, 30.6, 33.0, YIN, YIN + 1.4, -11.8, -9.6, skip=('bottom',))
box(HV, F, 33.2, 34.4, YIN, YIN + 0.9, -9.6, -8.4, skip=('bottom',))
box(HV, F, 36.4, 37.6, YIN, YIN + 1.0, -8.6, -7.4, skip=('bottom',))
fp = F.P(MID + 0.4, YIN, -9.0)
tube(HV, fp, fp + Vector((0, 0, 30.5 - YIN)), 0.07, 8)
tube(HV, fp + Vector((0, 0, 30.5 - YIN)), fp + Vector((0, 0, 30.62 - YIN)), 0.1, 8, caps=True)
# US flag (procedural), flying toward -s, slight wave
W_, H_, ytop = 2.6, 1.37, 30.35
for i in range(6):
    a = MID + 0.4 - W_ * i / 6; b = MID + 0.4 - W_ * (i + 1) / 6
    wa, wb = math.sin(i * 1.3) * 0.12, math.sin((i + 1) * 1.3) * 0.12
    u0, u1 = i / 6, (i + 1) / 6
    face(FL, [F.P(a, ytop - H_, -9.0 + wa), F.P(b, ytop - H_, -9.0 + wb), F.P(b, ytop, -9.0 + wb), F.P(a, ytop, -9.0 + wa)],
         None, uv=[(u0, 0), (u1, 0), (u1, 1), (u0, 1)])

# ------------------------------------------------------------------ materials + objects
brick_img = brick_image(); flag_img = flag_image()
MATS = {
    BR: mat(BR, '#c8c7c2', 0.9, 0.0, image=brick_img),
    LI: mat(LI, '#c4c0b4', 0.8),
    GR: mat(GR, '#b3b1ab', 0.7),
    SA: mat(SA, '#cdd1d3', 0.45, 0.2),                                 # white-grey steel sash (refs 00/02)
    GL: mat(GL, '#55616a', 0.08, 0.2),
    GD: mat(GD, '#55616a', 0.08, 0.2),
    DG: mat(DG, '#1c2226', 0.04, 0.6, alpha=0.42),
    SL: mat(SL, '#36414c', 0.5, 0.3),
    BK: mat(BK, '#33383d', 0.5, 0.4),
    BZ: mat(BZ, '#5a3e2b', 0.45, 0.55),
    BS: mat(BS, '#c2a463', 0.35, 0.8),
    RF: mat(RF, '#d2d2cd', 0.9),
    LP: mat(LP, '#d9cfb4', 0.3, 0.0, emit='#ffd08a'),
    FL: mat(FL, '#ffffff', 0.8, 0.0, image=flag_img, double=True),
    HV: mat(HV, '#a9aca9', 0.55, 0.35),
}
MATS[BR]['neuNote'] = 'procedural brick tile 0.8128 x 0.5419 m (4 bricks x 8 courses); phase-2 PBR target'
TILE = {BR: (0.8128, 0.5419)}

root = bpy.data.objects.new('b-core-ell-hall', None)
bpy.context.scene.collection.objects.link(root)
stats = {}
for name, g in GEO.items():
    me = bpy.data.meshes.new('ell-hall_' + name)
    me.from_pydata([tuple(v) for v in g['v']], [], g['f'])
    me.update()
    uvl = me.uv_layers.new(name='UVMap')
    tw, th = TILE.get(name, (1.0, 1.0))
    for pi, p in enumerate(me.polygons):
        if pi in g['uv']:
            for li, uv in zip(p.loop_indices, g['uv'][pi]): uvl.data[li].uv = uv
            continue
        n = p.normal
        for li in p.loop_indices:
            co = me.vertices[me.loops[li].vertex_index].co
            if abs(n.z) > 0.7: u, v = co.x / tw, co.y / th
            else:
                h = Vector((-n.y, n.x, 0)).normalized(); u, v = co.dot(h) / tw, co.z / th
            uvl.data[li].uv = (u, v)
    me.materials.append(MATS[name])
    ob = bpy.data.objects.new('ell-hall_' + name, me); ob.parent = root
    bpy.context.scene.collection.objects.link(ob)
    stats[name] = sum(len(p.vertices) - 2 for p in me.polygons)
for k, v in sorted(stats.items(), key=lambda x: -x[1]): print(f'  {k:22s} {v:7d} tris')
print('TOTAL tris', sum(stats.values()), 'materials', len(stats))
bpy.ops.wm.save_mainfile()
print('saved', bpy.data.filepath)
