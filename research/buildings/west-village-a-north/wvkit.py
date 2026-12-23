"""wvkit: small headless-bpy facade toolkit for West Village A North / A South (facade campaign, 2026-12).

Everything is real geometry: walls with rectangular holes, recessed openings with reveals, frames, mullions,
transoms, sills, projecting ledges / bands / copings that follow curved runs, curtain grids, boxes.
No photo textures: the only images are two small procedural stripe maps (cast-stone courses, metal siding).

Coordinates: GAME plan (x east, z south), y up, metres. Converted to Blender (X = x, Y = -z, Z = y) on output.
A wall frame `E` is a straight chord a->b with unit tangent t and unit OUTWARD normal n; a local point is
(u along t from a, y up, w along n: + = outside the wall plane, - = into the wall).
All geometry is collected per material and emitted as ONE mesh object per material (one draw call each).
"""
import math, os, random
try:
    import bpy, bmesh
except ImportError:      # plain python (landmark helpers)
    bpy = bmesh = None
try:
    import numpy as np
except ImportError:
    np = None

# ----------------------------------------------------------------------------------------------- polygon utils
def point_in_poly(x, z, P):
    c = False
    n = len(P)
    for i in range(n):
        x1, z1 = P[i]; x2, z2 = P[(i + 1) % n]
        if (z1 > z) != (z2 > z) and x < (x2 - x1) * (z - z1) / ((z2 - z1) or 1e-12) + x1:
            c = not c
    return c


def nearest_idx(P, q):
    return min(range(len(P)), key=lambda i: math.hypot(P[i][0] - q[0], P[i][1] - q[1]))


def path_between(P, i, j, avoid):
    n = len(P); fwd = []; bwd = []
    k = i
    while True:
        fwd.append(k)
        if k == j: break
        k = (k + 1) % n
    k = i
    while True:
        bwd.append(k)
        if k == j: break
        k = (k - 1) % n
    return [list(P[k]) for k in (bwd if avoid in fwd else fwd)]


class Run:
    """polyline with arc-length parameter s"""
    def __init__(self, pts):
        self.pts = [tuple(p) for p in pts]
        self.L = [0.0]
        for i in range(1, len(self.pts)):
            self.L.append(self.L[-1] + math.dist(self.pts[i], self.pts[i - 1]))
        self.len = self.L[-1]

    def at(self, s):
        s = max(0.0, min(self.len, s))
        i = 1
        while i < len(self.L) - 1 and self.L[i] < s: i += 1
        t = (s - self.L[i - 1]) / ((self.L[i] - self.L[i - 1]) or 1)
        a, b = self.pts[i - 1], self.pts[i]
        return (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)

    def s_of(self, q):
        best, bd = 0.0, 1e9
        for i in range(1, len(self.pts)):
            a, b = self.pts[i - 1], self.pts[i]
            dx, dz = b[0] - a[0], b[1] - a[1]; l2 = dx * dx + dz * dz or 1
            t = max(0, min(1, ((q[0] - a[0]) * dx + (q[1] - a[1]) * dz) / l2))
            d = math.hypot(a[0] + dx * t - q[0], a[1] + dz * t - q[1])
            if d < bd: bd, best = d, self.L[i - 1] + t * math.sqrt(l2)
        return best

    def samples(self, s0, s1, step=1.0):
        """points from s0 to s1 including all polyline vertices in between (so bands follow the true outline)"""
        out = [s0]
        for L in self.L:
            if s0 + 0.05 < L < s1 - 0.05: out.append(L)
        out.append(s1)
        return out


