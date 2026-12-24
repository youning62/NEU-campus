# Cullinane Hall (288 St. Botolph St, NEU) — headless Blender generator (facade campaign 2026-12-23).
# usage: blender -b assets/blender/core/cullinane-hall.blend --python research/buildings/cullinane-hall/facades.py
#        (also works on an empty file: blender -b --python ...)
# Spec and sources: research/buildings/cullinane-hall/spec.md
# Collections: cullinane_src (editable parts; wall slabs with Boolean openings; excluded from the view layer)
#              cullinane_export (one baked mesh per material: what tools/blender/blend2glb.py exports).
# Axes: X = east, Y = north (= -game z), Z = up, metres. Origin 42.3398 N 71.0892 W (never moved).
import bpy, bmesh, math, random, os
import numpy as np
from mathutils import Vector, Matrix

random.seed(288)
SLUG = 'cullinane-hall'
OUT = os.path.abspath('assets/blender/core/cullinane-hall.blend')

# ------------------------------------------------------------------ reset
for o in list(bpy.data.objects): bpy.data.objects.remove(o, do_unlink=True)
for c in list(bpy.data.collections): bpy.data.collections.remove(c)
for blk in (bpy.data.meshes, bpy.data.curves, bpy.data.materials, bpy.data.images):
    for x in list(blk): blk.remove(x)
scene = bpy.context.scene
scene['neu_slug'] = SLUG
scene['neu_axes'] = 'X=east Y=north Z=up, metres, origin 42.3398N 71.0892W'
SRC = bpy.data.collections.new('cullinane_src'); scene.collection.children.link(SRC)
EXP = bpy.data.collections.new('cullinane_export'); scene.collection.children.link(EXP)

# ------------------------------------------------------------------ materials
def brick_image():
    """running-bond red-brown brick with grey mortar, 2.4 m tile: 36 courses (6.7 cm), 12 bricks per row.
    Absolute sRGB colours (the material multiplies by white)."""
    W = 512; rows, cols = 36, 12
    rh, cw = W / rows, W / cols
    rng = np.random.default_rng(288)
    yy, xx = np.mgrid[0:W, 0:W]
    r = (yy / rh).astype(int)
    off = np.where(r % 2 == 1, cw / 2, 0)
    c = ((xx + off) / cw).astype(int) % (cols + 1)
    tone = rng.normal(1.0, 0.07, (rows + 1, cols + 2))
    base = np.array([0x6b, 0x3d, 0x2f]) / 255.0
    mortar = np.array([0x8a, 0x83, 0x78]) / 255.0
    jy = (yy % rh) < 2.0
    jx = ((xx + off) % cw) < 2.0
    img = np.ones((W, W, 4), np.float32)
    t = tone[r, c] * rng.normal(1.0, 0.03, (W, W))
    for k in range(3):
        img[:, :, k] = np.clip(np.where(jy | jx, mortar[k], base[k] * t), 0, 1)
    im = bpy.data.images.new('cullinane_brick', W, W, alpha=False)
    im.pixels.foreach_set(img[::-1].ravel())
    im.pack()
    return im

def lin(hexcol):
    h = hexcol.lstrip('#'); col = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return [((c + 0.055) / 1.055) ** 2.4 if c > 0.04045 else c / 12.92 for c in col]

def mat(name, hexcol, rough=0.85, metal=0.0, image=None, emit=None):
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    L = lin(hexcol)
    b.inputs['Base Color'].default_value = (*L, 1)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    if image is not None:
        t = m.node_tree.nodes.new('ShaderNodeTexImage'); t.image = image
        m.node_tree.links.new(t.outputs['Color'], b.inputs['Base Color'])
    if emit:
        b.inputs['Emission Color'].default_value = (*emit, 1)
        b.inputs['Emission Strength'].default_value = 0.0
    m.diffuse_color = (*L, 1)
    return m

M = {
    'brick': mat('cullinane_brick', '#6b3d2f', 0.9, image=brick_image()),   # red-brown brick, grey mortar
    'lime':  mat('cullinane_limestone', '#b8a888', 0.8),                    # limestone / cast stone trim
    'conc':  mat('cullinane_concrete', '#9d998e', 0.9),                     # plinth, landing, stairs
    'frame': mat('cullinane_frame', '#2f3b33', 0.55, 0.2),                  # dark green-black window frames, doors
    'sash':  mat('cullinane_sash', '#d8d4c8', 0.6),                         # white sashes (E face)
    'metal': mat('cullinane_metal', '#3a3c3d', 0.5, 0.6),                   # coping, rails, mast, downpipes
    'roof':  mat('cullinane_roof', '#c4c4bf', 0.95),                        # roof membrane
    'unit':  mat('cullinane_units', '#a9adad', 0.55, 0.4),                  # rooftop HVAC, AC units
    'sign':  mat('cullinane_sign', '#151515', 0.5),                         # black name plaque, white text uses 'sash'
    'glass': mat('glassCullinane', '#3a454c', 0.12, 0.35),                  # dims at night
    'glassLit': mat('glassLitCullinane', '#43505a', 0.12, 0.35),            # warm glow at night
    'lamp':  mat('lampCullinane', '#fff1d0', 0.4, emit=(1.0, 0.82, 0.55)),
}

