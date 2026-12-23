"""Curry SW corner bays (court-29 owner photo; round 6): headless bpy edit of assets/blender/core/curry-student-center.blend.
Scope: the west glass addition's SW corner, local v < 26.0 (two column bays up the west face) and u < -4.2
(south face + the short stepped face), ground and first floor (y < 6.8). Everything else untouched.
  - speckled grey granite on the columns and the slab-edge band (new material curry-sw-granite)
  - clear glass instead of the painted blue curtain-wall atlas (glass-curry-sw-clear), silver mullions + transoms
  - interior behind it: floors, ceilings, back walls, ceiling lights, tables and chairs, red hanging banners
Run: blender -b assets/blender/core/curry-student-center.blend --python research/buildings/curry-student-center/sw_corner.py
Idempotent (re-run safe)."""
import bpy, bmesh, math, os
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
O = (127.4, 113.5); TU = (0.8813619, -0.47244174); NV = (-0.47244174, -0.8813619)
V_MAX, U_MAX, Y_MAX = 26.0, -4.2, 6.8
G, LO1, UP0, UP1 = 0.15, 3.6, 4.3, 6.8


def loc(u, v, y):
    """local (u along the south face, v up the west face, y up) -> Blender world"""
    x = O[0] + TU[0] * u + NV[0] * v; z = O[1] + TU[1] * u + NV[1] * v
    return Vector((x, -z, y))


def uvof(co):
    x, z = co.x - O[0], -co.y - O[1]
    return x * TU[0] + z * TU[1], x * NV[0] + z * NV[1]


def in_region(co):
    u, v = uvof(co)
    return -13.0 < u < U_MAX and 9.5 < v < V_MAX and co.z < Y_MAX


def mat(name, color, rough=0.6, metal=0.0, alpha=1.0, image=None, double=False):
    m = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree; b = nt.nodes.get('Principled BSDF')
    for n in [n for n in nt.nodes if n.type == 'TEX_IMAGE']: nt.nodes.remove(n)
    b.inputs['Base Color'].default_value = (*color, 1.0)
    b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    b.inputs['Alpha'].default_value = alpha
    if image:
        img = bpy.data.images.load(image, check_existing=True); img.pack()
        t = nt.nodes.new('ShaderNodeTexImage'); t.image = img
        nt.links.new(t.outputs['Color'], b.inputs['Base Color'])
    if alpha < 1: m.blend_method = 'BLEND'
    m.use_backface_culling = not double
    return m


def srgb(h):
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c)


granite = mat('curry-sw-granite', (1, 1, 1), 0.55, image=os.path.join(HERE, 'curry_sw_granite.jpg'))
clear = mat('glass-curry-sw-clear', srgb('#c9d3d6'), 0.05, 0.0, alpha=0.22, double=True)
inter = mat('curry-sw-interior', srgb('#d8d4cc'), 0.9, double=True)
floor = mat('curry-sw-floor', srgb('#8c7f70'), 0.7, double=True)
silver = bpy.data.materials['metal:#b5b9bc:0.45:0.5']
dark = bpy.data.materials['metal:#2d3033:0.5:0.5']
lampm = bpy.data.materials['curry-student-center-lamp']
red = bpy.data.materials['flat:#cf3b2c:0.7:0']


def slot(o, m):
    for i, s in enumerate(o.data.materials):
        if s and s.name == m.name: return i
    o.data.materials.append(m); return len(o.data.materials) - 1


