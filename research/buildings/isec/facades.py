"""ISEC (Interdisciplinary Science & Engineering Complex, 805 Columbus Ave) - facade campaign rebuild.

Re-runnable headless script, the source of truth for assets/blender/columbus/isec.blend:
    blender -b assets/blender/columbus/isec.blend --python research/buildings/isec/facades.py
    blender -b assets/blender/columbus/isec.blend --python tools/blender/blend2glb.py -- assets/glb/columbus/isec.glb

Everything is modelled geometry (no photo textures, no window bitmaps). Measurements: research/buildings/isec/spec.md.
Geometry is written in game coordinates (x east, y up, z south) and converted to Blender (X=x, Y=-z, Z=y) on output.
One mesh object per material (one draw call each).
"""
import bpy, bmesh, math
from mathutils import Vector
from mathutils.geometry import tessellate_polygon

# ------------------------------------------------------------------ measured data (spec.md)
FULL = [[171.7, 199.3], [174.9, 194.5], [191.8, 205.3], [188.9, 209.4], [201.0, 218.5], [215.0, 231.1], [233.7, 252.8], [216.7, 267.3], [203.8, 252.8], [202.1, 253.7], [200.2, 254.9], [202.2, 257.5], [202.1, 259.0], [201.9, 260.2], [200.8, 261.5], [199.1, 262.6], [193.2, 265.1], [188.3, 265.2], [183.2, 264.8], [178.3, 263.1], [174.0, 261.1], [170.0, 258.5], [165.7, 254.8], [162.3, 250.8], [163.0, 249.7], [161.3, 247.7], [159.7, 246.1], [155.2, 240.3], [152.4, 236.3], [149.6, 232.2], [147.6, 229.2], [146.5, 227.0], [146.4, 225.2], [146.7, 223.5], [147.4, 222.1], [148.8, 220.9], [150.7, 220.0], [152.8, 219.5], [154.8, 219.4], [156.9, 219.8], [158.9, 220.6], [161.3, 221.8], [162.2, 220.5], [163.6, 218.3], [162.1, 217.3], [160.4, 215.8]]
LAB = [[160.4, 215.8], [162.1, 217.3], [163.6, 218.3], [175.5, 225.4], [185.3, 233.0], [191.3, 238.3], [198.0, 245.9], [202.0, 250.4], [203.8, 252.8], [216.7, 267.3], [233.7, 252.8], [215.0, 231.1], [201.0, 218.5], [188.9, 209.4], [191.8, 205.3], [174.9, 194.5], [171.7, 199.3]]
IFACE = [[163.6, 218.3], [175.5, 225.4], [185.3, 233.0], [191.3, 238.3], [198.0, 245.9], [202.0, 250.4], [203.8, 252.8]]
FY = [5.8, 10.4, 14.8, 19.2, 23.6, 30.4]      # floor / aluminium band lines (m)
ATR_ROOF = 28.3
UX, UZ = 0.653, 0.757                          # lab block axis (NW -> SE); s = UX*x + UZ*z
S_WELL, S_SLOPE0, S_SLOPE1 = 285.0, 303.0, 320.0
FO = 0.28                                      # lean of the folded NE panel bands at their top (m)
E_CORNER, E_R = (233.7, 252.8), 2.5            # rounded E corner (f6/f7), radius from f7_2 / f6_0
GROUND_RECESS = 0.5                            # NE / SE storefront set back under the first panel band
JOINT = 1.5                                    # panel module (vertical joints) and curtain-wall mullion module


def sOf(x, z): return UX * x + UZ * z
def roofH(s): return 39.5 if s <= S_SLOPE0 else 35.0 if s >= S_SLOPE1 else 39.5 - 4.5 * (s - S_SLOPE0) / (S_SLOPE1 - S_SLOPE0)
def wallH(s): return 40.0 if s < S_WELL else roofH(s)


# ------------------------------------------------------------------ materials
def lin(c):
    c /= 255.0
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
def rgba(h, a=1.0):
    h = h.lstrip('#'); return (lin(int(h[0:2], 16)), lin(int(h[2:4], 16)), lin(int(h[4:6], 16)), a)

MATS = {
    # name: (hex, roughness, metallic, alpha, double_sided)
    'metal_panel_grey':     ('#74787b', 0.62, 0.30, 1.0, False),   # folded perforated aluminium panels (f6/f7 sunlit)
    'aluminium_band':       ('#c6cacc', 0.35, 0.80, 1.0, False),   # floor bands, cut-out frame, copings, trims
    'metal_dark':           ('#2c3034', 0.50, 0.50, 1.0, False),   # panel joints, curtain-wall mullions, louvres
    'fin_charcoal':         ('#3a3b3c', 0.45, 0.40, 1.0, True),    # drum fin screen + shoulder: charcoal (photos: #292f2f-#2a363f shade, #524a3c sun)
    'glass_cutout_neutral': ('#4c5a62', 0.05, 0.75, 1.0, False),   # SE cut-out curtain wall: neutral, reflective (f6_0)
    'glass_ribbon_blue':    ('#335f92', 0.08, 0.60, 1.0, False),   # NE ribbon windows, cut-out curtain wall, skylights
    'glassLit_curtain':     ('#232a31', 0.12, 0.50, 1.0, False),   # storefronts, f10 curtain wall, floor-2 strip
    'glass_atrium_clear':   ('#7d95a3', 0.05, 0.35, 0.32, True),   # drum upper glazing behind the fins
    'glassLit_interior':    ('#3e444a', 0.70, 0.00, 1.0, False),   # atrium interior backdrop (glows at night)
    'wood_soffit':          ('#4a4038', 0.70, 0.00, 1.0, False),   # atrium wood ceilings seen through the screen
    'frit_white':           ('#c9ced0', 0.40, 0.10, 1.0, True),    # white frit ground row, slab edges
    'stone_boardformed':    ('#8f8e8a', 0.85, 0.00, 1.0, False),   # board-formed stone/concrete base (f8_2, f9_0)
    'roof_membrane_white':  ('#e6e6e2', 0.85, 0.00, 1.0, False),
    'mech_grey':            ('#9a9c9c', 0.60, 0.40, 1.0, False),   # rooftop units, stacks, screens
}


