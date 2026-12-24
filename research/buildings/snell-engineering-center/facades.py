"""Snell Engineering Center (1986): every exterior facade as modelled geometry. Headless, re-runnable:
  blender -b assets/blender/core/snell-engineering-center.blend --python research/buildings/snell-engineering-center/facades.py
  blender -b assets/blender/core/snell-engineering-center.blend --python tools/blender/blend2glb.py -- assets/glb/core/snell-engineering-center.glb
The script clears the file and rebuilds it: one mesh per material in collection `snell-engineering-center` (what the GLB
exports). Numbers: research/buildings/snell-engineering-center/spec.md (Commons refs 00/01/03, Mapillary 1658974562533787 /
1125463970258660, BPDA BOS-SOXGL-OGXZ7-W8RWJ, BPDA 2023 ortho).

Frames: each facade is an edge a -> b of the footprint in game coords (x east, z south); a is the LEFT end seen from
outside. s = metres along the edge from a, y = metres above grade, d = metres outward (negative = into the building).
Blender: X = game x, Y = -game z, Z = y.

No photo textures: openings are recesses with reveals, glass is set back, frames / mullions / transoms / sills are
boxes, panel joints and grooves are strips, letters are extruded text meshes. Materials are plain PBR colours sampled
from the photos with honest names (precast_granite, brick_grey_light, concrete_cast, metal_bronze_dark ...)."""
import bpy, bmesh, math, os, random
from mathutils import Vector

SLUG = 'snell-engineering-center'
REPO = os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))
OUT = os.path.join(REPO, 'assets/blender/core', SLUG + '.blend')
rnd = random.Random(1986)

# ------------------------------------------------------------------ reset
for o in list(bpy.data.objects): bpy.data.objects.remove(o, do_unlink=True)
for c in list(bpy.data.collections): bpy.data.collections.remove(c)
for blk in (bpy.data.meshes, bpy.data.curves, bpy.data.materials, bpy.data.images):
    for x in list(blk): blk.remove(x)
scene = bpy.context.scene
scene['neu_slug'] = SLUG
scene['neu_axes'] = 'X=east Y=north Z=up, metres, origin 42.3398N 71.0892W'
scene.unit_settings.system = 'METRIC'
COL = bpy.data.collections.new(SLUG); scene.collection.children.link(COL)


# ------------------------------------------------------------------ materials
def lin(h):
    h = h.lstrip('#'); c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return [((x + 0.055) / 1.055) ** 2.4 if x > 0.04045 else x / 12.92 for x in c]


def mat(name, hexcol, rough=0.85, metal=0.0, emit=None):
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    c = lin(hexcol)
    b.inputs['Base Color'].default_value = (*c, 1)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    if emit:
        b.inputs['Emission Color'].default_value = (*lin(emit), 1)
        b.inputs['Emission Strength'].default_value = 1.0
    m.diffuse_color = (*c, 1)
    return m


M = {
    'pc': mat('precast_granite', '#bab9b3', 0.85),            # speckled granite-aggregate precast (sunlit #d1cec8 / overcast #b4bbbc)
    'joint': mat('precast_joint', '#9c9b95', 0.9),            # panel joints, band grooves
    'brick': mat('brick_grey_light', '#b4b3ad', 0.9),         # loggia / entrance back walls
    'conc': mat('concrete_cast', '#a9a7a0', 0.9),             # terrace, steps, planters, dock reveals, plinth
    'dark': mat('metal_bronze_dark', '#3b3d40', 0.5, 0.4),    # window frames, mullions, doors, canopy, rails
    'lmet': mat('metal_light', '#c4c8c8', 0.6, 0.3),          # louvres, fan screen, rooftop units
    'glass': mat('glassSnellEng', '#4a565f', 0.15, 0.3),      # dims at night
    'glassLit': mat('glassLitSnellEng', '#4e5960', 0.15, 0.3),  # warm glow at night
    'roof': mat('roof_membrane_white', '#d6d6d0', 0.95),      # BPDA 2023 ortho
    'hedge': mat('hedge_green', '#3d5530', 0.95),
    'lamp': mat('lampSnellEng', '#e8e4d8', 0.4, emit='#ffe2b0'),
    'sign': mat('lampSnellEngLetters', '#f1f1ee', 0.5, emit='#fff6e8'),   # white canopy letters, lit at night
}
G = {k: ([], []) for k in M}           # material key -> (verts, faces)


def poly(mk, pts, want=None):
    """add a planar polygon (Blender coords); flip it so its normal faces `want` (Vector) if given"""
    pts = [Vector(p) for p in pts]
    if want is not None:
        n = Vector((0, 0, 0))
        for i in range(len(pts)):
            n += pts[i].cross(pts[(i + 1) % len(pts)])
        if n.dot(want) < 0: pts = pts[::-1]
    V, F_ = G[mk]; i0 = len(V); V.extend(pts); F_.append(tuple(range(i0, i0 + len(pts))))


