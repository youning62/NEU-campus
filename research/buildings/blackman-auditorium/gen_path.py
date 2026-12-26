"""Hayden / Blackman corridor (path from Ell + Richards to Curry Student Center) — photo-fix round 2026-12-20.

Builds the `fix_path_*` objects in assets/blender/core/blackman-auditorium.blend and writes the collider / walkable plan
src/world/b/core/_site/blackman-path.json that blackman-auditorium.js reads.

usage: blender -b assets/blender/core/blackman-auditorium.blend --python research/buildings/blackman-auditorium/gen_path.py

References: owner 360 photos 1, 2, 9, 10 (2026-12, reference only), OSM footways / steps around Hayden + Blackman
(src/data/osm.json): footway (72.1,24.2)->(86.2,50.4)->(95.0,68.8), steps (72.1,24.2)->(68.7,16.8).
Game coords: x east, z south; Blender: X east, Y north (= -z), Z up.
"""
import bpy, bmesh, math, json, os, random, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import pitlib as PL

REPO = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..'))
PLAN = os.path.join(REPO, 'src/world/b/core/_site/blackman-path.json')
rnd = random.Random(20261220)
# Integration QA "ring" (2026-12-20): the whole corridor is part of the sunken ring round Ell / Curry (owner grade map;
# research/buildings/site-ell-ring/plan.py). Everything built here sits RING_Y lower: the mural stair now goes DOWN
# from the Richards-Ell passage (its landing = grade) into the corridor, and the stairwells / furniture keep their
# heights relative to the corridor floor. Applied to every vertex in MB.build and to the plan's walk / colliders / pits.
RING_Y = -1.44

# ------------------------------------------------------------------ colours (sRGB hex)
GRANITE = '#a9a7a2'; GRANITE_D = '#8f8d88'; MULCH = '#2e2520'; BRICK = '#a8705f'; CONC = '#b9b6ae'
LEAF = ['#6a8c46', '#78994c', '#5d7e3e', '#86a656']; RHODO = ['#5a7f44', '#668a4c']; CONIFER = ['#466b3c', '#527a46']
BARK = '#4a3b2f'; WOOD = '#8a6440'; BLACK = '#1d1f22'
RAINBOW = ['#c9312b', '#e06a26', '#e8b52a', '#4c9a3f', '#2f6fb3', '#6a3f9a']
MURAL = ['#f1efe8', '#f1efe8', '#e9e6de', '#d8453a', '#c23a32', '#1f1f22', '#3b5b8f', '#e7a8a0']


def lin(h):
    h = h.lstrip('#'); c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return [x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c] + [1.0]


class MB:
    """mesh builder in GAME coords (x, y, z) with a per-face colour"""
    def __init__(self):
        self.v = []; self.f = []; self.c = []

    def face(self, pts, col):
        i0 = len(self.v)
        self.v += [tuple(p) for p in pts]
        self.f.append(list(range(i0, i0 + len(pts)))); self.c.append(col)

    def box8(self, p, col, cols=None):
        """p = 8 corners: bottom 0-3 then top 4-7 (same order, counter-clockwise seen from above)"""
        cols = cols or {}
        b, t = p[:4], p[4:]
        self.face([b[3], b[2], b[1], b[0]], cols.get('bottom', col))
        self.face(t, cols.get('top', col))
        for i in range(4):
            j = (i + 1) % 4
            self.face([b[i], b[j], t[j], t[i]], cols.get(i, col))

    def build(self, name, mat, coll):
        me = bpy.data.meshes.new(name)
        bm = bmesh.new()
        vs = [bm.verts.new((x, -z, y + RING_Y)) for (x, y, z) in self.v]
        col_l = bm.loops.layers.color.new('Col')
        uv_l = bm.loops.layers.uv.new('UVMap')
        for fi, idx in enumerate(self.f):
            try:
                fa = bm.faces.new([vs[i] for i in idx])
            except ValueError:
                continue
            cc = lin(self.c[fi])
            for lp in fa.loops:
                lp[col_l] = cc
                co = lp.vert.co
                lp[uv_l].uv = (co.x + co.z * 0.5, co.y + co.z * 0.5)
        bm.normal_update()
        bm.to_mesh(me); bm.free()
        me.materials.append(mat)
        ob = bpy.data.objects.new(name, me)
        ob['pit'] = 1                       # below grade (ring): never stencil-cut
        coll.objects.link(ob)
        return ob


class Frame:
    """local frame: origin o (x,z), unit along a (x,z); across c = right of a"""
    def __init__(self, o, a, flip=False):
        L = math.hypot(*a); self.o = o; self.a = (a[0] / L, a[1] / L); self.c = (-self.a[1], self.a[0])
        if flip:
            self.c = (-self.c[0], -self.c[1])

    def P(self, s, t, y=0.0):
        return (self.o[0] + self.a[0] * s + self.c[0] * t, y, self.o[1] + self.a[1] * s + self.c[1] * t)

    def xz(self, s, t):
        p = self.P(s, t); return [round(p[0], 3), round(p[2], 3)]

    def box(self, mb, s0, s1, t0, t1, y0, y1, col, cols=None):
        mb.box8([self.P(s0, t0, y0), self.P(s1, t0, y0), self.P(s1, t1, y0), self.P(s0, t1, y0),
                 self.P(s0, t0, y1), self.P(s1, t0, y1), self.P(s1, t1, y1), self.P(s0, t1, y1)], col, cols)


