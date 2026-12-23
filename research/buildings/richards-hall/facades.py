"""Richards Hall (1938, 360 Huntington Ave): every exterior facade as real geometry (facade campaign 2026-12-23).

Re-runnable, headless:
  blender -b assets/blender/core/richards-hall.blend --python research/buildings/richards-hall/facades.py
  blender -b assets/blender/core/richards-hall.blend --python tools/blender/blend2glb.py -- assets/glb/core/richards-hall.glb
  node tools/gen-registry.mjs

The script wipes the meshes in the .blend and regenerates everything from the measurements below (spec.md has the
sources). One mesh object per material (= one draw call each), all parented to the module root empty.
Coordinates below are GAME coords (x east, z south, metres) unless noted; Blender = (x, -z, y).
Facade-local frame: x = metres from end a (left end seen from outside), y = metres above grade, d = metres outward
from the wall plane (negative = into a recess).
"""
import bpy, math

# ------------------------------------------------------------------------------------------------ materials
# plain PBR colours sampled from the references (sRGB hex), honest names for the phase-2 materials pass
MATS = {
    'brick_buff_grey':   ('#c8c7c2', 0.88, 0.0),   # light cool-grey brick (sunlit #d9d8d2, shade #b9bab6)
    'limestone':         ('#c3bdaf', 0.80, 0.0),   # water table, frieze band, corner pilasters, door surrounds
    'steel_sash_light':  ('#a3a8ad', 0.45, 0.55),  # light-grey steel window frames / mullions (close-ups f2_3, f6_0)
    'glassLit_vision':   ('#3a4652', 0.08, 0.10),  # clear vision glass (dark by day, warm at night)
    'obscured_glass_light': ('#9eaab3', 0.30, 0.05),  # light rows: obscured / blind-backed panes inside the strips
    'metal_panel_light': ('#c4c7c6', 0.70, 0.20),  # spandrel panels, louvres, rooftop units
    'metal_coping_dark': ('#3a3d40', 0.55, 0.45),  # parapet coping / cap flashing
    'roof_membrane':     ('#5f605e', 0.95, 0.0),
    'door_bronze_dark':  ('#2d2b29', 0.45, 0.50),  # entrance doors, handrails
    'panel_penthouse':   ('#7a7b79', 0.85, 0.10),  # rooftop penthouse cladding (reads mid-grey in f1_2 / f1_3)
}
BRICK, STONE, SASH, VIS, OBS, PANEL, COPE, ROOF, DOOR, PENTM = MATS.keys()


def srgb2lin(c):
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def make_mat(name, hexc, rough, metal):
    m = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    for n in list(nt.nodes):
        nt.nodes.remove(n)
    out = nt.nodes.new('ShaderNodeOutputMaterial')
    b = nt.nodes.new('ShaderNodeBsdfPrincipled')
    h = hexc.lstrip('#')
    rgb = [srgb2lin(int(h[i:i + 2], 16) / 255) for i in (0, 2, 4)]
    b.inputs['Base Color'].default_value = (*rgb, 1.0)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    nt.links.new(b.outputs['BSDF'], out.inputs['Surface'])
    m.diffuse_color = (*rgb, 1.0)
    return m


# ------------------------------------------------------------------------------------------------ mesh builder
G = {k: ([], []) for k in MATS}   # material -> (verts, faces)


def B(x, z, y):
    """game (x, z) + height y -> Blender (x, y, z)"""
    return (x, -z, y)


def sub(a, b): return (a[0] - b[0], a[1] - b[1], a[2] - b[2])
def cross(a, b): return (a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0])
def dot(a, b): return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]


def poly(mat, pts, want=None):
    """planar polygon (Blender coords); if `want` (normal) is given the winding is fixed to face it"""
    if want is not None:
        n = cross(sub(pts[1], pts[0]), sub(pts[2], pts[0]))
        if abs(dot(n, n)) < 1e-12 and len(pts) > 3:
            n = cross(sub(pts[2], pts[0]), sub(pts[3], pts[0]))
        if dot(n, want) < 0:
            pts = pts[::-1]
    V, F = G[mat]
    i = len(V)
    V.extend(pts)
    F.append(tuple(range(i, i + len(pts))))