class Fr:
    def __init__(s, a, b):
        s.a = a; s.b = b
        dx, dz = b[0] - a[0], b[1] - a[1]; s.L = math.hypot(dx, dz)
        s.tx, s.tz = dx / s.L, dz / s.L
        s.nx, s.nz = -s.tz, s.tx
        s.N = Vector((s.nx, -s.nz, 0)); s.T = Vector((s.tx, -s.tz, 0))

    def P(s, u, y, d=0.0):
        return Vector((s.a[0] + s.tx * u + s.nx * d, -(s.a[1] + s.tz * u + s.nz * d), y))

    def g(s, u, d=0.0):  # game xz
        return (s.a[0] + s.tx * u + s.nx * d, s.a[1] + s.tz * u + s.nz * d)


UP, DN = Vector((0, 0, 1)), Vector((0, 0, -1))


def box(mk, F, s0, s1, y0, y1, d0, d1, skip=()):
    if s0 > s1: s0, s1 = s1, s0
    if d0 > d1: d0, d1 = d1, d0
    P = F.P
    fs = {
        'front': ([P(s0, y0, d1), P(s1, y0, d1), P(s1, y1, d1), P(s0, y1, d1)], F.N),
        'back': ([P(s0, y0, d0), P(s1, y0, d0), P(s1, y1, d0), P(s0, y1, d0)], -F.N),
        'left': ([P(s0, y0, d0), P(s0, y0, d1), P(s0, y1, d1), P(s0, y1, d0)], -F.T),
        'right': ([P(s1, y0, d0), P(s1, y0, d1), P(s1, y1, d1), P(s1, y1, d0)], F.T),
        'top': ([P(s0, y1, d0), P(s1, y1, d0), P(s1, y1, d1), P(s0, y1, d1)], UP),
        'bottom': ([P(s0, y0, d0), P(s1, y0, d0), P(s1, y0, d1), P(s0, y0, d1)], DN),
    }
    for k, (pts, n) in fs.items():
        if k not in skip: poly(mk, pts, n)


def wbox(mk, x, z, w, d, y0, y1, ang=0.0, skip=('bottom',)):
    """world box centred at game (x,z), w along direction ang (radians from +x toward +z)"""
    c, s_ = math.cos(ang), math.sin(ang)
    F = Fr((x - c * w / 2, z - s_ * w / 2), (x + c * w / 2, z + s_ * w / 2))
    box(mk, F, 0, w, y0, y1, -d / 2, d / 2, skip)


def cyl(mk, x, z, r, y0, y1, n=16):
    pts = [(x + r * math.cos(2 * math.pi * k / n), z + r * math.sin(2 * math.pi * k / n)) for k in range(n)]
    for k in range(n):
        p, q = pts[k], pts[(k + 1) % n]
        mid = Vector(((p[0] + q[0]) / 2 - x, -((p[1] + q[1]) / 2 - z), 0))
        poly(mk, [(p[0], -p[1], y0), (q[0], -q[1], y0), (q[0], -q[1], y1), (p[0], -p[1], y1)], mid)
    poly(mk, [(p[0], -p[1], y1) for p in pts], UP)


def wall(mk, F, s0, s1, y0, y1, holes, d=0.0):
    """flat wall rectangle minus rectangular holes (s0,s1,y0,y1): grid split, row-merged quads, facing outward"""
    hs = [(max(a, s0), min(b, s1), max(c, y0), min(e, y1)) for a, b, c, e in holes]
    hs = [h for h in hs if h[0] < h[1] - 1e-6 and h[2] < h[3] - 1e-6]
    xs = sorted({s0, s1, *[h[0] for h in hs], *[h[1] for h in hs]})
    ys = sorted({y0, y1, *[h[2] for h in hs], *[h[3] for h in hs]})
    for j in range(len(ys) - 1):
        ya, yb = ys[j], ys[j + 1]; ym = (ya + yb) / 2; run = None
        for i in range(len(xs) - 1):
            xa, xb = xs[i], xs[i + 1]; xm = (xa + xb) / 2
            solid = not any(h[0] < xm < h[1] and h[2] < ym < h[3] for h in hs)
            if solid and run is None: run = xa
            if (not solid or i == len(xs) - 2) and run is not None:
                e = xb if solid else xa
                poly(mk, [F.P(run, ya, d), F.P(e, ya, d), F.P(e, yb, d), F.P(run, yb, d)], F.N); run = None


def reveal(F, s0, s1, y0, y1, depth, mk, dface=0.0, sill_mk=None, sides='lrtb'):
    """the four reveal faces of a recessed opening, from the face plane dface back to dface - depth"""
    a, b = dface, dface - depth
    P = F.P
    if 'l' in sides: poly(mk, [P(s0, y0, a), P(s0, y0, b), P(s0, y1, b), P(s0, y1, a)], F.T)
    if 'r' in sides: poly(mk, [P(s1, y0, a), P(s1, y0, b), P(s1, y1, b), P(s1, y1, a)], -F.T)
    if 't' in sides: poly(mk, [P(s0, y1, a), P(s1, y1, a), P(s1, y1, b), P(s0, y1, b)], DN)
    if 'b' in sides: poly(sill_mk or mk, [P(s0, y0, a), P(s1, y0, a), P(s1, y0, b), P(s0, y0, b)], UP)


