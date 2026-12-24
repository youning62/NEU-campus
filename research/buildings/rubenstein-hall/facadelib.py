"""facadelib: small headless-bpy geometry kit for modelled facades (West Village halls).

Identical copies live in research/buildings/{dockser,burstein,rubenstein}-hall/; each facades.py imports the copy
next to it. Everything is built as plain quads/ngons into ONE mesh with one material slot per real surface type
(one draw call per material in the game), with metre UVs and outward winding.

Coordinates: callers work in GAME coords (x east, y up, z south) or in a facade frame F(a, b):
  u = metres along the facade from end a (the left end seen from outside), y = metres up from grade,
  d = metres out of the wall plane (+ outward, - into the wall). The wall plane is the footprint edge a..b.
Blender: X = east, Y = north = -z, Z = up.
"""
import bpy, bmesh, math, random
from mathutils import Vector


def reset_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def srgb2lin(c):
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def hex2rgba(h):
    h = h.lstrip('#')
    return tuple(srgb2lin(int(h[i:i + 2], 16) / 255) for i in (0, 2, 4)) + (1.0,)


ZB, ZC = 8.0, 11.0          # zone thresholds on the opening sill (m above grade)


class Geo:
    def __init__(self, seed=1):
        self.mats = []          # [(name, bpy material)]
        self.mi = {}
        self.verts = []
        self.faces = []         # (vertex indices, mat index)
        self.rng = random.Random(seed)

    # ---------- materials
    def mat(self, name, color, rough=0.85, metal=0.0, emit=None, emit_strength=1.0, alpha=None):
        if name in self.mi:
            return name
        m = bpy.data.materials.new(name)
        m.use_nodes = True
        nt = m.node_tree
        bsdf = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
        bsdf.inputs['Base Color'].default_value = hex2rgba(color)
        bsdf.inputs['Roughness'].default_value = rough
        bsdf.inputs['Metallic'].default_value = metal
        if emit:
            for k in ('Emission Color', 'Emission'):
                if k in bsdf.inputs:
                    bsdf.inputs[k].default_value = hex2rgba(emit)
                    break
            bsdf.inputs['Emission Strength'].default_value = emit_strength
        if alpha is not None:
            bsdf.inputs['Alpha'].default_value = alpha
        m.diffuse_color = hex2rgba(color)
        self.mi[name] = len(self.mats)
        self.mats.append((name, m))
        return name

    # ---------- raw faces (game coords)
    def face(self, mat, pts):
        """pts: list of (x, y, z) game coords, counter-clockwise seen from the side it faces."""
        base = len(self.verts)
        for (x, y, z) in pts:
            self.verts.append((x, -z, y))
        self.faces.append((list(range(base, base + len(pts))), self.mi[mat]))

    def box(self, mat, x0, x1, y0, y1, z0, z1, skip=()):
        """axis-aligned box in game coords"""
        P = lambda x, y, z: (x, y, z)
        F = {
            'top': [P(x0, y1, z1), P(x1, y1, z1), P(x1, y1, z0), P(x0, y1, z0)],
            'bot': [P(x0, y0, z0), P(x1, y0, z0), P(x1, y0, z1), P(x0, y0, z1)],
            's': [P(x0, y0, z1), P(x1, y0, z1), P(x1, y1, z1), P(x0, y1, z1)],
            'n': [P(x1, y0, z0), P(x0, y0, z0), P(x0, y1, z0), P(x1, y1, z0)],
            'e': [P(x1, y0, z1), P(x1, y0, z0), P(x1, y1, z0), P(x1, y1, z1)],
            'w': [P(x0, y0, z0), P(x0, y0, z1), P(x0, y1, z1), P(x0, y1, z0)],
        }
        for k, f in F.items():
            if k not in skip:
                self.face(mat, f)

    def prism(self, mat, poly, y0, y1, top=True, bottom=False, sides=True, top_mat=None):
        """vertical prism over a game-xz polygon (any winding)."""
        p = list(poly)
        if signed_area(p) > 0:      # make it clockwise in (x,z) = counter-clockwise seen from above (z south)
            p = p[::-1]
        n = len(p)
        if sides:
            for i in range(n):
                (ax, az), (bx, bz) = p[i], p[(i + 1) % n]
                self.face(mat, [(bx, y0, bz), (ax, y0, az), (ax, y1, az), (bx, y1, bz)])
        if top:
            self.face(top_mat or mat, [(x, y1, z) for (x, z) in p])
        if bottom:
            self.face(mat, [(x, y0, z) for (x, z) in p[::-1]])

    def cylinder(self, mat, cx, cz, r, y0, y1, n=12, top=True):
        pts = [(cx + r * math.cos(2 * math.pi * i / n), cz + r * math.sin(2 * math.pi * i / n)) for i in range(n)]
        self.prism(mat, pts, y0, y1, top=top)

    # ---------- build
    def build(self, name, collection=None):
        me = bpy.data.meshes.new(name)
        bm = bmesh.new()
        bv = [bm.verts.new(v) for v in self.verts]
        uv = bm.loops.layers.uv.new('UVMap')
        for idx, mi in self.faces:
            try:
                f = bm.faces.new([bv[i] for i in idx])
            except ValueError:
                continue
            f.material_index = mi
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=0.0005)
        bm.normal_update()
        for f in bm.faces:
            n = f.normal
            if abs(n.z) > 0.7:
                for l in f.loops:
                    l[uv].uv = (l.vert.co.x, l.vert.co.y)
            else:
                t = Vector((-n.y, n.x, 0.0))
                if t.length < 1e-6:
                    t = Vector((1, 0, 0))
                t.normalize()
                for l in f.loops:
                    l[uv].uv = (l.vert.co.dot(t), l.vert.co.z)
        bm.to_mesh(me)
        bm.free()
        for _, m in self.mats:
            me.materials.append(m)
        ob = bpy.data.objects.new(name, me)
        (collection or bpy.context.scene.collection).objects.link(ob)
        # drop unused material slots (keeps draw calls honest)
        used = {p.material_index for p in me.polygons}
        return ob, len(used)


