# bkit.py - tiny headless-Blender facade kit (shared by cabot-center / barletta-natatorium / knowles-center facades.py;
# each building folder keeps its own identical copy so a building never depends on another's files).
# Game coords in: (x east, z south) metres. Blender out: X = east, Y = north = -z, Z = up.
# A facade frame F(a, b) follows fetch_mapillary.py / facadeKit: seen from OUTSIDE, a is the left end;
# local coords (u along a->b, y up from F.y0, d outward from the wall plane; d < 0 = recessed into the wall).
# Geometry is collected per material and baked into ONE mesh per material (= one draw call each).
import bpy, bmesh, math, os
from mathutils import Vector


def lin(hexcol):
    h = hexcol.lstrip('#'); c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return [((v + 0.055) / 1.055) ** 2.4 if v > 0.04045 else v / 12.92 for v in c]


def reset_scene(slug):
    for o in list(bpy.data.objects): bpy.data.objects.remove(o, do_unlink=True)
    for c in list(bpy.data.collections): bpy.data.collections.remove(c)
    for blk in (bpy.data.meshes, bpy.data.materials, bpy.data.images, bpy.data.curves):
        for x in list(blk): blk.remove(x)
    sc = bpy.context.scene
    sc['neu_slug'] = slug
    sc['neu_axes'] = 'X=east Y=north Z=up, metres, origin 42.3398N 71.0892W'


def mat(name, hexcol, rough=0.85, metal=0.0, night=None):
    """Principled material. night = neuNight dict {'day': [hex, I], 'night': [hex, I]} (emissive schedule)."""
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    c = lin(hexcol)
    b.inputs['Base Color'].default_value = (*c, 1)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    m.diffuse_color = (*c, 1)
    if night:
        m['neuNight'] = str({'day': night['day'], 'night': night['night'], 't0': 0, 't1': 1})
        ec = lin(night['night'][0])
        b.inputs['Emission Color'].default_value = (*ec, 1)
        b.inputs['Emission Strength'].default_value = 0.0
    return m


def G(p):
    """game (x, z) -> blender (x, y)"""
    return Vector((p[0], -p[1], 0.0))


class Acc:
    """per-material vertex/face accumulator"""
    def __init__(s):
        s.v = {}; s.f = {}; s.c = {}

    def face(s, m, pts, want=None, col=None):
        """add polygon pts (Vectors); if want (Vector) is given, flip so the normal points along it"""
        pts = [Vector(p) for p in pts]
        if want is not None:
            n = (pts[1] - pts[0]).cross(pts[2] - pts[0])
            if n.length < 1e-12 and len(pts) > 3: n = (pts[2] - pts[0]).cross(pts[3] - pts[0])
            if n.dot(want) < 0: pts = pts[::-1]
        V = s.v.setdefault(m, []); F = s.f.setdefault(m, [])
        i0 = len(V); V.extend(pts); F.append(tuple(range(i0, i0 + len(pts))))
        if col is not None or m in s.c:
            C = s.c.setdefault(m, [None] * (len(F) - 1)); C.append(col)

    def box(s, m, c8, faces='nsewud'):
        """c8: 8 corners in order (u0y0d0,u1y0d0,u1y0d1,u0y0d1, u0y1d0,u1y1d0,u1y1d1,u0y1d1). outward from centre."""
        c = sum(c8, Vector()) / 8
        idx = {'d': (0, 1, 2, 3), 'u': (4, 5, 6, 7), 'b': (0, 1, 5, 4), 'f': (3, 2, 6, 7), 'l': (0, 3, 7, 4), 'r': (1, 2, 6, 5)}
        for k, q in idx.items():
            if k not in faces: continue
            pts = [c8[i] for i in q]
            fc = sum(pts, Vector()) / 4
            s.face(m, pts, fc - c)

    def tris(s):
        return sum(len(f) - 2 for F in s.f.values() for f in F)


