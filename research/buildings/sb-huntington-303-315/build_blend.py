# Headless rebuild of assets/blender/shopblocks/sb-huntington-303-315.blend as real geometry.
# Run: blender -b assets/blender/shopblocks/sb-huntington-303-315.blend --python .agent/sb-huntington-303-315/build_blend.py
# Coordinates: game frames from the host modules (see research/buildings/sb-huntington-303-315/spec.md);
# game (x, y, z) -> Blender (x, -z, y).  Parts live in collection "parts" (excluded = not exported) and are joined
# (modifiers applied) into ONE export object with a few material slots (= draw calls).
import bpy, bmesh, math, re, os
from mathutils import Vector

SLUG = 'sb-huntington-303-315'
REPO = os.path.abspath(os.path.dirname(__file__))           # repo root: walk up to the folder holding src/world
while not os.path.isdir(os.path.join(REPO, 'src', 'world')) and os.path.dirname(REPO) != REPO: REPO = os.path.dirname(REPO)
Y0 = 0.15

# ------------------------------------------------------------------ scene reset (keep the atlas material + images)
ATLAS = next(m for m in bpy.data.materials if m.name.endswith(':atlas'))
ATLAS.name = SLUG + ':atlas'
for o in list(bpy.data.objects): bpy.data.objects.remove(o, do_unlink=True)
for c in list(bpy.data.collections): bpy.data.collections.remove(c)
for m in list(bpy.data.materials):
    if m is not ATLAS: bpy.data.materials.remove(m)
for me in list(bpy.data.meshes): bpy.data.meshes.remove(me)
for cu in list(bpy.data.curves): bpy.data.curves.remove(cu)
scene = bpy.context.scene
parts_col = bpy.data.collections.new('parts'); scene.collection.children.link(parts_col)
out_col = bpy.data.collections.new(SLUG); scene.collection.children.link(out_col)

def srgb2lin(c):
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
def hexcol(h, lin=True):
    h = h.lstrip('#'); r, g, b = (int(h[i:i + 2], 16) / 255 for i in (0, 2, 4))
    return (srgb2lin(r), srgb2lin(g), srgb2lin(b), 1.0) if lin else (r, g, b, 1.0)

def mat_principled(name, base='#808080', rough=0.7, metal=0.0, vcol=False, emis=None, emis_s=1.0):
    m = bpy.data.materials.new(name); m.use_nodes = True
    nt = m.node_tree; bs = nt.nodes['Principled BSDF']
    bs.inputs['Base Color'].default_value = hexcol(base); bs.inputs['Roughness'].default_value = rough; bs.inputs['Metallic'].default_value = metal
    if vcol:
        ca = nt.nodes.new('ShaderNodeVertexColor'); ca.layer_name = 'Col'
        nt.links.new(ca.outputs['Color'], bs.inputs['Base Color'])
    if emis:
        bs.inputs['Emission Color'].default_value = hexcol(emis); bs.inputs['Emission Strength'].default_value = emis_s
    return m
MAT = {
    'paint': mat_principled('paint', vcol=True, rough=0.72),
    'metal': mat_principled('metal', base='#1d1d1d', rough=0.42, metal=0.6),
    'atlas': ATLAS,
    'lampWarm': mat_principled('lampWarm', base='#fff1d6', rough=0.3, emis='#ffd9a0'),
    'lampNeonRed': mat_principled('lampNeonRed', base='#e8606a', rough=0.25, emis='#ff2a3a'),
    'lampNeonGreen': mat_principled('lampNeonGreen', base='#7ae69a', rough=0.25, emis='#30ff60'),
    'lampNeonBlue': mat_principled('lampNeonBlue', base='#7a96ef', rough=0.25, emis='#3a6aff'),
    'letterBlue': mat_principled('letterBlue', base='#8fcde8', rough=0.5),
}