def beam(mb, p0, p1, w, col):
    """square bar between two game points (x,y,z)"""
    dx, dy, dz = p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]
    L = math.sqrt(dx * dx + dy * dy + dz * dz) or 1e-6
    d = (dx / L, dy / L, dz / L)
    up = (0, 1, 0) if abs(d[1]) < 0.9 else (1, 0, 0)
    u = (d[1] * up[2] - d[2] * up[1], d[2] * up[0] - d[0] * up[2], d[0] * up[1] - d[1] * up[0])
    ul = math.sqrt(sum(x * x for x in u)); u = tuple(x / ul for x in u)
    v = (d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0])
    h = w / 2
    ring = lambda p: [tuple(p[k] + (su * u[k] + sv * v[k]) * h for k in range(3)) for su, sv in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    mb.box8(ring(p0) + ring(p1), col)


def blob(mb, x, z, r, h, col, y=0.0, seg=7):
    """low-poly shrub: squashed jittered dome"""
    rings = [(0.0, 0.85), (0.45, 1.0), (0.8, 0.75), (1.0, 0.0)]
    pts = []
    for (fy, fr) in rings:
        ring = []
        for k in range(seg):
            a = 2 * math.pi * k / seg + fy
            j = 1 + rnd.uniform(-0.15, 0.15)
            ring.append((x + math.cos(a) * r * fr * j, y + fy * h, z + math.sin(a) * r * fr * j))
        pts.append(ring)
    for i in range(len(pts) - 1):
        A, B = pts[i], pts[i + 1]
        for k in range(seg):
            kk = (k + 1) % seg
            cc = col if rnd.random() > 0.3 else LEAF[rnd.randrange(len(LEAF))]
            if i == len(pts) - 2:
                mb.face([A[k], A[kk], B[k]], cc)
            else:
                mb.face([A[k], A[kk], B[kk], B[k]], cc)


def conifer(mb, x, z, H, R):
    beam(mb, (x, 0, z), (x, H * 0.3, z), 0.25, BARK)
    for i, (f0, f1, rr) in enumerate([(0.12, 0.55, 1.0), (0.42, 0.78, 0.78), (0.62, 1.0, 0.5)]):
        y0, y1 = H * f0, H * f1
        seg = 9; base = []
        for k in range(seg):
            a = 2 * math.pi * k / seg + i
            j = 1 + rnd.uniform(-0.12, 0.12)
            base.append((x + math.cos(a) * R * rr * j, y0, z + math.sin(a) * R * rr * j))
        top = (x, y1, z)
        for k in range(seg):
            mb.face([base[k], base[(k + 1) % seg], top], CONIFER[(k + i) % 2])
        mb.face(base[::-1], CONIFER[0])


def rrect(F, s0, s1, t0, t1, r, n=4):
    """rounded rectangle outline in frame F (list of [x,z]), counter-clockwise in (s,t)"""
    r = min(r, (s1 - s0) / 2 - 0.01, (t1 - t0) / 2 - 0.01)
    pts = []
    for (cs, ct, a0) in [(s1 - r, t0 + r, -90), (s1 - r, t1 - r, 0), (s0 + r, t1 - r, 90), (s0 + r, t0 + r, 180)]:
        for k in range(n + 1):
            a = math.radians(a0 + 90 * k / n)
            pts.append(F.xz(cs + r * math.cos(a), ct + r * math.sin(a)))
    return pts


def bed(mb, outline, y=0.18):
    """granite curb (0.16 wide) around outline + mulch top"""
    n = len(outline)
    for i in range(n):
        a, b = outline[i], outline[(i + 1) % n]
        dx, dz = b[0] - a[0], b[1] - a[1]; L = math.hypot(dx, dz)
        if L < 1e-3:
            continue
        ux, uz = dx / L, dz / L; nx, nz = -uz, ux   # left normal
        w = 0.08; ext = 0.04
        p = [(a[0] - ux * ext + nx * w, a[1] - uz * ext + nz * w), (b[0] + ux * ext + nx * w, b[1] + uz * ext + nz * w),
             (b[0] + ux * ext - nx * w, b[1] + uz * ext - nz * w), (a[0] - ux * ext - nx * w, a[1] - uz * ext - nz * w)]
        mb.box8([(q[0], 0.0, q[1]) for q in p] + [(q[0], y, q[1]) for q in p], GRANITE)
    mb.face([(q[0], y - 0.05, q[1]) for q in outline], MULCH)


def main():
    coll = bpy.data.collections.get('fix_path') or bpy.data.collections.new('fix_path')
    if coll.name not in bpy.context.scene.collection.children and not any(coll.name in c.children for c in bpy.data.collections):
        root = bpy.data.objects.get('b-core-blackman-auditorium')
        (root.users_collection[0] if root else bpy.context.scene.collection).children.link(coll)
    for ob in list(coll.objects):
        bpy.data.objects.remove(ob, do_unlink=True)

    def mat(name, base=None, rough=0.85, metal=0.0, vc=False):
        m = bpy.data.materials.get(name) or bpy.data.materials.new(name)
        m.use_nodes = True
        nt = m.node_tree; nt.nodes.clear()
        out = nt.nodes.new('ShaderNodeOutputMaterial'); bs = nt.nodes.new('ShaderNodeBsdfPrincipled')
        nt.links.new(bs.outputs[0], out.inputs[0])
        bs.inputs['Roughness'].default_value = rough; bs.inputs['Metallic'].default_value = metal
        if vc:
            ca = nt.nodes.new('ShaderNodeVertexColor'); ca.layer_name = 'Col'
            nt.links.new(ca.outputs[0], bs.inputs['Base Color'])
        else:
            bs.inputs['Base Color'].default_value = lin(base)
        return m

    M_VC = mat('fix_path-vc', vc=True, rough=0.88)
    M_ST = mat('fix_path-steel', base=BLACK, rough=0.45, metal=0.6)
    vc, st = MB(), MB()
    plan = {'walk': [], 'coll': [], 'ko': [], 'koTrees': [], 'pits': []}

    # ================================================================ 1. mural stair + raised terrace (north end)
    # just west of Ell Hall's SW corner (round 2: photo 9's tall right-hand wall is Ell's west end, 19.5 m); photo 9: ~9 risers, mural-painted risers, black iron rails both sides
    # and down the middle; brick terrace on top with a black railing on its west edge and on its south edge east of
    # the stair (bistro tables there), the terrace runs north toward Ell's west entrance / Krentzman.
    S = Frame((68.7, 16.8), (67.1 - 68.7, 13.4 - 16.8))   # mural stair = OSM footway 68.7,16.8 -> 67.1,13.4 (photo 9: right = Ell's west end)
    NR, RISE, RUN, HW = 9, 0.16, 0.33, 2.2
    TL0_ = 2.5                                         # stairwell 4a west edge (section 4a, TL0)
    TY = NR * RISE; S_TOP = (NR - 1) * RUN; S_END = 4.6; NRUN = 0.30; S_N = S_END + (NR - 1) * NRUN; TW0, TW1 = -3.0, 5.5
    # round 3: the terrace is only the stair's top landing (photo 9 tables); the Richards-Ell passage north of it is at
    # grade (photo 8), so a plain granite flight of 9 risers takes the landing back down to grade by z ~ 10.5
    for k in range(1, NR):
        S.box(vc, (k - 1) * RUN, k * RUN, -HW, HW, 0, k * RISE, GRANITE, {'top': CONC})
        # mural riser: stylised colour blocks on the riser face (1 cm proud)
        nseg = 11
        for q in range(nseg):
            t0 = -HW + 2 * HW * q / nseg; t1 = -HW + 2 * HW * (q + 1) / nseg
            col = MURAL[rnd.randrange(len(MURAL))]
            y0, y1 = (k - 1) * RISE + 0.01, k * RISE - 0.01
            vc.face([S.P((k - 1) * RUN - 0.012, t0, y0), S.P((k - 1) * RUN - 0.012, t1, y0),
                     S.P((k - 1) * RUN - 0.012, t1, y1), S.P((k - 1) * RUN - 0.012, t0, y1)][::-1], col)
    # last riser (k = NR) into the terrace edge
    for q in range(11):
        t0 = -HW + 2 * HW * q / 11; t1 = -HW + 2 * HW * (q + 1) / 11
        y0, y1 = (NR - 1) * RISE + 0.01, TY - 0.01
        vc.face([S.P(S_TOP - 0.012, t0, y0), S.P(S_TOP - 0.012, t1, y0), S.P(S_TOP - 0.012, t1, y1), S.P(S_TOP - 0.012, t0, y1)][::-1],
                MURAL[rnd.randrange(len(MURAL))])
    # landing block (its granite south face is the ring's retaining wall here; its top is grade, under the paving)
    S.box(vc, S_TOP, S_END, TW0, TW1, 0, TY - 0.01, GRANITE_D, {'top': BRICK})
    # (ring QA: the north flight back down to grade is gone - the landing IS grade now)
    plan['walk'].append({'kind': 'stair', 'poly': [S.xz(0, -HW), S.xz(S_TOP, -HW), S.xz(S_TOP, HW), S.xz(0, HW)],
                         'o': S.xz(0, 0), 'a': [S.a[0], S.a[1]], 'rise': RISE, 'run': RUN, 'top': TY})
    # ring edge between the stair and stairwell 4a (the edge west of the stair is site-ell-ring's)
    plan['coll'].append({'pts': [S.xz(S_TOP, HW), S.xz(S_TOP, TL0_)], 'y0': -0.2, 'y1': TY + 0.25})
    plan['ko'].append([S.xz(-0.5, TW0 - 0.3), S.xz(S_END + 0.3, TW0 - 0.3), S.xz(S_END + 0.3, -HW - 0.3), S.xz(S_N + 0.3, -HW - 0.3),
                       S.xz(S_N + 0.3, HW + 0.3), S.xz(S_END + 0.3, HW + 0.3), S.xz(S_END + 0.3, TW1 + 0.3), S.xz(-0.5, TW1 + 0.3)])

    # railings: black iron, square balusters at 0.13 m, top rail 0.95 m over the nosing line
    def rail_line(F, pts_st, h=0.95, bal=0.13, post=1.6):
        """pts_st = list of (s, t, yGround); rail follows yGround + h"""
        for i in range(len(pts_st) - 1):
            (s0, t0, g0), (s1, t1, g1) = pts_st[i], pts_st[i + 1]
            A = F.P(s0, t0, g0 + h); B = F.P(s1, t1, g1 + h)
            beam(st, A, B, 0.045, BLACK)
            beam(st, F.P(s0, t0, g0 + 0.12), F.P(s1, t1, g1 + 0.12), 0.03, BLACK)
            L = math.hypot(s1 - s0, t1 - t0); n = max(1, int(L / bal))
            for j in range(n + 1):
                f = j / n; s = s0 + (s1 - s0) * f; t = t0 + (t1 - t0) * f; g = g0 + (g1 - g0) * f
                w = 0.05 if j % max(1, int(post / bal)) == 0 else 0.018
                beam(st, F.P(s, t, g), F.P(s, t, g + h), w, BLACK)
    step_g = lambda s: min(TY, max(0.0, math.ceil(s / RUN) * RISE))
    for t in (-HW + 0.08, HW - 0.08):
        rail_line(S, [(-0.35, t, 0.0), (0.05, t, RISE), (S_TOP, t, TY), (S_TOP + 0.6, t, TY)])
    # centre handrail (single pipe on posts)
    beam(st, S.P(-0.2, 0, 0.95), S.P(0.1, 0, 0.95 + RISE), 0.045, BLACK)
    beam(st, S.P(0.1, 0, 0.95 + RISE), S.P(S_TOP, 0, TY + 0.95), 0.045, BLACK)
    for s, g in ((-0.2, 0.0), (S_TOP * 0.5, step_g(S_TOP * 0.5)), (S_TOP, TY)):
        beam(st, S.P(s, 0, g), S.P(s, 0, g + 0.95 + (RISE if s > 0 else 0)), 0.05, BLACK)
    # terrace edge railings: west edge, south edge east of the stair
    # ring edge east of the stair (over stairwell 4a up to Ell's wall); the landing's west / north / east rails and the
    # north flight are gone (grade now)
    rail_line(S, [(S_TOP + 0.08, HW + 0.1, TY), (S_TOP + 0.08, 5.0, TY)])
    plan['coll'].append({'pts': [S.xz(S_TOP + 0.08, HW + 0.1), S.xz(S_TOP + 0.08, 5.0)], 'y0': TY, 'y1': TY + 1.05})
    # bistro tables + chairs on the terrace (east part)
    for (s, t) in ((3.6, 3.15), (3.6, 4.85)):
        x, y, z = S.P(s, t, TY)
        beam(st, (x, TY, z), (x, TY + 0.72, z), 0.06, BLACK)
        for k in range(8):
            a0, a1 = 2 * math.pi * k / 8, 2 * math.pi * (k + 1) / 8
            st.face([(x, TY + 0.74, z), (x + 0.38 * math.cos(a1), TY + 0.74, z + 0.38 * math.sin(a1)), (x + 0.38 * math.cos(a0), TY + 0.74, z + 0.38 * math.sin(a0))], BLACK)
        for (ds, dt) in ((0.65, 0), (-0.65, 0)):
            c = Frame((x + S.a[0] * ds + S.c[0] * dt, z + S.a[1] * ds + S.c[1] * dt), S.a)
            c.box(st, -0.22, 0.22, -0.22, 0.22, TY + 0.42, TY + 0.46, BLACK)
            c.box(st, (0.2 if ds > 0 else -0.24), (0.24 if ds > 0 else -0.2), -0.22, 0.22, TY + 0.46, TY + 0.9, BLACK)
            for (a, b) in ((-0.2, -0.2), (0.2, 0.2), (-0.2, 0.2), (0.2, -0.2)):
                c.box(st, a - 0.015, a + 0.015, b - 0.015, b + 0.015, TY, TY + 0.42, BLACK)
        plan['coll'].append({'circle': [round(x, 2), round(z, 2), 0.45], 'y0': TY, 'y1': TY + 0.75})

    # ================================================================ 2. corridor beds, path keep-out, furniture
    # frame A along the corridor (OSM footway 72.1,24.2 -> 95.0,68.8); t > 0 toward Blackman (east), t < 0 Hayden.
    A = Frame((72.1, 24.2), (95.0 - 72.1, 68.8 - 24.2), flip=True)
    beds = {
        'W1': (3.6, 13.2, -6.6, -3.0),    # by Hayden's north-wing end (photo 10 left, bench in front)
        'W2': (16.0, 32.5, -10.5, -3.0),  # in front of Hayden's court (photo 1 left)
        'W3': (36.2, 40.6, -5.0, -2.9),   # small bed by e1, north of the steel stair
        'E1': (4.0, 14.5, 3.0, 6.4),      # photo 10 right: conifer + tree
        'E2': (17.5, 22.0, 3.0, 6.6),
        'E3': (31.0, 35.0, 3.0, 6.4),     # photo 1 right: tall conifer
        'E4': (40.0, 46.5, 2.8, 5.4),     # photo 1 right foreground: rhododendron bed beside the ramp
    }
    for nm, (s0, s1, t0, t1) in beds.items():
        ol = rrect(A, s0, s1, t0, t1, 1.1)
        bed(vc, ol)
        ko = [list(p) for p in ol]; plan['koTrees'].append(ko)
        # shrubs: rhododendron-like domes along the curb, groundcover inside
        area = (s1 - s0) * (t1 - t0); n = int(area / 3.2) + 2
        for k in range(n):
            s = rnd.uniform(s0 + 0.7, s1 - 0.7); t = rnd.uniform(t0 + 0.6, t1 - 0.6)
            x, _, z = A.P(s, t)
            big = rnd.random() < 0.45
            blob(vc, x, z, rnd.uniform(0.6, 1.0) if big else rnd.uniform(0.35, 0.6), rnd.uniform(0.9, 1.6) if big else rnd.uniform(0.35, 0.6),
                 RHODO[k % 2] if big else LEAF[k % len(LEAF)], y=0.12)
    # tall hemlocks (photo 1 centre-right, photo 10 right)
    for (s, t, H) in ((33.0, 4.8, 9.5), (9.5, 5.2, 8.0), (27.0, -5.5, 7.0)):
        x, _, z = A.P(s, t); conifer(vc, x, z, H, 1.9 if H > 8 else 1.5)
        plan['coll'].append({'circle': [round(x, 2), round(z, 2), 0.3], 'y0': 0, 'y1': 3})
    # (no keep-out over the main walk: greenery clamps every crown that overlaps an unflagged keep-out, and the walk
    #  is under a closed canopy in the photos)
    # ramp with stainless pipe rails toward Curry's west entrance (photo 1 right; OSM branch 94.7,55.3 -> 101.7,60.7)
    R = Frame((93.6, 56.4), (101.4 - 93.6, 61.4 - 56.4))
    RL = math.hypot(101.4 - 93.6, 61.4 - 56.4)
    R.box(vc, 0, RL, -0.8, 0.8, 0, 0.03, CONC)
    for t in (-0.8, 0.8):
        for y in (0.45, 0.88):
            beam(vc, R.P(0, t, y), R.P(RL, t, y), 0.045, '#b4b8bc')
        for k in range(int(RL / 1.5) + 1):
            s_ = min(RL, k * 1.5)
            beam(vc, R.P(s_, t, 0), R.P(s_, t, 0.9), 0.05, '#b4b8bc')
        plan['coll'].append({'pts': [R.xz(0, t), R.xz(RL, t)], 'y0': 0, 'y1': 0.9})

    # bench (photo 10: wood slats, black cast ends) on the path edge in front of W1, facing the path
    def bench(x, z, f):
        """park bench at (x,z), sitter facing unit direction f"""
        B = Frame((x, z), f)
        for t in (-0.8, 0.8):
            B.box(st, -0.25, 0.25, t - 0.05, t + 0.05, 0, 0.45, BLACK); B.box(st, -0.32, -0.26, t - 0.05, t + 0.05, 0.45, 0.85, BLACK)
        for k in range(4):
            B.box(vc, -0.25 + k * 0.12, -0.25 + k * 0.12 + 0.09, -0.95, 0.95, 0.42, 0.46, WOOD)
        for k in range(3):
            B.box(vc, -0.3, -0.27, -0.95, 0.95, 0.52 + k * 0.11, 0.6 + k * 0.11, WOOD)
        plan['coll'].append({'circle': [round(x, 2), round(z, 2), 0.5], 'y0': 0, 'y1': 0.5})
    bx, _, bz = A.P(8.4, -2.75)
    bench(bx, bz, (A.c[0], A.c[1]))   # west edge of the walk in front of W1, facing the path (east)
    # round black picnic tables with 4 attached seats in Hayden's court (photo 10 left behind)
    # BPDA check 2026-12-21: t +3.5 (was -14.0/-15.5/-14.0): the west half of the court is the BPDA infill block (hayden-hall)
    for (s, t) in ((19.5, -10.5), (24.0, -12.0), (28.5, -10.5)):
        x, _, z = A.P(s, t)
        beam(st, (x, 0, z), (x, 0.72, z), 0.08, BLACK)
        for k in range(10):
            a0, a1 = 2 * math.pi * k / 10, 2 * math.pi * (k + 1) / 10
            st.face([(x, 0.75, z), (x + 0.6 * math.cos(a1), 0.75, z + 0.6 * math.sin(a1)), (x + 0.6 * math.cos(a0), 0.75, z + 0.6 * math.sin(a0))], BLACK)
        for k in range(4):
            a = math.pi / 4 + k * math.pi / 2; sx, sz = x + math.cos(a) * 0.95, z + math.sin(a) * 0.95
            beam(st, (x, 0.3, z), (sx, 0.3, sz), 0.04, BLACK)
            beam(st, (sx, 0.0, sz), (sx, 0.45, sz), 0.05, BLACK)
            for j in range(6):
                b0, b1 = 2 * math.pi * j / 6, 2 * math.pi * (j + 1) / 6
                st.face([(sx, 0.46, sz), (sx + 0.2 * math.cos(b1), 0.46, sz + 0.2 * math.sin(b1)), (sx + 0.2 * math.cos(b0), 0.46, sz + 0.2 * math.sin(b0))], BLACK)
        plan['coll'].append({'circle': [round(x, 2), round(z, 2), 1.15], 'y0': 0, 'y1': 0.75})
    # bollard lights along the walk (photo 1 / photo 10: black cylinders in the beds)
    for (s, t) in ((5.0, -3.4), (14.0, 3.4), (20.0, -3.4), (30.0, 3.4), (37.0, -3.3), (41.0, 3.2)):
        x, _, z = A.P(s, t)
        for k in range(8):
            a0, a1 = 2 * math.pi * k / 8, 2 * math.pi * (k + 1) / 8
            st.face([(x + 0.1 * math.cos(a0), 0, z + 0.1 * math.sin(a0)), (x + 0.1 * math.cos(a1), 0, z + 0.1 * math.sin(a1)),
                     (x + 0.1 * math.cos(a1), 0.9, z + 0.1 * math.sin(a1)), (x + 0.1 * math.cos(a0), 0.9, z + 0.1 * math.sin(a0))], BLACK)
        st.face([(x + 0.1 * math.cos(2 * math.pi * k / 8), 0.9, z + 0.1 * math.sin(2 * math.pi * k / 8)) for k in range(8)][::-1], BLACK)

    # ================================================================ 3. external steel stairs (rainbow treads)
    def steel_stair(W, s_land0, s_land1, land_y, s_bot, out0, out1, door=True, colours=RAINBOW):
        """stair against a wall frame W (s along wall, t outward): landing [s_land0,s_land1] x [out0,out1] at land_y;
        a straight flight from the landing toward s_bot (descending), treads coloured in sequence."""
        sgn = 1 if s_bot > s_land1 else -1
        s_start = s_land1 if sgn > 0 else s_land0
        # repair r7 (owner 2026-12-26: risers 0.15-0.17): at least land_y / 0.17 risers in the same footprint (was round(/0.175))
        n = max(2, math.ceil(land_y / 0.17 - 1e-6)); rise = land_y / n; run = abs(s_bot - s_start) / (n - 1)
        # landing: open steel grating (bearing bars with gaps) in a thin channel frame on two slender posts
        nb = int((s_land1 - s_land0) / 0.075)
        for q in range(nb + 1):
            sq = s_land0 + (s_land1 - s_land0) * q / nb
            W.box(st, sq - 0.012, sq + 0.012, out0 + 0.03, out1 - 0.03, land_y - 0.05, land_y, BLACK)
        for t in (out0 + 0.3, (out0 + out1) / 2, out1 - 0.3):
            W.box(st, s_land0, s_land1, t - 0.01, t + 0.01, land_y - 0.045, land_y - 0.025, BLACK)
        for (a, b, c, d) in ((s_land0, s_land1, out1 - 0.03, out1), (s_land0, s_land0 + 0.03, out0, out1), (s_land1 - 0.03, s_land1, out0, out1)):
            W.box(st, a, b, c, d, land_y - 0.16, land_y + 0.01, BLACK)       # 160 mm channel fascia, 30 mm thick
        for (s_, t) in ((s_land0 + 0.05, out1 - 0.05), (s_land1 - 0.05, out1 - 0.05)):
            W.box(st, s_ - 0.04, s_ + 0.04, t - 0.04, t + 0.04, 0, land_y - 0.16, BLACK)
        beam(st, W.P(s_land0 + 0.05, out1 - 0.05, 0.3), W.P(s_land1 - 0.05, out1 - 0.05, land_y - 0.2), 0.03, BLACK)   # diagonal brace
        for j in range(1, n):
            sA = s_start + sgn * (j - 1) * run; sB = sA + sgn * run
            y = land_y - j * rise
            col = colours[(n - j) % len(colours)]
            W.box(vc, min(sA, sB), max(sA, sB), out0 + 0.06, out1 - 0.06, y - 0.04, y, col, {'bottom': BLACK, 0: BLACK, 2: BLACK})  # tread
            W.box(vc, sA - 0.012, sA + 0.012, out0 + 0.06, out1 - 0.06, y, y + rise - 0.04, col)  # riser
        # stringers (both sides) and railings
        sEnd = s_start + sgn * (n - 1) * run
        for t in (out0 + 0.03, out1 - 0.03):
            beam(st, W.P(s_start, t, land_y - 0.1), W.P(sEnd, t, 0.0), 0.08, BLACK)
        rail_line(W, [(s_land0 if sgn > 0 else s_land1, out1 - 0.03, land_y), (s_start, out1 - 0.03, land_y), (sEnd, out1 - 0.03, 0.0)], h=0.95, bal=0.12)
        rail_line(W, [(s_land0 if sgn > 0 else s_land1, out0 + 0.03, land_y), (s_land0 if sgn > 0 else s_land1, out1 - 0.03, land_y)], h=0.95, bal=0.12)
        if door:   # glazed steel double door + transom on the wall at the landing (photo 2)
            sm = (s_land0 + s_land1) / 2
            W.box(vc, sm - 0.85, sm + 0.85, -0.02, 0.02, land_y, land_y + 2.75, '#9fb0bd')            # glass
            for (a, b) in ((-0.9, -0.82), (-0.04, 0.04), (0.82, 0.9)):
                W.box(st, sm + a, sm + b, -0.02, 0.06, land_y, land_y + 2.8, BLACK)
            for y_ in (land_y, land_y + 1.05, land_y + 2.2, land_y + 2.72):
                W.box(st, sm - 0.9, sm + 0.9, -0.02, 0.06, y_, y_ + 0.08, BLACK)
        flight = [W.xz(s_start, out0), W.xz(sEnd, out0), W.xz(sEnd, out1), W.xz(s_start, out1)]
        plan['walk'].append({'kind': 'stair', 'poly': flight, 'o': W.xz(sEnd, 0), 'a': [W.a[0] * -sgn, W.a[1] * -sgn],
                             'rise': rise, 'run': run, 'top': land_y, 'n': n, 'base': True})
        plan['walk'].append({'kind': 'flat', 'poly': [W.xz(s_land0, out0), W.xz(s_land1, out0), W.xz(s_land1, out1), W.xz(s_land0, out1)], 'y': land_y})
        plan['coll'].append({'pts': [W.xz(sEnd, out1 + 0.03), W.xz(s_start, out1 + 0.03), W.xz(s_land0 if sgn > 0 else s_land1, out1 + 0.03),
                                     W.xz(s_land0 if sgn > 0 else s_land1, out0)], 'y0': 0.0, 'y1': land_y + 1.0, 'rail': True})
        plan['ko'].append([W.xz(min(s_land0, sEnd) - 0.3, -0.1), W.xz(max(s_land1, sEnd) + 0.3, -0.1), W.xz(max(s_land1, sEnd) + 0.3, out1 + 0.3), W.xz(min(s_land0, sEnd) - 0.3, out1 + 0.3)])

    # 3a. Hayden e1 (south-wing end, ENE face): landing + door at the main floor (2.3 m), flight down toward the north
    #     (photo 2 left = black balcony stair seen from the south; photo 1 left = its rainbow risers seen from the north)
    e1a, e1b = (91.7, 74.7), (82.0, 57.6)
    He = Frame(e1a, (e1b[0] - e1a[0], e1b[1] - e1a[1]))      # s from the SE corner northward, t outward (ENE)
    assert He.c[0] > 0
    steel_stair(He, 1.6, 4.1, 2.3, 8.6, 0.0, 1.5)
    # 3b. Blackman west face, north end (photo 9 right, photo 10 ahead-right): landing at the wing's upper floor
    #     door (~2.4 m) at the south end, flight down toward the north (Ell)
    Bf = Frame(BW_NW, (BW_SW[0] - BW_NW[0], BW_SW[1] - BW_NW[1]))   # s southward along the wall, t outward (WSW)
    assert Bf.c[0] < 0
    steel_stair(Bf, 11.2, 12.8, 2.4, 6.4, 0.0, 1.2)
    # 3c. Blackman west face (photo 1 right, next to the window-art panels): short black stair (6 risers) to a side door
    steel_stair(Bf, 21.0, 22.4, 1.05, 24.3, 0.0, 1.2, colours=[BLACK])
    # window-art panels above it (stylised impression: framed colour squares)
    for k, (s, y, w, h, col) in enumerate([(21.4, 3.9, 0.9, 0.7, '#d9c6a0'), (22.4, 4.1, 0.6, 0.6, '#c85a3a'), (23.1, 3.8, 0.7, 0.9, '#6d8fb0'),
                                            (21.8, 4.75, 0.6, 0.45, '#e0b24a'), (22.8, 4.8, 0.8, 0.5, '#8fa86a'), (21.2, 3.2, 0.5, 0.5, '#b04a6a')]):
        Bf.box(vc, s - w / 2 - 0.04, s + w / 2 + 0.04, -0.01, 0.03, y - h / 2 - 0.04, y + h / 2 + 0.04, '#e8e6e0')
        Bf.box(vc, s - w / 2, s + w / 2, 0.03, 0.04, y - h / 2, y + h / 2, col)

    # ================================================================ 4. sunken stairwells (owner, 2026-12-20)
    # photo 9: both doors flanking the mural stair are reached by stairs going DOWN from the corridor: right = a
    # basement door under the terrace's south face next to Ell's west wall (stair along Ell's wall, descending north,
    # landing in front of the door + a basement window), left = the Richards-Hayden link's door (perpendicular stair).
    pvc, pst = MB(), MB()
    BLK_RAIL = BLACK
    PCONC = '#aeaaa2'; PFLOOR = '#9b6656'; PGRAN = '#b0aea8'

    def stair_boxes(F, s_top, s_dir, t0, t1, n_tread, rise, run, depth):
        """treads descending from s_top in direction s_dir (+1/-1) between t0..t1 (frame F)"""
        for j in range(1, n_tread + 1):
            sa = s_top + s_dir * (j - 1) * run; sb = s_top + s_dir * j * run
            F.box(pvc, min(sa, sb), max(sa, sb), t0, t1, -depth, -j * rise, PGRAN, {'top': CONC})
            # nosing line
            sn = sa + s_dir * 0.04
            F.box(pvc, min(sa, sn), max(sa, sn), t0, t1, -j * rise, -j * rise + 0.004, '#7d7b76')

    def add_pit(F, outline_st, depth, walk, rails, rail_col, entry=(), cope_edges=(), pieces=None, wcol=PCONC):
        ol = [F.xz(s_, t_) for (s_, t_) in outline_st]
        PL.walls(pvc, ol, depth, wcol, pieces=pieces)
        PL.floor(pvc, ol, depth, PFLOOR)
        PL.coping(pvc, ol, cope_edges, PGRAN)
        n = len(ol)
        for i in range(n):        # wall colliders (inside the pit only)
            if i in entry:
                continue
            plan['coll'].append({'pts': [ol[i], ol[(i + 1) % n]], 'y0': round(-depth - 0.2, 2), 'y1': 0.25})
        for r in rails:           # railings at grade on the coping
            pts = [F.P(s_, t_, PL.COPE) for (s_, t_) in r]
            PL.pipe_rail(beam, pst, pts, rail_col, h=0.95, mid=0, bal=0.13, post=1.4)
            plan['coll'].append({'pts': [F.xz(s_, t_) for (s_, t_) in r], 'y0': 0.0, 'y1': 1.0})
        plan['pits'].append({'mask': ol, 'walk': walk})
        plan['ko'].append(ol)
        return ol

    # ---- 4a. right: Ell west wall / terrace south face (frame S: s up the mural stair, t east)
    DR, NRR, RUNR = 1.05, 6, 0.30; RSR = DR / NRR
    SA = -1.9; SL = SA + (NRR - 1) * RUNR          # stair top edge, landing start
    TE = 5.12                                       # just inside Ell's west wall (t = 5.16..5.19 here)
    TS0 = 3.75; TL0 = 2.5
    outline = [(SA, TS0), (SA, TE), (S_TOP, TE), (S_TOP, TL0), (SL, TL0), (SL, TS0)]
    stair_boxes(S, SA, +1, TS0, TE, NRR - 1, RSR, RUNR, DR)
    walk = [{'kind': 'pitstair', 'poly': [S.xz(s_, t_) for (s_, t_) in outline], 'o': S.xz(SA, 0), 'a': [S.a[0], S.a[1]],
             'rise': round(RSR, 4), 'run': RUNR, 'depth': DR}]
    add_pit(S, outline, DR, walk,
            rails=[[(S_TOP - 0.05, TL0 - 0.12), (SL - 0.12, TL0 - 0.12), (SL - 0.12, TS0 - 0.12), (SA - 0.1, TS0 - 0.12)]],
            rail_col=BLK_RAIL, cope_edges=(0, 3, 4, 5), entry=(0,))
    # basement double door under the terrace edge (black frames, dark glass) + steel lintel
    dm0, dm1 = 2.8, 4.4
    S.box(pvc, S_TOP - 0.03, S_TOP - 0.01, dm0, dm1, -DR, 1.0, '#2c3238')
    for (a_, b_) in ((dm0 - 0.06, dm0 + 0.02), ((dm0 + dm1) / 2 - 0.04, (dm0 + dm1) / 2 + 0.04), (dm1 - 0.02, dm1 + 0.06)):
        S.box(pst, S_TOP - 0.07, S_TOP, a_, b_, -DR, 1.02, BLACK)
    for y_ in (-DR, 0.0, 0.95):
        S.box(pst, S_TOP - 0.07, S_TOP, dm0 - 0.06, dm1 + 0.06, y_, y_ + 0.07, BLACK)
    S.box(pst, S_TOP - 0.06, S_TOP, TL0, TE, 1.12, 1.27, BLACK)                       # lintel band under the coping
    # basement window in Ell's west wall above the landing (photo 9: lit, two mullions)
    wx0, wx1 = -0.1, 1.9
    S.box(pvc, wx0, wx1, TE - 0.02, TE + 0.02, -0.55, 0.9, '#d6c7a6')
    for (a_, b_) in ((wx0 - 0.07, wx0), (wx1, wx1 + 0.07), ((wx0 + wx1) / 2 - 0.04, (wx0 + wx1) / 2 + 0.04)):
        S.box(pvc, a_, b_, TE - 0.05, TE + 0.03, -0.62, 0.97, '#8e9297')
    for y_ in (-0.62, 0.17, 0.9):
        S.box(pvc, wx0 - 0.07, wx1 + 0.07, TE - 0.05, TE + 0.03, y_, y_ + 0.07, '#8e9297')
    # wall-mounted handrail on Ell's side down the stair
    hr = [S.P(SA + 0.12, TE - 0.1, 0.9 - RSR * 0.6), S.P(SA + 0.15, TE - 0.1, 0.9 - RSR), S.P(SL, TE - 0.1, 0.9 - DR + RSR), S.P(SL + 0.4, TE - 0.1, 0.9 - DR)]
    for i in range(len(hr) - 1):
        beam(pst, hr[i], hr[i + 1], 0.045, BLACK)
    for f in (0.1, 0.5, 0.9):
        q = tuple(hr[1][k] + (hr[2][k] - hr[1][k]) * f for k in range(3))
        beam(pst, q, (q[0] + S.c[0] * 0.08, q[1], q[2] + S.c[1] * 0.08), 0.03, BLACK)

    # ---- 4b. left: Richards-Hayden link door (link east face, OSM w694291733 edge (59.9,17.4)->(62.3,22.7))
    Lf = Frame((59.9, 17.4), (62.3 - 59.9, 22.7 - 17.4), flip=True)   # s along the face toward Hayden, t outward (ENE)
    assert Lf.c[0] > 0
    DL, NRL, RUNL = 0.85, 5, 0.30; RSL = DL / NRL
    U0, U1, VT = 2.75, 5.25, 0.0 + (NRL - 1) * RUNL + 1.3
    outline = [(U0, 0.0), (U1, 0.0), (U1, VT), (U0, VT)]
    for j in range(1, NRL):        # treads descending from the top edge (t = VT) toward the door (t = 0)
        Lf.box(pvc, U0, U1, VT - j * RUNL, VT - (j - 1) * RUNL, -DL, -j * RSL, PGRAN, {'top': CONC})
        Lf.box(pvc, U0, U1, VT - (j - 1) * RUNL - 0.04, VT - (j - 1) * RUNL, -j * RSL, -j * RSL + 0.004, '#7d7b76')
    walk = [{'kind': 'pitstair', 'poly': [Lf.xz(s_, t_) for (s_, t_) in outline], 'o': Lf.xz(0, VT), 'a': [-Lf.c[0], -Lf.c[1]],
             'rise': round(RSL, 4), 'run': RUNL, 'depth': DL}]
    add_pit(Lf, outline, DL, walk,
            rails=[[(U0 - 0.12, 0.05), (U0 - 0.12, VT + 0.1)], [(U1 + 0.12, 0.05), (U1 + 0.12, VT + 0.1)]],
            rail_col=BLK_RAIL, cope_edges=(1, 2, 3), entry=(2,), pieces={0: [(0.0, 0.1), (0.9, 1.0)]}, wcol='#b7b2a8')
    # the link's door, moved down to the pit floor: dark-framed glazed double door 2.0 x 2.3 + sidelight frame
    dc = (U0 + U1) / 2
    Lf.box(pvc, dc - 1.0, dc + 1.0, 0.0, 0.03, -DL, -DL + 2.3, '#3a4149')
    for a_ in (-1.05, -0.04, 0.97):
        Lf.box(pst, dc + a_, dc + a_ + 0.08, 0.0, 0.07, -DL, -DL + 2.35, BLACK)
    for y_ in (-DL, -DL + 1.0, -DL + 2.3):
        Lf.box(pst, dc - 1.05, dc + 1.05, 0.0, 0.07, y_, y_ + 0.07, BLACK)
    for a_ in (-0.25, 0.17):       # pull handles
        Lf.box(pst, dc + a_, dc + a_ + 0.03, 0.07, 0.11, -DL + 0.8, -DL + 1.4, '#9a9ea3')
    Lf.box(pvc, dc - 1.3, dc + 1.3, -0.02, 0.05, -DL + 2.38, -DL + 2.55, '#c9c4b8')   # stone head over the door

    o1 = pvc.build('pit_path_vc', M_VC, coll); PL.tag_pit(o1)
    o2 = pst.build('pit_path_steel', M_ST, coll); PL.tag_pit(o2)

    # ---------------------------------------------------------------- write meshes + plan
    vc.build('fix_path_site_vc', M_VC, coll)
    st.build('fix_path_steel', M_ST, coll)
    ring_shift(plan)
    with open(PLAN, 'w') as f:
        json.dump(plan, f, separators=(',', ':'))
    bpy.ops.wm.save_mainfile()
    print('fix_path: wrote', PLAN, 'faces vc', len(vc.f), 'steel', len(st.f))


def ring_shift(plan):
    """move the plan RING_Y down (ring QA): walk entries get y0 (JS adds it and registers them as pits when below
    grade), colliders move, pit walk entries get base"""
    for w in plan.get('walk', []):
        w['y0'] = RING_Y
        w.pop('base', None)
    for c in plan.get('coll', []):
        c['y0'] = round(c['y0'] + RING_Y, 3); c['y1'] = round(c['y1'] + RING_Y, 3)
    for p in plan.get('pits', []):
        for w in p['walk']:
            w['base'] = RING_Y


# Blackman west face corners, as in blackman-auditorium.js (NW snapped onto Ell's south face line)
def _snap(p):
    E, Wp = (117.8, -1.2), (76.6, 21.1)
    tx, tz = Wp[0] - E[0], Wp[1] - E[1]; L2 = tx * tx + tz * tz
    t = ((p[0] - E[0]) * tx + (p[1] - E[1]) * tz) / L2
    return (E[0] + tx * t, E[1] + tz * t)


BW_NW, BW_SW = _snap((79.4, 19.6)), (102.3, 61.8)
if __name__ == '__main__':
    main()