class Fr:
    def __init__(s, A, a, b, y0=0.0):
        s.A = A; s.a = G(a); bb = G(b); d = bb - s.a
        s.len = d.length; s.t = d / s.len; s.n = Vector((s.t.y, -s.t.x, 0.0)); s.y0 = y0
        s.z = Vector((0, 0, 1))

    def P(s, u, y, d=0.0):
        return s.a + s.t * u + s.z * (s.y0 + y) + s.n * d

    def quad(s, m, u0, u1, y0, y1, d=0.0, face='f', col=None):
        """flat quad in the plane d; face 'f' = faces outward (+n), 'b' = faces inward"""
        P = s.P
        s.A.face(m, [P(u0, y0, d), P(u1, y0, d), P(u1, y1, d), P(u0, y1, d)], s.n if face == 'f' else -s.n, col)

    def side(s, m, u, y0, y1, d0, d1, face):
        """vertical quad perpendicular to the wall at u (jamb), face = +1 (towards +u) / -1"""
        P = s.P
        s.A.face(m, [P(u, y0, d0), P(u, y0, d1), P(u, y1, d1), P(u, y1, d0)], s.t * face)

    def flat(s, m, u0, u1, y, d0, d1, face):
        """horizontal quad at height y (soffit/sill), face = +1 up / -1 down"""
        P = s.P
        s.A.face(m, [P(u0, y, d0), P(u1, y, d0), P(u1, y, d1), P(u0, y, d1)], s.z * face)

    def box(s, m, u0, u1, y0, y1, d0, d1, faces='udbflr'):
        P = s.P
        c8 = [P(u0, y0, d0), P(u1, y0, d0), P(u1, y0, d1), P(u0, y0, d1), P(u0, y1, d0), P(u1, y1, d0), P(u1, y1, d1), P(u0, y1, d1)]
        # local face letters: u/d top/bottom, b = wall side (d0), f = front (d1), l/r = u0/u1 ends
        s.A.box(m, c8, faces)

    def wall(s, m, u0, u1, y0, y1, holes=(), d=0.0, reveal=None, rdepth=0.2):
        """wall plane u0..u1 x y0..y1 at depth d with rectangular holes [(hu0,hu1,hy0,hy1), ...];
        reveal material gets the jambs, heads and sills of each hole, rdepth deep."""
        xs = sorted({u0, u1, *[h[0] for h in holes], *[h[1] for h in holes]})
        ys = sorted({y0, y1, *[h[2] for h in holes], *[h[3] for h in holes]})
        xs = [x for x in xs if u0 <= x <= u1]; ys = [y for y in ys if y0 <= y <= y1]

        def inhole(x, y):
            return any(h[0] <= x <= h[1] and h[2] <= y <= h[3] for h in holes)
        for j in range(len(ys) - 1):
            ya, yb = ys[j], ys[j + 1]; ym = (ya + yb) / 2
            run = None
            for i in range(len(xs) - 1):
                xa, xb = xs[i], xs[i + 1]
                solid = not inhole((xa + xb) / 2, ym)
                if solid:
                    run = (run[0], xb) if run else (xa, xb)
                if (not solid or i == len(xs) - 2) and run:
                    s.quad(m, run[0], run[1], ya, yb, d); run = None
        rm = reveal or m
        for (a, b, c, e) in holes:
            s.side(rm, a, c, e, d - rdepth, d, +1)
            s.side(rm, b, c, e, d - rdepth, d, -1)
            s.flat(rm, a, b, e, d - rdepth, d, -1)
            s.flat(rm, a, b, c, d - rdepth, d, +1)

    def window(s, u0, u1, y0, y1, rec, frame, glass, nv=1, nh=0, fw=0.06, mw=0.05, fd=0.06, sill=None,
               sill_d=0.06, sill_h=0.06, vpos=None, hpos=None, glass_split=None):
        """window unit inside an opening (u0..u1, y0..y1) whose glass sits rec behind the wall face.
        nv = number of lights across (nv-1 mullions), nh = transoms; vpos/hpos override positions.
        glass_split(i, j) -> material per light (for lit / unlit / blind variety)."""
        dg = -rec
        vs = vpos if vpos is not None else [u0 + (u1 - u0) * k / nv for k in range(1, nv)]
        hs = hpos if hpos is not None else [y0 + (y1 - y0) * k / (nh + 1) for k in range(1, nh + 1)]
        # glass lights
        ue = [u0] + list(vs) + [u1]; ye = [y0] + list(hs) + [y1]
        for i in range(len(ue) - 1):
            for j in range(len(ye) - 1):
                gm = glass_split(i, j) if glass_split else glass
                s.quad(gm, ue[i], ue[i + 1], ye[j], ye[j + 1], dg)
        # perimeter frame (front + inner faces only; the backs are never seen)
        s.box(frame, u0, u1, y0, y0 + fw, dg, dg + fd, 'uflr')
        s.box(frame, u0, u1, y1 - fw, y1, dg, dg + fd, 'dflr')
        s.box(frame, u0, u0 + fw, y0 + fw, y1 - fw, dg, dg + fd, 'fr')
        s.box(frame, u1 - fw, u1, y0 + fw, y1 - fw, dg, dg + fd, 'fl')
        for u in vs:
            s.box(frame, u - mw / 2, u + mw / 2, y0 + fw, y1 - fw, dg, dg + fd, 'flr')
        for y in hs:
            s.box(frame, u0 + fw, u1 - fw, y - mw / 2, y + mw / 2, dg, dg + fd, 'udf')
        if sill:
            s.box(sill, u0 - 0.03, u1 + 0.03, y0 - sill_h, y0, dg, sill_d, 'ufdlr')