# ------------------------------------------------------------------ atlas rects (same packer as atlas.js)
src = open(os.path.join(REPO, 'src/world/shopblocks/_sb-huntington-303-315/atlas.js')).read()
cells = [(k, int(w), int(h)) for k, w, h in re.findall(r"\['(\w+)', (\d+), (\d+)\]", src.split('function pack')[0])]
W, H = 1024, 512
R = {}; shelves = []; top = 0
for k, w, h in sorted(cells, key=lambda c: -c[2]):
    s = next((q for q in shelves if q['x'] + w <= W and h <= q['h']), None)
    if not s: s = {'x': 0, 'y': top, 'h': h}; shelves.append(s); top += h + 2
    x, y = s['x'], s['y']; s['x'] += w + 2
    R[k] = ((x + 0.5) / W, (y + h - 0.5) / H, (x + w - 0.5) / W, (y + 0.5) / H)   # u0, v0(bottom), u1, v1(top); image rows top-down after the glTF round trip
def uvq(r): u0, v0, u1, v1 = r; return [(u0, v0), (u1, v0), (u1, v1), (u0, v1)]

# ------------------------------------------------------------------ frames
class Fr:
    def __init__(s, a, b):
        s.a = a; dx, dz = b[0] - a[0], b[1] - a[1]; s.L = math.hypot(dx, dz); s.t = (dx / s.L, dz / s.L); s.n = (-s.t[1], s.t[0])
    def p(s, u, y, w=0.0):
        x = s.a[0] + s.t[0] * u + s.n[0] * w; z = s.a[1] + s.t[1] * u + s.n[1] * w
        return Vector((x, -z, y))
    def nrm(s): return Vector((s.n[0], -s.n[1], 0))
    def tan(s): return Vector((s.t[0], -s.t[1], 0))
A0, T, N = (152.7, -150.2), (0.872, -0.490), (0.490, 0.872)
def UV(u, v): return (A0[0] + T[0] * u + N[0] * v, A0[1] + T[1] * u + N[1] * v)
# 309-315 shop strip trimmed from 2.0 to 1.4 m (north lead 2026-12-19): every 313-315 / 309-311 element sits 0.6 m further
# back than the w values written below (which are still measured against the old 2.0 m plane). Done by shifting the
# two frames 0.6 m inward along their normals, so new shop plane = w 2.0 here = 1.4 m in front of the house fronts.
STRIP_DW = -0.6
def Fr_dw(a, b, dw):
    f = Fr(a, b); return Fr((a[0] + f.n[0] * dw, a[1] + f.n[1] * dw), (b[0] + f.n[0] * dw, b[1] + f.n[1] * dw))
F15 = Fr_dw((119.9, -131.3), (138.9, -141.7), STRIP_DW); F09 = Fr_dw((138.9, -141.7), (152.7, -150.2), STRIP_DW)
Fc = Fr(UV(5.43, 1.56), UV(12.0, 1.56)); Fe = Fr(UV(12.6, 2.41), UV(14.55, 2.41))
Fi = Fr((166.7, -156.3), (169.7, -159.1)); FA = Fr((169.7, -159.1), (187.7, -173.8))

