"""Dodge Hall (324 Huntington Ave) - facade campaign 2026-12-23: every exterior facade as real geometry.
Headless, re-runnable, rebuilds the whole building from scratch (no photo textures, no window bitmaps):
  blender -b assets/blender/core/dodge-hall.blend --python research/buildings/dodge-hall/facades.py
  blender -b assets/blender/core/dodge-hall.blend --python tools/blender/blend2glb.py -- assets/glb/core/dodge-hall.glb
Spec and the source of every number: research/buildings/dodge-hall/spec.md ("Facade campaign" section).

Coordinates: geometry is written in GAME coords (x east, y up, z south, metres) and converted to Blender
(X = x, Y = -z, Z = y) when the meshes are made. Facade frames: edge a->b of the OSM footprint, a = left end seen
from outside, u = metres from a, d = metres outward from the wall face (negative = into the wall), y = height.
Output: one mesh per material in collection 'dodge-hall' (objects 'dodge-hall:<material>') = one draw call each."""
import bpy, bmesh, math, os, random
import numpy as np
from mathutils import Vector

random.seed(324)
OUT = os.path.abspath('assets/blender/core/dodge-hall.blend')
FONT_SERIF = '/usr/share/fonts/truetype/liberation/LiberationSerif-Regular.ttf'
FONT_SANS = '/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf'

# ================================================================== measurements (spec.md, facade campaign)
G = 0.15                     # quad paving / sidewalk top (site modules)
TOP = 18.45                  # parapet top (top of the dark metal coping); BPDA eaves 17.8-18.4, photo 18.5-18.65
COP0 = 18.2                  # coping bottom (brick parapet top)
ROOF = 17.6                  # roof membrane
PAR_T = 0.30                 # parapet thickness
SC0, SC1 = 17.05, 17.30      # limestone string course (6 cm proud), directly above the strip heads
HEAD = 16.90                 # window-strip heads (all facades)
SILL = 2.68                  # regular strip sills (top of the limestone sill)
NROW = 22                    # pane rows in a regular strip (Commons 2023: 22 rows of ~0.646 m)
SW = 2.36                    # strip opening width (Commons 2023: 0.63 x pitch)
DEP = 0.20                   # strip reveal depth
NRISE, RISE, RUN = 11, 0.159, 0.33        # granite stair (Commons 2023: 11 risers)
L1 = G + NRISE * RISE        # entrance landing = 1.899
LAND = 1.6                   # landing depth
STAIR_W = 14.6               # stair width between the cheek blocks
LOW_TOP, LOW_ROOF = 7.5, 7.0 # notch infill (BPDA 5.7-7.8)

# OSM w694291731 (collinear vertices dropped) and w694291732, game x,z
MAIN = [(117.8, -20.8), (143.1, -35.4), (133.1, -52.7), (124.7, -48.4), (114.4, -68.5), (121.7, -72.5), (112.1, -89.3), (86.8, -74.7)]
LOW = [(121.7, -72.5), (114.4, -68.5), (124.7, -48.4), (133.1, -52.7)]
PH_A = [(115.36, -35.57), (121.1, -38.56), (116.38, -47.68), (110.64, -44.69)]   # BPDA penthouse, top 21.5
PH_B = [(112.25, -49.42), (114.71, -50.61), (112.32, -55.55), (109.87, -54.35)]  # BPDA stair/elevator, top 23.1


# ================================================================== reset
for o in list(bpy.data.objects): bpy.data.objects.remove(o, do_unlink=True)
for c in list(bpy.data.collections): bpy.data.collections.remove(c)
for blk in (bpy.data.meshes, bpy.data.curves, bpy.data.materials, bpy.data.images, bpy.data.fonts):
    for x in list(blk):
        try: blk.remove(x)
        except Exception: pass
scene = bpy.context.scene
scene['neu_slug'] = 'dodge-hall'
scene['neu_axes'] = 'X=east Y=north Z=up, metres, origin 42.3398N 71.0892W'
COLL = bpy.data.collections.new('dodge-hall'); scene.collection.children.link(COLL)


# ================================================================== materials (plain PBR colours sampled from photos)
def lin(h):
    h = h.lstrip('#'); c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return [((x + 0.055) / 1.055) ** 2.4 if x > 0.04045 else x / 12.92 for x in c]


def brick_image():
    """procedural light-grey brick, running bond (NOT a photo). Tile = 6 bricks x 12 courses = 1.219 x 0.813 m
    (modular brick 203 mm, 3 courses = 8 in). Per-brick tone variation, mortar slightly lighter (Commons 2023)."""
    W, H, nb, nc = 512, 256, 6, 12
    rng = np.random.default_rng(11)
    img = np.ones((H, W, 3), np.float32) * (np.array([196, 194, 191], np.float32) / 255)
    bw, ch = W / nb, H / nc
    base = np.array([176, 173, 172], np.float32) / 255
    for r in range(nc):
        off = (bw / 2) * (r % 2)
        for c in range(-1, nb + 1):
            x0 = int(round(c * bw + off)); x1 = int(round((c + 1) * bw + off))
            tone = rng.normal(1.0, 0.045); warm = rng.normal(0, 0.012)
            col = base * tone * np.array([1 + warm, 1, 1 - warm])
            ys = np.arange(int(r * ch) + 2, int((r + 1) * ch) - 1)
            xs = np.arange(x0 + 2, x1 - 1) % W
            blk = np.ones((len(ys), len(xs), 3), np.float32) * col
            blk *= (1 + 0.06 * (rng.random((len(ys), len(xs))) - 0.5))[..., None]
            img[np.ix_(ys, xs)] = blk
    img = np.clip(img, 0, 1)
    im = bpy.data.images.new('brick_grey_dodge_map', W, H, alpha=False)
    srgb = img  # values above are display (sRGB) values
    im.pixels.foreach_set(np.concatenate([srgb[::-1], np.ones((H, W, 1), np.float32)], 2).ravel())
    path = os.path.abspath('.agent/dodge-hall/brick_grey_dodge_map.jpg'); os.makedirs(os.path.dirname(path), exist_ok=True)
    im.filepath_raw = path; im.file_format = 'JPEG'; scene.render.image_settings.quality = 85; im.save()
    im.pack()
    return im