# ------------------------------------------------------------------ footprint and facade frames
def B(p): return (p[0], -p[1])      # game (x,z) -> blender (X,Y)
A0, A1, A2, A3 = (211.6, -7.6), (236.6, -22.5), (216.2, -59.5), (201.6, -51.6)
A4, A5 = (217.0, -21.6), (208.2, -16.4)
E4 = (232.158, -30.557)           # split point on the E edge: main block N of E4-A4, S block south of it
MAIN = [A2, A3, A4, E4]
SOUTH = [A5, A0, A1, E4]

class Fr:
    """edge a->b (game coords); seen from outside a is LEFT. local (u along, -d, y up); outward = +d."""
    def __init__(s, ag, bg):
        a, b = Vector((*B(ag), 0)), Vector((*B(bg), 0))
        d = b - a; s.L = d.length; s.t = d / s.L; s.a = a
        s.n = Vector((s.t.y, -s.t.x, 0)); s.rot = math.atan2(s.t.y, s.t.x)
        s.M = Matrix.Translation(a) @ Matrix.Rotation(s.rot, 4, 'Z')

F0 = Fr(A0, A1)   # S, inner campus side (u from SW corner)          NO REFERENCE
F1 = Fr(A1, A2)   # E, garage alley (u from SE corner; N end refs)     N END ONLY
F2 = Fr(A2, A3)   # N, St. Botolph St (u from NE corner)               refs
F3 = Fr(A3, A4)   # W, service drive / Mugar (u from NW corner)        oblique refs
F4 = Fr(A4, A5)   # N face of the S wing (u from the inner corner A4)  frontal ref
F5 = Fr(A5, A0)   # W face of the S wing (u from its N corner)         NO REFERENCE

class MB:
    def __init__(s): s.v = []; s.f = []
    def _v(s, u, y, d): s.v.append((u, -d, y)); return len(s.v) - 1
    def poly(s, pts): s.f.append(tuple(s._v(*p) for p in pts)); return s
    def prism(s, prof, d0, d1):
        """extrude a (u,y) polygon between depths d0<d1"""
        n = len(prof)
        fr = [s._v(u, y, d1) for u, y in prof]
        bk = [s._v(u, y, d0) for u, y in prof]
        s.f.append(tuple(fr)); s.f.append(tuple(reversed(bk)))
        for k in range(n):
            j = (k + 1) % n
            s.f.append((bk[k], bk[j], fr[j], fr[k]))
        return s
    def sweep(s, u0, u1, prof, y0=0.0):
        """closed profile [(d,y)...] swept along u0..u1 (cornices, bands)"""
        n = len(prof)
        A = [s._v(u0, y + y0, d) for d, y in prof]; Bv = [s._v(u1, y + y0, d) for d, y in prof]
        for k in range(n):
            j = (k + 1) % n
            s.f.append((A[k], A[j], Bv[j], Bv[k]))
        s.f.append(tuple(reversed(A))); s.f.append(tuple(Bv))
        return s

def mbox(mb, u0, u1, y0, y1, d0, d1):
    P = [(u0, y0, d0), (u1, y0, d0), (u1, y0, d1), (u0, y0, d1), (u0, y1, d0), (u1, y1, d0), (u1, y1, d1), (u0, y1, d1)]
    i = [mb._v(*p) for p in P]
    for f in [(0, 1, 2, 3), (4, 7, 6, 5), (3, 2, 6, 7), (1, 0, 4, 5), (0, 3, 7, 4), (2, 1, 5, 6)]:
        mb.f.append(tuple(i[k] for k in f))
    return mb

def obj(name, mb, F, mkey, coll=SRC, closed=True):
    me = bpy.data.meshes.new(name)
    me.from_pydata(mb.v, [], mb.f); me.validate(clean_customdata=False); me.update()
    if closed:
        bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me); coll.objects.link(o)
    if F is not None: o.matrix_world = F.M
    if mkey: me.materials.append(M[mkey])
    return o

# --- arch helpers
def seg_arch(u0, u1, ys, rise):
    """segmental (or semicircular, rise = w/2) arch over u0..u1 springing at ys: centre (cu, cy), R, half-angle"""
    w = u1 - u0; R = (w * w / 4 + rise * rise) / (2 * rise)
    return (u0 + u1) / 2, ys + rise - R, R, math.asin(min(1.0, (w / 2) / R))

def arc_pts(cu, cy, R, phi, seg, rev=False):
    a = [math.pi / 2 + phi - 2 * phi * k / seg for k in range(seg + 1)]   # left spring -> right spring
    if rev: a = a[::-1]
    return [(cu + R * math.cos(t), cy + R * math.sin(t)) for t in a]

def opening_poly(o):
    """o = (u0, u1, y0, ys, rise): rectangle with a segmental head (rise 0 = flat). CCW seen from outside."""
    u0, u1, y0, ys, rise = o
    if rise <= 0.001: return [(u0, y0), (u1, y0), (u1, ys), (u0, ys)]
    cu, cy, R, phi = seg_arch(u0, u1, ys, rise)
    seg = 10 if rise > 0.3 else 5
    return [(u0, y0), (u1, y0)] + arc_pts(cu, cy, R, phi, seg, rev=True)

def arc_band(mb, o, r0, r1, d0, d1, seg=None):
    """voussoir ring / frame head along the arch of opening o, radial r0..r1 beyond the intrados"""
    u0, u1, y0, ys, rise = o
    cu, cy, R, phi = seg_arch(u0, u1, ys, rise)
    seg = seg or (10 if rise > 0.3 else 5)
    inn = arc_pts(cu, cy, R + r0, phi, seg); out = arc_pts(cu, cy, R + r1, phi, seg)
    for k in range(seg):
        mb.prism([inn[k], inn[k + 1], out[k + 1], out[k]][::-1], d0, d1)

