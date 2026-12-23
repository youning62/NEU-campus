# Forsyth Building (70 Forsyth St, NEU) — headless Blender generator.
# usage: blender -b assets/blender/core/forsyth-building.blend --python research/buildings/forsyth-building/facades.py
# (also works on an empty file). Spec: research/buildings/forsyth-building/spec.md (facade campaign 2026-12-23)
# Collections: forsyth_src (editable parts with Array / Boolean modifiers, excluded from view layer)
#              forsyth_export (one baked mesh per material, what blend2glb exports).
# Axes: X = east, Y = north (= -game z), Z = up, metres.
import bpy, bmesh, math, random, os, sys
import numpy as np
from mathutils import Vector, Matrix

random.seed(70)
OUT = os.path.abspath('assets/blender/core/forsyth-building.blend')

# ------------------------------------------------------------------ reset
for o in list(bpy.data.objects): bpy.data.objects.remove(o, do_unlink=True)
for c in list(bpy.data.collections): bpy.data.collections.remove(c)
for blk in (bpy.data.meshes, bpy.data.curves, bpy.data.materials, bpy.data.images):
    for x in list(blk): blk.remove(x)
scene = bpy.context.scene
scene['neu_slug'] = 'forsyth-building'
scene['neu_axes'] = 'X=east Y=north Z=up, metres, origin 42.3398N 71.0892W'
SRC = bpy.data.collections.new('forsyth_src'); scene.collection.children.link(SRC)
EXP = bpy.data.collections.new('forsyth_export'); scene.collection.children.link(EXP)

# ------------------------------------------------------------------ materials
def brick_image():
    W = 512; img = np.ones((W, W, 4), np.float32)
    rows, cols = 36, 11
    rh, cw = W / rows, W / cols
    rng = np.random.default_rng(7)
    face = np.ones((W, W), np.float32)
    yy, xx = np.mgrid[0:W, 0:W]
    r = (yy / rh).astype(int)
    off = np.where(r % 2 == 1, cw / 2, 0)
    c = ((xx + off) / cw).astype(int)
    tone = rng.normal(1.0, 0.025, (rows + 1, cols + 2))
    face = tone[r, c]
    jy = (yy % rh) < 1.6
    jx = ((xx + off) % cw) < 1.6
    face = np.where(jy | jx, 0.86, face)
    face = face * rng.normal(1.0, 0.012, (W, W))
    for k in range(3): img[:, :, k] = np.clip(face, 0, 1.2)
    im = bpy.data.images.new('forsyth_paintbrick', W, W, alpha=False)
    im.pixels.foreach_set(img[::-1].ravel())
    im.pack()
    return im

def mat(name, hexcol, rough=0.85, metal=0.0, image=None, emit=None):
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    h = hexcol.lstrip('#'); col = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    lin = [((c + 0.055) / 1.055) ** 2.4 if c > 0.04045 else c / 12.92 for c in col]
    b.inputs['Base Color'].default_value = (*lin, 1)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    if image is not None:
        t = m.node_tree.nodes.new('ShaderNodeTexImage'); t.image = image
        mix = m.node_tree.nodes.new('ShaderNodeMix'); mix.data_type = 'RGBA'; mix.blend_type = 'MULTIPLY'
        mix.inputs['Factor'].default_value = 1.0
        mix.inputs[6].default_value = (*lin, 1)
        m.node_tree.links.new(t.outputs['Color'], mix.inputs[7])
        m.node_tree.links.new(mix.outputs[2], b.inputs['Base Color'])
    if emit:
        b.inputs['Emission Color'].default_value = (*emit, 1)
        b.inputs['Emission Strength'].default_value = 0.0
    m.diffuse_color = (*lin, 1)
    return m

IMG = brick_image()
M = {
    'wall':  mat('forsyth_paintbrick', '#a99b93', 0.88, image=IMG),   # painted brick, greyish-pink (Commons dusk #877d77, r3)
    'trim':  mat('forsyth_caststone', '#b4a69d', 0.8),                 # painted cast stone, a shade lighter (Commons #8e8177)
    'plinth': mat('forsyth_plinth', '#55504b', 0.85),                  # dark painted base, corner quoin strip
    'frame': mat('forsyth_darkframe', '#2b2b29', 0.5, 0.3),            # window frames, doors, panels, rails, sign plate
    'glass': mat('glassForsyth', '#3b454d', 0.12, 0.35),               # dims at night
    'glassLit': mat('glassLitForsyth', '#434c52', 0.12, 0.35),         # warm glow at night
    'roof':  mat('forsyth_roof', '#5c5e60', 0.95),
    'unit':  mat('forsyth_units', '#b9bcbc', 0.6, 0.3),                # rooftop units, AC units
    'red':   mat('forsyth_red', '#b3262d', 0.7),                       # awning, NEU red signs
    'white': mat('forsyth_white', '#f0efea', 0.6),                     # letters, downpipe
    'frost': mat('glassFrostForsyth', '#98a6a3', 0.25, 0.1),          # GF glass with film / blinds (photos)
    'lamp':  mat('lampForsyth', '#fff1d0', 0.4, emit=(1.0, 0.82, 0.55)),
}

# ------------------------------------------------------------------ facade frames & mesh builder
# Facade heights below are photo-measured on a 10.3 m parapet assumption; the pose fit on the Commons photo
# (phone hfov 67, camera (-78,155)) gives a 1.07 height scale -> roof 9.5 m = BPDA, parapets 9.75 / 10.3 / 11.0 m.
ZS = 1.07
def B(p): return (p[0], -p[1])      # game (x,z) -> blender (X,Y)
POLY_G = [(-52.6, 162.9), (-65.1, 128.8), (-16.6, 101.1), (3.0, 154.7)]   # OSM w29803810

class Fr:
    """edge a->b (game coords); seen from outside a is LEFT. local coords (u along, -d, y up); outward = -local Y."""
    def __init__(s, ag, bg):
        a, b = Vector((*B(ag), 0)), Vector((*B(bg), 0))
        d = b - a; s.L = d.length; s.t = d / s.L; s.a = a
        s.n = Vector((s.t.y, -s.t.x, 0)); s.rot = math.atan2(s.t.y, s.t.x)
        s.M = Matrix.Translation(a) @ Matrix.Rotation(s.rot, 4, 'Z') @ Matrix.Scale(ZS, 4, (0, 0, 1))
    def P(s, u, y, d=0.0): return s.a + s.t * u + s.n * d + Vector((0, 0, y))