def mat(name, hexcol, rough=0.85, metal=0.0, image=None, emit=None, night=None):
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes.get('Principled BSDF')
    c = lin(hexcol)
    b.inputs['Base Color'].default_value = (*c, 1)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    if image is not None:
        t = m.node_tree.nodes.new('ShaderNodeTexImage'); t.image = image
        m.node_tree.links.new(t.outputs['Color'], b.inputs['Base Color'])
    if emit:
        b.inputs['Emission Color'].default_value = (*lin(emit), 1)
        b.inputs['Emission Strength'].default_value = 0.0
    if night: m['neuNight'] = night
    m.diffuse_color = (*c, 1)
    return m


M = {
    'brick': mat('brick_grey_dodge', '#ffffff', 0.9, image=brick_image()),  # light grey brick (#bfbcbd sampled)
    'lime': mat('limestone_dodge', '#cdc3b2', 0.8),          # surrounds, sills, string course, cheek blocks
    'granite': mat('granite_dodge', '#a19792', 0.75),        # stair, base course
    'frame': mat('alu_white_dodge', '#e6e5e4', 0.45, 0.4),   # strip frames / mullions / door frames
    'dark': mat('metal_dark_dodge', '#2a2b2c', 0.55, 0.45),  # coping, rails, lanterns, fence, lettering
    'glass': mat('glass_clear_dodge', '#33403f', 0.08, 0.3), # dims at night
    'blind': mat('glassLit_blinds_dodge', '#5c6f72', 0.2, 0.1),  # panes with blinds down: warm glow at night
    'roof': mat('roof_membrane_dodge', '#d6d5d0', 0.95),
    'unit': mat('mech_unit_dodge', '#b4b8bb', 0.5, 0.4),
    'lamp': mat('lamp_lantern_dodge', '#8a8370', 0.3, emit='#ffd08a',
                night="{'day': ['#ffd08a', 0.05], 'night': ['#ffd08a', 2.25], 't0': 0, 't1': 1}"),
}
BRICK_TILE = (1.219, 0.813)

# ================================================================== geometry accumulators (game coords)
ACC = {k: ([], []) for k in M}


def newell(pts):
    n = np.zeros(3)
    for i in range(len(pts)):
        p, q = pts[i], pts[(i + 1) % len(pts)]
        n += ((p[1] - q[1]) * (p[2] + q[2]), (p[2] - q[2]) * (p[0] + q[0]), (p[0] - q[0]) * (p[1] + q[1]))
    return n


def face(mk, pts, want=None):
    """polygon (game coords); with want (a direction), the winding is flipped if its normal points away from it"""
    if want is not None and float(newell(pts) @ np.array(want, float)) < 0: pts = list(pts)[::-1]
    v, f = ACC[mk]
    i0 = len(v); v.extend(tuple(p) for p in pts); f.append(tuple(range(i0, i0 + len(pts))))


class Fr:
    """facade frame on edge a->b (game x,z); outward normal n = (-t_z, t_x)"""
    def __init__(s, a, b):
        s.a = np.array(a, float); s.b = np.array(b, float)
        d = s.b - s.a; s.L = float(np.hypot(*d)); s.t = d / s.L; s.n = np.array([-s.t[1], s.t[0]])

    def P(s, u, y, d=0.0):
        p = s.a + s.t * u + s.n * d
        return (float(p[0]), float(y), float(p[1]))


def box(mk, F, u0, u1, y0, y1, d0, d1, skip=(), only=None):
    if u1 < u0: u0, u1 = u1, u0
    if y1 < y0: y0, y1 = y1, y0
    if d1 < d0: d0, d1 = d1, d0
    P = F.P
    fs = {
        'front': [P(u0, y0, d1), P(u1, y0, d1), P(u1, y1, d1), P(u0, y1, d1)],
        'back': [P(u1, y0, d0), P(u0, y0, d0), P(u0, y1, d0), P(u1, y1, d0)],
        'top': [P(u0, y1, d1), P(u1, y1, d1), P(u1, y1, d0), P(u0, y1, d0)],
        'bottom': [P(u0, y0, d0), P(u1, y0, d0), P(u1, y0, d1), P(u0, y0, d1)],
        'right': [P(u1, y0, d1), P(u1, y0, d0), P(u1, y1, d0), P(u1, y1, d1)],
        'left': [P(u0, y0, d0), P(u0, y0, d1), P(u0, y1, d1), P(u0, y1, d0)],
    }
    for k, q in fs.items():
        if (only is not None and k not in only) or k in skip: continue
        face(mk, q)