def box8(mat, c, faces='all'):
    """generic hexahedron: c = 8 Blender points, bottom ring (0..3) then top ring (4..7), same order.
    Faces named b(ottom) t(op) and s0..s3 (side k between ring points k and k+1)."""
    ctr = tuple(sum(p[i] for p in c) / 8 for i in range(3))
    sel = []
    if faces == 'all' or 'b' in faces: sel.append([c[0], c[1], c[2], c[3]])
    if faces == 'all' or 't' in faces: sel.append([c[4], c[5], c[6], c[7]])
    for k in range(4):
        if faces == 'all' or f's{k}' in faces:
            sel.append([c[k], c[(k + 1) % 4], c[4 + (k + 1) % 4], c[4 + k]])
    for f in sel:
        fc = tuple(sum(p[i] for p in f) / 4 for i in range(3))
        poly(mat, f, sub(fc, ctr))


class Fac:
    """one straight facade run a -> b (game coords), outward normal to the right of a->b seen from above
    in Blender (polygons below are CCW in Blender XY)."""

    def __init__(s, a, b, name=''):
        s.a, s.b, s.name = a, b, name
        A = (a[0], -a[1]); Bb = (b[0], -b[1])
        dx, dy = Bb[0] - A[0], Bb[1] - A[1]
        s.L = math.hypot(dx, dy)
        s.t = (dx / s.L, dy / s.L)
        s.n = (s.t[1], -s.t[0])
        s.A = A

    def P(s, x, y, d=0.0):
        return (s.A[0] + s.t[0] * x + s.n[0] * d, s.A[1] + s.t[1] * x + s.n[1] * d, y)

    def N(s, kind):
        t, n = s.t, s.n
        return {'f': (n[0], n[1], 0), 'k': (-n[0], -n[1], 0), 'r': (t[0], t[1], 0), 'l': (-t[0], -t[1], 0),
                'u': (0, 0, 1), 'dn': (0, 0, -1)}[kind]

    def rect(s, mat, x0, x1, y0, y1, d=0.0, face='f'):
        """axis rectangle in the facade plane at offset d facing f(ront) or k(back)"""
        poly(mat, [s.P(x0, y0, d), s.P(x1, y0, d), s.P(x1, y1, d), s.P(x0, y1, d)], s.N(face))

    def box(s, mat, x0, x1, y0, y1, d0, d1, faces='flrtb'):
        """box in facade coords; faces: f front, k back, l/r ends, t top, b bottom"""
        c = {'f': ([(x0, y0, d1), (x1, y0, d1), (x1, y1, d1), (x0, y1, d1)], 'f'),
             'k': ([(x0, y0, d0), (x1, y0, d0), (x1, y1, d0), (x0, y1, d0)], 'k'),
             'l': ([(x0, y0, d0), (x0, y0, d1), (x0, y1, d1), (x0, y1, d0)], 'l'),
             'r': ([(x1, y0, d0), (x1, y0, d1), (x1, y1, d1), (x1, y1, d0)], 'r'),
             't': ([(x0, y1, d0), (x1, y1, d0), (x1, y1, d1), (x0, y1, d1)], 'u'),
             'b': ([(x0, y0, d0), (x1, y0, d0), (x1, y0, d1), (x0, y0, d1)], 'dn')}
        for k in faces:
            pts, nk = c[k]
            poly(mat, [s.P(*p) for p in pts], s.N(nk))


# ------------------------------------------------------------------------------------------------ measurements
TOP = 19.22            # top of the dark coping (BPDA eaves 18.5, roof 19.0)
COPE_Y0 = 19.06        # coping bottom (front fascia hangs down to 19.0)
ROOF_Y = 18.5          # roof membrane
PAR_T = 0.32           # parapet thickness
WT = (2.75, 2.95, 0.06)          # limestone water table / ground-floor sill band (y0, y1, projection)
FRIEZE = (17.68, 18.02, 0.04)    # limestone band under the parapet (f3_1 close-up of the NW corner)
PIL_W, PIL_D = 0.6, 0.045        # limestone corner pilasters on each face of the outer corners
BASE_Y = -0.4                    # walls start below grade (terrain)

