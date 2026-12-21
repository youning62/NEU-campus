#!/usr/bin/env python3
"""Ruggles Station walk test (OWNED BY THE LEAD; every zone uses it).

It needs no game build, so lane A's solid station boxes (requests #30/#31) cannot get in the way. It reads the WALK_ /
STAIR_ / COL_ helpers of an exported .blend and replays the game's walk physics, after Curry's lead_walktest_r4.py
(src/core/engine.js walkable.heightAt + colliders.resolve; src/core/player.js walk update: radius 0.35, step-up 0.55,
snap-down 0.25).

Height semantics = the game's: engine walkable.heightAt() starts at best = 0, so no surface below 0 counts (lane-A
request #14), PLUS the station's own belowGrade() wrapper (planned for src/world/interiors/ruggles-station.js, same as Snell's):
where the engine finds nothing above 0, the highest of THIS interior's own below-0 surfaces (WALK_/STAIR_ in the .blend)
<= maxY answers. greenline's platforms at -4.45 are therefore NOT walkable unless the .blend carries WALK_ over them (Z3).
Synthetic surroundings (lane A): lane A's bus platforms at G.Y('B') (above 0, engine-visible). `--no-below` replays the
engine without the wrapper.

Usage:
  python3 -I research/interiors/ruggles-station/walktest.py <exported.blend> <routes.json> [--ignore=PFX1,PFX2]

routes.json is a list of records (plan (U, V) waypoints, positions from the briefs / G.node):
  {"name": "...", "y0": 4.6, "want": -4.45, "pts": [[U, V], ...]}                    route: ends at height `want`
  {"name": "...", "y0": 4.6, "guard": [[U, V], [U, V]], "keep": {"v_max": 48.2}}     guard: must stay blocked
Keys of "keep": u_min, u_max, v_min, v_max, y (expected y).
Prints one line per route and a SUMMARY; exit code 1 if any route fails.
"""
import json, math, os, sys
import bpy, mathutils

blend, routes_path = sys.argv[1], sys.argv[2]
ignore = [a.split('=', 1)[1].split(',') for a in sys.argv[3:] if a.startswith('--ignore=')]
ignore = [x for x in (ignore[0] if ignore else []) if x]
WRAP = '--no-below' not in sys.argv
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..'))
sys.path.insert(0, os.path.join(ROOT, 'assets/blender/interiors/ruggles-station'))
bpy.ops.wm.open_mainfile(filepath=blend)
import georef as G

surfaces, segs = [], []
for o in bpy.data.objects:
    if o.type != 'MESH' or not o.name.startswith(('COL_', 'WALK_', 'STAIR_')): continue
    n = o.name
    if any(n.split('_', 1)[1].startswith(p) for p in ignore): continue
    vs = [v.co for v in o.data.vertices]
    if not vs: continue
    lx = [v.x for v in vs]; ly = [v.y for v in vs]; lz = [v.z for v in vs]
    mw = o.matrix_world
    cw = mw @ mathutils.Vector(((min(lx) + max(lx)) / 2, (min(ly) + max(ly)) / 2, (min(lz) + max(lz)) / 2))
    cx, cz = cw.x, -cw.y
    ax = mw.to_3x3() @ mathutils.Vector((1, 0, 0))
    rot = math.atan2(ax.y, ax.x)
    sc = mw.to_scale()
    w, d = (max(lx) - min(lx)) * sc.x, (max(ly) - min(ly)) * sc.y
    ys = [(mw @ mathutils.Vector((x, y, z))).z for x in (min(lx), max(lx)) for y in (min(ly), max(ly)) for z in (min(lz), max(lz))]
    y0, y1 = min(ys), max(ys)
    c, s = math.cos(rot), math.sin(rot)
    poly = [(cx + u * c + v * s, cz - u * s + v * c) for u, v in ((-w / 2, -d / 2), (w / 2, -d / 2), (w / 2, d / 2), (-w / 2, d / 2))]
    if n.startswith('COL_'):
        for i in range(4):
            a, b = poly[i], poly[(i + 1) % 4]
            segs.append((a[0], a[1], b[0], b[1], y0, y1, n))
    elif n.startswith('WALK_'):
        surfaces.append((poly, (lambda yy: (lambda x, z: yy))(y1), n))
    else:
        def mk(cx=cx, cz=cz, c=c, s=s, w=w, y0=y0, y1=y1):
            def f(x, z):
                u = (x - cx) * c - (z - cz) * s
                t = min(1, max(0, u / w + 0.5))
                return y0 + t * (y1 - y0)
            return f
        surfaces.append((poly, mk(), n))