def rect(mk, F, u0, u1, y0, y1, d=0.0):
    face(mk, [F.P(u0, y0, d), F.P(u1, y0, d), F.P(u1, y1, d), F.P(u0, y1, d)])


def signed_area(poly):
    return sum(poly[i][0] * poly[(i + 1) % len(poly)][1] - poly[(i + 1) % len(poly)][0] * poly[i][1] for i in range(len(poly)))


REF_SIGN = math.copysign(1, signed_area(MAIN))   # MAIN's orientation: Fr(a,b).n points outward


def orient(poly):
    return list(poly) if math.copysign(1, signed_area(poly)) == REF_SIGN else list(poly)[::-1]


def offset(poly, d):
    """miter offset of an oriented polygon, d > 0 outward"""
    poly = orient(poly); n = len(poly); out = []
    for i in range(n):
        p0, p1, p2 = np.array(poly[i - 1]), np.array(poly[i]), np.array(poly[(i + 1) % n])
        n1 = Fr(p0, p1).n; n2 = Fr(p1, p2).n
        k = 1 + float(n1 @ n2)
        out.append(tuple(p1 + d * (n1 + n2) / k))
    return out


def cap(mk, poly, y, up=True):
    face(mk, [(p[0], y, p[1]) for p in poly], want=(0, 1 if up else -1, 0))


def prism(mk, poly, y0, y1, top=True, bottom=False, topmk=None):
    poly = orient(poly)
    for i in range(len(poly)):
        F = Fr(poly[i], poly[(i + 1) % len(poly)])
        rect(mk, F, 0, F.L, y0, y1)
    if top: cap(topmk or mk, poly, y1, True)
    if bottom: cap(mk, poly, y0, False)


# ================================================================== facade walls with openings
class Wall:
    """the brick face of one facade run (frame F, u in [u0,u1], y in [y0,y1]) minus rectangular openings"""
    def __init__(s, F, u0, u1, y0, y1, mk='brick'):
        s.F, s.u0, s.u1, s.y0, s.y1, s.mk = F, u0, u1, y0, y1, mk
        s.ops = []

    def opening(s, u0, u1, y0, y1, depth, reveal='brick', sill=None, head=None):
        s.ops.append((u0, u1, y0, y1))
        F = s.F
        box(reveal, F, u0 - 0.01, u0, y0, y1, -depth, 0, only={'right'})
        box(reveal, F, u1, u1 + 0.01, y0, y1, -depth, 0, only={'left'})
        box(head or reveal, F, u0, u1, y1, y1 + 0.01, -depth, 0, only={'bottom'})
        box(sill or reveal, F, u0, u1, y0 - 0.01, y0, -depth, 0, only={'top'})

    def build(s):
        us = sorted({s.u0, s.u1} | {min(max(u, s.u0), s.u1) for o in s.ops for u in (o[0], o[1])})
        cells = []
        for ua, ub in zip(us[:-1], us[1:]):
            if ub - ua < 1e-6: continue
            um = (ua + ub) / 2
            cuts = sorted((o[2], o[3]) for o in s.ops if o[0] < um < o[1])
            y = s.y0
            for c0, c1 in cuts:
                if c0 > y + 1e-6: cells.append([ua, ub, y, min(c0, s.y1)])
                y = max(y, c1)
            if y < s.y1 - 1e-6: cells.append([ua, ub, y, s.y1])
        merged = []
        for c in cells:
            for m in merged:
                if abs(m[1] - c[0]) < 1e-6 and abs(m[2] - c[2]) < 1e-6 and abs(m[3] - c[3]) < 1e-6:
                    m[1] = c[1]; break
            else:
                merged.append(c)
        for ua, ub, ya, yb in merged:
            rect(s.mk, s.F, ua, ub, ya, yb)


# ================================================================== window strips (frames, mullions, rails, panes)
ZONE_A, ZONE_C = 8.0, 12.0   # detail by height (FACADE_CAMPAIGN.md): full detail below 8 m, relief + colour above 12 m


def blind_pattern(cols, ys):
    """per column, a few short runs of panes with blinds down. Commons 2023: almost all panes read as uniform dark
    glass; pale ones are rare (<= 10 %) and mostly in the lower part of the strips. ys = pane centre heights."""
    out = []
    for c in range(len(cols)):
        col, r = [], 0
        while r < len(ys):
            n = random.randint(1, 3)
            p = 0.11 if ys[r] < ZONE_A else 0.03
            col += [random.random() < p] * n; r += n
        out.append(col[:len(ys)])
    return out