def cutter(name, ops, F):
    mb = MB()
    for o in ops: mb.prism(opening_poly(o), -0.9, 0.4)
    c = obj('cut_' + name, mb, F, None)
    c.display_type = 'WIRE'; c.hide_render = True
    return c

T = 0.35   # wall slab thickness (parapets are the slab tops)
def slab(name, F, u0, u1, top, cutters, mkey='brick', y0=0.0):
    mb = MB(); mbox(mb, u0, u1, y0, top, -T, 0.0)
    o = obj(name, mb, F, mkey)
    for c in cutters:
        b = o.modifiers.new('open_' + c.name, 'BOOLEAN'); b.operation = 'DIFFERENCE'; b.solver = 'EXACT'; b.object = c
    return o

GLASS = {}   # (F, key) -> MB : panes grouped per facade and night state
def pane(F, pts, d, lit=None):
    lit = (random.random() < 0.45) if lit is None else lit
    mb = GLASS.setdefault((id(F), 'glassLit' if lit else 'glass'), (F, MB()))[1]
    mb.poly([(u, y, d) for u, y in pts])

def sash_rect(mb, u0, u1, y0, y1, cols=1, rails=(), d=-0.12, fw=0.06, mw=0.045):
    dd0, dd1 = d - 0.03, d + 0.04
    mbox(mb, u0, u1, y0, y0 + fw, dd0, dd1); mbox(mb, u0, u1, y1 - fw, y1, dd0, dd1)
    mbox(mb, u0, u0 + fw, y0, y1, dd0, dd1); mbox(mb, u1 - fw, u1, y0, y1, dd0, dd1)
    for k in range(1, cols):
        u = u0 + (u1 - u0) * k / cols; mbox(mb, u - mw / 2, u + mw / 2, y0, y1, dd0, dd1)
    for y in rails: mbox(mb, u0, u1, y - mw / 2, y + mw / 2, dd0, dd1)

def window(F, o, fmb, kind, rec=0.12, cols=1, rail=None, sill=True, ring=0.22, trim=None):
    """punched window: glass pane in the opening outline, frame (fmb) along it + rails, stone sill, rowlock ring.
    kind: 'dh' double-hung (meeting rail at `rail`), 'fix'"""
    u0, u1, y0, ys, rise = o
    pane(F, opening_poly(o), -rec - 0.01)
    sash_rect(fmb, u0, u1, y0, ys + (0 if rise > 0.001 else 0), cols, [rail] if rail else [], d=-rec)
    if rise > 0.001:
        arc_band(fmb, o, -0.06, 0.0, -rec - 0.03, -rec + 0.04)
    if trim is not None:
        if sill: mbox(trim['lime'], u0 - 0.07, u1 + 0.07, y0 - 0.1, y0, -0.02, 0.07)
        if rise > 0.001 and ring: arc_band(trim['brick'], o, 0.0, ring, 0.0, 0.025)
        elif ring: mbox(trim['brick'], u0 - 0.05, u1 + 0.05, ys, ys + ring, 0.0, 0.02)   # soldier-course flat arch

def trims(): return {'lime': MB(), 'brick': MB(), 'conc': MB(), 'metal': MB(), 'unit': MB(), 'frame': MB()}
def flush(prefix, F, tr):
    for k, mb in tr.items():
        if mb.f: obj(f'{prefix}_{k}', mb, F, k)

# ================================================================== FACADE 2: N, St. Botolph Street (principal)
L2 = F2.L
TOP_F = 11.1                      # raised front parapet (returns 2.6 m on E and W)
CW, PWI = 1.05, 0.85              # corner / inner pier widths
BAYW = (L2 - 2 * CW - 2 * PWI) / 3
piers = [(0.0, CW)]
u = CW
for k in range(3):
    u += BAYW
    if k < 2: piers.append((u, u + PWI)); u += PWI
piers.append((L2 - CW, L2))
bays = [(piers[k][1], piers[k + 1][0]) for k in range(3)]
PP = 0.15                          # pier projection
GF_W, UF_W = 3.3, 3.1
gf = [((a + b) / 2 - GF_W / 2, (a + b) / 2 + GF_W / 2, 1.5, 3.2, 0.0) for a, b in bays]
uf = [((a + b) / 2 - UF_W / 2, (a + b) / 2 + UF_W / 2, 4.85, 6.8, 0.95) for a, b in bays]
c_ = (bays[1][0] + bays[1][1]) / 2
door = (c_ - 1.4, c_ + 1.4, 0.0, 3.2, 0.0)
c2 = cutter('f2', [gf[0], gf[2], door] + uf, F2)
slab('f2_wall', F2, 0.0, L2, TOP_F, [c2])
tr = trims(); fr = MB()
# piers, limestone pier bases, imposts, corner pier parapet blocks with stone caps
for i, (a, b) in enumerate(piers):
    corner = i in (0, len(piers) - 1)
    mbox(tr['brick'], a, b, 1.45, 9.3, 0.0, PP)
    mbox(tr['lime'], a - 0.03, b + 0.03, 0.0, 1.45, 0.0, PP + 0.04)                 # pier base
    mbox(tr['lime'], a - 0.03, b + 0.03, 1.35, 1.45, 0.0, PP + 0.07)                # base cap
    if corner:
        mbox(tr['brick'], a, b, 9.9, 11.45, -T, PP - 0.03)                          # stepped corner block
        mbox(tr['lime'], a - 0.04, b + 0.04, 11.45, 11.6, -T - 0.04, PP + 0.02)    # stone cap