def glazing(F, s0, s1, y0, y1, d, pw, frame='dark', fw=0.06, mw=0.05, md=0.07, vents=0.0, transom=None, lit=0.4, zone='A'):
    """glass set at depth d with a frame (head, sill, jambs), mullions at ~pw, optional transom height(s) and hopper
    vents (a lower rail at 35 % on a fraction `vents` of the panes)"""
    n = max(1, round((s1 - s0) / pw)); w = (s1 - s0) / n
    if zone == 'C':
        # zone C (floor 4+, read from the ground only): one inset glass panel, the pane division as flat 2-tri strips
        poly('glassLit' if rnd.random() < lit else 'glass', [F.P(s0, y0, d), F.P(s1, y0, d), F.P(s1, y1, d), F.P(s0, y1, d)], F.N)
        e = d + 0.01
        poly(frame, [F.P(s0, y1 - fw, e), F.P(s1, y1 - fw, e), F.P(s1, y1, e), F.P(s0, y1, e)], F.N)
        poly(frame, [F.P(s0, y0, e), F.P(s1, y0, e), F.P(s1, y0 + fw, e), F.P(s0, y0 + fw, e)], F.N)
        for k in range(1, n):
            s = s0 + k * w
            poly(frame, [F.P(s - mw / 2, y0, e), F.P(s + mw / 2, y0, e), F.P(s + mw / 2, y1, e), F.P(s - mw / 2, y1, e)], F.N)
        return
    if zone == 'B': vents, transom = 0.0, None          # zone B (floor 3): frame + main mullions only
    for k in range(n):
        a, b = s0 + k * w, s0 + (k + 1) * w
        poly('glassLit' if rnd.random() < lit else 'glass', [F.P(a, y0, d), F.P(b, y0, d), F.P(b, y1, d), F.P(a, y1, d)], F.N)
        if vents and rnd.random() < vents:
            yv = y0 + 0.35 * (y1 - y0)
            box(frame, F, a, b, yv - mw / 2, yv + mw / 2, d, d + md * 0.8, skip=('back',))
    box(frame, F, s0, s1, y1 - fw, y1, d, d + md, skip=('back', 'top'))
    box(frame, F, s0, s1, y0, y0 + fw, d, d + md, skip=('back', 'bottom'))
    box(frame, F, s0, s0 + fw, y0 + fw, y1 - fw, d, d + md, skip=('back', 'top', 'bottom'))
    box(frame, F, s1 - fw, s1, y0 + fw, y1 - fw, d, d + md, skip=('back', 'top', 'bottom'))
    for k in range(1, n):
        s = s0 + k * w
        box(frame, F, s - mw / 2, s + mw / 2, y0 + fw, y1 - fw, d, d + md, skip=('back', 'top', 'bottom'))
    for yt in (transom or []):
        box(frame, F, s0 + fw, s1 - fw, yt - mw / 2, yt + mw / 2, d, d + md, skip=('back',))


def door_pair(F, s0, s1, y0, y1, d):
    """pair of glazed aluminium doors (dark stiles, push bars) filling s0..s1, y0..y1 at depth d"""
    m = (s0 + s1) / 2
    for a, b in ((s0, m), (m, s1)):
        poly('glassLit', [F.P(a, y0, d), F.P(b, y0, d), F.P(b, y1, d), F.P(a, y1, d)], F.N)
        box('dark', F, a, a + 0.1, y0, y1, d, d + 0.06, skip=('back',)); box('dark', F, b - 0.1, b, y0, y1, d, d + 0.06, skip=('back',))
        box('dark', F, a, b, y1 - 0.12, y1, d, d + 0.06, skip=('back',)); box('dark', F, a, b, y0, y0 + 0.25, d, d + 0.06, skip=('back',))
        box('lmet', F, a + 0.12, b - 0.12, y0 + 1.0, y0 + 1.05, d + 0.06, d + 0.12)          # push bar


def louver(F, s0, s1, y0, y1, d, pitch=0.12, mk='lmet'):
    """recessed louvre: inclined blades (front edge low) in a frame"""
    n = max(2, int((y1 - y0) / pitch))
    for k in range(n):
        yb = y0 + (k + 0.5) * (y1 - y0) / n
        poly(mk, [F.P(s0, yb - 0.05, d + 0.04), F.P(s1, yb - 0.05, d + 0.04), F.P(s1, yb + 0.04, d - 0.06), F.P(s0, yb + 0.04, d - 0.06)], F.N + UP)
    poly('dark', [F.P(s0, y0, d - 0.08), F.P(s1, y0, d - 0.08), F.P(s1, y1, d - 0.08), F.P(s0, y1, d - 0.08)], F.N)
    box(mk, F, s0, s1, y1 - 0.05, y1, d - 0.08, d + 0.05, skip=('back', 'top'))
    box(mk, F, s0, s1, y0, y0 + 0.05, d - 0.08, d + 0.05, skip=('back', 'bottom'))


def text(mk, F, sc, yc, body, h, d, depth=0.015, spacing=1.08):
    """extruded letters (Blender's built-in font), cap height ~h, centred at (sc, yc) on plane d"""
    cu = bpy.data.curves.new('txt', 'FONT'); cu.body = body
    cu.size = h / 0.72; cu.align_x = 'CENTER'; cu.align_y = 'CENTER'
    cu.extrude = depth / 2; cu.resolution_u = 2; cu.space_character = spacing
    ob = bpy.data.objects.new('txt', cu); scene.collection.objects.link(ob)
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(ob.evaluated_get(dg))
    V, F_ = G[mk]
    for p in me.polygons:
        i0 = len(V)
        for vi in p.vertices:
            co = me.vertices[vi].co
            V.append(F.P(sc + co.x, yc + co.y, d + depth / 2 + co.z))
        F_.append(tuple(range(i0, i0 + len(p.vertices))))
    bpy.data.objects.remove(ob); bpy.data.curves.remove(cu); bpy.data.meshes.remove(me)


