# fkit.py: small headless-Blender facade kit (shared copy for dana-research-center / egan-research-center).
# Geometry is built straight into one bmesh per material in world space, then written as one object per
# material (one draw call each). Facade frames use game coordinates (x east, z south); Blender is X east,
# Y north (= -game z), Z up. A facade frame runs a -> b with a on the LEFT seen from outside; local coords are
# (u along the facade, y up, d outward from the wall face).
import bpy, bmesh, math, os, random
import numpy as np
from mathutils import Vector, Matrix


def reset(slug):
    for o in list(bpy.data.objects): bpy.data.objects.remove(o, do_unlink=True)
    for c in list(bpy.data.collections): bpy.data.collections.remove(c)
    for blk in (bpy.data.meshes, bpy.data.curves, bpy.data.materials, bpy.data.images, bpy.data.fonts):
        for x in list(blk):
            try: blk.remove(x)
            except Exception: pass
    sc = bpy.context.scene
    sc['neu_slug'] = slug
    sc['neu_axes'] = 'X=east Y=north Z=up, metres, origin 42.3398N 71.0892W'
    col = bpy.data.collections.new(slug + '_export'); sc.collection.children.link(col)
    return col


def lin(h):
    h = h.lstrip('#'); c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return [((x + 0.055) / 1.055) ** 2.4 if x > 0.04045 else x / 12.92 for x in c]


def tile_image(name, kind, W=512, seed=1):
    """small tiling grey-scale modulation map (multiplied onto the base colour): 'brick' (running bond, 36
    courses x 11 bricks per 2.4 m tile) or 'speck' (granite-aggregate precast speckle)."""
    rng = np.random.default_rng(seed)
    yy, xx = np.mgrid[0:W, 0:W]
    if kind == 'brick':
        rows, cols = 36, 11; rh, cw = W / rows, W / cols
        r = (yy / rh).astype(int); off = np.where(r % 2 == 1, cw / 2, 0); c = ((xx + off) / cw).astype(int) % cols
        tone = rng.normal(1.0, 0.035, (rows + 1, cols + 1))
        face = tone[r, c]
        joint = ((yy % rh) < 1.5) | (((xx + off) % cw) < 1.5)
        face = np.where(joint, 1.06, face) * rng.normal(1.0, 0.015, (W, W))
    else:
        face = rng.normal(1.0, 0.035, (W, W))
        dots = rng.random((W, W)) < 0.02
        face = np.where(dots, face * 0.72, face)
    img = np.ones((W, W, 4), np.float32)
    for k in range(3): img[:, :, k] = np.clip(face, 0, 1.2)
    im = bpy.data.images.new(name, W, W, alpha=False)
    im.pixels.foreach_set(img[::-1].ravel()); im.pack()
    return im


def mat(name, hexcol, rough=0.85, metal=0.0, image=None, emit=None, vcol=False):
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    c = lin(hexcol)
    b.inputs['Base Color'].default_value = (*c, 1)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    if image is not None:
        t = m.node_tree.nodes.new('ShaderNodeTexImage'); t.image = image
        mix = m.node_tree.nodes.new('ShaderNodeMix'); mix.data_type = 'RGBA'; mix.blend_type = 'MULTIPLY'
        mix.inputs['Factor'].default_value = 1.0
        mix.inputs[6].default_value = (*c, 1)
        m.node_tree.links.new(t.outputs['Color'], mix.inputs[7])
        m.node_tree.links.new(mix.outputs[2], b.inputs['Base Color'])
    if emit:
        b.inputs['Emission Color'].default_value = (*lin(emit), 1)
        b.inputs['Emission Strength'].default_value = 0.0
    if vcol:                                         # baked sky-occlusion shading (COLOR_0), multiplied in
        vc = m.node_tree.nodes.new('ShaderNodeVertexColor'); vc.layer_name = 'Col'
        mul = m.node_tree.nodes.new('ShaderNodeMix'); mul.data_type = 'RGBA'; mul.blend_type = 'MULTIPLY'
        mul.inputs['Factor'].default_value = 1.0
        src = b.inputs['Base Color'].links[0].from_socket if b.inputs['Base Color'].is_linked else None
        if src is not None: m.node_tree.links.new(src, mul.inputs[6])
        else: mul.inputs[6].default_value = (*c, 1)
        m.node_tree.links.new(vc.outputs['Color'], mul.inputs[7])
        m.node_tree.links.new(mul.outputs[2], b.inputs['Base Color'])
    m.diffuse_color = (*c, 1)
    return m