# imposts: stone blocks where the arch rings spring (both sides of every upper window)
for (u0, u1, y0, ys, rise) in uf:
    for uu in (u0 - 0.32, u1 + 0.02): mbox(tr['lime'], uu, uu + 0.3, ys - 0.18, ys + 0.12, 0.0, 0.08)
# bay walls: base course, GF window, lintel with cap, 2F arched window, sill course
for k, (a, b) in enumerate(bays):
    mbox(tr['lime'], a, b, 0.0, 0.3, 0.0, 0.04)
    mbox(tr['lime'], a, b, 3.2, 3.95, 0.0, 0.1)                                     # lintel block
    tr['lime'].sweep(a, b, [(0.0, 0.0), (0.12, 0.0), (0.16, 0.06), (0.16, 0.12), (0.0, 0.12)], y0=3.95)   # cap moulding
    mbox(tr['lime'], a, b, 4.72, 4.85, 0.0, 0.09)                                   # 2F sill course
for o in (gf[0], gf[2]):
    window(F2, o, fr, 'fix', rec=0.18, cols=3, rail=2.85, trim=tr, ring=0)
for o in uf:
    u0, u1, y0, ys, rise = o
    pane(F2, opening_poly((u0, u1, y0, ys, 0.0)), -0.19)
    sash_rect(fr, u0, u1, y0, ys, 3, [], d=-0.18, fw=0.07, mw=0.06)
    fr.prism([(u0, ys), (u1, ys)] + arc_pts(*seg_arch(u0, u1, ys, rise), 10, rev=True)[1:-1], -0.2, -0.16)   # dark arched head panel
    arc_band(fr, o, -0.07, 0.0, -0.21, -0.14)
    mbox(tr['lime'], u0 - 0.06, u1 + 0.06, y0 - 0.1, y0, 0.0, 0.1)                  # sloped sill (box)
    arc_band(tr['brick'], o, 0.0, 0.45, 0.0, 0.04)                                  # 3-course rowlock ring
# frieze corbel band, limestone cornice band, parapet coping (+ returns)
tr['brick'].sweep(0.0, L2, [(0.0, 9.3), (PP + 0.05, 9.3), (PP + 0.05, 9.6), (0.0, 9.6)])
for k in range(int(L2 / 0.45)):                                                     # corbel table dentils
    uu = 0.12 + k * 0.45; mbox(tr['brick'], uu, uu + 0.22, 9.12, 9.3, PP - 0.02, PP + 0.04)
tr['lime'].sweep(-0.3, L2 + 0.3, [(0.0, 0.0), (PP + 0.15, 0.0), (PP + 0.15, 0.22), (PP + 0.1, 0.3), (0.0, 0.3)], y0=9.6)
mbox(tr['metal'], 0.0, L2, TOP_F, TOP_F + 0.07, -T - 0.03, 0.06)
# entrance: deep reveal (1.0 m), double door + transom, recess lamp, steps-free (flush with sidewalk)
a, b = door[0], door[1]; RD = 1.0
mbox(tr['brick'], a, a + 0.12, 0.0, 3.2, -RD, -T + 0.01); mbox(tr['brick'], b - 0.12, b, 0.0, 3.2, -RD, -T + 0.01)
mbox(tr['brick'], a, b, 3.08, 3.2, -RD, -T + 0.01)
mbox(fr, a + 0.12, b - 0.12, 2.45, 3.08, -RD - 0.02, -RD + 0.04)                   # transom panel
sash_rect(fr, a + 0.12, a + 0.12 + 1.0, 0.0, 2.45, 1, [1.0], d=-RD, fw=0.1)        # leaf 1
sash_rect(fr, a + 1.12, a + 2.12, 0.0, 2.45, 1, [1.0], d=-RD, fw=0.1)              # leaf 2
sash_rect(fr, a + 2.12, b - 0.12, 0.0, 2.45, 1, [], d=-RD, fw=0.08)                # sidelight
mbox(fr, a + 0.95, a + 1.29, 0.95, 1.0, -RD + 0.04, -RD + 0.1)                     # push bars
pane(F2, [(a + 0.12, 0.0), (b - 0.12, 0.0), (b - 0.12, 2.45), (a + 0.12, 2.45)], -RD - 0.005, lit=True)
mbox(tr['conc'], a, b, 0.0, 0.05, -RD, 0.0)                                         # threshold
lmp = MB(); mbox(lmp, c_ - 0.15, c_ + 0.15, 3.05, 3.08, -0.75, -0.45); obj('f2_lamp_recess', lmp, F2, 'lamp')
# name plaque over the door ("Cullinane Hall", NEU red N), carved stone cartouche, wall lamp
sg = MB(); mbox(sg, c_ - 0.45, c_ + 0.45, 4.12 - 0.14, 4.12 + 0.14, 0.0, 0.03); obj('f2_plaque', sg, F2, 'sign')
cu_ = bpy.data.curves.new('f2_txt', 'FONT'); cu_.body = 'Cullinane Hall'; cu_.size = 0.1
cu_.align_x = 'CENTER'; cu_.align_y = 'CENTER'; cu_.extrude = 0.004
to = bpy.data.objects.new('f2_txt', cu_); SRC.objects.link(to)
to.matrix_world = F2.M @ Matrix.Translation((c_, -0.036, 4.12)) @ Matrix.Rotation(math.pi / 2, 4, 'X')
cu_.materials.append(M['sash'])
pa, pb = piers[2]                                                                    # pier W of the entrance
pc = (pa + pb) / 2
shield = [(pc - 0.27, 3.35), (pc + 0.27, 3.35), (pc + 0.27, 2.75), (pc + 0.12, 2.5), (pc, 2.42), (pc - 0.12, 2.5), (pc - 0.27, 2.75)]
tr['brick'].prism(shield, PP, PP + 0.06)                                             # terracotta cartouche (brick tone)
tr['brick'].prism([(pc - 0.32, 3.35), (pc + 0.32, 3.35), (pc + 0.22, 3.48), (pc - 0.22, 3.48)], PP, PP + 0.08)
p3a, p3b = piers[3]
mbox(tr['metal'], p3a + 0.3, p3a + 0.55, 3.1, 3.45, PP, PP + 0.2)                   # wall pack on the W pier
lmp = MB(); mbox(lmp, p3a + 0.32, p3a + 0.53, 3.08, 3.1, PP + 0.02, PP + 0.18); obj('f2_lamp_wall', lmp, F2, 'lamp')
obj('f2_frames', fr, F2, 'frame')
flush('f2', F2, tr)