def make_material(name):
    hx, r, m, a, ds = MATS[name]
    mat = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    bsdf = next((n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'), None)
    if bsdf is None:
        bsdf = nt.nodes.new('ShaderNodeBsdfPrincipled')
        out = next(n for n in nt.nodes if n.type == 'OUTPUT_MATERIAL')
        nt.links.new(bsdf.outputs[0], out.inputs[0])
    bsdf.inputs['Base Color'].default_value = rgba(hx)
    bsdf.inputs['Roughness'].default_value = r
    bsdf.inputs['Metallic'].default_value = m
    bsdf.inputs['Alpha'].default_value = a
    mat.diffuse_color = rgba(hx, a)
    mat.use_backface_culling = not ds
    if a < 1.0:
        for attr, val in (('surface_render_method', 'BLENDED'), ('blend_method', 'BLEND')):
            try: setattr(mat, attr, val)
            except Exception: pass
    return mat


# ------------------------------------------------------------------ accumulators (game coords)
class Acc:
    def __init__(s): s.v = []; s.f = []
    def poly(s, pts, hint=None):
        pts = [tuple(p) for p in pts]
        if hint is not None:
            n = normal_of(pts)
            if n[0] * hint[0] + n[1] * hint[1] + n[2] * hint[2] < 0: pts = pts[::-1]
        i0 = len(s.v); s.v += pts; s.f.append(list(range(i0, i0 + len(pts))))
    def tris(s): return sum(len(f) - 2 for f in s.f)

ACC = {k: Acc() for k in MATS}
def A(name): return ACC[name]

def sub(a, b): return (a[0] - b[0], a[1] - b[1], a[2] - b[2])
def cross(a, b): return (a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0])
def normal_of(pts):
    n = [0.0, 0.0, 0.0]
    for i in range(1, len(pts) - 1):
        c = cross(sub(pts[i], pts[0]), sub(pts[i + 1], pts[0])); n = [n[k] + c[k] for k in range(3)]
    return n

def quad(mat, p0, p1, p2, p3, hint):
    A(mat).poly([p0, p1, p2, p3], hint)

def box3(mat, c, size, yaw=0.0, top=True):
    """axis box centred (x, z) at c[0], c[2], from y=c[1] up by size[1]; yaw rotates about y (radians, x->-z)."""
    hx, hy, hz = size[0] / 2, size[1], size[2] / 2
    ca, sa = math.cos(yaw), math.sin(yaw)
    def P(dx, y, dz): return (c[0] + dx * ca + dz * sa, c[1] + y, c[2] - dx * sa + dz * ca)
    b = [P(-hx, 0, -hz), P(hx, 0, -hz), P(hx, 0, hz), P(-hx, 0, hz)]
    t = [P(-hx, hy, -hz), P(hx, hy, -hz), P(hx, hy, hz), P(-hx, hy, hz)]
    ctr = (c[0], c[1] + hy / 2, c[2])
    for i in range(4):
        j = (i + 1) % 4
        q = [b[i], b[j], t[j], t[i]]
        m = [sum(p[k] for p in q) / 4 for k in range(3)]
        A(mat).poly(q, sub(m, ctr))
    if top: A(mat).poly(t, (0, 1, 0))

def cyl(mat, x, y0, z, r, h, n=10, cap=True, rz=None):
    rz = rz or r
    ring = [(x + r * math.cos(2 * math.pi * k / n), z + rz * math.sin(2 * math.pi * k / n)) for k in range(n)]
    for k in range(n):
        a, b = ring[k], ring[(k + 1) % n]
        quad(mat, (a[0], y0, a[1]), (b[0], y0, b[1]), (b[0], y0 + h, b[1]), (a[0], y0 + h, a[1]),
             ((a[0] + b[0]) / 2 - x, 0, (a[1] + b[1]) / 2 - z))
    if cap: A(mat).poly([(p[0], y0 + h, p[1]) for p in ring], (0, 1, 0))

def seg_box(mat, a, b, n, y0, y1, d0, d1, ends=True, bottom=False):
    """plank along plan segment a->b, offset along plan normal n from d0 to d1, from y0 to y1."""
    def P(p, d, y): return (p[0] + n[0] * d, y, p[1] + n[1] * d)
    tx, tz = b[0] - a[0], b[1] - a[1]
    quad(mat, P(a, d1, y0), P(b, d1, y0), P(b, d1, y1), P(a, d1, y1), (n[0], 0, n[1]))       # front
    quad(mat, P(a, d0, y1), P(b, d0, y1), P(b, d1, y1), P(a, d1, y1), (0, 1, 0))             # top
    if bottom: quad(mat, P(a, d0, y0), P(b, d0, y0), P(b, d1, y0), P(a, d1, y0), (0, -1, 0))
    if ends:
        quad(mat, P(a, d0, y0), P(a, d1, y0), P(a, d1, y1), P(a, d0, y1), (-tx, 0, -tz))
        quad(mat, P(b, d0, y0), P(b, d1, y0), P(b, d1, y1), P(b, d0, y1), (tx, 0, tz))

def shape2d(mat, loops, M, hint):
    """triangulate 2D loops (outer + holes, (u, v)) and map each vertex with M(u, v) -> 3D."""
    vl = [[Vector((u, v, 0.0)) for u, v in lp] for lp in loops]
    flat = [p for lp in vl for p in lp]
    for t in tessellate_polygon(vl):
        A(mat).poly([M(flat[i].x, flat[i].y) for i in t], hint)


# ------------------------------------------------------------------ plan helpers
def point_in_poly(x, z, poly):
    c = False; j = len(poly) - 1
    for i in range(len(poly)):
        xi, zi = poly[i]; xj, zj = poly[j]
        if (zi > z) != (zj > z) and x < (xj - xi) * (z - zi) / (zj - zi + 1e-12) + xi: c = not c
        j = i
    return c

def lerp2(a, b, t): return (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)
def dist(a, b): return math.hypot(b[0] - a[0], b[1] - a[1])
def near(p, q, e=0.2): return abs(p[0] - q[0]) < e and abs(p[1] - q[1]) < e


class Edge:
    """straight wall a->b seen from outside (a = left end); n = outward plan normal."""
    def __init__(s, a, b, poly):
        s.a, s.b = tuple(a), tuple(b); s.L = dist(a, b)
        s.t = ((b[0] - a[0]) / s.L, (b[1] - a[1]) / s.L)
        n = (-s.t[1], s.t[0]); m = lerp2(a, b, 0.5)
        if point_in_poly(m[0] + n[0] * 0.3, m[1] + n[1] * 0.3, poly):
            s.a, s.b = s.b, s.a; s.t = (-s.t[0], -s.t[1]); n = (-n[0], -n[1])
        s.n = n
    def P(s, u, off=0.0): return (s.a[0] + s.t[0] * u + s.n[0] * off, s.a[1] + s.t[1] * u + s.n[1] * off)
    def P3(s, u, y, off=0.0):
        p = s.P(u, off); return (p[0], y, p[1])
    def h(s, u):
        p = s.P(u); return wallH(sOf(*p))
    def top_profile(s, u0, u1):
        """(u, wallH) breakpoints between u0 and u1"""
        sa, sb = sOf(*s.P(u0)), sOf(*s.P(u1))
        us = [u0, u1]
        for sb0 in (S_WELL - 0.01, S_WELL + 0.01, S_SLOPE0, S_SLOPE1):
            if (sb0 - sa) * (sb0 - sb) < 0: us.append(u0 + (sb0 - sa) / (sb - sa) * (u1 - u0))
        us.sort()
        return [(u, s.h(u)) for u in us]


LABE = [Edge(LAB[i], LAB[(i + 1) % len(LAB)], LAB) for i in range(len(LAB))]
def find(p, q): return next(e for e in LABE if (near(e.a, p) and near(e.b, q)) or (near(e.a, q) and near(e.b, p)))
eSE = find((216.7, 267.3), (233.7, 252.8))
eNE7 = find((233.7, 252.8), (215.0, 231.1))
eNE8 = find((215.0, 231.1), (201.0, 218.5))
eNE9 = find((201.0, 218.5), (188.9, 209.4))
eJOG = find((188.9, 209.4), (191.8, 205.3))
eNE10 = find((191.8, 205.3), (174.9, 194.5))
eNW = find((174.9, 194.5), (171.7, 199.3))
eNW2 = find((171.7, 199.3), (160.4, 215.8))
eSW5 = find((203.8, 252.8), (216.7, 267.3))
SHARED = [e for e in LABE if any(near(e.a, q, 0.05) for q in IFACE) and any(near(e.b, q, 0.05) for q in IFACE)]
SMALL = [e for e in LABE if e not in SHARED and e not in (eSE, eNE7, eNE8, eNE9, eJOG, eNE10, eNW, eNW2, eSW5)]

# rounded E corner: eSE ends, eNE7 starts E_R*tan(turn/2) from the corner
assert near(eSE.b, E_CORNER) and near(eNE7.a, E_CORNER)
_turn = math.acos(max(-1, min(1, eSE.t[0] * eNE7.t[0] + eSE.t[1] * eNE7.t[1])))
E_TAN = E_R * math.tan(_turn / 2)
LSE = eSE.L - E_TAN                       # usable length of the SE face (from its S corner)
ARC_C = (eSE.b[0] - eSE.t[0] * E_TAN - eSE.n[0] * E_R, eSE.b[1] - eSE.t[1] * E_TAN - eSE.n[1] * E_R)
ARC_N = 10
ARC = []                                  # [(point, outward normal, weight 0 (SE side) .. 1 (NE side))]
a0 = math.atan2(eSE.n[1], eSE.n[0]); a1 = math.atan2(eNE7.n[1], eNE7.n[0])
da = (a1 - a0 + math.pi) % (2 * math.pi) - math.pi
for k in range(ARC_N + 1):
    ang = a0 + da * k / ARC_N; nn = (math.cos(ang), math.sin(ang))
    ARC.append(((ARC_C[0] + nn[0] * E_R, ARC_C[1] + nn[1] * E_R), nn, k / ARC_N))


def lean(y):
    """lean of the folded NE panel band at height y (0 at each band line, FO just under the next)."""
    for k in range(len(FY) - 1):
        if FY[k] <= y <= FY[k + 1]: return FO * (y - FY[k]) / (FY[k + 1] - FY[k])
    return 0.0


# ================================================================== NE faces: folded panel bands + ribbon windows
# per floor band k (FY[k] .. FY[k+1]): panel leaning out to FO, glass ribbon in the upper part (f8_2 / f7_2 photos):
# floor 2 dark strip window, floors 3-6 blue ribbons, which taper to a point 6 m from the E corner on f7.
RIB_H = [2.0, 2.5, 2.5, 2.5, 3.4]
RIB_GAP = 0.15                     # glass head below the next band line
RIB_MAT = ['glassLit_curtain', 'glass_ribbon_blue', 'glass_ribbon_blue', 'glass_ribbon_blue', 'glass_ribbon_blue']
GL_IN = 0.06                       # glass plane behind the band line plane

UNIT2 = {0: (5.8, 14.8), 1: (5.8, 14.8), 2: (14.8, 23.6), 3: (14.8, 23.6), 4: (23.6, 30.4)}   # two-storey folds (E corner)

def faceted_edge(e, d_corner=None, ground='recess'):
    """e: NE edge. d_corner(u) -> distance from the E corner (f7 only) for the ribbon taper."""
    u0 = E_TAN if e is eNE7 else 0.0
    u1 = e.L
    hint = (e.n[0], 0, e.n[1])
    for k in range(len(FY) - 1):
        ya, yb = FY[k], FY[k + 1]
        top = yb - RIB_GAP; full = top - RIB_H[k]
        # ribbon outline in (u, y)
        if e is eNE7:
            ru0 = 6.0      # ribbon point 6 m from the E corner, full height from 12 m (sill rises linearly)
            rib = [(ru0, top), (12.0, full), (u1 - 0.05, full), (u1 - 0.05, top)]
        else:
            ru0 = 0.05
            re_ = u1 - (0.4 if e is eNE9 else 0.05)
            rib = [(ru0, full), (re_, full), (re_, top), (ru0, top)]
        ru1 = rib[2][0]
        # lean: per floor band, but within 6-12 m of the E corner it blends into two-storey folds (5.8-14.8,
        # 14.8-23.6), whose fold lines are the only bands at the corner (f7_2 pose fit, match/f7_2.md)
        ua2, ub2 = UNIT2[k]
        def lk(y, u, ya=ya, yb=yb, ua2=ua2, ub2=ub2):
            w = max(0.0, min(1.0, (12.0 - u) / 6.0)) if e is eNE7 else 0.0
            return FO * ((1 - w) * (y - ya) / (yb - ya) + w * (y - ua2) / (ub2 - ua2))
        M = lambda u, y, lk=lk: e.P3(u, y, lk(y, u))
        if e is eNE7:
            outline = [(u0, ya), (6.0, ya), (9.0, ya), (12.0, ya), (u1, ya), (u1, yb), (12.0, yb), (9.0, yb), (6.0, yb), (u0, yb)]
        else:
            outline = [(u0, ya), (u1, ya), (u1, yb), (u0, yb)]
        shape2d('metal_panel_grey', [outline, rib], M, hint)
        # glass, recessed to the band plane
        gm = RIB_MAT[k]
        def sill(u):
            if e is eNE7 and u < 12.0: return top - (top - full) * max(0.0, (u - 6.0) / 6.0)
            return full
        A(gm).poly([e.P3(p[0], p[1], -GL_IN) for p in rib], hint)
        # reveals: sill (from the leaning panel back to the glass), head, jambs
        us = [ru0] + ([12.0] if e is eNE7 else []) + [ru1]
        for i in range(len(us) - 1):
            ua_, ub_ = us[i], us[i + 1]
            sa_, sb_ = sill(ua_), sill(ub_)
            quad('aluminium_band', e.P3(ua_, sa_, lk(sa_, ua_)), e.P3(ub_, sb_, lk(sb_, ub_)), e.P3(ub_, sb_, -GL_IN), e.P3(ua_, sa_, -GL_IN), (0, 1, 0))
        quad('metal_panel_grey', e.P3(ru0, top, lk(top, ru0)), e.P3(ru1, top, lk(top, ru1)), e.P3(ru1, top, -GL_IN), e.P3(ru0, top, -GL_IN), (0, -1, 0))
        for uj, sgn in ((ru1, -1),) + (((ru0, 1),) if e is not eNE7 else ()):
            quad('metal_panel_grey', e.P3(uj, full, lk(full, uj)), e.P3(uj, top, lk(top, uj)), e.P3(uj, top, -GL_IN), e.P3(uj, full, -GL_IN), (sgn * e.t[0], 0, sgn * e.t[1]))
        # mullions every 1.5 m (dark aluminium, 6 cm): zone A/B only (floors 2-3); zone C ribbons are one inset pane
        u = (math.ceil(ru0 / JOINT)) * JOINT
        while k <= 1 and u < ru1 - 0.1:
            s0 = sill(u)
            if top - s0 > 0.3:
                seg_box('metal_dark', e.P(u - 0.03), e.P(u + 0.03), e.n, s0, top, -GL_IN, -GL_IN + 0.07, ends=True)
            u += JOINT
        # vertical panel joints on the leaning band (1.5 m module), up to the ribbon sill or the next band
        u = math.ceil((u0 + 0.3) / JOINT) * JOINT
        while u < u1 - 0.3:
            yt = sill(u) if ru0 <= u <= ru1 else yb
            if yt - ya > 0.3:
                A('metal_dark').poly([e.P3(u - 0.015, ya, 0.012), e.P3(u + 0.015, ya, 0.012), e.P3(u + 0.015, yt, lk(yt, u) + 0.012), e.P3(u - 0.015, yt, lk(yt, u) + 0.012)], hint)
            u += JOINT
        # underside of the fold at yb (shadow line) + aluminium nose band
        if k + 1 < len(FY) - 1:
            ua3, ub3 = UNIT2[k + 1]
            def lnext(u, ua3=ua3, ub3=ub3, yb=yb):
                w = max(0.0, min(1.0, (12.0 - u) / 6.0)) if e is eNE7 else 0.0
                return FO * w * (yb - ua3) / (ub3 - ua3)
        else:
            lnext = lambda u: 0.0
        us_ = [u0, 6.0, 9.0, 12.0, u1] if e is eNE7 else [u0, u1]
        for i in range(len(us_) - 1):
            ua_, ub_ = us_[i], us_[i + 1]
            if lk(yb, ua_) - lnext(ua_) + lk(yb, ub_) - lnext(ub_) > 0.01:
                quad('metal_panel_grey', e.P3(ua_, yb, lk(yb, ua_)), e.P3(ub_, yb, lk(yb, ub_)), e.P3(ub_, yb, lnext(ub_)), e.P3(ua_, yb, lnext(ua_)), (0, -1, 0))
        un0 = 9.0 if (e is eNE7 and k in (0, 2)) else u0      # intermediate fold lines start where the corner fold splits
        seg_box('aluminium_band', e.P(un0), e.P(u1), e.n, yb - 0.07, yb + 0.07, 0.0, FO + 0.06, ends=(un0 > u0), bottom=True)
    # top zone 30.4 .. roof (flat panels) with bands at 35 if below the top
    prof = e.top_profile(u0, u1)
    shape2d('metal_panel_grey', [[(u0, FY[-1]), (u1, FY[-1])] + [(u, h) for u, h in reversed(prof)]], lambda u, y: e.P3(u, y, 0), hint)
    if min(h for _, h in prof) > 35.6:
        seg_box('aluminium_band', e.P(u0), e.P(u1), e.n, 34.93, 35.07, 0.0, 0.1, ends=False, bottom=True)
    joints(e, u0, u1, FY[-1], prof)
    # ground floor
    if ground == 'recess':
        storefront(e, u0, u1)
    else:
        stone_base(e, u0, u1)


def joints(e, u0, u1, y0, prof, off=0.0):
    """vertical panel joints (dark 3 cm strips, 1.5 m module) from y0 to the top profile."""
    u = math.ceil((u0 + 0.2) / JOINT) * JOINT
    while u < u1 - 0.2:
        h = e.h(u) - 0.2
        if h > y0 + 0.3:
            seg_box('metal_dark', e.P(u - 0.015), e.P(u + 0.015), e.n, y0, h, off, off + 0.018, ends=False)
        u += JOINT


def storefront(e, u0, u1, y1=5.8, frit=False):
    """ground storey recessed GROUND_RECESS under the panel above: glass, 1.5 m mullions, soffit, head/sill trims."""
    d = -GROUND_RECESS; hint = (e.n[0], 0, e.n[1])
    quad('glassLit_curtain', e.P3(u0, 0.15, d), e.P3(u1, 0.15, d), e.P3(u1, y1 - 0.4, d), e.P3(u0, y1 - 0.4, d), hint)
    quad('metal_panel_grey', e.P3(u0, y1 - 0.4, d), e.P3(u1, y1 - 0.4, d), e.P3(u1, y1, d), e.P3(u0, y1, d), hint)  # head panel
    quad('aluminium_band', e.P3(u0, y1, 0), e.P3(u1, y1, 0), e.P3(u1, y1, d), e.P3(u0, y1, d), (0, -1, 0))           # soffit
    seg_box('metal_dark', e.P(u0), e.P(u1), e.n, 0.0, 0.15, d, d + 0.08, ends=False)                                   # sill
    u = u0 + 0.75
    while u < u1 - 0.1:
        seg_box('metal_dark', e.P(u - 0.035), e.P(u + 0.035), e.n, 0.15, y1 - 0.4, d, d + 0.1, ends=True)
        u += JOINT
    seg_box('metal_dark', e.P(u0), e.P(u1), e.n, 3.05, 3.12, d, d + 0.08, ends=False)                                  # transom


def stone_base(e, u0, u1, y1=5.8, win_w=2.4, pitch=3.6, open_ground=False):
    """board-formed stone base, proud 0.12 m, with recessed tall windows (f8_2 / f9_0)."""
    hint = (e.n[0], 0, e.n[1]); off = 0.12; rec = -0.15
    L = u1 - u0; n = max(1, int(L / pitch))
    holes = []
    for k in range(n):
        c = u0 + L / n * (k + 0.5)
        holes.append([(c - win_w / 2, 0.3), (c + win_w / 2, 0.3), (c + win_w / 2, y1 - 0.6), (c - win_w / 2, y1 - 0.6)])
    shape2d('stone_boardformed', [[(u0, 0), (u1, 0), (u1, y1), (u0, y1)]] + holes, lambda u, y: e.P3(u, y, off), hint)
    quad('stone_boardformed', e.P3(u0, y1, 0), e.P3(u1, y1, 0), e.P3(u1, y1, off), e.P3(u0, y1, off), (0, 1, 0))
    for hl in holes:
        (ua, ya), (ub, _), (_, yb), _ = hl
        quad('glassLit_curtain', e.P3(ua, ya, rec), e.P3(ub, ya, rec), e.P3(ub, yb, rec), e.P3(ua, yb, rec), hint)
        for (pa, pb, hn) in (((ua, ya), (ub, ya), (0, 1, 0)), ((ub, yb), (ua, yb), (0, -1, 0))):
            quad('stone_boardformed', e.P3(pa[0], pa[1], off), e.P3(pb[0], pb[1], off), e.P3(pb[0], pb[1], rec), e.P3(pa[0], pa[1], rec), hn)
        for uj, sg in ((ua, 1), (ub, -1)):
            quad('stone_boardformed', e.P3(uj, ya, off), e.P3(uj, yb, off), e.P3(uj, yb, rec), e.P3(uj, ya, rec), (sg * e.t[0], 0, sg * e.t[1]))
        seg_box('metal_dark', e.P((ua + ub) / 2 - 0.03), e.P((ua + ub) / 2 + 0.03), e.n, ya, yb, rec, rec + 0.06)
        seg_box('metal_dark', e.P(ua), e.P(ub), e.n, 3.0, 3.07, rec, rec + 0.06, ends=False)


faceted_edge(eNE7)
faceted_edge(eNE8, ground='stone')
faceted_edge(eNE9, ground='stone')

# ------------------------------------------------------------------ rounded E corner (arc between SE and f7)
def arc_pt(k, y, off): p, n, w = ARC[k]; return (p[0] + n[0] * off, y, p[1] + n[1] * off)
for k in range(ARC_N):
    (p0, n0, w0), (p1, n1, w1) = ARC[k], ARC[k + 1]
    hint = ((n0[0] + n1[0]) / 2, 0, (n0[1] + n1[1]) / 2)
    for ya, yb in ((5.8, 14.8), (14.8, 23.6), (23.6, 30.4)):
        quad('metal_panel_grey', arc_pt(k, ya, 0), arc_pt(k + 1, ya, 0), arc_pt(k + 1, yb, FO * w1), arc_pt(k, yb, FO * w0), hint)
        if w0 + w1 > 0:
            quad('metal_panel_grey', arc_pt(k, yb, FO * w0), arc_pt(k + 1, yb, FO * w1), arc_pt(k + 1, yb, 0), arc_pt(k, yb, 0), (0, -1, 0))
        d0, d1 = FO * w0 + 0.06, FO * w1 + 0.06
        quad('aluminium_band', arc_pt(k, yb - 0.07, max(d0, 0.1)), arc_pt(k + 1, yb - 0.07, max(d1, 0.1)), arc_pt(k + 1, yb + 0.07, max(d1, 0.1)), arc_pt(k, yb + 0.07, max(d0, 0.1)), hint)
        quad('aluminium_band', arc_pt(k, yb + 0.07, 0), arc_pt(k + 1, yb + 0.07, 0), arc_pt(k + 1, yb + 0.07, max(d1, 0.1)), arc_pt(k, yb + 0.07, max(d0, 0.1)), (0, 1, 0))
        quad('aluminium_band', arc_pt(k, yb - 0.07, 0), arc_pt(k + 1, yb - 0.07, 0), arc_pt(k + 1, yb - 0.07, max(d1, 0.1)), arc_pt(k, yb - 0.07, max(d0, 0.1)), (0, -1, 0))
    quad('metal_panel_grey', arc_pt(k, FY[-1], 0), arc_pt(k + 1, FY[-1], 0), arc_pt(k + 1, 35.0, 0), arc_pt(k, 35.0, 0), hint)
    # ground storey: recessed glazing following the curve, soffit
    d = -GROUND_RECESS
    quad('glassLit_curtain', arc_pt(k, 0.15, d), arc_pt(k + 1, 0.15, d), arc_pt(k + 1, 5.4, d), arc_pt(k, 5.4, d), hint)
    quad('metal_panel_grey', arc_pt(k, 5.4, d), arc_pt(k + 1, 5.4, d), arc_pt(k + 1, 5.8, d), arc_pt(k, 5.8, d), hint)
    quad('aluminium_band', arc_pt(k, 5.8, 0), arc_pt(k + 1, 5.8, 0), arc_pt(k + 1, 5.8, d), arc_pt(k, 5.8, d), (0, -1, 0))
    if k % 2 == 0:
        p, n, _ = ARC[k]
        seg_box('metal_dark', (p[0] - n[1] * 0.035, p[1] + n[0] * 0.035), (p[0] + n[1] * 0.035, p[1] - n[0] * 0.035), n, 0.15, 5.4, d, d + 0.1)
# roof coping over the arc
for k in range(ARC_N):
    quad('aluminium_band', arc_pt(k, 35.12, -0.25), arc_pt(k + 1, 35.12, -0.25), arc_pt(k + 1, 35.12, 0.1), arc_pt(k, 35.12, 0.1), (0, 1, 0))
    quad('aluminium_band', arc_pt(k, 34.95, 0.1), arc_pt(k + 1, 34.95, 0.1), arc_pt(k + 1, 35.12, 0.1), arc_pt(k, 35.12, 0.1), (ARC[k][1][0], 0, ARC[k][1][1]))


# ================================================================== SE face (Columbus Ave) with the rounded glazed cut-out
def se_face():
    e = eSE; L = LSE; H = 35.0; D = 0.6; hint = (e.n[0], 0, e.n[1])
    r, x0, yTop, xTopR, xBotR, yKnee = 1.3, 1.0, 14.8, 6.4, 9.1, 5.8     # back-projected on the f6_0 pose
    path = []
    def arc(cx, cy, rad, q0, q1, n=6):
        for k in range(n + 1):
            q = q0 + (q1 - q0) * k / n; path.append((cx + rad * math.cos(q), cy + rad * math.sin(q)))
    path.append((x0, 0.0))
    arc(x0 + r, yTop - r, r, math.pi, math.pi / 2)
    arc(xTopR - r, yTop - r, r, math.pi / 2, -0.25, 6)
    p0 = path[-1]; dir0 = (math.sin(0.25), -math.cos(0.25))
    B0, B1, B2, B3 = p0, (p0[0] + dir0[0] * 4.2, p0[1] + dir0[1] * 4.2), (xBotR - 3.2, yKnee), (xBotR - 0.6, yKnee)
    for k in range(1, 15):
        t = k / 14; m = 1 - t
        path.append((m ** 3 * B0[0] + 3 * m * m * t * B1[0] + 3 * m * t * t * B2[0] + t ** 3 * B3[0],
                     m ** 3 * B0[1] + 3 * m * m * t * B1[1] + 3 * m * t * t * B2[1] + t ** 3 * B3[1]))
    arc(xBotR - 0.6, yKnee - 0.6, 0.6, math.pi / 2, 0, 3)
    path.append((xBotR, 0.0))
    # dedupe consecutive points
    pp = [path[0]]
    for q in path[1:]:
        if dist(q, pp[-1]) > 1e-3: pp.append(q)
    path = pp
    post = 0.25
    # wall = rectangle minus cut-out minus ground recess right of the post
    outline = [(0.0, 0.0)] + path + [(xBotR + post, 0.0), (xBotR + post, FY[0]), (L, FY[0]), (L, H), (0.0, H)]
    shape2d('metal_panel_grey', [outline], lambda u, y: e.P3(u, y, 0.0), hint)
    # cut-out reveal (aluminium) and proud frame lip (0.28 wide, 5 cm proud)
    for k in range(len(path) - 1):
        (u0, y0), (u1, y1) = path[k], path[k + 1]
        quad('aluminium_band', e.P3(u0, y0, 0.05), e.P3(u1, y1, 0.05), e.P3(u1, y1, -D), e.P3(u0, y0, -D), None)
        dl = math.hypot(u1 - u0, y1 - y0) or 1; ou, oy = -(y1 - y0) / dl * 0.28, (u1 - u0) / dl * 0.28
        quad('aluminium_band', e.P3(u0, y0, 0.05), e.P3(u1, y1, 0.05), e.P3(u1 + ou, y1 + oy, 0.05), e.P3(u0 + ou, y0 + oy, 0.05), hint)
    # make reveal double-facing: inward normal of the opening is towards its centre
    # (handled by hint=None + the inside reveal copy below)
    for k in range(len(path) - 1):
        (u0, y0), (u1, y1) = path[k], path[k + 1]
        quad('aluminium_band', e.P3(u0, y0, -D), e.P3(u1, y1, -D), e.P3(u1, y1, 0.05), e.P3(u0, y0, 0.05), None)
    # recessed curtain wall: glass + 1.5 m mullions + transoms at the floor lines (4 storeys, f6_0)
    gl = [(path[0][0], 0.0)] + path[1:]
    shape2d('glass_cutout_neutral', [gl], lambda u, y: e.P3(u, y, -D), hint)
    def right_at(y):
        xr = x0
        for i in range(len(path) - 1):
            (ua, ya), (ub, yb) = path[i], path[i + 1]
            if (ya - y) * (yb - y) <= 0 and ya != yb:
                xr = max(xr, ua + (ub - ua) * (y - ya) / (yb - ya))
        return xr
    u = x0 + JOINT
    while u < xBotR - 0.2:
        # mullion from 0 up to where the opening edge passes u
        ytop = 0.0
        for i in range(len(path) - 1):
            (ua, ya), (ub, yb) = path[i], path[i + 1]
            if (ua - u) * (ub - u) <= 0 and ua != ub and i > 0:
                ytop = max(ytop, ya + (yb - ya) * (u - ua) / (ub - ua))
        if ytop > 0.5:
            seg_box('aluminium_band', e.P(u - 0.04), e.P(u + 0.04), e.n, 0.0, ytop, -D, -D + 0.12)
        u += JOINT
    for y in (4.0, FY[0] - 0.1, FY[1]) + (FY[2] - 0.05,):
        xr = right_at(y + 0.01) if y > yKnee else xBotR
        if y < yTop: seg_box('aluminium_band', e.P(x0), e.P(xr), e.n, y - 0.06, y + 0.06, -D, -D + 0.12, ends=False, bottom=True)
    # white frit row on the ground storey (5 bays)
    nb = 5; fw = (xBotR - x0 - 0.3) / nb
    for b in range(nb):
        ua = x0 + 0.15 + b * fw + 0.08; ub = ua + fw - 0.16
        quad('frit_white', e.P3(ua, 4.0, -D + 0.04), e.P3(ub, 4.0, -D + 0.04), e.P3(ub, 5.5, -D + 0.04), e.P3(ua, 5.5, -D + 0.04), hint)
    # floor bands, interrupted by the opening
    for y in FY[1:] + [35.0]:
        ua = (x0 if y >= yTop else right_at(y)) + 0.35
        if y >= 34.9: continue
        seg_box('aluminium_band', e.P(ua), e.P(L), e.n, y - 0.07, y + 0.07, 0.0, 0.1, ends=True, bottom=True)
    seg_box('aluminium_band', e.P(xBotR + post), e.P(L), e.n, FY[0] - 0.07, FY[0] + 0.07, 0.0, 0.1, ends=True, bottom=True)
    # panel joints (not across the opening)
    u = JOINT
    while u < L - 0.2:
        y0 = FY[0] if u > xBotR + post else (right_y(path, u) if u > x0 else 0.0)
        seg_box('metal_dark', e.P(u - 0.015), e.P(u + 0.015), e.n, y0 + 0.3, H - 0.2, 0.0, 0.018, ends=False)
        u += JOINT
    # ground storey right of the post: recessed dark glazing (spec: glass strip 11-21 m)
    storefront(e, xBotR + post, L)
    # S corner trim (rounded aluminium, f6_0)
    cyl('aluminium_band', e.a[0], 0.0, e.a[1], 0.16, 35.0, 8, cap=False)
    # coping
    seg_box('aluminium_band', e.P(0), e.P(L), e.n, 34.95, 35.12, -0.25, 0.1, ends=False)


def right_y(path, u):
    """height of the cut-out top edge above u (opening spans the ground)."""
    yt = 0.0
    for i in range(1, len(path) - 1):
        (ua, ya), (ub, yb) = path[i], path[i + 1]
        if (ua - u) * (ub - u) <= 0 and ua != ub:
            yt = max(yt, ya + (yb - ya) * (u - ua) / (ub - ua))
    return yt

se_face()


# ================================================================== other lab faces
def plain_edge(e, y0=0.0, base=None, bands=True, joint=True):
    hint = (e.n[0], 0, e.n[1])
    prof = e.top_profile(0.0, e.L)
    shape2d('metal_panel_grey', [[(0.0, y0), (e.L, y0)] + [(u, h) for u, h in reversed(prof)]], lambda u, y: e.P3(u, y, 0), hint)
    top = min(h for _, h in prof)
    if bands:
        for y in FY + [35.0]:
            if y <= y0 + 0.4 or y > top - 0.6: continue
            seg_box('aluminium_band', e.P(0), e.P(e.L), e.n, y - 0.07, y + 0.07, 0.0, 0.1, ends=True, bottom=True)
    if joint: joints(e, 0.0, e.L, max(y0, FY[0]), prof)
    # coping along flat tops
    for i in range(len(prof) - 1):
        (ua, ha), (ub, hb) = prof[i], prof[i + 1]
        if abs(ha - hb) < 0.05:
            seg_box('aluminium_band', e.P(ua), e.P(ub), e.n, ha - 0.05, ha + 0.12, -0.25, 0.1, ends=False)

# lab SW face above the atrium roof (seen from the plaza over the drum)
for e in SHARED:
    plain_edge(e, y0=ATR_ROOF - 0.6)
# NW jog + NW faces: panels with a stone base (no street reference: assumed like f9)
for e in (eNW, eNW2):
    plain_edge(e, y0=FY[0])
    stone_base(e, 0.0, e.L)
# louvre screens in front of the mechanical well (NW end, 35.4-40 m)
for e in (eNW, eNW2, eNE10):
    seg_box('metal_dark', e.P(0), e.P(e.L), e.n, 35.4, 39.9, 0.05, 0.2, ends=False)
    y = 35.6
    while y < 39.8:
        seg_box('mech_grey', e.P(0), e.P(e.L), e.n, y, y + 0.08, 0.2, 0.32, ends=False, bottom=True); y += 0.45
for e in SMALL:
    plain_edge(e, y0=0.0, bands=False, joint=False)

# f10: full-height curtain wall (glass stair / lab tower at the NW end, seen obliquely in f8_2 / f9_0)
def curtain_edge(e, y0, y1, mod=JOINT, transoms=None, glass='glass_ribbon_blue'):
    hint = (e.n[0], 0, e.n[1])
    quad(glass, e.P3(0, y0, -0.1), e.P3(e.L, y0, -0.1), e.P3(e.L, y1, -0.1), e.P3(0, y1, -0.1), hint)
    n = max(1, round(e.L / mod))
    yz = max(y0, min(y1, 12.0))
    for k in range(n + 1):
        u = e.L * k / n
        if yz > y0: seg_box('metal_dark', e.P(max(0, u - 0.04)), e.P(min(e.L, u + 0.04)), e.n, y0, yz, -0.1, 0.08)
        if (k % 2 == 0 or k == n) and y1 > yz: seg_box('metal_dark', e.P(max(0, u - 0.04)), e.P(min(e.L, u + 0.04)), e.n, yz, y1, -0.1, 0.08)
    transoms = [y for y in transoms if y <= 12.0 or any(abs(y - f) < 0.01 for f in FY + [35.4, 37.6])]
    for y in transoms:
        seg_box('metal_dark', e.P(0), e.P(e.L), e.n, y - 0.05, y + 0.05, -0.1, 0.06, ends=False, bottom=True)
tr = []
for k in range(len(FY) - 1):
    tr += [FY[k], FY[k] + (FY[k + 1] - FY[k]) / 2]
tr += [FY[-1], 33.0, 35.4]
curtain_edge(eNE10, FY[0], 35.4, transoms=tr)
# the jog face (SE-facing end of the glass tower, closing the service drive view in f9_0 / f8_2): glazed to the ground
curtain_edge(eJOG, 0.0, 39.9, transoms=[3.0] + tr + [37.6])
seg_box('aluminium_band', eJOG.P(0), eJOG.P(eJOG.L), eJOG.n, 39.9, 40.1, -0.25, 0.25, ends=False)
stone_base(eNE10, 0.0, eNE10.L)
seg_box('aluminium_band', eNE10.P(0), eNE10.P(eNE10.L), eNE10.n, 39.9, 40.1, -0.25, 0.25, ends=False)

# f5: plaza side of the lab block (SW notch): glazed ground storey with entrance doors, panels above
def f5_face():
    e = eSW5; hint = (e.n[0], 0, e.n[1])
    plain_edge(e, y0=FY[0])
    quad('glassLit_curtain', e.P3(0.4, 0, -0.3), e.P3(e.L - 0.4, 0, -0.3), e.P3(e.L - 0.4, 5.4, -0.3), e.P3(0.4, 5.4, -0.3), hint)
    quad('metal_panel_grey', e.P3(0.4, 5.4, -0.3), e.P3(e.L - 0.4, 5.4, -0.3), e.P3(e.L - 0.4, 5.8, -0.3), e.P3(0.4, 5.8, -0.3), hint)
    quad('aluminium_band', e.P3(0, 5.8, 0), e.P3(e.L, 5.8, 0), e.P3(e.L, 5.8, -0.3), e.P3(0, 5.8, -0.3), (0, -1, 0))
    u = 0.4
    while u <= e.L - 0.35:
        seg_box('metal_dark', e.P(u - 0.04), e.P(u + 0.04), e.n, 0, 5.4, -0.3, -0.18); u += 3.0
    seg_box('metal_dark', e.P(0.4), e.P(e.L - 0.4), e.n, 3.0, 3.08, -0.3, -0.2, ends=False)
    c = e.L * 0.35
    seg_box('aluminium_band', e.P(c - 1.6), e.P(c + 1.6), e.n, 2.6, 2.85, -0.3, -0.12)            # door head
    seg_box('metal_dark', e.P(c - 0.03), e.P(c + 0.03), e.n, 0.0, 2.6, -0.3, -0.2)                 # door meeting stile
    seg_box('aluminium_band', e.P(c - 1.9), e.P(c + 1.9), e.n, 3.3, 3.5, -0.3, 1.8, bottom=True)   # canopy
f5_face()


# ================================================================== lab roofs, mechanical well, roof equipment
def clip_half(poly, nx, nz, c):
    """keep part with nx*x + nz*z <= c"""
    out = []
    for i in range(len(poly)):
        p, q = poly[i], poly[(i + 1) % len(poly)]
        fp, fq = nx * p[0] + nz * p[1] - c, nx * q[0] + nz * q[1] - c
        if fp <= 0: out.append(p)
        if fp * fq < 0:
            t = fp / (fp - fq); out.append(lerp2(p, q, t))
    return out

def offset_poly(poly, d):
    """inset (d<0) / outset a simple polygon by moving each edge along its outward normal (miter)."""
    n = len(poly); out = []
    ccw = sum(poly[i][0] * poly[(i + 1) % n][1] - poly[(i + 1) % n][0] * poly[i][1] for i in range(n)) > 0
    def nrm(a, b):
        tx, tz = b[0] - a[0], b[1] - a[1]; L = math.hypot(tx, tz) or 1
        return (tz / L, -tx / L) if ccw else (-tz / L, tx / L)
    for i in range(n):
        a, b, c = poly[i - 1], poly[i], poly[(i + 1) % n]
        n1, n2 = nrm(a, b), nrm(b, c)
        m = (n1[0] + n2[0], n1[1] + n2[1]); ml = math.hypot(*m) or 1
        cosh = (m[0] * n1[0] + m[1] * n1[1]) / ml
        k = d / max(cosh, 0.3)
        out.append((b[0] + m[0] / ml * k, b[1] + m[1] / ml * k))
    return out

def flat(mat, poly, y, holes=()):
    shape2d(mat, [list(poly)] + [list(h) for h in holes], lambda u, v: (u, y, v), (0, 1, 0))

def clean(poly, e=0.2):
    out = []
    for p in poly:
        if not out or dist(p, out[-1]) > e: out.append(p)
    if len(out) > 2 and dist(out[0], out[-1]) <= e: out.pop()
    return out

LAB_R = []
for q in LAB:
    if near(q, E_CORNER, 0.05): LAB_R += [p for p, _, _ in ARC]
    else: LAB_R.append(tuple(q))
for s0, s1 in ((-1e9, S_WELL), (S_WELL, S_SLOPE0), (S_SLOPE0, S_SLOPE1), (S_SLOPE1, 1e9)):
    poly = clip_half(LAB_R, UX, UZ, s1)
    poly = clip_half(poly, -UX, -UZ, -s0)
    poly = clean(poly)
    if len(poly) < 3: continue
    if s1 == S_WELL:
        inset = offset_poly(poly, -0.45)
        flat('roof_membrane_white', inset, 33.0)
        for i in range(len(inset)):
            a, b = inset[i], inset[(i + 1) % len(inset)]
            m = lerp2(a, b, 0.5); c = (sum(p[0] for p in inset) / len(inset), sum(p[1] for p in inset) / len(inset))
            quad('metal_panel_grey', (a[0], 33, a[1]), (b[0], 33, b[1]), (b[0], 40, b[1]), (a[0], 40, a[1]), (c[0] - m[0], 0, c[1] - m[1]))
        flat('aluminium_band', poly, 40.0, [inset])
        continue
    shape2d('roof_membrane_white', [poly], lambda u, v: (u, roofH(sOf(u, v)), v), (0, 1, 0))

# mechanical well equipment (BPDA + aerial): 2 cooling towers, AHU, exhaust stacks
axis = math.atan2(-UZ, UX)
def at(s, w): return (UX * s + UZ * w, UZ * s - UX * w)
def mid(s):
    a = b = None; w = -40.0
    while w <= 40:
        q = at(s, w)
        if point_in_poly(q[0], q[1], LAB):
            if a is None: a = w
            b = w
        w += 0.5
    return 0.0 if a is None else (a + b) / 2
for dw in (-4.5, 4.5):
    q = at(272, mid(272) + dw)
    box3('mech_grey', (q[0], 33.0, q[1]), (6.0, 4.2, 4.4), yaw=math.atan2(-UZ, UX))
    for kk in (-1, 1):
        f = (q[0] + UX * kk * 1.5, q[1] + UZ * kk * 1.5)
        cyl('mech_grey', f[0], 37.2, f[1], 1.25, 1.0, 14)
        cyl('metal_dark', f[0], 38.2, f[1], 1.1, 0.02, 14)
q = at(280, mid(280)); box3('mech_grey', (q[0], 33.0, q[1]), (8.0, 2.6, 3.0), yaw=math.atan2(-UZ, UX))
for x, z, h, r in ((165.5, 216.7, 42.2, 0.45), (166.7, 216.0, 42.2, 0.45), (166.9, 217.4, 42.2, 0.45), (178.6, 218.4, 41.3, 0.5), (161.9, 216.4, 40.2, 0.4)):
    cyl('mech_grey', x, 33.0, z, r, h - 33.3, 10)
    cyl('aluminium_band', x, h - 0.3, z, r * 1.25, 0.3, 10)
# low units on the 39.5 m roof and the 35 m SE roof (aerial: light grey boxes)
for s, w, sz in ((296.0, 0.0, (6.0, 1.6, 3.0)), (310.0, -3.0, (3.0, 1.2, 2.4)), (330.0, 2.0, (4.0, 1.4, 2.6))):
    q = at(s, mid(s) + w); box3('mech_grey', (q[0], roofH(s) - 0.05, q[1]), sz, yaw=math.atan2(-UZ, UX))


# ================================================================== the atrium drum (fin screen, glass, shoulder)
def smooth_resample(pts, iters, step):
    p = [tuple(q) for q in pts]
    for _ in range(iters):
        o = [p[0]]
        for i in range(len(p) - 1): o += [lerp2(p[i], p[i + 1], 0.25), lerp2(p[i], p[i + 1], 0.75)]
        o.append(p[-1]); p = o
    out = [p[0]]; acc = 0.0
    for i in range(1, len(p)):
        a = out[-1]; b = p[i]; L = dist(a, b)
        while acc + L >= step:
            t = (step - acc) / L; q = lerp2(a, b, t); out.append(q); a = q; L = dist(a, b); acc = 0.0
        acc += L
    if acc > step * 0.3: out.append(p[-1])
    else: out[-1] = p[-1]
    return out

outer = [q for i, q in enumerate(FULL[11:42]) if i != 24 - 11]
C = smooth_resample(outer, 3, 0.36)
NC = []
for i in range(len(C)):
    a, b = C[max(0, i - 1)], C[min(len(C) - 1, i + 1)]
    tx, tz = b[0] - a[0], b[1] - a[1]; L = math.hypot(tx, tz) or 1
    NC.append((tz / L, -tx / L))
m_ = len(C) // 2
if point_in_poly(C[m_][0] + NC[m_][0] * 0.8, C[m_][1] + NC[m_][1] * 0.8, FULL): NC = [(-n[0], -n[1]) for n in NC]
TC = [(n[1], -n[0]) for n in NC]
cum = [0.0]
for i in range(1, len(C)): cum.append(cum[-1] + dist(C[i - 1], C[i]))
def at3(i, d, y): return (C[i][0] + NC[i][0] * d, y, C[i][1] + NC[i][1] * d)
def endW(i): return min(1.0, cum[i] / 3, (cum[-1] - cum[i]) / 3)

PROF = [(-0.65, 5.8), (-0.2, 7.6), (0.2, 9.6), (0.45, 11.8), (0.58, 14.2), (0.6, 16.6), (0.55, 19.0), (0.47, 21.3), (0.4, 23.4), (0.4, 24.8)]
for k in range(1, 9):
    q = k / 8 * math.pi / 2; PROF.append((-3.1 + 3.5 * math.cos(q), 24.8 + 3.5 * math.sin(q)))
GL, GL0 = -1.2, -3.2
def dAt(d, w): return GL + (d - GL) * w
SLABS = [10.4, 14.8, 19.2, 23.6]
MSTEP = 4                     # every 4th node (~1.45 m): curtain-wall mullion

# coarser stations for the large surfaces (glass, soffits): every 2nd node
ST = list(range(0, len(C), 2))
if ST[-1] != len(C) - 1: ST.append(len(C) - 1)
for a_, b_ in zip(ST[:-1], ST[1:]):
    w0, w1 = endW(a_), endW(b_)
    nO = (NC[a_][0], 0, NC[a_][1])
    g00, g01 = GL + (GL0 - GL) * w0, GL + (GL0 - GL) * w1
    quad('glassLit_curtain', at3(a_, g00, 0.0), at3(b_, g01, 0.0), at3(b_, g01, 5.8), at3(a_, g00, 5.8), nO)
    quad('fin_charcoal', at3(a_, g00, 5.8), at3(b_, g01, 5.8), at3(b_, dAt(-0.65, w1), 5.8), at3(a_, dAt(-0.65, w0), 5.8), (0, -1, 0))
    quad('glass_atrium_clear', at3(a_, GL, 5.8), at3(b_, GL, 5.8), at3(b_, GL, 27.4), at3(a_, GL, 27.4), nO)
    quad('glassLit_interior', at3(a_, GL - 4.2, 5.8), at3(b_, GL - 4.2, 5.8), at3(b_, GL - 4.2, 27.4), at3(a_, GL - 4.2, 27.4), nO)
    for y in [5.8] + SLABS:
        quad('metal_dark', at3(a_, GL - 0.08, y - 0.45), at3(b_, GL - 0.08, y - 0.45), at3(b_, GL - 0.08, y), at3(a_, GL - 0.08, y), nO)   # slab edge + spandrel
        quad('wood_soffit', at3(a_, GL - 0.3, y - 0.45), at3(b_, GL - 0.3, y - 0.45), at3(b_, GL - 4.0, y - 0.45), at3(a_, GL - 4.0, y - 0.45), (0, -1, 0))
# curtain-wall mullions behind the fins (upper glazing) and of the recessed ground storey
for i in range(0, len(C), MSTEP):
    w = endW(i); t, n = TC[i], NC[i]
    p = C[i]
    a = (p[0] - t[0] * 0.03, p[1] - t[1] * 0.03); b = (p[0] + t[0] * 0.03, p[1] + t[1] * 0.03)
    seg_box('metal_dark', a, b, n, 5.8, 12.0, GL - 0.02, GL + 0.05, ends=False)   # zone C: none (behind the fins)
    g0 = GL + (GL0 - GL) * w
    seg_box('aluminium_band', a, b, n, 0.0, 5.8, g0 - 0.02, g0 + 0.08, ends=True)
# zone A: ground-storey transom (2.95 m) and base sill of the recessed drum glazing
for a_, b_ in zip(ST[:-1], ST[1:]):
    g0 = GL + (GL0 - GL) * endW(a_); g1 = GL + (GL0 - GL) * endW(b_); nO = (NC[a_][0], 0, NC[a_][1])
    for y0_, y1_, dd in ((2.92, 3.0, 0.07), (0.0, 0.14, 0.1)):
        quad('metal_dark', at3(a_, g0 + dd, y0_), at3(b_, g1 + dd, y0_), at3(b_, g1 + dd, y1_), at3(a_, g0 + dd, y1_), nO)
        quad('metal_dark', at3(a_, g0, y1_), at3(b_, g1, y1_), at3(b_, g1 + dd, y1_), at3(a_, g0 + dd, y1_), (0, 1, 0))
# solid rolled shoulder behind the fins (25.5 m onto the roof)
sh = [pq for pq in PROF if pq[1] >= 25.5]
for a_, b_ in zip(ST[:-1], ST[1:]):
    w0, w1 = endW(a_), endW(b_)
    for k in range(len(sh) - 1):
        (da_, ya_), (db_, yb_) = sh[k], sh[k + 1]
        quad('fin_charcoal', at3(a_, dAt(da_ - 0.2, w0), ya_), at3(b_, dAt(da_ - 0.2, w1), ya_), at3(b_, dAt(db_ - 0.2, w1), yb_), at3(a_, dAt(db_ - 0.2, w0), yb_), (NC[a_][0], 0.6, NC[a_][1]))
# horizontal floor bands across the fin screen (slab + spandrel zone, f5_0 / f3_1): a solid charcoal band at the fins'
# centre line, 0.55 below to 0.3 above each slab
def prof_d(y):
    for (d0, y0), (d1, y1) in zip(PROF[:-1], PROF[1:]):
        if y0 <= y <= y1: return d0 + (d1 - d0) * (y - y0) / (y1 - y0)
    return PROF[-1][0]
for ys in SLABS:
    ya_, yb_ = ys - 0.55, ys + 0.3
    for a_, b_ in zip(ST[:-1], ST[1:]):
        w0, w1 = endW(a_), endW(b_)
        if w0 + w1 < 0.1: continue
        quad('fin_charcoal', at3(a_, dAt(prof_d(ya_), w0), ya_), at3(b_, dAt(prof_d(ya_), w1), ya_), at3(b_, dAt(prof_d(yb_), w1), yb_), at3(a_, dAt(prof_d(yb_), w0), yb_), (NC[a_][0], 0, NC[a_][1]))
# fins: thin bronze plates (double-sided), 0.32 m deep, swept along the profile, one per node (0.36 m pitch)
DEP = 0.32
for i in range(len(C)):
    w = endW(i)
    if w <= 0.05: continue
    n = NC[i]
    pts = [(C[i][0] + n[0] * dAt(d, w), y, C[i][1] + n[1] * dAt(d, w)) for d, y in PROF]
    for k in range(len(PROF) - 1):
        (d0, y0), (d1, y1) = PROF[k], PROF[k + 1]
        dd = math.hypot(d1 - d0, y1 - y0) or 1
        pn, py = (y1 - y0) / dd, -(d1 - d0) / dd     # profile normal (outward / up)
        def off(p, s): return (p[0] + n[0] * pn * DEP * s, p[1] + py * DEP * s, p[2] + n[1] * pn * DEP * s)
        a, b = pts[k], pts[k + 1]
        A('fin_charcoal').poly([off(a, 0.5), off(b, 0.5), off(b, -0.5), off(a, -0.5)], (TC[i][0], 0, TC[i][1]))
# atrium roof + skylights
roofPoly = [(203.8, 252.8), (202.1, 253.7), (200.2, 254.9)]
for i in range(0, len(C), 3):
    p = at3(i, dAt(-3.0, endW(i)), 0); roofPoly.append((p[0], p[2]))
p = at3(len(C) - 1, GL, 0); roofPoly.append((p[0], p[2]))
roofPoly += [(162.2, 220.5), (163.6, 218.3), (175.5, 225.4), (185.3, 233.0), (191.3, 238.3), (198.0, 245.9), (202.0, 250.4)]
flat('roof_membrane_white', clean(roofPoly, 0.05), ATR_ROOF)
ang = math.atan2(-UZ, UX)
for x, z, a, b in ((173.4, 229.6, 8, 9), (184.6, 238.4, 10.5, 11), (193.0, 246.6, 8, 9)):
    # low faceted lozenge skylight (~1 m) on an aluminium curb, ridge bar
    nseg = 12
    ring = []
    for k in range(nseg):
        q = 2 * math.pi * k / nseg; lx, lz = a / 2 * math.cos(q), b / 2 * math.sin(q)
        ring.append((x + lx * math.cos(ang) + lz * math.sin(ang), z - lx * math.sin(ang) + lz * math.cos(ang)))
    y0 = ATR_ROOF + 0.35
    for k in range(nseg):
        p0, p1 = ring[k], ring[(k + 1) % nseg]
        quad('aluminium_band', (p0[0], ATR_ROOF, p0[1]), (p1[0], ATR_ROOF, p1[1]), (p1[0], y0, p1[1]), (p0[0], y0, p0[1]), ((p0[0] + p1[0]) / 2 - x, 0, (p0[1] + p1[1]) / 2 - z))
        m0 = lerp2((x, z), p0, 0.55); m1 = lerp2((x, z), p1, 0.55)
        quad('glass_ribbon_blue', (p0[0], y0, p0[1]), (p1[0], y0, p1[1]), (m1[0], y0 + 0.65, m1[1]), (m0[0], y0 + 0.65, m0[1]), (0, 1, 0))
    flat('glass_ribbon_blue', [lerp2((x, z), p, 0.55) for p in ring], y0 + 0.65)
    r0 = (x - math.cos(ang) * a * 0.3, z + math.sin(ang) * a * 0.3); r1 = (x + math.cos(ang) * a * 0.3, z - math.sin(ang) * a * 0.3)
    nn = (math.sin(ang), math.cos(ang))
    seg_box('aluminium_band', r0, r1, nn, y0 + 0.65, y0 + 0.75, -0.05, 0.05)
# straight glazed connectors at both ends of the drum
def glass_wall(pts, y0, y1):
    for i in range(len(pts) - 1):
        e = Edge(pts[i], pts[i + 1], FULL)
        quad('glassLit_curtain', e.P3(0, y0), e.P3(e.L, y0), e.P3(e.L, y1), e.P3(0, y1), (e.n[0], 0, e.n[1]))
        nm = max(1, round(e.L / JOINT))
        for k in range(nm + 1):
            u = e.L * k / nm
            seg_box('metal_dark', e.P(max(0, u - 0.035)), e.P(min(e.L, u + 0.035)), e.n, y0, y1, 0.0, 0.08)
        for y in [y0 + 0.1, 3.0] + [yy for yy in FY if yy < y1] + [y1 - 0.15]:
            seg_box('metal_dark', e.P(0), e.P(e.L), e.n, y - 0.05, y + 0.05, 0.0, 0.07, ends=False, bottom=True)
e0 = at3(0, GL, 0); e1 = at3(len(C) - 1, GL, 0)
glass_wall([(203.8, 252.8), (202.1, 253.7), (200.2, 254.9), (e0[0], e0[2])], 0.0, ATR_ROOF)
glass_wall([(e1[0], e1[2]), (161.3, 221.8), (162.2, 220.5), (163.6, 218.3)], 0.0, ATR_ROOF)
# main plaza entrance (recess between drum and lab block): door head + canopy
ent = Edge((202.1, 253.7), (200.2, 254.9), FULL)
seg_box('aluminium_band', ent.P(-0.2), ent.P(ent.L + 0.2), ent.n, 2.7, 2.95, 0.0, 0.2)
seg_box('aluminium_band', ent.P(-1.2), ent.P(ent.L + 1.2), ent.n, 4.2, 4.4, 0.0, 2.4, bottom=True)
seg_box('metal_dark', ent.P(ent.L / 2 - 0.03), ent.P(ent.L / 2 + 0.03), ent.n, 0.0, 2.7, 0.0, 0.1)
# west entry (Ruggles / bridge side) and Caffe Strega (south apex) door heads in the recessed ground glazing
def door_at(x, z):
    bi = min(range(len(C)), key=lambda i: dist(C[i], (x, z)))
    i0, i1 = max(0, bi - 4), min(len(C) - 1, bi + 4)
    for i in range(i0, i1):
        g0 = GL + (GL0 - GL) * endW(i); g1 = GL + (GL0 - GL) * endW(i + 1)
        quad('aluminium_band', at3(i, g0 + 0.15, 2.6), at3(i + 1, g1 + 0.15, 2.6), at3(i + 1, g1 + 0.15, 2.85), at3(i, g0 + 0.15, 2.85), (NC[i][0], 0, NC[i][1]))
        quad('aluminium_band', at3(i, g0 + 0.15, 2.85), at3(i + 1, g1 + 0.15, 2.85), at3(i + 1, g1, 2.85), at3(i, g0, 2.85), (0, 1, 0))
    # door leaves: stiles at the jambs, the meeting stiles and mid rails (zone A)
    for i in (i0, bi - 2, bi, bi + 2, i1):
        g = GL + (GL0 - GL) * endW(i); t, nn = TC[i], NC[i]; p = at3(i, g, 0)
        seg_box('aluminium_band', (p[0] - t[0] * 0.06, p[2] - t[1] * 0.06), (p[0] + t[0] * 0.06, p[2] + t[1] * 0.06), nn, 0.0, 2.6, 0.0, 0.12)
    for i in range(i0, i1):
        g0 = GL + (GL0 - GL) * endW(i); g1 = GL + (GL0 - GL) * endW(i + 1)
        quad('aluminium_band', at3(i, g0 + 0.1, 1.0), at3(i + 1, g1 + 0.1, 1.0), at3(i + 1, g1 + 0.1, 1.08), at3(i, g0 + 0.1, 1.08), (NC[i][0], 0, NC[i][1]))
    return bi
door_at(149.0, 231.0)
cafeI = door_at(181.0, 264.4)

def letters(text, p, n, h, mat):
    """extruded text (Blender font) set on the facade at p (game coords) facing plan normal n, cap height ~h."""
    cu = bpy.data.curves.new('tmp_text', 'FONT'); cu.body = text; cu.size = h * 1.35; cu.extrude = 0.015
    cu.align_x = 'CENTER'; cu.align_y = 'BOTTOM'
    ob = bpy.data.objects.new('tmp_text', cu); bpy.context.scene.collection.objects.link(ob)
    dg = bpy.context.evaluated_depsgraph_get(); me = ob.evaluated_get(dg).to_mesh()
    right = (n[1], 0.0, -n[0])
    for poly in me.polygons:
        pts = []
        for vi in poly.vertices:
            v = me.vertices[vi].co
            pts.append((p[0] + right[0] * v.x + n[0] * (v.z + 0.03), p[1] + v.y, p[2] + right[2] * v.x + n[1] * (v.z + 0.03)))
        nl = poly.normal
        A(mat).poly(pts, (right[0] * nl.x + n[0] * nl.z, nl.y, right[2] * nl.x + n[1] * nl.z))
    ob.evaluated_get(dg).to_mesh_clear(); bpy.data.objects.remove(ob); bpy.data.curves.remove(cu)

# 'Caffe Strega' letters over the cafe door at the south apex (kept from the round-2 module: owner photos)
letters('Caff\u00e9 Strega', at3(cafeI, GL0 + 0.12, 3.4), NC[cafeI], 0.55, 'aluminium_band')


# ================================================================== write Blender objects
def build_objects():
    # wipe the old (JS-import) content
    for o in list(bpy.data.objects): bpy.data.objects.remove(o, do_unlink=True)
    for m in list(bpy.data.meshes): bpy.data.meshes.remove(m)
    for m in list(bpy.data.materials):
        if m.name not in MATS: bpy.data.materials.remove(m)
    col = bpy.context.scene.collection
    stats = {}
    for name, acc in ACC.items():
        if not acc.f: continue
        mat = make_material(name)
        me = bpy.data.meshes.new('isec_' + name)
        verts = [(p[0], -p[2], p[1]) for p in acc.v]
        me.from_pydata(verts, [], acc.f)
        me.validate(clean_customdata=False)
        bm = bmesh.new(); bm.from_mesh(me)
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=0.002)
        uvl = bm.loops.layers.uv.new('UVMap')
        for f in bm.faces:
            n = f.normal
            for l in f.loops:
                co = l.vert.co
                if abs(n.z) > 0.7: uv = (co.x / 4.0, co.y / 4.0)
                else:
                    h = math.hypot(n.x, n.y) or 1.0
                    uv = ((co.x * -n.y + co.y * n.x) / h / 4.0, co.z / 4.0)
                l[uvl].uv = uv
        bm.to_mesh(me); bm.free()
        for p in me.polygons: p.use_smooth = False
        me.materials.append(mat)
        ob = bpy.data.objects.new('isec_' + name, me)
        col.objects.link(ob)
        stats[name] = sum(len(p.vertices) - 2 for p in me.polygons)
    return stats

stats = build_objects()
tot = sum(stats.values())
for k, v in sorted(stats.items(), key=lambda kv: -kv[1]): print(f'  {k:22s} {v:7d} tris')
print('ISEC TOTAL TRIS', tot, 'objects', len(stats))
bpy.ops.wm.save_mainfile()