def bisect_and_assign(o, m, extra_filter=None):
    me = o.data; bm = bmesh.new(); bm.from_mesh(me)
    for co, no in [(loc(0, V_MAX, 0), loc(0, V_MAX + 1, 0) - loc(0, V_MAX, 0)),
                   (loc(U_MAX, 0, 0), loc(U_MAX + 1, 0, 0) - loc(U_MAX, 0, 0)),
                   (Vector((0, 0, Y_MAX)), Vector((0, 0, 1)))]:
        geom = bm.verts[:] + bm.edges[:] + bm.faces[:]
        bmesh.ops.bisect_plane(bm, geom=geom, plane_co=co, plane_no=no.normalized(), dist=1e-4)
    bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 3])
    si = slot(o, m); hit = []
    for f in bm.faces:
        c = f.calc_center_median()
        if in_region(c) and (extra_filter is None or extra_filter(f)):
            f.material_index = si; hit.append(f)
    out = [([v.co.copy() for v in f.verts], f.normal.copy()) for f in hit]
    bm.to_mesh(me); bm.free(); me.update()
    return out


stone = bpy.data.objects['curry-student-center:stone:#c3bfb7:1.6:0.8:0.7:null']
glass = bpy.data.objects['curry-student-center:core-glass']
n_st = len(bisect_and_assign(stone, granite))
gl = bisect_and_assign(glass, clear)
print('granite faces', n_st, 'clear glass faces', len(gl))

# ---------------------------------------------------------------- detail object (mullions, interior)
for ob in [ob for ob in bpy.data.objects if ob.name.startswith('curry_sw_')]:
    bpy.data.objects.remove(ob, do_unlink=True)
me = bpy.data.meshes.new('curry_sw_detail'); ob = bpy.data.objects.new('curry_sw_detail', me)
ob.parent = bpy.data.objects['b-core-curry-student-center']
bpy.context.scene.collection.objects.link(ob) if not stone.users_collection else stone.users_collection[0].objects.link(ob)
MATS = [silver, dark, inter, floor, lampm, red]
for m in MATS: me.materials.append(m)
MI = {m.name: i for i, m in enumerate(MATS)}
bm = bmesh.new(); uvl = bm.loops.layers.uv.new('UVMap')


def quad(ps, mi):
    vs = [bm.verts.new(p) for p in ps]
    f = bm.faces.new(vs); f.material_index = mi
    for l, (a, b) in zip(f.loops, [(0, 0), (1, 0), (1, 1), (0, 1)]): l[uvl].uv = (a, b)


def box(c, ax, ay, az, mi):
    """centre c, half-axes ax ay az (Vectors)"""
    P = [c + sx * ax + sy * ay + sz * az for sz in (-1, 1) for sy in (-1, 1) for sx in (-1, 1)]
    for idx in [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]:
        quad([P[i] for i in idx], mi)


def lbox(u0, u1, v0, v1, y0, y1, mi):
    c = loc((u0 + u1) / 2, (v0 + v1) / 2, (y0 + y1) / 2)
    ax = (loc(u1, 0, 0) - loc(u0, 0, 0)) / 2; ay = (loc(0, v1, 0) - loc(0, v0, 0)) / 2
    box(c, ax, ay, Vector((0, 0, (y1 - y0) / 2)), mi)


# mullions / transoms on the glass pane edges
segs = {}
for vs, no in gl:
    for a, b in [(0, 1), (1, 2), (2, 0)]:
        p, q = vs[a], vs[b]
        vert = abs(p.x - q.x) < 1e-3 and abs(p.y - q.y) < 1e-3
        horiz = abs(p.z - q.z) < 1e-3
        if not (vert or horiz): continue
        if (p.x, p.y, p.z) > (q.x, q.y, q.z): p, q = q, p
        segs[tuple(round(c, 2) for c in (*p, *q))] = (p, q, no, vert)
    zs = sorted({round(v.z, 2) for v in vs})
    if zs[0] < 0.5 and zs[-1] > 3.0:   # ground-storey pane: transom at the door-head line
        hs = [v for v in vs]
        xy = sorted({(round(v.x, 3), round(v.y, 3)) for v in hs})
        if len(xy) == 2:
            p = Vector((*xy[0], 2.4)); q = Vector((*xy[1], 2.4))
            segs[tuple(round(c, 2) for c in (*p, *q))] = (p, q, no, False)
