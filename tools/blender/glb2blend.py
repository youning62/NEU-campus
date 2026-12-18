"""Headless: convert exported GLB(s) into per-building .blend sources.
usage: blender -b --python tools/blender/glb2blend.py -- <in.glb> <out.blend> [<in2.glb> <out2.blend> ...]
Each .blend gets one collection named after the building; glTF extras (night-glow material
props) become Blender custom properties and survive blend2glb.py. Textures are packed."""
import bpy, sys, os
args = sys.argv[sys.argv.index("--") + 1:]
for src, dst in zip(args[0::2], args[1::2]):
    bpy.ops.wm.read_homefile(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=src)
    slug = os.path.splitext(os.path.basename(src))[0]
    col = bpy.data.collections.new(slug); bpy.context.scene.collection.children.link(col)
    for o in list(bpy.context.scene.collection.objects):
        bpy.context.scene.collection.objects.unlink(o); col.objects.link(o)
    sc = bpy.context.scene
    sc["neu_slug"] = slug; sc["neu_axes"] = "X=east Y=north Z=up, metres, origin 42.3398N 71.0892W"
    sc.unit_settings.system = "METRIC"
    try: bpy.ops.file.pack_all()
    except Exception as e: print("pack", e)
    os.makedirs(os.path.dirname(os.path.abspath(dst)), exist_ok=True)
    bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(dst), compress=True)
    print("WROTE", dst, len(col.objects), "objects")
