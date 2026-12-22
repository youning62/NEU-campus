"""Ell Hall interior generator (owner: Ell Hall lead).
Run (always through the shared Blender lock):
  flock /tmp/neu-blender.lock python3 -I assets/blender/interiors/ell-hall.py                 full build + shared export
  flock /tmp/neu-blender.lock python3 -I assets/blender/interiors/ell-hall.py --out=.agent/ell-hall-<zone> lobby tunnel
                                                                                  partial build -> scratch dir only
  flock /tmp/neu-blender.lock python3 -I assets/blender/interiors/ell-hall.py --selftest     frames + every zone builds, no export
Builds every zone in assets/blender/interiors/ell-hall/zone_*.py (ZONES), exports assets/blender/interiors/ell-hall.blend +
assets/glb/interiors/ell-hall.glb and regenerates src/world/interiors/_glb/ell-hall.glb.js. A partial zone list without
--out= is refused (the committed GLB must always be a full build). r3 (2026-12-22): + tunnel, ground, stairs zones
(research/interiors/ell-hall/r3-brief.md); the lobby rework stays in zone_lobby.py.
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

def load(name):
    spec = importlib.util.spec_from_file_location(f'zone_{name}', HERE / f'zone_{name}.py')
    m = importlib.util.module_from_spec(spec); spec.loader.exec_module(m); return m

def stats():
    import bpy
    tris = 0
    for o in bpy.data.objects:
        if o.type == 'MESH' and not o.name.startswith(('COL_', 'WALK_', 'STAIR_')):
            tris += sum(len(p.vertices) - 2 for p in o.data.polygons)
    used = {s.material.name for o in bpy.data.objects if o.type == 'MESH' for s in o.material_slots if s.material}
    return tris, used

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
        n0 = len(bpy.data.objects)
        try:
            load(z).build(bk, G, M)
            print(f'[selftest] OK   zone {z}: {len(bpy.data.objects) - n0} objects')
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
        n0 = len(bpy.data.objects)
        load(z).build(bk, G, M)
        print(f'[ell-hall] zone {z}: {len(bpy.data.objects) - n0} objects')
    tris, used = stats()
    print(f'[ell-hall] visible tris {tris}, materials used {len(used)}')
    if out:
        p = pathlib.Path(out); p.mkdir(parents=True, exist_ok=True)
        bpy.ops.wm.save_as_mainfile(filepath=str(p / 'ell-hall.blend'))
        glb = p / 'ell-hall.glb'
        bpy.ops.export_scene.gltf(filepath=str(glb), export_format='GLB', export_yup=True, export_apply=True, export_extras=False)
        print('[ell-hall] scratch glb', glb, glb.stat().st_size // 1024, 'KiB')
        return
    bk.export('ell-hall', str(ROOT))
    subprocess.run([sys.executable, '-I', str(ROOT / 'research/interiors/tools/glb2js.py'), 'ell-hall'], check=True)
    size = (ROOT / 'assets/glb/interiors/ell-hall.glb').stat().st_size
    print('[ell-hall] glb', size // 1024, 'KiB', '(OVER the 3 MB budget!)' if size > GLB_BUDGET else '')

if __name__ == '__main__':
    main(sys.argv[1:])
