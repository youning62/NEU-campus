"""Northeastern EXP (Payette, 2023): every exterior facade as modelled geometry (facade campaign, 2026-12-23).
Headless, re-runnable, idempotent:
  blender -b assets/blender/columbus/exp.blend --python research/buildings/exp/facades.py
  blender -b assets/blender/columbus/exp.blend --python tools/blender/blend2glb.py -- assets/glb/columbus/exp.glb
Deletes every object in the file and rebuilds the building from the plan below (same plan, heights and
site interface as src/world/b/columbus/exp.js, which keeps colliders and the label). No textures at all:
the old canvas-painted curtain wall (mullions, spandrels, lit panes drawn on a bitmap) is replaced by real
glass panes, mullions, slab-edge spandrels, blades, columns, door frames. Measurements + sources: spec.md.

Game coords (x east, z south, y up) are converted to Blender (X east, Y north, Z up) in V()."""
import bpy, bmesh, math, random, json
from mathutils import Vector

# ------------------------------------------------------------------ plan (game coords, metres) — from exp.js
P = {
    'N': (126.53, 257.41, 6), 'NN': (158.0, 286.8, 0.8), 'EN': (160.0, 285.1, 1.0), 'E': (170.43, 305.61, 7),
    'NC': (137.7, 331.4, 1.2), 'NB': (136.8, 330.1, 0.6), 'NI': (132.5, 333.7, 0.6), 'SN': (136.24, 339.23, 2.5),
    'S': (118.32, 352.0, 6), 'W': (91.43, 311.36, 6.5), 'NW': (107.4, 281.2, 14),
    'X1': (133.2, 263.64, 0), 'TL1': (134.0, 291.0, 4), 'TL2': (119.0, 313.5, 4),
    'LE1': (146.0, 299.5, 9), 'LE2': (134.0, 308.5, 6), 'LE3': (129.0, 313.5, 3),
}
RING = {
    'F': ['N', 'NN', 'EN', 'E', 'NC', 'NB', 'NI', 'SN', 'S', 'W', 'NW'],
    'S1': ['N', 'NN', 'LE1', 'LE2', 'LE3', 'NB', 'NI', 'SN', 'S', 'W', 'NW'],
    'T': ['N', 'X1', 'TL1', 'TL2', 'NI', 'SN', 'S', 'W', 'NW'],
    'L': ['X1', 'NN', 'LE1', 'LE2', 'LE3', 'NB', 'NI', 'TL2', 'TL1'],
    'E': ['NN', 'EN', 'E', 'NC', 'NB', 'LE3', 'LE2', 'LE1'],
}
G, FL = 5.0, 4.5                     # ground storey, typical floor (BPDA LOD-3 slabs 5.0, 9.5, 14, 18.5, ...)
HE, HL, HT = 34.0, 38.5, 52.0        # east wing / L band / tower roofs (BPDA)
FIN_D, FIN_T, PITCH = 0.55, 0.10, 0.75   # blade depth (glass line -> nose), thickness, pitch (6 per floor)
MOD = 1.5                            # curtain-wall mullion module
MUL_W, MUL_D = 0.07, 0.16            # curtain mullion face width, projection from the glass
SPAN_LO, SPAN_HI = 0.55, 0.35        # opaque slab-edge spandrel: below / above each floor line
GROUND_IN = 1.8                      # ground glazing behind the blade line
GM = 1.5                             # ground glazing mullion module
G_TRANSOM = 3.3                      # ground glazing transom height
COL_R, COL_STEP = 0.22, 8.5          # ground-floor round columns
SLOT = (134.4, 333.2)                # bright blue glass slot in the Columbus Ave notch
H_UP, Y2 = 4.55, G + 4.5 - 0.06      # ISEC upper plaza terrace level (site-isec-exp), level-2 soffit
REC = 4.0                            # terrace-level glazing recess
TERRACE_A, TERRACE_B = (123.6, 261.2), (162.72, 290.45)
ZONE_C = G + 2 * FL                 # 14.0 m: floor 4 and up = zone C (detail by height, FACADE_CLOUD_BRIEF.md)
BLADE_TOP_MAX = 8.0                  # blade top faces only below this (terrace eye level 4.55 + 1.68 m)
DOORS = [((155.5, 318.5), 6.4, False), ((141.5, 271.5), 6.4, True), ((108.5, 280.5), 4.8, False)]


def V(x, y, z):
    return Vector((x, -z, y))


def dist(a, b):
    return math.hypot(a[0] - b[0], a[1] - b[1])


# ------------------------------------------------------------------ polygon helpers (ported from exp.js)
def point_in_poly(q, p):
    x, z = q; c = False; n = len(p)
    for i in range(n):
        a, b = p[i], p[(i + 1) % n]
        if (a[1] > z) != (b[1] > z) and x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]:
            c = not c
    return c


def orient_out(p):
    a, b = p[0], p[1]; L = dist(a, b)
    m = ((a[0] + b[0]) / 2 + (b[1] - a[1]) / L * 0.05, (a[1] + b[1]) / 2 - (b[0] - a[0]) / L * 0.05)
    return p[::-1] if point_in_poly(m, p) else p


