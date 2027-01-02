"""Builds assets/blender/westvillage/site-west-village-south.blend from scratch: the West Village south SITE model (the
A quad lawns, brick walks and asphalt ring, the B / F / C quad paving, beds and tree pits, the Field St walk, the
Ruggles St lawn strip, granite curbs, the roof garden on the garage deck with its walks, lawns, beds, granite bands
and planter boxes). Every triangle comes from plan.py (research/buildings/site-west-village-south/plan.py), which
writes them per material to a geo file (an intermediate, not kept in the repo); run that first. Both are re-runnable.
usage:
  python3 -I research/buildings/site-west-village-south/plan.py --geo=/path/geo.json
  blender -b --factory-startup -P research/buildings/site-west-village-south/build_blend.py -- \\
      assets/blender/westvillage/site-west-village-south.blend --geo=/path/geo.json
  blender -b assets/blender/westvillage/site-west-village-south.blend --python tools/blender/blend2glb.py -- \\
      assets/glb/westvillage/site-west-village-south.glb
Geometry is in game coordinates (x east, y up, z south) at true heights, converted to Blender (X = x, Y = -z, Z = y).
One merged mesh per material (draw calls = materials), every object named pit_wvs_<material> so the engine's ground
stencil (ctx.pits, the plan polygon) never cuts it. Every mesh has a UVMap in metres; the brick pavers' UVs run along
each walk (plan.py brick_uv) and are scaled here to the texture tile. The only texture is generated here
(tex/wvs_brick_paver.png): a procedural running bond of 4 x 8 in (0.1 x 0.2 m) clay pavers, face colour #96594b (the
median of sunlit paver pixels in the Commons reference photos of the West Village walks, sampled as numbers) with a
per-brick tone jitter, sand joints #8f8a82."""
import bpy, bmesh, os, sys, json, math
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.normpath(os.path.join(HERE, '..', '..', '..'))
ARGV = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
POS = [a for a in ARGV if not a.startswith('--')]
OPT = dict(a.split('=', 1) for a in ARGV if a.startswith('--') and '=' in a)
OUTBLEND = os.path.abspath(POS[0]) if POS else os.path.join(ROOT, 'assets', 'blender', 'westvillage', 'site-west-village-south.blend')
GEOF = OPT.get('--geo')
if not GEOF or not os.path.exists(GEOF):
    raise SystemExit('geo file missing: run plan.py --geo=<path> first and pass --geo=<path>')
GEO = json.load(open(GEOF))
TEX = os.path.join(HERE, 'tex')
BRICK_TILE = 0.8            # m: the texture holds 4 pavers along x 8 courses