F3 = Fr(POLY_G[1], POLY_G[0])   # W, Forsyth St (u from NW corner)
F2 = Fr(POLY_G[2], POLY_G[1])   # N, World Series Way (u from NE corner; NW corner at u = L)
F1 = Fr(POLY_G[3], POLY_G[2])   # E, service road / Churchill (u from SE corner)
F0 = Fr(POLY_G[0], POLY_G[3])   # S, service drive (u from SW corner)

class MB:
    def __init__(s): s.v = []; s.f = []
    def _v(s, u, y, d): s.v.append((u, -d, y)); return len(s.v) - 1
    def quad(s, pts):
        s.f.append(tuple(s._v(*p) for p in pts)); return s
    def poly(s, pts): s.f.append(tuple(s._v(*p) for p in pts)); return s
    def prism(s, prof, d0, d1, u_off=0.0, y_off=0.0):
        """extrude a (u,y) polygon (CCW seen from outside) between depths d0<d1 (d1 outer face)"""
        n = len(prof)
        fr = [s._v(u + u_off, y + y_off, d1) for u, y in prof]
        bk = [s._v(u + u_off, y + y_off, d0) for u, y in prof]
        s.f.append(tuple(fr)); s.f.append(tuple(reversed(bk)))
        for k in range(n):
            j = (k + 1) % n
            s.f.append((bk[k], bk[j], fr[j], fr[k]))
        return s
    def cyl(s, u, y, r, d0, d1, seg=8):
        return s.prism([(u + r * math.cos(2 * math.pi * k / seg), y + r * math.sin(2 * math.pi * k / seg)) for k in range(seg)], d0, d1)
    def sweep(s, u0, u1, prof, y0=0.0):
        """profile [(d,y)...] closed polygon in the (d,y) plane, swept along u0..u1 (cornices)"""
        n = len(prof)
        A = [s._v(u0, y + y0, d) for d, y in prof]; Bv = [s._v(u1, y + y0, d) for d, y in prof]
        for k in range(n):
            j = (k + 1) % n
            s.f.append((A[k], A[j], Bv[j], Bv[k]))
        s.f.append(tuple(reversed(A))); s.f.append(tuple(Bv))
        return s

def mbox(mb, u0, u1, y0, y1, d0, d1):
    """proper 6-face box (outward normals) in local frame coords"""
    P = [(u0, y0, d0), (u1, y0, d0), (u1, y0, d1), (u0, y0, d1), (u0, y1, d0), (u1, y1, d0), (u1, y1, d1), (u0, y1, d1)]
    i = [mb._v(*p) for p in P]
    for f in [(0, 1, 2, 3), (4, 7, 6, 5), (3, 2, 6, 7), (1, 0, 4, 5), (0, 3, 7, 4), (2, 1, 5, 6)]:
        mb.f.append(tuple(i[k] for k in f))
    return mb

def obj(name, mb, F, mkey, array=None, coll=SRC, closed=True):
    me = bpy.data.meshes.new(name)
    me.from_pydata(mb.v, [], mb.f); me.validate(clean_customdata=False); me.update()
    if closed:
        bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me); coll.objects.link(o)
    if F is not None: o.matrix_world = F.M
    if mkey: me.materials.append(M[mkey])
    if array:
        count, pitch = array
        a = o.modifiers.new('bays', 'ARRAY'); a.count = count
        a.use_relative_offset = False; a.use_constant_offset = True; a.constant_offset_displace = (pitch, 0, 0)
    return o

def cutter(name, boxes, F, array=None):
    mb = MB()
    for (u0, u1, y0, y1) in boxes: mbox(mb, u0, u1, y0, y1, -0.9, 0.3)
    o = obj('cut_' + name, mb, F, None, array=array)
    o.display_type = 'WIRE'; o.hide_render = True
    return o

def slab(name, F, u0, u1, top, cutters, T=0.4, mkey='wall'):
    mb = MB(); mbox(mb, u0, u1, 0.0, top, -T, 0.0)
    o = obj(name, mb, F, mkey)
    for c in cutters:
        b = o.modifiers.new('open_' + c.name, 'BOOLEAN'); b.operation = 'DIFFERENCE'; b.solver = 'EXACT'; b.object = c
    return o

def glass(name, F, u0, u1, y0, y1, d=-0.2, lit=None, key=None):
    lit = (random.random() < 0.45) if lit is None else lit
    mb = MB(); mb.quad([(u0, y0, d), (u1, y0, d), (u1, y1, d), (u0, y1, d)])
    return obj(name, mb, F, key or ('glassLit' if lit else 'glass'), closed=False)

def sash(mb, u0, u1, y0, y1, cols, rows, d=-0.2, fw=0.07, mw=0.05, rails=None):
    """window frame + mullions in the glass plane (frame material, 6 cm deep)"""
    dd0, dd1 = d - 0.03, d + 0.04
    mbox(mb, u0, u1, y0, y0 + fw, dd0, dd1); mbox(mb, u0, u1, y1 - fw, y1, dd0, dd1)
    mbox(mb, u0, u0 + fw, y0, y1, dd0, dd1); mbox(mb, u1 - fw, u1, y0, y1, dd0, dd1)
    for k in range(1, cols):
        u = u0 + (u1 - u0) * k / cols; mbox(mb, u - mw / 2, u + mw / 2, y0, y1, dd0, dd1)
    ys = rails if rails is not None else [y0 + (y1 - y0) * k / rows for k in range(1, rows)]
    for y in ys: mbox(mb, u0, u1, y - mw / 2, y + mw / 2, dd0, dd1)
    return mb