# ------------------------------------------------------------------ Part: one bmesh object with material slots
SLOTS = list(MAT.keys())
class Part:
    def __init__(s, name):
        s.name = name; s.bm = bmesh.new(); s.col = s.bm.loops.layers.color.new('Col'); s.uv = s.bm.loops.layers.uv.new('UVMap')
        s.mods = []
    def face(s, pts, mat='paint', color='#808080', uv=None):
        vs = [s.bm.verts.new(p) for p in pts]
        f = s.bm.faces.new(vs); f.material_index = SLOTS.index(mat); c = hexcol(color)
        for i, l in enumerate(f.loops):
            l[s.col] = c
            l[s.uv].uv = uv[i] if uv else (0, 0)
        return f
    def quad(s, F, c, **k): return s.face([F.p(*q) for q in c], **k)
    def box(s, F, u0, u1, y0, y1, w0, w1, color, faces='ftdlrb', mat='paint', front_uv=None, front_mat=None):
        if 'f' in faces: s.quad(F, [(u0, y0, w1), (u1, y0, w1), (u1, y1, w1), (u0, y1, w1)], mat=front_mat or mat, color=color, uv=front_uv)
        if 'b' in faces: s.quad(F, [(u1, y0, w0), (u0, y0, w0), (u0, y1, w0), (u1, y1, w0)], mat=mat, color=color)
        if 'l' in faces: s.quad(F, [(u0, y0, w0), (u0, y0, w1), (u0, y1, w1), (u0, y1, w0)], mat=mat, color=color)
        if 'r' in faces: s.quad(F, [(u1, y0, w1), (u1, y0, w0), (u1, y1, w0), (u1, y1, w1)], mat=mat, color=color)
        if 't' in faces: s.quad(F, [(u0, y1, w1), (u1, y1, w1), (u1, y1, w0), (u0, y1, w0)], mat=mat, color=color)
        if 'd' in faces: s.quad(F, [(u0, y0, w0), (u1, y0, w0), (u1, y0, w1), (u0, y0, w1)], mat=mat, color=color)
    def slab(s, pts, t, color, back=None, mat='paint', uv=None, front_mat=None):
        """thin plate: front face pts (CCW from front), thickness t behind it, side faces"""
        n = (pts[1] - pts[0]).cross(pts[2] - pts[1]).normalized()
        bk = [p - n * t for p in pts]
        s.face(pts, mat=front_mat or mat, color=color, uv=uv)
        s.face(bk[::-1], mat=mat, color=back or color)
        k = len(pts)
        for i in range(k):
            j = (i + 1) % k
            s.face([pts[j], pts[i], bk[i], bk[j]], mat=mat, color=back or color)
    def obj(s):
        bmesh.ops.remove_doubles(s.bm, verts=s.bm.verts, dist=1e-4)
        s.bm.normal_update()
        me = bpy.data.meshes.new(s.name); s.bm.to_mesh(me); s.bm.free()
        for k in SLOTS: me.materials.append(MAT[k])
        o = bpy.data.objects.new(s.name, me); parts_col.objects.link(o)
        for kind, kw in s.mods:
            m = o.modifiers.new(kind, kind)
            for a, v in kw.items(): setattr(m, a, v)
        return o
PARTS = []
def part(name):
    p = Part(name); PARTS.append(p); return p