def fillet(names):
    pts = [P[n] for n in names]; out = []; n = len(pts)
    for i in range(n):
        A, B, C = pts[i - 1], pts[i], pts[(i + 1) % n]
        r = B[2]
        if not r:
            out.append((B[0], B[1])); continue
        ax, az = A[0] - B[0], A[1] - B[1]; la = math.hypot(ax, az)
        cx, cz = C[0] - B[0], C[1] - B[1]; lc = math.hypot(cx, cz)
        u1, u2 = (ax / la, az / la), (cx / lc, cz / lc)
        th = math.acos(max(-1, min(1, u1[0] * u2[0] + u1[1] * u2[1]))) / 2
        if th > 1.52:
            out.append((B[0], B[1])); continue
        t = r / math.tan(th); tmax = 0.48 * min(la, lc)
        if t > tmax:
            t = tmax; r = t * math.tan(th)
        p1 = (B[0] + u1[0] * t, B[1] + u1[1] * t); p2 = (B[0] + u2[0] * t, B[1] + u2[1] * t)
        bx, bz = u1[0] + u2[0], u1[1] + u2[1]; bl = math.hypot(bx, bz); bx /= bl; bz /= bl
        d = r / math.sin(th); c = (B[0] + bx * d, B[1] + bz * d)
        a1 = math.atan2(p1[1] - c[1], p1[0] - c[0]); a2 = math.atan2(p2[1] - c[1], p2[0] - c[0])
        da = a2 - a1
        while da > math.pi: da -= 2 * math.pi
        while da < -math.pi: da += 2 * math.pi
        seg = max(2, math.ceil(abs(da) * r / 1.1))
        for k in range(seg + 1):
            a = a1 + da * k / seg
            out.append((c[0] + math.cos(a) * r, c[1] + math.sin(a) * r))
    return orient_out(out)


def vnormals(p):
    n = len(p); out = []
    for i in range(n):
        a, b, c = p[i - 1], p[i], p[(i + 1) % n]
        l1 = dist(a, b) or 1; l2 = dist(b, c) or 1
        n1 = ((b[1] - a[1]) / l1, -(b[0] - a[0]) / l1); n2 = ((c[1] - b[1]) / l2, -(c[0] - b[0]) / l2)
        mx, mz = n1[0] + n2[0], n1[1] + n2[1]; ml = math.hypot(mx, mz) or 1; mx /= ml; mz /= ml
        k = 1 / max(0.35, mx * n1[0] + mz * n1[1])
        out.append((mx, mz, k))
    return out


def offset(p, d):
    N = vnormals(p)
    return [(q[0] + N[i][0] * N[i][2] * d, q[1] + N[i][1] * N[i][2] * d) for i, q in enumerate(p)]


def edge_n(a, b):
    L = dist(a, b) or 1
    return ((b[1] - a[1]) / L, -(b[0] - a[0]) / L)


def densify(p, step, closed=True):
    out = []; m = len(p) if closed else len(p) - 1
    for i in range(m):
        a, b = p[i], p[(i + 1) % len(p)]; k = max(1, math.ceil(dist(a, b) / step))
        for j in range(k):
            out.append((a[0] + (b[0] - a[0]) * j / k, a[1] + (b[1] - a[1]) * j / k))
    if not closed:
        out.append(p[-1])
    return out


def walk(p, step, start=0.0, filt=None):
    """points every `step` m of arc length along closed outline p: (x, z, tx, tz, edge index)."""
    out = []; acc = start
    for i in range(len(p)):
        a, b = p[i], p[(i + 1) % len(p)]; L = dist(a, b)
        if L < 1e-6:
            continue
        s = (step - acc) % step if acc else 0.0
        while s < L:
            t = s / L; x, z = a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t
            if not filt or filt(i, (x, z)):
                out.append((x, z, (b[0] - a[0]) / L, (b[1] - a[1]) / L, i))
            s += step
        acc = (acc + L) % step
    return out


