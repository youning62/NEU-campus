# 335 Huntington Avenue (NEU Army/Navy ROTC) - facade campaign rebuild (2026-12-23). Re-runnable headless bpy script:
#   blender -b assets/blender/north/rotc-335-huntington.blend --python research/buildings/rotc-335-huntington/facades.py
# Rebuilds the whole exterior from scratch (the .blend's previous contents, an import of the JS meshes, are deleted),
# saves the .blend and exports assets/glb/north/rotc-335-huntington.glb. One object per material, metre UVs.
#
# Sources (see spec.md): OSM w88160448 footprint; BPDA BOS-0E3V2-DPLAX-2TIH0 roof 18.0 / bay crowns 18.35 / skylight
# bulkhead 21-22.1; Mapillary 4663651653858052 (frontal pano, rectified, 2026-11), 908704395586147 (oblique, porch +
# west bay, 2026-11), 1196533119483075 (porch + east half, 2026-11), 974258593311147 (2021, porch, ARMY ROTC awning).
# Front measurements (rectified f5_0, 15.88 m): facade-huntington.json + spec.md. Rear / light courts: no references.
#
# Frames: game coords (x east, y up, z south); an edge frame has origin a, t = (b - a)/|b - a|, outward normal
# n = (-t.z, t.x) (OSM ring order), u along t, d along n. Blender = (x, -z, y).
import bpy, bmesh, math, os, sys

SLUG = 'rotc-335-huntington'
REPO = os.path.abspath(os.path.join(os.path.dirname(bpy.data.filepath), '..', '..', '..'))

POLY = [[56.6, -124.6], [52.8, -131.7], [51.2, -132.3], [49.5, -131.3], [49.3, -130.3], [47.9, -129.4], [46.6, -129.8],
        [44.8, -128.7], [44.6, -127.7], [42.0, -126.1], [40.6, -126.7], [39.1, -125.7], [38.7, -124.1], [42.5, -117.0],
        [45.2, -118.5], [51.3, -106.4], [49.2, -105.3], [53.5, -96.9], [67.5, -104.4], [63.0, -112.7], [60.6, -111.4],
        [54.2, -123.3]]
FRONT_A = (53.5, -96.9)
PARTY = [(49.2, -105.3), (67.5, -104.4), (56.6, -124.6)]          # edge starts shared with 337 (W) / 331 (E)
COURTS = [
    [[60.6, -111.4], [54.2, -123.3], [56.6, -124.6], [58.9, -125.7], [65.3, -113.9], [63.0, -112.7]],
    [[42.5, -117.0], [45.2, -118.5], [51.3, -106.4], [49.2, -105.3], [48.1, -107.4], [44.3, -105.3], [43.8, -106.4], [42.5, -111.9]],
]

# ---- section (m above grade), from the rectified frontal pano + BPDA
H = 18.0                                   # roof deck / parapet coping
PL, BASE = 0.9, 5.3                        # smooth plinth top, rusticated base top (frieze band above)
SILLS = [5.7, 8.6, 11.5, 14.4]             # F2..F5 sills, 2.9 m pitch
F1_SILL, F1_H, UP_H = 2.6, 1.9, 1.65       # first floor (raised) sill / height; upper window height
BSM_SILL, BSM_H = 0.15, 0.8                # half-sunk basement windows
COR, LIP, BAY_LIP, CROWN = 16.75, 17.75, 18.1, 18.35
BAYS = [(0.6, 4.4), (11.48, 15.28)]; PROJ = 0.85
DOOR_U = 7.94
RD = 0.2                                   # window reveal depth (front); rear 0.15

COL = {
    'brick_cream': '#cebda4', 'brick_common': '#b49a7e', 'limestone': '#d6cbb0', 'metal_cornice_cream': '#dcd2b8',
    'frame_white': '#e8e4da', 'glassLitRotc': '#2f3943', 'wood_door': '#4a2e20', 'iron_black': '#1d1c1c',
    'awning_red': '#a8262b', 'roof_tar': '#4a4844', 'metal_grey': '#8e8f8c', 'sign_yellow': '#f2c94c',
    'lampRotc': '#ffcf8a',
}
ROUGH = {'glassLitRotc': 0.08, 'iron_black': 0.45, 'metal_cornice_cream': 0.5, 'metal_grey': 0.5, 'frame_white': 0.5}

def hex2lin(h):
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return [x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c] + [1.0]

def material(name):
    m = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    m.use_nodes = True
    bs = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    bs.inputs['Base Color'].default_value = hex2lin(COL[name])
    bs.inputs['Roughness'].default_value = ROUGH.get(name, 0.85)
    bs.inputs['Metallic'].default_value = 0.6 if name in ('iron_black', 'metal_grey') else 0.0
    if name.startswith('lamp'):
        bs.inputs['Emission Color'].default_value = hex2lin(COL[name]); bs.inputs['Emission Strength'].default_value = 1.0
    m.diffuse_color = hex2lin(COL[name])
    return m

# ---------------------------------------------------------------- geometry accumulation (one bmesh per material)
BM = {}
def bm_of(mat):
    if mat not in BM: BM[mat] = bmesh.new()
    return BM[mat]