# main C-plan block (OSM w29942264, collinear points merged; order = CCW in Blender)
POLY = [(28.7, 28.2), (60.7, 9.9), (30.7, -43.1), (-1.4, -24.8), (7.5, -9.2), (22.8, -18.0), (34.6, 2.9), (19.3, 11.7)]
NAMES = ['f0_south_link', 'f1_quad', 'f2_huntington', 'f3_forsyth', 'f4_court_n', 'f5_court_spine', 'f6_court_s', 'f7_sw_end']
LINK = [(57.3, 11.8), (62.3, 22.7), (33.4, 38.3), (28.7, 28.2)]       # OSM w694291733 (collinear point merged)
LINK_H = 5.1
PENT = [(19.3, -23.3), (25.5, -26.8), (42.1, 4.4), (35.9, 7.8)]      # BPDA spine penthouse 22.5 m
PENT_H = 22.5
RTUS = [([(31.2, -36.8), (33.2, -37.9), (35.0, -34.6), (32.9, -33.5)], 21.0),
        ([(26.2, 15.5), (28.4, 14.4), (29.7, 16.9), (27.5, 18.0)], 20.5),
        ([(35.2, 10.2), (40.1, 7.8), (41.3, 10.1), (36.5, 12.7)], 21.9)]


def ccw(p):
    a = sum(p[i][0] * (-p[(i + 1) % len(p)][1]) - p[(i + 1) % len(p)][0] * (-p[i][1]) for i in range(len(p)))
    return p if a > 0 else p[::-1]


def offset(p, w):
    """Blender-XY offset of a CCW polygon given in game coords; w > 0 = inward. Returns Blender XY points."""
    q = [(x, -z) for x, z in p]
    n = len(q)
    out = []
    for i in range(n):
        a, b, c = q[i - 1], q[i], q[(i + 1) % n]
        def nl(u, v):
            dx, dy = v[0] - u[0], v[1] - u[1]; L = math.hypot(dx, dy)
            return (-dy / L, dx / L)      # left normal = inward for CCW
        n1, n2 = nl(a, b), nl(b, c)
        m = (n1[0] + n2[0], n1[1] + n2[1]); ml = math.hypot(*m)
        if ml < 1e-6:
            out.append((b[0] + n1[0] * w, b[1] + n1[1] * w)); continue
        m = (m[0] / ml, m[1] / ml)
        k = w / max(0.2, (m[0] * n1[0] + m[1] * n1[1]))
        out.append((b[0] + m[0] * k, b[1] + m[1] * k))
    return out


def convex_flags(p):
    q = [(x, -z) for x, z in p]
    n = len(q)
    fl = []
    for i in range(n):
        a, b, c = q[i - 1], q[i], q[(i + 1) % n]
        cr = (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0])
        fl.append(cr > 0)
    return fl


# ------------------------------------------------------------------------------------------------ facade parts
class Wall:
    """collects openings of one facade, then emits the wall with real holes"""

    def __init__(s, F, y0=BASE_Y, y1=COPE_Y0, mat=BRICK):
        s.F, s.y0, s.y1, s.mat = F, y0, y1, mat
        s.holes = []        # (x0, x1, y0, y1)
        s.skip = []         # wall regions not emitted at all (hidden behind the link)

    def hole(s, x0, x1, y0, y1):
        s.holes.append((x0, x1, y0, y1))

    def emit(s):
        F = s.F
        rects = s.holes + s.skip
        xs = sorted(set([0.0, F.L] + [min(max(v, 0), F.L) for h in rects for v in h[:2]]))
        cols = []
        for xa, xb in zip(xs, xs[1:]):
            if xb - xa < 1e-4:
                continue
            cut = sorted((h[2], h[3]) for h in rects if h[0] <= xa + 1e-6 and h[1] >= xb - 1e-6)
            segs, y = [], s.y0
            for c0, c1 in cut:
                if c0 > y + 1e-6:
                    segs.append((y, min(c0, s.y1)))
                y = max(y, c1)
            if y < s.y1 - 1e-6:
                segs.append((y, s.y1))
            if cols and cols[-1][2] == segs and abs(cols[-1][1] - xa) < 1e-6:
                cols[-1][1] = xb
            else:
                cols.append([xa, xb, segs])
        for xa, xb, segs in cols:
            for ya, yb in segs:
                if yb - ya > 1e-4:
                    F.rect(s.mat, xa, xb, ya, yb)


def reveal(F, x0, x1, y0, y1, r, mat=BRICK, sill_mat=None):
    """the four faces of a recess of depth r (jambs, head, sill)"""
    poly(mat, [F.P(x0, y0, 0), F.P(x0, y0, -r), F.P(x0, y1, -r), F.P(x0, y1, 0)], F.N('r'))
    poly(mat, [F.P(x1, y0, 0), F.P(x1, y0, -r), F.P(x1, y1, -r), F.P(x1, y1, 0)], F.N('l'))
    poly(mat, [F.P(x0, y1, 0), F.P(x1, y1, 0), F.P(x1, y1, -r), F.P(x0, y1, -r)], F.N('dn'))
    poly(sill_mat or mat, [F.P(x0, y0, 0), F.P(x1, y0, 0), F.P(x1, y0, -r), F.P(x0, y0, -r)], F.N('u'))