def ccw(pts_g):
    pts = [(x, -z) for x, z in pts_g]
    a = sum(pts[i][0] * pts[(i + 1) % len(pts)][1] - pts[(i + 1) % len(pts)][0] * pts[i][1] for i in range(len(pts)))
    return pts if a > 0 else pts[::-1]


def offset(pts, dist):
    """inset a convex CCW polygon (Blender XY) by dist (negative = outset)"""
    n = len(pts); lines = []
    for i in range(n):
        a, b = Vector(pts[i]), Vector(pts[(i + 1) % n]); t = (b - a).normalized()
        lines.append((a + Vector((-t.y, t.x)) * dist, t))
    out = []
    for i in range(n):
        (p1, t1), (p2, t2) = lines[i - 1], lines[i]
        den = t1.x * t2.y - t1.y * t2.x
        k = ((p2 - p1).x * t2.y - (p2 - p1).y * t2.x) / den
        out.append(tuple(p1 + t1 * k))
    return out


def prism_sides(mk, pts, y0, y1, inward=False):
    n = len(pts)
    for k in range(n):
        p, q = pts[k], pts[(k + 1) % n]
        e = Vector((q[0] - p[0], q[1] - p[1], 0)); out = Vector((e.y, -e.x, 0))      # CCW -> outward right normal
        poly(mk, [(p[0], p[1], y0), (q[0], q[1], y0), (q[0], q[1], y1), (p[0], p[1], y1)], -out if inward else out)


def ring(mk, pts, y0, y1, w_out, w_in):
    """coping ring around a CCW polygon: top, outer and inner faces"""
    po, pi = offset(pts, -w_out), offset(pts, w_in)
    n = len(pts)
    for k in range(n):
        j = (k + 1) % n
        poly(mk, [(*po[k], y1), (*po[j], y1), (*pi[j], y1), (*pi[k], y1)], UP)
    prism_sides(mk, po, y0, y1); prism_sides(mk, pi, y0, y1, inward=True)
    for k in range(n):
        j = (k + 1) % n
        poly(mk, [(*po[k], y0), (*po[j], y0), (*pi[j], y0), (*pi[k], y0)], DN)


def edge_frames(pts_g):
    """outward frames for every edge of a game polygon"""
    cx = sum(p[0] for p in pts_g) / len(pts_g); cz = sum(p[1] for p in pts_g) / len(pts_g)
    out = []
    for k in range(len(pts_g)):
        a, b = pts_g[k], pts_g[(k + 1) % len(pts_g)]
        F = Fr(a, b)
        mx, mz = (a[0] + b[0]) / 2, (a[1] + b[1]) / 2
        if (mx - cx) * F.nx + (mz - cz) * F.nz < 0: F = Fr(b, a)
        out.append(F)
    return out


# ================================================================== massing / constants (spec.md)
POLY = [(17.7, 193.9), (2.4, 168.4), (1.0, 165.9), (40.8, 143.1), (57.1, 171.1)]   # OSM w88147650, collinear SE point merged
TOP, YR, PT = 19.2, 18.2, 0.3            # coping top, roof membrane, parapet thickness
CAP = 0.12                               # precast coping cap (19.08-19.2), 0.04 overhang
RIB = [(6.25, 7.65), (10.4, 11.8), (14.55, 15.95)]   # ribbon glass R2, R3, R4 (round 2: back-projected through the solved pose of ref 02; R2 head = loggia top in ref 01)
D, CH_TOP, CH_BOT = 0.55, 0.25, 0.25     # ribbon recess, sloped soffit / sill rises
TERR = 0.9                               # NE entry terrace level
FSE = Fr((17.7, 193.9), (57.1, 171.1))   # Egan courtyard: a = Dana junction, b = E corner
FNE = Fr((57.1, 171.1), (40.8, 143.1))   # Snell Library side: a = E corner, b = N corner
FNW = Fr((40.8, 143.1), (1.0, 165.9))    # Churchill / service lane: a = N corner, b = W end
FW = Fr((1.0, 165.9), (2.4, 168.4))      # W stub (2.9 m)
FSW = Fr((2.4, 168.4), (17.7, 193.9))    # party wall with Dana Research Center
H = {id(F): [] for F in (FSE, FNE, FNW, FW)}   # wall holes per face
WT = TOP - CAP


def ribbon(F, s0, s1, g, m0=False, m1=False):
    zone = 'A' if g[1] <= 8.0 else ('B' if g[1] <= 12.0 else 'C')     # detail by height (brief, 2026-12-23)
    """continuous recessed ribbon window: sloped precast soffit above / sill below, glass 0.55 m back, mitred corners"""
    g0, g1 = g; ys, yh = g0 - CH_BOT, g1 + CH_TOP
    H[id(F)].append((s0, s1, ys, yh))
    i0 = s0 + D if m0 else s0; i1 = s1 - D if m1 else s1
    poly('pc', [F.P(s0, yh), F.P(s1, yh), F.P(i1, g1, -D), F.P(i0, g1, -D)], F.N * CH_TOP + DN * D)
    poly('pc', [F.P(s0, ys), F.P(s1, ys), F.P(i1, g0, -D), F.P(i0, g0, -D)], F.N * CH_BOT + UP * D)
    if not m0: poly('pc', [F.P(s0, ys), F.P(s0, g0, -D), F.P(s0, g1, -D), F.P(s0, yh)], F.T)
    if not m1: poly('pc', [F.P(s1, ys), F.P(s1, g0, -D), F.P(s1, g1, -D), F.P(s1, yh)], -F.T)
    glazing(F, i0, i1, g0, g1, -D, 0.8, vents=0.33, lit=0.35, zone=zone)