def multisash(mb, u0, u1, y0, y1, cols, fracs, d=-0.2, fw=0.09, mw=0.12, sw=0.06, rw=0.07):
    """window group of `cols` sashes (Commons photo, r3): outer frame, heavy mullions, a frame around every sash
    standing 2 cm proud of the glass, and rails at `fracs` of the height inside every sash"""
    dd0, dd1 = d - 0.03, d + 0.05
    mbox(mb, u0, u1, y0, y0 + fw, dd0, dd1); mbox(mb, u0, u1, y1 - fw, y1, dd0, dd1)
    mbox(mb, u0, u0 + fw, y0, y1, dd0, dd1); mbox(mb, u1 - fw, u1, y0, y1, dd0, dd1)
    a0, a1, b0, b1 = u0 + fw, u1 - fw, y0 + fw, y1 - fw
    cw = (a1 - a0 - (cols - 1) * mw) / cols
    for k in range(cols):
        c0 = a0 + k * (cw + mw); c1 = c0 + cw
        if k: mbox(mb, c0 - mw, c0, b0, b1, dd0, dd1)
        mbox(mb, c0, c1, b0, b0 + sw, d - 0.02, d + 0.03); mbox(mb, c0, c1, b1 - sw, b1, d - 0.02, d + 0.03)
        mbox(mb, c0, c0 + sw, b0, b1, d - 0.02, d + 0.03); mbox(mb, c1 - sw, c1, b0, b1, d - 0.02, d + 0.03)
        for f in fracs:
            y = y0 + (y1 - y0) * f; mbox(mb, c0, c1, y - rw / 2, y + rw / 2, d - 0.02, d + 0.035)
    return mb

def diamond(mb, u, y, r=0.24, d0=0.0, d1=0.035):
    return mb.prism([(u, y - r), (u + r, y), (u, y + r), (u - r, y)], d0, d1)

def text_obj(name, F, body, u, y, size, d, mkey, align='CENTER', extrude=0.006):
    cu = bpy.data.curves.new(name, 'FONT'); cu.body = body; cu.size = size
    cu.align_x = align; cu.align_y = 'CENTER'; cu.extrude = extrude
    o = bpy.data.objects.new(name, cu); SRC.objects.link(o)
    # local: text lies in XY; rotate so text X = facade u, text Y = up, facing outward (-local Y of frame)
    o.matrix_world = F.M @ Matrix.Translation((u, -d, y)) @ Matrix.Rotation(math.pi / 2, 4, 'X')
    cu.materials.append(M[mkey])
    return o

# ================================================================== FACADE 3 (W, Forsyth St)
T = 0.4
LOW_TOP, HI_TOP, PLAIN_TOP, ROOF_Y = 9.1, 10.3, 9.6, 8.9
PIT, BAYC0 = 4.9, 14.07                        # bays B..F pitch / centre of bay B
PIL = [7.42 + 0.0] + [11.62 + PIT * k for k in range(5)]   # pilaster centres P1..P6
PW, PD = 0.85, 0.12

# openings (u0,u1,y0,y1)
low_open = [(0.75, 3.6, 5.3, 7.4), (4.1, 6.85, 5.3, 7.4),          # 2F 3-light windows
            (0.75, 3.3, 0.3, 3.65), (4.6, 6.85, 0.3, 3.65),          # storefronts
            (3.4, 4.5, 0.15, 3.6)]                                   # door + fanlight
hiA_open = [(8.05, 11.0, 5.5, 7.85), (8.2, 9.6, 0.15, 3.8), (9.9, 11.0, 1.05, 3.8)]
bayW = 3.5
bay_open = [(BAYC0 - bayW / 2, BAYC0 + bayW / 2, 5.5, 7.85), (BAYC0 - 1.8, BAYC0 + 1.8, 1.05, 3.8)]
c_low = cutter('f3_low', low_open, F3)
c_hiA = cutter('f3_bayA', hiA_open, F3)
c_bay = cutter('f3_bays', bay_open, F3, array=(5, PIT))
slab('f3_wall_low', F3, 0.0, 7.0, LOW_TOP, [c_low])
slab('f3_wall_raised', F3, 7.0, F3.L, HI_TOP, [c_hiA, c_bay])

# --- 2F sashes: 3 sashes, each with a meeting rail at 55 %
mb = MB()
for (u0, u1, y0, y1) in [low_open[0], low_open[1]]:
    multisash(mb, u0, u1, y0, y1, 3, [0.56])                      # low section: one meeting rail
multisash(mb, *hiA_open[0], 3, [0.5, 0.68])                       # raised section: meeting rail + upper light bar
obj('f3_sash_2F_low_A', mb, F3, 'frame')
mb = MB(); multisash(mb, BAYC0 - bayW / 2, BAYC0 + bayW / 2, 5.5, 7.85, 3, [0.5, 0.68])
obj('f3_sash_2F_bays', mb, F3, 'frame', array=(5, PIT))
# --- storefronts: dark upper panel row + 4 lights below (bays), 3 tall lights (low section)
mb = MB(); u0, u1 = BAYC0 - 1.8, BAYC0 + 1.8
mbox(mb, u0, u1, 2.75, 3.8, -0.22, -0.16)                       # dark transom panels
for k in range(1, 4): mbox(mb, u0 + 0.9 * k - 0.04, u0 + 0.9 * k + 0.04, 2.75, 3.8, -0.16, -0.14)   # panel joints
sash(mb, u0, u1, 1.05, 2.75, 4, 1, rails=[1.45])
obj('f3_storefront_bays', mb, F3, 'frame', array=(5, PIT))
mb = MB()
for (a, b) in [(0.75, 3.3), (4.6, 6.85)]:
    mbox(mb, a, b, 2.7, 3.65, -0.22, -0.16)
    sash(mb, a, b, 0.3, 2.7, 3, 1)