CURVES = []
def tubes(name, polylines, r=0.014, mat='metal', res=1):
    cu = bpy.data.curves.new(name, 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = r; cu.bevel_resolution = res; cu.use_fill_caps = True
    for pl in polylines:
        sp = cu.splines.new('POLY'); sp.points.add(len(pl) - 1)
        for i, p in enumerate(pl): sp.points[i].co = (p[0], p[1], p[2], 1)
    cu.materials.append(MAT[mat])
    o = bpy.data.objects.new(name, cu); parts_col.objects.link(o); CURVES.append(o); return o
def neon_text(name, F, body, u, y, w, size, mat, extrude=0.006, font='DejaVuSans-Bold', bevel=0.003, res=2):
    cu = bpy.data.curves.new(name, 'FONT'); cu.body = body
    cu.font = bpy.data.fonts.load(f'/usr/share/fonts/truetype/dejavu/{font}.ttf', check_existing=True)
    cu.size = size; cu.extrude = extrude; cu.bevel_depth = bevel; cu.bevel_resolution = 1 if bevel else 0; cu.resolution_u = res
    cu.align_x = 'CENTER'; cu.align_y = 'CENTER'
    cu.materials.append(MAT[mat])
    o = bpy.data.objects.new(name, cu); parts_col.objects.link(o)
    t, n = F.tan(), F.nrm()
    from mathutils import Matrix
    M = Matrix(((t.x, 0, n.x, 0), (t.y, 0, n.y, 0), (0, 1, 0, 0), (0, 0, 0, 1)))   # local X=tangent, Y=up, Z=outward
    o.matrix_world = Matrix.Translation(F.p(u, y, w)) @ M
    CURVES.append(o); return o
def ring(F, u, y, w, rx, ry, seg=20):
    return [tuple(F.p(u + rx * math.cos(2 * math.pi * i / seg), y + ry * math.sin(2 * math.pi * i / seg), w)) for i in range(seg + 1)]
def rect_loop(F, u0, u1, y0, y1, w):
    return [tuple(F.p(*q)) for q in [(u0, y0, w), (u1, y0, w), (u1, y1, w), (u0, y1, w), (u0, y0, w)]]

# ------------------------------------------------------------------ components
def cabinet(name, F, u0, u1, y0, y1, w0, w1, color, face, trim=None):
    """box sign / lightbox: bevelled cabinet, atlas face, thin retainer frame"""
    p = part(name)
    p.box(F, u0, u1, y0, y1, w0, w1, color, faces='tdlrb')
    p.quad(F, [(u0, y0, w1), (u1, y0, w1), (u1, y1, w1), (u0, y1, w1)], mat='atlas', uv=uvq(R[face]))
    tc = trim or color; e = 0.035
    for (a, b, c, d) in [(u0, u1, y0, y0 + e), (u0, u1, y1 - e, y1), (u0, u0 + e, y0, y1), (u1 - e, u1, y0, y1)]:
        p.box(F, a, b, c, d, w1, w1 + 0.012, tc, faces='ftdlr')
    p.mods.append(('BEVEL', dict(width=0.008, segments=2, limit_method='ANGLE')))
    return p
def decal(name, F, u0, u1, y0, y1, w, face, p=None):
    p = p or part(name)
    p.quad(F, [(u0, y0, w), (u1, y0, w), (u1, y1, w), (u0, y1, w)], mat='atlas', uv=uvq(R[face]))
    return p
def awning(name, F, u0, u1, top, w0, front, d, val, col, under, slopeR=None, valR=None, flapR=None, rafters=1.2):
    p = part(name); t = 0.008; wf = w0 + d; yv = front - val
    sl = [F.p(u0, front, wf), F.p(u1, front, wf), F.p(u1, top, w0), F.p(u0, top, w0)]
    p.slab(sl, t, col, back=under, uv=uvq(R[slopeR]) if slopeR else None, front_mat='atlas' if slopeR else 'paint')
    vf = [F.p(u0, yv, wf + 0.004), F.p(u1, yv, wf + 0.004), F.p(u1, front + 0.004, wf + 0.004), F.p(u0, front + 0.004, wf + 0.004)]
    p.slab(vf, t, col, back=under, uv=uvq(R[valR]) if valR else None, front_mat='atlas' if valR else 'paint')
    for u, sgn in [(u0, -1), (u1, 1)]:                       # side flaps (triangle + valance strip)
        c = [F.p(u, yv, wf), F.p(u, front, wf), F.p(u, top, w0), F.p(u, top - 0.3, w0)]
        if sgn > 0: c = c[::-1]
        if flapR:
            u_0, v_0, u_1, v_1 = R[flapR]
            uv = [(u_1, v_0), (u_1, v_1), (u_0, v_1), (u_0, v_0)] if sgn < 0 else [(u_0, v_0), (u_0, v_1), (u_1, v_1), (u_1, v_0)]
            p.slab(c, t, col, back=under, uv=uv, front_mat='atlas')
        else: p.slab(c, t, col, back=under)
    # tubular frame under the fabric: wall bar, drip bar, rafters, wall brackets
    pl = [[tuple(F.p(u0 + 0.03, top - 0.05, w0 + 0.03)), tuple(F.p(u1 - 0.03, top - 0.05, w0 + 0.03))],
          [tuple(F.p(u0 + 0.03, front - 0.03, wf - 0.04)), tuple(F.p(u1 - 0.03, front - 0.03, wf - 0.04))]]
    n = max(1, round((u1 - u0) / rafters))
    for i in range(n + 1):
        u = u0 + 0.04 + (u1 - u0 - 0.08) * i / n
        pl.append([tuple(F.p(u, top - 0.05, w0 + 0.03)), tuple(F.p(u, front - 0.03, wf - 0.04))])
        pl.append([tuple(F.p(u, top - 0.42, w0 + 0.01)), tuple(F.p(u, top - 0.05, w0 + 0.03))])
    tubes(name + '_frame', pl, r=0.013)
    return p
def aframe(name, F, u, wc, face, edge):
    p = part(name); h = 0.95; s = 0.24; hw = 0.3; t = 0.02
    for k in (1, -1):
        c = [(u - hw, Y0, wc + s), (u + hw, Y0, wc + s), (u + hw, Y0 + h, wc), (u - hw, Y0 + h, wc)] if k > 0 else \
            [(u + hw, Y0, wc - s), (u - hw, Y0, wc - s), (u - hw, Y0 + h, wc), (u + hw, Y0 + h, wc)]
        pts = [F.p(*q) for q in c]
        p.slab(pts, t, edge, uv=uvq(R[face]), front_mat='atlas')
        p.box(F, u - hw - 0.02, u - hw + 0.01, Y0, Y0 + 0.04, wc + (s if k > 0 else -s) - 0.03, wc + (s if k > 0 else -s) + 0.03, '#2a2a2a', faces='ftlr')
        p.box(F, u + hw - 0.01, u + hw + 0.02, Y0, Y0 + 0.04, wc + (s if k > 0 else -s) - 0.03, wc + (s if k > 0 else -s) + 0.03, '#2a2a2a', faces='ftlr')
    p.box(F, u - hw - 0.01, u + hw + 0.01, Y0 + h - 0.02, Y0 + h + 0.03, wc - 0.03, wc + 0.03, edge, faces='ftdlr')   # hinge cap
    return p
def plants(p, F, u0, u1, y, w0, w1, step=0.2):
    """clumps of foliage (low-poly blobs) with red flowers on top of a planter"""
    k = 0; u = u0
    while u < u1:
        for j, (dw, hh) in enumerate([(0.3, 0.17), (0.7, 0.2)]):
            cu, cw = u + (0.05 if j else 0.0), w0 + (w1 - w0) * dw
            bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=1, radius=1.0)
            r = 0.09 + 0.02 * ((k + j) % 3)
            for v in bm.verts:
                q = F.p(cu, y + hh * 0.5, cw) + F.tan() * v.co.x * r + F.nrm() * v.co.y * r * 0.9 + Vector((0, 0, v.co.z * hh * 0.6))
                v.co = q
            vs = {}
            for f in bm.faces:
                p.face([v.co.copy() for v in f.verts], color='#4f6e34' if (k + j) % 3 else '#5f7f3c')
            bm.free()
            if (k + j) % 2:
                bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=1, radius=0.035)
                c = F.p(cu + 0.03, y + hh * 0.95, cw)
                for f in bm.faces: p.face([v.co + c for v in f.verts], color='#c8323a' if k % 2 else '#d8485a')
                bm.free()
        k += 1; u += step

