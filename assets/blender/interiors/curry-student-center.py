"""Curry Student Center interior generator (r5: 1st floor only, rebuilt from the PCA ground-floor plan). Run:  python3 -I assets/blender/interiors/curry-student-center.py [zone ...]

Imports georef (plan -> world), materials (palette) and every zone module in ZONES, calls zone.build(bk, G, M),
then exports assets/blender/interiors/curry-student-center.blend + assets/glb/interiors/curry-student-center.glb and
embeds it with research/interiors/tools/glb2js.py.  Pass zone names to build only those (for quick tests):
  python3 -I assets/blender/interiors/curry-student-center.py shell foodcourt
Pass --out=<dir> to export the GLB/.blend into a scratch dir instead (zone specialists testing alone; no glb2js run).

Zone contract: assets/blender/interiors/curry-student-center/zone_<name>.py exposes build(bk, G, M); every object name
starts with the zone prefix (after COL_/WALK_/STAIR_ if it is a helper), e.g. 'FC_counter_3', 'COL_FC_counter_3'.

r6.8 datum (r6.8-brief §2 / §4 C1): the zone files build at MODEL-LOCAL heights (L1 0.15, RIM 0.75, WA_RIM 0.45, CEIL 3.9).
After the build every object, helpers included (and the L2 stubs: the whole GLB shifts), is translated by DY, so
world y = local y + DY. r7.0 (r7.0-brief §2): DY -1.00, world L1 = -0.85 (= NU tunnel = Ell Ground = main's sunken landing). The .blend and the GLB are
both in world heights; tools (walktest_r5.py) read DY from this file.
"""
import importlib, pathlib, subprocess, sys, time

ROOT = pathlib.Path(__file__).resolve().parents[3]
HERE = ROOT / 'assets/blender/interiors/curry-student-center'
sys.path[:0] = [str(HERE), str(ROOT / 'research/interiors/tools')]
SLUG = 'curry-student-center'
DY = -1.00   # src: r7.0-brief §2 / §3 C1 (world L1 -0.85 = NU tunnel = Ell Ground = main's sunken landing; r6.8-r6.9: -2.29)
ZONES = ['l1']   # r5: one module, the user's 1st floor only (zone_l1.py, from the PCA plan); r1-r4 zones retired (git history)

import bpy, bkit, georef as G, materials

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
FAILED = []

def compact():
    """GLB size budget (< 3 MB): ~1900 nodes cost ~1 MB of glTF JSON alone. The runtime (src/world/interiors/glb.js)
    merges visible meshes per material and reads helpers only through their geometry bbox x matrixWorld, so:
    (1) every visible single-user object is baked (modifiers, transform) and joined into ONE multi-material mesh
    'CSC_visual' (linked duplicates stay separate nodes sharing one mesh: cheaper than baking them);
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
        n = bpy.data.objects.new('CSC_part', me); bpy.context.collection.objects.link(n); baked.append(n)
    for o in vis: bpy.data.objects.remove(o, do_unlink=True)
    if baked:
        bpy.ops.object.select_all(action='DESELECT')
        for n in baked: n.select_set(True)
        bpy.context.view_layer.objects.active = baked[0]
        bpy.ops.object.join()
        j = bpy.context.view_layer.objects.active; j.name = j.data.name = 'CSC_visual'
    cube = bpy.data.meshes.new('CSC_unit_cube')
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
    bkit.reset(); G.bind(bkit)
    M = materials.build_materials(bkit)
    for z in want:
        if not (HERE / f'zone_{z}.py').exists():
            print(f'[skip] zone_{z}.py missing'); continue
        t = time.time()
        before = len(bpy.data.objects)
        try:   # r4: one zone mid-rework must not block the others' shared builds; the error is printed and counted
            mod = importlib.import_module(f'zone_{z}')
            mod.build(bkit, G, M)
        except Exception:
            import traceback; traceback.print_exc(); FAILED.append(z)
            print(f'[zone {z}] FAILED (see traceback above); continuing without it')
            continue
        print(f'[zone {z}] {len(bpy.data.objects) - before} objects, {time.time() - t:.1f}s')
    # r6.8 C1: sink the whole build by DY (top-level objects only; children follow their parents)
    for o in bpy.data.objects:
        if o.parent is None: o.location.z += DY
    print(f'[datum] translated by DY {DY} (world L1 {0.15 + DY:.2f})')
    # helpers must not carry materials into the GLB (they are removed at runtime anyway, keep them light)
    for o in bpy.data.objects:
        if o.type == 'MESH' and o.name.startswith(('COL_', 'WALK_', 'STAIR_')):
            o.data.materials.clear()
    tris, mats, n = stats()
    print(f'[stats] visible tris {tris}, materials {len(mats)}, helpers {n}')
    if FAILED: print(f'[WARN] zones FAILED: {FAILED} (the export below lacks them)')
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
    if FAILED and '--allow-failed' not in argv:
        print('[STOP] not embedding (glb2js) because zones failed; pass --allow-failed to embed anyway'); return
    subprocess.run([sys.executable, '-I', str(ROOT / 'research/interiors/tools/glb2js.py'), SLUG], check=True)

if __name__ == '__main__':
    main(sys.argv[1:])
