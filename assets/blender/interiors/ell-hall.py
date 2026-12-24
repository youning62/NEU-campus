"""Ell Hall interior generator (owner: Ell Hall lead).
Run (always through the shared Blender lock):
  flock /tmp/neu-blender.lock python3 -I assets/blender/interiors/ell-hall.py                 full build + shared export
  flock /tmp/neu-blender.lock python3 -I assets/blender/interiors/ell-hall.py --out=.agent/ell-hall-<zone> lobby tunnel
                                                                                  partial build -> scratch dir only
  flock /tmp/neu-blender.lock python3 -I assets/blender/interiors/ell-hall.py --selftest     frames + every zone builds, no export
  --no-compact (with --out=): skip compact() for a size comparison
Builds every zone in assets/blender/interiors/ell-hall/zone_*.py (ZONES), exports assets/blender/interiors/ell-hall.blend +
assets/glb/interiors/ell-hall.glb and regenerates src/world/interiors/_glb/ell-hall.glb.js. A partial zone list without
--out= is refused (the committed GLB must always be a full build). r3 (2026-12-22): + tunnel, ground, stairs zones
(research/interiors/ell-hall/r3-brief.md); the lobby rework stays in zone_lobby.py.
r6.8 E1 (research/interiors/curry-student-center/r6.8-brief.md §2 / §4 E1): the tunnel and Ground floors are on the sunken
lower-ground datum plan.json levels.ground = levels.tunnel = -2.14. The `SUNK` zones (tunnel, ground) are still MODELLED at the
model-local floor levels.sunk_local_floor 0.15 (their literal heights are local to it) and every object they create is moved
by levels.ground - sunk_local_floor = -2.29 right after the zone builds, i.e. before compact() / export and before the .blend is
saved (one translate, no parametric YB in those zones). The stairs zone builds directly on YB = levels.ground (not moved).
r7.0 E1 (research/interiors/curry-student-center/r7.0-brief.md §2 / §4 E1): levels.ground = levels.tunnel = -0.85 (main's grade,
= Curry L1), so the translate is levels.ground - sunk_local_floor = -1.00 (was -2.29); nothing else changes here. The SUNK
height assert now also checks the WORLD top against the lobby floor levels.L2 (the zones must stay under it).
"""
import importlib.util, math, pathlib, subprocess, sys

ROOT = pathlib.Path(__file__).resolve().parents[3]
HERE = ROOT / 'assets/blender/interiors/ell-hall'
sys.path[:0] = [str(ROOT / 'research/interiors/tools'), str(HERE)]
import bkit as bk       # noqa: E402
import georef as G      # noqa: E402
import materials        # noqa: E402

ZONES = ['lobby', 'foyer', 'corridors', 'fixtures', 'tunnel', 'ground', 'stairs']   # r3: + tunnel, ground, stairs
GLB_BUDGET = 3_000_000   # bytes, whole building (LEAD_GUIDE)
SUNK = ('tunnel', 'ground')   # src: r6.8-brief §4 E1 -- zones built at levels.sunk_local_floor, then moved to levels.ground
SUNK_MAX_LOCAL = 2.80         # src: r6.8-trial-notes §0 (no tunnel/ground object reaches above 2.80 local: nothing spans
                              # into the upper floors, so the export-time translate is legal); asserted at every build

def load(name):
    spec = importlib.util.spec_from_file_location(f'zone_{name}', HERE / f'zone_{name}.py')
    m = importlib.util.module_from_spec(spec); spec.loader.exec_module(m); return m