# synthetic surroundings (lane A bus platforms only; greenline's are invisible to the engine, see the docstring)
for p in G.PLAN['platforms']:
    if 'Bus' in (p['name'] or ''):
        surfaces.append(([tuple(q) for q in p['poly']], (lambda yy: (lambda x, z: yy))(G.Y('B')), 'ENV_' + p['name']))

def pip(x, z, poly):
    ins = False; n = len(poly)
    for i in range(n):
        (a, b), (c_, d_) = poly[i], poly[(i + 1) % n]
        if (b > z) != (d_ > z) and x < a + (z - b) * (c_ - a) / (d_ - b): ins = not ins
    return ins

def heightAt(x, z, maxY=1e9):
    best = 0.0; below = None
    for poly, f, n in surfaces:
        if not pip(x, z, poly): continue
        y = f(x, z)
        if y <= maxY and y > best: best = y
        if WRAP and y < 0 and not n.startswith('ENV_') and y <= maxY and (below is None or y > below): below = y
    if best > 0 or below is None: return best
    return below

def resolve(p, R=0.35, h=1.8):
    for _ in range(3):
        moved = False
        for (x1, z1, x2, z2, y0, y1, n) in segs:
            if p[1] + h < y0 or p[1] + 0.3 > y1: continue
            ex, ez = x2 - x1, z2 - z1; L2 = ex * ex + ez * ez or 1e-9
            t = max(0, min(1, ((p[0] - x1) * ex + (p[2] - z1) * ez) / L2))
            qx, qz = x1 + ex * t, z1 + ez * t
            dx, dz = p[0] - qx, p[2] - qz; d2 = dx * dx + dz * dz
            if d2 < R * R:
                d = math.sqrt(d2) or 1e-6; push = R - d
                p[0] += dx / d * push; p[2] += dz / d * push; moved = True
        if not moved: break

def walk(start_uv, path_uv, y, speed=4.2, tmax=40):
    x, z = G.W(*start_uv); p = [x, y, z]; vel = [0, 0, 0]; trace = []; dt = 1 / 60; t = 0
    for wu, wv in path_uv:
        tx, tz = G.W(wu, wv)
        while t < tmax:
            dx, dz = tx - p[0], tz - p[2]; dist = math.hypot(dx, dz)
            if dist < 0.08: break
            wx, wz = dx / dist, dz / dist
            k = 1 - math.exp(-dt * 12)
            vel[0] += (wx * speed - vel[0]) * k; vel[2] += (wz * speed - vel[2]) * k; vel[1] -= 14 * dt
            p[0] += vel[0] * dt; p[2] += vel[2] * dt; p[1] += vel[1] * dt
            fl = heightAt(p[0], p[2], p[1] + 0.55); og = False
            if p[1] <= fl: p[1] = fl; vel[1] = 0; og = True
            elif p[1] - fl < 0.25 and vel[1] <= 0: p[1] = fl; vel[1] = 0; og = True
            resolve(p)
            u, v = G.UV(p[0], p[2]); trace.append((u, v, p[1], og)); t += dt
    return trace, t

out = {}
for r in json.load(open(routes_path)):
    if 'guard' in r:
        a, b = r['guard']; tr, t = walk(a, [b], r['y0'], tmax=4); u, v, y, _ = tr[-1]; k = r.get('keep', {})
        ok = (u >= k.get('u_min', -1e9) and u <= k.get('u_max', 1e9) and v >= k.get('v_min', -1e9) and v <= k.get('v_max', 1e9)
              and abs(y - k.get('y', y)) < 0.05)
        print(f"{r['name']:44s} end ({u:6.2f},{v:6.2f}) y {y:5.2f}  {'blocked OK' if ok else 'ESCAPED'}")
    else:
        tr, t = walk(r['pts'][0], r['pts'][1:], r['y0'], tmax=r.get('tmax', 40)); u, v, y, _ = tr[-1]
        drop = max((tr[i][2] - tr[i + 1][2] for i in range(len(tr) - 1)), default=0)
        run = best = 0
        for q in tr:
            run = run + 1 if not q[3] else 0; best = max(best, run)
        ok = abs(y - r['want']) <= 0.03 and best < 6 and t < r.get('tmax', 40) - 0.1
        print(f"{r['name']:44s} end ({u:6.2f},{v:6.2f}) y {y:5.2f} want {r['want']:5.2f}  max drop {drop:4.2f} air {best:2d} t {t:4.1f}s  {'OK' if ok else 'FAIL'}")
    out[r['name']] = ok
print('SUMMARY', sum(out.values()), '/', len(out), 'passed;', [k for k, v in out.items() if not v])
sys.exit(0 if all(out.values()) else 1)