def V(p):                                   # game (x, y, z) -> blender
    return (p[0], -p[2], p[1])

def face(mat, pts):
    bm = bm_of(mat)
    try: bm.faces.new([bm.verts.new(V(p)) for p in pts])
    except ValueError: pass

class Frame:
    def __init__(self, a, b):
        self.a = a; self.b = b
        dx, dz = b[0] - a[0], b[1] - a[1]; self.len = math.hypot(dx, dz)
        self.t = (dx / self.len, dz / self.len); self.n = (-self.t[1], self.t[0])
    def p(self, u, y, d=0.0):
        return (self.a[0] + self.t[0] * u + self.n[0] * d, y, self.a[1] + self.t[1] * u + self.n[1] * d)
    def xz(self, u, d=0.0):
        q = self.p(u, 0, d); return (q[0], q[2])

def quad(mat, F, u0, y0, u1, y1, d):        # wall-plane quad facing +n
    face(mat, [F.p(u0, y0, d), F.p(u1, y0, d), F.p(u1, y1, d), F.p(u0, y1, d)])

def box(mat, F, u0, u1, y0, y1, d0, d1, skip=''):
    p = F.p
    if 'f' not in skip: face(mat, [p(u0, y0, d1), p(u1, y0, d1), p(u1, y1, d1), p(u0, y1, d1)])
    if 'b' not in skip: face(mat, [p(u1, y0, d0), p(u0, y0, d0), p(u0, y1, d0), p(u1, y1, d0)])
    if 't' not in skip: face(mat, [p(u0, y1, d1), p(u1, y1, d1), p(u1, y1, d0), p(u0, y1, d0)])
    if 'd' not in skip: face(mat, [p(u0, y0, d0), p(u1, y0, d0), p(u1, y0, d1), p(u0, y0, d1)])
    if 'r' not in skip: face(mat, [p(u1, y0, d1), p(u1, y0, d0), p(u1, y1, d0), p(u1, y1, d1)])
    if 'l' not in skip: face(mat, [p(u0, y0, d0), p(u0, y0, d1), p(u0, y1, d1), p(u0, y1, d0)])

def wall(mat, F, u0, u1, y0, y1, ops, d=0.0, reveal=True):
    """wall plane [u0,u1]x[y0,y1] at depth d with rectangular openings ops = (ou0, ou1, oy0, oy1, depth, revmat)."""
    ops = [o for o in ops if o[1] > u0 + 1e-6 and o[0] < u1 - 1e-6 and o[3] > y0 + 1e-6 and o[2] < y1 - 1e-6]
    us = sorted({u0, u1} | {min(max(o[0], u0), u1) for o in ops} | {min(max(o[1], u0), u1) for o in ops})
    for ua, ub in zip(us, us[1:]):
        if ub - ua < 1e-6: continue
        um = (ua + ub) / 2
        cov = sorted((max(o[2], y0), min(o[3], y1)) for o in ops if o[0] < um < o[1])
        y = y0
        for c0, c1 in cov:
            if c0 > y + 1e-6: quad(mat, F, ua, y, ub, c0, d)
            y = max(y, c1)
        if y < y1 - 1e-6: quad(mat, F, ua, y, ub, y1, d)
    if not reveal: return
    for ou0, ou1, oy0, oy1, dep, rm in ops:
        a, b = max(ou0, u0), min(ou1, u1); c, e = max(oy0, y0), min(oy1, y1)
        rm = rm or mat; p = F.p
        if ou0 >= u0 - 1e-6: face(rm, [p(a, c, d), p(a, c, -dep), p(a, e, -dep), p(a, e, d)])
        if ou1 <= u1 + 1e-6: face(rm, [p(b, c, -dep), p(b, c, d), p(b, e, d), p(b, e, -dep)])
        if oy1 <= y1 + 1e-6: face(rm, [p(b, e, d), p(a, e, d), p(a, e, -dep), p(b, e, -dep)])
        if oy0 >= y0 - 1e-6: face(rm, [p(a, c, d), p(b, c, d), p(b, c, -dep), p(a, c, -dep)])

ZONE_C = 11.0   # detail by height (lead, 2026-12-23): floors 4+ (sill >= 11 m) only need relief + colour from the ground

def window(F, u, y, w, h, ops, dep=RD, lintel=True, sill=True, mid=True, ac=False, trim='limestone'):
    """1/1 double-hung window: reveal opening, white frame + meeting rail, glass, flat stone lintel, stone sill.
    Zone C (sill >= ZONE_C): inset panel with dark glass and a plain perimeter frame only (no meeting rail, no AC)."""
    if y >= ZONE_C: mid, ac = False, False
    u0, u1 = u - w / 2, u + w / 2
    ops.append((u0, u1, y, y + h, dep, None))
    g = -dep + 0.06
    face('glassLitRotc', [F.p(u0, y, g), F.p(u1, y, g), F.p(u1, y + h, g), F.p(u0, y + h, g)])
    fw, f0, f1 = 0.06, g, g + 0.05
    box('frame_white', F, u0, u1, y, y + fw, f0, f1, 'b'); box('frame_white', F, u0, u1, y + h - fw, y + h, f0, f1, 'b')
    box('frame_white', F, u0, u0 + fw, y + fw, y + h - fw, f0, f1, 'bdt'); box('frame_white', F, u1 - fw, u1, y + fw, y + h - fw, f0, f1, 'bdt')
    if mid: box('frame_white', F, u0 + fw, u1 - fw, y + h / 2 - 0.04, y + h / 2 + 0.04, f0, f1 + 0.03, 'blr')
    if lintel: box(trim, F, u0 - 0.1, u1 + 0.1, y + h, y + h + 0.24, -0.01, 0.04, 'b')
    if sill: box(trim, F, u0 - 0.08, u1 + 0.08, y - 0.09, y, -0.01, 0.07, 'b')
    if ac:   # window AC unit in the lower sash (photos: several on the front)
        box('metal_grey', F, u - 0.3, u + 0.3, y + 0.02, y + 0.4, -dep + 0.05, 0.25)