# bay A: recessed glass door with dark transom, narrow 2-light window with dark top
mbox(mb, 8.2, 9.6, 2.55, 3.8, -0.62, -0.56); sash(mb, 8.2, 9.6, 0.15, 2.55, 2, 1, d=-0.6, fw=0.09, mw=0.09)
mbox(mb, 8.2, 8.25, 0.15, 3.8, -0.6, 0.0); mbox(mb, 9.55, 9.6, 0.15, 3.8, -0.6, 0.0)
mbox(mb, 9.9, 11.0, 2.75, 3.8, -0.22, -0.16); sash(mb, 9.9, 11.0, 1.05, 2.75, 2, 1)
# low-section door: door leaf, semicircular fanlight (r 0.55 springing at 2.95) with radial bars + hub
sash(mb, 3.4, 4.5, 0.15, 2.95, 1, 1, d=-0.3, fw=0.09); mbox(mb, 3.4, 4.5, 2.9, 3.0, -0.33, -0.26)
FC, FR_ = (3.95, 2.95), 0.55
for k in range(1, 6):
    a = math.pi * k / 6; c, s_ = math.cos(a), math.sin(a)
    for j in range(4):
        r0 = 0.12 + j * (FR_ - 0.12) / 4; r1 = r0 + (FR_ - 0.12) / 4
        u = FC[0] + c * (r0 + r1) / 2; y = FC[1] + s_ * (r0 + r1) / 2
        mbox(mb, u - 0.022, u + 0.022, y - 0.022, y + 0.022, -0.32, -0.27)
mb.prism([(FC[0] + 0.12 * math.cos(math.pi * k / 8), FC[1] + 0.12 * math.sin(math.pi * k / 8)) for k in range(9)], -0.33, -0.26)
for k in range(12):                                               # fanlight frame along the arch
    a0, a1 = math.pi * k / 12, math.pi * (k + 1) / 12
    mb.prism([(FC[0] + (FR_ - 0.07) * math.cos(a), FC[1] + (FR_ - 0.07) * math.sin(a)) for a in (a1, a0)] +
             [(FC[0] + FR_ * math.cos(a), FC[1] + FR_ * math.sin(a)) for a in (a0, a1)], -0.33, -0.26)
mbox(mb, 3.48, 4.42, 0.35, 1.0, -0.3, -0.26)                    # kick panel
obj('f3_storefronts_doors', mb, F3, 'frame')
# glass panes (per window: random lit/unlit at night)
for k in range(5):
    c = BAYC0 + PIT * k
    glass(f'f3_g2F_{k}', F3, c - bayW / 2, c + bayW / 2, 5.5, 7.85)
    glass(f'f3_gGF_{k}', F3, c - 1.8, c + 1.8, 1.05, 2.75, key='frost' if k != 2 else None)
for i, (a, b, y0, y1) in enumerate([low_open[0], low_open[1], hiA_open[0]]): glass(f'f3_g2Fx_{i}', F3, a, b, y0, y1)
glass('f3_gsf0', F3, 0.75, 3.3, 0.3, 2.7, key='frost'); glass('f3_gsf1', F3, 4.6, 6.85, 0.3, 2.7, key='frost')
glass('f3_gdoorA', F3, 8.2, 9.6, 0.15, 2.55, d=-0.6, lit=True); glass('f3_gwinA', F3, 9.9, 11.0, 1.05, 2.75)
glass('f3_gdoorL', F3, 3.4, 4.5, 0.15, 3.6, d=-0.3, lit=True)

# --- pilasters with capitals, rosettes, plinths
mb = MB()
for c in PIL:
    mbox(mb, c - PW / 2, c + PW / 2, 0.5, 7.75, 0.0, PD)
    mbox(mb, c - PW / 2 - 0.05, c + PW / 2 + 0.05, 7.75, 8.0, 0.0, PD + 0.05)    # capital
    mbox(mb, c - PW / 2 - 0.03, c + PW / 2 + 0.03, 0.42, 0.55, 0.0, PD + 0.03)   # base moulding
    for r in (-0.22, 0.0, 0.22): mb.cyl(c + r, 7.5, 0.075, PD, PD + 0.04)       # three rosettes
# corner piers (raised part S corner, low part N corner)
mbox(mb, 35.5, F3.L, 0.5, 8.0, 0.0, 0.08); mbox(mb, 0.0, 0.7, 0.3, 7.75, 0.0, 0.05)
obj('f3_pilasters', mb, F3, 'trim')
mb = MB()
for c in PIL: mbox(mb, c - PW / 2 - 0.03, c + PW / 2 + 0.03, 0.0, 0.42, 0.0, PD + 0.03)
mbox(mb, 35.5, F3.L, 0.0, 0.5, 0.0, 0.11); mbox(mb, 0.0, 0.7, 0.0, 0.3, 0.0, 0.08)
# plinth band under storefronts / walls
for (a, b) in [(0.7, 3.4), (4.5, 7.0)]: mbox(mb, a, b, 0.0, 0.3, 0.0, 0.03)
for (a, b) in [(9.6, 11.2)] + [(PIL[k] + PW / 2, PIL[k + 1] - PW / 2) for k in range(1, 5)] + [(PIL[5] + PW / 2, 35.5)]:
    mbox(mb, a, b, 0.0, 0.5, 0.0, 0.03)
obj('f3_plinth', mb, F3, 'plinth')

# --- entablature (raised section): frieze, rosette blocks, dentils, cornice, coping, shells, acroteria
mb = MB()
mbox(mb, 7.0, F3.L, 8.0, 8.8, 0.0, 0.05)                                       # frieze
mbox(mb, 7.0, F3.L, 7.85, 8.0, 0.0, 0.09)                                      # architrave
for c in PIL + [35.9]: mbox(mb, c - 0.28, c + 0.28, 8.12, 8.68, 0.05, 0.12); mb.cyl(c, 8.4, 0.14, 0.12, 0.16)
mbox(mb, 7.0, F3.L, 8.8, 8.86, 0.0, 0.1)
mb.sweep(7.0 - 0.3, F3.L + 0.3, [(0.0, 0.0), (0.16, 0.0), (0.2, 0.06), (0.36, 0.14), (0.4, 0.2), (0.42, 0.28), (0.0, 0.28)], y0=8.92)
mbox(mb, 7.0, F3.L + 0.04, HI_TOP, HI_TOP + 0.08, -T - 0.02, 0.05)              # coping
for c in PIL[1:4] + [PIL[5]]:                                                  # shell / anthemion ornaments
    mb.prism([(c + 0.3 * math.cos(math.pi * k / 8), 9.45 + 0.3 * math.sin(math.pi * k / 8)) for k in range(9)], 0.0, 0.05)
    for k in range(1, 8): a = math.pi * k / 8; mbox(mb, c + 0.27 * math.cos(a) - 0.012, c + 0.27 * math.cos(a) + 0.012, 9.45, 9.45 + 0.02, 0.05, 0.07)