def build_zone(z, M):
    """build one zone; a SUNK zone sees levels ground / tunnel = sunk_local_floor while it builds, then all its new objects
    are moved by levels.ground - sunk_local_floor (r6.8 E1). Returns the number of objects created."""
    import bpy
    from mathutils import Matrix
    before = set(bpy.data.objects.keys())
    if z not in SUNK:
        load(z).build(bk, G, M)
        return len(bpy.data.objects) - len(before)
    world = {k: G.LV[k] for k in ('ground', 'tunnel')}
    local = G.LV['sunk_local_floor']
    G.LV.update(ground=local, tunnel=local)
    try:
        load(z).build(bk, G, M)
    finally:
        G.LV.update(world)
    dy = world['ground'] - local
    new = [bpy.data.objects[n] for n in set(bpy.data.objects.keys()) - before]
    span = []
    for o in new:
        if o.type == 'MESH' and o.data.vertices:
            top = max((o.matrix_world @ v.co).z for v in o.data.vertices)
            if top > SUNK_MAX_LOCAL: span.append((o.name, round(top, 3)))
    wtop = max((max((o.matrix_world @ v.co).z for v in o.data.vertices) for o in new if o.type == 'MESH' and o.data.vertices),
               default=local) + dy
    print(f'[ell-hall] r7.0 E1: zone {z} highest object top {wtop:.3f} world (lobby L2 {G.LV["L2"]})')
    if span:
        raise SystemExit(f'[ell-hall] r6.8 E1: {z} objects reach above {SUNK_MAX_LOCAL} local, cannot translate: {span[:8]}')
    newset = set(new)
    for o in new:
        if o.parent in newset: continue
        o.matrix_world = Matrix.Translation((0, 0, dy)) @ o.matrix_world
    print(f'[ell-hall] r6.8 E1: zone {z} built at local floor {local}, {len(new)} objects moved by {dy:+.2f}')
    return len(new)

def stats():
    import bpy
    tris = 0
    for o in bpy.data.objects:
        if o.type == 'MESH' and not o.name.startswith(('COL_', 'WALK_', 'STAIR_')):
            tris += sum(len(p.vertices) - 2 for p in o.data.polygons)
    used = {s.material.name for o in bpy.data.objects if o.type == 'MESH' for s in o.material_slots if s.material}
    return tris, used

HELPER = ('COL_', 'WALK_', 'STAIR_')

def compact():
    """GLB size (r3, ported from assets/blender/interiors/curry-student-center.py compact(), lead-approved): per-object
    nodes cost most of the glTF JSON. The runtime (src/world/interiors/glb.js) merges visible meshes per material and reads
    helpers only through their geometry bbox x matrixWorld, so:
    (1) every visible single-user object is baked (modifiers, transform) and joined into ONE multi-material mesh
    'ELL_visual' (linked duplicates stay separate nodes sharing one mesh);
    (2) every helper keeps its name but gets one shared unit-cube mesh, its bbox folded into the object matrix.
    Run only on the export copy: the .blend is saved before, with the un-joined, named objects."""
    import bpy
    from mathutils import Matrix, Vector
    dg = bpy.context.evaluated_depsgraph_get()
    vis = [o for o in bpy.data.objects if o.type in ('MESH', 'CURVE', 'FONT', 'SURFACE', 'META') and not o.name.startswith(HELPER)
           and not (o.type == 'MESH' and o.data.users > 1 and not o.modifiers)]
    baked = []
    for o in vis:
        me = bpy.data.meshes.new_from_object(o.evaluated_get(dg), preserve_all_data_layers=False, depsgraph=dg)
        if not me.polygons:
            bpy.data.meshes.remove(me); continue
        for i, slot in enumerate(o.material_slots):
            if slot.link == 'OBJECT' and i < len(me.materials): me.materials[i] = slot.material
        me.transform(o.matrix_world)
        n = bpy.data.objects.new('ELL_part', me); bpy.context.collection.objects.link(n); baked.append(n)
    for o in vis: bpy.data.objects.remove(o, do_unlink=True)
    if baked:
        bpy.ops.object.select_all(action='DESELECT')
        for n in baked: n.select_set(True)
        bpy.context.view_layer.objects.active = baked[0]
        bpy.ops.object.join()
        j = bpy.context.view_layer.objects.active; j.name = j.data.name = 'ELL_visual'
    cube = bpy.data.meshes.new('ELL_unit_cube')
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
    for me in bpy.data.meshes:          # flat colours, no textures: drop UV maps so the exporter writes no TEXCOORD
        while me.uv_layers: me.uv_layers.remove(me.uv_layers[0])

