"""Ruggles Station interior generator (OWNED BY THE RUGGLES LEAD; only the lead runs the shared export).
Run:  python3 -I assets/blender/interiors/ruggles-station.py [zone ...]

Imports georef (plan -> world), materials (palette) and every zone module in ZONES, calls zone.build(bk, G, M),
then exports assets/blender/interiors/ruggles-station.blend + assets/glb/interiors/ruggles-station.glb and
embeds it with research/interiors/tools/glb2js.py.  Pass zone names to build only those (for quick tests):
  python3 -I assets/blender/interiors/ruggles-station.py shell --out=.agent/ruggles-shell
Pass --out=<dir> to export the GLB/.blend into a scratch dir instead (zone specialists testing alone; no glb2js run).

Zone contract: assets/blender/interiors/ruggles-station/zone_<name>.py exposes build(bk, G, M, K); every object name
starts with the zone prefix (after COL_/WALK_/STAIR_ if it is a helper), e.g. 'SH_wall_3', 'COL_SH_wall_3'.
Zones and prefixes: shell SH_, circulation VC_, below BD_, fitout FX_ (research/interiors/ruggles-station/zone-common.md).
Shared helpers: georef.py (G: plan frame, levels, boxes), kit.py (K: slabs, walls, rails, WALK_ fill), materials.py (M).
Pass --selftest to check the frame orientation only.
"""
import importlib, pathlib, subprocess, sys, time

ROOT = pathlib.Path(__file__).resolve().parents[3]
HERE = ROOT / 'assets/blender/interiors/ruggles-station'
sys.path[:0] = [str(HERE), str(ROOT / 'research/interiors/tools')]
SLUG = 'ruggles-station'
ZONES = ['shell', 'circulation', 'below', 'fitout']   # zone_<name>.py, built in this order

import bpy, bkit, georef as G, materials, kit as K

def stats():
    tris = 0; names = set(); n = {'COL_': 0, 'WALK_': 0, 'STAIR_': 0, 'vis': 0}
    for o in bpy.data.objects:
        if o.type != 'MESH': continue
        k = next((p for p in ('COL_', 'WALK_', 'STAIR_') if o.name.startswith(p)), 'vis'); n[k] += 1
        if k == 'vis':
            tris += sum(len(p.vertices) - 2 for p in o.data.polygons)
            for m in o.data.materials:
                if m: names.add(m.name)
    return tris, sorted(names), n

HELPER = ('COL_', 'WALK_', 'STAIR_')

def compact():
    """GLB size budget (< 3 MB): ~1900 nodes cost ~1 MB of glTF JSON alone. The runtime (src/world/interiors/glb.js)
    merges visible meshes per material and reads helpers only through their geometry bbox x matrixWorld, so:
    (1) every visible single-user object is baked (modifiers, transform) and joined into ONE multi-material mesh
    'RG_visual' (linked duplicates stay separate nodes sharing one mesh: cheaper than baking them);
    (2) every helper keeps its name but gets one shared unit-cube mesh, its bbox folded into the object matrix."""
    from mathutils import Matrix, Vector
    dg = bpy.context.evaluated_depsgraph_get()
    vis = [o for o in bpy.data.objects if o.type in ('MESH', 'CURVE', 'FONT', 'SURFACE', 'META') and not o.name.startswith(HELPER)
           and not (o.type == 'MESH' and o.data.users > 1 and not o.modifiers)]   # linked duplicates stay instanced
    baked = []
    for o in vis:
        me = bpy.data.meshes.new_from_object(o.evaluated_get(dg), preserve_all_data_layers=False, depsgraph=dg)
        if not me.polygons:
            bpy.data.meshes.remove(me); continue
        for i, slot in enumerate(o.material_slots):          # object-linked slots -> mesh slots
            if slot.link == 'OBJECT' and i < len(me.materials): me.materials[i] = slot.material
        me.transform(o.matrix_world)
        n = bpy.data.objects.new('RG_part', me); bpy.context.collection.objects.link(n); baked.append(n)
    for o in vis: bpy.data.objects.remove(o, do_unlink=True)
    if baked:
        bpy.ops.object.select_all(action='DESELECT')
        for n in baked: n.select_set(True)
        bpy.context.view_layer.objects.active = baked[0]
        bpy.ops.object.join()
        j = bpy.context.view_layer.objects.active; j.name = j.data.name = 'RG_visual'
    cube = bpy.data.meshes.new('RG_unit_cube')
    cube.from_pydata([(x, y, z) for x in (-.5, .5) for y in (-.5, .5) for z in (-.5, .5)], [],
                     [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)])
    for o in [o for o in bpy.data.objects if o.type == 'MESH' and o.name.startswith(HELPER)]:
        vs = [v.co for v in o.data.vertices]
        if not vs: continue
        lo = Vector([min(v[i] for v in vs) for i in range(3)]); hi = Vector([max(v[i] for v in vs) for i in range(3)])
        size = [max(hi[i] - lo[i], 1e-3) for i in range(3)]
        mw = o.matrix_world @ Matrix.Translation((lo + hi) / 2) @ Matrix.Diagonal((*size, 1.0))
        o.parent = None; o.data = cube; o.matrix_world = mw
    for me in [m for m in bpy.data.meshes if m.users == 0]: bpy.data.meshes.remove(me)