def glazing(F, u0, u1, y0, y1, cols, rows, depth, fw=0.09, mw=None, rw=0.08, heavy=()):
    """frame + mullions + transom rails + panes inside an opening. cols = list of column widths (sum = u1-u0-2fw
    minus mullions are taken from the widths), mw = mullion widths between columns."""
    dg = -depth + 0.035                     # glass plane
    df0, df1 = -depth, -depth + 0.085       # frame depth
    # outer frame
    box('frame', F, u0, u1, y0, y0 + fw, df0, df1, skip={'back', 'bottom'})
    box('frame', F, u0, u1, y1 - fw, y1, df0, df1, skip={'back', 'top'})
    box('frame', F, u0, u0 + fw, y0 + fw, y1 - fw, df0, df1, skip={'back', 'top', 'bottom', 'left'})
    box('frame', F, u1 - fw, u1, y0 + fw, y1 - fw, df0, df1, skip={'back', 'top', 'bottom', 'right'})
    W = u1 - u0 - 2 * fw
    mw = mw or [0.05] * (len(cols) - 1)
    tot = sum(cols); avail = W - sum(mw)
    xs, x = [], u0 + fw
    for i, c in enumerate(cols):
        w = c / tot * avail
        xs.append((x, x + w)); x += w
        if i < len(mw):
            box('frame', F, x, x + mw[i], y0 + fw, y1 - fw, df0, df1 + (0.02 if mw[i] > 0.1 else 0), skip={'back', 'top', 'bottom'})
            x += mw[i]
    H = y1 - y0 - 2 * fw
    ph = H / rows
    for r in range(1, rows):
        y = y0 + fw + r * ph
        if y < ZONE_A:     # zone A: full rail box
            box('frame', F, u0 + fw, u1 - fw, y - rw / 2, y + rw / 2, df0, df1 - 0.01, skip={'back', 'left', 'right'})
        elif y < ZONE_C:   # zone B: face + soffit
            box('frame', F, u0 + fw, u1 - fw, y - rw / 2, y + rw / 2, df0, df1 - 0.01, only={'front', 'bottom'})
        else:              # zone C: colour line only, just proud of the glass
            rect('frame', F, u0 + fw, u1 - fw, y - rw / 2, y + rw / 2, -depth + 0.045)
    pat = blind_pattern(cols, [y0 + fw + (r + 0.5) * ph for r in range(rows)])
    for ci, (xa, xb) in enumerate(xs):
        r = 0
        while r < rows:
            v = pat[ci][r]; r2 = r
            while r2 < rows and pat[ci][r2] == v: r2 += 1
            rect('blind' if v else 'glass', F, xa, xb, y0 + fw + r * ph, y0 + fw + r2 * ph, dg)
            r = r2


def strip(W, uc, w, y0, y1, rows, kind='reg', depth=DEP, sill=True):
    F = W.F
    u0, u1 = uc - w / 2, uc + w / 2
    W.opening(u0, u1, y0, y1, depth)
    if kind == 'reg':
        glazing(F, u0, u1, y0, y1, [1, 1], rows, depth, mw=[0.2])
    elif kind == 'centre':   # 3.45 m: narrow | wide || wide | narrow (Commons 2023 close-up)
        glazing(F, u0, u1, y0, y1, [0.42, 1.25, 1.25, 0.42], rows, depth, mw=[0.08, 0.18, 0.08])
    if sill:   # limestone sill, 6 cm proud, 5 cm past the jambs
        box('lime', F, u0 - 0.05, u1 + 0.05, y0 - 0.12, y0, -depth, 0.06, skip={'back'})


def punched(W, u0, u1, y0, y1, cols, rows, depth=0.15, sill=True):
    W.opening(u0, u1, y0, y1, depth)
    glazing(W.F, u0, u1, y0, y1, [1] * cols, rows, depth, fw=0.06, mw=[0.06] * (cols - 1))
    if sill: box('lime', W.F, u0 - 0.04, u1 + 0.04, y0 - 0.09, y0, -depth, 0.05, skip={'back'})


# ================================================================== the masses: frames
poly = orient(MAIN)
FR = [Fr(poly[i], poly[(i + 1) % len(poly)]) for i in range(len(poly))]


def near(F, x, z):
    m = (F.a + F.b) / 2
    return math.hypot(m[0] - x, m[1] - z) < 1.0


def edge(x, z):
    for F in FR:
        if near(F, x, z): return F
    raise SystemExit(f'no edge near {x},{z}')


FS = edge(130.45, -28.1)     # south, toward Ell Hall (az 150)            29.2 m
FE1 = edge(138.1, -44.05)    # east, south part (az 60)                   20.0 m
FNa = edge(128.9, -50.55)    # notch side wall (south)                     9.4 m
FE2 = edge(119.55, -58.45)   # notch back wall (az 60)                    22.6 m
FNb = edge(118.05, -70.5)    # notch side wall (north)                     8.3 m
FE3 = edge(116.9, -80.9)     # east, north part (az 60)                   19.3 m
FN = edge(99.45, -82.0)      # north, Huntington Ave (az 330)             29.2 m
FW = edge(102.3, -47.75)     # west, Krentzman Quad (az 240) main facade  62.2 m
lowp = orient(LOW)
FLOW = [Fr(lowp[i], lowp[(i + 1) % 4]) for i in range(4)]
FL = [F for F in FLOW if near(F, 127.4, -62.6)][0]   # notch infill outer wall (az 60)

walls = {}
for F, y0 in [(FS, 0), (FE1, 0), (FE3, 0), (FN, 0), (FW, 0), (FNa, LOW_ROOF), (FE2, LOW_ROOF), (FNb, LOW_ROOF)]:
    walls[id(F)] = Wall(F, 0, F.L, y0, COP0)
WL = Wall(FL, 0, FL.L, 0, LOW_TOP - 0.2)
Wd = lambda F: walls[id(F)]

ROWH = (HEAD - SILL) / NROW          # 0.646


# ------------------------------------------------------------------ north (Huntington Ave): 7 strips, basement pairs
def end_facade(F, basement):
    W = Wd(F); P = 3.72; mid = F.L / 2
    for k in range(-3, 4):
        c = mid + k * P
        strip(W, c, SW, SILL, HEAD, NROW)
        if basement:   # pair of basement windows under each strip (Mapillary 2295375257689546), behind the fence
            for o in (-0.66, 0.66):
                punched(W, c + o - 0.5, c + o + 0.5, 0.28, 1.38, 2, 1, depth=0.14)
    return W


