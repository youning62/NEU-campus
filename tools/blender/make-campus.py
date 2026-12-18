"""Build assets/blender/campus.blend: links (not copies) every building .blend as a collection instance,
so the whole campus can be viewed/arranged in one file while each building stays in its own source file.
usage: blender -b --python tools/blender/make-campus.py"""
import bpy, glob, os
repo = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
bpy.ops.wm.read_homefile(use_empty=True)
out = os.path.join(repo, "assets", "blender", "campus.blend")
root = bpy.context.scene.collection
for f in sorted(glob.glob(os.path.join(repo, "assets", "blender", "*", "*.blend"))):
    region, slug = f.split(os.sep)[-2], os.path.basename(f)[:-6]
    with bpy.data.libraries.load(f, link=True, relative=True) as (src, dst):
        dst.collections = [c for c in src.collections if c == slug]
    rc = bpy.data.collections.get("region_" + region) or bpy.data.collections.new("region_" + region)
    if rc.name not in root.children: root.children.link(rc)
    for c in dst.collections:
        inst = bpy.data.objects.new(slug, None); inst.instance_type = "COLLECTION"; inst.instance_collection = c
        rc.objects.link(inst)
bpy.context.scene.unit_settings.system = "METRIC"
bpy.ops.wm.save_as_mainfile(filepath=out, relative_remap=True)
print("WROTE", out, len(bpy.data.libraries), "linked buildings")