for c in (PIL[0], PIL[4]):                                                     # acroteria (pedestal + palmette)
    mbox(mb, c - 0.4, c + 0.4, HI_TOP, HI_TOP + 0.3, -0.35, 0.06)
    mb.prism([(c - 0.3, HI_TOP + 0.3), (c + 0.3, HI_TOP + 0.3), (c + 0.18, HI_TOP + 0.62), (c, HI_TOP + 0.82), (c - 0.18, HI_TOP + 0.62)], -0.25, 0.0)
mbox(mb, 35.6, F3.L + 0.04, HI_TOP, HI_TOP + 0.22, -0.4, 0.06)                  # S corner block
# low section entablature
mbox(mb, 0.0, 7.0, 7.75, 8.1, 0.0, 0.05)
mb.sweep(-0.25, 7.0, [(0.0, 0.0), (0.1, 0.0), (0.14, 0.06), (0.26, 0.2), (0.28, 0.34), (0.0, 0.34)], y0=8.1)
mbox(mb, -0.04, 7.0, LOW_TOP, LOW_TOP + 0.07, -T - 0.02, 0.05)
# sills (2F), diamonds (spandrels), bay-B ornamental panels
for (a, b, y0, y1) in [low_open[0], low_open[1], hiA_open[0]]: mbox(mb, a - 0.08, b + 0.08, y0 - 0.1, y0, 0.0, 0.07)
for u in (2.2, 5.5, 9.5): diamond(mb, u, 4.6, 0.18)
mbox(mb, 11.95, 12.18, 5.5, 7.85, 0.0, 0.03); mbox(mb, 15.96, 16.19, 5.5, 7.85, 0.0, 0.03)
for u in (12.065, 16.075):
    for y in (5.9, 6.5, 7.1): diamond(mb, u, y, 0.09, 0.03, 0.05)
obj('f3_entablature_trim', mb, F3, 'trim')
# low-section door surround (photo: white casing posts, arched architrave with keystone); wall infill above the arch
mb = MB()
mbox(mb, 3.25, 3.4, 0.15, 2.95, 0.0, 0.07); mbox(mb, 4.5, 4.65, 0.15, 2.95, 0.0, 0.07)
mbox(mb, 3.2, 3.45, 2.85, 3.0, 0.0, 0.09); mbox(mb, 4.45, 4.7, 2.85, 3.0, 0.0, 0.09)       # impost blocks
for k in range(12):
    a0, a1 = math.pi * k / 12, math.pi * (k + 1) / 12
    mb.prism([(FC[0] + 0.55 * math.cos(a), FC[1] + 0.55 * math.sin(a)) for a in (a1, a0)] +
             [(FC[0] + 0.7 * math.cos(a), FC[1] + 0.7 * math.sin(a)) for a in (a0, a1)], 0.0, 0.07)
mb.prism([(3.88, 3.45), (4.02, 3.45), (4.06, 3.72), (3.84, 3.72)], 0.0, 0.1)                   # keystone
obj('f3_door_surround', mb, F3, 'white')
mb = MB()
for k in range(12):
    a0, a1 = math.pi * k / 12, math.pi * (k + 1) / 12
    p0 = (FC[0] + 0.55 * math.cos(a0), FC[1] + 0.55 * math.sin(a0)); p1 = (FC[0] + 0.55 * math.cos(a1), FC[1] + 0.55 * math.sin(a1))
    mb.prism([p1, p0, (p0[0], 3.6), (p1[0], 3.6)][::-1], -0.4, 0.0)
obj('f3_door_arch_infill', mb, F3, 'wall')
mb = MB(); mbox(mb, BAYC0 - bayW / 2 - 0.08, BAYC0 + bayW / 2 + 0.08, 5.4, 5.5, 0.0, 0.07); diamond(mb, BAYC0, 4.65, 0.24)
obj('f3_bay_trim', mb, F3, 'trim', array=(5, PIT))
mb = MB()
for k in range(int((F3.L - 7.0) / 0.22)): u = 7.05 + k * 0.22; mbox(mb, u, u + 0.11, 8.86, 8.92, 0.0, 0.13)
obj('f3_dentils', mb, F3, 'trim')
# signs: black "Forsyth Building" plate (red N), red UHCS plate, flood light
mb = MB(); mbox(mb, 8.3, 9.55, 4.17, 4.45, 0.0, 0.04)
mbox(mb, 9.9, 10.8, 1.2, 1.24, -0.22, -0.12)
obj('f3_sign_plate', mb, F3, 'frame')
mb = MB(); mbox(mb, 8.33, 8.57, 4.19, 4.43, 0.04, 0.05); mbox(mb, 7.22, 7.62, 1.55, 1.95, PD, PD + 0.02)
obj('f3_sign_red', mb, F3, 'red')
text_obj('f3_txt_forsyth', F3, 'Forsyth Building', 9.07, 4.31, 0.13, 0.05, 'white')
text_obj('f3_txt_N', F3, 'N', 8.45, 4.31, 0.2, 0.052, 'white')
text_obj('f3_txt_uhcs', F3, 'University Health &\nCounseling Services', 7.42, 1.78, 0.045, PD + 0.022, 'white')
mb = MB(); mbox(mb, 0.25, 0.45, 3.2, 3.35, 0.0, 0.22); mbox(mb, 8.7, 9.1, 3.75, 3.79, -0.6, -0.1)
obj('f3_light_housing', mb, F3, 'frame')
mb = MB(); mbox(mb, 0.26, 0.44, 3.17, 3.2, 0.05, 0.21); mbox(mb, 8.75, 9.05, 3.73, 3.75, -0.55, -0.15)
obj('f3_light_lamps', mb, F3, 'lamp')
# window AC units (photos: many)
mb = MB()
for (u, y) in [(1.3, 5.42), (9.0, 5.62), (14.9, 1.1), (20.2, 5.62), (23.6, 1.1), (29.1, 1.1), (33.0, 5.62), (32.4, 1.1)]:
    mbox(mb, u - 0.3, u + 0.3, y, y + 0.38, -0.2, 0.05)