# ================================================================== FACADE 1: E (garage alley)
L1 = F1.L
UE = math.hypot(E4[0] - A1[0], E4[1] - A1[1])        # 9.2: S block / main block split on this face
YB = -1.8                          # S block walls + base courses run below grade (terrain to be lowered on the S side)
TOP_M, TOP_S = 10.6, 8.5           # r3: S block parapet from the frontal wing photo (window-width scale), not BPDA
e_lo = [(1.65 + 3.4 * k - 0.55, 1.65 + 3.4 * k + 0.55, 1.7, 3.45, 0.15) for k in range(12)]
e_up = [(1.65 + 3.4 * k - 0.55, 1.65 + 3.4 * k + 0.55, 5.2, 7.1, 0.0) for k in range(12)]
c1 = cutter('f1', e_lo + e_up, F1)
slab('f1_wall_s', F1, 0.0, UE, TOP_S, [c1], y0=YB)
slab('f1_wall_m', F1, UE, L1 - 2.6, TOP_M, [c1])
slab('f1_wall_front', F1, L1 - 2.6, L1, TOP_F, [c1])
tr = trims(); sa = MB()
for o in e_lo: window(F1, o, sa, 'dh', rec=0.1, rail=(o[2] + o[3]) / 2 + 0.1, trim=tr)
for o in e_up: window(F1, o, sa, 'dh', rec=0.1, rail=(o[2] + o[3]) / 2 + 0.1, trim=tr)
obj('f1_sashes', sa, F1, 'sash')
mbox(tr['conc'], 0.0, UE, YB, 0.5, 0.0, 0.03); mbox(tr['conc'], UE, L1, 0.0, 0.5, 0.0, 0.03)
mbox(tr['metal'], 0.0, UE, TOP_S, TOP_S + 0.07, -T - 0.03, 0.05)
mbox(tr['metal'], UE, L1 - 2.6, TOP_M, TOP_M + 0.07, -T - 0.03, 0.05)
mbox(tr['metal'], L1 - 2.6, L1, TOP_F, TOP_F + 0.07, -T - 0.03, 0.06)
tr['lime'].sweep(L1 - 2.6, L1 + 0.01, [(0.0, 0.0), (0.3, 0.0), (0.3, 0.22), (0.25, 0.3), (0.0, 0.3)], y0=9.6)   # cornice return
tr['brick'].sweep(L1 - 2.6, L1, [(0.0, 9.3), (0.2, 9.3), (0.2, 9.6), (0.0, 9.6)])
mbox(tr['lime'], L1 - 2.6, L1, 0.0, 1.45, 0.0, 0.04)                                 # base return of the corner pier
# pipe mast on the E face near the N end (photo 520159972730081): grade to 15.15 m, diagonal stay at the top
MU = L1 - 1.5                       # between the NE corner and the first E-face window column (photo)
mbox(tr['metal'], MU - 0.05, MU + 0.05, 0.0, 15.15, 0.06, 0.16)
for y in (2.5, 5.5, 8.5): mbox(tr['metal'], MU - 0.08, MU + 0.08, y, y + 0.06, 0.0, 0.16)
for k in range(10):                                                                  # diagonal stay (stepped)
    s = k / 10; mbox(tr['metal'], MU - 1.3 * (1 - s) - 0.025, MU - 1.3 * (1 - s) + 0.06, 10.6 + 3.4 * s, 10.6 + 3.4 * s + 0.36, 0.08, 0.12)
# gooseneck lamp at the N corner, ~4.3 m
GU = L1 - 0.6
mbox(tr['metal'], GU - 0.04, GU + 0.04, 4.1, 4.5, 0.0, 0.06); mbox(tr['metal'], GU - 0.03, GU + 0.03, 4.44, 4.5, 0.0, 0.45)
mbox(tr['metal'], GU - 0.15, GU + 0.15, 4.3, 4.45, 0.3, 0.6)
lmp = MB(); mbox(lmp, GU - 0.12, GU + 0.12, 4.28, 4.3, 0.33, 0.57); obj('f1_lamp', lmp, F1, 'lamp')
flush('f1', F1, tr)