def ccw(poly):
    pts = [G(p) for p in poly]
    a = sum(pts[i].x * pts[(i + 1) % len(pts)].y - pts[(i + 1) % len(pts)].x * pts[i].y for i in range(len(pts)))
    return pts if a > 0 else pts[::-1]


def prism(A, m, poly, y0, y1, top=True, sides=True, bottom=False, side_mat=None):
    pts = ccw(poly); n = len(pts); z = Vector((0, 0, 1))
    if top: A.face(m, [p + z * y1 for p in pts], z)
    if bottom: A.face(m, [p + z * y0 for p in pts[::-1]], -z)
    if sides:
        for k in range(n):
            p, q = pts[k], pts[(k + 1) % n]; e = q - p
            A.face(side_mat or m, [p + z * y0, q + z * y0, q + z * y1, p + z * y1], Vector((e.y, -e.x, 0)))


def offset(poly, d):
    """offset a simple polygon (game coords) outward by d (negative = inset). Returns game coords."""
    pts = ccw(poly); n = len(pts); lines = []
    for i in range(n):
        a, b = pts[i], pts[(i + 1) % n]; t = (b - a).normalized(); nout = Vector((t.y, -t.x, 0))
        lines.append((a + nout * d, t))
    out = []
    for i in range(n):
        (p1, t1), (p2, t2) = lines[i - 1], lines[i]
        den = t1.x * t2.y - t1.y * t2.x
        if abs(den) < 1e-9: out.append(p2); continue
        k = ((p2 - p1).x * t2.y - (p2 - p1).y * t2.x) / den
        out.append(p1 + t1 * k)
    return [(p.x, -p.y) for p in out]


def ring(A, m, poly, y0, y1, out=0.05, inn=0.35):
    """coping / parapet cap ring: from offset +out to -inn, y0..y1"""
    po = [G(p) for p in offset(poly, out)]; pi = [G(p) for p in offset(poly, -inn)]
    po = ccw([(p.x, -p.y) for p in po]); pi = ccw([(p.x, -p.y) for p in pi])
    z = Vector((0, 0, 1)); n = len(po)
    for k in range(n):
        j = (k + 1) % n
        A.face(m, [po[k] + z * y1, po[j] + z * y1, pi[j] + z * y1, pi[k] + z * y1], z)
        e = po[j] - po[k]; A.face(m, [po[k] + z * y0, po[j] + z * y0, po[j] + z * y1, po[k] + z * y1], Vector((e.y, -e.x, 0)))
        e = pi[j] - pi[k]; A.face(m, [pi[k] + z * y0, pi[j] + z * y0, pi[j] + z * y1, pi[k] + z * y1], -Vector((e.y, -e.x, 0)))
        A.face(m, [po[k] + z * y0, po[j] + z * y0, pi[j] + z * y0, pi[k] + z * y0], -z)


def wbox(A, m, x, z, w, d, y0, y1, rot=0.0, faces='udbflr'):
    """world box centred at game (x, z), w along rot (radians, from +x towards -z i.e. CCW in blender)"""
    c, s_ = math.cos(rot), math.sin(rot)
    P = []
    for dy in (y0, y1):
        for dx, dd in [(-w / 2, -d / 2), (w / 2, -d / 2), (w / 2, d / 2), (-w / 2, d / 2)]:
            P.append(Vector((x + dx * c - dd * s_, -z + dx * s_ + dd * c, dy)))
    A.box(m, P, faces)


def cyl(A, m, x, z, r, y0, y1, seg=12, top=True):
    c = Vector((x, -z, 0)); zz = Vector((0, 0, 1))
    pts = [c + Vector((math.cos(2 * math.pi * k / seg) * r, math.sin(2 * math.pi * k / seg) * r, 0)) for k in range(seg)]
    for k in range(seg):
        p, q = pts[k], pts[(k + 1) % seg]
        A.face(m, [p + zz * y0, q + zz * y0, q + zz * y1, p + zz * y1], (p + q) / 2 - c)
    if top: A.face(m, [p + zz * y1 for p in pts], zz)