FW, MW, TW = 0.075, 0.06, 0.045     # perimeter frame, mullion, transom widths (steel sash)
FD = 0.06                           # frame projection in front of the glass


def glazing(F, x0, x1, rows, r, lights=2):
    """steel sash infill of an opening x0..x1 at recess r.
    rows: [(ya, yb, material, nsub)] bottom -> top, contiguous; boundaries get a heavier transom."""
    dg, df = -r, -r + FD
    y0, y1 = rows[0][0], rows[-1][1]
    for ya, yb, mat, nsub in rows:
        F.rect(mat, x0, x1, ya, yb, dg)
    F.box(SASH, x0, x0 + FW, y0, y1, dg, df, 'fr')
    F.box(SASH, x1 - FW, x1, y0, y1, dg, df, 'fl')
    F.box(SASH, x0 + FW, x1 - FW, y0, y0 + FW, dg, df, 'ft')
    F.box(SASH, x0 + FW, x1 - FW, y1 - FW, y1, dg, df, 'fb')
    for k in range(1, lights):
        xm = x0 + (x1 - x0) * k / lights
        F.box(SASH, xm - MW / 2, xm + MW / 2, y0 + FW, y1 - FW, dg, df, 'flr')
    for i, (ya, yb, mat, nsub) in enumerate(rows):
        if i > 0:
            F.box(SASH, x0 + FW, x1 - FW, ya - 0.05, ya + 0.05, dg, df, 'ftb')
        for j in range(1, nsub):
            yy = ya + (yb - ya) * j / nsub
            F.box(SASH, x0 + FW, x1 - FW, yy - TW / 2, yy + TW / 2, dg, dg + FD * 0.7, 'ftb')


def louvre(F, x0, x1, y0, y1, r):
    """louvre panel in a strip: back panel + angled blades"""
    F.rect(PANEL, x0, x1, y0, y1, -r)
    n = max(3, int((y1 - y0) / 0.12))
    for k in range(n):
        ya = y0 + (y1 - y0) * (k + 0.15) / n; yb = ya + (y1 - y0) * 0.7 / n
        poly(PANEL, [F.P(x0, ya, -r + 0.07), F.P(x1, ya, -r + 0.07), F.P(x1, yb, -r + 0.01), F.P(x0, yb, -r + 0.01)],
             (F.n[0], F.n[1], 0.6))


def opening(W, x0, x1, rows, r, sill=None, lights=2, louv=None):
    """recessed opening with sash infill; sill = (projection, height) for a limestone sill"""
    F = W.F
    y0, y1 = rows[0][0], rows[-1][1]
    W.hole(x0, x1, y0, y1)
    reveal(F, x0, x1, y0, y1, r, sill_mat=STONE if sill else BRICK)
    glazing(F, x0, x1, rows, r, lights)
    if louv:
        louvre(F, x0 + FW, x1 - FW, louv[0], louv[1], r - 0.02)
    if sill:
        p, h = sill
        F.box(STONE, x0 - 0.06, x1 + 0.06, y0 - h, y0, 0, p, 'flrtb')