# ================================================================== FACADE 3: W (service drive, Mugar side)
L3 = F3.L
w_lo = [(3.36 + 3.0 * k - 0.5, 3.36 + 3.0 * k + 0.5, 1.7, 3.3, 0.3) for k in range(11)]
w_up = [(3.36 + 3.0 * k - 0.5, 3.36 + 3.0 * k + 0.5, 5.0, 6.62, 0.48) for k in range(11)]
c3 = cutter('f3', w_lo + w_up, F3)
slab('f3_wall_front', F3, 0.0, 2.6, TOP_F, [c3])
slab('f3_wall', F3, 2.6, L3, TOP_M, [c3])
tr = trims(); fr = MB()
for o in w_lo + w_up: window(F3, o, fr, 'dh', rec=0.12, rail=(o[2] + o[3]) / 2 + 0.1, trim=tr)
mbox(tr['conc'], 0.0, L3, 0.0, 0.5, 0.0, 0.03)
mbox(tr['metal'], 0.0, 2.6, TOP_F, TOP_F + 0.07, -T - 0.03, 0.06)
mbox(tr['metal'], 2.6, L3, TOP_M, TOP_M + 0.07, -T - 0.03, 0.05)
tr['lime'].sweep(-0.01, 2.6, [(0.0, 0.0), (0.3, 0.0), (0.3, 0.22), (0.25, 0.3), (0.0, 0.3)], y0=9.6)
tr['brick'].sweep(0.0, 2.6, [(0.0, 9.3), (0.2, 9.3), (0.2, 9.6), (0.0, 9.6)])
mbox(tr['lime'], 0.0, 2.6, 0.0, 1.45, 0.0, 0.04)
# window AC units seen in 742586306424112 (S end of this face)
for (uu, y) in [(30.36, 5.0), (27.36, 1.7)]: mbox(tr['unit'], uu - 0.32, uu + 0.32, y + 0.02, y + 0.42, -0.1, 0.32)
obj('f3_frames', fr, F3, 'frame')
flush('f3', F3, tr)

# ================================================================== S block windows (F4 frontal ref; F0 / F5 assumed alike)
def sblock_win(u):
    # r3 heights above the service-drive sidewalk, read off 742586306424112 at 68 px/m (window width 0.95 m = 65 px):
    # GF 2.7-4.3, 2F 5.8-7.4, parapet 8.5 (r2 had 1.85-3.5 / 5.1-6.86 / 10.25, which left 3.4 m of brick above the 2F)
    return [(u - 0.475, u + 0.475, 2.7, 4.24, 0.06), (u - 0.475, u + 0.475, 5.8, 7.34, 0.06)]

# --- F4: N face of the S wing (frontal photo 742586306424112)
L4 = F4.L
f4w = []
for uu in (1.77, 3.41, 6.95, 8.64): f4w += sblock_win(uu)
DOOR4 = (4.65, 5.65, 1.3, 3.64, 0.06)
c4 = cutter('f4', f4w + [DOOR4], F4)
slab('f4_wall', F4, 0.0, L4, TOP_S, [c4], y0=YB)
tr = trims(); fr = MB()
for o in f4w: window(F4, o, fr, 'dh', rec=0.1, rail=(o[2] + o[3]) / 2 + 0.08, trim=tr)
sash_rect(fr, 4.65, 5.65, 1.3, 3.64, 1, [3.1], d=-0.15, fw=0.08)                    # door leaf with transom
mbox(fr, 4.73, 5.57, 1.38, 2.15, -0.16, -0.12)                                      # lower door panel
pane(F4, [(4.73, 2.15), (5.57, 2.15), (5.57, 3.06), (4.73, 3.06)], -0.15)
arc_band(tr['brick'], DOOR4, 0.0, 0.22, 0.0, 0.025)
mbox(tr['conc'], 0.0, L4, YB, 1.25, 0.0, 0.05)                                     # tall concrete plinth
mbox(tr['metal'], 0.0, L4, TOP_S, TOP_S + 0.07, -T - 0.03, 0.05)
# landing (u 4.3..6.1, 1.25 deep, top 1.3) and 8 risers parallel to the wall descending W to u 8.34
LD, L0_, L1_, DY, NR, RUN = 1.25, 4.3, 6.1, 1.3, 8, 0.28
mbox(tr['conc'], L0_, L1_, 0.0, DY, 0.0, LD)
for k in range(NR):
    mbox(tr['conc'], L1_ + k * RUN, L1_ + (k + 1) * RUN, 0.0, DY - (k + 1) * DY / NR + DY / NR * 0.999 - 0.0, 0.0, LD)
mbox(tr['conc'], L0_, L1_ + NR * RUN, 0.0, 0.15, LD, LD + 0.05)
# pipe railings: outer edge of landing + stair (sloped, stepped), landing E end, areaway rail at grade
def post(mb, u, d, y0, y1): mbox(mb, u - 0.025, u + 0.025, y0, y1, d - 0.025, d + 0.025)
for uu in (L0_ + 0.05, 5.2, L1_):
    post(tr['metal'], uu, LD - 0.06, DY, DY + 1.0)