def bake(A, slug, coll_name):
    """one mesh object per material, box-projected UVs (1 unit = 1 m), flat shading"""
    coll = bpy.data.collections.new(coll_name); bpy.context.scene.collection.children.link(coll)
    total = 0
    for m, V in A.v.items():
        F = A.f[m]
        me = bpy.data.meshes.new(f'{slug}:{m.name}')
        me.from_pydata([tuple(v) for v in V], [], F)
        me.validate(clean_customdata=False); me.update()
        if m in A.c:   # per-face vertex colours (sRGB hex) -> COLOR_0, wired into the material
            C = A.c[m]; ca = me.color_attributes.new('Col', 'BYTE_COLOR', 'CORNER')
            for p in me.polygons:
                h = C[p.index] if p.index < len(C) and C[p.index] else '#ffffff'
                rgb = lin(h)
                for li in p.loop_indices: ca.data[li].color = (*rgb, 1.0)
            nt = m.node_tree; b = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
            if not any(n.type == 'VERTEX_COLOR' for n in nt.nodes):
                vc = nt.nodes.new('ShaderNodeVertexColor'); vc.layer_name = 'Col'
                nt.links.new(vc.outputs['Color'], b.inputs['Base Color'])
        bm = bmesh.new(); bm.from_mesh(me)
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=0.0005)
        uv = bm.loops.layers.uv.new('UVMap')
        for f in bm.faces:
            n = f.normal; ax = max(range(3), key=lambda k: abs(n[k]))
            for l in f.loops:
                p = l.vert.co
                l[uv].uv = (p.x, p.y) if ax == 2 else ((p.y, p.z) if ax == 0 else (p.x, p.z))
        bm.to_mesh(me); bm.free()
        for p in me.polygons: p.use_smooth = False
        me.materials.append(m)
        o = bpy.data.objects.new(f'{slug}:{m.name}', me); coll.objects.link(o)
        total += sum(len(p.vertices) - 2 for p in me.polygons)
    print(f'BAKED {slug}: {len(A.v)} materials / meshes, {total} tris')
    return total


def save(path):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(path), compress=True)
    print('SAVED', path)


def parapet_inner(A, m, poly, inset, y0, y1):
    """inward-facing parapet back faces along a polygon inset by `inset`"""
    pts = [G(p) for p in offset(poly, -inset)]
    pts = ccw([(p.x, -p.y) for p in pts]); n = len(pts); z = Vector((0, 0, 1))
    for k in range(n):
        p, q = pts[k], pts[(k + 1) % n]; e = q - p
        A.face(m, [p + z * y0, q + z * y0, q + z * y1, p + z * y1], -Vector((e.y, -e.x, 0)))


def text(A, m, F, body, u, y, h, d, depth=0.03, align='CENTER', font=None, bold=False):
    """raised lettering as real geometry on facade frame F: cap height h, baseline y, centred at u, front at d + depth"""
    cu = bpy.data.curves.new('txt', 'FONT'); cu.body = body
    if font: cu.font = font
    cu.size = h / 0.72; cu.align_x = align; cu.extrude = depth / 2; cu.resolution_u = 2
    cu.offset_y = 0
    ob = bpy.data.objects.new('txt', cu); bpy.context.scene.collection.objects.link(ob)
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(ob.evaluated_get(dg), depsgraph=dg)
    bm = bmesh.new(); bm.from_mesh(me)
    bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 4])
    for f in bm.faces:
        pts = [F.P(u + v.co.x, y + v.co.y, d + depth / 2 + v.co.z) for v in f.verts]
        loc = f.normal
        want = F.t * loc.x + Vector((0, 0, 1)) * loc.y + F.n * loc.z
        A.face(m, pts, want)
    bm.free(); bpy.data.meshes.remove(me); bpy.data.objects.remove(ob); bpy.data.curves.remove(cu)


def annulus(A, m, F, u, y, r0, r1, d, seg=28, depth=0.03):
    for k in range(seg):
        a0, a1 = 2 * math.pi * k / seg, 2 * math.pi * (k + 1) / seg
        P = lambda r, a, dd: F.P(u + math.cos(a) * r, y + math.sin(a) * r, dd)
        A.face(m, [P(r0, a0, d + depth), P(r1, a0, d + depth), P(r1, a1, d + depth), P(r0, a1, d + depth)], F.n)
        A.face(m, [P(r1, a0, d), P(r1, a1, d), P(r1, a1, d + depth), P(r1, a0, d + depth)],
               F.t * math.cos((a0 + a1) / 2) + Vector((0, 0, 1)) * math.sin((a0 + a1) / 2))