def opening(F, s0, s1, y0, y1, depth, mk='pc', sill_mk=None, sides='lrtb'):
    H[id(F)].append((s0, s1, y0, y1)); reveal(F, s0, s1, y0, y1, depth, mk, sill_mk=sill_mk, sides=sides)


def lamp_box(F, s0, s1, y, d0, d1):
    box('lamp', F, s0, s1, y - 0.02, y, d0, d1, skip=('top',))


# ================================================================== NE face (Snell Library side, refs 02 / 03)
F = FNE; L = F.L
ribbon(F, 2.0, L, RIB[2], m1=True); ribbon(F, 2.0, L, RIB[1], m1=True); ribbon(F, 11.8, L, RIB[0], m1=True)
# two-storey loggia: columns s 0-0.9 (corner), 4.5-5.4, 10.9-11.8; 2.4 m deep; light brick back wall with two window rows
LD, LT = 1.2, 7.6                 # recess 1.2 m: ref 01 sees the whole back wall from 40 deg off-axis
for a, b in ((0.9, 4.5), (5.4, 10.9)):
    opening(F, a, b, TERR, LT, LD, sill_mk='conc')
    rows = [(1.9, 3.6), (5.0, 6.6)]
    wall('brick', F, a, b, TERR, LT, [(a + 0.25, b - 0.25, y0, y1) for y0, y1 in rows], d=-LD)
    for y0, y1 in rows:
        reveal(F, a + 0.25, b - 0.25, y0, y1, 0.12, 'brick', dface=-LD, sill_mk='conc')
        glazing(F, a + 0.25, b - 0.25, y0, y1, -LD - 0.12, 1.2, vents=0.0, lit=0.5)
    lamp_box(F, (a + b) / 2 - 0.3, (a + b) / 2 + 0.3, LT, -0.9, -0.4)
# entrance bay s 11.8-19.3: storefront 1.4 m back (sidelight / door pair / sidelight, transom), lettering band above
ED = 1.4
opening(F, 11.8, 19.3, TERR, 4.0, ED, sill_mk='conc')
wall('brick', F, 11.8, 19.3, TERR, 4.0, [(13.0, 17.6, TERR, 4.0)], d=-ED)
glazing(F, 13.0, 14.2, TERR, 4.0, -ED, 1.2, transom=[TERR + 2.35], lit=1)
glazing(F, 16.4, 17.6, TERR, 4.0, -ED, 1.2, transom=[TERR + 2.35], lit=1)
door_pair(F, 14.2, 16.4, TERR, TERR + 2.3, -ED)
glazing(F, 14.2, 16.4, TERR + 2.3, 4.0, -ED, 2.2, lit=1)
lamp_box(F, 14.6, 16.0, 4.0, -1.0, -0.4)
box('pc', F, 12.0, 19.1, 4.1, 5.5, 0, 0.08, skip=('back',))
text('dark', F, 15.55, 5.07, 'GEORGE A. & LORRAINE O. SNELL', 0.2, 0.08, spacing=1.15)
text('dark', F, 15.55, 4.58, 'ENGINEERING CENTER', 0.2, 0.08, spacing=1.15)
# ground-floor windows behind the planter
opening(F, 19.6, L - 0.4, 1.6, 3.6, 0.3, sill_mk='conc')
glazing(F, 19.6, L - 0.4, 1.6, 3.6, -0.3, 1.2, transom=[3.0], lit=0.4)
# raised entry terrace (+0.9, 3 m deep), 4 steps at the entrance with handrails, planter with hedge
TD = 3.0
poly('conc', [(*F.P(0, TERR, 0)[:2], TERR), (*F.P(L, TERR, 0)[:2], TERR), (*F.P(L, TERR, TD)[:2], TERR), (*F.P(0, TERR, TD)[:2], TERR)], UP)
for a, b in ((0.9, 4.5), (5.4, 10.9)): poly('conc', [F.P(a, TERR, 0), F.P(b, TERR, 0), F.P(b, TERR, -LD), F.P(a, TERR, -LD)], UP)
for a, b in ((0, 12.0), (19.0, L)): box('conc', F, a, b, 0, TERR + 0.05, TD - 0.25, TD, skip=('bottom', 'back'))
box('conc', F, -0.25, 0, 0, TERR + 0.05, 0, TD, skip=('bottom',)); box('conc', F, L, L + 0.25, 0, TERR + 0.05, 0, TD, skip=('bottom',))
RISE, RUN = 0.18, 0.35
for k in range(4):
    box('conc', F, 12.0, 19.0, 0, TERR - (k + 1) * RISE, TD + k * RUN, TD + (k + 1) * RUN, skip=('bottom', 'back'))