obj('f3_ac_units', mb, F3, 'unit')

# ================================================================== FACADE 2 (N, World Series Way)
L2 = F2.L; LOWU = 40.0
n2_low = [(51.8, 54.8, 5.3, 7.4), (47.9, 50.9, 5.3, 7.4), (46.3, 47.1, 5.3, 7.4),
          (51.8, 54.8, 0.3, 3.65), (47.9, 50.9, 0.3, 3.65), (45.9, 46.9, 0.15, 2.5)]
n2_win = [(u - 0.95, u + 0.95, 5.5, 7.6) for u in (37.5, 33.0, 28.5, 24.0, 19.5, 15.0, 10.5, 6.0)]
n2_gf = [(u - 0.6, u + 0.6, 1.5, 3.0) for u in (37.5, 33.0, 15.0, 10.5, 6.0)] + [(25.1, 26.9, 0.75, 3.0), (19.0, 20.0, 0.15, 2.4)]
c2a = cutter('f2_low', n2_low, F2); c2b = cutter('f2_plain', n2_win + n2_gf, F2)
slab('f2_wall_low', F2, LOWU, L2, LOW_TOP, [c2a])
slab('f2_wall_plain', F2, 0.0, LOWU, PLAIN_TOP, [c2b])
mb = MB()
for (a, b, y0, y1) in n2_low[:2]: multisash(mb, a, b, y0, y1, 4, [0.56])
sash(mb, *n2_low[2], 1, 1, rails=[6.45])
for (a, b, y0, y1) in n2_low[3:5]: mbox(mb, a, b, 2.7, 3.65, -0.22, -0.16); sash(mb, a, b, 0.3, 2.7, 3, 1)
sash(mb, *n2_low[5], 1, 1, d=-0.3, fw=0.09)
for (a, b, y0, y1) in n2_win: sash(mb, a, b, y0, y1, 2, 1, rails=[y0 + 1.15])
for (a, b, y0, y1) in n2_gf[:5]: sash(mb, a, b, y0, y1, 2, 1)
sash(mb, 25.1, 26.9, 0.75, 3.0, 2, 1, d=-0.3, fw=0.09, mw=0.08); sash(mb, 19.0, 20.0, 0.15, 2.4, 1, 1, d=-0.25, fw=0.09)
obj('f2_sashes', mb, F2, 'frame')
for i, (a, b, y0, y1) in enumerate(n2_low[:3] + n2_win + n2_gf[:5]): glass(f'f2_g{i}', F2, a, b, y0, y1)
for i, (a, b) in enumerate([(51.8, 54.8), (47.9, 50.9)]): glass(f'f2_gsf{i}', F2, a, b, 0.3, 2.7, key='frost')
glass('f2_gdoor0', F2, 45.9, 46.9, 0.15, 2.5, d=-0.3); glass('f2_gdoor1', F2, 25.1, 26.9, 0.75, 3.0, d=-0.3, lit=True)
glass('f2_gdoor2', F2, 19.0, 20.0, 0.15, 2.4, d=-0.25)
# trim: low-section entablature returns along the N side, sills
mb = MB()
mbox(mb, LOWU, L2, 7.75, 8.1, 0.0, 0.05)
mb.sweep(LOWU, L2 + 0.25, [(0.0, 0.0), (0.1, 0.0), (0.14, 0.06), (0.26, 0.2), (0.28, 0.34), (0.0, 0.34)], y0=8.1)
mbox(mb, LOWU, L2 + 0.04, LOW_TOP, LOW_TOP + 0.07, -T - 0.02, 0.05)
mbox(mb, 0.0, LOWU, PLAIN_TOP, PLAIN_TOP + 0.07, -T - 0.02, 0.04)               # plain coping
for (a, b, y0, y1) in n2_low[:3] + n2_win: mbox(mb, a - 0.06, b + 0.06, y0 - 0.09, y0, 0.0, 0.06)
for u in (49.4, 53.3): diamond(mb, u, 4.5, 0.18)
obj('f2_trim', mb, F2, 'trim')
mb = MB()
mbox(mb, LOWU, L2, 0.0, 0.3, 0.0, 0.03); mbox(mb, 0.0, LOWU, 0.0, 0.45, 0.0, 0.03)
obj('f2_plinth', mb, F2, 'plinth')
# raised entrance: 4 steps, landing, pipe rails, red fabric awning
mb = MB()
for k in range(4): mbox(mb, 24.6, 27.4, 0.0, 0.75 - 0.15 * k, 0.0, 0.32 * (k + 1))
mbox(mb, 24.6, 27.4, 0.0, 0.75, -0.3, 0.0)
obj('f2_steps', mb, F2, 'trim')
mb = MB()
for u in (24.65, 27.35):
    for dd in (0.1, 1.2): mbox(mb, u - 0.025, u + 0.025, 0.15 + max(0, 0.75 - 0.15 * int(dd / 0.32)), 1.75, dd - 0.025, dd + 0.025)
    mbox(mb, u - 0.025, u + 0.025, 1.72, 1.77, 0.05, 1.25)
mbox(mb, 25.0, 25.4, 3.35, 3.42, -0.05, 0.3)
obj('f2_rails', mb, F2, 'frame')
mb = MB(); mb.sweep(24.6, 27.4, [(0.0, 3.0), (0.0, 3.75), (1.25, 3.25), (1.25, 2.95), (1.2, 2.95), (1.2, 3.2), (0.05, 3.62), (0.05, 3.0)])
obj('f2_awning', mb, F2, 'red')
mb = MB(); mbox(mb, 25.05, 25.35, 3.33, 3.35, 0.0, 0.25); obj('f2_lamp', mb, F2, 'lamp')

# ================================================================== FACADE 1 (E, service road)
L1 = F1.L; P1C = [L1 / 2 + (k - 5) * 5.0 for k in range(11)]
e_rib = [(P1C[0] - 2.1, P1C[0] + 2.1, 4.95, 7.8)]
e_gf = [(P1C[8] - 2.1, P1C[8] + 2.1, 1.2, 3.6), (P1C[9] - 2.1, P1C[9] + 2.1, 1.2, 3.6),
        (30.5, 31.6, 0.75, 3.0), (25.6, 26.6, 1.6, 2.6), (P1C[1] - 1.0, P1C[1] + 1.0, 1.5, 3.0)]
