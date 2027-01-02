"""Builds assets/blender/core/site-centennial-common.blend from scratch: the Centennial Common SITE model (the oval lawn
on its real mound, the outer lawns and the Shillman Hall forecourt lawn, the brick ring bands, round plaza, arms, walks
along Shillman Hall and the Leon St entrance bar, the asphalt ring and walks, the concrete walks and plaza to the south
east, the concrete lawn curbs, mulch beds and tree rings, the seat walls, the flagpole and flag, the bar's bollards and
bins and the Adirondack chairs). Every triangle comes from plan.py (research/buildings/site-centennial-common/plan.py),
which writes them per material to a geo file (an intermediate, not kept in the repo); run that first. Both re-runnable.
usage:
  python3 -I research/buildings/site-centennial-common/plan.py --geo=/path/geo.json
  blender -b --factory-startup -P research/buildings/site-centennial-common/build_blend.py -- \\
      assets/blender/core/site-centennial-common.blend --geo=/path/geo.json
  blender -b assets/blender/core/site-centennial-common.blend --python tools/blender/blend2glb.py -- \\
      assets/glb/core/site-centennial-common.glb
Geometry is in game coordinates (x east, y up, z south) at true heights, converted to Blender (X = x, Y = -z, Z = y).
One merged mesh per material (draw calls = materials), every object named pit_cc_<material> so the engine's ground
stencil (ctx.pits) never cuts it. The ground surfaces carry the campus surface classes of the shared material library as
material custom properties (glTF extras -> material.userData: libName 'surf:<class>', surf, libF / libJ for the pavers):
world-space procedural pavers and detail sets, the class tone as base colour, the lawn under the season tint. The only
texture is generated here (tex/cc_fixture_paint.png, 128 x 128): flat paint swatches for the fixtures in the top rows
(plan.py PALETTE, 16 px each) and the flag in the bottom half (13 stripes, blue union with 50 stars, drawn from the
standard proportions; the flag flies over the oval in the Mapillary views)."""
import bpy, bmesh, os, sys, json, math
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.normpath(os.path.join(HERE, '..', '..', '..'))
ARGV = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
POS = [a for a in ARGV if not a.startswith('--')]
OPT = dict(a.split('=', 1) for a in ARGV if a.startswith('--') and '=' in a)
OUTBLEND = os.path.abspath(POS[0]) if POS else os.path.join(ROOT, 'assets', 'blender', 'core', 'site-centennial-common.blend')
GEOF = OPT.get('--geo')
if not GEOF or not os.path.exists(GEOF):
    raise SystemExit('geo file missing: run plan.py --geo=<path> first and pass --geo=<path>')
GEO = json.load(open(GEOF))
TEX = os.path.join(HERE, 'tex')

def hexrgb(h): return np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], float) / 255.0
def lin(c): return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)

# ------------------------------------------------------------------ fixture paint + flag texture
def palette_png(path, palette):
    W = H = 128
    img = np.zeros((H, W, 3)); img[:] = hexrgb('#8d8f93')          # rows from the top (flipped when stored)
    for k, c in enumerate(palette):
        r, q = divmod(k, 8)
        img[r * 16:(r + 1) * 16, q * 16:(q + 1) * 16] = hexrgb(c)
    # the flag: bottom half (uv v 0 .. 0.5 = image rows 127 .. 64 from the top), u 0 = hoist
    red, white, blue = hexrgb('#b22234'), hexrgb('#f4f4f2'), hexrgb('#3c3b6e')
    fl = np.zeros((64, W, 3))
    for j in range(64):                                             # j = 0: top edge of the flag
        s = min(12, int(j * 13 / 64))
        fl[j, :] = red if s % 2 == 0 else white
    cw, ch = int(round(0.76 / 1.9 * W)), int(round(7 * 64 / 13))    # union 0.76 x 7/13 of the hoist (2/5 of the fly)
    fl[:ch, :cw] = blue
    for r in range(9):                                              # 50 stars: rows of 6 and 5, as single light dots
        n = 6 if r % 2 == 0 else 5
        y = int(round((r + 1) * ch / 10.0))
        for i in range(n):
            x = int(round(((2 * i + 1 + (r % 2)) / 12.0) * cw))
            if 0 <= y < ch and 0 <= x < cw: fl[y, x] = white
    img[64:] = fl
    im = bpy.data.images.new('cc_fixture_paint', W, H, alpha=False)
    px = np.concatenate([img[::-1], np.ones((H, W, 1))], axis=2).astype(np.float32).ravel()
    im.pixels.foreach_set(px)
    im.filepath_raw = path; im.file_format = 'PNG'; im.save()
    return path

