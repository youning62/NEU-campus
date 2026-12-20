"""Greenery r4 (photo-fix round): species tree templates for the instanced street / campus trees.

usage: blender -b assets/blender/props/tree-<sp>.blend --python research/streets/greenery/make_trees3.py -- <sp>
       (then tools/blender/blend2glb.py -> assets/glb/props/tree-<sp>.glb)

Replaces the meshes of the existing tree .blend (keeps its `treeAtlas` material: vertex colour x packed white image).
Each model is normalised to the W0 x H0 (crown width x height, metres) listed in treegeo.js ARCH; the game scales it per
instance to the LiDAR crown width / height. Built from the owner's 360 photos of the core campus (Churchill / Hayden /
Krentzman / Snell): mature deciduous trees with a clear trunk that forks at ~0.2-0.3 H into 3-6 leaning scaffold limbs,
a broad, irregular, open crown (foliage in leaf clusters at the branch tips, sky visible between them), crown base
~0.3 H so the walks stay open; plus hemlock / spruce cones.

Geometry rules (game material: treegeo.js treeMaterial):
- one object `tree-<sp>` (near) + `LOD1-tree-<sp>` (55-150 m), one material each (`treeAtlas`).
- colour attribute `Col` (CORNER, FLOAT_COLOR): bark brownish (r - b > 0.03: no species tint), foliage neutral grey
  (r = g = b, brightness = shading; the per-instance species tint multiplies it).
- uv: bark + clump cores in the opaque left half of the atlas (u 0.02-0.48); leaf cards in the alpha right half (u 0.5-1).
- leaf-card normals point out of the crown (soft, rounded crown shading instead of flat cards).
"""
import bpy, bmesh, sys, math, random
from mathutils import Vector, Matrix, noise

SP = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else 'honeylocust'

# W0/H0: normalised crown width / total height. fork: trunk fork height (fraction of H0). base: crown base (fraction).
# limbs: scaffold limbs; tilt: limb angle from vertical (deg range); K: leaf clusters; cr: cluster radius (m);
# cards: leaf cards per cluster; cs: card size (m); shape: envelope; bark: bark colour; lean: trunk lean (m)
P = {
  'honeylocust': dict(W0=13, H0=13, fork=0.187, base=0.252, limbs=4, tilt=(38, 58), K=24, cr=1.35, cards=19, cs=1.25, shape='dome', bark=(0.30, 0.26, 0.22), lean=0.5, airy=1.0),
  'londonplane': dict(W0=13, H0=15, fork=0.203, base=0.237, limbs=4, tilt=(28, 46), K=24, cr=1.55, cards=20, cs=1.45, shape='round', bark=(0.55, 0.52, 0.45), lean=0.4, airy=0.85),
  'pinoak':      dict(W0=9.5, H0=14, fork=0.3, base=0.22, limbs=7, tilt=(55, 80), K=22, cr=1.25, cards=19, cs=1.25, shape='ovate', bark=(0.38, 0.35, 0.31), lean=0.2, airy=0.8, leader=True),
  'linden':      dict(W0=11, H0=13, fork=0.211, base=0.2220, limbs=5, tilt=(25, 45), K=24, cr=1.45, cards=19, cs=1.35, shape='oval', bark=(0.36, 0.32, 0.28), lean=0.3, airy=0.75),
  'zelkova':     dict(W0=14, H0=14, fork=0.172, base=0.266, limbs=6, tilt=(22, 40), K=26, cr=1.45, cards=18, cs=1.35, shape='vase', bark=(0.42, 0.38, 0.33), lean=0.3, airy=0.95),
  'cherry':      dict(W0=7.5, H0=6.5, fork=0.24, base=0.34, limbs=4, tilt=(40, 62), K=16, cr=1.05, cards=18, cs=1.0, shape='dome', bark=(0.34, 0.26, 0.22), lean=0.3, airy=0.85),
  'oak':         dict(W0=16, H0=14, fork=0.172, base=0.237, limbs=5, tilt=(45, 68), K=28, cr=1.6, cards=18, cs=1.5, shape='spread', bark=(0.33, 0.30, 0.26), lean=0.6, airy=0.95),
  'spruce':      dict(W0=7, H0=14, conifer=True, bark=(0.30, 0.24, 0.19)),
}[SP]
rnd = random.Random(sum(map(ord, SP)) * 7 + 41)
noise_seed = Vector((rnd.random() * 50, rnd.random() * 50, rnd.random() * 50))
W0, H0 = P['W0'], P['H0']
FOL = 1.3   # r4 tuning: cluster radius / card size factor (fuller, overlapping leaf clusters)
NCARD = 1.1