c1a = cutter('f1_ribbon', e_rib, F1, array=(11, 5.0)); c1b = cutter('f1_gf', e_gf, F1)
slab('f1_wall', F1, 0.0, L1, PLAIN_TOP, [c1a, c1b])
mb = MB(); a, b = e_rib[0][:2]
mbox(mb, a, b, 4.95, 5.4, -0.2, -0.14)                                         # spandrel panel
sash(mb, a, b, 5.4, 7.8, 4, 3, fw=0.08, mw=0.045)
obj('f1_steel_sash', mb, F1, 'frame', array=(11, 5.0))
mb = MB()
for (a, b, y0, y1) in e_gf[:2]: sash(mb, a, b, y0, y1, 4, 3, fw=0.08, mw=0.045)
sash(mb, 30.5, 31.6, 0.75, 3.0, 1, 1, d=-0.25, fw=0.09)
mbox(mb, 25.6, 26.6, 1.6, 2.6, -0.12, -0.08)
for k in range(9): y = 1.65 + k * 0.105; mbox(mb, 25.62, 26.58, y, y + 0.05, -0.1, -0.02)   # louvre blades
sash(mb, *e_gf[4], 2, 1)
obj('f1_gf_frames', mb, F1, 'frame')
for k, c in enumerate(P1C): glass(f'f1_g{k}', F1, c - 2.1, c + 2.1, 5.4, 7.8)
for i, (a, b, y0, y1) in enumerate(e_gf[:2] + [e_gf[4]]): glass(f'f1_gg{i}', F1, a, b, y0, y1)
glass('f1_gdoor', F1, 30.5, 31.6, 0.75, 3.0, d=-0.25, lit=True)
mb = MB()
for k in range(4): mbox(mb, 29.9, 32.2, 0.0, 0.75 - 0.15 * k, 0.0, 0.32 * (k + 1))
mbox(mb, 0.0, L1, PLAIN_TOP, PLAIN_TOP + 0.07, -T - 0.02, 0.04)
for (a, b, y0, y1) in e_gf[:2] + [e_gf[4]]: mbox(mb, a - 0.06, b + 0.06, y0 - 0.09, y0, 0.0, 0.06)
obj('f1_trim_steps', mb, F1, 'trim')
mb = MB(); mbox(mb, 0.0, L1, 0.0, 0.45, 0.0, 0.03); obj('f1_plinth', mb, F1, 'plinth')
mb = MB()
for u in (29.95, 32.15): mbox(mb, u - 0.025, u + 0.025, 0.15, 1.75, 1.2, 1.25); mbox(mb, u - 0.025, u + 0.025, 1.72, 1.77, 0.05, 1.25)
mbox(mb, 31.9, 32.2, 3.25, 3.32, 0.0, 0.25)
obj('f1_rails', mb, F1, 'frame')
mb = MB(); mbox(mb, 31.93, 32.17, 3.23, 3.25, 0.02, 0.23); obj('f1_lamp', mb, F1, 'lamp')

# ================================================================== FACADE 0 (S, service drive)
L0 = F0.L
s_win = [(u - 0.95, u + 0.95, 5.5, 7.6) for u in (14, 20, 26, 32, 38, 44, 50)]
s_gf = [(19.45, 20.55, 0.15, 2.4), (28.3, 31.7, 0.0, 3.2), (39.4, 40.6, 1.6, 3.0), (46.4, 47.6, 1.6, 3.0)]
c0 = cutter('f0_open', s_win + s_gf, F0)
slab('f0_wall', F0, 0.0, L0, PLAIN_TOP, [c0])
mb = MB()
for (a, b, y0, y1) in s_win: sash(mb, a, b, y0, y1, 2, 1, rails=[y0 + 1.15])
sash(mb, 19.45, 20.55, 0.15, 2.4, 1, 1, d=-0.25, fw=0.09)
mbox(mb, 28.3, 31.7, 0.0, 3.2, -0.2, -0.15)                                    # roll-up door
for k in range(16): y = 0.1 + k * 0.2; mbox(mb, 28.3, 31.7, y, y + 0.03, -0.15, -0.13)
for (a, b, y0, y1) in s_gf[2:]: sash(mb, a, b, y0, y1, 2, 1)
obj('f0_frames', mb, F0, 'frame')
for i, (a, b, y0, y1) in enumerate(s_win + s_gf[2:]): glass(f'f0_g{i}', F0, a, b, y0, y1)
glass('f0_gdoor', F0, 19.45, 20.55, 0.15, 2.4, d=-0.25)
mb = MB(); mbox(mb, 0.0, L0, PLAIN_TOP, PLAIN_TOP + 0.07, -T - 0.02, 0.04)
for (a, b, y0, y1) in s_win + s_gf[2:]: mbox(mb, a - 0.06, b + 0.06, y0 - 0.09, y0, 0.0, 0.06)
obj('f0_trim', mb, F0, 'trim')
mb = MB(); mbox(mb, 0.0, 28.3, 0.0, 0.45, 0.0, 0.03); mbox(mb, 31.7, L0, 0.0, 0.45, 0.0, 0.03); obj('f0_plinth', mb, F0, 'plinth')
mb = MB(); mbox(mb, 0.92, 1.06, 0.15, PLAIN_TOP - 0.1, 0.04, 0.16); mbox(mb, 0.85, 1.13, PLAIN_TOP - 0.45, PLAIN_TOP - 0.1, 0.03, 0.22)
obj('f0_downpipe', mb, F0, 'white')
mb = MB(); mbox(mb, 19.75, 20.25, 2.6, 2.75, 0.0, 0.2); obj('f0_light_housing', mb, F0, 'frame')
mb = MB(); mbox(mb, 19.78, 20.22, 2.58, 2.6, 0.02, 0.18); obj('f0_lamp', mb, F0, 'lamp')

