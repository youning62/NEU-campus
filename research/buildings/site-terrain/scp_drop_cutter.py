"""Headless Blender (terrain r1): drop the leftover boolean-cutter prism (faces at y = +-1 m along the Curry / Snell /
sculpture-court outline, inside the buildings) from site-core-paths:site-brick-pave. With it the brick hardscape mesh
spans y -1..+1, so the engine never classed it as ground layer (bbox max y < 0.3) and the pit stencils (sunken ring,
court, lane) did not cut it: the hardscape drew over the sunken corridor at y 0.04-0.06.
usage: blender -b assets/blender/core/site-core-paths.blend --python research/buildings/site-terrain/scp_drop_cutter.py"""
import bpy, bmesh
o = bpy.data.objects['site-core-paths:site-brick-pave']
bm = bmesh.new(); bm.from_mesh(o.data)
mw = o.matrix_world
bad = [f for f in bm.faces if any(abs((mw @ v.co).z) > 0.3 for v in f.verts)]
print('drop faces', len(bad), 'of', len(bm.faces))
bmesh.ops.delete(bm, geom=bad, context='FACES')
bm.to_mesh(o.data); bm.free(); o.data.update()
zs = [(mw @ v.co).z for v in o.data.vertices]; print('y range now', min(zs), max(zs))
bpy.ops.wm.save_mainfile()