# ================================================================== 313-315 strip (shop plane w 2.0 in F15 = 1.4 m real, fascia 2.95–4.0)
cabinet('shawarma_sign', F15, 0.3, 8.5, 2.98, 3.98, 2.03, 2.13, '#b3202b', 'shawarma', trim='#9c1a24')
d = decal('shawarma_posters', F15, 0.7, 3.5, 0.72, 1.32, 1.93, 'foodA'); decal(None, F15, 5.4, 8.15, 0.72, 1.32, 1.93, 'foodA', p=d)
neon_text('shawarma_open', F15, 'OPEN', 6.6, 2.33, 1.94, 0.17, 'lampNeonGreen')
tubes('shawarma_open_box', [rect_loop(F15, 6.25, 6.95, 2.2, 2.46, 1.94)], r=0.006, mat='lampNeonGreen')
ac = part('shawarma_ac')                                       # window AC over the door: case + louvres (Array)
ac.box(F15, 4.4, 5.05, 2.45, 2.84, 1.8, 2.16, '#d9d7d0')
ac.mods.append(('BEVEL', dict(width=0.012, segments=2, limit_method='ANGLE')))
lv = part('shawarma_ac_louvre'); lv.box(F15, 4.46, 4.99, 2.5, 2.515, 2.16, 2.185, '#8a8882', faces='ftd')
lv.mods.append(('ARRAY', dict(count=8, use_relative_offset=False, use_constant_offset=True, constant_offset_displace=(0, 0, 0.036))))
cabinet('addr_313', F15, 8.78, 9.72, 2.98, 3.98, 2.03, 2.2, '#5b3b30', 'addr313')
cabinet('poke_sign', F15, 9.95, 21.4, 2.98, 3.98, 2.03, 2.17, '#b51e2b', 'poke', trim='#9a1824')
d = decal('poke_decals', F15, 10.62, 11.18, 1.9, 2.46, 1.93, 'pokeDecal')
for u in (12.6, 19.9): decal(None, F15, u - 0.28, u + 0.28, 1.9, 2.46, 1.93, 'pokeDecal', p=d)
decal(None, F15, 10.4, 13.3, 0.72, 1.3, 1.93, 'foodB', p=d); decal(None, F15, 15.4, 18.3, 0.72, 1.3, 1.93, 'foodB', p=d)
neon_text('poke_open', F15, 'OPEN', 10.75, 2.635, 1.945, 0.14, 'lampNeonBlue')
tubes('poke_open_ring', [ring(F15, 10.75, 2.635, 1.94, 0.3, 0.13)], r=0.006, mat='lampNeonRed')