ZB, ZC = 8.0, 12.0     # detail by height (FACADE_CAMPAIGN.md): zone B from ~8 m, zone C from ~12 m (heights above grade)


def G(p):
    """game (x, z) -> blender (X, Y)"""
    return Vector((p[0], -p[1], 0.0))


class Fr:
    """facade frame on the game edge a -> b (a = left end seen from outside)."""
    def __init__(s, ag, bg, y0=0.0):
        s.ag, s.bg = ag, bg
        a, b = G(ag), G(bg)
        d = b - a; s.L = d.length; s.t = d / s.L; s.a = a
        s.n = Vector((s.t.y, -s.t.x, 0.0))     # outward
        s.y0 = y0

    def P(s, u, y, d=0.0):
        return s.a + s.t * u + s.n * d + Vector((0, 0, y + s.y0))

    def D(s, du, dy, dd):
        return s.t * du + s.n * dd + Vector((0, 0, dy))

    def game(s, u, d=0.0):
        p = s.P(u, 0, d); return (p.x, -p.y)


def frames(poly_game, y0=0.0):
    """facade frames for every edge of a game-coords polygon, ordered so each frame's normal points outward"""
    P = [G(p) for p in poly_game]; n = len(P)
    area = sum(P[i].x * P[(i + 1) % n].y - P[(i + 1) % n].x * P[i].y for i in range(n))
    q = list(poly_game) if area > 0 else list(reversed(poly_game))   # counter-clockwise in blender XY -> right side = outside
    return [Fr(q[i], q[(i + 1) % n], y0) for i in range(n)]


