"""Curry Student Center: court (south) / east facades as real geometry (round 7, owner feedback "many columns, pilotis,
glass inside"). Headless bpy edit of assets/blender/core/curry-student-center.blend. Run AFTER sw_corner.py:
  blender -b assets/blender/core/curry-student-center.blend --python research/buildings/curry-student-center/sw_corner.py
  blender -b assets/blender/core/curry-student-center.blend --python research/buildings/curry-student-center/court_facades.py
Idempotent: removes the JS-imported south / SW-stub / east walls (bisected at the region edges), deletes its own
objects (curry_court*) and rebuilds them. Spec + sources for every number: spec.md, "Court & east facades (round 7)".

Local frame (as the JS module / sw_corner.py): u along the south facade from the SW corner (127.4,113.5) toward ENE,
v northward (negative = toward the court), y up. Section of the south facade (v):
  brick block face -1.5 (BPDA 2023 true ortho roof edge + court-22 roofline)  | parapet band face -0.9
  piloti centre -0.1 (0.75 sq)  | upper glass +0.8  | ground glass +2.0  | interior back wall +9.0
Heights (y): ground glass 0-3.75, band slab 3.75-4.3 + parapet to 5.25, upper storey 4.3-7.3, coffered soffit 7.3,
concrete fascia 7.3-7.75, brick 7.75-17.3 (roof 16.7). Pilotis at u = 3.7 + 4.93 k (k = 0..8).
Materials are consolidated to 10 for the whole building (see MATERIALS below)."""
import bpy, bmesh, math, os
import numpy as np
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
O = (127.4, 113.5); TU = (0.8813619, -0.47244174); NV = (-0.47244174, -0.8813619)
AX_U = Vector((TU[0], -TU[1], 0.0)); AX_V = Vector((NV[0], -NV[1], 0.0)); AX_Y = Vector((0.0, 0.0, 1.0))

# ------------------------------------------------------------------ parameters (spec.md, round 7)
VB = -1.5          # brick block face (cantilever)
VP = -0.9          # parapet band face
VC = -0.1          # piloti centre line
CW = 0.75          # piloti size (square)
VG1 = 0.8          # upper-storey glass
VG0 = 2.0          # ground-storey glass
VBACK = 9.0        # interior back wall
Y_BAND0, Y_BAND1, Y_PAR = 3.75, 4.3, 5.25
Y_SOF, Y_FASC, TOP, ROOF = 7.3, 7.75, 17.3, 16.7
BAY, U_COL0, NCOL = 4.93, 3.7, 9
COLS = [U_COL0 + BAY * k for k in range(NCOL)]
U_BAND0, U_BAND1 = 1.2, 44.6     # band ends (west free end 2.5 m before piloti 0; east 1.5 m past piloti 8)
U_SE, U_PIER = 44.6, 48.9        # SE brick volume (wall at v = 0.6) and full-height corner pier
U_E = 50.4
STRIP_W, STRIP_Y = 1.0, (9.6, 16.3)
MOD = (U_BAND1 - 0.0) / 36       # curtain-wall module (~1.24 m)


def loc(u, v, y):
    return Vector((O[0] + TU[0] * u + NV[0] * v, -(O[1] + TU[1] * u + NV[1] * v), y))


def uvy(co):
    x, z = co.x - O[0], -co.y - O[1]
    return x * TU[0] + z * TU[1], x * NV[0] + z * NV[1], co.z


# ------------------------------------------------------------------ materials
def srgb(h):
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c)