# ================================================================== ROOF
def offset_poly(pts, d):
    """inset convex polygon (blender XY, CCW) by d"""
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
PB = [B(p) for p in POLY_G]
area = sum(PB[i][0] * PB[(i + 1) % 4][1] - PB[(i + 1) % 4][0] * PB[i][1] for i in range(4))
if area < 0: PB = PB[::-1]
inner = offset_poly(PB, T - 0.02)
me = bpy.data.meshes.new('roof_membrane'); me.from_pydata([(x, y, ROOF_Y * ZS) for x, y in inner], [], [tuple(range(4))]); me.update()
ro = bpy.data.objects.new('roof_membrane', me); SRC.objects.link(ro); me.materials.append(M['roof'])
# world-space boxes (game x,z centre, size, height) for rooftop equipment (BPDA + Esri)
def wbox(mb, x, z, w, d, y0, y1, rot=0.0):
    c, s_ = math.cos(rot), math.sin(rot)
    P = []
    for (dx, dy) in [(-w / 2, -d / 2), (w / 2, -d / 2), (w / 2, d / 2), (-w / 2, d / 2)]:
        P.append((x + dx * c - dy * s_, -z + dx * s_ + dy * c))
    i0 = [mb.v.append((px, py, y0)) or len(mb.v) - 1 for px, py in P]
    i1 = [mb.v.append((px, py, y1)) or len(mb.v) - 1 for px, py in P]
    mb.f += [tuple(i0[::-1]), tuple(i1)] + [(i0[k], i0[(k + 1) % 4], i1[(k + 1) % 4], i1[k]) for k in range(4)]
RW = ROOF_Y * ZS
def seg(mb, p, q, w, y0, y1):
    """box along the segment p->q (game x,z), width w, absolute heights y0..y1 (world)"""
    x0, z0 = p; x1, z1 = q; L = math.hypot(x1 - x0, z1 - z0)
    wbox(mb, (x0 + x1) / 2, (z0 + z1) / 2, L, w, y0, y1, math.atan2(-(z1 - z0), x1 - x0))
mb = MB()
seg(mb, (-35.5, 113.0), (-31.0, 121.5), 2.6, RW, 11.8)            # long white unit (BPDA 11.8, Esri white)
seg(mb, (-30.0, 134.0), (-26.6, 146.0), 1.6, RW, 12.6)            # central mechanical spine (BPDA J, 12.6)
seg(mb, (-27.2, 144.2), (-24.6, 145.2), 1.6, RW, 12.4)
seg(mb, (-10.5, 153.6), (-2.5, 152.4), 4.0, RW, 11.7)             # SE units (BPDA 11.7)
seg(mb, (-47.5, 152.3), (-46.6, 152.6), 1.3, RW, 10.4); seg(mb, (-46.1, 156.0), (-45.4, 156.1), 0.9, RW, 10.2)
for (x, z) in [(-42.0, 135.0), (-36.5, 141.0), (-22.0, 128.0), (-18.0, 140.0), (-40.0, 147.0)]:
    seg(mb, (x - 0.5, z - 0.6), (x + 0.5, z + 0.6), 1.2, RW, 10.2)
for (x, z) in [(-46.5, 153.0), (-44.5, 154.5), (-42.5, 153.2), (-45.0, 157.0)]:   # SW piping units (ortho, white)
    seg(mb, (x - 0.5, z), (x + 0.5, z), 1.0, RW, RW + 0.9)
obj('roof_units', mb, None, 'unit')
mb = MB()
seg(mb, (-15.0, 110.5), (-13.5, 116.5), 4.5, RW, 12.7)             # NE stair / elevator penthouse (BPDA 12.7)
seg(mb, (-48.9, 121.5), (-48.1, 122.1), 1.1, RW, 12.3)             # brick chimney (f2_0)
RC = [(-55.75, 136.25), (-25.0, 128.0), (-18.25, 150.5), (-49.0, 159.5)]   # low curbs of the central roof field (BPDA ortho)
for k in range(4): seg(mb, RC[k], RC[(k + 1) % 4], 0.3, RW, RW + 0.35)
seg(mb, (-47.5, 119.0), (-42.25, 133.25), 0.3, RW, RW + 0.35)                 # NW roof divider (ortho)
# low mechanical enclosures / ducts in the central field (ortho: shadowed blocks)
for (p, q, w, h) in [((-46.0, 133.0), (-36.0, 130.5), 1.2, 1.1), ((-40.0, 136.0), (-38.5, 142.0), 2.0, 1.3),
                     ((-35.0, 135.5), (-33.8, 140.5), 1.5, 1.0), ((-25.5, 133.0), (-23.5, 140.0), 1.2, 1.2),
                     ((-44.0, 141.5), (-36.0, 139.5), 0.8, 0.9)]:
    seg(mb, p, q, w, RW, RW + h)
obj('roof_penthouse_chimney', mb, None, 'wall')
mb = MB(); seg(mb, (-15.0, 110.5), (-13.5, 116.5), 4.7, 12.7, 12.8); seg(mb, (-48.9, 121.5), (-48.1, 122.1), 1.25, 12.3, 12.42)
obj('roof_copings', mb, None, 'trim')

# ================================================================== bake: one mesh per material -> forsyth_export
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
        fs = [f for f in bm.faces if f.material_index == mi] if len(mats) > 1 else list(bm.faces)
        if not fs: continue
        tgt = acc.setdefault(m.name, bmesh.new())
        sub = bm.copy(); [sub.faces.remove(f) for f in [f for f in sub.faces if (len(mats) > 1 and f.material_index != mi)]]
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
    me = bpy.data.meshes.new('forsyth-building:' + mname); bm.to_mesh(me); bm.free()
    me.materials.append(bpy.data.materials[mname])
    o = bpy.data.objects.new('forsyth-building:' + mname, me); EXP.objects.link(o)
print('EXPORT meshes', len(acc), 'tris', tris)
lc = bpy.context.view_layer.layer_collection.children['forsyth_src']; lc.exclude = True
try: bpy.ops.file.pack_all()
except Exception as e: print('pack', e)
os.makedirs(os.path.dirname(OUT), exist_ok=True)
bpy.ops.wm.save_as_mainfile(filepath=OUT, compress=True)
print('SAVED', OUT)