def door(F, u, y, w, h, ops, dep=0.2, mat='wood_door', leaves=1, glazed=False):
    ops.append((u - w / 2, u + w / 2, y, y + h, dep, None))
    g = -dep + 0.04
    face(mat, [F.p(u - w / 2, y, g), F.p(u + w / 2, y, g), F.p(u + w / 2, y + h, g), F.p(u - w / 2, y + h, g)])
    if glazed:
        face('glassLitRotc', [F.p(u - w / 2 + 0.12, y + 0.9, g + 0.01), F.p(u + w / 2 - 0.12, y + 0.9, g + 0.01),
                              F.p(u + w / 2 - 0.12, y + h - 0.12, g + 0.01), F.p(u - w / 2 + 0.12, y + h - 0.12, g + 0.01)])
    for k in range(1, leaves):
        uu = u - w / 2 + w * k / leaves
        box('wood_door', F, uu - 0.03, uu + 0.03, y, y + h, g, g + 0.04, 'b')
    box('limestone', F, u - w / 2 - 0.12, u + w / 2 + 0.12, y + h, y + h + 0.18, -0.01, 0.05, 'b')

def box_cut(mat, F, u0, u1, y0, y1, d0, d1, ops, skip='b'):
    """horizontal band (plinth cap, belt) interrupted where an opening crosses its height."""
    cuts = sorted((o[0], o[1]) for o in ops if o[2] < y1 and o[3] > y0 and o[1] > u0 and o[0] < u1)
    ua = u0
    for c0, c1 in cuts + [(u1, u1)]:
        if c0 > ua + 1e-3: box(mat, F, ua, min(c0, u1), y0, y1, d0, d1, skip)
        ua = max(ua, c1)

def arc_pts(cu, cy, r, a0, a1, n):
    return [(cu + r * math.cos(a0 + (a1 - a0) * i / n), cy + r * math.sin(a0 + (a1 - a0) * i / n)) for i in range(n + 1)]

# ---------------------------------------------------------------- mitred strips (sheet-metal cornice profile)
def offset_line(pts, d, ext0=None, ext1=None):
    allp = [ext0] + list(pts) + [ext1]
    def nrm(a, b):
        dx, dz = b[0] - a[0], b[1] - a[1]; L = math.hypot(dx, dz); return (-dz / L, dx / L)
    out = []
    for i, p in enumerate(pts):
        a, c = allp[i], allp[i + 2]
        n1 = nrm(a, p) if a else None; n2 = nrm(p, c) if c else None
        n = (n1[0] + n2[0], n1[1] + n2[1]) if (n1 and n2) else (n1 or n2)
        L = math.hypot(*n); m = (n[0] / L, n[1] / L); ref = n1 or n2
        k = d / max(0.5, m[0] * ref[0] + m[1] * ref[1])
        out.append((p[0] + m[0] * k, p[1] + m[1] * k))
    return out

def strip(mat, pts, y0, y1, d, ext0=None, ext1=None, w0=0.0):
    I = offset_line(pts, w0, ext0, ext1); O = offset_line(pts, d, ext0, ext1)
    P3 = lambda q, y: (q[0], y, q[1])
    for i in range(len(pts) - 1):
        face(mat, [P3(O[i], y0), P3(O[i + 1], y0), P3(O[i + 1], y1), P3(O[i], y1)])
        face(mat, [P3(O[i], y1), P3(O[i + 1], y1), P3(I[i + 1], y1), P3(I[i], y1)])
        face(mat, [P3(I[i], y0), P3(I[i + 1], y0), P3(O[i + 1], y0), P3(O[i], y0)])
    n = len(pts) - 1
    face(mat, [P3(I[0], y0), P3(O[0], y0), P3(O[0], y1), P3(I[0], y1)])
    face(mat, [P3(O[n], y0), P3(I[n], y0), P3(I[n], y1), P3(O[n], y1)])