def signed_area(p):
    return 0.5 * sum(p[i][0] * p[(i + 1) % len(p)][1] - p[(i + 1) % len(p)][0] * p[i][1] for i in range(len(p)))


class F:
    """facade frame on footprint edge a->b (game xz). out = +1 if the outward normal is the right-hand side
    of a->b seen from above in game coords (x east, z south), else -1. Use F.auto(a, b, poly)."""

    def __init__(self, g, a, b, out=1):
        self.g = g
        self.a = a
        dx, dz = b[0] - a[0], b[1] - a[1]
        self.L = math.hypot(dx, dz)
        self.t = (dx / self.L, dz / self.L)
        # left normal (rotate t by +90 in x,z): (-tz, tx)
        self.n = (-self.t[1] * out, self.t[0] * out)

    @staticmethod
    def auto(g, a, b, poly):
        """pick the normal pointing away from the polygon centroid"""
        cx = sum(p[0] for p in poly) / len(poly)
        cz = sum(p[1] for p in poly) / len(poly)
        f = F(g, a, b, 1)
        mx, mz = (a[0] + b[0]) / 2, (a[1] + b[1]) / 2
        if (mx - cx) * f.n[0] + (mz - cz) * f.n[1] < 0:
            f = F(g, a, b, -1)
        return f

    def P(self, u, y, d):
        return (self.a[0] + self.t[0] * u + self.n[0] * d, y, self.a[1] + self.t[1] * u + self.n[1] * d)

    def xz(self, u, d=0.0):
        p = self.P(u, 0, d)
        return (p[0], p[2])

    def quad(self, mat, u0, u1, y0, y1, d=0.0, facing=1):
        """plane facing outward (facing=1) or inward (-1) at depth d"""
        pts = [self.P(u0, y0, d), self.P(u1, y0, d), self.P(u1, y1, d), self.P(u0, y1, d)]
        self._emit(mat, pts, (self.n[0] * facing, 0, self.n[1] * facing))

    def hquad(self, mat, u0, u1, d0, d1, y, facing=1):
        """horizontal quad at height y between depths d0..d1 (facing +1 up, -1 down)"""
        pts = [self.P(u0, y, d0), self.P(u1, y, d0), self.P(u1, y, d1), self.P(u0, y, d1)]
        self._emit(mat, pts, (0, facing, 0))

    def squad(self, mat, u, y0, y1, d0, d1, facing=1):
        """side quad perpendicular to the facade at position u (facing +1 = +t direction)"""
        pts = [self.P(u, y0, d0), self.P(u, y0, d1), self.P(u, y1, d1), self.P(u, y1, d0)]
        self._emit(mat, pts, (self.t[0] * facing, 0, self.t[1] * facing))

    def poly(self, mat, uy, d=0.0, facing=1):
        """planar polygon given as (u, y) points at depth d"""
        pts = [self.P(u, y, d) for (u, y) in uy]
        self._emit(mat, pts, (self.n[0] * facing, 0, self.n[1] * facing))

    def _emit(self, mat, pts, want):
        # newell normal in game coords; flip if opposite to want
        nx = ny = nz = 0.0
        for i in range(len(pts)):
            x0, y0, z0 = pts[i]
            x1, y1, z1 = pts[(i + 1) % len(pts)]
            nx += (y0 - y1) * (z0 + z1)
            ny += (z0 - z1) * (x0 + x1)
            nz += (x0 - x1) * (y0 + y1)
        # game coords are left-handed relative to blender after (x,-z,y) mapping? (x,y,z)->(x,-z,y) is a proper
        # rotation, so handedness is preserved: a CCW face in game coords stays CCW in blender.
        if nx * want[0] + ny * want[1] + nz * want[2] < 0:
            pts = pts[::-1]
        self.g.face(mat, pts)

    def box(self, mat, u0, u1, y0, y1, d0, d1, skip=()):
        """box in the facade frame; skip any of 'front','back','left','right','top','bot'"""
        if 'front' not in skip: self.quad(mat, u0, u1, y0, y1, d1, 1)
        if 'back' not in skip: self.quad(mat, u0, u1, y0, y1, d0, -1)
        if 'left' not in skip: self.squad(mat, u0, y0, y1, d0, d1, -1)
        if 'right' not in skip: self.squad(mat, u1, y0, y1, d0, d1, 1)
        if 'top' not in skip: self.hquad(mat, u0, u1, d0, d1, y1, 1)
        if 'bot' not in skip: self.hquad(mat, u0, u1, d0, d1, y0, -1)

    # ---------- wall with openings
    def wall(self, mat, u0, u1, y0, y1, holes=(), d=0.0, reveal_mat=None):
        """Front wall surface u0..u1 x y0..y1 at depth d with rectangular holes.
        holes: dicts {u0,u1,y0,y1, depth (reveal depth), arch (rise of a segmental/round head, optional),
        sill_mat?}. Emits the wall face around the holes and the reveals (4 sides, or arch soffit)."""
        rm = reveal_mat or mat
        H = []
        for h in holes:
            a0, a1 = max(u0, h['u0']), min(u1, h['u1'])
            b0, b1 = max(y0, h['y0']), min(y1, h['y1'] + h.get('arch', 0))
            if a1 - a0 > 1e-4 and b1 - b0 > 1e-4:
                H.append((a0, a1, b0, b1, h))
        us = sorted({u0, u1} | {x for h in H for x in (h[0], h[1])})
        ys = sorted({y0, y1} | {x for h in H for x in (h[2], h[3])})
        cov = [[any(h[0] <= (us[i] + us[i + 1]) / 2 <= h[1] and h[2] <= (ys[j] + ys[j + 1]) / 2 <= h[3] for h in H)
                for i in range(len(us) - 1)] for j in range(len(ys) - 1)]
        # greedy: horizontal spans per row, then merge equal spans upward
        spans = {}
        for j in range(len(ys) - 1):
            i = 0
            while i < len(us) - 1:
                if cov[j][i]:
                    i += 1; continue
                k = i
                while k < len(us) - 1 and not cov[j][k]:
                    k += 1
                spans.setdefault((i, k), []).append(j)
                i = k
        for (i, k), rows in spans.items():
            rows.sort()
            s = rows[0]
            for r in range(1, len(rows) + 1):
                if r == len(rows) or rows[r] != rows[r - 1] + 1:
                    self.quad(mat, us[i], us[k], ys[s], ys[rows[r - 1] + 1], d)
                    if r < len(rows): s = rows[r]
        for (a0, a1, b0, b1, h) in H:
            dep = h.get('depth', 0.2)
            rise = h.get('arch', 0) if h['y1'] + h.get('arch', 0) <= y1 + 1e-6 else 0   # head clipped by this band: no arch here
            top = b1 - rise
            self.squad(rm, a0, b0, top, d - dep, d, 1)       # left jamb faces +t (into the opening)
            self.squad(rm, a1, b0, top, d - dep, d, -1)
            if h['y0'] >= y0 - 1e-6:
                self.hquad(h.get('sill_mat', rm), a0, a1, d - dep, d, b0, 1)
            if rise <= 0:
                if h['y1'] <= y1 + 1e-6:
                    self.hquad(rm, a0, a1, d - dep, d, b1, -1)
            else:
                self._arch(mat, rm, a0, a1, top, rise, d, dep)

    def _arch(self, mat, rm, a0, a1, ys, rise, d, dep, n=8):
        """fill the spandrels above an arched head (between ys and ys+rise) and add the arch soffit"""
        c = (a0 + a1) / 2
        w = (a1 - a0) / 2
        # segmental/round: ellipse through (a0,ys),(c,ys+rise),(a1,ys)
        pts = [(c - w * math.cos(math.pi * i / n), ys + rise * math.sin(math.pi * i / n)) for i in range(n + 1)]
        top = ys + rise
        # left spandrel: corner (a0, top) + arc points up to the crown
        half = n // 2
        self.poly(mat, [(a0, top)] + pts[:half + 1], d)
        self.poly(mat, [(a1, top)] + pts[half:], d)
        for i in range(n):
            (ua, ya), (ub, yb) = pts[i], pts[i + 1]
            q = [self.P(ua, ya, d), self.P(ub, yb, d), self.P(ub, yb, d - dep), self.P(ua, ya, d - dep)]
            mx, my = (ua + ub) / 2 - c, (ya + yb) / 2 - ys
            # soffit faces toward the arch centre (inward/down)
            want = (-(self.t[0] * mx), -my, -(self.t[1] * mx))
            self._emit(rm, q, want)

    def arch_pts(self, a0, a1, ys, rise, n=8):
        c = (a0 + a1) / 2; w = (a1 - a0) / 2
        return [(c - w * math.cos(math.pi * i / n), ys + rise * math.sin(math.pi * i / n)) for i in range(n + 1)]

    # ---------- window unit set back in an opening
    def window(self, u0, u1, y0, y1, d, frame, glass, fw=0.06, fd=0.08, mull_u=(), trans_y=(), mw=0.05,
               glass_lit=None, lit_p=0.0, arch=0.0, per_pane=False):
        """frame + mullions + glass inside an opening whose back plane is at depth d (glass at d - 0.02).
        mull_u: u positions of vertical mullions; trans_y: y of transoms. Lit panes picked per pane."""
        g = self.g
        gd = d - fd * 0.5
        # detail by height (FACADE_CLOUD_BRIEF): zone B (floor 3, sill >= ZB) keeps frame + main mullions only;
        # zone C (floor 4+, sill >= ZC) is one inset panel with a simple frame, no mullions or transoms
        if y0 >= ZC:
            mull_u, trans_y = (), ()
        elif y0 >= ZB:
            trans_y = ()
        whole = glass_lit if (glass_lit and not per_pane and g.rng.random() < lit_p) else glass
        # glass panes between mullions/transoms
        us = [u0 + fw] + sorted(mull_u) + [u1 - fw]
        ys = [y0 + fw] + sorted(trans_y) + [y1 - fw]
        for i in range(len(us) - 1):
            for j in range(len(ys) - 1):
                a = us[i] + (mw / 2 if i > 0 else 0); b = us[i + 1] - (mw / 2 if i < len(us) - 2 else 0)
                c = ys[j] + (mw / 2 if j > 0 else 0); e = ys[j + 1] - (mw / 2 if j < len(ys) - 2 else 0)
                m = whole
                if per_pane and glass_lit and g.rng.random() < lit_p:
                    m = glass_lit
                self.quad(m, a, b, c, e, gd)
        # outer frame (as thin boxes, front face + inner edges)
        fr = frame
        self.box(fr, u0, u1, y0, y0 + fw, gd - 0.02, d, skip=('back',))
        if arch <= 0:
            self.box(fr, u0, u1, y1 - fw, y1, gd - 0.02, d, skip=('back',))
        self.box(fr, u0, u0 + fw, y0, y1, gd - 0.02, d, skip=('back',))
        self.box(fr, u1 - fw, u1, y0, y1, gd - 0.02, d, skip=('back',))
        for m in mull_u:
            self.box(fr, m - mw / 2, m + mw / 2, y0, y1, gd - 0.01, d - 0.01, skip=('back', 'top', 'bot'))
        for t in trans_y:
            self.box(fr, u0, u1, t - mw / 2, t + mw / 2, gd - 0.01, d - 0.01, skip=('back', 'left', 'right'))
        if arch > 0:
            self.box(fr, u0, u1, y1 - fw / 2, y1 + fw / 2, gd - 0.02, d, skip=('back',))
            self.poly(whole, self.arch_pts(u0 + fw, u1 - fw, y1 + fw / 2, max(0.05, arch - fw), 10), gd)
            pts = self.arch_pts(u0, u1, y1, arch, 10)
            for i in range(len(pts) - 1):
                (ua, ya), (ub, yb) = pts[i], pts[i + 1]
                self._emit(fr, [self.P(ua, ya, d), self.P(ub, yb, d), self.P(ub, yb, gd - 0.02), self.P(ua, ya, gd - 0.02)],
                           (0, -1, 0))

    def sill(self, mat, u0, u1, y, h=0.08, out=0.06, back=0.0, ext=0.05):
        """projecting sill/lintel block from depth back..out, u0-ext..u1+ext, y-h..y"""
        self.box(mat, u0 - ext, u1 + ext, y - h, y, back, out, skip=('back',))

    def band(self, mat, u0, u1, y0, y1, out, back=0.0, ends=True):
        self.box(mat, u0, u1, y0, y1, back, out, skip=('back',) if ends else ('back', 'left', 'right'))


def join_and_save(objs, name, path=None):
    """join objects into one, remove unused material slots, save the .blend"""
    for o in bpy.context.scene.objects:
        o.select_set(False)
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    if len(objs) > 1:
        bpy.ops.object.join()
    ob = bpy.context.view_layer.objects.active
    ob.name = name
    ob.data.name = name
    bpy.ops.object.material_slot_remove_unused()
    if path:
        bpy.ops.wm.save_as_mainfile(filepath=path, compress=True)
    return ob


def stats(ob):
    me = ob.data
    tris = sum(len(p.vertices) - 2 for p in me.polygons)
    used = len({p.material_index for p in me.polygons})
    return tris, used