end_facade(FN, True)
# north base: down-light on every pier (~1.95 m) + areaway picket fence 1.0 m out
mid = FN.L / 2
for k in range(-4, 4):
    s = 1.1 if k == -4 else (FN.L - 1.1 if k == 3 else mid + (k + 0.5) * 3.72)
    box('dark', FN, s - 0.12, s + 0.12, 1.86, 2.04, 0, 0.11, skip={'back'})
    box('lamp', FN, s - 0.10, s + 0.10, 1.84, 1.86, 0.01, 0.10, only={'bottom'})


def fence(F, s0, s1, d, H=1.1):
    yb, yt = G, G + H
    box('dark', F, s0, s1, yt - 0.05, yt, d - 0.02, d + 0.02, skip={'left', 'right'})
    box('dark', F, s0, s1, yb + 0.10, yb + 0.14, d - 0.02, d + 0.02, skip={'left', 'right'})
    s = s0
    while s <= s1 + 1e-6:
        box('dark', F, s - 0.011, s + 0.011, yb, yt, d - 0.011, d + 0.011, skip={'top', 'bottom'})
        s += 0.14
    s = s0
    while s <= s1 + 1e-6:
        box('dark', F, s - 0.03, s + 0.03, yb, yt + 0.06, d - 0.03, d + 0.03, skip={'bottom'})
        s += 2.4


fence(FN, 0.4, FN.L - 0.4, 1.0)

# ------------------------------------------------------------------ south (toward Ell Hall): NO REFERENCE - same system as north
end_facade(FS, False)

# ------------------------------------------------------------------ west (Krentzman Quad) main facade
W = Wd(FW); C = FW.L / 2
P, GAP = 3.75, 5.22                  # Commons 2023 at the solved pose: pitch 3.75, centre gaps 5.22, ends 3.37
cW = lambda k: (C - GAP - (6 - k) * P) if k < 7 else (C + GAP + (k - 7) * P)
SIDE_CAP = L1 + 3.80                 # side-door surround cap top (5.70)
MAIN_CAP = L1 + 5.15                 # main-door surround cap top (7.05)
for k in range(14):
    c = cW(k)
    if k in (6, 7):                  # strips over the side doors: 17 rows from the cap to the head
        strip(W, c, SW, SIDE_CAP + 0.02, HEAD, 17, sill=False)
    else:
        strip(W, c, SW, SILL, HEAD, NROW)
strip(W, C, 3.45, MAIN_CAP + 0.03, HEAD, 15, kind='centre', sill=False)


def door_glazing(F, u0, u1, y0, y1, depth, cols, door_top, transoms, lit=False):
    """aluminium storefront: outer frame, mullions, a transom bar at door_top, extra transom rails above"""
    dg, df0, df1 = -depth + 0.04, -depth, -depth + 0.10
    fw = 0.08
    box('frame', F, u0, u1, y1 - fw, y1, df0, df1, skip={'back', 'top'})
    box('frame', F, u0, u0 + fw, y0, y1 - fw, df0, df1, skip={'back', 'top', 'bottom', 'left'})
    box('frame', F, u1 - fw, u1, y0, y1 - fw, df0, df1, skip={'back', 'top', 'bottom', 'right'})
    tot = sum(cols); W_ = u1 - u0 - 2 * fw; x = u0 + fw; xs = []
    for i, c in enumerate(cols):
        w = c / tot * W_; xs.append((x, x + w)); x += w
        if i < len(cols) - 1: box('frame', F, x - 0.035, x + 0.035, y0, y1 - fw, df0, df1, skip={'back', 'top', 'bottom'})
    for y in [door_top] + transoms:
        box('frame', F, u0 + fw, u1 - fw, y - 0.05, y + 0.05, df0, df1, skip={'back', 'left', 'right'})
    # muntins: the storefront is a grid of ~0.55 m lites (Commons 2023)
    nm = max(1, round((door_top - y0) / 0.55))
    for k in range(1, nm):
        y = y0 + (door_top - y0) * k / nm
        box('frame', F, u0 + fw, u1 - fw, y - 0.03, y + 0.03, dg - 0.01, dg + 0.05, skip={'back', 'left', 'right'})
    # door leaves: stiles/rails + push bar (dark), glass
    for (xa, xb) in xs:
        rect('glass', F, xa, xb, y0, y1 - fw, dg)
        box('frame', F, xa, xb, y0, y0 + 0.22, dg, dg + 0.05, skip={'back'})                # bottom rail
        box('dark', F, xa + 0.1, xb - 0.1, y0 + 1.0, y0 + 1.05, dg + 0.05, dg + 0.12, skip={'back'})


def surround(F, uc, w_open, h_open, pier, head_top, cap_top, proj, cap_proj, cap_ext):
    u0, u1 = uc - w_open / 2, uc + w_open / 2
    box('lime', F, u0 - pier, u0, L1, head_top, 0, proj, skip={'back', 'bottom'})
    box('lime', F, u1, u1 + pier, L1, head_top, 0, proj, skip={'back', 'bottom'})
    box('lime', F, u0, u1, L1 + h_open, head_top, 0, proj, skip={'back', 'left', 'right', 'top'})
    box('lime', F, u0 - pier - cap_ext, u1 + pier + cap_ext, head_top, cap_top, 0, cap_proj, skip={'back'})
    # returns of the surround into the opening (limestone reveal)
    box('lime', F, u0 - 0.01, u0, L1, L1 + h_open, -0.35, 0, only={'right'})
    box('lime', F, u1, u1 + 0.01, L1, L1 + h_open, -0.35, 0, only={'left'})
    box('lime', F, u0, u1, L1 + h_open, L1 + h_open + 0.01, -0.35, proj, only={'bottom'})


