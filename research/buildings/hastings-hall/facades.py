"""Hastings Hall (NEU, 320 Huntington Ave) - facades as modelled geometry. Re-runnable, headless:
  blender -b assets/blender/east/hastings-hall.blend --python research/buildings/hastings-hall/facades.py
  blender -b assets/blender/east/hastings-hall.blend --python tools/blender/blend2glb.py -- assets/glb/east/hastings-hall.glb

Round 2 (passes 1-7, see spec.md) already modelled the masonry as geometry: recessed openings with brick reveals,
limestone sills/lintels/ornament panels, water table, belt, frieze, dentil-modillion cornice, antefixes, the "320"
surround with consoles, steps, handrails, doors, lanterns, the red-brick St Botolph end, light court and roof plant.
What was still a bitmap: every window sash (a 4x4 'ymcaWin' atlas of painted frames and muntins on one glass quad)
and every iron railing (balconettes and the alley gate were a railing drawing on flat quads).

This script (first run moves the round-2 objects into the hidden collection 'src'; every run rebuilds 'facades'):
  * copies the masonry / doors / lanterns with honest material names (brick_buff, brick_red, limestone, ...);
  * replaces each window glass quad by a modelled unit at the measured opening: frame, double-hung sashes with
    meeting rail and muntins (upper sash 3x2 lites, lower sash 1 lite; tall ground-floor windows 3 x n grid with a
    transom), plain glass behind (lit / unlit rooms at night);
  * replaces each railing quad by iron geometry: top rail, under-rail, bottom rail and balusters;
  * splits the flat-colour paint atlas into named materials (iron, AC units, mechanical, bronze plaque).
Window sizes come from the existing openings (Mapillary 2026-11 Huntington panos f1_*, 2019 St Botolph photos)."""
import bpy, os, sys, math, random, collections
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import importlib, geomkit; importlib.reload(geomkit)
from geomkit import Frame, Geo, material, fresh_collections, count_tris

src, oc = fresh_collections()
g = Geo()
rng = random.Random(320)


def game(v):  # blender -> game coords
    return (v.x, v.z, -v.y)


def rects(ob):
    """merge the triangulated quads of a mesh into rectangles: (normal(x,z), corners game coords, w, h)."""
    me = ob.data; ob_mw = ob.matrix_world
    groups = collections.OrderedDict()
    for p in me.polygons:
        vs = [game(ob_mw @ me.vertices[i].co) for i in p.vertices]
        n = ob_mw.to_3x3() @ p.normal
        nn = (round(n.x, 2), round(n.z, 2), round(-n.y, 2))
        key = (nn,) + tuple(round(min(v[k] for v in vs), 2) for k in range(3)) + tuple(round(max(v[k] for v in vs), 2) for k in range(3))
        groups.setdefault(key, []).extend(vs)
    out = []
    for key, vs in groups.items():
        nx, ny, nz = key[0]
        y0 = min(v[1] for v in vs); y1 = max(v[1] for v in vs)
        if abs(ny) > 0.5:
            out.append(dict(flat=True, vs=vs)); continue
        h = math.hypot(nx, nz) or 1; nx, nz = nx / h, nz / h
        tx, tz = -nz, nx                     # horizontal tangent
        us = [v[0] * tx + v[2] * tz for v in vs]; d = sum(v[0] * nx + v[2] * nz for v in vs) / len(vs)
        u0, u1 = min(us), max(us)
        a = (tx * u0 + nx * d, tz * u0 + nz * d); b = (tx * u1 + nx * d, tz * u1 + nz * d)
        out.append(dict(flat=False, a=a, b=b, n=(nx, nz), y0=y0, y1=y1, w=u1 - u0, h=y1 - y0))
    return out


FR = 'window_frame_green'
GL_LIT, GL_DARK = 'glassLitHastingsRooms', 'glassHastingsRooms'