class E:
    """straight wall frame a->b; n = outward normal (decided with the footprint P)"""
    def __init__(self, a, b, P=None, n=None):
        self.a, self.b = tuple(a), tuple(b)
        dx, dz = b[0] - a[0], b[1] - a[1]
        self.len = math.hypot(dx, dz) or 1e-9
        self.t = (dx / self.len, dz / self.len)
        nn = (-self.t[1], self.t[0])
        if n is not None:
            if nn[0] * n[0] + nn[1] * n[1] < 0: nn = (-nn[0], -nn[1])
        elif P is not None:
            m = ((a[0] + b[0]) / 2 + nn[0] * 0.3, (a[1] + b[1]) / 2 + nn[1] * 0.3)
            if point_in_poly(m[0], m[1], P): nn = (-nn[0], -nn[1])
        self.n = nn

    def p(self, u, y, w=0.0):
        return (self.a[0] + self.t[0] * u + self.n[0] * w, y, self.a[1] + self.t[1] * u + self.n[1] * w)

    def dir(self, du, dy, dw):
        return (self.t[0] * du + self.n[0] * dw, dy, self.t[1] * du + self.n[1] * dw)

    def reversed(self):
        e = E(self.b, self.a, n=self.n); return e


def chords(run, s0, s1, bw, P):
    n = max(1, int(round((s1 - s0) / bw)))
    return [E(run.at(s0 + (s1 - s0) * k / n), run.at(s0 + (s1 - s0) * (k + 1) / n), P) for k in range(n)]


# ----------------------------------------------------------------------------------------------- geometry sink
def _sub(a, b): return (a[0] - b[0], a[1] - b[1], a[2] - b[2])
def _cross(a, b): return (a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0])
def _dot(a, b): return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]