for s in (12.15, 18.85):
    box('dark', F, s - 0.025, s + 0.025, TERR + 0.85, TERR + 0.9, TD - 0.2, TD + 0.05)
    for k in (0, 2, 4): box('dark', F, s - 0.025, s + 0.025, TERR - k * RISE, TERR - k * RISE + 0.9, TD + k * RUN, TD + k * RUN + 0.05, skip=('bottom',))
    for k in range(4): box('dark', F, s - 0.025, s + 0.025, TERR - k * RISE + 0.85 - RISE / 2, TERR - k * RISE + 0.9 - RISE / 2, TD + k * RUN, TD + (k + 1) * RUN)
box('conc', F, 20.0, 31.8, TERR, TERR + 0.6, 1.4, 2.75, skip=('bottom',))
box('hedge', F, 20.1, 31.7, TERR + 0.6, TERR + 1.25, 1.5, 2.65, skip=('bottom',))

# ================================================================== NW face (service lane, Mapillary 1658974562533787 + ref 02)
F = FNW; L = F.L
for r in RIB: ribbon(F, 0, L - 1.3, r, m0=True)
H[id(F)].append((2.0, 2.9, 0.8, 3.4)); reveal(F, 2.0, 2.9, 0.8, 3.4, 0.1, 'pc'); louver(F, 2.0, 2.9, 0.8, 3.4, -0.1)
H[id(F)].append((5.0, 5.4, 2.4, 3.4)); reveal(F, 5.0, 5.4, 2.4, 3.4, 0.1, 'pc'); louver(F, 5.0, 5.4, 2.4, 3.4, -0.1)
opening(F, 5.8, 6.8, 0.15, 2.4, 0.1, sill_mk='conc')                                   # service door
box('dark', F, 5.8, 6.8, 0.15, 2.4, -0.1, -0.07, skip=('back',))
box('lmet', F, 6.55, 6.62, 1.0, 1.2, -0.07, -0.02)
opening(F, 5.6, 7.2, 3.5, 4.3, 0.12, sill_mk='conc')                                   # high window
glazing(F, 5.6, 7.2, 3.5, 4.3, -0.12, 0.8)
for s in [8.4 + 1.2 * k for k in range(21)]:                                           # fluted base (ribs 1.2 m)
    box('pc', F, s - 0.06, s + 0.06, 0.15, 4.5, 0, 0.06, skip=('back', 'bottom'))
box('conc', F, 0, L, 0, 0.15, 0, 0.04, skip=('back', 'bottom'))
for a, b in ((34.0, 38.0), (39.5, 43.5)):                                              # loading docks
    opening(F, a, b, 0.15, 4.2, 2.5, mk='conc')
    poly('dark', [F.P(a, 0.15, -2.5), F.P(b, 0.15, -2.5), F.P(b, 4.2, -2.5), F.P(a, 4.2, -2.5)], F.N)
    for y in [0.45 + 0.3 * k for k in range(13)]:                                       # overhead door slats
        box('lmet', F, a + 0.1, b - 0.1, y - 0.02, y + 0.02, -2.5, -2.47, skip=('back',))
    box('lmet', F, a, b, 0.15, 0.17, -2.5, 0, skip=('bottom',))                          # dock floor edge
    lamp_box(F, (a + b) / 2 - 0.2, (a + b) / 2 + 0.2, 4.2, -0.6, -0.2)

# ================================================================== SE face (Egan courtyard, refs 00 / 01)
F = FSE; L = F.L
# entrance slot s 14.0-21.8 (ref 02 frontal: ~1 m piers either side of the atrium, band ends exposed): the slot back
# plane is 0.6 m behind the band faces, up to 17.9 (the top panel spans over it)
S0, S1, SD, SY = 13.6, 22.2, 0.6, WT                       # full height (ref 02: slot back wall runs to ~19.0)
for r in RIB: ribbon(F, 0, S0, r); ribbon(F, S1, L, r)
for a, b in ((2.4, 5.8), (7.4, 9.6)):            # colonnade, storefront 1.8 m back (ref 00 back-projected: column 5.8-7.4, solid 9.6-13.6)
    opening(F, a, b, 0.15, 4.2, 1.8, sill_mk='conc')                                 # top 4.2 (ref 00, solved pose)
    glazing(F, a, b, 0.15, 4.0, -1.8, 1.2, transom=[2.6], lit=0.6)
    box('pc', F, a, b, 4.0, 4.2, -1.8, -1.75, skip=('back',))
    lamp_box(F, (a + b) / 2 - 0.25, (a + b) / 2 + 0.25, 4.2, -1.2, -0.6)