# ================================================================== 309-311 strip (shop plane w 2.0 in F09 = 1.4 m real, fascia 3.1–4.05)
cabinet('vape_sign', F09, 0.3, 5.3, 3.12, 4.03, 2.02, 2.12, '#141414', 'vape', trim='#222222')
decal('vape_window', F09, 1.75, 2.45, 1.0, 2.5, 1.92, 'vapeWin')
cabinet('amelia_sign', F09, 8.15, 16.15, 3.1, 4.55, 2.02, 2.36, '#121212', 'amelia', trim='#1e1e1e')
gl = []; lp = part('amelia_gooseneck_shades')
for u in (9.0, 11.4, 13.0, 15.4):                               # gooseneck lamps: curved arm, cone shade, lit disc
    pts = [(4.55, 2.12), (4.95, 2.12), (5.06, 2.17), (5.12, 2.27), (5.12, 2.4), (5.08, 2.5), (5.02, 2.58)]
    gl.append([tuple(F09.p(u, y, w)) for y, w in pts])
    seg = 12; c0 = F09.p(u, 4.88, 2.64); c1 = F09.p(u, 5.02, 2.6)
    for i in range(seg):
        a0, a1 = 2 * math.pi * i / seg, 2 * math.pi * (i + 1) / seg
        r0, r1 = 0.1, 0.035
        P = lambda c, r, a: c + F09.tan() * (r * math.cos(a)) + F09.nrm() * (r * math.sin(a))
        lp.face([P(c0, r0, a0), P(c0, r0, a1), P(c1, r1, a1), P(c1, r1, a0)], color='#1c1c1c')
        lp.face([c0 + Vector((0, 0, 0.003)), P(c0 + Vector((0, 0, 0.003)), r0 * 0.9, a1), P(c0 + Vector((0, 0, 0.003)), r0 * 0.9, a0)], mat='lampWarm')
tubes('amelia_gooseneck_arms', gl, r=0.016)
neon_text('amelia_breakfast', F09, 'BREAKFAST', 14.2, 2.66, 1.93, 0.3, 'lampNeonRed')
neon_text('amelia_way', F09, "AMELIA'S WAY", 14.2, 2.27, 1.93, 0.26, 'lampNeonGreen')
d = decal('amelia_posters', F09, 12.35, 15.5, 0.82, 1.85, 1.92, 'foodB'); decal(None, F09, 8.3, 9.7, 0.8, 1.4, 1.92, 'foodB', p=d)
aframe('amelia_aframe_1', F09, 9.9, 3.0, 'aframeWhite', '#d8d6d0')
aframe('amelia_aframe_2', F09, 11.9, 3.15, 'aframeWhite', '#d8d6d0')