# main door: opening 2.6 x 4.2, piers 0.5, head to L1+4.98, cap to L1+5.15 (Commons 2023 at the solved pose)
MW, MH = 2.6, 4.2
W.ops.append((C - MW / 2 - 0.5, C + MW / 2 + 0.5, L1, MAIN_CAP))     # wall hidden behind the surround
surround(FW, C, MW, MH, 0.5, L1 + 4.98, MAIN_CAP, 0.12, 0.22, 0.10)
box('lime', FW, C - MW / 2, C + MW / 2, L1 - 0.01, L1, -0.35, 0.12, only={'top'})      # threshold
door_glazing(FW, C - MW / 2, C + MW / 2, L1, L1 + MH, 0.35, [0.42, 0.88, 0.88, 0.42], L1 + 2.72, [L1 + 3.45])
# side doors: opening 1.75 x 3.15, piers 0.35, head to L1+3.65, cap to L1+3.80
for c in (C - GAP, C + GAP):
    W.ops.append((c - 0.875 - 0.35, c + 0.875 + 0.35, L1, SIDE_CAP))
    surround(FW, c, 1.75, 3.15, 0.35, L1 + 3.65, SIDE_CAP, 0.10, 0.18, 0.07)
    box('lime', FW, c - 0.875, c + 0.875, L1 - 0.01, L1, -0.35, 0.10, only={'top'})
    door_glazing(FW, c - 0.875, c + 0.875, L1, L1 + 3.15, 0.35, [0.38, 0.95, 0.38], L1 + 2.6, [])
    # small security light beside each side door (Commons 2023), outboard
    s = c - 1.55 if c < C else c + 1.55
    box('dark', FW, s - 0.09, s + 0.09, 5.0, 5.28, 0, 0.16, skip={'back'})
    box('lamp', FW, s - 0.07, s + 0.07, 4.98, 5.0, 0.02, 0.14, only={'bottom'})


def text(mk, F, body, uc, yc, size, d, font, spacing=1.0, extrude=0.01):
    cu = bpy.data.curves.new('txt', 'FONT'); cu.body = body; cu.size = size
    cu.font = bpy.data.fonts.load(font, check_existing=True)
    cu.align_x = 'CENTER'; cu.align_y = 'CENTER'; cu.extrude = extrude; cu.space_character = spacing
    o = bpy.data.objects.new('txt', cu); COLL.objects.link(o)
    dg = bpy.context.evaluated_depsgraph_get(); bpy.context.view_layer.update()
    me = bpy.data.meshes.new_from_object(o.evaluated_get(dg))
    bm = bmesh.new(); bm.from_mesh(me)
    for f in bm.faces:
        face(mk, [F.P(uc + v.co.x, yc + v.co.y, d + v.co.z + extrude) for v in f.verts])
    bm.free(); bpy.data.meshes.remove(me); bpy.data.objects.remove(o); bpy.data.curves.remove(cu)


# "DODGE HALL" incised serif caps on the main-door head (h 0.26, centred y = L1+4.59), "324" white in the transom
text('dark', FW, 'DODGE HALL', C, L1 + 4.59, 0.36, 0.12, FONT_SERIF, spacing=1.15, extrude=0.004)
text('frame', FW, '324', C, L1 + 3.10, 0.2, -0.35 + 0.04, FONT_SANS, extrude=0.003)


def lantern2(F, s, y, k=1.3):
    """black double-arm wall lantern (Commons 'Dodge Hall at NEU'); unit sizes scaled by k about (s, y, wall)"""
    B = lambda mk, a, b, y0, y1, d0, d1, **kw: box(mk, F, s + a * k, s + b * k, y + y0 * k, y + y1 * k, d0 * k, d1 * k, **kw)
    B('dark', -0.07, 0.07, -0.1, 0.55, 0, 0.05, skip={'back'})
    B('dark', -0.04, 0.04, 0.12, 0.2, 0.05, 0.34, skip={'back'})
    B('dark', -0.42, 0.42, 0.12, 0.2, 0.34, 0.42)
    for o in (-0.38, 0.38):
        B('dark', o - 0.03, o + 0.03, 0.2, 0.4, 0.35, 0.41, skip={'top', 'bottom'})
        B('dark', o - 0.12, o + 0.12, 0.4, 0.46, 0.26, 0.5)
        B('lamp', o - 0.1, o + 0.1, 0.46, 0.86, 0.28, 0.48, skip={'top', 'bottom'})
        B('dark', o - 0.14, o + 0.14, 0.86, 0.93, 0.24, 0.52)
        B('dark', o - 0.08, o + 0.08, 0.93, 1.03, 0.3, 0.46, skip={'bottom'})
        B('dark', o - 0.02, o + 0.02, 1.03, 1.16, 0.36, 0.4, skip={'bottom'})


for s in (C - 2.95, C + 2.95):
    lantern2(FW, s, L1 + 2.6)