n_m = 0
for p, q, no, vert in segs.values():
    d = q - p; L = d.length
    if L < 0.05: continue
    n = Vector((no.x, no.y, 0)).normalized()
    if vert:
        t = n.cross(Vector((0, 0, 1))).normalized()
        box((p + q) / 2, t * 0.035, n * 0.07, Vector((0, 0, L / 2 + 0.035)), MI[silver.name])
    else:
        box((p + q) / 2, d / 2 + d.normalized() * 0.035, n * 0.07, Vector((0, 0, 0.035)), MI[silver.name])
    n_m += 1
print('mullion segments', n_m)

# interior: corner room (A) behind the west + south faces, shallow strip (B) behind the stepped face
A = (-11.30, -4.65, 16.78, V_MAX - 0.05)
B = (-4.25, -3.0, 10.78, 16.78)
for (u0, u1, v0, v1) in (A, B):
    for y0, y1 in ((G, LO1), (UP0, UP1)):
        lbox(u0, u1, v0, v1, y0 - 0.05, y0, MI[floor.name])          # floor
        lbox(u0, u1, v0, v1, y1, y1 + 0.05, MI[inter.name])          # ceiling
# back walls (inward faces; double-sided material)
for y0, y1 in ((G, LO1), (UP0, UP1)):
    lbox(A[0], A[1], A[3] - 0.05, A[3], y0, y1, MI[inter.name])      # north wall of the corner room
    lbox(A[1] - 0.05, A[1], A[2], A[3], y0, y1, MI[inter.name])      # east wall (behind the south-face glass)
    lbox(B[1] - 0.05, B[1], B[2], B[3], y0, y1, MI[inter.name])
    lbox(B[0], B[1], B[2] - 0.05, B[2], y0, y1, MI[inter.name])
# ceiling lights (lit at night through the lamp material)
for y1 in (LO1, UP1):
    for u in (-10.0, -7.6, -5.6):
        for v in (18.5, 21.5, 24.5):
            lbox(u - 0.2, u + 0.2, v - 0.2, v + 0.2, y1 - 0.03, y1, MI[lampm.name])
# cafe tables (dark) and chairs, ground floor of the corner room
for u in (-10.3, -8.6, -6.9, -5.6):
    for v in (17.9, 19.7, 21.5, 23.3, 25.0):
        lbox(u - 0.38, u + 0.38, v - 0.38, v + 0.38, G + 0.71, G + 0.74, MI[dark.name])
        lbox(u - 0.03, u + 0.03, v - 0.03, v + 0.03, G, G + 0.71, MI[dark.name])
        for s in (-1, 1):
            cv = v + s * 0.62
            lbox(u - 0.21, u + 0.21, cv - 0.21, cv + 0.21, G + 0.43, G + 0.47, MI[dark.name])
            lbox(u - 0.21, u + 0.21, cv + s * 0.19, cv + s * 0.23, G + 0.47, G + 0.88, MI[dark.name])
            lbox(u - 0.02, u + 0.02, cv - 0.02, cv + 0.02, G, G + 0.43, MI[dark.name])
# red hanging banners (photo: red lanterns / banners in the double-height view)
for u, v in ((-9.4, 19.0), (-8.8, 21.0), (-9.9, 23.2), (-7.2, 18.2), (-7.8, 22.4)):
    lbox(u - 0.14, u + 0.14, v - 0.02, v + 0.02, LO1 - 1.5, LO1 - 0.15, MI[red.name])
    lbox(u - 0.14, u + 0.14, v - 0.02, v + 0.02, UP1 - 1.4, UP1 - 0.15, MI[red.name])

bm.to_mesh(me); bm.free(); me.update()
print('detail tris', sum(len(p.vertices) - 2 for p in me.polygons))