class Builder:
    def __init__(self):
        self.bm = bmesh.new()
        self.col = self.bm.loops.layers.float_color.new('Col')
        self.uv = self.bm.loops.layers.uv.new('UVMap')
        self.normals = {}  # face index -> per-loop custom normals (None = smooth)
        self.cn = []  # list of (face, [normals])

    def face(self, verts, uvs, cols, nrm=None, smooth=True):
        f = self.bm.faces.new(verts)
        f.smooth = smooth
        for l, uv, c in zip(f.loops, uvs, cols):
            l[self.uv].uv = uv
            l[self.col] = (c[0], c[1], c[2], 1.0)
        if nrm is not None: self.cn.append((f, nrm))
        return f

    def tube(self, pts, radii, sides, bark, v0=0.0):
        """tapered tube along pts; caps omitted (hidden in the crown / ground)"""
        rings = []
        for i, p in enumerate(pts):
            t = (pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]).normalized()
            a = Vector((0, 0, 1)) if abs(t.z) < 0.95 else Vector((1, 0, 0))
            u = t.cross(a).normalized(); w = t.cross(u).normalized()
            ring = []
            for k in range(sides):
                ang = k / sides * math.tau
                ring.append(self.bm.verts.new(p + (u * math.cos(ang) + w * math.sin(ang)) * radii[i]))
            rings.append(ring)
        L = 0.0
        vs = [v0]
        for i in range(1, len(pts)): L += (pts[i] - pts[i - 1]).length; vs.append(v0 + min(0.9, L / 12.0))
        for i in range(len(rings) - 1):
            for k in range(sides):
                k2 = (k + 1) % sides
                u0, u1 = 0.008 + 0.045 * k / sides, 0.008 + 0.045 * (k + 1) / sides  # narrow strip: vertical bark streaks
                q = [rings[i][k], rings[i][k2], rings[i + 1][k2], rings[i + 1][k]]
                uvs = [(u0, 0.03 + vs[i]), (u1, 0.03 + vs[i]), (u1, 0.03 + vs[i + 1]), (u0, 0.03 + vs[i + 1])]
                sh = [0.85 + 0.15 * math.cos((k + 0.5) / sides * math.tau)] * 4
                self.face(q, uvs, [tuple(b * s for b in bark) for s in sh])

    def lump(self, c, r, sq, shade, seg=6, rings=4, alpha=False):
        """noise-displaced sphere: core of a leaf cluster. alpha: leaf-spray half of the atlas wrapped round it (a
        fuzzy, see-through leaf mass, no hard sphere edge); else the opaque mottle half (dense conifer cores)"""
        verts = []
        top = self.bm.verts.new(c + Vector((0, 0, r * sq)))
        bot = self.bm.verts.new(c - Vector((0, 0, r * sq)))
        grid = []
        for j in range(1, rings):
            phi = math.pi * j / rings
            row = []
            for k in range(seg):
                th = k / seg * math.tau + j * 0.4
                d = Vector((math.sin(phi) * math.cos(th), math.sin(phi) * math.sin(th), math.cos(phi) * sq))
                n = noise.noise(d * 1.7 + c * 0.3 + noise_seed)
                row.append(self.bm.verts.new(c + d * r * (1 + 0.28 * n)))
            grid.append(row)
        def uvof(v):
            d = (v.co - c).normalized()
            if alpha: return (0.5 + (math.atan2(d.y, d.x) / math.tau + 0.5) * 0.5 * 0.999, 0.002 + (d.z * 0.5 + 0.5) * 0.996)
            return (0.03 + (math.atan2(d.y, d.x) / math.tau + 0.5) * 0.44, 0.03 + (d.z * 0.5 + 0.5) * 0.94)
        def colof(v):
            s = shade(v.co) * (0.78 + 0.22 * max(0.0, (v.co - c).normalized().z))
            return (s, s, s)
        def add(q):
            self.face(q, [uvof(v) for v in q], [colof(v) for v in q])
        for k in range(seg):
            k2 = (k + 1) % seg
            add([top, grid[0][k2], grid[0][k]])
            add([bot, grid[-1][k], grid[-1][k2]])
            for j in range(len(grid) - 1):
                add([grid[j][k], grid[j][k2], grid[j + 1][k2], grid[j + 1][k]])

    def card(self, c, s, normal_dir, shade, crown_c, rot=None):
        """leaf-spray card (alpha half of the atlas), roughly facing out of the crown, random roll"""
        n = normal_dir.normalized()
        # random tilt around the outward direction so cards cross each other
        rq = Matrix.Rotation(rnd.uniform(-1.0, 1.0), 3, Vector((rnd.random() - .5, rnd.random() - .5, rnd.random() - .5)).normalized())
        n = (rq @ n).normalized()
        a = Vector((0, 0, 1)) if abs(n.z) < 0.9 else Vector((1, 0, 0))
        u = n.cross(a).normalized(); w = n.cross(u).normalized()
        ang = rnd.random() * math.tau
        u, w = u * math.cos(ang) + w * math.sin(ang), -u * math.sin(ang) + w * math.cos(ang)
        h = s / 2
        corners = [c - u * h - w * h, c + u * h - w * h, c + u * h + w * h, c - u * h + w * h]
        vs = [self.bm.verts.new(p) for p in corners]
        cell = rnd.randrange(2)  # two leaf sprays in the atlas' alpha half (top / bottom)
        v0, v1 = (0.0, 0.5) if cell == 0 else (0.5, 1.0)
        uvs = [(0.5, v0), (1.0, v0), (1.0, v1), (0.5, v1)]
        cols = []
        nrm = []
        for p in corners:
            s_ = shade(p) * 1.04
            cols.append((s_, s_, s_))
            d = (p - crown_c); d.z *= 1.4
            nrm.append((d.normalized() * 0.75 + Vector((0, 0, 0.35))).normalized())
        self.face(vs, uvs, cols, nrm)

    def finish(self, name, mat):
        me = bpy.data.meshes.new(name)
        self.bm.to_mesh(me)
        # custom normals: smooth faces get their vertex normal, cards the outward crown normal
        me.update()
        fid = {f.index: n for f, n in self.cn}
        loops = []
        for poly in me.polygons:
            if poly.index in fid:
                loops.extend(fid[poly.index])
            else:
                for li in poly.loop_indices: loops.append(None)
        # vertex normals for the rest
        vn = [v.normal.copy() for v in me.vertices]
        out = []
        for poly in me.polygons:
            for k, li in enumerate(poly.loop_indices):
                n = loops[li]
                out.append(tuple(n) if n is not None else tuple(vn[me.loops[li].vertex_index]))
        me.normals_split_custom_set(out)
        me.materials.append(mat)
        self.bm.free()
        ob = bpy.data.objects.new(name, me)
        bpy.context.scene.collection.objects.link(ob)
        return ob