opening(F, 25.0, L - 0.6, 1.2, 3.6, 0.3, sill_mk='conc')                               # (inferred, no photo)
glazing(F, 25.0, L - 0.6, 1.2, 3.6, -0.3, 1.2, transom=[3.0])
opening(F, S0, S1, 0, SY, SD, sides='lrt')
E0, E1, ED_ = 14.6, 21.0, 0.4                                                          # entrance (ref 02: sidelight + 2 door pairs)
wall('pc', F, S0, S1, 0, SY, [(E0, E1, 0.15, 2.9), (15.0, 20.6, 3.7, 18.1)], d=-SD)
reveal(F, E0, E1, 0.15, 2.9, ED_, 'dark', dface=-SD, sill_mk='conc')
glazing(F, E0, 15.9, 0.15, 2.3, -SD - ED_, 1.3, lit=1)
door_pair(F, 15.9, 18.45, 0.15, 2.3, -SD - ED_); door_pair(F, 18.45, 21.0, 0.15, 2.3, -SD - ED_)    # door head 2.3 (ref 02)
glazing(F, E0, E1, 2.3, 2.9, -SD - ED_, 1.28, lit=1)
# canopy: dark fascia 2.9-3.7, s 14.6-21.0, 1.4 m out from the band face (ref 02 solved pose), lit soffit, white letters
box('dark', F, 14.6, 21.0, 2.9, 3.7, -SD, 1.4, skip=('back',))
box('lamp', F, 15.0, 20.6, 2.88, 2.9, 0.0, 1.2, skip=('top',))
text('sign', F, 17.8, 3.3, 'SNELL ENGINEERING CENTER', 0.26, 1.4, depth=0.02, spacing=1.1)
# glazed atrium s 15.0-20.6 projecting from the slot back plane to d +0.1, glass 5.0 -> 16.6, sloped top to 17.6;
# 8 x 8 grid of dark mullions / transoms (ref 02)
A0, A1, AF, AB, AY0, AY1, AY2 = 15.0, 20.6, 0.1, -SD, 3.7, 16.95, 18.1    # ref 02 solved pose: 8 rows of ~1.66 m
NR, NC = 8, 8
rh, cw = (AY1 - AY0) / NR, (A1 - A0) / NC
for r in range(NR):
    for c in range(NC):
        poly('glassLit' if rnd.random() < 0.5 else 'glass', [F.P(A0 + c * cw, AY0 + r * rh, AF), F.P(A0 + (c + 1) * cw, AY0 + r * rh, AF),
                                                              F.P(A0 + (c + 1) * cw, AY0 + (r + 1) * rh, AF), F.P(A0 + c * cw, AY0 + (r + 1) * rh, AF)], F.N)
for s in (A0, A1):
    poly('glass', [F.P(s, AY0, AB), F.P(s, AY0, AF), F.P(s, AY1, AF), F.P(s, AY1, AB)], F.T if s == A1 else -F.T)
    poly('glass', [F.P(s, AY1, AB), F.P(s, AY1, AF), F.P(s, AY2, AB)], F.T if s == A1 else -F.T)
sl = F.N * (AY2 - AY1) + UP * (AF - AB)
poly('glass', [F.P(A0, AY1, AF), F.P(A1, AY1, AF), F.P(A1, AY2, AB), F.P(A0, AY2, AB)], sl)
poly('dark', [F.P(A0, AY0, AB), F.P(A1, AY0, AB), F.P(A1, AY0, AF), F.P(A0, AY0, AF)], DN)
for c in range(NC + 1):                                                                # mullions (front + sloped)
    s = A0 + c * cw
    box('dark', F, s - 0.04, s + 0.04, AY0, AY1, AF, AF + 0.08, skip=('back',))
    poly('dark', [F.P(s - 0.04, AY1, AF + 0.02), F.P(s + 0.04, AY1, AF + 0.02), F.P(s + 0.04, AY2, AB + 0.02), F.P(s - 0.04, AY2, AB + 0.02)], sl)
for r in range(NR + 1):                                                                # transoms (front + sides)
    y = AY0 + r * rh
    box('dark', F, A0, A1, y - 0.035, y + 0.035, AF, AF + 0.07, skip=('back',))
    for s in (A0, A1): box('dark', F, s - 0.03, s + 0.03, y - 0.035, y + 0.035, AB, AF)
box('dark', F, A0 - 0.05, A1 + 0.05, AY2 - 0.05, AY2 + 0.05, AB - 0.02, AB + 0.08)

# ================================================================== W stub, party-wall parapet, walls, joints, grooves
F = FSW
box('pc', F, 0, F.L, 17.9, WT, -0.4, -0.06, skip=('bottom',))
for F in (FSE, FNE, FNW, FW):
    wall('pc', F, 0, F.L, 0, WT, H[id(F)])
# panel joints (precast 1986: vertical joints ~6.5 m apart on every band, groove pair in the top panel)
BANDS = [(4.6, RIB[0][0] - CH_BOT), (RIB[0][1] + CH_TOP, RIB[1][0] - CH_BOT), (RIB[1][1] + CH_TOP, RIB[2][0] - CH_BOT), (RIB[2][1] + CH_TOP, WT)]
for F in (FSE, FNE, FNW):
    n = max(1, round(F.L / 6.5))
    for k in range(1, n):
        s = F.L * k / n
        for y0, y1 in BANDS:
            if any(h[0] < s < h[1] and h[2] < (y0 + y1) / 2 < h[3] for h in H[id(F)]): continue
            if F is FSE and S0 - 0.2 < s < S1 + 0.2: continue
            box('joint', F, s - 0.008, s + 0.008, y0, y1, 0, 0.004, skip=('back', 'top', 'bottom'))
for F in (FSE, FNE, FNW, FW):
    for y in (18.35, 18.65):
        segs = [(0, F.L)] if F is not FSE else [(0, S0), (S1, F.L)]
        for a, b in segs: box('joint', F, a, b, y - 0.02, y + 0.02, 0, 0.004, skip=('back', 'left', 'right'))