# ---------------------------------------------------------------- round 7: outer corner column (court-29)
# At the solved court-29 pose the photo's LEFT round column (u~1350, base v~900, where the slab band returns) back-projects
# to local u ~ -13.0 for any v (the camera looks almost along the west face); with the slab-band return seen beside it,
# centre (-13.0, 17.8). The modelled corner column (-11.85, 17.2) is the photo's big column (u~1565). Between the two the
# photo shows clear glass at both storeys and the slab band and roof fascia carried round, so the corner is closed by a
# short splayed glass bay. Separate object (removed and rebuilt on re-run like curry_sw_detail).
me2 = bpy.data.meshes.new('curry_sw_corner2'); ob2 = bpy.data.objects.new('curry_sw_corner2', me2)
ob2.parent = ob.parent
(stone.users_collection[0] if stone.users_collection else bpy.context.scene.collection).objects.link(ob2)
fascia = bpy.data.materials['stone:#c3bfb7:1.6:0.8:0.7:null']
M2 = [granite, clear, silver, fascia]
for m in M2: me2.materials.append(m)
bm = bmesh.new(); uvl = bm.loops.layers.uv.new('UVMap')
C_NEW, C_OLD, R = (-13.0, 17.8), (-11.85, 17.2), 0.4
cyl = bmesh.ops.create_cone(bm, cap_ends=True, segments=16, radius1=R, radius2=R, depth=6.8 + 0.02)
bmesh.ops.translate(bm, verts=cyl['verts'], vec=loc(*C_NEW, (6.8 + 0.02) / 2 - 0.02))
for f in bm.faces:
    f.material_index = 0
    for l in f.loops:
        co = l.vert.co; l[uvl].uv = (math.atan2(co.y - loc(*C_NEW, 0).y, co.x - loc(*C_NEW, 0).x) / math.pi, co.z / 2)


def face2(ps, mi):
    vs = [bm.verts.new(p) for p in ps]
    f = bm.faces.new(vs); f.material_index = mi
    for l, (a, b) in zip(f.loops, [(0, 0), (1, 0), (1, 1), (0, 1)]): l[uvl].uv = (a, b)


def wall(a, b, y0, y1, t, mi):
    """box from local point a to b (u, v), thickness t, heights y0..y1"""
    pa, pb = loc(*a, 0), loc(*b, 0); d = (pb - pa); n = Vector((-d.y, d.x, 0)).normalized() * (t / 2)
    P = [p + s * n + Vector((0, 0, y)) for y in (y0, y1) for p in (pa, pb) for s in (-1, 1)]
    for idx in [(0, 2, 3, 1), (4, 5, 7, 6), (0, 1, 5, 4), (2, 6, 7, 3), (0, 4, 6, 2), (1, 3, 7, 5)]:
        face2([P[i] for i in idx], mi)


# glass bay between the columns (inset 0.1 m behind the column centres), both storeys, with silver frames
ga, gb = (C_NEW[0] + 0.3, C_NEW[1] - 0.25), (C_OLD[0] - 0.25, C_OLD[1] + 0.25)
for y0, y1 in ((G, LO1), (UP0, UP1)):
    wall(ga, gb, y0, y1, 0.02, 1)
    for p in (ga, gb):
        wall(p, (p[0] + 0.01, p[1] + 0.01), y0, y1, 0.1, 2)
    wall(ga, gb, y0, y0 + 0.07, 0.1, 2); wall(ga, gb, y1 - 0.07, y1, 0.1, 2)
wall(C_NEW, C_OLD, LO1, UP0, 0.75, 0)            # slab-edge band carried round (granite, as the round-6 band)
wall(C_NEW, C_OLD, UP1, 8.43, 0.85, 3)           # roof fascia carried round (original fascia stone)
wall((C_NEW[0], C_NEW[1] + 0.4), (C_NEW[0] + 1.2, C_NEW[1] + 1.4), UP1, 8.43, 0.9, 3)   # fascia return up the west face
bm.to_mesh(me2); bm.free(); me2.update()
print('corner2 tris', sum(len(p.vertices) - 2 for p in me2.polygons))
bpy.ops.wm.save_mainfile()
print('SAVED')
