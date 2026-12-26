# Headless Blender generator for the Columbus Garage walk route.
#   blender -b --python gen_blend.py -- walk   <walk.json> <texdir> <out.blend>
#   blender -b --python gen_blend.py -- bridge <walk.json> <texdir> <out.blend>
# Builds ONE joined mesh object per file (one draw call per material in the game), from the same
# walk.json the JS colliders/walkables use. Axes: game (x east, y up, z south) -> Blender (x, -z, y).
import bpy, json, math, os, sys, random
argv = sys.argv[sys.argv.index('--') + 1:]
MODE, CFG, TEX, OUT = argv[0], argv[1], argv[2], argv[3]
C = json.load(open(CFG)); T = json.load(open(os.path.join(TEX, 'tex.json')))
O, U, N = C['O'], C['U'], C['N']
F, OFF, BY = C['F'], C['OFF'], C['BY']
YO = [k * F for k in range(6)]; YI = [y + OFF for y in YO]
AW, AH = T['atlasSize']

def W(s, d): return (O[0] + U[0] * s + N[0] * d, O[1] + U[1] * s + N[1] * d)
def P(s, d, y): x, z = W(s, d); return (x, y, z)

# palette swatch index by name
PI = dict(conc=0, concL=1, precast=2, precastD=3, red=4, redD=5, alu=6, black=7, board=8, yellow=9, blue=10, white=11,
          tread=12, gdark=13, tire=14, cWhite=15, cSilver=16, cBlack=17, cGrey=18, cRed=19, cBlue=20, cGreen=21, cBeige=22,
          jersey=23, galv=24, mat=25, wrail=26, blight=27, lglass=28, brake=29, concW=30, slate=31, concG=32, nose=33)