# ------------------------------------------------------------------ crown envelope
def envelope():
    """returns (centre z, rx, rz, f(dir)->radius scale) for the species' crown shape"""
    base = P['base'] * H0
    rz = (H0 - base) / 2; cz = base + rz; rx = W0 / 2
    shape = P['shape']
    def scale(d):  # d: unit direction from the centre (z scaled)
        z = d.z
        if shape == 'dome': return 1.0 - 0.18 * max(0, z) ** 2 - 0.15 * max(0, -z)
        if shape == 'round': return 1.0
        if shape == 'oval': return 1.0
        if shape == 'ovate': return 1.0 - 0.32 * max(0, z) ** 1.5
        if shape == 'vase': return 0.62 + 0.42 * (z * 0.5 + 0.5) - 0.12 * max(0, z) ** 3
        if shape == 'spread': return 1.0 - 0.22 * max(0, z) ** 2 - 0.1 * max(0, -z)
        return 1.0
    return cz, rx, rz, scale


def shade_fn(cz, rz):
    base = cz - rz
    def f(p):
        t = max(0.0, min(1.0, (p.z - base) / (2 * rz)))
        n = noise.noise(p * 0.35 + noise_seed)
        return max(0.38, min(1.0, 0.56 + 0.44 * t + 0.07 * n))
    return f