# granite stair: landing + 11 risers, limestone cheek blocks, two black handrails
half = STAIR_W / 2; s0, s1 = C - half, C + half
box('granite', FW, s0, s1, 0, L1, 0, LAND, skip={'back', 'bottom', 'left', 'right'})
for j in range(1, NRISE):
    box('granite', FW, s0, s1, 0, L1 - j * RISE, LAND + (j - 1) * RUN, LAND + j * RUN, skip={'back', 'bottom', 'left', 'right'})
dEnd = LAND + (NRISE - 1) * RUN
for a, b in ((s0 - 1.3, s0), (s1, s1 + 1.3)):
    box('lime', FW, a, b, 0, L1 + 0.6, 0, 2.4, skip={'back', 'bottom'})
    box('lime', FW, a - 0.04, b + 0.04, L1 + 0.6, L1 + 0.7, -0.01, 2.44, skip={'back'})
    box('lime', FW, a, b, 0, G + 0.85, 2.4, dEnd + 0.2, skip={'back', 'bottom'})
    box('lime', FW, a - 0.03, b + 0.03, G + 0.85, G + 0.93, 2.4, dEnd + 0.23, skip={'back'})


def pipe(F, s, d0, y0, d1, y1, r=0.025, mk='dark'):
    """square bar between (d0,y0) and (d1,y1) at s (handrail)"""
    a = np.array([d0, y0]); b = np.array([d1, y1]); v = b - a; L = np.hypot(*v); nrm = np.array([-v[1], v[0]]) / L * r
    q = [a + nrm, b + nrm, b - nrm, a - nrm]
    P = lambda uu, dy: F.P(uu, dy[1], dy[0])
    ctr = np.array(F.P(s, (y0 + y1) / 2, (d0 + d1) / 2))
    for (p0, p1) in zip(q, q[1:] + q[:1]):
        pts = [P(s - r, p0), P(s - r, p1), P(s + r, p1), P(s + r, p0)]
        face(mk, pts, want=np.mean(np.array(pts), 0) - ctr)


for off in (-3.4, 3.4):
    s = C + off; dA, dB = LAND - 0.2, dEnd - 0.1
    yA, yB = L1 + 0.9, G + RISE + 0.9
    pipe(FW, s, dA, yA, dB, yB)
    box('dark', FW, s - 0.025, s + 0.025, L1, yA, dA - 0.025, dA + 0.025, skip={'bottom'})
    box('dark', FW, s - 0.025, s + 0.025, G + RISE, yB, dB - 0.025, dB + 0.025, skip={'bottom'})
    dm = LAND + 4.5 * RUN; ym = yA + (yB - yA) * (dm - dA) / (dB - dA)
    box('dark', FW, s - 0.025, s + 0.025, L1 - 5 * RISE, ym, dm - 0.025, dm + 0.025, skip={'bottom'})

# ------------------------------------------------------------------ east (service alley): NO REFERENCE - same strip system
for F in (FE1, FE3):
    for k in range(-2, 3): strip(Wd(F), F.L / 2 + k * P, SW, SILL, HEAD, NROW)
E_ROWS = 13; E_SILL = HEAD - E_ROWS * ROWH                     # strips above the notch infill roof
for k in range(6): strip(Wd(FE2), FE2.L / 2 + (k - 2.5) * P, SW, E_SILL, HEAD, E_ROWS)
for F in (FNa, FNb): strip(Wd(F), F.L / 2, SW, E_SILL, HEAD, E_ROWS)
# notch infill (2 storeys): punched windows + service door with canopy
for k in range(6):
    c = 3.2 + k * 3.3
    if k > 0: punched(WL, c - 0.8, c + 0.8, 1.0, 2.7, 2, 2)
    punched(WL, c - 0.8, c + 0.8, 4.2, 6.0, 2, 2)
WL.opening(3.2 - 0.9, 3.2 + 0.9, G, G + 2.4, 0.2)
door_glazing(FL, 3.2 - 0.9, 3.2 + 0.9, G, G + 2.4, 0.2, [1, 1], G + 2.39, [])
box('dark', FL, 2.0, 4.4, 2.75, 2.85, 0, 1.0)

# ------------------------------------------------------------------ granite base course, string course
for F in (FS, FE1, FE3, FN, FW):
    box('granite', F, 0, F.L, 0, 0.35, 0, 0.03, skip={'back', 'bottom', 'left', 'right'})
box('granite', FL, 0, FL.L, 0, 0.35, 0, 0.03, skip={'back', 'bottom', 'left', 'right'})
for F in (FS, FE1, FNa, FE2, FNb, FE3, FN, FW):
    box('lime', F, -0.06 if F not in (FNa, FNb) else 0, F.L + (0.06 if F not in (FNa, FNb) else 0), SC0, SC1, 0, 0.06,
        skip={'back'})

# ------------------------------------------------------------------ walls
for Wx in list(walls.values()) + [WL]: Wx.build()

# ------------------------------------------------------------------ parapets, coping, roofs
inner = offset(MAIN, -PAR_T)
for i in range(len(inner)):                      # parapet inner faces (look inward)
    a, b = inner[i], inner[(i + 1) % len(inner)]
    F = Fr(b, a); rect('brick', F, 0, F.L, ROOF, COP0)
cap('roof', inner, ROOF)