def sheet_cornice(pts, yb, yl, ext0=None, ext1=None, pairs=None):
    """= 331: bed band, frieze panel, bed moulding, lip projecting 0.82 m + cap, paired scroll brackets ~1.05 m."""
    m = 'metal_cornice_cream'
    strip(m, pts, yb, yb + 0.16, 0.12, ext0, ext1)
    strip(m, pts, yb + 0.16, yl - 0.2, 0.05, ext0, ext1)
    strip(m, pts, yl - 0.2, yl, 0.32, ext0, ext1)
    strip(m, pts, yl, yl + 0.25, 0.82, ext0, ext1)
    strip(m, pts, yl + 0.25, yl + 0.29, 0.86, ext0, ext1)
    for i in range(len(pts) - 1):
        Fs = Frame(pts[i], pts[i + 1])
        n = pairs[i] if pairs else max(1, round(Fs.len / 1.05))
        for j in range(n):
            uc = Fs.len * (j + 0.5) / n
            for s in (-0.12, 0.12):
                a, b = uc + s - 0.05, uc + s + 0.05
                box(m, Fs, a, b, yb + 0.25, yl - 0.2, 0.05, 0.2, 'b')       # scroll stem
                box(m, Fs, a, b, yl - 0.55, yl - 0.2, 0.2, 0.62, 'b')       # upper scroll
                box(m, Fs, a, b, yb + 0.1, yb + 0.4, 0.12, 0.28, 'b')       # lower drop

def railing(F, u0, u1, y, d, h=0.9, step=0.12, returns_to=None):
    """iron railing parallel to the wall at depth d: top + bottom rails, square pickets; optional returns to the wall."""
    box('iron_black', F, u0, u1, y + h - 0.04, y + h, d - 0.02, d + 0.02)
    box('iron_black', F, u0, u1, y + 0.08, y + 0.11, d - 0.015, d + 0.015, 'lr')
    n = max(1, int((u1 - u0) / step))
    for i in range(n + 1):
        u = u0 + (u1 - u0) * i / n
        box('iron_black', F, u - 0.011, u + 0.011, y, y + h - 0.04, d - 0.011, d + 0.011, 'td')
    if returns_to is not None:
        for u in (u0, u1):
            box('iron_black', F, u - 0.02, u + 0.02, y + h - 0.04, y + h, returns_to, d)
            k = max(1, int((d - returns_to) / step))
            for i in range(1, k):
                dd = returns_to + (d - returns_to) * i / k
                box('iron_black', F, u - 0.011, u + 0.011, y, y + h - 0.04, dd - 0.011, dd + 0.011, 'td')

def column(F, u, d, y0, y1, r=0.2, mat='limestone', n=12):
    """round column shaft with a square base and capital."""
    c = F.p(u, 0, d)
    for i in range(n):
        a0, a1 = 2 * math.pi * i / n, 2 * math.pi * (i + 1) / n
        r0, r1 = r * 1.0, r * 0.88                       # slight entasis / taper
        P0 = (c[0] + r0 * math.cos(a0), y0 + 0.3, c[2] + r0 * math.sin(a0)); P1 = (c[0] + r0 * math.cos(a1), y0 + 0.3, c[2] + r0 * math.sin(a1))
        Q0 = (c[0] + r1 * math.cos(a0), y1 - 0.3, c[2] + r1 * math.sin(a0)); Q1 = (c[0] + r1 * math.cos(a1), y1 - 0.3, c[2] + r1 * math.sin(a1))
        face(mat, [P1, P0, Q0, Q1])
    box(mat, F, u - r - 0.06, u + r + 0.06, y0, y0 + 0.3, d - r - 0.06, d + r + 0.06)          # base / plinth
    box(mat, F, u - r - 0.02, u + r + 0.02, y1 - 0.3, y1 - 0.18, d - r - 0.02, d + r + 0.02)   # echinus
    box(mat, F, u - r - 0.1, u + r + 0.1, y1 - 0.18, y1, d - r - 0.1, d + r + 0.1)            # abacus

def text_mesh(txt, mat, F, u, y, size, d, extrude=0.012):
    """modelled lettering (Blender text -> mesh), centred at u, baseline y, on a plane at depth d facing +n."""
    cu = bpy.data.curves.new('txt', 'FONT'); cu.body = txt; cu.size = size; cu.extrude = extrude
    cu.align_x = 'CENTER'; cu.align_y = 'BOTTOM'; cu.resolution_u = 2
    ob = bpy.data.objects.new('txt', cu); bpy.context.scene.collection.objects.link(ob)
    dg = bpy.context.evaluated_depsgraph_get()
    me = ob.evaluated_get(dg).to_mesh()
    tmp = bmesh.new(); tmp.from_mesh(me)
    bmesh.ops.triangulate(tmp, faces=tmp.faces)
    for f in tmp.faces:
        pts = []
        for v in f.verts:
            lx, ly, lz = v.co                       # text: x right, y up, z out
            pts.append(F.p(u + lx, y + ly, d + extrude + lz))
        face(mat, pts)
    tmp.free(); ob.evaluated_get(dg).to_mesh_clear()
    bpy.data.objects.remove(ob); bpy.data.curves.remove(cu)

def flat_roof(mat, poly, y):
    bm = bm_of(mat)
    vs = [bm.verts.new(V((x, y, z))) for x, z in poly]
    try:
        f = bm.faces.new(vs)
        if f.normal.z < 0: f.normal_flip()
        bmesh.ops.triangulate(bm, faces=[f])
    except ValueError: pass