def entrance(W, xc, w=1.4, sill_y=0.45, door_h=2.0, transom=0.55, r=0.32, steps=((0.30, 1.05), (0.15, 1.40)),
             landing=0.75, rails=True, head=0.2, hood=0.17):
    """limestone-framed entrance (Forsyth St door, f5_1/f5_2 close-ups): dark double door + transom light in a
    recess, flat limestone architrave (0.32 m) with a projecting hood, landing + steps, steel handrails."""
    F = W.F
    x0, x1 = xc - w / 2, xc + w / 2
    yt = sill_y + door_h + transom
    W.hole(x0, x1, sill_y, yt)
    reveal(F, x0, x1, sill_y, yt, r, mat=STONE, sill_mat=STONE)
    dg, df = -r, -r + 0.05
    # door leaves: glazed upper 2/3, solid kick panel
    F.rect(DOOR, x0, x1, sill_y, sill_y + 0.75, dg)
    F.rect(VIS, x0, x1, sill_y + 0.75, sill_y + door_h, dg)
    F.rect(VIS, x0, x1, sill_y + door_h, yt, dg)
    F.box(DOOR, x0, x0 + 0.1, sill_y, yt, dg, df, 'fr')
    F.box(DOOR, x1 - 0.1, x1, sill_y, yt, dg, df, 'fl')
    F.box(DOOR, xc - 0.06, xc + 0.06, sill_y, sill_y + door_h, dg, df, 'flr')
    F.box(DOOR, x0 + 0.1, x1 - 0.1, sill_y + door_h - 0.06, sill_y + door_h + 0.06, dg, df, 'ftb')
    F.box(DOOR, x0 + 0.1, x1 - 0.1, yt - 0.08, yt, dg, df, 'fb')
    F.box(DOOR, x0 + 0.1, x1 - 0.1, sill_y + 0.7, sill_y + 0.78, dg, df, 'ft')
    F.box(DOOR, xc + 0.12, xc + 0.16, sill_y + 0.9, sill_y + 1.15, df, df + 0.05, 'flrtb')   # pulls
    F.box(DOOR, xc - 0.16, xc - 0.12, sill_y + 0.9, sill_y + 1.15, df, df + 0.05, 'flrtb')
    # architrave + hood
    aw, ad = 0.32, 0.08
    F.box(STONE, x0 - aw, x0, sill_y - 0.02, yt, 0, ad, 'flrt')
    F.box(STONE, x1, x1 + aw, sill_y - 0.02, yt, 0, ad, 'flrt')
    F.box(STONE, x0 - aw, x1 + aw, yt, yt + head, 0, ad, 'flr')
    F.box(STONE, x0 - aw - 0.14, x1 + aw + 0.14, yt + head, yt + head + hood, 0, 0.26, 'flrtb')
    # landing and steps (granite-grey limestone)
    xl0, xl1 = x0 - aw - 0.35, x1 + aw + 0.35
    F.box(STONE, xl0, xl1, -0.3, sill_y, 0, landing, 'flrt')
    for yt_s, dep in steps:
        F.box(STONE, xl0, xl1, -0.3, yt_s, 0, dep, 'flrt')
    if rails:
        for xr in (xl0 + 0.08, xl1 - 0.08):
            d_end = steps[-1][1] if steps else landing
            for dd in (0.15, d_end - 0.1):
                yb = sill_y if dd < landing else steps[-1][0]
                F.box(DOOR, xr - 0.025, xr + 0.025, yb, yb + 0.95, dd - 0.025, dd + 0.025, 'flrkt')
            # sloping top rail: hexahedron from above the landing to above the last step
            ya, yb2 = sill_y + 0.92, (steps[-1][0] if steps else sill_y) + 0.92
            pa0, pa1 = 0.12, d_end - 0.07
            c = [F.P(xr - 0.025, ya - 0.05, pa0), F.P(xr + 0.025, ya - 0.05, pa0), F.P(xr + 0.025, yb2 - 0.05, pa1), F.P(xr - 0.025, yb2 - 0.05, pa1)]
            c += [F.P(xr - 0.025, ya, pa0), F.P(xr + 0.025, ya, pa0), F.P(xr + 0.025, yb2, pa1), F.P(xr - 0.025, yb2, pa1)]
            box8(DOOR, c, 'b t s0 s1 s2 s3')
    return (x0 - aw - 0.14, x1 + aw + 0.14, sill_y - 0.02, yt + head + hood)


def band(F, y0, y1, p, ext0, ext1, gaps=(), mat=STONE):
    """horizontal projecting band along the facade, interrupted at gaps [(x0, x1)]"""
    xs = [(-ext0, F.L + ext1)]
    for g0, g1 in sorted(gaps):
        nx = []
        for a, b in xs:
            if g1 <= a or g0 >= b:
                nx.append((a, b))
            else:
                if g0 > a: nx.append((a, g0))
                if g1 < b: nx.append((g1, b))
        xs = nx
    for a, b in xs:
        if b - a > 0.02:
            F.box(mat, a, b, y0, y1, 0, p, 'ftblr')


# ------------------------------------------------------------------------------------------------ window row sets
# Facade 2 strips (rect of f2_0/f2_1 @ 40 px/m, spec rev 2): dark vision rows alternate with light obscured rows,
# bright top lights above the 4th-floor vision band.
ROWS_STRIP = [(3.0, 4.4, VIS, 2), (4.4, 6.2, OBS, 2), (6.2, 7.8, VIS, 1), (7.8, 9.8, OBS, 2), (9.8, 11.5, VIS, 1),
              (11.5, 12.95, OBS, 2), (12.95, 14.8, VIS, 1), (14.8, 17.4, OBS, 3)]