def material(d, image=None):
    m = bpy.data.materials.new(d['name']); m.use_nodes = True
    b = m.node_tree.nodes.get('Principled BSDF')
    c = lin(hexrgb(d['color']))
    b.inputs['Base Color'].default_value = (c[0], c[1], c[2], 1)
    b.inputs['Roughness'].default_value = d.get('rough', 0.85); b.inputs['Metallic'].default_value = 0.0
    if image:
        img = bpy.data.images.load(image); img.pack()
        t = m.node_tree.nodes.new('ShaderNodeTexImage'); t.image = img; t.interpolation = 'Closest'
        m.node_tree.links.new(t.outputs['Color'], b.inputs['Base Color'])
    for k, v in (d.get('extras') or {}).items(): m[k] = v       # glTF extras -> material.userData
    return m

# ------------------------------------------------------------------ write the .blend
bpy.ops.wm.read_factory_settings(use_empty=True)
os.makedirs(TEX, exist_ok=True)
MATS = {}
for key, d in GEO['mats'].items():
    img = palette_png(os.path.join(TEX, 'cc_fixture_paint.png'), d['palette']) if d.get('tex') == 'palette' else None
    MATS[key] = material(d, img)
col = bpy.data.collections.new('site-centennial-common'); bpy.context.scene.collection.children.link(col)
tot = 0
for key, m in GEO['meshes'].items():
    if not m['f']: continue
    V = np.array(m['v'], float).reshape(-1, 3)
    Fi = np.array(m['f'], int).reshape(-1, 3)
    UV = np.array(m['uv'], float).reshape(-1, 2)
    me = bpy.data.meshes.new('pit_cc_' + key)
    me.from_pydata([(p[0], -p[2], p[1]) for p in V], [], [tuple(f) for f in Fi])
    uvl = me.uv_layers.new(name='UVMap')
    # one vertex per triangle corner (plan.py writes unshared corners): loop order = face vertex order
    loops = np.array([li for poly in me.polygons for li in poly.loop_indices])
    vidx = np.array([me.loops[li].vertex_index for li in loops])
    uvl.data.foreach_set('uv', UV[vidx].astype(np.float32).ravel())
    me.validate(); me.update()
    # weld the unshared corners (UVs stay per corner); smooth shading with sharp edges over 35 deg (curb arrises, wall
    # faces, skirts and fixtures stay crisp; the lawn mound and the walks' grades shade smoothly)
    bm = bmesh.new(); bm.from_mesh(me)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=0.002)
    bm.to_mesh(me); bm.free()
    me.shade_smooth(); me.set_sharp_from_angle(angle=math.radians(35))
    me.materials.append(MATS[key])
    ob = bpy.data.objects.new('pit_cc_' + key, me); col.objects.link(ob)
    nt = len(me.polygons); tot += nt
    print('  pit_cc_%-10s %6d tris  %s' % (key, nt, GEO['mats'][key]['name']))
os.makedirs(os.path.dirname(OUTBLEND), exist_ok=True)
bpy.ops.wm.save_as_mainfile(filepath=OUTBLEND)
print('SAVED', OUTBLEND, 'objects', len(col.objects), 'tris', tot)