def roof_box(mat, cx, cz, y0, w, d, h, rot):
    c, s = math.cos(rot), math.sin(rot)
    F = Frame((cx - c * w / 2 + s * d / 2, cz + s * w / 2 + c * d / 2), (cx + c * w / 2 + s * d / 2, cz - s * w / 2 + c * d / 2))
    box(mat, F, 0, w, y0, y0 + h, -d, 0, 'd')
    return F

# ---------------------------------------------------------------- the building
def edges(poly):
    return [Frame(tuple(poly[i]), tuple(poly[(i + 1) % len(poly)])) for i in range(len(poly))]

def near(p, q): return math.hypot(p[0] - q[0], p[1] - q[1]) < 0.3

def front_run(F, u0, u1, ops, top):
    """smooth plinth to PL, banded rustication (0.43 m courses, 0.05 m channels) to BASE, cream brick above."""
    wall('limestone', F, u0, u1, 0, PL, ops, d=0.0)
    box_cut('limestone', F, u0, u1, PL - 0.1, PL, 0.0, 0.07, ops)                     # plinth cap
    y = PL
    while y < BASE - 0.1:                                                            # channels (recessed) + courses
        y1 = min(BASE, y + 0.48)
        wall('limestone', F, u0, u1, y, y + 0.05, ops, d=-0.02, reveal=True)
        wall('limestone', F, u0, u1, y + 0.05, y1, ops, d=0.02, reveal=True)
        # course top/bottom returns where no opening interrupts
        for yy, sgn in ((y + 0.05, -1), (y1, 1)):
            cuts = sorted((max(o[0], u0), min(o[1], u1)) for o in ops if o[2] < yy - 0.01 < o[3] or o[2] < yy + 0.01 < o[3])
            ua = u0
            for c0, c1 in cuts + [(u1, u1)]:
                if c0 > ua + 1e-3:
                    if sgn > 0: face('limestone', [F.p(ua, yy, 0.02), F.p(c0, yy, 0.02), F.p(c0, yy, -0.02), F.p(ua, yy, -0.02)])
                    else: face('limestone', [F.p(ua, yy, -0.02), F.p(c0, yy, -0.02), F.p(c0, yy, 0.02), F.p(ua, yy, 0.02)])
                ua = max(ua, c1)
        y = y1
    wall('brick_cream', F, u0, u1, BASE, top, ops)
    box_cut('limestone', F, u0, u1, BASE, BASE + 0.32, 0.0, 0.1, ops)                 # frieze / belt over the base

def facet_windows(F, w, ops, crown_top):
    u = F.len / 2
    window(F, u, BSM_SILL, w, BSM_H, ops, lintel=False, sill=False, mid=False)
    window(F, u, F1_SILL, w, F1_H, ops, lintel=False)
    for y in SILLS: window(F, u, y, w, UP_H, ops, ac=(round(u * 13) + round(y)) % 7 == 0)