# ------------------------------------------------------------------ mesh accumulator (one object per material)
class Acc:
    def __init__(self):
        self.d = {}

    def _m(self, mat):
        return self.d.setdefault(mat, ([], []))

    def poly(self, mat, pts, want=None):
        """pts in game coords (x, y, z); want = desired outward normal in game coords (flip if opposite)."""
        vs = [V(*q) for q in pts]
        if want is not None and len(vs) >= 3:
            n = (vs[1] - vs[0]).cross(vs[2] - vs[0])
            if n.length < 1e-12 and len(vs) > 3:
                n = (vs[2] - vs[0]).cross(vs[3] - vs[0])
            if n.dot(V(*want)) < 0:
                vs = vs[::-1]
        verts, faces = self._m(mat); b = len(verts)
        verts.extend(vs); faces.append(list(range(b, b + len(vs))))

    def quad_v(self, mat, a, b, y0, y1, out=True):
        """vertical quad on segment a-b (2D game), normal = outward edge normal (or inward if not out)."""
        n = edge_n(a, b); s = 1 if out else -1
        self.poly(mat, [(a[0], y0, a[1]), (b[0], y0, b[1]), (b[0], y1, b[1]), (a[0], y1, a[1])], (n[0] * s, 0, n[1] * s))

    def ring(self, mat, p, y0, y1, filt=None, out=True, closed=True):
        m = len(p) if closed else len(p) - 1
        for i in range(m):
            a, b = p[i], p[(i + 1) % len(p)]
            if dist(a, b) < 1e-4 or (filt and not filt(i, a, b)):
                continue
            self.quad_v(mat, a, b, y0, y1, out)

    def band(self, mat, A, B, y, keep=None, down=False):
        """horizontal strip between rings A and B (same count) at height y."""
        for i in range(len(A)):
            if keep and not keep(i):
                continue
            j = (i + 1) % len(A)
            self.poly(mat, [(A[i][0], y, A[i][1]), (A[j][0], y, A[j][1]), (B[j][0], y, B[j][1]), (B[i][0], y, B[i][1])],
                      (0, -1 if down else 1, 0))

    def flat(self, mat, p, y, down=False):
        self.poly(mat, [(q[0], y, q[1]) for q in p], (0, -1 if down else 1, 0))

    def box(self, mat, w, h, d, x, y, z, rot=0.0, faces='all'):
        """kit-style box: w along local x, d along local z, base at y, rotated rot about y (three.js sense)."""
        c, s = math.cos(rot), math.sin(rot)
        def P_(u, v, hh):
            return (x + u * c + v * s, y + hh, z - u * s + v * c)
        hw, hd = w / 2, d / 2
        corners = [(-hw, -hd), (hw, -hd), (hw, hd), (-hw, hd)]
        for k in range(4):
            (u0, v0), (u1, v1) = corners[k], corners[(k + 1) % 4]
            mu, mv = (u0 + u1) / 2, (v0 + v1) / 2
            nl = math.hypot(mu, mv); nu, nv = mu / nl, mv / nl
            want = (nu * c + nv * s, 0, -nu * s + nv * c)
            self.poly(mat, [P_(u0, v0, 0), P_(u1, v1, 0), P_(u1, v1, h), P_(u0, v0, h)], want)
        self.poly(mat, [P_(u, v, h) for u, v in corners], (0, 1, 0))
        if faces == 'all':
            self.poly(mat, [P_(u, v, 0) for u, v in corners], (0, -1, 0))

    def cyl(self, mat, rt, rb, h, x, y, z, seg, cap=True):
        for k in range(seg):
            a0, a1 = 2 * math.pi * k / seg, 2 * math.pi * (k + 1) / seg; am = (a0 + a1) / 2
            self.poly(mat, [(x + math.cos(a0) * rb, y, z + math.sin(a0) * rb), (x + math.cos(a1) * rb, y, z + math.sin(a1) * rb),
                            (x + math.cos(a1) * rt, y + h, z + math.sin(a1) * rt), (x + math.cos(a0) * rt, y + h, z + math.sin(a0) * rt)],
                      (math.cos(am), 0, math.sin(am)))
        if cap and rt > 0.01:
            self.poly(mat, [(x + math.cos(2 * math.pi * k / seg) * rt, y + h, z + math.sin(2 * math.pi * k / seg) * rt) for k in range(seg)], (0, 1, 0))

    def build(self):
        objs = []
        for mat, (verts, faces) in self.d.items():
            me = bpy.data.meshes.new('exp_' + mat)
            me.from_pydata([tuple(v) for v in verts], [], faces)
            me.validate(); me.update()
            bm = bmesh.new(); bm.from_mesh(me)
            bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=0.002)
            uv = bm.loops.layers.uv.new('UVMap')
            for f in bm.faces:
                n = f.normal
                if abs(n.z) > 0.7:
                    for l in f.loops: l[uv].uv = (l.vert.co.x / 3, l.vert.co.y / 3)
                else:
                    t = Vector((-n.y, n.x, 0)).normalized() if (n.x or n.y) else Vector((1, 0, 0))
                    for l in f.loops: l[uv].uv = (l.vert.co.dot(t) / 3, l.vert.co.z / 3)
            bm.to_mesh(me); bm.free()
            for p in me.polygons: p.use_smooth = False
            ob = bpy.data.objects.new('exp_' + mat, me)
            ob.data.materials.append(MATS[mat])
            bpy.context.scene.collection.objects.link(ob)
            objs.append(ob)
        return objs


# ------------------------------------------------------------------ materials (plain PBR colours sampled from refs)
def srgb(h):
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c) + (1.0,)