class Geo:
    def __init__(self):
        self.parts = {}

    def poly(self, mat, pts, normal):
        """planar polygon (game xyz points); winding fixed so the face normal points along `normal`"""
        if len(pts) < 3: return
        c = (0.0, 0.0, 0.0)
        nrm = (0.0, 0.0, 0.0)
        for i in range(len(pts)):
            a, b = pts[i], pts[(i + 1) % len(pts)]
            nrm = (nrm[0] + (a[1] - b[1]) * (a[2] + b[2]), nrm[1] + (a[2] - b[2]) * (a[0] + b[0]), nrm[2] + (a[0] - b[0]) * (a[1] + b[1]))
        if _dot(nrm, normal) < 0: pts = pts[::-1]
        if abs(_dot(nrm, nrm)) < 1e-12: return
        self.parts.setdefault(mat, []).append((pts, normal))

    def quad(self, mat, p0, p1, p2, p3, normal):
        self.poly(mat, [p0, p1, p2, p3], normal)

    # ---- frame-local helpers
    def rect(self, mat, e, u0, u1, y0, y1, w=0.0, face=1):
        """vertical rectangle in the plane w of frame e, facing +n (face=1) or -n (face=-1)"""
        if u1 - u0 < 1e-4 or y1 - y0 < 1e-4: return
        self.quad(mat, e.p(u0, y0, w), e.p(u1, y0, w), e.p(u1, y1, w), e.p(u0, y1, w), e.dir(0, 0, face))

    def box(self, mat, e, u0, u1, y0, y1, w0, w1, skip=()):
        """box in frame e; faces: front(+w) back(-w) left(-u) right(+u) top bottom; skip any by name"""
        if u1 - u0 < 1e-4 or y1 - y0 < 1e-4 or w1 - w0 < 1e-4: return
        P = lambda u, y, w: e.p(u, y, w)
        if 'front' not in skip: self.quad(mat, P(u0, y0, w1), P(u1, y0, w1), P(u1, y1, w1), P(u0, y1, w1), e.dir(0, 0, 1))
        if 'back' not in skip: self.quad(mat, P(u0, y0, w0), P(u1, y0, w0), P(u1, y1, w0), P(u0, y1, w0), e.dir(0, 0, -1))
        if 'left' not in skip: self.quad(mat, P(u0, y0, w0), P(u0, y0, w1), P(u0, y1, w1), P(u0, y1, w0), e.dir(-1, 0, 0))
        if 'right' not in skip: self.quad(mat, P(u1, y0, w0), P(u1, y0, w1), P(u1, y1, w1), P(u1, y1, w0), e.dir(1, 0, 0))
        if 'top' not in skip: self.quad(mat, P(u0, y1, w0), P(u1, y1, w0), P(u1, y1, w1), P(u0, y1, w1), (0, 1, 0))
        if 'bottom' not in skip: self.quad(mat, P(u0, y0, w0), P(u1, y0, w0), P(u1, y0, w1), P(u0, y0, w1), (0, -1, 0))

    def wall(self, mat, e, u0, u1, y0, y1, holes=(), w=0.0, face=1):
        """wall rectangle with rectangular holes [(hu0,hu1,hy0,hy1)], cells merged per row"""
        hs = [(max(u0, h[0]), min(u1, h[1]), max(y0, h[2]), min(y1, h[3])) for h in holes]
        hs = [h for h in hs if h[1] - h[0] > 1e-4 and h[3] - h[2] > 1e-4]
        us = sorted(set([u0, u1] + [h[0] for h in hs] + [h[1] for h in hs]))
        ys = sorted(set([y0, y1] + [h[2] for h in hs] + [h[3] for h in hs]))
        for j in range(len(ys) - 1):
            ya, yb = ys[j], ys[j + 1]
            if yb - ya < 1e-4: continue
            ym = (ya + yb) / 2
            start = None
            for i in range(len(us) - 1):
                um = (us[i] + us[i + 1]) / 2
                inside = any(h[0] <= um <= h[1] and h[2] <= ym <= h[3] for h in hs)
                if not inside and start is None: start = us[i]
                if inside and start is not None:
                    self.rect(mat, e, start, us[i], ya, yb, w, face); start = None
            if start is not None: self.rect(mat, e, start, us[-1], ya, yb, w, face)

    def reveal(self, mat, e, u0, u1, y0, y1, d, w=0.0, sides=('l', 'r', 't', 'b')):
        """inner faces of a hole from plane w to w-d"""
        P = lambda u, y, ww: e.p(u, y, ww)
        if 'l' in sides: self.quad(mat, P(u0, y0, w), P(u0, y1, w), P(u0, y1, w - d), P(u0, y0, w - d), e.dir(1, 0, 0))
        if 'r' in sides: self.quad(mat, P(u1, y0, w), P(u1, y1, w), P(u1, y1, w - d), P(u1, y0, w - d), e.dir(-1, 0, 0))
        if 't' in sides: self.quad(mat, P(u0, y1, w), P(u1, y1, w), P(u1, y1, w - d), P(u0, y1, w - d), (0, -1, 0))
        if 'b' in sides: self.quad(mat, P(u0, y0, w), P(u1, y0, w), P(u1, y0, w - d), P(u0, y0, w - d), (0, 1, 0))

    # detail by height (FACADE_CLOUD_BRIEF "Detail by height"): zone A < ZB full detail, zone B frame + main
    # mullions (no transoms), zone C >= ZC one inset panel per window: glass + flat frame, no small mullions.
    ZB, ZC = 8.0, 10.9   # by window sill: floor-3 sills 7.3-8.8 m (zone B), floor-4 sills >= 10.96 m (zone C) on A North / A South

    def glazing(self, e, u0, u1, y0, y1, w, frame_mat, glass_mat, fw=0.08, fd=0.07, mv=(), mh=(), mw=None, flat_bars=None):
        """glass at plane w with a perimeter frame (ring, fw wide, fd proud of the glass) and mullions/transoms.
        mv / mh: absolute u / y positions of mullions / transoms (centre lines).
        Zone C (y0 >= ZC): frame ring as flat front faces only and the given bars as flat strips (curtain walls and
        bay units: their main grid reads from the ground); punched windows pass no bars there (see window())."""
        mw = mw or fw * 0.8
        zc = y0 >= self.ZC if flat_bars is None else flat_bars
        self.rect(glass_mat, e, u0, u1, y0, y1, w)
        f = frame_mat; wf = w + fd
        # ring front faces
        self.rect(f, e, u0, u0 + fw, y0, y1, wf); self.rect(f, e, u1 - fw, u1, y0, y1, wf)
        self.rect(f, e, u0 + fw, u1 - fw, y0, y0 + fw, wf); self.rect(f, e, u0 + fw, u1 - fw, y1 - fw, y1, wf)
        if zc:
            for u in mv: self.rect(f, e, u - mw / 2, u + mw / 2, y0 + fw, y1 - fw, wf - 0.01)
            for y in mh: self.rect(f, e, u0 + fw, u1 - fw, y - mw / 2, y + mw / 2, wf - 0.01)
            return
        # ring inner faces (towards the glass centre)
        self.reveal(f, e, u0 + fw, u1 - fw, y0 + fw, y1 - fw, fd, wf)
        for u in mv:
            self.box(f, e, u - mw / 2, u + mw / 2, y0 + fw, y1 - fw, w, wf - 0.01, skip=('back', 'top', 'bottom'))
        for y in mh:
            self.box(f, e, u0 + fw, u1 - fw, y - mw / 2, y + mw / 2, w, wf - 0.01, skip=('back', 'left', 'right'))

    def window(self, e, u0, u1, y0, y1, wall_mat, frame_mat, glass_mat, depth=0.2, fw=0.08, fd=0.07,
               mv=(), mh=(), sill=None, head=None, w=0.0, reveal_mat=None):
        """recessed punched opening (the caller leaves the hole in the wall): reveals + framed glazing + sill/head.
        sill/head: dict(mat, h, out, ext). Detail by height: zone B drops transoms, zone C drops all bars and
        keeps only the inset panel (reveals, glass, flat frame) and a simple sill."""
        zc, zb = y0 >= self.ZC, self.ZB <= y0 < self.ZC
        self.reveal(reveal_mat or wall_mat, e, u0, u1, y0, y1, depth, w)
        if zb: mh = ()                    # zone C keeps frame + bars as flat strips (white grid reads from the ground)
        self.glazing(e, u0, u1, y0, y1, w - depth, frame_mat, glass_mat, fw, fd, mv, mh, flat_bars=zc)
        if sill:
            ext, h, out = sill.get('ext', 0.05), sill.get('h', 0.06), sill.get('out', 0.05)
            sk = ('back', 'bottom', 'left', 'right') if zc else ('back',)
            self.box(sill['mat'], e, u0 - ext, u1 + ext, y0 - h, y0 + 0.005, w - depth + fd, w + out, skip=sk)
        if head:
            ext, h, out = head.get('ext', 0.05), head.get('h', 0.1), head.get('out', 0.04)
            self.box(head['mat'], e, u0 - ext, u1 + ext, y1, y1 + h, w - 0.01, w + out, skip=('back', 'bottom'))

    # ---- bands along a polyline (ledges, copings, parapets, caps)
    def band(self, mat, pts, P, y0, y1, w_out, w_in=0.0, faces=('front', 'top', 'bottom', 'back', 'ends'), closed=False,
             normals=None):
        """extrude polyline pts (game x,z) outward by w_out and inward by w_in (both measured from the line; w_in
        positive = inside) with mitred corners; faces as listed. normals: per-segment outward normals (else from P)."""
        n = len(pts)
        if n < 2: return
        segs = list(range(n if closed else n - 1))
        sn = []
        for i in segs:
            a, b = pts[i], pts[(i + 1) % n]
            e = E(a, b, P) if normals is None else E(a, b, n=normals[i])
            sn.append(e.n)
        vn = []
        for i in range(n):
            if closed: na, nb = sn[i - 1], sn[i % len(sn)]
            else: na = sn[max(0, i - 1)]; nb = sn[min(i, len(sn) - 1)]
            mx, mz = na[0] + nb[0], na[1] + nb[1]; l = math.hypot(mx, mz) or 1
            mx, mz = mx / l, mz / l
            c = max(0.3, mx * na[0] + mz * na[1])
            vn.append((mx / c, mz / c))
        O = lambda i, w, y: (pts[i][0] + vn[i][0] * w, y, pts[i][1] + vn[i][1] * w)
        for k, i in enumerate(segs):
            j = (i + 1) % n
            nn = (sn[k][0], 0, sn[k][1])
            if 'front' in faces: self.quad(mat, O(i, w_out, y0), O(j, w_out, y0), O(j, w_out, y1), O(i, w_out, y1), nn)
            if 'back' in faces: self.quad(mat, O(i, -w_in, y0), O(j, -w_in, y0), O(j, -w_in, y1), O(i, -w_in, y1), (-nn[0], 0, -nn[2]))
            if 'top' in faces: self.quad(mat, O(i, -w_in, y1), O(j, -w_in, y1), O(j, w_out, y1), O(i, w_out, y1), (0, 1, 0))
            if 'bottom' in faces: self.quad(mat, O(i, -w_in, y0), O(j, -w_in, y0), O(j, w_out, y0), O(i, w_out, y0), (0, -1, 0))
        if 'ends' in faces and not closed:
            for i, sgn in ((0, -1), (n - 1, 1)):
                k = 0 if i == 0 else len(sn) - 1
                a, b = pts[k], pts[k + 1]
                t = ((b[0] - a[0]), 0, (b[1] - a[1])); l = math.hypot(t[0], t[2]) or 1
                self.quad(mat, O(i, -w_in, y0), O(i, w_out, y0), O(i, w_out, y1), O(i, -w_in, y1), (sgn * t[0] / l, 0, sgn * t[2] / l))

    def flat(self, mat, ring, y, up=True):
        """horizontal polygon (game x,z ring) at height y; triangulated on output"""
        pts = [(p[0], y, p[1]) for p in ring]
        self.poly(mat, pts, (0, 1 if up else -1, 0))

    def prism(self, mat, ring, y0, y1, top_mat=None, bottom=False):
        n = len(ring)
        cx = sum(p[0] for p in ring) / n; cz = sum(p[1] for p in ring) / n
        for i in range(n):
            a, b = ring[i], ring[(i + 1) % n]
            nx, nz = -(b[1] - a[1]), b[0] - a[0]
            mx, mz = (a[0] + b[0]) / 2 - cx, (a[1] + b[1]) / 2 - cz
            if nx * mx + nz * mz < 0: nx, nz = -nx, -nz
            self.quad(mat, (a[0], y0, a[1]), (b[0], y0, b[1]), (b[0], y1, b[1]), (a[0], y1, a[1]), (nx, 0, nz))
        self.flat(top_mat or mat, ring, y1)
        if bottom: self.flat(mat, ring, y0, up=False)

    def cyl(self, mat, cx, cz, r, y0, y1, seg=16, cap=True, inward=False, a0=0.0, a1=2 * math.pi):
        full = abs(a1 - a0 - 2 * math.pi) < 1e-6
        for k in range(seg):
            t0 = a0 + (a1 - a0) * k / seg; t1 = a0 + (a1 - a0) * (k + 1) / seg
            p0 = (cx + math.cos(t0) * r, cz + math.sin(t0) * r); p1 = (cx + math.cos(t1) * r, cz + math.sin(t1) * r)
            tm = (t0 + t1) / 2; nn = (math.cos(tm), 0, math.sin(tm))
            if inward: nn = (-nn[0], 0, -nn[2])
            self.quad(mat, (p0[0], y0, p0[1]), (p1[0], y0, p1[1]), (p1[0], y1, p1[1]), (p0[0], y1, p0[1]), nn)
        if cap and full:
            self.flat(mat, [(cx + math.cos(2 * math.pi * k / seg) * r, cz + math.sin(2 * math.pi * k / seg) * r) for k in range(seg)], y1)

    def tris(self):
        n = 0
        for faces in self.parts.values():
            for pts, _ in faces: n += len(pts) - 2
        return n

    # ---- output
    def emit(self, prefix, mats, collection=None):
        """one mesh object per material. mats: name -> bpy material (with custom 'uvs' scale stored in MAT_UV)."""
        objs = []
        for mname, faces in self.parts.items():
            bm = bmesh.new()
            uvl = bm.loops.layers.uv.new('UVMap')
            sc = MAT_UV.get(mname, 1.0)
            for pts, nrm in faces:
                vs = [bm.verts.new((p[0], -p[2], p[1])) for p in pts]
                try: f = bm.faces.new(vs)
                except ValueError: continue
                ny = nrm[1] / (math.sqrt(_dot(nrm, nrm)) or 1)
                if abs(ny) > 0.7:
                    for lp, p in zip(f.loops, pts): lp[uvl].uv = (p[0] / sc, -p[2] / sc)
                else:
                    hx, hz = -nrm[2], nrm[0]; l = math.hypot(hx, hz) or 1; hx, hz = hx / l, hz / l
                    for lp, p in zip(f.loops, pts): lp[uvl].uv = ((p[0] * hx + p[2] * hz) / sc, p[1] / sc)
            bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 4], quad_method='BEAUTY', ngon_method='EAR_CLIP')
            bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=0.0005)
            me = bpy.data.meshes.new(f'{prefix}_{mname}')
            bm.to_mesh(me); bm.free()
            for p in me.polygons: p.use_smooth = False
            me.materials.append(mats[mname])
            ob = bpy.data.objects.new(f'{prefix}_{mname}', me)
            (collection or bpy.context.scene.collection).objects.link(ob)
            objs.append(ob)
        return objs