def window_unit(r):
    """double-hung / gridded sash window in an existing opening; the opening plane (glass) is d = 0."""
    E = Frame(r['a'], r['b'], r['n'])
    W, H, y0, y1 = r['w'], r['h'], r['y0'], r['y1']
    gm = GL_LIT if rng.random() < 0.5 else GL_DARK
    if W > 1.9:   # the 320 transom glass behind the doors: glass only (doors / muntins are their own geometry)
        g.quad(gm, E.P(0, y0, 0), E.P(W, y0, 0), E.P(W, y1, 0), E.P(0, y1, 0), E.N()); return
    g.quad(gm, E.P(0, y0, 0), E.P(W, y0, 0), E.P(W, y1, 0), E.P(0, y1, 0), E.N())
    fw = 0.075                                   # outer frame (brick-mould) width
    g.ring(FR, E, 0, W, y0, y1, fw, 0.10, 0.0)   # frame stands 10 cm proud of the glass, inside the reveal
    ia, ib = fw, W - fw
    # detail by height (brief 2026-12-23): A < 8 m full sashes and muntins; B 8-12 m frame + meeting rail only;
    # C > 12 m one inset panel: the frame ring above and the glass, nothing else
    zone = 'A' if y0 < 8.0 else 'B' if y0 < 12.0 else 'C'
    if zone == 'C': return
    if zone == 'B':
        if H < 2.6:
            ym = y0 + fw + (H - 2 * fw) * 0.5
            g.bar(FR, E, ia, ib, ym - 0.035, ym + 0.035, 0.0, 0.085)
        else:
            yt = y0 + H * 0.62
            g.bar(FR, E, ia, ib, yt - 0.05, yt + 0.05, 0.0, 0.09)
        return
    sw = 0.05                                    # sash stile/rail width
    if H < 2.6:                                  # double-hung: meeting rail at mid height
        ym = y0 + fw + (H - 2 * fw) * 0.5
        g.bar(FR, E, ia, ib, ym - 0.035, ym + 0.035, 0.0, 0.085)
        # upper sash 3 x 2 lites (photos f1_2: gridded upper sash), sash frame
        g.ring(FR, E, ia, ib, ym + 0.035, y1 - fw, sw, 0.06, 0.0)
        g.ring(FR, E, ia, ib, y0 + fw, ym - 0.035, sw, 0.07, 0.0)
        for k in (1, 2):
            u = ia + (ib - ia) * k / 3
            g.bar(FR, E, u - 0.012, u + 0.012, ym + 0.035 + sw, y1 - fw - sw, 0.0, 0.045)
        yh = (ym + y1 - fw) / 2
        g.bar(FR, E, ia + sw, ib - sw, yh - 0.012, yh + 0.012, 0.0, 0.045)
    else:                                        # tall ground-floor windows: 3 x n grid with a transom
        yt = y0 + H * 0.62
        g.bar(FR, E, ia, ib, yt - 0.05, yt + 0.05, 0.0, 0.09)
        for k in (1, 2):
            u = ia + (ib - ia) * k / 3
            g.bar(FR, E, u - 0.014, u + 0.014, y0 + fw, y1 - fw, 0.0, 0.05)
        n = max(2, round((H - 2 * fw) / 0.45))
        for k in range(1, n):
            yy = y0 + fw + (H - 2 * fw) * k / n
            if abs(yy - yt) > 0.12: g.bar(FR, E, ia, ib, yy - 0.012, yy + 0.012, 0.0, 0.045)


def railing(r):
    """iron railing panel on the old railing quad: rails + balusters (old drawing: 16 pickets per 1.2 m panel)."""
    E = Frame(r['a'], r['b'], r['n'])
    W, y0, y1 = r['w'], r['y0'], r['y1']
    t = 0.022
    for ya, yb in ((y1 - 0.045, y1), (y0, y0 + 0.04), (y1 - 0.2, y1 - 0.17)):
        g.box('iron_black', E, 0, W, ya, yb, -t, t, ('front', 'back', 'top', 'bottom'))
    n = max(2, round(W / 0.11))
    for k in range(n + 1):
        u = W * k / n
        g.box('iron_black', E, max(0, u - 0.009), min(W, u + 0.009), y0 + 0.04, y1 - 0.045, -0.009, 0.009, ('front', 'back', 'left', 'right'))
    if y1 - y0 < 1.2:   # balconette: scroll rings at the foot (old drawing) as small square loops
        for k in range(n):
            u = W * (k + 0.5) / n
            g.box('iron_black', E, u - 0.03, u + 0.03, y0 + 0.07, y0 + 0.13, -0.006, 0.006, ('front', 'back'))


# ---------------------------------------------------------------- honest material names for the kept geometry
def renamed(old, new, props=None, drop=()):
    m = bpy.data.materials.get(old)
    if m is None: return None
    c = bpy.data.materials.get(new)
    if c is None:
        c = m.copy(); c.name = new
    for k in drop:
        if k in c: del c[k]
    for k, v in (props or {}).items(): c[k] = v
    return c


KEEP = {   # src object -> (new object name, new material)
    'east:hastings-hall:brick#c0ad8f': ('walls_brick_buff', renamed('wall|#c0ad8f|brick', 'brick_buff', {'neuMapLinear': 1})),
    'east:hastings-hall:brick#a35f44': ('walls_brick_red', renamed('wall|#a35f44|brick', 'brick_red', {'neuMapLinear': 1})),
    'east:hastings-hall:limestone#cdc1aa': ('limestone_trim_cornice', renamed('wall|#cdc1aa|limestone', 'limestone', {'neuMapLinear': 1})),
    'east:hastings-hall:plain#cfcdc6': ('roof_membrane', renamed('wall|#cfcdc6|', 'roof_membrane_white')),
    'east:hastings-hall:signGlow': ('sign_320_transom', renamed('Material_5', 'sign320Gilt')),
    'entrance_doors': ('entrance_doors', renamed('hastingsDoorWood', 'door_wood_dark')),
    'entrance_metal': ('entrance_handrails_iron', None),
    'lamp_entrance_lanterns': ('lamp_entrance_lanterns', None),
}