def bezier(a, b, c, n):
    return [a * (1 - t) ** 2 + b * 2 * t * (1 - t) + c * t * t for t in (i / n for i in range(n + 1))]


def deciduous(lod):
    B = Builder()
    cz, rx, rz, scale = envelope()
    shade = shade_fn(cz, rz)
    bark = P['bark']
    fork = P['fork'] * H0
    trunkR = 0.028 * H0 * (1.15 if SP == 'oak' else 1.0)
    lean = Vector((rnd.uniform(-1, 1), rnd.uniform(-1, 1), 0)).normalized() * P['lean']
    F = Vector((0, 0, fork)) + lean * 0.5
    sides = 7 if lod == 'near' else 5
    trunk = [Vector((0, 0, -0.25)), Vector((0, 0, fork * 0.35)) + lean * 0.15, Vector((0, 0, fork * 0.75)) + lean * 0.35, F]
    B.tube(trunk, [trunkR * 1.25, trunkR, trunkR * 0.92, trunkR * 0.8], sides, bark)
    # cluster centres on the crown shell (outer 55-100 %), not on the underside
    K = P['K'] if lod == 'near' else 8
    pts = []
    tries = 0
    while len(pts) < K and tries < 5000:
        tries += 1
        d = Vector((rnd.gauss(0, 1), rnd.gauss(0, 1), rnd.gauss(0, 1))).normalized()
        if d.z < -0.55: continue
        depth = rnd.uniform(0.58, 0.9) if lod == 'near' else rnd.uniform(0.45, 0.7)
        s = scale(d) * depth
        p = Vector((d.x * rx * s, d.y * rx * s, cz + d.z * rz * s))
        mind = (P['cr'] * (1.55 if lod == 'near' else 2.2)) * P['airy']
        if any((p - q).length < mind for q in pts): continue
        pts.append(p)
    if SP == 'pinoak':  # upright: leader carries the clusters, lateral limbs short, lower ones droop
        top = Vector((0, 0, H0 - 0.6)) + lean
        B.tube(bezier(F, F + Vector((0, 0, (H0 - fork) * 0.4)), top, 4), [trunkR * 0.8, trunkR * 0.65, trunkR * 0.5, trunkR * 0.32, trunkR * 0.16], sides, bark)
    # scaffold limbs
    nL = P['limbs']
    limbs = []
    az0 = rnd.random() * math.tau
    for i in range(nL):
        az = az0 + i / nL * math.tau + rnd.uniform(-0.35, 0.35)
        tl = math.radians(rnd.uniform(*P['tilt']))
        if SP == 'pinoak':
            start = F + Vector((0, 0, (H0 - fork) * (0.05 + 0.75 * i / nL)))
            ln = (rx * (1.0 - 0.5 * i / nL))
        else:
            start = F
            ln = (rz * 1.05) / max(0.35, math.cos(tl)) * 0.75
        dirv = Vector((math.sin(tl) * math.cos(az), math.sin(tl) * math.sin(az), math.cos(tl)))
        end = start + dirv * ln
        if SP == 'pinoak' and i < 2: end.z -= ln * 0.25  # lower limbs droop
        ctrl = start + dirv * ln * 0.45 + Vector((0, 0, ln * 0.12))
        seg = bezier(start, ctrl, end, 3 if lod == 'near' else 2)
        r0 = trunkR * (0.62 if SP != 'pinoak' else 0.35)
        B.tube(seg, [r0 * (1 - 0.7 * k / (len(seg) - 1)) for k in range(len(seg))], 6 if lod == 'near' else 4, bark)
        limbs.append((seg, az, r0 * 0.3))
    # each cluster hangs on a branch from the nearest limb point
    for p in pts:
        best = None
        for seg, az, rr in limbs:
            for k in range(1, len(seg)):
                d = (seg[k] - p).length
                if best is None or d < best[0]: best = (d, seg[k], rr)
        if lod == 'near' and best[0] > 0.6:
            a = best[1]; mid = a.lerp(p, 0.5) + Vector((0, 0, 0.35 * best[0] * 0.3))
            B.tube([a, mid, p], [best[2] * 1.1, best[2] * 0.75, best[2] * 0.4], 4, bark)
        cr = P['cr'] * FOL * rnd.uniform(0.8, 1.2) * (1.0 if lod == 'near' else 1.6)
        B.lump(p, cr * (0.78 if lod == 'near' else 0.85), 0.75, shade, seg=7 if lod == 'near' else 5, rings=4 if lod == 'near' else 3, alpha=True)
        nc = int(P['cards'] * NCARD) if lod == 'near' else 4
        for _ in range(nc):
            d = Vector((rnd.gauss(0, 1), rnd.gauss(0, 1), rnd.gauss(0, 0.8))).normalized()
            out = (p - Vector((0, 0, cz))).normalized()
            if d.dot(out) < -0.3: d = -d  # more cards on the outer side
            c = p + d * cr * rnd.uniform(0.45, 1.15) * Vector((1, 1, 0.8)).length / 1.28
            B.card(c, P['cs'] * FOL * rnd.uniform(0.8, 1.25) * (1.0 if lod == 'near' else 1.7), (c - Vector((0, 0, cz))) * 0.6 + d, shade, Vector((0, 0, cz)))
    return B