class Acc:
    """per-material world-space bmesh accumulator."""
    def __init__(s, mats):
        s.M = mats; s.bm = {}; s.shade = {}     # shade[key] = f(normal) -> brightness, baked into colour attribute 'Col'

    def _bm(s, key):
        if key not in s.bm: s.bm[key] = bmesh.new()
        return s.bm[key]

    def face(s, key, pts, want=None):
        """pts: world Vectors. want: world direction the face normal must point to (flips winding if not)."""
        if want is not None:
            n = Vector((0, 0, 0))
            for i in range(len(pts)):
                p, q = pts[i], pts[(i + 1) % len(pts)]
                n.x += (p.y - q.y) * (p.z + q.z); n.y += (p.z - q.z) * (p.x + q.x); n.z += (p.x - q.x) * (p.y + q.y)
            if n.dot(want) < 0: pts = list(reversed(pts))
        bm = s._bm(key)
        vs = [bm.verts.new(p) for p in pts]
        try: return bm.faces.new(vs)
        except ValueError: return None

    # ---------- facade-frame primitives (F: Fr) ----------
    def quad(s, key, F, u0, u1, y0, y1, d=0.0, facing=1):
        """vertical quad in the facade plane at depth d; facing +1 = outward, -1 = inward"""
        s.face(key, [F.P(u0, y0, d), F.P(u1, y0, d), F.P(u1, y1, d), F.P(u0, y1, d)], F.n * facing)

    def box(s, key, F, u0, u1, y0, y1, d0, d1, faces='all'):
        """box in facade coords; faces: 'all' or a string of letters f(ront) b(ack) l r t(op) u(nder)"""
        if faces == 'all': faces = 'fblrtu'
        P = F.P; up = Vector((0, 0, 1))
        if 'f' in faces: s.face(key, [P(u0, y0, d1), P(u1, y0, d1), P(u1, y1, d1), P(u0, y1, d1)], F.n)
        if 'b' in faces: s.face(key, [P(u0, y0, d0), P(u1, y0, d0), P(u1, y1, d0), P(u0, y1, d0)], -F.n)
        if 'l' in faces: s.face(key, [P(u0, y0, d0), P(u0, y0, d1), P(u0, y1, d1), P(u0, y1, d0)], -F.t)
        if 'r' in faces: s.face(key, [P(u1, y0, d0), P(u1, y0, d1), P(u1, y1, d1), P(u1, y1, d0)], F.t)
        if 't' in faces: s.face(key, [P(u0, y1, d0), P(u1, y1, d0), P(u1, y1, d1), P(u0, y1, d1)], up)
        if 'u' in faces: s.face(key, [P(u0, y0, d0), P(u1, y0, d0), P(u1, y0, d1), P(u0, y0, d1)], -up)

    def wall(s, key, F, u0, u1, y0, y1, holes=(), reveal=0.0, reveal_key=None, back=None, d=0.0,
             joints=(), joint_key=None, joint_h=0.025):
        """wall face at depth d over [u0,u1]x[y0,y1] with rectangular holes (a,b,c,e[,reveal]); each hole gets
        4 reveal faces (jambs, head, sill) of its own depth (default 'reveal'). back: (key, d) puts a back plate
        in every hole. joints: heights of horizontal panel joints (thin strips of joint_key, skipping holes)."""
        hs = []
        for h in holes:
            a, b, c, e = max(u0, h[0]), min(u1, h[1]), max(y0, h[2]), min(y1, h[3])
            if b > a + 1e-4 and e > c + 1e-4: hs.append((a, b, c, e, h[4] if len(h) > 4 else reveal))
        xs = sorted({u0, u1, *[h[0] for h in hs], *[h[1] for h in hs]})
        for i in range(len(xs) - 1):
            a, b = xs[i], xs[i + 1]
            if b - a < 1e-5: continue
            m = (a + b) / 2
            cov = sorted([(h[2], h[3]) for h in hs if h[0] <= m <= h[1]])
            y = y0
            for (c, e) in cov:
                if c > y + 1e-5: s.quad(key, F, a, b, y, c, d)
                y = max(y, e)
            if y1 > y + 1e-5: s.quad(key, F, a, b, y, y1, d)
        rk = reveal_key or key
        for (a, b, c, e, rv) in hs:
            if rv <= 0: continue
            D, O = d - rv, d
            if a > u0 + 1e-4: s.face(rk, [F.P(a, c, O), F.P(a, c, D), F.P(a, e, D), F.P(a, e, O)], F.t)
            if b < u1 - 1e-4: s.face(rk, [F.P(b, c, O), F.P(b, c, D), F.P(b, e, D), F.P(b, e, O)], -F.t)
            if c > y0 + 1e-4: s.face(rk, [F.P(a, c, O), F.P(b, c, O), F.P(b, c, D), F.P(a, c, D)], Vector((0, 0, 1)))
            if e < y1 - 1e-4: s.face(rk, [F.P(a, e, O), F.P(b, e, O), F.P(b, e, D), F.P(a, e, D)], Vector((0, 0, -1)))
        if back:
            bk, bd = back
            for (a, b, c, e, rv) in hs: s.quad(bk, F, a, b, c, e, bd)
        jk = joint_key or key
        for yj in joints:
            if not (y0 < yj < y1 - joint_h): continue
            cut = sorted([(h[0], h[1]) for h in hs if h[2] - 1e-4 <= yj + joint_h and h[3] + 1e-4 >= yj])
            u = u0
            for (a, b) in cut + [(u1, u1)]:
                if a > u + 0.05: s.quad(jk, F, u, a, yj, yj + joint_h, d + 0.004)
                u = max(u, b)

    def grid(s, F, us, ys, d, frame='frame', glass=None, fw=0.07, mw=0.06, fd=0.08, lit_p=0.45, rows_lit=None):
        """curtain/window grid: glass cells between mullion positions us and transom heights ys (both incl.
        the outer edges), each cell randomly lit; frame bars on every line."""
        zy = ys[0] + F.y0
        if zy >= ZC:                                         # zone C: one panel, perimeter frame only
            us, ys = [us[0], us[-1]], [ys[0], ys[-1]]
            rows_lit = [rows_lit[0]] if rows_lit else None
        elif zy >= ZB and len(ys) > 2:                       # zone B: keep mullions, drop transoms
            rows_lit = [rows_lit[0]] if rows_lit else None
            ys = [ys[0], ys[-1]]
        for j in range(len(ys) - 1):
            for i in range(len(us) - 1):
                g = glass or ('glassLit' if (rows_lit[j] if rows_lit else random.random() < lit_p) else 'glass')
                s.quad(g, F, us[i], us[i + 1], ys[j], ys[j + 1], d)
        d0, d1 = d - 0.02, d + fd
        for k, u in enumerate(us):
            w = fw if k in (0, len(us) - 1) else mw
            a = u if k == 0 else (u - w if k == len(us) - 1 else u - w / 2)
            s.box(frame, F, a, a + w, ys[0], ys[-1], d0, d1, 'flr')
        for k, y in enumerate(ys):
            w = fw if k in (0, len(ys) - 1) else mw
            c = y if k == 0 else (y - w if k == len(ys) - 1 else y - w / 2)
            s.box(frame, F, us[0], us[-1], c, c + w, d0, d1, 'ftu')

    def window(s, F, a, b, c, e, d, frame='frame', glass=None, cols=1, rails=(), fw=0.06, mw=0.05, fd=0.07,
               lit=None, mullions_u=None):
        """glazed unit in the opening (a,b)x(c,e) with glass at depth d: perimeter frame, vertical mullions
        (cols equal lites or explicit mullions_u), horizontal rails at absolute heights."""
        if glass is None:
            lit = (random.random() < 0.45) if lit is None else lit
            glass = 'glassLit' if lit else 'glass'
        zy = c + F.y0
        if zy >= ZC: cols, rails, mullions_u = 1, (), []     # zone C: one inset panel, perimeter frame only
        elif zy >= ZB: rails = ()                            # zone B: frame + main mullions
        s.quad(glass, F, a, b, c, e, d)
        d0, d1 = d - 0.02, d + fd
        s.box(frame, F, a, b, c, c + fw, d0, d1, 'ft')
        s.box(frame, F, a, b, e - fw, e, d0, d1, 'fu')
        s.box(frame, F, a, a + fw, c + fw, e - fw, d0, d1, 'fr')
        s.box(frame, F, b - fw, b, c + fw, e - fw, d0, d1, 'fl')
        us = mullions_u if mullions_u is not None else [a + (b - a) * k / cols for k in range(1, cols)]
        for u in us: s.box(frame, F, u - mw / 2, u + mw / 2, c + fw, e - fw, d0, d1 - 0.01, 'flr')
        for y in rails: s.box(frame, F, a + fw, b - fw, y - mw / 2, y + mw / 2, d0, d1 - 0.01, 'ftu')

    def cyl(s, key, cx, cy, r, z0, z1, seg=16, caps=(False, True), smooth=False):
        """vertical cylinder at blender (cx, cy); smooth: smooth-shaded sides with hard cap edges (round columns)"""
        pts0 = [Vector((cx + r * math.cos(2 * math.pi * k / seg), cy + r * math.sin(2 * math.pi * k / seg), z0)) for k in range(seg)]
        pts1 = [p + Vector((0, 0, z1 - z0)) for p in pts0]
        for k in range(seg):
            j = (k + 1) % seg
            mid = (pts0[k] + pts0[j]) / 2
            f = s.face(key, [pts0[k], pts0[j], pts1[j], pts1[k]], Vector((mid.x - cx, mid.y - cy, 0)))
            if f is not None and smooth:
                f.smooth = True
                for e in f.edges:                       # the two ring edges stay sharp (caps / neighbours flat)
                    if abs(e.verts[0].co.z - e.verts[1].co.z) < 1e-6: e.smooth = False
        if caps[0]: s.face(key, pts0, Vector((0, 0, -1)))
        if caps[1]: s.face(key, pts1, Vector((0, 0, 1)))

    def beam(s, key, p, q, r=0.04):
        """square tube between two blender points (pipes, struts, rails)"""
        p, q = Vector(p), Vector(q); ax = (q - p).normalized()
        a = ax.cross(Vector((0, 0, 1)) if abs(ax.z) < 0.9 else Vector((1, 0, 0))).normalized() * r
        b = ax.cross(a).normalized() * r
        cs = [a + b, -a + b, -a - b, a - b]
        for k in range(4):
            c0, c1 = cs[k], cs[(k + 1) % 4]
            s.face(key, [p + c0, p + c1, q + c1, q + c0], c0 + c1)

    def prism(s, key, poly, z0, z1, top=True, bottom=False, side_key=None):
        """vertical prism over a blender-XY polygon"""
        n = len(poly); sk = side_key or key
        area = sum(poly[i][0] * poly[(i + 1) % n][1] - poly[(i + 1) % n][0] * poly[i][1] for i in range(n))
        ccw = area > 0
        for i in range(n):
            p, q = Vector((*poly[i], 0)), Vector((*poly[(i + 1) % n], 0))
            t = q - p; out = Vector((t.y, -t.x, 0)) if ccw else Vector((-t.y, t.x, 0))
            s.face(sk, [Vector((p.x, p.y, z0)), Vector((q.x, q.y, z0)), Vector((q.x, q.y, z1)), Vector((p.x, p.y, z1))], out)
        if top: s.face(key, [Vector((x, y, z1)) for x, y in poly], Vector((0, 0, 1)))
        if bottom: s.face(key, [Vector((x, y, z0)) for x, y in poly], Vector((0, 0, -1)))

    def slab(s, key, poly, z, up=True):
        s.face(key, [Vector((x, y, z)) for x, y in poly], Vector((0, 0, 1 if up else -1)))

    def text(s, key, F, body, u, y, size, d, font=None, extrude=0.01, spacing=1.0, align='CENTER', width=None):
        """3D letters (converted to mesh) standing on the facade, front face at depth d"""
        cu = bpy.data.curves.new('txt', 'FONT'); cu.body = body; cu.size = size
        if font: cu.font = font
        cu.align_x = align; cu.align_y = 'CENTER'; cu.extrude = extrude / 2; cu.space_character = spacing
        cu.resolution_u = 2
        o = bpy.data.objects.new('txt', cu); bpy.context.scene.collection.objects.link(o)
        rot = math.atan2(F.t.y, F.t.x)
        sx = 1.0
        if width:
            bpy.context.view_layer.update()
            dg0 = bpy.context.evaluated_depsgraph_get()
            me0 = bpy.data.meshes.new_from_object(o.evaluated_get(dg0), depsgraph=dg0)
            xs = [v.co.x for v in me0.vertices]; bpy.data.meshes.remove(me0)
            if xs: sx = width / max(1e-3, max(xs) - min(xs))
        o.matrix_world = Matrix.Translation(F.P(u, y, d - extrude / 2)) @ Matrix.Rotation(rot, 4, 'Z') @ Matrix.Rotation(math.pi / 2, 4, 'X') @ Matrix.Scale(sx, 4, (1, 0, 0))
        dg = bpy.context.evaluated_depsgraph_get()
        me = bpy.data.meshes.new_from_object(o.evaluated_get(dg), depsgraph=dg)
        me.transform(o.matrix_world)
        tmp = bmesh.new(); tmp.from_mesh(me)
        bmesh.ops.triangulate(tmp, faces=tmp.faces)
        bm = s._bm(key)
        tmp.to_mesh(me); bm.from_mesh(me)
        tmp.free(); bpy.data.meshes.remove(me); bpy.data.objects.remove(o); bpy.data.curves.remove(cu)

    # ---------- write ----------
    def write(s, coll, slug, uv_scale=2.4):
        tris = 0; n = 0
        for key, bm in s.bm.items():
            if not bm.faces: continue
            bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=0.0005)
            uv = bm.loops.layers.uv.new('UVMap')
            for f in bm.faces:
                nn = f.normal; ax = max(range(3), key=lambda k: abs(nn[k]))
                for l in f.loops:
                    p = l.vert.co
                    if ax == 2: l[uv].uv = (p.x / uv_scale, p.y / uv_scale)
                    elif ax == 0: l[uv].uv = (p.y / uv_scale * (1 if nn.x > 0 else -1), p.z / uv_scale)
                    else: l[uv].uv = (p.x / uv_scale * (-1 if nn.y > 0 else 1), p.z / uv_scale)
            tris += sum(len(f.verts) - 2 for f in bm.faces)
            if key in s.shade:
                bm.normal_update(); cl = bm.loops.layers.float_color.new('Col'); fn = s.shade[key]
                for f in bm.faces:
                    for l in f.loops:
                        k = fn(l.vert.normal if f.smooth else f.normal); l[cl] = (k, k, k, 1.0)
            me = bpy.data.meshes.new(f'{slug}:{key}'); bm.to_mesh(me); bm.free()
            me.materials.append(s.M[key])
            o = bpy.data.objects.new(f'{slug}:{key}', me); coll.objects.link(o); n += 1
        print('EXPORT meshes', n, 'tris', tris)
        return n, tris


def save(path):
    try: bpy.ops.file.pack_all()
    except Exception as e: print('pack', e)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    bpy.ops.wm.save_as_mainfile(filepath=path, compress=True)
    print('SAVED', path)