MAT_UV = {}   # material name -> UV scale (metres per texture tile)


# ----------------------------------------------------------------------------------------------- materials
def srgb2lin(h):
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c) + (1.0,)


def stripe_image(name, period, bands, joint, joint_px=2, noise=0.03, h=256, w=32, seed=3):
    """procedural horizontal stripes (NOT a photo). bands: [(metres, '#hex')...] summing to `period`."""
    rng = np.random.default_rng(seed)
    img = np.zeros((h, w, 3))
    y = 0.0
    jc = np.array([int(joint[i:i + 2], 16) / 255 for i in (1, 3, 5)])
    for hm, col in bands:
        c = np.array([int(col[i:i + 2], 16) / 255 for i in (1, 3, 5)])
        r0, r1 = int(round(y / period * h)), int(round((y + hm) / period * h))
        img[r0:r1] = c
        img[max(r1 - joint_px, 0):r1] = jc
        y += hm
    img *= (1 + noise * (rng.random((h, w)) - 0.5))[..., None]
    img = np.clip(img, 0, 1)
    old = bpy.data.images.get(name)
    if old: bpy.data.images.remove(old)
    im = bpy.data.images.new(name, w, h)
    # Blender image rows go bottom-up: row 0 = v 0 = bottom of the tile
    rgba = np.concatenate([img, np.ones((h, w, 1))], axis=2).astype(np.float32)
    im.pixels.foreach_set(rgba.ravel())
    im.file_format = 'PNG'
    im.pack()
    return im