M = {
    FR: material(FR, '#232c27', 0.55),                    # dark green sash paint (ymca.js / photos)
    GL_LIT: material(GL_LIT, '#3f4d58', 0.1, 0.3, {'neuNight': "{'day': ['#ffffff', 0], 'night': ['#ffd49a', 0.9], 't0': 0, 't1': 1}"}),
    GL_DARK: material(GL_DARK, '#34404b', 0.1, 0.3),
    'iron_black': material('iron_black', '#1c1f1e', 0.6, 0.4),
    'ac_unit_white': material('ac_unit_white', '#d4d2cb', 0.6),
    'mech_grey': material('mech_grey', '#9a9a96', 0.6, 0.3),
    'bronze_plaque': material('bronze_plaque', '#4a3d2a', 0.45, 0.7),
}
names = {FR: 'window_frames_sashes', GL_LIT: 'windows_glass_lit', GL_DARK: 'windows_glass_dark', 'iron_black': 'iron_railings_balconettes',
         'ac_unit_white': 'window_ac_units', 'mech_grey': 'roof_mechanical', 'bronze_plaque': 'bronze_plaque'}

# ---------------------------------------------------------------- windows + railings from the old quads
nwin = nrail = 0
for ob in list(src.objects):
    if ob.type != 'MESH' or not ob.data.materials: continue
    mname = ob.data.materials[0].name
    if mname == 'Material_3':
        for r in rects(ob):
            if r['flat'] or r['h'] < 0.3:      # (tiny horizontal glass slivers of the door lights)
                continue
            if r['w'] < 0.8 and r['h'] < 1.5:  # door lights: glass only
                E = Frame(r['a'], r['b'], r['n']); g.quad(GL_DARK, E.P(0, r['y0'], 0), E.P(r['w'], r['y0'], 0), E.P(r['w'], r['y1'], 0), E.P(0, r['y1'], 0), E.N()); continue
            window_unit(r); nwin += 1
    elif mname == 'Material_1':
        for r in rects(ob):
            if not r['flat']: railing(r); nrail += 1

# paint atlas -> named flat-colour materials (sample the swatch under each face's UV centre)
SW = {'iron_black': (0x1c, 0x1f, 0x1e), 'door_wood_dark': (0x2a, 0x24, 0x1e), 'bronze_plaque': (0x4a, 0x3d, 0x2a),
      'mech_grey': (0x9a, 0x9a, 0x96), 'ac_unit_white': (0xd4, 0xd2, 0xcb)}
po = src.objects.get('east:hastings-hall:paint')
split = collections.Counter()
if po:
    mat = po.data.materials[0]
    img = next(n.image for n in mat.node_tree.nodes if n.type == 'TEX_IMAGE' and n.image)
    Wi, Hi = img.size; px = img.pixels[:]
    uvl = po.data.uv_layers.active.data
    me = po.data
    for p in me.polygons:
        uu = sum(uvl[li].uv[0] for li in p.loop_indices) / p.loop_total
        vv = sum(uvl[li].uv[1] for li in p.loop_indices) / p.loop_total
        ix = min(Wi - 1, max(0, int((uu % 1) * Wi))); iy = min(Hi - 1, max(0, int((vv % 1) * Hi)))
        k = (iy * Wi + ix) * 4
        c = tuple(int(px[k + j] * 255) for j in range(3))
        best = min(SW, key=lambda s: sum((SW[s][j] - c[j]) ** 2 for j in range(3)))
        split[best] += 1
        vs = [game(po.matrix_world @ me.vertices[i].co) for i in p.vertices]
        n = po.matrix_world.to_3x3() @ p.normal
        g.poly(best, vs, (n.x, n.z, -n.y))
M['door_wood_dark'] = bpy.data.materials.get('door_wood_dark')
names['door_wood_dark'] = 'door_wood_parts'
print('HH paint atlas split', dict(split))

objs = g.build(oc, M, names)
for sname, (oname, mat) in KEEP.items():
    s = src.objects.get(sname)
    if s is None: print('missing', sname); continue
    ob = s.copy(); ob.data = s.data.copy(); ob.name = oname; ob.hide_render = False
    oc.objects.link(ob); ob.hide_set(False)
    if oname == 'entrance_handrails_iron': mat = M['iron_black']
    if mat is not None:
        ob.data.materials.clear(); ob.data.materials.append(mat)
    objs.append(ob)

# merge objects that share a material (one draw call per material)
bymat = collections.defaultdict(list)
for o in objs: bymat[o.data.materials[0].name].append(o)
for mname, os_ in bymat.items():
    if len(os_) > 1:
        with bpy.context.temp_override(active_object=os_[0], selected_editable_objects=os_):
            bpy.ops.object.join()
objs = list(oc.objects)
for o in objs:
    if not o.data.uv_layers: o.data.uv_layers.new(name='UVMap')
print('HH_FACADES windows', nwin, 'railing panels', nrail, 'objects', len(objs), 'tris', count_tris(objs))
for o in sorted(objs, key=lambda o: o.name): print('  ', o.name, count_tris([o]), [m.name for m in o.data.materials])
bpy.ops.wm.save_mainfile()