def coping(poly, y0, y1, over=0.05, depth=PAR_T + 0.02):
    po, pw, pi = offset(poly, over), offset(poly, 0.0), offset(poly, -depth)
    n = len(po)
    for i in range(n):
        j = (i + 1) % n
        face('dark', [(pi[i][0], y1, pi[i][1]), (pi[j][0], y1, pi[j][1]), (po[j][0], y1, po[j][1]), (po[i][0], y1, po[i][1])], want=(0, 1, 0))
        Fo = Fr(po[i], po[j]); rect('dark', Fo, 0, Fo.L, y0, y1)
        Fi = Fr(pi[j], pi[i]); rect('dark', Fi, 0, Fi.L, y0, y1)
        face('dark', [(po[i][0], y0, po[i][1]), (po[j][0], y0, po[j][1]), (pw[j][0], y0, pw[j][1]), (pw[i][0], y0, pw[i][1])], want=(0, -1, 0))


coping(MAIN, COP0, TOP)
# notch infill: outer wall only is exterior; parapet + roof
li = offset(LOW, -0.25)
for i in range(4):
    a, b = li[i], li[(i + 1) % 4]; F = Fr(b, a); rect('brick', F, 0, F.L, LOW_ROOF, LOW_TOP - 0.2)
cap('roof', li, LOW_ROOF)
coping(LOW, LOW_TOP - 0.2, LOW_TOP, over=0.04, depth=0.27)

# penthouses (BPDA): brick, coping, membrane
for ph, top in ((PH_A, 21.5), (PH_B, 23.1)):
    prism('brick', ph, ROOF, top - 0.15, top=False)
    coping(ph, top - 0.15, top, over=0.04, depth=0.25)
    cap('roof', offset(ph, -0.25), top - 0.15)
# penthouse A: steel door on its west face + exhaust fan on top (Esri)
pa = orient(PH_A)
c = np.mean(np.array(PH_A), 0)
seg = 16
for i in range(seg):                              # fan: short cylinder + cap
    a0, a1 = 2 * math.pi * i / seg, 2 * math.pi * (i + 1) / seg
    p0 = (c[0] + 0.9 * math.cos(a0), c[1] + 0.9 * math.sin(a0)); p1 = (c[0] + 0.9 * math.cos(a1), c[1] + 0.9 * math.sin(a1))
    am = (a0 + a1) / 2
    face('unit', [(p0[0], 21.35, p0[1]), (p1[0], 21.35, p1[1]), (p1[0], 22.05, p1[1]), (p0[0], 22.05, p0[1])], want=(math.cos(am), 0, math.sin(am)))
cap('unit', [(c[0] + 0.9 * math.cos(2 * math.pi * i / seg), c[1] + 0.9 * math.sin(2 * math.pi * i / seg)) for i in range(seg)], 22.05)

# rooftop units (Esri aerial), in the west frame (u along FW, d negative = inward)
for (u0, u1, d0, d1, h) in [(12, 14.6, -10, -7.6, 1.5), (24, 26, -21, -19, 1.2), (44, 47, -9, -6.8, 1.4), (52, 54, -20, -18.2, 1.1)]:
    box('unit', FW, u0, u1, ROOF, ROOF + h, d0, d1, skip={'bottom'})
# floodlight pole near the SW end of the roof (Commons 2023: two heads above the parapet at u ~ 49.5)
box('dark', FW, 49.45, 49.55, ROOF, 19.5, -1.25, -1.15, skip={'bottom'})
for o in (-0.25, 0.25):
    box('dark', FW, 49.5 + o - 0.16, 49.5 + o + 0.16, 19.45, 19.7, -1.35, -1.0)
    box('lamp', FW, 49.5 + o - 0.13, 49.5 + o + 0.13, 19.45, 19.7, -1.0, -0.99, only={'front'})


# ================================================================== bake: one mesh per material, UVs, save
def to_bl(p): return (p[0], -p[2], p[1])


tris = 0; nobj = 0
for mk, (V, Fc) in ACC.items():
    if not Fc: continue
    me = bpy.data.meshes.new('dodge-hall:' + M[mk].name)
    me.from_pydata([to_bl(p) for p in V], [], Fc); me.validate(clean_customdata=False); me.update()
    bm = bmesh.new(); bm.from_mesh(me)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=0.0004)
    bmesh.ops.dissolve_degenerate(bm, edges=bm.edges, dist=0.0002)
    uv = bm.loops.layers.uv.new('UVMap')
    tu, tv = BRICK_TILE if mk == 'brick' else (2.4, 2.4)
    for f in bm.faces:
        n = f.normal
        if abs(n.z) > 0.7:
            for l in f.loops: l[uv].uv = (l.vert.co.x / tu, l.vert.co.y / tv)
        else:
            t = Vector((-n.y, n.x, 0)).normalized() if (n.x or n.y) else Vector((1, 0, 0))
            for l in f.loops: l[uv].uv = (l.vert.co.dot(t) / tu, l.vert.co.z / tv)
    bmesh.ops.triangulate(bm, faces=bm.faces)
    tris += len(bm.faces)
    bm.to_mesh(me); bm.free()
    me.materials.append(M[mk])
    o = bpy.data.objects.new('dodge-hall:' + M[mk].name, me); COLL.objects.link(o); nobj += 1
print('DODGE meshes', nobj, 'tris', tris)
for mk, (V, Fc) in ACC.items():
    print('  ', M[mk].name, len(Fc), 'faces')
try: bpy.ops.file.pack_all()
except Exception as e: print('pack', e)
bpy.ops.wm.save_as_mainfile(filepath=OUT, compress=True)
print('SAVED', OUT)