def build_front(F):
    ops = []
    for u in (5.1, 10.8):
        window(F, u, F1_SILL, 0.8, F1_H, ops, lintel=False)
        for y in SILLS: window(F, u, y, 0.8, UP_H, ops)
    for u in (7.3, 8.6):
        for y in SILLS: window(F, u, y, 0.95, UP_H, ops, ac=(u == 8.6 and y == SILLS[0]))
    door(F, 5.4, 0, 1.0, 2.0, ops)                                                  # ROTC basement door
    door(F, 10.6, 0, 1.0, 2.0, ops, mat='iron_black', glazed=True)                  # salon basement door
    # porch arch opening (rect cut; spandrels refilled below): 1.9 wide, PL -> spring 3.0 -> crown 3.95, 0.5 deep
    u, r, ys = DOOR_U, 0.95, 3.0
    ops.append((u - r, u + r, PL, ys + r, 0.5, 'limestone'))
    for a, b in ((0, BAYS[0][0]), (BAYS[0][1], BAYS[1][0]), (BAYS[1][1], F.len)): front_run(F, a, b, ops, H)
    # arch spandrels (wall corners above the semicircle, both depths of the rustication) + curved soffit
    for sgn in (-1, 1):
        corner = (u + sgn * r, ys + r)
        arc = arc_pts(u, ys, r, math.pi, math.pi / 2, 8) if sgn < 0 else arc_pts(u, ys, r, 0, math.pi / 2, 8)
        for i in range(len(arc) - 1):
            tri = [corner, arc[i], arc[i + 1]] if sgn < 0 else [corner, arc[i + 1], arc[i]]
            face('limestone', [F.p(q[0], q[1], 0.02) for q in tri])
    arc = arc_pts(u, ys, r, 0, math.pi, 16)
    for i in range(len(arc) - 1):
        (a0, b0), (a1, b1) = arc[i], arc[i + 1]
        face('limestone', [F.p(a0, b0, 0.02), F.p(a1, b1, 0.02), F.p(a1, b1, -0.5), F.p(a0, b0, -0.5)])
    # archivolt ring (proud 0.06) + keystone
    ro, ri = r + 0.3, r
    oa, ia = arc_pts(u, ys, ro, 0, math.pi, 16), arc_pts(u, ys, ri, 0, math.pi, 16)
    for i in range(16):
        face('limestone', [F.p(*ia[i], 0.08), F.p(*oa[i], 0.08), F.p(*oa[i + 1], 0.08), F.p(*ia[i + 1], 0.08)])
        face('limestone', [F.p(*oa[i], 0.02), F.p(*oa[i + 1], 0.02), F.p(*oa[i + 1], 0.08), F.p(*oa[i], 0.08)])
        face('limestone', [F.p(*ia[i + 1], 0.02), F.p(*ia[i], 0.02), F.p(*ia[i], 0.08), F.p(*ia[i + 1], 0.08)])
    box('limestone', F, u - 0.16, u + 0.16, ys + r - 0.1, ys + r + 0.42, 0.0, 0.12)
    # recessed entrance: double wooden door with fanlight, under the arch
    g = -0.48
    face('wood_door', [F.p(u - 0.8, PL, g), F.p(u + 0.8, PL, g), F.p(u + 0.8, PL + 2.1, g), F.p(u - 0.8, PL + 2.1, g)])
    box('wood_door', F, u - 0.03, u + 0.03, PL, PL + 2.1, g, g + 0.05, 'b')
    for k in (-1, 1):
        box('wood_door', F, u + k * 0.4 - 0.25, u + k * 0.4 + 0.25, PL + 1.05, PL + 1.85, g, g + 0.03, 'b')   # raised panels
        box('wood_door', F, u + k * 0.4 - 0.25, u + k * 0.4 + 0.25, PL + 0.2, PL + 0.9, g, g + 0.03, 'b')
    face('wood_door', [F.p(u - r, PL, g - 0.01), F.p(u - 0.8, PL, g - 0.01), F.p(u - 0.8, PL + 2.1, g - 0.01), F.p(u - r, PL + 2.1, g - 0.01)])
    face('wood_door', [F.p(u + 0.8, PL, g - 0.01), F.p(u + r, PL, g - 0.01), F.p(u + r, PL + 2.1, g - 0.01), F.p(u + 0.8, PL + 2.1, g - 0.01)])
    box('wood_door', F, u - r, u + r, PL + 2.1, PL + 2.22, g, g + 0.06, 'b')                                  # transom bar
    fan = [(u - r, PL + 2.22), (u + r, PL + 2.22), (u + r, ys)] + arc_pts(u, ys, r, 0, math.pi, 12)[1:-1] + [(u - r, ys)]
    face('glassLitRotc', [F.p(q[0], q[1], g) for q in fan])
    for k in (-0.45, 0, 0.45):
        box('wood_door', F, u + k - 0.025, u + k + 0.025, PL + 2.22, ys + math.sqrt(max(0, r * r - k * k)) - 0.02, g, g + 0.04, 'b')
    text_mesh('335', 'sign_yellow', F, u, PL + 2.3, 0.22, g + 0.05, 0.01)
    # porch: floor, pedestals + columns, consoles, entablature slab, balustrade
    box('limestone', F, u - 1.75, u + 1.75, 0, PL, 0, 1.7, 'b')
    for s in (-1.25, 1.25):
        box('limestone', F, u + s - 0.3, u + s + 0.3, PL, PL + 0.7, 1.05, 1.65)
        column(F, u + s, 1.35, PL + 0.7, 4.2)
        box('limestone', F, u + s - 0.25, u + s + 0.25, 3.2, 4.2, 0.0, 0.4, 'b')     # wall console
    box('limestone', F, u - 1.75, u + 1.75, 4.2, 4.62, 0, 1.75, 'b')
    box('metal_cornice_cream', F, u - 1.85, u + 1.85, 4.62, 4.75, 0, 1.85, 'b')
    for k in [u - 1.6 + 0.26 * i for i in range(13)]:                                # balusters, front
        box('limestone', F, k - 0.06, k + 0.06, 4.75, 5.45, 1.6, 1.72, 'tdb')
    for k in (u - 1.65, u + 1.65):
        box('limestone', F, k - 0.12, k + 0.12, 4.75, 5.55, 0.2, 1.78, 'b')          # end posts
        for dd in [0.3 + 0.26 * i for i in range(5)]:
            box('limestone', F, k - 0.05, k + 0.05, 4.75, 5.45, dd - 0.05, dd + 0.05, 'tdb')
    box('metal_cornice_cream', F, u - 1.75, u + 1.75, 5.45, 5.55, 1.55, 1.78, 'b')     # handrail
    for s in (-1, 1): box('metal_cornice_cream', F, u + s * 1.7 - 0.08, u + s * 1.7 + 0.08, 5.45, 5.55, 0.1, 1.78, 'b')
    # stoop: 5 steps from the sidewalk to the porch floor, iron rails
    n, tread, wb = 5, 0.3, 2.4
    for i in range(n - 1):
        y1 = PL * (n - 1 - i) / n
        box('limestone', F, u - wb / 2, u + wb / 2, 0, y1, 1.7 + tread * i, 1.7 + tread * (i + 1), 'b')
    for s in (-1, 1):
        uu = u + s * (wb / 2 - 0.05)
        for i in range(n):
            dd = 1.7 + tread * i
            box('iron_black', F, uu - 0.015, uu + 0.015, 0, PL * (n - i) / n + 0.9, dd - 0.015, dd + 0.015, 'td')
        L = math.hypot(tread * (n - 1), PL)
        for k in range(n - 1):                                                           # sloped handrail pieces
            d0, d1 = 1.7 + tread * k, 1.7 + tread * (k + 1)
            y0_, y1_ = PL * (n - k) / n + 0.9, PL * (n - k - 1) / n + 0.9
            face('iron_black', [F.p(uu - 0.02, y0_, d0), F.p(uu - 0.02, y1_, d1), F.p(uu - 0.02, y1_ + 0.04, d1), F.p(uu - 0.02, y0_ + 0.04, d0)])
            face('iron_black', [F.p(uu + 0.02, y1_, d1), F.p(uu + 0.02, y0_, d0), F.p(uu + 0.02, y0_ + 0.04, d0), F.p(uu + 0.02, y1_ + 0.04, d1)])
            face('iron_black', [F.p(uu - 0.02, y0_ + 0.04, d0), F.p(uu - 0.02, y1_ + 0.04, d1), F.p(uu + 0.02, y1_ + 0.04, d1), F.p(uu + 0.02, y0_ + 0.04, d0)])
    # hanging porch lantern
    box('iron_black', F, u - 0.02, u + 0.02, 3.75, 4.2, 0.98, 1.02, 'td')
    box('lampRotc', F, u - 0.13, u + 0.13, 3.4, 3.75, 0.87, 1.13)
    box('iron_black', F, u - 0.16, u + 0.16, 3.75, 3.8, 0.84, 1.16)
    # stone balconies on consoles (F3, F5), solid balustrade panel + rail
    for y0 in (SILLS[1], SILLS[3]):
        y = y0 - 0.08
        box('limestone', F, 6.45, 9.45, y - 0.2, y, 0, 0.75, 'b')
        for k in (6.75, 9.15): box('limestone', F, k - 0.12, k + 0.12, y - 0.75, y - 0.2, 0, 0.6, 'b')
        box('limestone', F, 6.5, 9.4, y, y + 0.85, 0.6, 0.72)
        for k in (6.5, 9.4): box('limestone', F, k - 0.07, k + 0.07, y, y + 0.85, 0, 0.72, 'b')
        box('metal_cornice_cream', F, 6.45, 9.45, y + 0.85, y + 0.93, 0.55, 0.76)
    # iron Juliet balconies on the narrow centre windows (F3..F5)
    for u2 in (5.1, 10.8):
        for y in SILLS[1:]:
            box('limestone', F, u2 - 0.55, u2 + 0.55, y - 0.15, y - 0.03, 0, 0.42, 'b')
            railing(F, u2 - 0.5, u2 + 0.5, y - 0.03, 0.38, h=0.85, returns_to=0.02, step=0.12 if y < ZONE_C else 0.25)
    # basement awnings + lettering (2021 photo: red "ARMY ROTC" with yellow letters; black salon awning "TBL")
    for ua, mat, txt, tm in ((5.4, 'awning_red', 'ARMY ROTC', 'sign_yellow'), (10.6, 'iron_black', 'TBL', 'frame_white')):
        a, b, yy, dd = ua - 0.85, ua + 0.85, 2.55, 1.0
        yl = yy - 0.45
        face(mat, [F.p(a, yl, dd), F.p(b, yl, dd), F.p(b, yy, 0), F.p(a, yy, 0)])
        face(mat, [F.p(b, yl, dd), F.p(a, yl, dd), F.p(a, yy, 0), F.p(b, yy, 0)])
        box(mat, F, a, b, yl - 0.28, yl, dd - 0.02, dd, 'b')
        for s, k in ((a, 1), (b, -1)):
            tri = [F.p(s, yy, 0), F.p(s, yl - 0.28, dd), F.p(s, yl, dd)]
            face(mat, tri if k > 0 else tri[::-1]); face(mat, tri[::-1] if k > 0 else tri)
        for s in (a + 0.03, b - 0.03): box('iron_black', F, s - 0.02, s + 0.02, 0, yl - 0.28, dd - 0.05, dd - 0.01, 'td')
        text_mesh(txt, tm, F, ua, yl - 0.25, 0.2, dd, 0.008)
    # blade sign on a bracket by the salon entrance (perpendicular to the wall)
    box('iron_black', F, 9.93, 9.97, 2.95, 3.0, 0.2, 1.65)
    Fb = Frame(F.xz(9.95, 1.6), F.xz(9.95, 0.3))
    box('iron_black', Fb, 0.05, 1.25, 1.95, 2.85, -0.02, 0.02)
    for fr in (Fb, Frame(Fb.b, Fb.a)):
        text_mesh('TBL', 'frame_white', fr, fr.len / 2, 2.3, 0.3, 0.02, 0.006)
    # centre sheet-metal cornice (runs 0.3 m into the bay crowns)
    for a, b in ((0, BAYS[0][0] + 0.3), (BAYS[0][1] - 0.3, BAYS[1][0] + 0.3), (BAYS[1][1] - 0.3, F.len)):
        sheet_cornice([F.xz(a), F.xz(b)], COR, LIP, pairs=[max(0, round((b - a - 0.6) / 1.05))])
    # areaway railings beside the stoop (gaps at the basement doors 5.4 / 10.6)
    for a, b in ((0.15, 4.85), (5.95, DOOR_U - 1.45), (DOOR_U + 1.45, 10.05), (11.15, F.len - 0.15)):
        railing(F, a, b, 0, 1.45, h=1.05, returns_to=0.05)