ROWS_STRIP_LOW = [(0.5, 1.4, OBS, 1), (1.4, 3.0, VIS, 2)] + ROWS_STRIP     # strips A / C on Forsyth start at 0.5 m


def floor_rows(y0, y1):
    """one storey of paired steel sash: lower two rows light (blinds), upper two dark (q1 panoramas, Commons 01)"""
    h = (y1 - y0) / 4
    return [(y0, y0 + 2 * h, OBS, 2), (y0 + 2 * h, y1, VIS, 2)]


QUAD_FLOORS = [(2.95, 5.3), (5.85, 9.1), (9.6, 12.8), (13.3, 17.2)]   # facade 1 glazing per storey (rect of q1 pano)
ROWS_QUAD = []
for i, (a, b) in enumerate(QUAD_FLOORS):
    if i:
        ROWS_QUAD.append((QUAD_FLOORS[i - 1][1], a, PANEL, 1))            # light-grey spandrel panel in the strip
    ROWS_QUAD += floor_rows(a, b)
BASEMENT = [(0.5, 1.4, VIS, 1)]


# ------------------------------------------------------------------------------------------------ build
def build():
    poly_ = ccw(POLY)
    assert poly_ == POLY, 'POLY must be CCW in Blender XY'
    Fs = [Fac(POLY[i], POLY[(i + 1) % len(POLY)], NAMES[i]) for i in range(len(POLY))]
    f2 = Fs[2]
    assert f2.n[1] > 0.8 and f2.n[0] < 0, ('facade 2 must face NNW', f2.n)
    conv = convex_flags(POLY)
    W = [Wall(F) for F in Fs]
    gaps = [[] for _ in Fs]            # x ranges where the water table is interrupted
    R_STRIP, R_PUNCH = 0.22, 0.18

    def strip(i, x0, x1, rows, louv=None, basement=False, sill=None):
        opening(W[i], x0, x1, rows, R_STRIP, louv=louv, sill=sill)
        if rows[0][0] < WT[1]:
            gaps[i].append((x0 - 0.01, x1 + 0.01))
        if basement:
            opening(W[i], x0 + 0.05, x1 - 0.05, BASEMENT, 0.2)

    # ---- facade 2, Huntington Ave (NNW, 36.95 m): 10 strips 2.0 m, pitch 3.43 m, centres 3.17 + 3.43k from end a
    for k in range(10):
        c = 3.17 + 3.43 * k
        strip(2, c - 1.0, c + 1.0, ROWS_STRIP, basement=True)

    # ---- facade 1, Krentzman Quad (ENE, 60.9 m): 17 strips 2.15 m, pitch 3.4 m from x = 2.1, spandrel panels;
    # basement windows; centre entrance under bay 8 (ASSUMED: ground floor hidden by hedges/trees in every ref)
    for k in range(17):
        c = 2.1 + (k + 0.5) * 3.4
        rows = ROWS_QUAD if k != 8 else [(3.0, 4.15, OBS, 1), (4.15, 5.3, VIS, 2), (5.3, 5.85, PANEL, 1)] + ROWS_QUAD[3:]
        strip(1, c - 1.075, c + 1.075, rows, basement=(k != 8))
    gaps[1].append(entrance(W[1], 2.1 + 8.5 * 3.4, w=1.7, transom=0.15)[:2])

    # ---- facade 3, Forsyth St end of the north wing (WSW, 17.96 m): blank 0-5.8, strips A (louvre), B, C; door under B
    strip(3, 5.8, 8.2, ROWS_STRIP_LOW, louv=(3.3, 4.3))
    strip(3, 9.5, 11.8, [(3.12, 4.4, VIS, 2)] + ROWS_STRIP[1:])
    strip(3, 12.8, 14.7, ROWS_STRIP_LOW)
    gaps[3].append(entrance(W[3], 10.65, transom=0.3)[:2])

    # ---- facade 7, south wing west end (WSW, 19 m): 3 strips centred 7.6 / 11.0 / 14.4 (1.9 m) + basement windows
    for c in (7.6, 11.0, 14.4):
        strip(7, c - 0.95, c + 0.95, ROWS_STRIP, basement=True)

    # ---- court facades 4 / 5 / 6: punched paired windows per storey (crop of f3_0, f6_0), pitch 3.4 m, centred
    def punched(i, floors_from=0, bays=None):
        F = Fs[i]
        n = bays or int((F.L - 1.6) // 3.4)
        x0 = (F.L - n * 3.4) / 2
        for k in range(n):
            c = x0 + (k + 0.5) * 3.4
            if floors_from == 0:
                opening(W[i], c - 0.95, c + 0.95, BASEMENT, 0.2)
            for j, (a, b) in enumerate(QUAD_FLOORS):
                if j < floors_from:
                    continue
                opening(W[i], c - 1.075, c + 1.075, floor_rows(a, b), R_PUNCH, sill=(0.05, 0.08) if j else None)
    for i in (4, 5, 6):
        punched(i)

    # ---- facade 0 (SSE, faces Hayden over the one-storey link): windows above the link roof only (NOT photographed)
    punched(0, floors_from=1)
    lk_end = math.hypot(57.3 - 28.7, 11.8 - 28.2)
    W[0].skip.append((0.0, lk_end, BASE_Y, LINK_H - 0.4))

    # ---- emit walls, bands, corner pilasters
    n = len(Fs)
    for i, F in enumerate(Fs):
        W[i].emit()
        ca, cb = conv[i], conv[(i + 1) % n]           # corner at end a / end b convex?
        for (y0, y1, p) in (WT, FRIEZE):
            e0 = p if ca else 0.0
            e1 = p if cb else 0.0
            g = gaps[i] if (y0, y1, p) == WT else []
            if i == 0 and (y0, y1, p) == WT:
                g = g + [(-1, lk_end)]
            band(F, y0, y1, p, e0, e1, g)
        for end, cv in ((0, ca), (1, cb)):
            if not cv:
                continue
            if end == 0:
                F.box(STONE, -PIL_D, PIL_W, WT[1], FRIEZE[0], 0, PIL_D, 'fr')
            else:
                F.box(STONE, F.L - PIL_W, F.L + PIL_D, WT[1], FRIEZE[0], 0, PIL_D, 'fl')

    # ---- parapet inner faces, coping, roof
    inner = offset(POLY, PAR_T)
    outer_c = offset(POLY, -0.05)
    inner_c = offset(POLY, PAR_T + 0.05)
    m = len(POLY)
    for i in range(m):
        a, b = inner[i], inner[(i + 1) % m]
        F = Fs[i]
        poly(BRICK, [(b[0], b[1], ROOF_Y), (a[0], a[1], ROOF_Y), (a[0], a[1], COPE_Y0), (b[0], b[1], COPE_Y0)], (-F.n[0], -F.n[1], 0))
        oa, ob = outer_c[i], outer_c[(i + 1) % m]
        ia, ib = inner_c[i], inner_c[(i + 1) % m]
        poly(COPE, [(oa[0], oa[1], TOP), (ob[0], ob[1], TOP), (ib[0], ib[1], TOP), (ia[0], ia[1], TOP)], (0, 0, 1))
        poly(COPE, [(oa[0], oa[1], 19.0), (ob[0], ob[1], 19.0), (ob[0], ob[1], TOP), (oa[0], oa[1], TOP)], (F.n[0], F.n[1], 0))
        poly(COPE, [(ia[0], ia[1], COPE_Y0 - 0.05), (ib[0], ib[1], COPE_Y0 - 0.05), (ib[0], ib[1], TOP), (ia[0], ia[1], TOP)], (-F.n[0], -F.n[1], 0))
        poly(COPE, [(oa[0], oa[1], 19.0), (ob[0], ob[1], 19.0), (*Fs[i].P(Fs[i].L, 19.0)[:2], 19.0), (*Fs[i].P(0, 19.0)[:2], 19.0)], (0, 0, -1))
    poly(ROOF, [(x, y, ROOF_Y) for x, y in inner], (0, 0, 1))

    # ---- penthouse (BPDA 22.5 m) with louvre bays and coping
    pent = ccw(PENT)
    PF = [Fac(pent[i], pent[(i + 1) % 4]) for i in range(4)]
    for F in PF:
        Wp = Wall(F, ROOF_Y - 0.05, PENT_H - 0.1, PENTM)
        if F.L > 20:
            s = 4.0
            while s < F.L - 4:
                Wp.hole(s, s + 3.0, 19.3, 21.2)
                reveal(F, s, s + 3.0, 19.3, 21.2, 0.12, mat=PENTM)
                louvre(F, s, s + 3.0, 19.3, 21.2, 0.12)
                s += 9.0
        Wp.emit()
        F.box(COPE, -0.04, F.L + 0.04, PENT_H - 0.1, PENT_H + 0.02, 0, 0.04, 'ftb')
    poly(ROOF, [(x, y, PENT_H - 0.1) for x, y in offset(pent, 0.02)], (0, 0, 1))

    # ---- rooftop units (BPDA roof boxes)
    for pts, h in RTUS:
        q = ccw(pts)
        c = [B(x, z, ROOF_Y) for x, z in q] + [B(x, z, h) for x, z in q]
        box8(PANEL, c, 't s0 s1 s2 s3')

    # ---- one-storey link to Hayden (w694291733): brick, glazed aluminium entrance fronts at both ends (ASSUMED)
    link = ccw(LINK)
    LF = [Fac(link[i], link[(i + 1) % 4]) for i in range(4)]
    for F in LF:
        mid = ((F.a[0] + F.b[0]) / 2, (F.a[1] + F.b[1]) / 2)
        if abs(mid[0] - 43.0) < 2 and abs(mid[1] - 20.0) < 2:      # shared with Richards
            continue
        if abs(mid[0] - 47.85) < 2 and abs(mid[1] - 30.5) < 2:     # shared with Hayden
            continue
        Wl = Wall(F, BASE_Y, LINK_H - 0.06)
        c = F.L / 2
        for xa, xb in ((0.8, c - 1.3), (c + 1.3, F.L - 0.8)):
            rows = [(0.15, 0.5, PANEL, 1), (0.5, 2.6, VIS, 1), (2.6, 3.4, VIS, 1)]
            Wl.hole(xa, xb, 0.15, 3.4)
            reveal(F, xa, xb, 0.15, 3.4, 0.15)
            glazing(F, xa, xb, rows, 0.15, lights=max(2, round((xb - xa) / 1.5)))
        entrance(Wl, c, w=1.9, sill_y=0.15, door_h=2.2, transom=0.4, r=0.2, steps=(), landing=0.3, rails=False)
        Wl.emit()
        band(F, 3.6, 3.8, 0.04, 0.04, 0.04)
        F.box(COPE, -0.04, F.L + 0.04, LINK_H - 0.06, LINK_H + 0.06, 0, 0.04, 'ftb')
    lin = offset(link, 0.3)
    poly(ROOF, [(x, y, LINK_H - 0.4) for x, y in lin], (0, 0, 1))
    for i in range(4):
        a, b = lin[i], lin[(i + 1) % 4]
        F = LF[i]
        poly(BRICK, [(b[0], b[1], LINK_H - 0.4), (a[0], a[1], LINK_H - 0.4), (a[0], a[1], LINK_H + 0.06), (b[0], b[1], LINK_H + 0.06)], (-F.n[0], -F.n[1], 0))


def flush():
    root = bpy.data.objects.get('b-core-richards-hall')
    if root is None:
        root = bpy.data.objects.new('b-core-richards-hall', None)
        bpy.context.scene.collection.objects.link(root)
    for o in list(bpy.data.objects):
        if o.type == 'MESH':
            bpy.data.objects.remove(o, do_unlink=True)
    for me in list(bpy.data.meshes):
        if me.users == 0:
            bpy.data.meshes.remove(me)
    for m in list(bpy.data.materials):
        if m.name not in MATS and m.users == 0:
            bpy.data.materials.remove(m)
    tris = 0
    for name, (V, F) in G.items():
        if not F:
            continue
        me = bpy.data.meshes.new('richards_' + name)
        me.from_pydata(V, [], F)
        me.validate(clean_customdata=False)
        uv = me.uv_layers.new(name='UVMap')
        for p in me.polygons:                       # planar UVs in metres (phase-2 tiling materials)
            nx, ny, nz = p.normal
            for li in p.loop_indices:
                x, y, z = me.vertices[me.loops[li].vertex_index].co
                if abs(nz) > 0.7:
                    uv.data[li].uv = (x, y)
                else:
                    L = math.hypot(nx, ny) or 1
                    uv.data[li].uv = ((x * -ny + y * nx) / L, z)
        me.materials.append(make_mat(name, *MATS[name]))
        ob = bpy.data.objects.new('richards_' + name, me)
        bpy.context.scene.collection.objects.link(ob)
        ob.parent = root
        tris += sum(len(p.vertices) - 2 for p in me.polygons)
        print(f'  {name:20s} faces {len(me.polygons):6d}')
    print('TOTAL tris ~', tris)


build()
flush()
bpy.ops.wm.save_mainfile()
print('saved', bpy.data.filepath)