def pal(name):
    i = PI[name]; return (((i % 8) * 64 + 32) / 512, 1 - ((i // 8) * 64 + 32) / 512)
def reg(name, cu0=0, cu1=1, cv0=0, cv1=1):
    x, y, w, h = T['atlas'][name]; e = 2
    u0, u1 = (x + e) / AW, (x + w - e) / AW
    vt, vb = 1 - (y + e) / AH, 1 - (y + h - e) / AH
    return (u0 + (u1 - u0) * cu0, u0 + (u1 - u0) * cu1, vb + (vt - vb) * cv0, vb + (vt - vb) * cv1)

class MB:
    def __init__(self): self.v = []; self.f = []; self.uv = []; self.m = []; self.mats = []
    def mi(self, mat):
        if mat not in self.mats: self.mats.append(mat)
        return self.mats.index(mat)
    def face(self, mat, pts, uvs):
        b = len(self.v)
        for (x, y, z) in pts: self.v.append((x, -z, y))
        self.f.append(tuple(range(b, b + len(pts)))); self.uv.append(list(uvs)); self.m.append(self.mi(mat))
    def pface(self, col, pts): self.face('PAL', pts, [pal(col)] * len(pts))
    def hexa(self, col, p, mat='PAL', uvs=None):
        # p: 8 points, bottom ring 0-3, top ring 4-7 (same order)
        for q in [(0, 1, 2, 3), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]:
            self.face(mat, [p[i] for i in q], uvs or [pal(col)] * 4)
    def box_sd(self, col, s0, s1, d0, d1, y0, y1, yt=None):
        # yt: optional (y at s0, y at s1) for a sloped top along s; or callable(s,d)
        top = lambda s, d: (yt(s, d) if callable(yt) else y1)
        c = [(s0, d0), (s1, d0), (s1, d1), (s0, d1)]
        self.hexa(col, [P(s, d, y0) for s, d in c] + [P(s, d, top(s, d)) for s, d in c])
    def seg(self, col, a, b, w, h=None):
        # square-section bar between 3D game points a and b
        h = h or w
        tx, ty, tz = b[0] - a[0], b[1] - a[1], b[2] - a[2]; L = math.sqrt(tx * tx + ty * ty + tz * tz) or 1e-6
        tx, ty, tz = tx / L, ty / L, tz / L
        sx, sy, sz = -tz, 0, tx                                    # side = t x up (horizontal)
        sl = math.hypot(sx, sz)
        if sl < 1e-4: sx, sy, sz = U[0], 0, U[1]; sl = 1
        sx, sz = sx / sl, sz / sl
        ux, uy, uz = sy * tz - sz * ty, sz * tx - sx * tz, sx * ty - sy * tx   # up2 = side x t
        def c(p, i, j): return (p[0] + sx * i * w / 2 + ux * j * h / 2, p[1] + sy * i * w / 2 + uy * j * h / 2, p[2] + sz * i * w / 2 + uz * j * h / 2)
        ring = [(-1, -1), (1, -1), (1, 1), (-1, 1)]
        self.hexa(col, [c(a, i, j) for i, j in ring] + [c(b, i, j) for i, j in ring])
    def cyl(self, col, x, z, r, y0, y1, n=8):
        pts0 = [(x + math.cos(2 * math.pi * k / n) * r, y0, z + math.sin(2 * math.pi * k / n) * r) for k in range(n)]
        pts1 = [(p[0], y1, p[2]) for p in pts0]
        for k in range(n):
            j = (k + 1) % n; self.pface(col, [pts0[k], pts0[j], pts1[j], pts1[k]])
        self.pface(col, pts1)
    def decal(self, name, p0, p1, p2, p3, crop=(0, 1, 0, 1), mat='ATLAS'):
        u0, u1, v0, v1 = reg(name, *crop)
        self.face(mat, [p0, p1, p2, p3], [(u0, v0), (u1, v0), (u1, v1), (u0, v1)])

    def build(self, name, matdefs):
        me = bpy.data.meshes.new(name)
        me.from_pydata(self.v, [], self.f)
        uvl = me.uv_layers.new(name='UVMap')
        li = 0
        for fi, poly in enumerate(me.polygons):
            for k, loop in enumerate(poly.loop_indices): uvl.data[loop].uv = self.uv[fi][k]
            poly.material_index = self.m[fi]
        for mname in self.mats: me.materials.append(matdefs[mname])
        me.validate(); me.update()
        ob = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(ob)
        return ob

def image(fn, closest=False):
    im = bpy.data.images.load(os.path.join(TEX, fn)); im.pack(); return im
def mat_tex(name, img, alpha=None, rough=0.85, metal=0.0, closest=False):
    m = bpy.data.materials.new(name); m.use_nodes = True; m.use_backface_culling = False
    nt = m.node_tree; b = nt.nodes['Principled BSDF']
    t = nt.nodes.new('ShaderNodeTexImage'); t.image = img
    if closest: t.interpolation = 'Closest'
    nt.links.new(t.outputs['Color'], b.inputs['Base Color'])
    b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    if alpha:
        nt.links.new(t.outputs['Alpha'], b.inputs['Alpha'])
        m.blend_method = 'CLIP' if alpha == 'clip' else 'BLEND'
        try: m.alpha_threshold = 0.5
        except Exception: pass
    return m
def mat_flat(name, rgba, rough=0.1, metal=0.2, emit=None, alpha=None):
    m = bpy.data.materials.new(name); m.use_nodes = True; m.use_backface_culling = False
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = rgba; b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    if emit:
        b.inputs['Emission Color'].default_value = emit; b.inputs['Emission Strength'].default_value = 1.0
    if alpha is not None:
        b.inputs['Alpha'].default_value = alpha; m.blend_method = 'BLEND'
    return m

bpy.ops.wm.read_factory_settings(use_empty=True)
mb = MB()
R = random.Random(795)

def clamp(x, a, b): return max(a, min(b, x))
def rail_line(col, pts, ys, w=0.05):
    # pts: list of (s,d,ybase); rails at ybase + each y in ys
    for yy in ys:
        for a, b in zip(pts, pts[1:]): mb.seg(col, P(a[0], a[1], a[2] + yy), P(b[0], b[1], b[2] + yy), w)
def posts(col, pts, h, step=2.0, w=0.05):
    for a, b in zip(pts, pts[1:]):
        L = math.hypot(b[0] - a[0], b[1] - a[1]); n = max(1, round(L / step))
        for k in range(n + (1 if b is pts[-1] else 0)):
            t = k / n; s = a[0] + (b[0] - a[0]) * t; d = a[1] + (b[1] - a[1]) * t; y = a[2] + (b[2] - a[2]) * t
            mb.seg(col, P(s, d, y), P(s, d, y + h), w)
def railing(col, pts, h=1.0, mid=True, step=2.0):
    posts(col, pts, h, step); rail_line(col, pts, [h, h * 0.5] if mid else [h])

# ====================================================================================== WALK (garage)
def build_walk():
    # ---- blue paw-print walkway along the route
    route = [[85.5, 28.4, 0.07]] + C['route']
    for i, (a, b) in enumerate(zip(route, route[1:])):
        ds, dd = b[0] - a[0], b[1] - a[1]; L = math.hypot(ds, dd)
        if L < 0.6: continue
        ts, td = ds / L, dd / L; ns, nd = -td, ts
        flatA = abs(b[2] - a[2]) < 1e-3
        e0 = 1.0 if (flatA and i > 1) else 0.0; e1 = 1.0 if flatA else 0.0
        y0 = 0.018 + 0.004 * (i % 2)
        n = max(1, math.ceil((L + e0 + e1) / 4.0))
        for k in range(n):
            t0 = -e0 + k * 4.0; t1 = min(L + e1, t0 + 4.0)
            def pt(t, side):
                tt = clamp(t, 0, L); y = a[2] + (b[2] - a[2]) * (tt / L) + y0
                return P(a[0] + ts * t + ns * side, a[1] + td * t + nd * side, y)
            name = 'walk_paw' if k % 2 == 0 else 'walk_plain'
            mb.decal(name, pt(t0, -1.0), pt(t1, -1.0), pt(t1, 1.0), pt(t0, 1.0), crop=(0, (t1 - t0) / 4.0, 0, 1))

    def flat_decal(name, s, d, y, w, l, ang=0.0):
        # w across (d-ish), l along; ang rotates in the s/d plane (0 = 'up' of the image points to +s)
        ca, sa = math.cos(ang), math.sin(ang)
        def q(u, v): return P(s + v * ca - u * sa, d + v * sa + u * ca, y + 0.02)
        mb.decal(name, q(-w / 2, -l / 2), q(w / 2, -l / 2), q(w / 2, l / 2), q(-w / 2, l / 2))
    def wall_decal(name, s, d, y0, w, h, normal):
        # vertical decal centred at (s,d), facing normal 's+','s-','d+','d-'
        # a = left edge as seen by a viewer facing the decal (image u = 0)
        if normal in ('s+', 's-'):
            sg = 1 if normal == 's+' else -1
            a, b = (s, d - w / 2 * sg), (s, d + w / 2 * sg)
        else:
            sg = 1 if normal == 'd+' else -1
            a, b = (s + w / 2 * sg, d), (s - w / 2 * sg, d)
        mb.decal(name, P(*a, y0), P(*b, y0), P(*b, y0 + h), P(*a, y0 + h))

    # accessible stall symbols, arrows
    for s, d, y in [(3.3, 55.6, 3.1), (3.3, 64.4, 3.1), (66.0, 19.4, 1.55), (63.3, 19.4, 1.55)]:
        flat_decal('ada', s, d, y, 1.5, 1.5, 0 if y > 2 else math.pi / 2)
    for s, d, y, nm, ang in [(40.0, 24.7, 1.55, 'arrow2', math.pi), (58.0, 24.7, 1.55, 'arrow1', math.pi), (25.9, 46.0, 1.55, 'arrow1', -math.pi / 2),
                             (26.0, 62.0, 1.55, 'arrow2', -math.pi / 2), (9.3, 40.0, 3.1, 'arrow1', math.pi / 2), (33.5, 23.6, 1.55, 'arrow2', math.pi), (9.3, 64.0, 3.1, 'arrow2', math.pi / 2)]:
        flat_decal(nm, s, d, y, 1.6, 1.6, ang)
    # yellow curbs (wheel stops / curb stripes)
    for (s0, s1, d0, d1, y) in [(5.05, 5.25, 61.6, 66.0, 3.1), (70.5, 72.0, 26.75, 26.95, 1.55), (17.8, 23.2, 70.3, 70.5, 1.55),
                                 (29.0, 37.0, 26.7, 26.95, 1.55)]:   # garage-10: yellow curb beside the walkway before its turn
        mb.box_sd('yellow', s0, s1, d0, d1, y, y + 0.15)

    # trench railings (ramp from the lobby up to the 1.55 deck)
    tr = C['trench']
    for d in (tr['d0'], tr['d1']):
        railing('alu', [(tr['s0'] + 0.6, d, OFF), (tr['s1'], d, OFF)], 1.0)

    # ---- tower E (795 Columbus Ave): lobby, NW board wall, SE facade dressing, red stair
    E, dE, pE, sE = C['towerE'], C['doorE'], C['passE'], C['stairE']
    mb.box_sd('mat', E['s0'], E['s1'], E['d0'], E['d1'], -0.05, 0.07)
    sw0, sw1 = E['s0'] + 0.02, E['s0'] + 0.16; top = E['wall'] - 0.5
    mb.box_sd('board', sw0, sw1, E['d0'], pE['d0'], 0, top); mb.box_sd('board', sw0, sw1, pE['d1'], E['d1'], 0, top)
    mb.box_sd('board', sw0, sw1, pE['d0'], pE['d1'], pE['h'], top)
    # deck-side steel door + DRY STANDPIPE CONTROL VALVE label (garage-9)
    mb.box_sd('alu', E['s0'] - 0.04, sw0, 30.55, 31.65, OFF, OFF + 2.25)
    mb.box_sd('gdark', E['s0'] - 0.06, E['s0'] - 0.04, 30.65, 31.55, OFF + 0.1, OFF + 2.1)
    wall_decal('dry', E['s0'] - 0.08, 31.1, OFF + 1.75, 0.46, 0.23, 's-')
    # lobby-side panels (garage-8): FIRE ALARM + YOU MATTER sign
    wall_decal('fire', sw1 + 0.02, 30.55, 2.55, 0.45, 0.45, 's+')
    wall_decal('help', sw1 + 0.02, 31.3, 2.55, 0.54, 0.36, 's+')
    # SE facade: 3 glazing columns between the corner piers, door in the left column (seen from the street)
    sF = E['s1'] - 0.05; gd = [27.2, 28.9, 30.6, 32.3]
    GL = 'GLASS'
    def gq(d0, d1, y0, y1, s=sF): mb.face(GL, [P(s, d0, y0), P(s, d1, y0), P(s, d1, y1), P(s, d0, y1)], [(0, 0), (1, 0), (1, 1), (0, 1)])
    gq(gd[0], gd[1], dE['h'], top); gq(gd[1], gd[3], 0.4, top)
    rows = [0.4, dE['h'], 3.6, 4.05] + [4.05 + 1.5 * k for k in range(1, 10) if 4.05 + 1.5 * k < top]
    for d in gd: mb.box_sd('alu', sF - 0.08, sF + 0.06, d - 0.045, d + 0.045, 0, top)
    for y in rows:
        d0 = gd[1] if y < dE['h'] - 0.1 else gd[0]
        mb.box_sd('alu', sF - 0.08, sF + 0.06, d0, gd[3], y - 0.04, y + 0.04)
    mb.box_sd('redD', sF - 0.02, sF + 0.1, gd[0] - 0.05, gd[3] + 0.05, 3.6, 4.05)            # red band between the tiers
    mb.box_sd('precast', sF - 0.1, E['s1'], gd[1], gd[3], 0, 0.4)
    mb.box_sd('alu', sF - 0.1, sF + 0.08, gd[0], gd[1], -0.02, 0.015)                          # threshold
    # window graphics (white four-point stars, clipped to the glazing), 795, LVX VERITAS VIRTVS
    def star(dc, yc, sz, y0=0.0, y1=top, dlo=gd[0], dhi=gd[3]):
        a0, a1, b0, b1 = dc - sz / 2, dc + sz / 2, yc - sz / 2, yc + sz / 2
        c0, c1, e0, e1 = max(a0, dlo), min(a1, dhi), max(b0, y0), min(b1, y1)
        if c1 <= c0 or e1 <= e0: return
        s = sF + 0.025
        # image x runs with -d when seen from outside (facing +s): u from d1 side
        mb.decal('star', P(s, c0, e0), P(s, c1, e0), P(s, c1, e1), P(s, c0, e1),
                 crop=((c0 - a0) / sz, (c1 - a0) / sz, (e0 - b0) / sz, (e1 - b0) / sz))
    for dc, yc, sz, lo, hi in [(29.6, 1.0, 2.4, 0.4, 3.6), (32.4, 2.7, 1.8, 0.4, 3.6), (27.2, 5.1, 1.9, 4.05, top), (31.9, 5.4, 2.3, 4.05, top),
                               (29.75, 9.0, 2.4, 7.0, top), (32.3, 8.4, 1.5, 4.05, top), (27.6, 12.0, 2.0, 4.05, top), (31.0, 14.6, 2.2, 4.05, top)]:
        star(dc, yc, sz, lo, hi)
    s = sF + 0.03
    mb.decal('795', P(s, 27.3, 2.6), P(s, 28.85, 2.6), P(s, 28.85, 3.38), P(s, 27.3, 3.38))
    mb.decal('lvx', P(s, 28.85, 5.75), P(s, 30.65, 5.75), P(s, 30.65, 6.58), P(s, 28.85, 6.58))
    # lantern on the left pier, emergency phone on the right pier, 4 yellow bollards
    lx = E['s1']
    mb.seg('black', P(lx, 26.9, 3.55), P(lx + 0.35, 26.9, 3.55), 0.05)
    mb.box_sd('black', lx + 0.25, lx + 0.55, 26.75, 27.05, 3.15, 3.25); mb.box_sd('black', lx + 0.25, lx + 0.55, 26.75, 27.05, 3.7, 3.8)
    mb.face('LAMP', [P(lx + 0.27, 26.77, 3.25), P(lx + 0.53, 26.77, 3.25), P(lx + 0.53, 26.77, 3.7), P(lx + 0.27, 26.77, 3.7)], [(0, 0)] * 4)
    mb.face('LAMP', [P(lx + 0.27, 27.03, 3.25), P(lx + 0.53, 27.03, 3.25), P(lx + 0.53, 27.03, 3.7), P(lx + 0.27, 27.03, 3.7)], [(0, 0)] * 4)
    mb.face('LAMP', [P(lx + 0.53, 26.77, 3.25), P(lx + 0.53, 27.03, 3.25), P(lx + 0.53, 27.03, 3.7), P(lx + 0.53, 26.77, 3.7)], [(0, 0)] * 4)
    mb.box_sd('blue', lx, lx + 0.18, 32.4, 32.8, 0.95, 1.7); mb.box_sd('blight', lx + 0.02, lx + 0.16, 32.47, 32.73, 1.7, 1.84)
    mb.box_sd('gdark', lx + 0.18, lx + 0.19, 32.5, 32.7, 1.05, 1.35)
    for d in C['bollardsE']:
        x, z = W(lx + 0.75, d); mb.cyl('yellow', x, z, 0.13, 0, 1.05)
    # red switchback stair (concrete treads, red stringers and pipe rails)
    def flight(lane, sA, sB, yA, yB, axis='s', fixed=None, solid=False, tread='tread'):
        # lane = (c0,c1) cross range; runs from coordinate A (low, yA) to B (high, yB) along axis
        n = 9; rise = (yB - yA) / n
        for k in range(n):
            a = sA + (sB - sA) * k / n; b = sA + (sB - sA) * (k + 1) / n
            y1 = yA + rise * (k + 1); y0 = (0 if solid else y1 - rise - 0.18)
            if axis == 's': mb.box_sd(tread, min(a, b), max(a, b), lane[0], lane[1], y0, y1)
            else: mb.box_sd(tread, lane[0], lane[1], min(a, b), max(a, b), y0, y1)
    def redflight(lane, sA, sB, yA, yB, axis='s'):
        flight(lane, sA, sB, yA, yB, axis)
        for c in lane:
            pa = (sA, c) if axis == 's' else (c, sA); pb = (sB, c) if axis == 's' else (c, sB)
            mb.seg('red', P(*pa, yA - 0.1), P(*pb, yB - 0.1), 0.06, 0.3)                    # stringer
            mb.seg('red', P(*pa, yA + 0.95), P(*pb, yB + 0.95), 0.05)                        # pipe rail
            mb.seg('red', P(*pa, yA + 0.5), P(*pb, yB + 0.5), 0.04)
            for t in (0.15, 0.85):
                pp = (sA + (sB - sA) * t, c) if axis == 's' else (c, sA + (sB - sA) * t); yy = yA + (yB - yA) * t
                mb.seg('red', P(*pp, yy), P(*pp, yy + 0.95), 0.05)
    la, lb = (sE['d0'] + 0.05, 31.25), (31.35, sE['d1'])
    sNW, sSE = sE['s0'] + 1.2, sE['s0'] + 1.2 + 2.24
    for k in range(10):
        y0 = k * OFF
        if k % 2 == 0: redflight(la, sSE, sNW, y0, y0 + OFF)
        else: redflight(lb, sNW, sSE, y0, y0 + OFF)
        if k % 2 == 0: mb.box_sd('tread', sE['s0'], sNW, sE['d0'] + 0.05, sE['d1'], y0 + OFF - 0.2, y0 + OFF)
        else: mb.box_sd('tread', sSE, sSE + 1.2, sE['d0'] + 0.05, sE['d1'], y0 + OFF - 0.2, y0 + OFF)
        mb.seg('red', P(sSE if k % 2 == 0 else sNW, 31.3, y0 + 0.5 * OFF + 0.9), P(sSE if k % 2 == 0 else sNW, 31.3, y0 + 0.5 * OFF + 1.6), 0.05)
    # lobby pendant
    mb.box_sd('alu', 86.0, 86.5, 27.9, 28.4, 3.85, 3.9); mb.face('LAMP', [P(86.0, 27.9, 3.849), P(86.5, 27.9, 3.849), P(86.5, 28.4, 3.849), P(86.0, 28.4, 3.849)], [(0, 0)] * 4)

    # ---- tower N (rail side): glazed NW facade (garage-13), vestibule passage at bridge level, red stair
    Tn, pN, stN = C['towerN'], C['passN'], C['stairN']
    sO = Tn['s0']; Hn = Tn['h']
    piers = [(53.0, 53.9), (57.3, 58.2), (61.6, 62.5), (65.9, 66.8)]
    for d0, d1 in piers: mb.box_sd('precast', sO - 0.35, sO + 0.15, d0, d1, 0, Hn)
    gtop = Hn - 0.8; sg = sO + 0.02
    bays = [(53.9, 57.3), (58.2, 61.6), (62.5, 65.9)]
    for i, (d0, d1) in enumerate(bays):
        if i == 1:
            gq(d0, pN['d0'], 0.4, gtop, sg); gq(pN['d1'], d1, 0.4, gtop, sg); gq(pN['d0'], pN['d1'], 0.4, BY - 0.45, sg); gq(pN['d0'], pN['d1'], BY + 2.4, gtop, sg)
        else: gq(d0, d1, 0.4, gtop, sg)
        dm = (d0 + d1) / 2
        for d in (d0, dm, d1):
            if i == 1 and d == dm: continue
            mb.box_sd('alu', sg - 0.08, sg + 0.06, d - 0.045, d + 0.045, 0.4, gtop)
        for y in [0.4, BY - 0.45, BY + 2.4, BY + 3.0, BY + 3.35] + [BY + 3.35 + 1.5 * k for k in range(1, 12) if BY + 3.35 + 1.5 * k < gtop] + [gtop]:
            if i == 1 and BY - 0.4 < y < BY + 2.45:
                mb.box_sd('alu', sg - 0.08, sg + 0.06, d0, pN['d0'], y - 0.04, y + 0.04); mb.box_sd('alu', sg - 0.08, sg + 0.06, pN['d1'], d1, y - 0.04, y + 0.04)
            else: mb.box_sd('alu', sg - 0.08, sg + 0.06, d0, d1, y - 0.04, y + 0.04)
    for dd in (pN['d0'], pN['d1']): mb.box_sd('alu', sg - 0.1, sg + 0.08, dd - 0.06, dd + 0.06, BY, BY + 2.4)
    mb.box_sd('precast', sO - 0.3, sO + 0.12, 53.9, 65.9, BY - 0.45, BY)                          # spandrel at deck level
    mb.box_sd('redD', sO - 0.12, sO + 0.08, 53.9, 65.9, BY + 3.0, BY + 3.35)                       # red band
    mb.box_sd('precast', sO - 0.2, sO + 0.12, 53.9, 65.9, gtop, Hn)
    # Route to 716 Columbus Place (both sides of the door), two black lanterns
    for dc in (57.75, 62.05):
        wall_decal('route', sO - 0.37, dc, BY + 1.0, 0.42, 0.63, 's-')
        mb.seg('black', P(sO - 0.35, dc, BY + 2.75), P(sO - 0.7, dc, BY + 2.75), 0.05)
        mb.box_sd('black', sO - 0.85, sO - 0.55, dc - 0.15, dc + 0.15, BY + 2.35, BY + 2.45); mb.box_sd('black', sO - 0.85, sO - 0.55, dc - 0.15, dc + 0.15, BY + 2.9, BY + 3.0)
        for (a, b) in [((sO - 0.84, dc - 0.14), (sO - 0.56, dc - 0.14)), ((sO - 0.84, dc + 0.14), (sO - 0.56, dc + 0.14)), ((sO - 0.84, dc - 0.14), (sO - 0.84, dc + 0.14)), ((sO - 0.56, dc - 0.14), (sO - 0.56, dc + 0.14))]:
            mb.face('LAMP', [P(*a, BY + 2.45), P(*b, BY + 2.45), P(*b, BY + 2.9), P(*a, BY + 2.9)], [(0, 0)] * 4)
    # interior: SE wall with the vestibule door, liners, floors, passage partitions
    sI = Tn['s1']
    mb.box_sd('precast', sI - 0.2, sI, Tn['d0'], pN['d0'], 0, Hn); mb.box_sd('precast', sI - 0.2, sI, pN['d1'], Tn['d1'], 0, Hn)
    mb.box_sd('precast', sI - 0.2, sI, pN['d0'], pN['d1'], 0, BY); mb.box_sd('precast', sI - 0.2, sI, pN['d0'], pN['d1'], BY + 2.5, Hn)
    for dd in (pN['d0'], pN['d1']): mb.box_sd('alu', sI - 0.25, sI + 0.05, dd - 0.06, dd + 0.06, BY, BY + 2.5)
    mb.box_sd('alu', sI - 0.25, sI + 0.05, pN['d0'], pN['d1'], BY + 2.4, BY + 2.5)
    mb.box_sd('board', sO + 0.15, sI - 0.2, Tn['d0'] + 0.0, Tn['d0'] + 0.15, 0, Hn - 0.3)
    mb.box_sd('board', sO + 0.15, sI - 0.2, Tn['d1'] - 0.15, Tn['d1'], 0, Hn - 0.3)
    for y in [BY] + [BY + F * k for k in range(1, 7) if BY + F * k < Hn - 1]:
        mb.box_sd('conc', sO + 0.15, sI - 0.2, stN['d1'] + 0.1, Tn['d1'] - 0.15, y - 0.25, y)
    for dd, sgn in ((pN['d0'] - 0.1, -1), (pN['d1'] + 0.1, 1)):
        mb.box_sd('board', sO + 0.2, sI - 0.2, dd - 0.06, dd + 0.06, BY, BY + 1.0)
        mb.face(GL, [P(sO + 0.2, dd, BY + 1.0), P(sI - 0.2, dd, BY + 1.0), P(sI - 0.2, dd, BY + 2.6), P(sO + 0.2, dd, BY + 2.6)], [(0, 0), (1, 0), (1, 1), (0, 1)])
        mb.box_sd('board', sO + 0.2, sI - 0.2, dd - 0.06, dd + 0.06, BY + 2.6, BY + F - 0.25)
        for s_ in (sO + 0.25, (sO + sI) / 2, sI - 0.25): mb.box_sd('alu', s_ - 0.04, s_ + 0.04, dd - 0.07, dd + 0.07, BY + 1.0, BY + 2.6)
    mb.box_sd('alu', -1.6, -0.9, 59.65, 60.35, BY + F - 0.32, BY + F - 0.27)
    mb.face('LAMP', [P(-1.6, 59.65, BY + F - 0.321), P(-0.9, 59.65, BY + F - 0.321), P(-0.9, 60.35, BY + F - 0.321), P(-1.6, 60.35, BY + F - 0.321)], [(0, 0)] * 4)
    lna, lnb = (-3.75, -2.55), (-2.45, -1.25)
    dlo, dhi = stN['d0'] + 1.2, stN['d0'] + 1.2 + 2.24
    for k in range(13):
        y0 = k * F / 2
        if y0 + F / 2 > Hn - 1.5: break
        if k % 2 == 0: redflight(lna, dlo, dhi, y0, y0 + F / 2, axis='d')
        else: redflight(lnb, dhi, dlo, y0, y0 + F / 2, axis='d')
        if k % 2 == 0: mb.box_sd('tread', -3.8, -1.2, dhi, stN['d1'], y0 + F / 2 - 0.2, y0 + F / 2)
        else: mb.box_sd('tread', -3.8, -1.2, stN['d0'], dlo, y0 + F / 2 - 0.2, y0 + F / 2)

    # ---- vestibule ramp (garage-12) + office box + jersey barrier
    vr = C['vramp']
    mb.box_sd('concL', vr['s0'], vr['s1'], vr['d0'], vr['d1'], YO[1], None, yt=lambda s, d: YO[1] + 0.01 + (BY - YO[1] - 0.01) * (vr['s1'] - s) / (vr['s1'] - vr['s0']))
    mb.box_sd('concL', vr['s0'], vr['s1'] + 0.6, vr['d0'] - 0.25, vr['d0'], YO[1], YO[1] + 0.25)
    hy = lambda s: YO[1] + (BY - YO[1]) * (vr['s1'] - s) / (vr['s1'] - vr['s0'])
    pts = [(vr['s1'] + 0.5, vr['d0'] - 0.12, YO[1] + 0.25), (vr['s1'], vr['d0'] - 0.12, hy(vr['s1']) + 0.25), (vr['s0'] + 0.1, vr['d0'] - 0.12, BY + 0.25)]
    railing('alu', pts, 0.9)
    of = C['office']
    yb = YO[1]
    mb.box_sd('board', of['s0'], of['s1'], of['d0'], of['d1'], yb, yb + 1.0)
    for (a, b) in [((of['s1'], of['d0']), (of['s1'], of['d1'])), ((of['s0'], of['d0']), (of['s1'], of['d0'])), ((of['s0'], of['d1']), (of['s1'], of['d1']))]:
        mb.face(GL, [P(*a, yb + 1.0), P(*b, yb + 1.0), P(*b, yb + 2.5), P(*a, yb + 2.5)], [(0, 0), (1, 0), (1, 1), (0, 1)])
    mb.box_sd('board', of['s0'], of['s1'], of['d0'], of['d1'], yb + 2.5, yb + 2.65)
    for s_ in (of['s0'] + 0.05, (of['s0'] + of['s1']) / 2, of['s1'] - 0.05):
        for d_ in (of['d0'], of['d1']): mb.box_sd('alu', s_ - 0.04, s_ + 0.04, d_ - 0.04, d_ + 0.04, yb + 1.0, yb + 2.5)
    for d_ in (of['d0'] + 1.45, of['d0'] + 2.9): mb.box_sd('alu', of['s1'] - 0.04, of['s1'] + 0.04, d_ - 0.04, d_ + 0.04, yb + 1.0, yb + 2.5)
    # jersey barrier (trapezoid)
    js0, js1, jd0, jd1 = 6.2, 6.8, 66.6, 69.6
    sm = (js0 + js1) / 2
    mb.hexa('jersey', [P(js0, jd0, yb), P(js1, jd0, yb), P(js1, jd1, yb), P(js0, jd1, yb),
                       P(sm - 0.1, jd0, yb + 0.81), P(sm + 0.1, jd0, yb + 0.81), P(sm + 0.1, jd1, yb + 0.81), P(sm - 0.1, jd1, yb + 0.81)])

    # ---- deck signs (garage-9/10/11)
    ys = YI[1] - SLAB_T
    # CAUTION / PEDESTRIAN WALKWAY + Electrical Vehicle Parking, hung over the walkway at the turn into the rail wing
    sc, dc = 27.7, 33.6
    def hang(name, w, h, y0, s_c=sc, d_c=dc):
        mb.decal(name, P(s_c - w / 2, d_c, y0), P(s_c + w / 2, d_c, y0), P(s_c + w / 2, d_c, y0 + h), P(s_c - w / 2, d_c, y0 + h))
    mb.box_sd('alu', sc - 0.78, sc + 0.78, dc + 0.005, dc + 0.03, 3.72, 4.32)
    hang('caution', 1.5, 0.375, 3.75); hang('ev', 1.5, 0.19, 4.13)
    for s_ in (sc - 0.6, sc + 0.6): mb.seg('alu', P(s_, dc + 0.02, 4.3), P(s_, dc + 0.02, ys), 0.03)
    # spandrel beam between the wings carries the painted Park / Out directions
    mb.box_sd('concL', 17.5, 34.5, 32.4, 32.8, 3.55, ys)
    wall_decal('park', 23.5, 32.38, 3.68, 1.9, 0.36, 'd-'); wall_decal('out', 30.0, 32.38, 3.68, 1.9, 0.36, 'd-')
    # yield sign on the split-line column, EXIT RIGHT A-frame on the floor
    mb.seg('alu', P(17.88, 30.75, OFF + 1.6), P(17.88, 30.75, OFF + 2.45), 0.03)
    wall_decal('yield', 17.92, 30.75, OFF + 1.9, 0.6, 0.6, 's+')
    ax, ad = 31.0, 25.4
    for sg in (-1, 1):
        a0, a1 = P(ax + sg * 0.32, ad - 0.32, OFF), P(ax + sg * 0.32, ad + 0.32, OFF)
        b0, b1 = P(ax + sg * 0.05, ad - 0.32, OFF + 0.95), P(ax + sg * 0.05, ad + 0.32, OFF + 0.95)
        if sg > 0: mb.decal('exit', a0, a1, b1, b0)
        else: mb.decal('exit', a1, a0, b0, b1)
    # DO NOT ENTER on the split-line column at the 3.1 level (garage-11)
    wall_decal('dne', 17.18, 66.5, YO[1] + 1.4, 0.6, 0.6, 's-')
    # FIRE ALARM etc. done; CAUTION sign repeated near the vestibule
    mb.box_sd('alu', 8.5, 8.53, 52.0, 53.5, YO[1] + 1.6, YO[1] + 2.0)
    mb.decal('caution', P(8.54, 52.0, YO[1] + 1.6), P(8.54, 53.5, YO[1] + 1.6), P(8.54, 53.5, YO[1] + 1.975), P(8.54, 52.0, YO[1] + 1.975))
    mb.seg('alu', P(8.515, 52.75, YO[1]), P(8.515, 52.75, YO[1] + 1.6), 0.05)

    # ---- double-tee stems + LED pendants under the soffits along the route
    def stems_along_d(s0, s1, d0, d1, ysoff, holes=()):
        s = s0 + 0.61
        while s < s1 - 0.1:
            dd0, dd1 = d0, d1
            for h in holes:
                if h[0] <= s <= h[1]: dd0 = max(dd0, h[2])
            mb.hexa('conc', [P(s - 0.12, dd0, ysoff), P(s + 0.12, dd0, ysoff), P(s + 0.12, dd1, ysoff), P(s - 0.12, dd1, ysoff),
                              P(s - 0.08, dd0, ysoff - 0.48), P(s + 0.08, dd0, ysoff - 0.48), P(s + 0.08, dd1, ysoff - 0.48), P(s - 0.08, dd1, ysoff - 0.48)])
            s += 1.22
    def stems_along_s(s0, s1, d0, d1, ysoff, clip=lambda d: None):
        d = d0 + 0.61
        while d < d1 - 0.1:
            r = clip(d); a, b = (r if r else (s0, s1))
            if b - a > 0.3:
                mb.hexa('conc', [P(a, d - 0.12, ysoff), P(b, d - 0.12, ysoff), P(b, d + 0.12, ysoff), P(a, d + 0.12, ysoff),
                                  P(a, d - 0.08, ysoff - 0.48), P(b, d - 0.08, ysoff - 0.48), P(b, d + 0.08, ysoff - 0.48), P(a, d + 0.08, ysoff - 0.48)])
            d += 1.22
    yI1 = YI[1] - SLAB_T; yO2 = YO[2] - SLAB_T
    stems_along_d(17.5, 82.6, 16.45, 32.4, yI1, holes=[(74.4, 81.4, 22.45)])
    stems_along_s(17.5, 34.5, 32.8, 82.5, yI1, clip=lambda d: (23.5, 34.5) if 72.0 < d < 80.0 else None)
    stems_along_s(0.3, 17.5, 16.45, 88.0, yO2, clip=lambda d: (2.0, 11.5) if 72.0 < d < 80.0 else ((8.5, 17.5) if 52.5 < d < 67.5 else None))
    def pendant(s, d, ysoff):
        y = ysoff - 0.5
        mb.seg('alu', P(s, d, y + 0.06), P(s, d, ysoff - 0.48), 0.02)
        mb.box_sd('alu', s - 0.32, s + 0.32, d - 0.32, d + 0.32, y, y + 0.06)
        mb.face('LAMP', [P(s - 0.29, d - 0.29, y - 0.002), P(s + 0.29, d - 0.29, y - 0.002), P(s + 0.29, d + 0.29, y - 0.002), P(s - 0.29, d + 0.29, y - 0.002)], [(0, 0)] * 4)
    for (s, d, k) in C['lights']:
        pendant(s, d, yI1 if k == 1 else yO2)

    # ---- parked cars (simple shapes, no plates)
    cols = ['cWhite', 'cSilver', 'cBlack', 'cGrey', 'cRed', 'cBlue', 'cGreen', 'cBeige', 'cWhite', 'cBlack', 'cSilver']
    for (s, d, y, ax, ci, flip) in C['cars']:
        col = cols[ci % len(cols)]
        # local car frame: along = axis direction ('s' or 'd'), front toward +along if flip=0
        def bx(c, a0, a1, w0, w1, y0, y1):
            if ax == 's': mb.box_sd(c, s + a0, s + a1, d + w0, d + w1, y + y0, y + y1)
            else: mb.box_sd(c, s + w0, s + w1, d + a0, d + a1, y + y0, y + y1)
        sg = -1 if flip else 1
        bx(col, -2.25, 2.25, -0.9, 0.9, 0.32, 0.95)
        c0, c1 = sorted((sg * -1.35, sg * 0.95))
        bx('gdark', c0, c1, -0.8, 0.8, 0.95, 1.42)
        bx(col, c0 + 0.1, c1 - 0.1, -0.78, 0.78, 1.42, 1.47)
        for a in (-1.45, 1.45):
            for w in (-0.82, 0.82): bx('tire', a - 0.33, a + 0.33, w - 0.12, w + 0.12, 0.0, 0.62)
        t0, t1 = sorted((sg * -2.27, sg * -2.2))
        bx('brake', t0, t1, -0.85, -0.55, 0.72, 0.85); bx('brake', t0, t1, 0.55, 0.85, 0.72, 0.85)

    # ---- vehicle entrance sealed: red-painted steel bar gate across the opening
    ea, eb = C['entrance']['a'], C['entrance']['b']
    L = math.hypot(eb[0] - ea[0], eb[1] - ea[1]); tx, tz = (eb[0] - ea[0]) / L, (eb[1] - ea[1]) / L
    gy = C['entrance']['yTop']
    def ep(t, y): return (ea[0] + tx * t, y, ea[1] + tz * t)
    for yy in (0.12, 1.3, gy - 0.1): mb.seg('redD', ep(0.55, yy), ep(L - 0.55, yy), 0.08)
    n = int((L - 1.1) / 0.16)
    for k in range(n + 1):
        t = 0.55 + (L - 1.1) * k / n; mb.seg('redD', ep(t, 0.0), ep(t, gy), 0.035)

SLAB_T = 0.3

# ====================================================================================== BRIDGE
def build_bridge():
    sp, lg, rg, sg, lf, l1, tf, l2, sf = (C[k] for k in ('span', 'landG', 'rampG', 'stairG', 'landF', 'lane1', 'turnF', 'lane2', 'stairF'))
    MESH = 'MESH'
    # span deck + edge girders + parapets + black handrails + galvanised mesh cage with an inward curved top
    mb.box_sd('concW', sp['s0'], sp['s1'], sp['d0'], sp['d1'], BY - 0.25, BY)
    for d0, d1 in ((sp['d0'], sp['d0'] + 0.45), (sp['d1'] - 0.45, sp['d1'])): mb.box_sd('conc', sp['s0'], sp['s1'], d0, d1, BY - 0.95, BY - 0.25)
    for d0, d1 in ((sp['d0'], sp['d0'] + 0.32), (sp['d1'] - 0.32, sp['d1'])): mb.box_sd('concW', sp['s0'], sp['s1'], d0, d1, BY, BY + 1.0)
    for d in (sp['d0'] + 0.42, sp['d1'] - 0.42): mb.seg('black', P(sp['s0'], d, BY + 0.88), P(sp['s1'], d, BY + 0.88), 0.05)
    L = sp['s1'] - sp['s0']; nP = round(L / 2.6)
    prof = [(0.0, 1.0), (0.0, 3.0), (0.18, 3.32), (0.45, 3.5)]               # (inward offset, height above deck)
    for side, dw in ((1, sp['d0'] + 0.16), (-1, sp['d1'] - 0.16)):
        for j in range(len(prof) - 1):
            (o0, h0), (o1, h1) = prof[j], prof[j + 1]
            p = [P(sp['s0'], dw + side * o0, BY + h0), P(sp['s1'], dw + side * o0, BY + h0), P(sp['s1'], dw + side * o1, BY + h1), P(sp['s0'], dw + side * o1, BY + h1)]
            vl = math.hypot(o1 - o0, h1 - h0)
            mb.face(MESH, p, [(0, 0), (L / 0.6, 0), (L / 0.6, vl / 0.6), (0, vl / 0.6)])
        for k in range(nP + 1):
            s = sp['s0'] + L * k / nP
            for j in range(len(prof) - 1):
                (o0, h0), (o1, h1) = prof[j], prof[j + 1]
                mb.seg('galv', P(s, dw + side * o0, BY + h0), P(s, dw + side * o1, BY + h1), 0.07)
        for (o, h) in prof[1:]:
            mb.seg('galv', P(sp['s0'], dw + side * o, BY + h), P(sp['s1'], dw + side * o, BY + h), 0.08 if h > 3.4 else 0.05)
    # garage-side landing on two columns (open below)
    mb.box_sd('concW', lg['s0'], lg['s1'], lg['d0'], lg['d1'], BY - 0.35, BY)
    for s, d in ((lg['s0'] + 0.4, lg['d0'] + 0.4), (lg['s0'] + 0.4, lg['d1'] - 0.4), (lg['s1'] - 0.6, lg['d0'] + 0.4)):
        mb.box_sd('conc', s - 0.25, s + 0.25, d - 0.25, d + 0.25, 0, BY - 0.35)
    par = lambda s0, s1, d0, d1, y=BY, h=1.05: mb.box_sd('concW', s0, s1, d0, d1, y, y + h)
    par(lg['s0'], lg['s0'] + 0.32, lg['d0'], sp['d0']); par(lg['s0'], lg['s0'] + 0.32, sp['d1'], lg['d1'])
    par(lg['s0'], rg['s0'], lg['d0'], lg['d0'] + 0.3); par(rg['s1'], lg['s1'], lg['d0'], lg['d0'] + 0.3)
    par(lg['s0'], sg['s0'], lg['d1'] - 0.3, lg['d1']); par(sg['s1'], lg['s1'], lg['d1'] - 0.3, lg['d1'])
    for (a, b) in [((lg['s0'] + 0.4, sp['d0'] - 0.1), (lg['s0'] + 0.4, lg['d0'] + 0.4)), ((lg['s0'] + 0.4, sp['d1'] + 0.1), (lg['s0'] + 0.4, lg['d1'] - 0.4))]:
        mb.seg('black', P(*a, BY + 0.88), P(*b, BY + 0.88), 0.05)
    # garage-side ramp down to grade (along the garage face, white pipe railings)
    def ramp(s0, s1, dA, dB, yA, yB, rail='wrail', curb=0.25, base=0.0):
        f = lambda s, d: yA + (yB - yA) * (d - dA) / (dB - dA)
        mb.box_sd('concW', s0, s1, min(dA, dB), max(dA, dB), base, None, yt=f)
        for c0, c1 in ((s0, s0 + curb), (s1 - curb, s1)):
            mb.box_sd('concW', c0, c1, min(dA, dB), max(dA, dB), base, None, yt=lambda s, d: f(s, d) + 0.3)
            cm = (c0 + c1) / 2
            railing(rail, [(cm, dA, yA + 0.3), (cm, dB, yB + 0.3)], 0.75, step=2.4)
    ramp(rg['s0'], rg['s1'], rg['dTop'], rg['dBot'], BY, 0.0)
    # garage-side stair down to grade (NE)
    def solid_stair(lane, dA, dB, yA, yB, rail='black'):
        n = max(1, round((yA - yB) / 0.164)); rise = (yA - yB) / n
        for k in range(n):
            a = dA + (dB - dA) * k / n; b = dA + (dB - dA) * (k + 1) / n
            mb.box_sd('concW', lane[0], lane[1], min(a, b), max(a, b), 0, yA - rise * k)
        for c in lane:
            mb.box_sd('concW', c - 0.12, c + 0.12, min(dA, dB), max(dA, dB), 0, None, yt=lambda s, d: yA + (yB - yA) * (d - dA) / (dB - dA) + 0.35)
            railing(rail, [(c, dA, yA + 0.35), (c, dB, yB + 0.35)], 0.6, mid=False, step=2.0)
    def plat(s0, s1, d0, d1, y, base=0.0): mb.box_sd('concW', s0, s1, d0, d1, base, y)
    ym = BY / 2
    solid_stair((sg['s0'], sg['s1']), sg['dTop'], sg['dMid0'], BY, ym)
    plat(sg['s0'], sg['s1'], sg['dMid0'], sg['dMid1'], ym)
    par(sg['s0'], sg['s1'], sg['dMid1'] - 0.2, sg['dMid1'], ym, 1.0)
    solid_stair((sg['s0'], sg['s1']), sg['dMid1'], sg['dBot'], ym, 0.0)
    # far landing (Curry courtyard side): solid block, ramp switchback NE along the cut, stair switchback SW
    # repair r7: the Curry-side grade was lowered with the red box (walk.json gradeF.y / stairF.yFoot); solids reach yB
    yR = C['gradeF'].get('y', 0.0); yF = sf.get('yFoot', 0.0); ymF = (BY + yR) / 2; yB = min(yR, yF) - 0.3
    plat(lf['s0'], lf['s1'], lf['d0'], lf['d1'], BY, yB)
    par(lf['s1'] - 0.3, lf['s1'], lf['d0'], sp['d0']); par(lf['s1'] - 0.3, lf['s1'], sp['d1'], lf['d1'])
    par(lf['s0'], lf['s0'] + 0.3, lf['d0'], lf['d1'])
    for (a, b) in [((lf['s1'] - 0.4, sp['d0'] - 0.1), (lf['s1'] - 0.4, lf['d0'] + 0.1)), ((lf['s1'] - 0.4, sp['d1'] + 0.1), (lf['s1'] - 0.4, lf['d1'])), ((lf['s0'] + 0.4, lf['d0']), (lf['s0'] + 0.4, lf['d1']))]:
        mb.seg('black', P(*a, BY + 0.88), P(*b, BY + 0.88), 0.05)
    ramp(l1['s0'], l1['s1'], l1['dTop'], l1['dBot'], BY, ymF, rail='black', base=yB)
    plat(tf['s0'], tf['s1'], tf['d0'], tf['d1'], ymF, yB)
    par(tf['s0'], tf['s1'], tf['d1'] - 0.25, tf['d1'], ymF, 1.0); par(tf['s1'] - 0.25, tf['s1'], tf['d0'], tf['d1'], ymF, 1.0); par(tf['s0'], tf['s0'] + 0.25, tf['d0'], tf['d1'], ymF, 1.0)
    ramp(l2['s0'], l2['s1'], l2['dTop'], l2['dBot'], ymF, yR, rail='black', base=yB)
    # ONE straight flight WSW to the drive (court-24): oblique frame Q(t, u), t from the landing edge to the foot
    Tx, Tz = W(*sf['top']); Fx, Fz = sf['foot']; SL = math.hypot(Fx - Tx, Fz - Tz)
    ax, az = (Fx - Tx) / SL, (Fz - Tz) / SL; px, pz = -az, ax
    def Q(t, u, y): return (Tx + ax * t + px * u, y, Tz + az * t + pz * u)
    land, n = sf['land'], sf['n']; hw = sf['w'] / 2
    yP = sf.get('yPlat', BY); upN = sf.get('upN', 0); up0 = sf.get('up0', land); up1 = up0 + (upN - 1) * 0.3 if upN else up0
    tr = (SL - land) / (n - 1); rise = (yP - yF) / n; urise = (BY - yP) / upN if upN else 0
    def dAt(t, u): x, _, z = Q(t, u, 0); return (x - O[0]) * N[0] + (z - O[1]) * N[1]
    def sAt(t, u): x, _, z = Q(t, u, 0); return (x - O[0]) * U[0] + (z - O[1]) * U[1]
    def tEdge(u): return (lf['d0'] - dAt(0, u)) / (dAt(1, u) - dAt(0, u))
    def qbox(col, t0, t1, u0, u1, y0, y1, ytop=None):
        yt = ytop or (lambda t: y1)
        c = [(t0, u0), (t1, u0), (t1, u1), (t0, u1)]
        mb.hexa(col, [Q(t, u, y0) for t, u in c] + [Q(t, u, yt(t)) for t, u in c])
    # deck-level top strip, upper flight (upN risers) down to the intermediate platform (court-24 camera stands on it),
    # platform, main flight (n risers) down to the foot; all solid to grade
    qbox('concG', -0.7, up0, -hw, hw, yB, BY)
    for k in range(1, upN):
        qbox('concG', up0 + (k - 1) * 0.3, up0 + k * 0.3, -hw, hw, yB, BY - k * urise)
    qbox('concG', up1, land, -hw, hw, yB, yP)
    for k in range(1, n):                                                            # treads k = 1..n-1, top yP - k*rise
        qbox('concG', land + (k - 1) * tr, land + k * tr, -hw, hw, yB, yP - k * rise)
    def nose(t):
        if t <= up0: return BY
        if t < up1: return BY - (math.floor((t - up0) / 0.3) + 1) * urise
        if t <= land: return yP
        return max(yF, yP - (math.floor((t - land) / tr) + 1) * rise)
    def rail_y(t):                                                                   # smooth handrail line over the nosings
        if t <= up0: return BY
        if t < up1: return BY - (BY - yP) * (t - up0) / (up1 - up0)
        if t <= land: return yP
        return yF + (yP - yF) * (SL - t) / (SL - land)
    for sg_ in (-1, 1):                                                              # cheek walls + black pipe rails (2 rails)
        u0, u1 = sg_ * hw, sg_ * (hw + 0.22)
        te = tEdge(sg_ * (hw + 0.11))
        # cheek: piecewise top over the profile (one box per tread so it follows the steps)
        cuts = sorted(set([te] + [up0 + 0.3 * k for k in range(upN)] + [up1, land] + [land + tr * k for k in range(1, n)] + [SL]))
        cuts = [c for c in cuts if te <= c <= SL]
        for ta, tb in zip(cuts, cuts[1:]):
            yt = max(nose(ta + 1e-4), nose(tb - 1e-4)) + 0.18
            qbox('concG', ta, tb, min(u0, u1), max(u0, u1), yB, yt)
        uc = sg_ * (hw + 0.11)
        pts = [(te + 0.15, BY), (up0, BY), (up1, yP), (land, yP), (SL - 0.15, rail_y(SL - 0.15))]
        for hh, wd in ((0.92 + 0.18, 0.04), (0.5 + 0.18, 0.025)):                 # 40 mm top rail, slim mid rail
            for (ta, ya), (tb, yb) in zip(pts, pts[1:]): mb.seg('black', Q(ta, uc, ya + hh), Q(tb, uc, yb + hh), wd)
        posts = [te + 0.15, up0, (up0 + up1) / 2, up1] + [up1 + (land - up1) * j / 3 for j in (1, 2)] + [land] + [land + (SL - land) * j / 3 for j in (1, 2)] + [SL - 0.15]
        for ta in posts:
            y = rail_y(ta)
            mb.seg('black', Q(ta, uc, y + 0.05), Q(ta, uc, y + 1.10), 0.014)       # 12-14 mm posts
    # dark nosing lines at the front edge of every tread (upper and main flight)
    for tR in [up0 + 0.3 * k for k in range(upN)] + [land + tr * k for k in range(n)]:
        yt = nose(tR - 1e-4)
        qbox('nose', tR - 0.05, tR + 0.002, -hw, hw, yt - 0.02, yt + 0.004)
    # SW parapet of the landing with the stair opening
    cut = sorted(sAt(tEdge(u), u) for u in (-(hw + 0.22), hw + 0.22))
    if cut[0] > lf['s0']: par(lf['s0'], cut[0], lf['d0'], lf['d0'] + 0.3)
    par(cut[1], lf['s1'], lf['d0'], lf['d0'] + 0.3)
    # lamp posts: one at the stair top on the left (booth side, ~1 m left of the court-24 camera), one at the foot
    l2x, l2z = sf['lamp2']; t2 = (l2x - Tx) * ax + (l2z - Tz) * az; u2 = (l2x - Tx) * px + (l2z - Tz) * pz
    for (t_, u_, y0, y1) in ((sf['lamp1'], -(hw + 0.5), yB, BY + 4.3), (t2, u2, yF - 0.2, yF + 4.6)):
        x, _, z = Q(t_, u_, 0); mb.cyl('black', x, z, 0.075, y0, y1, 6)
        mb.seg('black', Q(t_, u_, y1 - 0.05), Q(t_ + 0.05, u_ + 0.35, y1 - 0.05), 0.06)       # short arm over the stair
        mb.hexa('black', [Q(t_ - 0.14, u_ + 0.2, y1 - 0.12), Q(t_ + 0.14, u_ + 0.2, y1 - 0.12), Q(t_ + 0.14, u_ + 0.55, y1 - 0.12), Q(t_ - 0.14, u_ + 0.55, y1 - 0.12),
                          Q(t_ - 0.14, u_ + 0.2, y1), Q(t_ + 0.14, u_ + 0.2, y1), Q(t_ + 0.14, u_ + 0.55, y1), Q(t_ - 0.14, u_ + 0.55, y1)])
    # two black lamp poles on the landings
    for s, d in ((lg['s0'] + 0.5, lg['d1'] - 0.5), (lf['s0'] + 0.5, lf['d1'] - 0.5)):
        x, z = W(s, d); mb.cyl('black', x, z, 0.08, BY + 1.05, BY + 5.2, 6)
        mb.box_sd('black', s - 0.25, s + 0.25, d - 0.25, d + 0.25, BY + 5.2, BY + 5.4)

if MODE == 'walk':
    build_walk()
    pal_img = image('cgw_palette.png'); atl = image('cgw_atlas.png')
    mats = {'PAL': mat_tex('cgwPalette', pal_img, rough=0.8),
            'ATLAS': mat_tex('cgwAtlas', atl, alpha='clip', rough=0.7),
            'GLASS': mat_flat('glassLitWalk', (0.42, 0.5, 0.55, 1.0), rough=0.05, metal=0.4, alpha=0.32),
            'LAMP': mat_flat('lampLED', (0.72, 0.72, 0.7, 1.0), rough=0.4, metal=0.0, emit=(1.0, 0.96, 0.88, 1.0))}
    ob = mb.build('columbus_garage_walk', mats)
else:
    build_bridge()
    pal_img = image('cgw_palette.png'); mesh = image('cgb_mesh.png')
    mats = {'PAL': mat_tex('cgbPalette', pal_img, rough=0.85), 'MESH': mat_tex('cgbMesh', mesh, alpha='blend', rough=0.5, metal=0.4)}
    ob = mb.build('columbus_garage_bridge', mats)
# keep the generator inside the .blend for reference
txt = bpy.data.texts.new('gen_blend.py'); txt.from_string(open(__file__).read())
cf = bpy.data.texts.new('walk.json'); cf.from_string(open(CFG).read())
print('MODE', MODE, 'verts', len(mb.v), 'faces', len(mb.f), 'mats', mb.mats)
bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(OUT), compress=True)