mbox(tr['metal'], L0_ + 0.03, L1_, DY + 0.97, DY + 1.02, LD - 0.085, LD - 0.035)
for k in range(NR + 1):
    uu = L1_ + k * RUN; y = DY - k * DY / NR
    post(tr['metal'], uu, LD - 0.06, max(0.0, y - DY / NR), y + 0.95)
    if k < NR: mbox(tr['metal'], uu, uu + RUN, y + 0.93 - DY / NR * 0.5, y + 0.98 - DY / NR * 0.5, LD - 0.085, LD - 0.035)
post(tr['metal'], L0_ + 0.03, 0.6, DY, DY + 1.0); mbox(tr['metal'], L0_ + 0.005, L0_ + 0.055, DY + 0.97, DY + 1.02, 0.05, LD - 0.05)
for uu in np.arange(0.6, 4.31, 0.12): post(tr['metal'], uu, 1.3, 0.0, 1.1)         # areaway picket rail
mbox(tr['metal'], 0.6, 4.3, 1.07, 1.12, 1.27, 1.33); mbox(tr['metal'], 0.6, 4.3, 0.1, 0.14, 1.27, 1.33)
for (uu, y) in [(3.41, 2.7), (8.64, 2.7)]: mbox(tr['unit'], uu - 0.3, uu + 0.3, y + 0.02, y + 0.4, -0.08, 0.3)   # AC units
mbox(tr['metal'], 5.05, 5.25, 3.95, 4.1, 0.0, 0.14)
lmp = MB(); mbox(lmp, 5.07, 5.23, 3.93, 3.95, 0.01, 0.12); obj('f4_lamp', lmp, F4, 'lamp')
obj('f4_frames', fr, F4, 'frame')
flush('f4', F4, tr)

# --- F0: S face (NO reference; same window type as F4; 8 bays at 3.4 m, door in bay 5 at grade)
L0 = F0.L
f0w = []
for k in range(8):
    uu = 2.65 + 3.4 * k
    lo, up = sblock_win(uu)
    f0w.append(up)
    if k != 4: f0w.append(lo)
DOOR0 = (16.25 - 0.55, 16.25 + 0.55, 0.15, 2.55, 0.06)
c0 = cutter('f0', f0w + [DOOR0], F0)
slab('f0_wall', F0, 0.0, L0, TOP_S, [c0], y0=YB)
tr = trims(); fr = MB()
for o in f0w: window(F0, o, fr, 'dh', rec=0.1, rail=(o[2] + o[3]) / 2 + 0.08, trim=tr)
sash_rect(fr, DOOR0[0], DOOR0[1], 0.15, 2.55, 1, [2.1], d=-0.15, fw=0.08); mbox(fr, DOOR0[0] + 0.08, DOOR0[1] - 0.08, 0.2, 2.06, -0.16, -0.12)
arc_band(tr['brick'], DOOR0, 0.0, 0.22, 0.0, 0.025)
mbox(tr['conc'], 0.0, L0, YB, 0.6, 0.0, 0.05)
mbox(tr['conc'], DOOR0[0] - 0.3, DOOR0[1] + 0.3, 0.0, 0.15, 0.0, 1.0)
mbox(tr['metal'], 0.0, L0, TOP_S, TOP_S + 0.07, -T - 0.03, 0.05)
obj('f0_frames', fr, F0, 'frame')
flush('f0', F0, tr)

# --- F5: W face of the S wing (NO reference; 2 bays)
L5 = F5.L
f5w = sblock_win(3.0) + sblock_win(6.4)
c5 = cutter('f5', f5w, F5)
slab('f5_wall', F5, 0.0, L5, TOP_S, [c5], y0=YB)
tr = trims(); fr = MB()
for o in f5w: window(F5, o, fr, 'dh', rec=0.1, rail=(o[2] + o[3]) / 2 + 0.08, trim=tr)
mbox(tr['conc'], 0.0, L5, YB, 0.9, 0.0, 0.05)
mbox(tr['metal'], 0.0, L5, TOP_S, TOP_S + 0.07, -T - 0.03, 0.05)
obj('f5_frames', fr, F5, 'frame')
flush('f5', F5, tr)

# --- glass panes (one object per facade and night state)
for (fid, key), (F, mb) in GLASS.items(): obj(f'glass_{key}_{fid % 997}', mb, F, key, closed=False)

# ================================================================== ROOF
def offset_poly(pts, d):
    n = len(pts); lines = []
    for i in range(n):
        a, b = Vector(pts[i]), Vector(pts[(i + 1) % n]); t = (b - a).normalized(); nin = Vector((-t.y, t.x))
        lines.append((a + nin * d, t))
    out = []
    for i in range(n):
        (p1, t1), (p2, t2) = lines[i - 1], lines[i]
        den = t1.x * t2.y - t1.y * t2.x
        s = ((p2 - p1).x * t2.y - (p2 - p1).y * t2.x) / den
        out.append(tuple(p1 + t1 * s))
    return out

def roof(name, poly_g, y, inset):
    PB = [B(p) for p in poly_g]
    ar = sum(PB[i][0] * PB[(i + 1) % len(PB)][1] - PB[(i + 1) % len(PB)][0] * PB[i][1] for i in range(len(PB)))
    if ar < 0: PB = PB[::-1]
    pts = offset_poly(PB, inset)
    me = bpy.data.meshes.new(name); me.from_pydata([(x, yy, y) for x, yy in pts], [], [tuple(range(len(pts)))]); me.update()
    o = bpy.data.objects.new(name, me); SRC.objects.link(o); me.materials.append(M['roof'])