def build_bays(F):
    for u0, u1 in BAYS:
        pts = [F.xz(u0, 0), F.xz(u0 + PROJ, PROJ), F.xz(u1 - PROJ, PROJ), F.xz(u1, 0)]
        for k in range(3):
            Fk = Frame(pts[k], pts[k + 1]); ops = []
            facet_windows(Fk, 1.15 if k == 1 else 0.55, ops, CROWN)
            front_run(Fk, 0, Fk.len, ops, CROWN)
        sheet_cornice(pts, COR, BAY_LIP, F.xz(u0 - 1), F.xz(u1 + 1), [1, 2, 1])
        face('brick_cream', [F.p(u1, H - 0.3, 0), F.p(u0, H - 0.3, 0), F.p(u0, CROWN, 0), F.p(u1, CROWN, 0)])
        flat_roof('metal_cornice_cream', pts, CROWN)

def build_back(E, F):
    for Fe in E:
        if Fe is F: continue
        if any(near(Fe.a, p) for p in PARTY):                       # party walls (against 331 / 337): plain, inset
            quad('brick_common', Fe, 0, 0, Fe.len, H, -0.08)
            continue
        ops = []
        if Fe.len >= 1.3:
            n = max(1, round((Fe.len - 0.6) / 2.6))
            for i in range(n):
                u = Fe.len * (i + 0.5) / n
                for y in [F1_SILL] + SILLS:
                    window(Fe, u, y, min(0.95, Fe.len - 0.4), 1.6, ops, dep=0.15)
        wall('brick_common', Fe, 0, Fe.len, 0, H, ops)
        box('limestone', Fe, 0, Fe.len, H - 0.05, H + 0.25, -0.25, 0.03, 'd')           # parapet coping