def agg_texture(path, w, h, base, pal_scale=1.0, n=26000, radii=(1, 1, 2, 2, 2, 3, 3, 4, 5), seed=7, joints=None,
                mottle=0.045, contrast=1.0, grain=0.05):
    """exposed-aggregate precast / concrete (procedural, NOT a photo): warm grey matrix, low-frequency mottling,
    pebbles. Seamless. joints = (cols, rows, px): running-bond panel grid with recessed (dark) joints px wide and a
    light lower lip; each panel gets a slight tone shift (panel-to-panel colour variation of precast)."""
    rng = np.random.default_rng(seed)
    img = np.ones((h, w, 3)) * (np.array(base, float) / 255)
    yy, xx = np.mgrid[0:h, 0:w]; yy = yy / h; xx = xx / w
    m = np.zeros((h, w))
    for k in range(10):
        fx, fy = rng.integers(1, 5, 2); ph = rng.random(2) * 6.28
        m += np.sin(2 * np.pi * fx * xx + ph[0]) * np.sin(2 * np.pi * fy * yy + ph[1]) / (k + 2)
    img *= (1 + mottle * m / np.abs(m).max())[..., None]
    img *= (1 + grain * (rng.random((h, w)) - 0.5))[..., None]
    pal = np.array([[222, 216, 204], [205, 198, 186], [150, 144, 134], [112, 106, 98], [168, 150, 130], [90, 86, 82]],
                   float) / 255 * pal_scale
    wts = np.array([0.25, 0.25, 0.2, 0.12, 0.1, 0.08])
    cx = rng.integers(0, w, n); cy = rng.integers(0, h, n)
    rr = rng.choice(list(radii), n)
    col = pal[rng.choice(len(pal), n, p=wts)]
    b0 = np.array(base, float) / 255
    col = b0 + (col - b0) * contrast                      # contrast < 1: fine-grained, honed stone
    for i in range(n):
        r = rr[i]
        ys = (np.arange(cy[i] - r, cy[i] + r + 1)) % h
        xs = (np.arange(cx[i] - r, cx[i] + r + 1)) % w
        dy, dx = np.meshgrid(np.arange(-r, r + 1), np.arange(-r, r + 1), indexing='ij')
        mask = (dx * dx + dy * dy * 1.3) <= r * r + 0.5
        sub = img[np.ix_(ys, xs)]
        shade = 1 - 0.12 * (dy / max(r, 1))
        sub[mask] = (col[i][None, :] * shade[mask][:, None]) * 0.85 + sub[mask] * 0.15
        img[np.ix_(ys, xs)] = sub
    if joints:
        nc, nr, jp = joints
        pw, ph_ = w // nc, h // nr
        for r_ in range(nr):
            off = (pw // 2) * (r_ % 2)
            y0 = r_ * ph_
            for c_ in range(nc + 1):
                x0 = (c_ * pw + off) % w
                tone = 1 + rng.uniform(-0.035, 0.035)
                xs = (np.arange(x0, x0 + pw)) % w
                img[y0:y0 + ph_][:, xs] *= tone
            img[y0:y0 + jp] = img[y0:y0 + jp] * 0.45                      # horizontal joint (dark, recessed)
            img[y0 + jp:y0 + jp + 1] = np.minimum(img[y0 + jp:y0 + jp + 1] * 1.12, 1)   # lit lower arris
            for c_ in range(nc):
                x0 = (c_ * pw + off) % w
                xs = (np.arange(x0, x0 + jp)) % w
                img[y0:y0 + ph_][:, xs] *= 0.5                            # vertical joint
    img = np.clip(img, 0, 1)
    name = os.path.basename(path)
    for nm in (name, name.replace('.jpg', '.png')):
        im = bpy.data.images.get(nm)
        if im: bpy.data.images.remove(im)
    im = bpy.data.images.new(name, w, h)
    rgba = np.concatenate([img[::-1], np.ones((h, w, 1))], axis=2).astype(np.float32)
    im.pixels.foreach_set(rgba.ravel())
    im.filepath_raw = path; im.file_format = 'JPEG'; bpy.context.scene.render.image_settings.quality = 82; im.save()
    im.pack()
    return im


def brick_texture(path, w=1024, h=512, nb=4, nc=8, base=(158, 153, 144), mortar=(182, 178, 170), jp=7, seed=13):
    """light warm-grey speckled brick, running bond (procedural, NOT a photo). Tile = nb bricks x nc courses
    (Norman brick 0.305 x 0.081 m course -> 1.22 x 0.65 m). Mortar joints jp px, per-brick tone + speckle."""
    rng = np.random.default_rng(seed)
    img = np.ones((h, w, 3)) * (np.array(mortar, float) / 255)
    bw, ch = w // nb, h // nc
    for r in range(nc):
        off = (bw // 2) * (r % 2)
        for c in range(nb + 1):
            x0 = c * bw + off
            tone = rng.uniform(0.9, 1.08); warm = rng.uniform(-0.02, 0.02)
            col = np.array(base, float) / 255 * tone * np.array([1 + warm, 1, 1 - warm])
            xs = np.arange(x0 + jp // 2, x0 + bw - (jp - jp // 2)) % w
            ys = np.arange(r * ch + jp // 2, (r + 1) * ch - (jp - jp // 2))
            blk = np.ones((len(ys), len(xs), 3)) * col
            blk *= (1 + 0.10 * (rng.random((len(ys), len(xs))) - 0.5))[..., None]          # speckle
            dots = rng.random((len(ys), len(xs))) < 0.025
            blk[dots] *= 0.7
            blk[:2] *= 1.06; blk[-2:] *= 0.85                                                 # arris light / shadow
            img[np.ix_(ys, xs)] = blk
    img = np.clip(img, 0, 1)
    name = os.path.basename(path)
    im = bpy.data.images.get(name)
    if im: bpy.data.images.remove(im)
    im = bpy.data.images.new(name, w, h)
    rgba = np.concatenate([img[::-1], np.ones((h, w, 1))], axis=2).astype(np.float32)
    im.pixels.foreach_set(rgba.ravel())
    im.filepath_raw = path; im.file_format = 'JPEG'; bpy.context.scene.render.image_settings.quality = 82; im.save()
    im.pack()
    return im


def new_mat(name, color, rough, metal=0.0, alpha=1.0, image=None, double=False):
    m = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree; b = nt.nodes.get('Principled BSDF')
    for n in [n for n in nt.nodes if n.type == 'TEX_IMAGE']: nt.nodes.remove(n)
    b.inputs['Base Color'].default_value = (*color, 1.0)
    b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    b.inputs['Alpha'].default_value = alpha
    if image is not None:
        t = nt.nodes.new('ShaderNodeTexImage'); t.image = image
        nt.links.new(t.outputs['Color'], b.inputs['Base Color'])
    m.blend_method = 'BLEND' if alpha < 1 else 'OPAQUE'
    m.use_backface_culling = not double
    return m


# round 8 (materials pass): the block is mid warm-grey (lit ~#a29d94), the band / fascia / soffit as a darker heavy concrete, the pilotis a little lighter.
# Tiles: concrete 2 m (UV x0.5), block brick 1.22 x 0.65 m, pilotis 1.5 m.
CONC = new_mat('curry-concrete', (1, 1, 1), 0.9, image=agg_texture(os.path.join(HERE, 'curry_concrete.jpg'), 1024, 1024,
                                                                   (146, 141, 132), pal_scale=0.78))
# block: court-17 (owner photo) and Commons refs/00 show light warm-grey speckled brick in fine running-bond courses
# (Norman size); tone per the materials review (lit ~#a29d94, shade ~#8a857d), joints read as fine coursing lines.
PRE = new_mat('curry-block', (1, 1, 1), 0.85, image=brick_texture(os.path.join(HERE, 'curry_block.jpg')))
for _old in ('curry-precast',):
    _m = bpy.data.materials.get(_old)
    if _m: bpy.data.materials.remove(_m)
# round 9: pilotis + round columns are fine-grained, lighter, smoother stone (review of court-29): low speckle contrast
PIL = new_mat('curry-pilotis', (1, 1, 1), 0.6, image=agg_texture(os.path.join(HERE, 'curry_pilotis.jpg'), 512, 512,
                                                                 (184, 179, 171), n=14000, radii=(1, 1, 1, 2),
                                                                 seed=5, contrast=0.3, grain=0.03, mottle=0.03))
GLASS = new_mat('glass-curry', srgb('#33404a'), 0.04, 0.6, alpha=0.68, double=True)
GLASS['neuNight'] = '{"day":["#000000",0],"night":["#ffd49a",0.3],"t0":0,"t1":1}'
BRICK = bpy.data.materials['brick:#cccbc6:#d8d7d2:0.1:running']
ALU = bpy.data.materials['metal:#b5b9bc:0.45:0.5']
DARK = bpy.data.materials['metal:#2d3033:0.5:0.5']
LAMP = bpy.data.materials['curry-student-center-lamp']
# honed grey granite (round columns of the SW pavilion + its slab band / fascia): smooth, fine-grained, light grey
GRAN = new_mat('curry-sw-granite', (1, 1, 1), 0.35, image=agg_texture(os.path.join(HERE, 'curry_sw_granite.jpg'), 512, 512,
                                                                      (158, 160, 162), pal_scale=0.9, n=20000,
                                                                      radii=(1, 1, 1, 2), seed=3, contrast=0.35,
                                                                      grain=0.04, mottle=0.025))
RED = bpy.data.materials['flat:#cf3b2c:0.7:0']
# merges: old name -> (new material, uv scale for the faces moved)
MERGE = {
    'stone:#c3bfb7:1.6:0.8:0.7:null': (CONC, 0.5),     # kit granite/precast canvas -> procedural exposed aggregate
    'roof:#d3d2cd': (CONC, 0.5),
    'curry-sw-interior': (CONC, 1.0),
    'metal:#2c3646:0.3:0.6': (DARK, 1.0),               # PV panels -> dark metal
    'flat:#8a6c4f:0.9:0': (CONC, 1.0),                  # terrace deck -> concrete pavers
    'curry-sw-floor': (CONC, 1.0),                      # round 8: floor merged (budget: block + pilotis added)
    'core-glass': (GLASS, 1.0),                         # round 8: West Addition glass = same dark reflective glass
    'glass-curry-sw-clear': (GLASS, 1.0),
}

# ------------------------------------------------------------------ 1. remove the old walls in the rebuilt regions
REGIONS = [  # (name, u0,u1, v0,v1, y0,y1)
    ('S', -1.6, 51.0, -1.7, 1.2, -0.2, 17.6),
    ('W', -1.6, 1.0, -0.3, 10.0, -0.2, 17.6),
    ('E', 49.4, 52.0, -0.3, 46.0, -0.2, 17.6),
]
base = [o for o in bpy.data.objects if o.type == 'MESH' and o.name.startswith('curry-student-center:')]


def inreg(c, R):
    u, v, y = uvy(c)
    return R[1] < u < R[2] and R[3] < v < R[4] and R[5] < y < R[6]


removed = 0
for o in base:
    me = o.data
    roofish = 'roof' in o.name
    bm = bmesh.new(); bm.from_mesh(me)
    for R in REGIONS:
        planes = [(loc(R[1], 0, 0), AX_U), (loc(R[2], 0, 0), AX_U), (loc(0, R[3], 0), AX_V), (loc(0, R[4], 0), AX_V)]
        for co, no in planes:
            d0 = co.dot(no)
            geom = []
            for f in bm.faces:
                ds = [v.co.dot(no) - d0 for v in f.verts]
                if min(ds) < -1e-3 and max(ds) > 1e-3:
                    # straddles; keep only faces overlapping the region in the other axes
                    us = [uvy(v.co) for v in f.verts]
                    if (min(q[0] for q in us) < R[2] and max(q[0] for q in us) > R[1] and min(q[1] for q in us) < R[4]
                            and max(q[1] for q in us) > R[3] and min(q[2] for q in us) < R[6]):
                        geom.append(f)
            if geom:
                g = set(geom); ge = list(g) + list({e for f in g for e in f.edges}) + list({v for f in g for v in f.verts})
                bmesh.ops.bisect_plane(bm, geom=ge, plane_co=co, plane_no=no, dist=1e-4)
    kill = []
    for f in bm.faces:
        c = f.calc_center_median()
        if roofish and abs(c.z - ROOF) < 0.05:
            continue
        if any(inreg(c, R) for R in REGIONS):
            kill.append(f)
    removed += len(kill)
    bmesh.ops.delete(bm, geom=kill, context='FACES')
    bm.to_mesh(me); bm.free(); me.update()
print('removed faces', removed)

# ------------------------------------------------------------------ 2. merge materials (budget: 10 for the building)
for o in [o for o in bpy.data.objects if o.type == 'MESH']:
    me = o.data
    for i, s in enumerate(me.materials):
        if s and s.name in MERGE:
            new, sc = MERGE[s.name]
            if sc != 1.0 and me.uv_layers.active:
                uvl = me.uv_layers.active.data
                for p in me.polygons:
                    if p.material_index == i:
                        for li in p.loop_indices: uvl[li].uv = (uvl[li].uv[0] * sc, uvl[li].uv[1] * sc)
            me.materials[i] = new
for name in list(MERGE):
    m = bpy.data.materials.get(name)
    if m and m.users == 0: bpy.data.materials.remove(m)

# ------------------------------------------------------------------ 2b. round columns: honed granite, smooth-shaded
# The SW pavilion / West Addition columns are 0.8-0.84 m cylinders (JS kit + sw_corner.py, 16 sides, flat shaded, part
# concrete). Owner photo court-29 + Commons refs/06: smooth honed grey granite, round. Detect every 16-gon column
# (vertical faces ~0.16 m wide whose inward offset by ~0.40 m clusters on one axis), weld its side, shade it smooth
# and give it the granite. The square court pilotis (court-15/17/22) are separate (curry_court) and stay square.
n_cyl = 0
for o in [o for o in bpy.data.objects if o.type == 'MESH' and not o.name.startswith('curry_court')]:
    me = o.data
    names = [m.name if m else None for m in me.materials]
    if not ({CONC.name, GRAN.name} & set(names)): continue
    bm = bmesh.new(); bm.from_mesh(me); bm.faces.ensure_lookup_table()
    cand = []
    for f in bm.faces:
        if names[f.material_index] not in (CONC.name, GRAN.name) or abs(f.normal.z) > 0.02: continue
        hz = [e for e in f.edges if abs(e.verts[0].co.z - e.verts[1].co.z) < 1e-3]
        if not hz or not (0.10 < max(e.calc_length() for e in hz) < 0.24): continue
        c = f.calc_center_median() - f.normal * 0.405
        cand.append((f, c.x, c.y))
    clusters = []
    for f, x, y in cand:
        for cl in clusters:
            if (cl[0] - x) ** 2 + (cl[1] - y) ** 2 < 0.12 ** 2: cl[2].append(f); break
        else: clusters.append([x, y, [f]])
    cyl_faces = [f for cl in clusters if len({round(math.atan2(f.normal.y, f.normal.x), 2) for f in cl[2]}) >= 10 for f in cl[2]]
    if cyl_faces:
        if GRAN.name not in names: me.materials.append(GRAN); names.append(GRAN.name)
        gi = names.index(GRAN.name)
        bmesh.ops.remove_doubles(bm, verts=list({v for f in cyl_faces for v in f.verts}), dist=1e-4)
        for f in [f for f in cyl_faces if f.is_valid]: f.smooth = True; f.material_index = gi
        n_cyl += sum(1 for cl in clusters if len(cl[2]) >= 10)
        bm.to_mesh(me); me.update()
    bm.free()
print('round columns smoothed (clusters)', n_cyl)

# ------------------------------------------------------------------ 3. new geometry
for ob in [ob for ob in bpy.data.objects if ob.name.startswith('curry_court')]:
    bpy.data.objects.remove(ob, do_unlink=True)
for me in [me for me in bpy.data.meshes if me.users == 0]: bpy.data.meshes.remove(me)

MATS = [BRICK, CONC, GLASS, ALU, DARK, LAMP, GRAN, PRE, PIL]
MI = {m.name: i for i, m in enumerate(MATS)}
UVSC = {CONC.name: (0.5, 0.5), GRAN.name: (0.5, 0.5), PRE.name: (1 / 1.22, 1 / 0.65), PIL.name: (1 / 1.5, 1 / 1.5)}
bm = bmesh.new(); uvl = bm.loops.layers.uv.new('UVMap')
NTRI = [0]


def face(m, pts, n):
    """pts: local (u,v,y) tuples (convex, planar); n: outward local normal (nu,nv,ny)"""
    W = [loc(*p) for p in pts]
    nw = AX_U * n[0] + AX_V * n[1] + AX_Y * n[2]
    if (W[1] - W[0]).cross(W[2] - W[0]).dot(nw) < 0:
        pts = pts[::-1]; W = W[::-1]
    vs = [bm.verts.new(w) for w in W]
    f = bm.faces.new(vs); f.material_index = MI[m.name]
    sx, sy = UVSC.get(m.name, (1.0, 1.0))
    an = [abs(c) for c in n]
    for l, p in zip(f.loops, pts):
        if an[2] >= max(an[0], an[1]): uv = (p[0], p[1])
        elif an[1] >= an[0]: uv = (p[0] * (-1 if n[1] > 0 else 1), 1 - p[2])
        else: uv = (p[1] * (1 if n[0] > 0 else -1), 1 - p[2])
        l[uvl].uv = (uv[0] * sx, uv[1] * sy)
    NTRI[0] += len(pts) - 2


def rect_v(m, v, u0, u1, y0, y1, s):   # plane v = const, s = -1 faces the court (south), +1 north
    face(m, [(u0, v, y0), (u1, v, y0), (u1, v, y1), (u0, v, y1)], (0, s, 0))


def rect_u(m, u, v0, v1, y0, y1, s):
    face(m, [(u, v0, y0), (u, v1, y0), (u, v1, y1), (u, v0, y1)], (s, 0, 0))


def rect_y(m, y, u0, u1, v0, v1, s):
    face(m, [(u0, v0, y), (u1, v0, y), (u1, v1, y), (u0, v1, y)], (0, 0, s))


def box(m, u0, u1, v0, v1, y0, y1, skip=''):
    if 'u0' not in skip: rect_u(m, u0, v0, v1, y0, y1, -1)
    if 'u1' not in skip: rect_u(m, u1, v0, v1, y0, y1, 1)
    if 'v0' not in skip: rect_v(m, v0, u0, u1, y0, y1, -1)
    if 'v1' not in skip: rect_v(m, v1, u0, u1, y0, y1, 1)
    if 'y0' not in skip: rect_y(m, y0, u0, u1, v0, v1, -1)
    if 'y1' not in skip: rect_y(m, y1, u0, u1, v0, v1, 1)


def wall(m, axis, c, s, a0, a1, y0, y1, holes):
    """wall in plane axis=c ('v' -> runs along u; 'u' -> runs along v), facing s; holes [(a0,a1,y0,y1)];
    emits merged grid cells around the holes"""
    xs = sorted({a0, a1, *[h[0] for h in holes], *[h[1] for h in holes]})
    ys = sorted({y0, y1, *[h[2] for h in holes], *[h[3] for h in holes]})
    xs = [x for x in xs if a0 <= x <= a1]; ys = [y for y in ys if y0 <= y <= y1]
    for j in range(len(ys) - 1):
        ya, yb = ys[j], ys[j + 1]; run = None
        for i in range(len(xs) - 1):
            xa, xb = xs[i], xs[i + 1]; xm, ym = (xa + xb) / 2, (ya + yb) / 2
            hole = any(h[0] <= xm <= h[1] and h[2] <= ym <= h[3] for h in holes)
            if not hole:
                run = (run[0], xb) if run else (xa, xb)
            if (hole or i == len(xs) - 2) and run:
                if axis == 'v': rect_v(m, c, run[0], run[1], ya, yb, s)
                else: rect_u(m, c, run[0], run[1], ya, yb, s)
                run = None


def opening(axis, c, s, a0, a1, y0, y1, depth, reveal=BRICK, glass=GLASS, transoms=(), solid=(), backing=True, frame=ALU,
            sill=True):
    """recessed opening in a wall plane axis=c facing s: reveals, glass at depth, frame + transoms, opaque backing"""
    d = c - s * depth          # glass plane (into the building)
    if axis == 'v':
        rect_u(reveal, a0, min(c, d), max(c, d), y0, y1, 1); rect_u(reveal, a1, min(c, d), max(c, d), y0, y1, -1)
        rect_y(reveal, y0, a0, a1, min(c, d), max(c, d), 1); rect_y(reveal, y1, a0, a1, min(c, d), max(c, d), -1)
        rect_v(glass, d, a0, a1, y0, y1, s)
        if backing: rect_v(DARK, d - s * 0.35, a0, a1, y0, y1, s)
        fb = lambda b0, b1, z0, z1: box(frame, b0, b1, min(d, d + s * 0.06), max(d, d + s * 0.06), z0, z1, 'v1' if s < 0 else 'v0')
        if sill: box(CONC, a0 - 0.08, a1 + 0.08, min(c, c + s * 0.06), max(c, c + s * 0.06), y0 - 0.08, y0, '')
    else:
        rect_v(reveal, a0, min(c, d), max(c, d), y0, y1, 1); rect_v(reveal, a1, min(c, d), max(c, d), y0, y1, -1)
        face(reveal, [(min(c, d), a0, y0), (max(c, d), a0, y0), (max(c, d), a1, y0), (min(c, d), a1, y0)], (0, 0, 1))
        face(reveal, [(min(c, d), a0, y1), (max(c, d), a0, y1), (max(c, d), a1, y1), (min(c, d), a1, y1)], (0, 0, -1))
        rect_u(glass, d, a0, a1, y0, y1, s)
        if backing: rect_u(DARK, d - s * 0.35, a0, a1, y0, y1, s)
        fb = lambda b0, b1, z0, z1: box(frame, min(d, d + s * 0.06), max(d, d + s * 0.06), b0, b1, z0, z1, 'u1' if s < 0 else 'u0')
        if sill: box(CONC, min(c, c + s * 0.06), max(c, c + s * 0.06), a0 - 0.08, a1 + 0.08, y0 - 0.08, y0, '')
    fw = 0.06
    fb(a0, a0 + fw, y0, y1); fb(a1 - fw, a1, y0, y1); fb(a0 + fw, a1 - fw, y0, y0 + fw); fb(a0 + fw, a1 - fw, y1 - fw, y1)
    for t in transoms: fb(a0 + fw, a1 - fw, t - 0.03, t + 0.03)
    for (t0, t1) in solid: fb(a0 + fw, a1 - fw, t0, t1)


STRIP_T = (11.0, 14.25, 15.35)
STRIP_SOLID = ((12.45, 12.85),)       # floor-line spandrel panel

# ---- 3a. brick cantilever block (south face v = VB), fascia, parapet, roof strip
strips_s = [(c, c + 1.95) for c in COLS]
holes = []
for a, b in strips_s:
    for c in (a, b): holes.append((c - STRIP_W / 2, c + STRIP_W / 2, *STRIP_Y))
wall(PRE, 'v', VB, -1, 0.0, U_E, Y_FASC, TOP, holes)
for h in holes: opening('v', VB, -1, h[0], h[1], h[2], h[3], 0.3, reveal=PRE, transoms=STRIP_T, solid=STRIP_SOLID)
rect_u(BRICK, 0.0, VB, 0.0, Y_FASC, TOP, -1)                    # block west end (above the SW stub line)
box(CONC, -0.03, U_E + 0.03, VB - 0.03, VB + 0.3, Y_SOF, Y_FASC, 'v1')   # exposed-aggregate fascia at the block bottom
box(CONC, -0.03, 0.3, VB + 0.3, 0.0, Y_SOF, Y_FASC, 'u1 v0 v1 y1')        # fascia return on the west end
rect_y(PRE, TOP, 0.0, U_E, VB, VB + 0.3, 1)
rect_v(PRE, VB + 0.3, 0.3, U_E - 0.3, ROOF, TOP, 1)               # parapet inner face
rect_y(CONC, ROOF, 0.3, U_E - 0.3, VB + 0.3, 0.3, 1)                 # roof strip over the cantilever (old roof ends v 0.3)
box(ALU, -0.04, U_E + 0.04, VB - 0.04, VB + 0.34, TOP - 0.05, TOP + 0.08, 'v1 y0')   # aluminium coping

# ---- 3b. coffered soffit under the block (v VB..VG1), downlights
U_SOF1 = U_PIER
rect_y(DARK, Y_SOF + 0.25, 0.0, U_SOF1, VB, VG1, -1)               # coffer backs: dark (court-17)
for vv in (VB + 0.3, (VB + VG1) / 2, VG1 - 0.1):
    w = 0.3 if vv == VB + 0.3 else 0.14
    box(DARK if vv != VB + 0.3 else CONC, 0.0, U_SOF1, vv - w / 2, vv + w / 2, Y_SOF, Y_SOF + 0.25, 'y1 u0 u1')
n_cof = int(round(U_SOF1 / 0.98)); du = U_SOF1 / n_cof
for i in range(1, n_cof):
    uu = i * du
    box(DARK, uu - 0.06, uu + 0.06, VB + 0.45, VG1 - 0.17, Y_SOF, Y_SOF + 0.25, 'y1 v0 v1')
    if i % 2:
        for vv in ((VB + 0.45 + (VB + VG1) / 2) / 2,):
            rect_y(LAMP, Y_SOF + 0.24, uu + du / 2 - 0.15, uu + du / 2 + 0.15, vv - 0.15, vv + 0.15, -1)

# ---- 3c. parapet band (slab + upstand), west free end at U_BAND0
box(CONC, U_BAND0, U_BAND1, VP, VG0, Y_BAND0, Y_BAND1, 'v1')          # slab edge + ground-storey soffit
box(CONC, U_BAND0, U_BAND1, VP, VP + 0.45, Y_BAND1, Y_PAR - 0.1, 'y0 y1')  # upstand (parapet), 0.45 thick
box(CONC, U_BAND0 - 0.06, U_BAND1 + 0.06, VP - 0.06, VP + 0.5, Y_PAR - 0.1, Y_PAR, '')   # projecting coping (shadow line)
box(CONC, U_BAND0 - 0.05, U_BAND1 + 0.05, VP - 0.05, VP + 0.1, Y_BAND0 - 0.12, Y_BAND0 + 0.12, 'y1')  # drip nosing
rect_y(DARK, Y_BAND0 - 0.002, U_BAND0, U_BAND1, VP + 0.1, VG0, -1)    # underside in deep shade (dark)
box(CONC, 0.0, U_BAND0, VG1, VG0, Y_BAND0, Y_BAND1, 'u1 v1')           # floor slab behind the band's free end
rect_y(CONC, Y_BAND1 + 0.005, U_BAND0, U_BAND1, VP + 0.45, VG1, 1)      # balcony floor (concrete pavers)
for k in range(NCOL):                                                  # downlights in the ground soffit
    for uu in (COLS[k] - BAY / 2, ):
        if U_BAND0 < uu < U_BAND1:
            rect_y(LAMP, Y_BAND0 - 0.006, uu - 0.15, uu + 0.15, 0.6, 0.9, -1)

# ---- 3d. pilotis (two storeys, same centre line)
for c in COLS:
    box(PIL, c - CW / 2, c + CW / 2, VC - CW / 2, VC + CW / 2, 0.0, Y_BAND0, 'y0 y1')
    box(PIL, c - CW / 2, c + CW / 2, VC - CW / 2, VC + CW / 2, Y_PAR - 0.01, Y_SOF, 'y0 y1')

# ---- 3e. curtain walls: ground (v VG0) and upper (v VG1); dark mullions, door pair, louvers
def curtain(v, y0, y1, u0, u1, transoms, door=None, louver=None):
    rect_v(GLASS, v, u0, u1, y0, y1, -1)
    n = int(round((u1 - u0) / MOD)); du = (u1 - u0) / n
    mw, md = 0.06, 0.14
    for i in range(n + 1):
        uu = u0 + i * du
        box(DARK, uu - mw / 2, uu + mw / 2, v - md, v, y0, y1, 'v1 y0 y1')
    for t in (y0 + 0.06, y1 - 0.05, *transoms):
        box(DARK, u0, u1, v - md, v, t - 0.04, t + 0.04, 'v1 u0 u1')
    if door:
        dc = door
        for a in (dc - 1.0, dc, dc + 1.0):
            box(DARK, a - 0.06, a + 0.06, v - md - 0.02, v, y0, 2.4, 'v1 y0')
        box(DARK, dc - 1.0, dc + 1.0, v - md - 0.02, v, 2.36, 2.46, 'v1')
        for a in (dc - 0.25, dc + 0.25):       # pull bars
            box(ALU, a - 0.02, a + 0.02, v - md - 0.1, v - md - 0.04, 0.9, 1.9, '')
    if louver:
        la, lb, ly0, ly1 = louver
        rect_v(DARK, v - 0.02, la, lb, ly0, ly1, -1)
        nl = int((ly1 - ly0) / 0.12)
        for i in range(nl):
            yy = ly0 + (i + 0.5) * (ly1 - ly0) / nl
            face(DARK, [(la, v - 0.02, yy - 0.05), (lb, v - 0.02, yy - 0.05), (lb, v - 0.16, yy + 0.03), (la, v - 0.16, yy + 0.03)], (0, -1, 1))


curtain(VG0, 0.0, Y_BAND0, 0.0, U_SE, (3.0,), door=COLS[3] + BAY / 2)
curtain(VG1, Y_BAND1, Y_SOF, 0.0, U_SE, (6.55,), louver=(COLS[7] + 0.5, COLS[8] - 0.5, Y_PAR, 6.5))

# ---- 3f. interior behind the glass (cafe / lounge): floors, ceilings, back + end walls, lights, tables
rect_y(CONC, 0.01, 0.0, U_SE, VG0, VBACK, 1)
rect_y(CONC, 3.6, 0.0, U_SE, VG0, VBACK, -1)
rect_y(CONC, Y_BAND1 + 0.01, 0.0, U_SE, VG1, VBACK, 1)
rect_y(CONC, Y_SOF - 0.05, 0.0, U_SE, VG1, VBACK, -1)
rect_v(DARK, VBACK, 0.0, U_SE, 0.0, Y_SOF, -1)            # dark back wall (deep plan; photos read dark)
rect_u(CONC, 0.3, VG1, VBACK, 0.0, Y_SOF, 1)
rect_u(CONC, U_SE - 0.3, VG1, VBACK, 0.0, Y_SOF, -1)
for i in range(18):
    uu = 1.5 + i * (U_SE - 3.0) / 17
    for vv in (4.0, 7.0):
        rect_y(LAMP, 3.59, uu - 0.6, uu + 0.6, vv - 0.15, vv + 0.15, -1)
        rect_y(LAMP, Y_SOF - 0.06, uu - 0.6, uu + 0.6, vv - 0.15, vv + 0.15, -1)
for k in range(NCOL - 1):
    for (du_, vv) in ((1.4, 3.6), (3.5, 5.6), (2.2, 7.4)):
        uu = COLS[k] + du_
        box(DARK, uu - 0.4, uu + 0.4, vv - 0.4, vv + 0.4, 0.70, 0.75, '')
        box(DARK, uu - 0.04, uu + 0.04, vv - 0.04, vv + 0.04, 0.0, 0.70, 'y0 y1')
        for (a, b) in ((-0.65, 0), (0.65, 0), (0, -0.65), (0, 0.65)):      # stools / chairs (simple)
            box(DARK, uu + a - 0.2, uu + a + 0.2, vv + b - 0.2, vv + b + 0.2, 0.42, 0.46, 'y0')

# ---- 3g. SE brick volume + corner pier, west stub (u = 0)
wall(PRE, 'v', 0.6, -1, U_SE, U_PIER, 0.0, Y_SOF, [(45.9, 46.9, 0.0, 2.2)])
rect_v(DARK, 0.55, 45.9, 46.9, 0.0, 2.2, -1)                                   # steel door
box(DARK, 45.8, 47.0, 0.56, 0.6, 2.2, 2.3, 'v1')
rect_u(PRE, U_SE, 0.6, VG0, 0.0, Y_SOF, -1)                                  # return to the glass line
box(PRE, U_PIER, U_E, VB, 0.6, 0.0, Y_SOF, 'u1 v1 y0 y1')                    # full-height SE corner pier
# west stub face u = 0 (rebuilt v 0..10, joins the untouched wall north of v = 10)
# door pair at the OSM entrance node (v ~6, as in the earlier model; 2.0 x 2.6 at grade). No photo of this face at
# ground level is available from the approved sources, so no steps/landing are modelled.
DOOR = (5.0, 7.0, 0.0, 2.6)
wall(BRICK, 'u', 0.0, -1, VG0, 10.0, 0.0, Y_BAND1, [DOOR])
wall(BRICK, 'u', 0.0, -1, VG1, 10.0, Y_BAND1, Y_SOF, [])
stub_holes = [(2.0 - 0.5, 2.0 + 0.5, *STRIP_Y), (8.85, 9.95, 9.0, 16.2)]
wall(BRICK, 'u', 0.0, -1, 0.0, 10.0, Y_SOF, TOP, stub_holes)
for h in stub_holes: opening('u', 0.0, -1, h[0], h[1], h[2], h[3], 0.18, transoms=STRIP_T if h[0] < 3 else (11.4, 13.8), solid=STRIP_SOLID if h[0] < 3 else ())
opening('u', 0.0, -1, DOOR[0], DOOR[1], DOOR[2], DOOR[3], 0.3, reveal=CONC, transoms=(2.1,), backing=False, frame=ALU, sill=False)
box(ALU, -0.31, -0.25, 5.97, 6.03, 0.0, 2.1, '')                              # door meeting stile
rect_u(CONC, 0.35, 5.0, 7.0, 0.0, 2.6, -1)                                     # lobby wall behind the door
# stub parapet + coping (old ones cut at v = 10)
rect_u(BRICK, 0.3, VB + 0.3, 10.0, ROOF, TOP, 1)
rect_y(BRICK, TOP, -0.0, 0.3, 0.0, 10.0, 1)
box(ALU, -0.04, 0.34, 0.0, 10.0, TOP - 0.05, TOP + 0.08, 'u1 y0 v0 v1')

# ---- 3h. east wall u = U_E (rebuilt v VB..46.0): strip pairs on the piloti rhythm, 2nd-floor + ground windows
holes_e, win_e = [], []
for j in range(9):
    for c in (3.0 + BAY * j, 3.0 + BAY * j + 1.95):
        if c + 0.5 < 45.6:
            holes_e.append((c - 0.5, c + 0.5, *STRIP_Y)); win_e.append((c - 0.5, c + 0.5, 5.2, 7.0))
gw = [(s - 0.9, s + 0.9, 1.0, 3.3) for s in (6.4, 11.6, 16.8, 22.0)]
door_e = (27.0, 28.0, 0.0, 2.2)
win_e = [w for w in win_e if w[1] < 33.5]
wall(PRE, 'u', U_E, 1, VB, 46.0, 0.0, TOP, holes_e + win_e + gw + [door_e])
for h in holes_e: opening('u', U_E, 1, h[0], h[1], h[2], h[3], 0.3, reveal=PRE, transoms=STRIP_T, solid=STRIP_SOLID)
for h in win_e: opening('u', U_E, 1, h[0], h[1], h[2], h[3], 0.25, reveal=PRE, transoms=())
for h in gw: opening('u', U_E, 1, h[0], h[1], h[2], h[3], 0.25, reveal=PRE, transoms=(2.4,))
rect_u(DARK, U_E - 0.08, door_e[0], door_e[1], door_e[2], door_e[3], 1)
face(PRE, [(U_E - 0.08, 27.0, 0.0), (U_E, 27.0, 0.0), (U_E, 27.0, 2.2), (U_E - 0.08, 27.0, 2.2)], (0, 1, 0))
face(PRE, [(U_E - 0.08, 28.0, 0.0), (U_E, 28.0, 0.0), (U_E, 28.0, 2.2), (U_E - 0.08, 28.0, 2.2)], (0, -1, 0))
face(PRE, [(U_E - 0.08, 27.0, 2.2), (U_E, 27.0, 2.2), (U_E, 28.0, 2.2), (U_E - 0.08, 28.0, 2.2)], (0, 0, -1))
rect_u(PRE, U_E - 0.3, VB + 0.3, 46.0, ROOF, TOP, -1)
face(PRE, [(U_E - 0.3, VB, TOP), (U_E, VB, TOP), (U_E, 46.0, TOP), (U_E - 0.3, 46.0, TOP)], (0, 0, 1))
box(ALU, U_E - 0.34, U_E + 0.04, VB, 46.0, TOP - 0.05, TOP + 0.08, 'u0 y0 v0 v1')

coll = base[0].users_collection[0] if base and base[0].users_collection else bpy.context.scene.collection
# ------------------------------------------------------------------ 4. letters as geometry (replace the canvas signs)
sg = bpy.data.objects.get('curry-student-center:curry-student-center-signs')
if sg:   # canvas-texture signs from the JS import: replaced by letter geometry below
    bpy.data.objects.remove(sg, do_unlink=True)
    m = bpy.data.materials.get('curry-student-center-signs')
    if m and m.users == 0: bpy.data.materials.remove(m)
SERIF = '/usr/share/fonts/truetype/dejavu/DejaVuSerif.ttf'
SANS_B = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
SANS = '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'


def text_mesh(body, fontfile, cap, centre, normal, mat, depth=0.03):
    cu = bpy.data.curves.new('curry_court_txt', 'FONT')
    cu.body = body; cu.align_x = 'CENTER'; cu.align_y = 'CENTER'
    if os.path.exists(fontfile): cu.font = bpy.data.fonts.load(fontfile, check_existing=True)
    cu.size = cap / 0.73; cu.extrude = depth / 2; cu.resolution_u = 3
    o = bpy.data.objects.new('curry_court_txt', cu); coll.objects.link(o)
    # orient: text +Z -> normal, text +Y -> world up
    n = normal.normalized(); up = Vector((0, 0, 1)); xa = up.cross(n).normalized()
    from mathutils import Matrix
    R = Matrix((xa, up, n)).transposed().to_4x4()
    o.matrix_world = Matrix.Translation(centre + n * (depth / 2 + 0.01)) @ R
    dg = bpy.context.evaluated_depsgraph_get()
    mesh = bpy.data.meshes.new_from_object(o.evaluated_get(dg), depsgraph=dg)
    mesh.transform(o.matrix_world)
    bpy.data.objects.remove(o, do_unlink=True); bpy.data.curves.remove(cu)
    mesh.materials.clear(); mesh.materials.append(mat)
    for p in mesh.polygons: p.material_index = 0
    if not mesh.uv_layers: mesh.uv_layers.new(name='UVMap')
    return mesh


def add_text(body, font, cap, c, n, mat, depth):
    mesh = text_mesh(body, font, cap, c, n, mat, depth)
    old = set(bm.faces)
    bm.from_mesh(mesh)
    nf = [f for f in bm.faces if f not in old]
    for f in nf: f.material_index = MI[mat.name]
    NTRI[0] += sum(len(f.verts) - 2 for f in nf)
    bpy.data.meshes.remove(mesh)


# anchors from the JS module (same numbers as the old canvas signs): outward normal = -u for both faces
N_W = -AX_U
# West Addition fascia (edge u = -11.5, sign at v 33.4, y 7.6, proud 0.58): raised dark-bronze serif capitals,
# text and style as in Commons "Curry Student West Addition.jpg" (refs/06_*)
add_text('CURRY STUDENT CENTER', SERIF, 0.42, loc(-11.5 - 0.58, 33.4, 7.6), N_W, DARK, 0.04)
# NW canopy (u = 2.3 face, 1.4 m deep fascia at y 3.35-4.45): "Curry" on the silver panel, "Student Center" on the red
add_text('Curry', SANS_B, 0.36, loc(2.3 - 1.42, 53.25, 3.93), N_W, LAMP, 0.02)
add_text('Student Center', SANS, 0.24, loc(2.3 - 1.42, 50.45, 3.9), N_W, LAMP, 0.02)

me = bpy.data.meshes.new('curry_court'); bm.to_mesh(me); bm.free()
for m in MATS: me.materials.append(m)
ob = bpy.data.objects.new('curry_court', me)
root = bpy.data.objects.get('b-core-curry-student-center')
ob.parent = root
coll.objects.link(ob)
print('court tris', NTRI[0])

# ------------------------------------------------------------------ report + save
tot = 0; mats = set()
for o in bpy.data.objects:
    if o.type == 'MESH':
        tot += sum(len(p.vertices) - 2 for p in o.data.polygons)
        for p in o.data.polygons:
            if o.data.materials and o.data.materials[p.material_index]: mats.add(o.data.materials[p.material_index].name)
print('TOTAL tris', tot, 'materials', len(mats), sorted(mats))
bpy.ops.wm.save_mainfile()