ROOF_M, ROOF_S = 9.95, 7.85
roof('roof_main', MAIN, ROOF_M, T - 0.02)
roof('roof_south', SOUTH, ROOF_S, T - 0.02)
# split wall between the two roof fields (E4 -> A4): S-block roof 9.6 / parapet 10.25 vs main roof 9.95 / 10.6
FS = Fr(E4, A4)
mb = MB(); mbox(mb, 0.0, FS.L, 7.0, TOP_M, -0.15, 0.15); obj('split_wall', mb, FS, 'brick')
mb = MB(); mbox(mb, 0.0, FS.L, TOP_M, TOP_M + 0.07, -0.18, 0.18); obj('split_coping', mb, FS, 'metal')

def wbox(mb, x0, x1, z0, z1, y0, y1):
    """axis-aligned world box in game coords (x east, z south), heights y"""
    P = [(x0, -z0), (x1, -z0), (x1, -z1), (x0, -z1)]
    i0 = [mb.v.append((px, py, y0)) or len(mb.v) - 1 for px, py in P]
    i1 = [mb.v.append((px, py, y1)) or len(mb.v) - 1 for px, py in P]
    mb.f += [tuple(i0[::-1]), tuple(i1)] + [(i0[k], i0[(k + 1) % 4], i1[(k + 1) % 4], i1[k]) for k in range(4)]
mb = MB()
wbox(mb, 215.2, 220.0, -49.7, -44.3, ROOF_M, 11.3)      # packaged HVAC unit (Esri + BPDA)
wbox(mb, 221.3, 226.5, -19.6, -13.6, ROOF_S, ROOF_S + 1.6)   # unit on the S roof (BPDA box 1.6 m tall)
wbox(mb, 208.3, 209.7, -45.7, -44.3, ROOF_M, 10.5)      # roof hatch
wbox(mb, 228.6, 230.4, -24.0, -22.0, ROOF_S, ROOF_S + 0.9)      # small unit / exhaust
obj('roof_units', mb, None, 'unit')
mb = MB()
wbox(mb, 215.15, 220.05, -49.75, -44.25, 11.3, 11.37); wbox(mb, 216.8, 218.4, -47.8, -46.2, 11.37, 11.65)   # fan shroud
wbox(mb, 221.25, 226.55, -19.65, -13.55, ROOF_S + 1.6, ROOF_S + 1.67)
wbox(mb, 217.4, 217.8, -44.3, -43.7, ROOF_M, 10.8); wbox(mb, 223.7, 224.1, -20.3, -19.7, ROOF_S, ROOF_S + 1.2)       # duct drops
obj('roof_unit_tops', mb, None, 'metal')

# ================================================================== bake: one mesh per material -> cullinane_export
bpy.context.view_layer.update()
dg = bpy.context.evaluated_depsgraph_get()
acc = {}
for o in list(SRC.objects):
    if o.name.startswith('cut_') or o.type not in ('MESH', 'FONT'): continue
    ev = o.evaluated_get(dg)
    me = bpy.data.meshes.new_from_object(ev, preserve_all_data_layers=False, depsgraph=dg)
    me.transform(o.matrix_world)
    mats = [s.material for s in ev.material_slots] or [None]
    bm = bmesh.new(); bm.from_mesh(me)
    for mi, m in enumerate(mats):
        if m is None: continue
        tgt = acc.setdefault(m.name, bmesh.new())
        sub = bm.copy()
        if len(mats) > 1:
            for f in [f for f in sub.faces if f.material_index != mi]: sub.faces.remove(f)
        tmp = bpy.data.meshes.new('tmp'); sub.to_mesh(tmp); tgt.from_mesh(tmp); bpy.data.meshes.remove(tmp); sub.free()
    bm.free(); bpy.data.meshes.remove(me)
tris = 0
for mname, bm in acc.items():
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=0.0005)
    uv = bm.loops.layers.uv.new('UVMap')
    for f in bm.faces:
        n = f.normal; ax = max(range(3), key=lambda k: abs(n[k]))
        for l in f.loops:
            p = l.vert.co
            if ax == 2: l[uv].uv = (p.x / 2.4, p.y / 2.4)
            elif ax == 0: l[uv].uv = (p.y / 2.4 * (1 if n.x > 0 else -1), p.z / 2.4)
            else: l[uv].uv = (p.x / 2.4 * (-1 if n.y > 0 else 1), p.z / 2.4)
    tris += sum(len(f.verts) - 2 for f in bm.faces)
    me = bpy.data.meshes.new(f'{SLUG}:' + mname); bm.to_mesh(me); bm.free()
    me.materials.append(bpy.data.materials[mname])
    o = bpy.data.objects.new(f'{SLUG}:' + mname, me); EXP.objects.link(o)
print('EXPORT meshes', len(acc), 'tris', tris)
bpy.context.view_layer.layer_collection.children['cullinane_src'].exclude = True
for m in list(bpy.data.materials):
    if m.users == 0: bpy.data.materials.remove(m)
try: bpy.ops.file.pack_all()
except Exception as e: print('pack', e)
os.makedirs(os.path.dirname(OUT), exist_ok=True)
bpy.ops.wm.save_as_mainfile(filepath=OUT, compress=True)
print('SAVED', OUT)