# ------------------------------------------------------------------ procedural brick paver texture
def brick_png(path, face='#96594b', joint='#8f8a82', seed=7):
    W = H = 512
    px_m = W / BRICK_TILE                        # 640 px per m
    bl, bh, jw = int(round(0.2 * px_m)), int(round(0.1 * px_m)), 2   # 128 x 64 px pavers, 2 px (3 mm) sand joints
    rs = np.random.default_rng(seed)
    hexrgb = lambda h: np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], float) / 255.0
    F, Jc = hexrgb(face), hexrgb(joint)
    img = np.zeros((H, W, 3)); img[:] = Jc
    img += (rs.random((H, W, 1)) - 0.5) * 0.04                         # sand grain
    for r in range(H // bh):
        off = (bl // 2) * (r % 2)
        for c in range(-1, W // bl + 1):
            x0 = c * bl + off
            t = 0.90 + 0.20 * rs.random()                               # tone
            hue = np.array([1.0 + 0.04 * (rs.random() - 0.5), 1.0, 1.0 - 0.05 * (rs.random() - 0.5)])
            col = np.clip(F * t * hue, 0, 1)
            ys, ye = r * bh + jw // 2, (r + 1) * bh - (jw - jw // 2)
            for xa in (x0, x0 + W):                                     # wrap across the tile edge
                xs, xe = max(0, xa + jw // 2), min(W, xa + bl - (jw - jw // 2))
                if xe <= xs: continue
                blk = np.tile(col, (ye - ys, xe - xs, 1))
                blk += (rs.random((ye - ys, xe - xs, 1)) - 0.5) * 0.05  # face speckle
                blk[0, :] *= 0.9; blk[-1, :] *= 0.86; blk[:, 0] *= 0.9; blk[:, -1] *= 0.86   # worn arrises
                img[ys:ye, xs:xe] = blk
    img = np.clip(img, 0, 1)
    im = bpy.data.images.new('wvs_brick_paver', W, H, alpha=False)
    # the PNG holds sRGB values; Blender's pixel buffer for a byte image is the stored (sRGB) value
    px = np.concatenate([img[::-1], np.ones((H, W, 1))], axis=2).astype(np.float32).ravel()
    im.pixels.foreach_set(px)
    im.filepath_raw = path; im.file_format = 'PNG'; im.save()
    return path

def material(name, color, rough=0.8, metal=0.0, image=None):
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes.get('Principled BSDF')
    c = tuple(int(color[i:i + 2], 16) / 255.0 for i in (1, 3, 5))
    b.inputs['Base Color'].default_value = (c[0] ** 2.2, c[1] ** 2.2, c[2] ** 2.2, 1)
    b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    if image:
        img = bpy.data.images.load(image); img.pack()
        t = m.node_tree.nodes.new('ShaderNodeTexImage'); t.image = img
        m.node_tree.links.new(t.outputs['Color'], b.inputs['Base Color'])
    return m

# ------------------------------------------------------------------ write the .blend
bpy.ops.wm.read_factory_settings(use_empty=True)
os.makedirs(TEX, exist_ok=True)
brick_path = brick_png(os.path.join(TEX, 'wvs_brick_paver.png'))
MATS = {}
# material custom properties go out as glTF extras (material.userData in the game): surf = 'lawn' puts the turf under
# the season scanner's grass tint (src/world/lib/seasonal.js: the winter lawn turns straw-olive like the ground's grass)
SURF = {'lawn': 'lawn'}
for key, d in GEO['mats'].items():
    MATS[key] = material(d['name'], d['color'], d.get('rough', 0.85), 0.0, image=brick_path if d.get('tex') == 'brick' else None)
    if key in SURF: MATS[key]['surf'] = SURF[key]
col = bpy.data.collections.new('site-west-village-south'); bpy.context.scene.collection.children.link(col)
tot = 0
for key, m in GEO['meshes'].items():
    if not m['f']: continue
    V = np.array(m['v'], float).reshape(-1, 3)
    Fi = np.array(m['f'], int).reshape(-1, 3)
    UV = np.array(m['uv'], float).reshape(-1, 2)
    if GEO['mats'][key].get('tex') == 'brick': UV = UV / BRICK_TILE
    me = bpy.data.meshes.new('pit_wvs_' + key)
    me.from_pydata([(p[0], -p[2], p[1]) for p in V], [], [tuple(f) for f in Fi])
    uvl = me.uv_layers.new(name='UVMap')
    # one vertex per triangle corner (plan.py writes unshared corners): loop order = face vertex order
    loops = np.array([li for poly in me.polygons for li in poly.loop_indices])
    vidx = np.array([me.loops[li].vertex_index for li in loops])
    uvl.data.foreach_set('uv', UV[vidx].astype(np.float32).ravel())
    me.validate(); me.update()
    # weld the unshared corners (UVs stay per corner), smooth shading with sharp edges over 35 deg (curb arrises,
    # pit walls, planter boxes stay crisp; the lawn mounds and shrub masses shade smoothly)
    bm = bmesh.new(); bm.from_mesh(me)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=0.002)
    bm.to_mesh(me); bm.free()
    me.shade_smooth(); me.set_sharp_from_angle(angle=math.radians(35))
    me.materials.append(MATS[key])
    ob = bpy.data.objects.new('pit_wvs_' + key, me); col.objects.link(ob)
    nt = len(me.polygons); tot += nt
    print('  pit_wvs_%-10s %6d tris  %s' % (key, nt, GEO['mats'][key]['name']))
os.makedirs(os.path.dirname(OUTBLEND), exist_ok=True)
bpy.ops.wm.save_as_mainfile(filepath=OUTBLEND)
print('SAVED', OUTBLEND, 'objects', len(col.objects), 'tris', tot)
