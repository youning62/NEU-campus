"""Headless: export a building .blend to the GLB the game loads.
usage: blender -b <in.blend> --python tools/blender/blend2glb.py -- <out.glb>
Exports visible mesh objects with materials, custom properties (extras) and Y-up conversion,
then compresses with gltfpack (meshopt)."""
import bpy, sys, os, subprocess
out = os.path.abspath(sys.argv[sys.argv.index("--") + 1])
os.makedirs(os.path.dirname(out), exist_ok=True)
raw = out[:-4] + ".raw.glb"
bpy.ops.export_scene.gltf(filepath=raw, export_format="GLB", export_extras=True, export_yup=True,
                          export_apply=True, use_visible=True, export_cameras=False, export_lights=False,
                          export_image_format="AUTO")
# meshopt compression (5x smaller; three's GLTFLoader decodes it). Keeps names, materials and extras.
repo = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
gp = os.path.join(repo, "node_modules", ".bin", "gltfpack")
if os.path.exists(gp):
    subprocess.run([gp, "-i", raw, "-o", out, "-cc", "-kn", "-km", "-ke", "-kv"], check=True)
    os.remove(raw)
else:
    print("gltfpack missing (npm ci): writing uncompressed"); os.replace(raw, out)
print("WROTE", out, os.path.getsize(out))