MAT_DEF = {   # name: (hex, metallic, roughness, alpha)
    'aluminium_blade': ('#a4a8ac', 0.9, 0.28, 1),      # anodised blades: lit tops #dbd7dd, undersides #66686b (f4/f5)
    'aluminium_mullion': ('#7d858d', 0.8, 0.35, 1),    # curtain-wall caps between the blades
    'metal_spandrel_grey': ('#2e3843', 0.5, 0.45, 1),  # slab-edge band behind the glass
    'glass_curtain_blue': ('#16304f', 0.6, 0.06, 1),   # deep blue reflective lites (#1c3d6c..#2a5590)
    'glassLit_curtain_blue': ('#183353', 0.6, 0.06, 1),  # same lites, the ones lit at night
    'glass_slot_blue': ('#2d4f9e', 0.6, 0.08, 1),      # full-height bright blue slot (f4_0, f4_1, f5_1)
    'glassLit_lobby_dark': ('#1b252d', 0.45, 0.08, 1), # ground floor glazing (#090c0d in shade)
    'metal_frame_dark': ('#3b4148', 0.7, 0.4, 1),      # ground-floor mullions, door frames, columns, soffit
    'roof_membrane_white': ('#d6d6d2', 0.0, 0.8, 1),
    'concrete_paver': ('#a9a49a', 0.0, 0.85, 1),
    'planting_green': ('#4f6b3a', 0.0, 0.95, 1),
    'glass_guardrail': ('#9fb4bf', 0.3, 0.1, 1),
    'metal_mesh_screen': ('#6d7175', 0.7, 0.5, 1),
}
MATS = {}
# night behaviour (glTF extras read by src/world/lib/glb.js): emissive colour/intensity by day and by night
NIGHT = {
    'glass_curtain_blue': {'day': ['#2a4a70', 0.12], 'night': ['#0c1420', 0.05]},
    'glassLit_curtain_blue': {'day': ['#2a4a70', 0.12], 'night': ['#efe2c8', 0.55]},
    'glass_slot_blue': {'day': ['#3a5fae', 0.18], 'night': ['#4a6ab8', 0.3]},
    'glassLit_lobby_dark': {'day': ['#1b252d', 0.08], 'night': ['#ffd9a8', 0.8]},
}


def make_mats():
    for name, (hx, met, rough, a) in MAT_DEF.items():
        m = bpy.data.materials.get(name) or bpy.data.materials.new(name)
        m.use_nodes = True
        bsdf = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
        bsdf.inputs['Base Color'].default_value = srgb(hx)
        bsdf.inputs['Metallic'].default_value = met
        bsdf.inputs['Roughness'].default_value = rough
        m.diffuse_color = srgb(hx)
        if name in NIGHT:
            m['neuNight'] = json.dumps(dict(NIGHT[name], t0=0, t1=1))
        MATS[name] = m