def build_roof(F):
    flat_roof('roof_tar', POLY, H - 0.05)
    for ct in COURTS: flat_roof('roof_tar', ct, 0.06)               # light-court floors (dark gravel)
    rot = math.atan2(-F.t[1], F.t[0])
    Fb = roof_box('metal_grey', 55.0, -116.0, H, 2.8, 2.8, 3.0, rot)    # skylight bulkhead -> 21 m
    # pyramidal cap to 22.1
    c = [Fb.p(0, H + 3.0, 0), Fb.p(2.8, H + 3.0, 0), Fb.p(2.8, H + 3.0, -2.8), Fb.p(0, H + 3.0, -2.8)]
    apex = Fb.p(1.4, H + 4.1, -1.4)
    for i in range(4):
        a, b = c[i], c[(i + 1) % 4]
        face('metal_grey', [a, b, apex])
    roof_box('metal_grey', 50.5, -125.0, H, 1.2, 1.2, 0.9, rot)
    roof_box('metal_grey', 58.5, -106.0, H, 1.0, 1.4, 1.1, rot)

def finish():
    col = bpy.data.collections.get(SLUG)
    if col is None:
        col = bpy.data.collections.new(SLUG); bpy.context.scene.collection.children.link(col)
    for o in list(bpy.data.objects): bpy.data.objects.remove(o, do_unlink=True)
    for m in list(bpy.data.meshes):
        if m.users == 0: bpy.data.meshes.remove(m)
    for m in list(bpy.data.materials):
        if m.users == 0: bpy.data.materials.remove(m)
    tris = 0
    for name, bm in BM.items():
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
        uv = bm.loops.layers.uv.verify(); T = 1.0
        for f in bm.faces:
            nn = f.normal
            for l in f.loops:
                co = l.vert.co
                if abs(nn.z) > 0.8: l[uv].uv = (co.x / T, co.y / T)
                elif abs(nn.y) >= abs(nn.x): l[uv].uv = ((co.x if nn.y < 0 else -co.x) / T, co.z / T)
                else: l[uv].uv = ((co.y if nn.x > 0 else -co.y) / T, co.z / T)
        me = bpy.data.meshes.new(SLUG + ':' + name); bm.to_mesh(me); bm.free()
        me.materials.append(material(name))
        ob = bpy.data.objects.new(SLUG + ':' + name, me); col.objects.link(ob)
        tris += sum(len(p.vertices) - 2 for p in me.polygons)
    print('ROTC BUILT', len(BM), 'objects', tris, 'tris')

def main():
    E = edges(POLY)
    F = next(e for e in E if near(e.a, FRONT_A))
    build_front(F); build_bays(F); build_back(E, F); build_roof(F)
    finish()
    bpy.ops.wm.save_mainfile()
    sys.argv = [sys.argv[0], '--', os.path.join(REPO, 'assets/glb/north', SLUG + '.glb')]
    bp = os.path.join(REPO, 'tools/blender/blend2glb.py')
    exec(compile(open(bp).read(), bp, 'exec'), {'__name__': '__main__', '__file__': bp})

main()