# ================================================================== 303-307 centre bay: sprout + gyro·scope
aw = dict(top=4.85, w0=0.06, front=3.75, d=1.1, val=0.42)
awning('sprout_awning', Fc, 0.55, 3.95, col='#4a4f52', under='#2c2f31', slopeR='sproutSlope', valR='sproutVal', **aw)
awning('gyroscope_awning', Fc, 3.95, 6.02, col='#3d9fd9', under='#245f86', slopeR='gyroSlope', valR='gyroVal', **aw)
tp = part('sprout_tile_riser')
tp.box(Fc, 0.58, 5.99, Y0, 1.0, -0.28, 0.12, '#e4e6e8', faces='tlr')
cw, ch = 0.425 * 192 / 40, 0.425; u0r, v0r, u1r, v1r = R['tile']; u = 0.58
while u < 5.99 - 1e-3:
    y = Y0
    while y < 1.0 - 1e-3:
        ue, ye = min(u + cw, 5.99), min(y + ch, 1.0)
        fu, fy = (ue - u) / cw, (ye - y) / ch
        tp.quad(Fc, [(u, y, 0.12), (ue, y, 0.12), (ue, ye, 0.12), (u, ye, 0.12)], mat='atlas',
                uv=[(u0r, v0r), (u0r + (u1r - u0r) * fu, v0r), (u0r + (u1r - u0r) * fu, v0r + (v1r - v0r) * fy), (u0r, v0r + (v1r - v0r) * fy)])
        y += ch
    u += cw
pp = part('sprout_planter')
pp.box(Fc, 0.6, 5.97, 1.0, 1.2, -0.05, 0.3, '#e9e7e1', faces='fdlrb')
pp.box(Fc, 0.6, 5.97, 1.18, 1.2, -0.05, 0.3, '#e9e7e1', faces='')
for (a, b, c, e) in [(0.6, 5.97, -0.05, -0.02), (0.6, 5.97, 0.27, 0.3), (0.6, 0.63, -0.05, 0.3), (5.94, 5.97, -0.05, 0.3)]:
    pp.box(Fc, a, b, 1.0, 1.22, c, e, '#e9e7e1', faces='tlrfb')            # rim
pp.box(Fc, 0.63, 5.94, 1.1, 1.17, -0.02, 0.27, '#3b2a1e', faces='t')      # soil
pp.mods.append(('BEVEL', dict(width=0.006, segments=1, limit_method='ANGLE')))
plants(pp, Fc, 0.72, 5.85, 1.17, -0.0, 0.25)
aframe('sprout_aframe_1', Fc, 1.8, 1.0, 'aframeBlue', '#1f63b8')
aframe('sprout_aframe_2', Fc, 4.8, 1.05, 'aframeBlue', '#1f63b8')
cabinet('pizza_sign', Fe, 0.53, 1.42, 2.47, 2.86, -0.33, -0.27, '#0e0e0e', 'pizza', trim='#c8c8c0')

# ================================================================== Sal's Barber Shop (infill)
awning('sals_awning', Fi, 0.22, 3.88, top=4.25, w0=0.05, front=3.45, d=0.95, val=0.4, col='#5a616b', under='#3a3f45', valR='salsVal')
neon_text('sals_open', Fi, 'OPEN', 1.55, 2.3, -0.24, 0.15, 'lampNeonBlue')
tubes('sals_open_box', [rect_loop(Fi, 1.2, 1.9, 2.17, 2.43, -0.245)], r=0.006, mat='lampNeonRed')
pole = part('sals_barber_pole')                                 # barber pole: helical red/white/blue bands, caps, globe
cpos = Fi.p(2.55, 0, -0.2); seg, rows, r, y0p, y1p = 12, 16, 0.045, 2.0, 2.55
for j in range(rows):
    for i in range(seg):
        a0, a1 = 2 * math.pi * i / seg, 2 * math.pi * (i + 1) / seg
        ya, yb = y0p + (y1p - y0p) * j / rows, y0p + (y1p - y0p) * (j + 1) / rows
        P = lambda a, y: Vector((cpos.x + r * math.cos(a), cpos.y + r * math.sin(a), y))
        band = (i + j * 2) % 6
        pole.face([P(a0, ya), P(a1, ya), P(a1, yb), P(a0, yb)], color='#d82a2a' if band < 2 else ('#2a4ad8' if band == 3 else '#f2f2ee'))