# ------------------------------------------------------------------ build
def main():
    for ob in list(bpy.data.objects):
        bpy.data.objects.remove(ob, do_unlink=True)
    for me in list(bpy.data.meshes):
        if me.users == 0: bpy.data.meshes.remove(me)
    for m in list(bpy.data.materials):
        if m.users == 0: bpy.data.materials.remove(m)
    for im in list(bpy.data.images):
        if im.users == 0: bpy.data.images.remove(im)
    make_mats()
    A = Acc()
    rnd = random.Random(7)

    F, S1, T, L, E = (fillet(RING[k]) for k in ('F', 'S1', 'T', 'L', 'E'))
    Fin, S1in, Tin = offset(F, -FIN_D), offset(S1, -FIN_D), offset(T, -FIN_D)

    def mid(a, b):
        return ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)

    def near_slot(p, i):
        return dist(mid(p[i], p[(i + 1) % len(p)]), SLOT) < 3.6

    def nearest_idx(q):
        return min(range(len(F)), key=lambda i: dist(F[i], q))
    FI0, FI1 = nearest_idx(TERRACE_A), nearest_idx(TERRACE_B)

    def in_stretch(i):
        return FI0 <= i < FI1 if FI1 >= FI0 else (i >= FI0 or i < FI1)

    def edge_of(q):
        best, bi = 1e9, 0
        for i in range(len(F)):
            a, b = F[i], F[(i + 1) % len(F)]; dx, dz = b[0] - a[0], b[1] - a[1]; L2 = dx * dx + dz * dz or 1e-9
            t = max(0, min(1, ((q[0] - a[0]) * dx + (q[1] - a[1]) * dz) / L2))
            d = math.hypot(a[0] + dx * t - q[0], a[1] + dz * t - q[1])
            if d < best: best, bi = d, i
        return bi

    def proj(poly, q, keep=None):
        best = None
        for i in range(len(poly)):
            if keep and not keep(i): continue
            a, b = poly[i], poly[(i + 1) % len(poly)]; dx, dz = b[0] - a[0], b[1] - a[1]; L2 = dx * dx + dz * dz
            if L2 < 1e-6: continue
            t = max(0, min(1, ((q[0] - a[0]) * dx + (q[1] - a[1]) * dz) / L2))
            px, pz = a[0] + dx * t, a[1] + dz * t; d = math.hypot(px - q[0], pz - q[1])
            if not best or d < best['d']:
                Ls = math.sqrt(L2)
                best = dict(d=d, px=px, pz=pz, tx=dx / Ls, tz=dz / Ls, nx=dz / Ls, nz=-dx / Ls, i=i)
        return best

    Frec = offset(F, -REC)
    Fg = offset(F, -GROUND_IN)

    # ================= 1. curtain wall: glass lites per module per floor, spandrels, mullions
    # zone outlines of the glass line, with their y ranges; floors run every FL from G
    floors = [G + FL * k for k in range(0, 11)]          # 5.0, 9.5 ... 50.0
    zones = [(Fin, F, G, HE, lambda p, i: not in_stretch(i)), (Fin, F, Y2, HE, lambda p, i: in_stretch(i)),
             (S1in, S1, HE, HL, None), (Tin, T, HL, HT, None)]
    for (gl, outer, y0, y1, extra) in zones:
        def ok(i, a=None, b=None, gl=gl, extra=extra):
            return not near_slot(gl, i) and (extra is None or extra(gl, i))
        dl = densify(gl, MOD)                    # one lite per <= 1.5 m chord
        # map dense edges back to source edges via the midpoint
        idx = [min(range(len(gl)), key=lambda k: _segd(gl, k, mid(dl[j], dl[(j + 1) % len(dl)]))) for j in range(len(dl))]
        ylev = sorted(set([y0] + [f for f in floors if y0 < f < y1] + [y1]))
        for j in range(len(dl)):
            if not ok(idx[j]): continue
            a, b = dl[j], dl[(j + 1) % len(dl)]
            if dist(a, b) < 1e-3: continue
            for k in range(len(ylev) - 1):
                ya, yb = ylev[k], ylev[k + 1]
                # spandrel (opaque slab edge) at each floor line, glass lite between
                ga = ya + (SPAN_HI if ya > y0 + 0.01 or ya in floors else 0.0)
                gb = yb - (SPAN_LO if yb < y1 - 0.01 else 0.0)
                lit = rnd.random() < 0.45
                A.quad_v('glassLit_curtain_blue' if lit else 'glass_curtain_blue', a, b, ga, gb)
                if ga > ya: A.quad_v('metal_spandrel_grey', a, b, ya, ga)
                if gb < yb: A.quad_v('metal_spandrel_grey', a, b, gb, yb)
        # mullions: vertical aluminium caps every MOD of arc length, 3 visible faces. Detail by height (brief):
        # zones A/B only (up to the floor-4 line, ZONE_C); above it the lites, spandrels and blades carry the relief
        if y0 >= ZONE_C: continue
        y1 = min(y1, ZONE_C)
        for (x, z, tx, tz, i) in walk(gl, MOD, filt=lambda i, q: ok(i)):
            n = (tz, -tx); hw = MUL_W / 2
            p0 = (x - tx * hw, z - tz * hw); p1 = (x + tx * hw, z + tz * hw)
            q0 = (p0[0] + n[0] * MUL_D, p0[1] + n[1] * MUL_D); q1 = (p1[0] + n[0] * MUL_D, p1[1] + n[1] * MUL_D)
            A.poly('aluminium_mullion', [(q0[0], y0, q0[1]), (q1[0], y0, q1[1]), (q1[0], y1, q1[1]), (q0[0], y1, q0[1])], (n[0], 0, n[1]))
            A.poly('aluminium_mullion', [(p0[0], y0, p0[1]), (q0[0], y0, q0[1]), (q0[0], y1, q0[1]), (p0[0], y1, p0[1])], (-tx, 0, -tz))
            A.poly('aluminium_mullion', [(p1[0], y0, p1[1]), (q1[0], y0, q1[1]), (q1[0], y1, q1[1]), (p1[0], y1, p1[1])], (tx, 0, tz))

    # ================= 2. blue glass slot (no blades), its mullions and floor transoms
    for gl, y0, y1 in ((Fin, G, HE), (S1in, HE, HL)):
        for i in range(len(gl)):
            if not near_slot(gl, i): continue
            a, b = gl[i], gl[(i + 1) % len(gl)]
            A.quad_v('glass_slot_blue', a, b, y0, y1)
            n = edge_n(a, b); L_ = dist(a, b); t = ((b[0] - a[0]) / L_, (b[1] - a[1]) / L_)
            # floor transoms (thin horizontal aluminium caps) and 1.5 m mullions
            for f in floors + [HE]:
                if y0 <= f <= y1:
                    A.poly('aluminium_mullion', [(a[0] + n[0] * 0.08, f - 0.08, a[1] + n[1] * 0.08), (b[0] + n[0] * 0.08, f - 0.08, b[1] + n[1] * 0.08),
                                                 (b[0] + n[0] * 0.08, f + 0.08, b[1] + n[1] * 0.08), (a[0] + n[0] * 0.08, f + 0.08, a[1] + n[1] * 0.08)], (n[0], 0, n[1]))
            k = max(1, round(L_ / MOD))
            for m in range(1, k):
                c = (a[0] + t[0] * L_ * m / k + n[0] * 0.08, a[1] + t[1] * L_ * m / k + n[1] * 0.08)
                p0 = (c[0] - t[0] * 0.035, c[1] - t[1] * 0.035); p1 = (c[0] + t[0] * 0.035, c[1] + t[1] * 0.035)
                A.poly('aluminium_mullion', [(p0[0], y0, p0[1]), (p1[0], y0, p1[1]), (p1[0], y1, p1[1]), (p0[0], y1, p0[1])], (n[0], 0, n[1]))
    # slot jambs: short return walls where the blades stop (blade caps close the ends, see 3.)

    # ================= 3. horizontal aluminium blades (rectangular section: underside, nose, top + end caps)
    def blade_ring(p, y, skip):
        N = vnormals(p); n = len(p)
        def pt(i, o, dy):
            nx, nz, s = N[i]; return (p[i][0] + nx * o * s, y + dy, p[i][1] + nz * o * s)
        for i in range(n):
            j = (i + 1) % n
            if skip and skip(i): continue
            en = edge_n(p[i], p[j])
            if dist(p[i], p[j]) < 1e-4: continue
            A.poly('aluminium_blade', [pt(i, -FIN_D, 0), pt(j, -FIN_D, 0), pt(j, 0, 0), pt(i, 0, 0)], (0, -1, 0))
            A.poly('aluminium_blade', [pt(i, 0, 0), pt(j, 0, 0), pt(j, 0, FIN_T), pt(i, 0, FIN_T)], (en[0], 0, en[1]))
            if y < BLADE_TOP_MAX:   # tops of higher blades can't be seen from any walkable level
                A.poly('aluminium_blade', [pt(i, -FIN_D, FIN_T), pt(j, -FIN_D, FIN_T), pt(j, 0, FIN_T), pt(i, 0, FIN_T)], (0, 1, 0))
            for k, other in ((i, (i - 1) % n), (j, j)):
                if skip and skip(other):      # run interrupted (slot): end cap
                    q, r_ = p[k], p[(k + 1) % n] if k == i else p[(k - 1) % n]
                    tt = ((q[0] - r_[0]), (q[1] - r_[1]))
                    A.poly('aluminium_blade', [pt(k, -FIN_D, 0), pt(k, 0, 0), pt(k, 0, FIN_T), pt(k, -FIN_D, FIN_T)], (tt[0], 0, tt[1]))

    ys = [G + PITCH * k for k in range(int((HT - G) / PITCH) + 1) if G + PITCH * k < HT - 0.6] + [HT - FIN_T]
    for top in (HE, HL):
        k = min(range(len(ys)), key=lambda i: abs(ys[i] + FIN_T - top))
        if abs(ys[k] + FIN_T - top) < 0.8: ys[k] = top - FIN_T
        else: ys.append(top - FIN_T)
    for y in ys:
        yc = y + 0.01
        if yc < HE:
            poly = F
            sk = (lambda i: near_slot(F, i) or in_stretch(i)) if y < Y2 - 0.01 else (lambda i: near_slot(F, i))
        elif yc < HL:
            poly, sk = S1, (lambda i: near_slot(S1, i))
        else:
            poly, sk = T, None
        blade_ring(poly, y, sk)

    # ================= 4. ground storey: recessed dark glazing, mullions, transom, soffit, columns
    door_pts = []
    for (q, w, terr) in DOORS:
        if terr: continue
        e = proj(Fg, q); door_pts.append(((e['px'], e['pz']), w / 2 + 0.15))
    Fgd = densify(Fg, 0.75)
    def g_ok(i, a, b):
        m_ = mid(a, b)
        return not in_stretch(edge_of(m_)) and not any(dist(m_, c) < r for c, r in door_pts)
    A.ring('glassLit_lobby_dark', Fgd, 0.0, G - 0.06, filt=g_ok)
    A.band('metal_frame_dark', F, Fg, G - 0.06, keep=lambda i: not in_stretch(i), down=True)     # soffit
    # mullions (0.08 x 0.14) every 1.5 m and a transom at 3.3 m
    for (x, z, tx, tz, i) in walk(Fg, GM, filt=lambda i, q: not in_stretch(edge_of(q)) and not any(dist(q, c) < r for c, r in door_pts)):
        A.box('metal_frame_dark', 0.08, G - 0.06, 0.14, x, 0, z, math.atan2(tz, -tx) if False else math.atan2(-tz, tx), faces='top')
    for j in range(len(Fgd)):
        a, b = Fgd[j], Fgd[(j + 1) % len(Fgd)]
        if not g_ok(j, a, b): continue
        n = edge_n(a, b); o = 0.07
        a2, b2 = (a[0] + n[0] * o, a[1] + n[1] * o), (b[0] + n[0] * o, b[1] + n[1] * o)
        A.quad_v('metal_frame_dark', a2, b2, G_TRANSOM - 0.05, G_TRANSOM + 0.05)
        A.poly('metal_frame_dark', [(a[0], G_TRANSOM + 0.05, a[1]), (b[0], G_TRANSOM + 0.05, b[1]), (b2[0], G_TRANSOM + 0.05, b2[1]), (a2[0], G_TRANSOM + 0.05, a2[1])], (0, 1, 0))
        A.quad_v('metal_frame_dark', a2, b2, 0.0, 0.12)                       # sill / base rail
    # terrace stretch (ISEC upper plaza): glazing 4 m back from H_UP to the level-2 soffit, soffit, end returns
    td = DOORS[1]; tdq = proj(Frec, td[0], keep=in_stretch)
    Frd = densify([Frec[i] for i in range(len(Frec)) if in_stretch(i)] + [Frec[FI1]], 0.75, closed=False)
    for j in range(len(Frd) - 1):
        a, b = Frd[j], Frd[j + 1]
        if dist(mid(a, b), (tdq['px'], tdq['pz'])) <= td[1] / 2 + 0.15: continue
        A.quad_v('glassLit_lobby_dark', a, b, H_UP, Y2 - 0.02)
    for (x, z, tx, tz, i) in walk(Frec, GM, filt=lambda i, q: in_stretch(i) and dist(q, (tdq['px'], tdq['pz'])) > td[1] / 2 + 0.15):
        A.box('metal_frame_dark', 0.08, Y2 - H_UP, 0.14, x, H_UP, z, math.atan2(-tz, tx), faces='top')
    A.band('metal_frame_dark', F, Frec, Y2, keep=in_stretch, down=True)
    for i in (FI0, FI1):
        for out in (True, False):
            A.quad_v('metal_frame_dark', Fin[i], Frec[i], H_UP, Y2, out)
    # round columns (slim, dark) every 8.5 m on the line 1 m behind the blade line
    Fc = offset(F, -1.0)
    for (x, z, tx, tz, i) in walk(Fc, COL_STEP, start=1e-6):
        if dist((x, z), SLOT) <= 4.5: continue
        if in_stretch(i): A.cyl('metal_frame_dark', COL_R, COL_R, Y2 - H_UP, x, H_UP, z, 10, cap=False)
        else: A.cyl('metal_frame_dark', COL_R, COL_R, G - 0.06, x, 0, z, 10, cap=False)

    # ================= 5. entrances: framed glass door groups in a 0.7 m vestibule recess
    for (q, w, terr) in DOORS:
        line = Frec if terr else Fg; y0 = H_UP if terr else 0.0; ytop = Y2 if terr else G
        e = proj(line, q, keep=in_stretch if terr else None)
        rot = math.atan2(e['nx'], e['nz'])
        nd = max(2, round(w / 1.6)); rc = 0.7
        cx, cz = e['px'] - e['nx'] * rc, e['pz'] - e['nz'] * rc
        for k in range(nd + 1):
            u = -w / 2 + w * k / nd
            A.box('metal_frame_dark', 0.12, 3.1, 0.18, cx + e['tx'] * u, y0, cz + e['tz'] * u, rot)
            if 0 < k < nd + 1:
                A.box('metal_frame_dark', 0.05, 0.05, 0.12, cx + e['tx'] * u, y0 + 1.05, cz + e['tz'] * u, rot)  # push bar
        A.box('metal_frame_dark', w + 0.3, 0.4, 0.22, cx, y0 + 3.1, cz, rot)
        A.box('metal_frame_dark', w + 0.3, 0.05, rc + 0.2, e['px'] - e['nx'] * rc / 2, y0 + 3.5, e['pz'] - e['nz'] * rc / 2, rot)
        for sg in (-1, 1):
            A.box('metal_frame_dark', 0.15, 3.5, rc, e['px'] + e['tx'] * sg * (w / 2 + 0.15) - e['nx'] * rc / 2, y0,
                  e['pz'] + e['tz'] * sg * (w / 2 + 0.15) - e['nz'] * rc / 2, rot)
        hw = w / 2 + 0.15
        a_ = (e['px'] - e['tx'] * hw, e['pz'] - e['tz'] * hw); b_ = (e['px'] + e['tx'] * hw, e['pz'] + e['tz'] * hw)
        nrm = (e['nx'], e['nz'])
        if edge_n(a_, b_)[0] * nrm[0] + edge_n(a_, b_)[1] * nrm[1] < 0: a_, b_ = b_, a_
        A.quad_v('glassLit_lobby_dark', a_, b_, y0 + 3.5, ytop - 0.05)                       # transom glass over the recess
        a2 = (cx - e['tx'] * w / 2, cz - e['tz'] * w / 2); b2 = (cx + e['tx'] * w / 2, cz + e['tz'] * w / 2)
        if edge_n(a2, b2)[0] * nrm[0] + edge_n(a2, b2)[1] * nrm[1] < 0: a2, b2 = b2, a2
        A.quad_v('glassLit_lobby_dark', a2, b2, y0, y0 + 3.1)                                # door glass
        A.flat('metal_frame_dark', [a2, b2, b_, a_], y0 + 3.5 - 0.001, down=True)            # vestibule ceiling

    # ================= 6. roofs, terraces, roof equipment
    A.flat('roof_membrane_white', offset(T, -FIN_D), HT)
    A.flat('roof_membrane_white', offset(L, -FIN_D), HL)
    A.flat('concrete_paver', offset(E, -FIN_D), HE)
    # parapet upstand behind the top blade (glass line up 0.9 m) on all three roofs, coping on top
    for poly, y, skip in ((T, HT, None), (S1, HL, None), (F, HE, None)):
        gl = offset(poly, -FIN_D); gi = offset(poly, -FIN_D - 0.25)
        inner_of_higher = (lambda i, a, b, y=y: not point_in_poly(mid(a, b), offset(S1 if y == HE else T, 0.3))) if y < HT else None
        A.ring('aluminium_mullion', gl, y, y + 0.9, filt=inner_of_higher)
        A.ring('aluminium_mullion', gi, y, y + 0.9, filt=inner_of_higher, out=False)
        A.band('aluminium_mullion', gl, gi, y + 0.9, keep=(lambda i, gl=gl, f=inner_of_higher: f(i, gl[i], gl[(i + 1) % len(gl)])) if inner_of_higher else None)
    # glass guard rail on the planted east roof terrace
    Er = offset(E, -FIN_D - 0.35)
    A.ring('glass_guardrail', Er, HE + 0.9, HE + 1.1, filt=lambda i, a, b: not point_in_poly(mid(a, b), offset(S1, 0.3)))
    A.ring('glass_guardrail', Er, HE + 0.9, HE + 1.1, filt=lambda i, a, b: not point_in_poly(mid(a, b), offset(S1, 0.3)), out=False)
    # planting beds on the east terrace (Esri aerial: mostly planted, paved paths between)
    rb = random.Random(31); Ebed = offset(E, -2.2); placed = []; nb = 0
    for _ in range(400):
        if nb >= 14: break
        cx_, cz_ = 128 + rb.random() * 44, 284 + rb.random() * 48
        rx, rz, ro = 2.2 + rb.random() * 3.2, 1.6 + rb.random() * 2.2, rb.random() * math.pi
        pts = []
        for k in range(14):
            a = k / 14 * 2 * math.pi; rr = 1 + 0.12 * (rb.random() - 0.5)
            u, v = math.cos(a) * rx * rr, math.sin(a) * rz * rr
            pts.append((cx_ + u * math.cos(ro) - v * math.sin(ro), cz_ + u * math.sin(ro) + v * math.cos(ro)))
        if not all(point_in_poly(q, Ebed) for q in pts): continue
        if any(math.hypot(x - cx_, z - cz_) < r + max(rx, rz) + 1.4 for x, z, r in placed): continue
        placed.append((cx_, cz_, max(rx, rz))); nb += 1
        pts = orient_out(pts)
        A.ring('concrete_paver', pts, HE, HE + 0.45)
        A.flat('planting_green', pts, HE + 0.45)
    # planted edge strip inside the parapet of the 34 m and 38.5 m step-back terraces (seen from the street, f6)
    for poly, y in ((E, HE), (L, HL)):
        o, i_ = offset(poly, -FIN_D - 0.3), offset(poly, -FIN_D - 1.35)
        A.ring('concrete_paver', i_, y, y + 0.55, out=False)
        A.band('planting_green', o, i_, y + 0.55)
        ob = offset(poly, -FIN_D - 0.8)
        for k in range(0, len(ob), 3):
            if point_in_poly(ob[k], poly): A.cyl('planting_green', 0.2, 0.55, 0.9, ob[k][0], y + 0.55, ob[k][1], 6)
    # L roof: two round skylight domes
    for x, z in ((137, 297), (128.5, 308)):
        A.cyl('aluminium_mullion', 2.3, 2.6, 0.6, x, HL, z, 20)
        A.cyl('glass_guardrail', 0.4, 2.2, 1.0, x, HL + 0.6, z, 20)
    # tower roof: 2 x 6 lab exhaust stacks + mesh-screened mechanical yard (Esri aerial, reference only)
    for gi in range(2):
        for r in range(3):
            for c in range(2):
                x, z = 106.5 + gi * 6.5 + c * 2.6, 309 + r * 2.8 + gi * 0.8
                A.cyl('aluminium_mullion', 0.9, 0.9, 1.2, x, HT, z, 12)
                A.cyl('aluminium_mullion', 0.55, 0.62, 4.2, x, HT + 1.2, z, 12)
    ang = math.atan2(340.9 - 349.8, 133.9 - 121.4)
    cx_, cz_, w_, d_, hh = 124.5, 340.0, 13, 8.5, 4.2
    c_, s_ = math.cos(ang), math.sin(ang)
    rect = [(cx_ + u * c_ - v * s_, cz_ + u * s_ + v * c_) for u, v in ((-w_ / 2, -d_ / 2), (w_ / 2, -d_ / 2), (w_ / 2, d_ / 2), (-w_ / 2, d_ / 2))]
    rect = orient_out(rect)
    A.ring('metal_mesh_screen', rect, HT, HT + hh); A.ring('metal_mesh_screen', rect, HT, HT + hh, out=False)
    for k in range(4):                                   # screen posts
        A.box('metal_frame_dark', 0.2, hh + 0.1, 0.2, rect[k][0], HT, rect[k][1], -ang)
    for u in (-3, 3):
        x, z = cx_ + u * c_, cz_ + u * s_
        A.box('aluminium_mullion', 5, 2.2, 5, x, HT, z, -ang, faces='top')
        A.cyl('aluminium_mullion', 1.9, 1.9, 0.5, x, HT + 2.2, z, 18)

    objs = A.build()
    tris = 0
    for ob in objs:
        t = sum(len(p.vertices) - 2 for p in ob.data.polygons); tris += t
        print(f'  {ob.name:32s} {t:7d} tris')
    print('EXP TOTAL', len(objs), 'objects', tris, 'tris')
    bpy.ops.wm.save_mainfile()


def _segd(p, k, q):
    a, b = p[k], p[(k + 1) % len(p)]; dx, dz = b[0] - a[0], b[1] - a[1]; L2 = dx * dx + dz * dz
    if L2 < 1e-12: return dist(a, q)
    t = max(0, min(1, ((q[0] - a[0]) * dx + (q[1] - a[1]) * dz) / L2))
    return math.hypot(a[0] + dx * t - q[0], a[1] + dz * t - q[1])


main()