# ================================================================== roof, parapet, coping, interior core
P = ccw(POLY)
ring('pc', P, WT, TOP, 0.04, PT)
prism_sides('pc', offset(P, PT), YR, WT, inward=True)
poly('roof', [(*p, YR) for p in offset(P, PT)], UP)
CORE = offset(P, 2.6)
prism_sides('pc', CORE, 0.2, YR)                     # opaque core behind the recesses (shadows)

# ---- penthouse A (partial 5th storey, window band on NW / NE), penthouse B (louvres), fan enclosure, units
PH_A = [(15.8, 156.6), (32.4, 147.7), (42.1, 165.9), (25.4, 174.8)]
PH_B = [(9.9, 174.5), (21.9, 168.1), (25.4, 174.8), (12.7, 179.8)]
for F in edge_frames(PH_A):
    mx, mz = F.g(F.L / 2)
    hs = []
    if min(math.hypot(mx - 24.1, mz - 152.15), math.hypot(mx - 37.25, mz - 156.8)) < 1.0:
        hs = [(1.0, F.L - 1.0, 20.0, 21.4)]
        reveal(F, 1.0, F.L - 1.0, 20.0, 21.4, 0.3, 'pc', sill_mk='pc')
        glazing(F, 1.0, F.L - 1.0, 20.0, 21.4, -0.3, 0.8, zone='C')
    wall('pc', F, 0, F.L, YR, 23.5, hs)
PA = ccw(PH_A)
ring('pc', PA, 23.5, 23.6, 0.03, 0.25); prism_sides('pc', offset(PA, 0.25), 23.1, 23.5, inward=True)
poly('roof', [(*p, 23.1) for p in offset(PA, 0.25)], UP)
for F in edge_frames(PH_B):
    mx, mz = F.g(F.L / 2)
    hs = []
    if math.hypot(mx - 19.05, mz - 177.3) < 1.0:
        for k in range(4):
            s = 1.5 + k * (F.L - 3) / 4
            hs.append((s, s + 1.6, 19.4, 21.6)); reveal(F, s, s + 1.6, 19.4, 21.6, 0.08, 'pc'); louver(F, s, s + 1.6, 19.4, 21.6, -0.08)
    wall('pc', F, 0, F.L, YR, 23.8, hs)
poly('dark', [(*p, 23.8) for p in ccw(PH_B)], UP)
ANG = math.atan2(FNE.tz, FNE.tx)
F = FNE
box('lmet', F, 22.5, 27.8, YR, 22.4, -8.6, -5.8, skip=('bottom',))               # cooling tower (BPDA 22.6)
c = F.g(25.15, -7.2); cyl('dark', c[0], c[1], 1.3, 22.4, 22.9)
for s0, s1, d0, d1 in ((21.5, 31.0, -9.6, -9.5), (21.5, 31.0, -1.9, -1.8), (21.5, 21.6, -9.6, -1.8), (30.9, 31.0, -9.6, -1.8)):
    box('lmet', F, s0, s1, YR, 21.0, d0, d1, skip=('bottom',))                   # screen around the fan enclosure
for k in range(9):                                                                # screen posts
    s = 21.5 + k * 9.5 / 8
    for d in (-9.65, -1.75): box('dark', F, s - 0.05, s + 0.05, YR, 21.05, d - 0.05, d + 0.05, skip=('bottom',))
for x, z, w, d, y0 in ((39.3, 169.0, 2.4, 1.4, YR), (32.7, 171.9, 1.6, 1.6, YR), (35.1, 179.2, 2.8, 1.2, YR),
                       (42.1, 163.5, 1.8, 1.2, YR), (26.0, 154.0, 2.6, 1.3, 23.1), (35.1, 161.0, 1.8, 1.8, 23.1)):
    wbox('lmet', x, z, w, d, y0, y0 + 1.3, ANG)
    wbox('dark', x, z, w * 0.6, d * 0.6, y0 + 1.3, y0 + 1.36, ANG)                # fan grille

# ================================================================== build one mesh per material
tris = 0
for k, (V, Fs) in G.items():
    if not Fs: continue
    me = bpy.data.meshes.new(f'{SLUG}:{M[k].name}')
    me.from_pydata([tuple(v) for v in V], [], Fs); me.validate(); me.update()
    bm = bmesh.new(); bm.from_mesh(me)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=0.0005)
    uv = bm.loops.layers.uv.new('UVMap')
    for f in bm.faces:
        n = f.normal; ax = max(range(3), key=lambda i: abs(n[i]))
        for l in f.loops:
            p = l.vert.co
            l[uv].uv = (p.x, p.y) if ax == 2 else ((p.y, p.z) if ax == 0 else (p.x, p.z))
    bm.to_mesh(me); bm.free()
    me.materials.append(M[k])
    tris += sum(len(p.vertices) - 2 for p in me.polygons)
    o = bpy.data.objects.new(f'{SLUG}:{M[k].name}', me); COL.objects.link(o)
print('SNELL-ENG meshes', len(COL.objects), 'tris', tris)
os.makedirs(os.path.dirname(OUT), exist_ok=True)
bpy.ops.wm.save_as_mainfile(filepath=OUT, compress=True)
print('SAVED', OUT)