def selftest():
    """r3 skeleton check: frames (pure python) + Curry-frame helpers in bpy + every zone module builds. No export."""
    import bpy
    from mathutils import Vector
    ok = True
    for name, good, detail in G.selftest_frames():
        print(f'[selftest] {"OK  " if good else "FAIL"} {name}: {detail}'); ok &= good
    bk.reset(); G.bk = bk
    o = G.cstair('STAIR_T_rise', 3.0, 6.0, 60.0, 63.0, 0.15, 1.75, up='+v')
    mx = o.matrix_world.to_3x3() @ Vector((1, 0, 0)); gx, gz = mx.x, -mx.y; n = math.hypot(gx, gz)
    good = abs(gx / n - G.C_NV[0]) < 1e-3 and abs(gz / n - G.C_NV[1]) < 1e-3
    print(f'[selftest] {"OK  " if good else "FAIL"} cstair +v rises along Curry +v: ({gx / n:.3f}, {gz / n:.3f})'); ok &= good
    o2 = G.cbox('T_box', None, 2.7, 6.0, 0.15, 2.7, 57.4, 60.0)
    uv = [G.C_inv((o2.matrix_world @ v.co).x, -(o2.matrix_world @ v.co).y) for v in o2.data.vertices]
    us, vs = [p[0] for p in uv], [p[1] for p in uv]
    good = abs(min(us) - 2.7) < 1e-3 and abs(max(us) - 6.0) < 1e-3 and abs(min(vs) - 57.4) < 1e-3 and abs(max(vs) - 60.0) < 1e-3
    print(f'[selftest] {"OK  " if good else "FAIL"} cbox extents u {min(us):.3f}..{max(us):.3f} v {min(vs):.3f}..{max(vs):.3f}'); ok &= good
    for ob in (o, o2): bpy.data.objects.remove(ob, do_unlink=True)
    M = materials.palette(bk)
    for z in ZONES:
        try:
            n = build_zone(z, M)
            print(f'[selftest] OK   zone {z}: {n} objects')
        except Exception as e:
            import traceback; traceback.print_exc(); ok = False
            print(f'[selftest] FAIL zone {z}: {e!r}')
    tris, used = stats()
    print(f'[selftest] visible tris {tris}, materials used {len(used)}')
    print('[selftest]', 'OK' if ok else 'FAIL')
    return ok

def main(argv):
    if '--selftest' in argv:
        sys.exit(0 if selftest() else 1)
    out = next((a.split('=', 1)[1] for a in argv if a.startswith('--out=')), None)
    zones = [a for a in argv if not a.startswith('--')] or ZONES
    if not out and set(zones) != set(ZONES):
        sys.exit('partial zone lists must use --out=<scratch dir> (never overwrite the shared GLB with a partial build)')
    bk.reset()
    G.bk = bk
    M = materials.palette(bk)
    import bpy
    for z in zones:
        n = build_zone(z, M)
        print(f'[ell-hall] zone {z}: {n} objects')
    tris, used = stats()
    print(f'[ell-hall] visible tris {tris}, materials used {len(used)}')
    if out:
        p = pathlib.Path(out); p.mkdir(parents=True, exist_ok=True)
        bpy.ops.wm.save_as_mainfile(filepath=str(p / 'ell-hall.blend'))
        if '--no-compact' not in argv: compact()
        glb = p / 'ell-hall.glb'
        bpy.ops.export_scene.gltf(filepath=str(glb), export_format='GLB', export_yup=True, export_apply=True, export_extras=False)
        print('[ell-hall] scratch glb', glb, glb.stat().st_size // 1024, 'KiB')
        return
    # r3: the .blend keeps the un-joined, named objects; only the GLB is compacted (compact(), from Curry)
    bpy.ops.wm.save_as_mainfile(filepath=str(ROOT / 'assets/blender/interiors/ell-hall.blend'))
    compact()
    bpy.ops.export_scene.gltf(filepath=str(ROOT / 'assets/glb/interiors/ell-hall.glb'), export_format='GLB',
                              export_yup=True, export_apply=True, export_extras=False)
    subprocess.run([sys.executable, '-I', str(ROOT / 'research/interiors/tools/glb2js.py'), 'ell-hall'], check=True)
    size = (ROOT / 'assets/glb/interiors/ell-hall.glb').stat().st_size
    print('[ell-hall] glb', size // 1024, 'KiB', '(OVER the 3 MB budget!)' if size > GLB_BUDGET else '')

if __name__ == '__main__':
    main(sys.argv[1:])