def make_mat(name, color, rough=0.8, metal=0.0, image=None, uv=1.0, emit=None, props=None):
    m = bpy.data.materials.get(name)
    if m: bpy.data.materials.remove(m)
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    bsdf = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    bsdf.inputs['Base Color'].default_value = srgb2lin(color)
    bsdf.inputs['Roughness'].default_value = rough
    bsdf.inputs['Metallic'].default_value = metal
    if image is not None:
        tex = nt.nodes.new('ShaderNodeTexImage'); tex.image = image
        nt.links.new(tex.outputs['Color'], bsdf.inputs['Base Color'])
    if emit:
        bsdf.inputs['Emission Color'].default_value = srgb2lin(emit)
        bsdf.inputs['Emission Strength'].default_value = 1.0
    m.diffuse_color = srgb2lin(color)
    for k, v in (props or {}).items(): m[k] = v
    MAT_UV[name] = uv
    return m


def clear_scene():
    for ob in list(bpy.data.objects): bpy.data.objects.remove(ob, do_unlink=True)
    for me in list(bpy.data.meshes): bpy.data.meshes.remove(me)
    for m in list(bpy.data.materials): bpy.data.materials.remove(m)
    for im in list(bpy.data.images): bpy.data.images.remove(im)
    for c in list(bpy.data.collections): bpy.data.collections.remove(c)


def load_footprint(repo, osm_id):
    import json
    d = json.load(open(os.path.join(repo, 'src/data/osm.json')))
    for b in d['buildings']:
        if b['id'] == osm_id: return [tuple(p) for p in b['p']]
    raise KeyError(osm_id)