pole.box(Fi, 2.49, 2.61, 1.95, 2.0, -0.26, -0.14, '#b9b9b4'); pole.box(Fi, 2.49, 2.61, 2.55, 2.6, -0.26, -0.14, '#b9b9b4')
bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=1, radius=0.05)
for f in bm.faces: pole.face([v.co + Vector((cpos.x, cpos.y, 2.65)) for v in f.verts], mat='lampWarm')
bm.free()

# ================================================================== #301 Huntington Wine & Spirits + A4 panini (range A)
aw = dict(top=4.38, w0=0.09, front=3.55, d=1.0, val=0.42, col='#161616', under='#0d0d0d')
awning('wine_awning_A1', FA, 2.75, 6.55, valR='wineA1', flapR='wineFlap', **aw)   # starts at 2.75: host turret corbel above u 0.3–2.3
awning('wine_awning_A2', FA, 7.25, 11.75, valR='wineA2', **aw)
awning('wine_awning_A3', FA, 12.55, 16.95, valR='wineA3', flapR='wineFlap', **aw)
d = decal('wine_window_signs', FA, 0.8, 2.8, 1.15, 1.65, -0.25, 'paper'); decal(None, FA, 4.3, 6.3, 1.15, 1.65, -0.25, 'paper', p=d)
for u in (8.03, 9.5, 10.97, 16.17): decal(None, FA, u - 0.4, u + 0.4, 1.0, 2.15, -0.25, 'comingSoon', p=d)
nl = part('wine_now_leasing'); nl.slab([FA.p(11.9, 1.4, 0.1), FA.p(12.4, 1.4, 0.1), FA.p(12.4, 2.25, 0.1), FA.p(11.9, 2.25, 0.1)], 0.015, '#101010', uv=uvq(R['nowLeasing']), front_mat='atlas')
a4 = dict(aw); a4.update(col='#2e4552', under='#1e2e38')
awning('panini_awning_A4', FA, 17.85, 22.45, **a4)
# valance lettering as real geometry (2208182953435838: 'Fresh Panini · Gelato · Waffles'; 'Panini' on the side flap)
neon_text('panini_letters', FA, 'Fresh Panini · Gelato · Waffles', 20.15, 3.34, 1.106, 0.2, 'letterBlue', extrude=0.004, font='DejaVuSerif-Bold', bevel=0.0, res=1)


# ------------------------------------------------------------------ build objects, then join into the export object
objs = [p.obj() for p in PARTS]
dg = bpy.context.evaluated_depsgraph_get()
export_meshes = []
for o in objs + CURVES:
    ev = o.evaluated_get(dg)
    me = bpy.data.meshes.new_from_object(ev, preserve_all_data_layers=True, depsgraph=dg)
    me.transform(o.matrix_world)
    if o.type != 'MESH':                                         # curves/text: remap their single material to our slot order
        idx = SLOTS.index(next(k for k, m in MAT.items() if m == o.data.materials[0]))
        me.materials.clear()
        for k in SLOTS: me.materials.append(MAT[k])
        for poly in me.polygons: poly.material_index = idx
    export_meshes.append(me)
bm = bmesh.new()
for me in export_meshes: bm.from_mesh(me)
final = bpy.data.meshes.new(SLUG)
bm.to_mesh(final); bm.free()
for k in SLOTS: final.materials.append(MAT[k])
for me in export_meshes: bpy.data.meshes.remove(me)
# unused colour attribute values on curve-derived faces default to black: fine (their materials ignore vertex colour)
fo = bpy.data.objects.new(SLUG, final); out_col.objects.link(fo)
# drop unused material slots (keeps the GLB primitives = draw calls minimal)
used = {p.material_index for p in final.polygons}
print('USED SLOTS', sorted(SLOTS[i] for i in used))
# hide the parts collection from export (excluded from the view layer) but keep it as editable source
bpy.context.view_layer.layer_collection.children['parts'].exclude = True
scene['neu_slug'] = SLUG
print('TRIS', sum(len(p.vertices) - 2 for p in final.polygons), 'OBJECTS', len(objs) + len(CURVES))
bpy.ops.wm.save_mainfile()