def main(argv):
    out = next((a.split('=', 1)[1] for a in argv if a.startswith('--out=')), None)
    want = [a for a in argv if not a.startswith('--')] or ZONES
    if not out and set(want) != set(ZONES):
        sys.exit('partial runs must use --out=<scratch dir> (never overwrite the shared GLB with a partial build)')
    bkit.reset(); G.bind(bkit); K.bind(G)
    if '--selftest' in argv:
        sys.exit(0 if K.selftest() else 1)
    M = materials.build_materials(bkit)
    for z in want:
        if not (HERE / f'zone_{z}.py').exists():
            print(f'[skip] zone_{z}.py missing'); continue
        t = time.time()
        mod = importlib.import_module(f'zone_{z}')
        before = len(bpy.data.objects)
        try:
            mod.build(bkit, G, M, K)
        except Exception:
            # a broken zone must not block the other specialists' scratch builds; the shared (no --out) export is strict
            if not out or '--strict' in argv: raise
            import traceback; traceback.print_exc()
            print(f'[zone {z}] FAILED - skipped in this scratch build (fix it; the shared export stops on it)')
            continue
        print(f'[zone {z}] {len(bpy.data.objects) - before} objects, {time.time() - t:.1f}s')
    # helpers must not carry materials into the GLB (they are removed at runtime anyway, keep them light)
    for o in bpy.data.objects:
        if o.type == 'MESH' and o.name.startswith(('COL_', 'WALK_', 'STAIR_')):
            o.data.materials.clear()
    tris, mats, n = stats()
    print(f'[stats] visible tris {tris}, materials {len(mats)}, helpers {n}')
    # the .blend keeps the un-joined objects (names, per-object top-down sections); only the GLB is compacted
    p = pathlib.Path(out) if out else ROOT / 'assets/blender/interiors'
    p.mkdir(parents=True, exist_ok=True)
    bpy.ops.wm.save_as_mainfile(filepath=str(p / f'{SLUG}.blend'))
    compact()
    # no textures in this interior: drop UV maps so the exporter writes no TEXCOORD (budget < 3 MB)
    for me in bpy.data.meshes:
        while me.uv_layers:
            me.uv_layers.remove(me.uv_layers[0])
    glb = (p if out else ROOT / 'assets/glb/interiors') / f'{SLUG}.glb'
    bpy.ops.export_scene.gltf(filepath=str(glb), export_format='GLB', export_yup=True, export_apply=True, export_extras=False)
    if out:
        print('[out]', glb, f'{glb.stat().st_size / 1e6:.2f} MB')
        return
    print('[glb]', glb, f'{glb.stat().st_size / 1e6:.2f} MB')
    subprocess.run([sys.executable, '-I', str(ROOT / 'research/interiors/tools/glb2js.py'), SLUG], check=True)

if __name__ == '__main__':
    main(sys.argv[1:])