def conifer(lod):
    """hemlock / spruce: clear-ish trunk, drooping layered tiers of leaf cards round a dark core cone"""
    B = Builder()
    bark = P['bark']
    tr = 0.03 * H0
    B.tube([Vector((0, 0, -0.2)), Vector((0, 0, H0 * 0.5)), Vector((0, 0, H0 - 1.0))], [tr, tr * 0.6, tr * 0.12], 6 if lod == 'near' else 4, bark)
    base = 0.9
    def shade(p):
        t = max(0.0, min(1.0, p.z / H0)); n = noise.noise(p * 0.5 + noise_seed)
        return max(0.35, min(0.95, 0.5 + 0.35 * t + 0.06 * n))
    tiers = 9 if lod == 'near' else 5
    for k in range(tiers):
        t = k / tiers
        z = base + t * (H0 - base - 1.2)
        R = W0 / 2 * (1 - t) ** 0.95 * rnd.uniform(0.88, 1.08)
        # core lump per tier (flattened) for density
        B.lump(Vector((0, 0, z + 0.3)), max(0.5, R * 0.62), 0.55, shade, seg=7 if lod == 'near' else 5, rings=3)
        nb = max(4, int((10 if lod == 'near' else 5) * (1 - t * 0.5)))
        for j in range(nb):
            az = j / nb * math.tau + rnd.uniform(-0.25, 0.25) + k * 0.7
            d = Vector((math.cos(az), math.sin(az), 0))
            L = R * rnd.uniform(0.75, 1.0)
            if lod == 'near':
                a = Vector((0, 0, z + 0.35)); e = a + d * L * 0.72 - Vector((0, 0, L * 0.72 * 0.28 * 0.72))
                B.tube([a, a.lerp(e, 0.5) + Vector((0, 0, 0.1)), e], [tr * 0.35, tr * 0.22, tr * 0.08], 3, bark)
            for q in range(3 if lod == 'near' else 1):
                f = 0.45 + 0.27 * q
                c = Vector((0, 0, z + 0.35)) + d * L * f - Vector((0, 0, L * 0.28 * f * f))
                s = (1.0 + 0.9 * (1 - t)) * (1.0 if lod == 'near' else 1.8)
                B.card(c, s, d + Vector((0, 0, 0.5)), shade, Vector((0, 0, z)))
    return B


def build():
    mat = bpy.data.materials.get('treeAtlas')
    for o in list(bpy.data.objects):
        bpy.data.objects.remove(o, do_unlink=True)
    for m in list(bpy.data.meshes):
        if m.users == 0: bpy.data.meshes.remove(m)
    global rnd
    for lod in ('near', 'far'):
        rnd = random.Random(sum(map(ord, SP)) * 7 + 41 + (0 if lod == 'near' else 3))
        B = conifer(lod) if P.get('conifer') else deciduous(lod)
        nm = 'tree-' + SP if lod == 'near' else 'LOD1-tree-' + SP
        ob = B.finish(nm, mat)
        tris = sum(len(p.vertices) - 2 for p in ob.data.polygons)
        print('TREE', nm, 'tris', tris, 'dims', tuple(round(v, 2) for v in ob.dimensions))
    bpy.ops.wm.save_mainfile()


build()
