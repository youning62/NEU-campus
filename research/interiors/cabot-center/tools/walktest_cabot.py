"""r5/r6 walk test (Curry L1 from the PCA plan): replicates src/core/engine.js (walkable.heightAt, colliders.resolve) and
src/core/player.js (walk update) over the helper objects of an exported .blend.  Usage:
  python3 -I walktest.py <blend> <repo>"""
import sys, math, json
import bpy
blend, repo = sys.argv[1], sys.argv[2]
sys.path.insert(0, repo + '/assets/blender/interiors/cabot-center')
bpy.ops.wm.open_mainfile(filepath=blend)
import georef as G

surfaces, segs = [], []
for o in bpy.data.objects:
    if o.type != 'MESH': continue
    n = o.name
    if not n.startswith(('COL_', 'WALK_', 'STAIR_')): continue
    import os
    if any(n.startswith(x) for x in os.environ.get('VC_IGNORE', '').split(',') if x): continue
    vs = [v.co for v in o.data.vertices]
    lx = [v.x for v in vs]; ly = [v.y for v in vs]; lz = [v.z for v in vs]
    mw = o.matrix_world
    import mathutils
    cl = mathutils.Vector(((min(lx) + max(lx)) / 2, (min(ly) + max(ly)) / 2, (min(lz) + max(lz)) / 2))
    cw = mw @ cl
    cx, cz = cw.x, -cw.y
    ax = mw.to_3x3() @ mathutils.Vector((1, 0, 0))
    rot = math.atan2(-(-ax.y), ax.x)
    sc = mw.to_scale()
    w, d = (max(lx) - min(lx)) * sc.x, (max(ly) - min(ly)) * sc.y
    ysw = [(mw @ mathutils.Vector((x, y, z))).z for x in (min(lx), max(lx)) for y in (min(ly), max(ly)) for z in (min(lz), max(lz))]
    y0, y1 = min(ysw), max(ysw)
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

def pip(x, z, poly):
    ins = False; n = len(poly)
    for i in range(n):
        (a, b), (c_, d_) = poly[i], poly[(i + 1) % n]
        if (b > z) != (d_ > z) and x < a + (z - b) * (c_ - a) / (d_ - b): ins = not ins
    return ins

def heightAt(x, z, maxY=1e9):
    best = 0.0
    for poly, f, n in surfaces:
        if not pip(x, z, poly): continue
        y = f(x, z)
        if y <= maxY and y > best: best = y
    return best

def resolve(p, R=0.35, h=1.8):
    for it in range(3):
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

def walk(start_uv, path_uv, speed=4.2, y=None, tmax=20):
    """walk through plan waypoints; returns list of (u, v, y, onGround)"""
    x, z = G.W(*start_uv); p = [x, heightAt(x, z) if y is None else y, z]; vel = [0, 0, 0]
    trace = []; dt = 1 / 60; t = 0
    for wu, wv in path_uv:
        tx, tz = G.W(wu, wv)
        while t < tmax:
            dx, dz = tx - p[0], tz - p[2]; dist = math.hypot(dx, dz)
            if dist < 0.08: break
            wx, wz = dx / dist, dz / dist
            k = 1 - math.exp(-dt * 12)
            vel[0] += (wx * speed - vel[0]) * k; vel[2] += (wz * speed - vel[2]) * k
            vel[1] -= 14 * dt
            p[0] += vel[0] * dt; p[2] += vel[2] * dt; p[1] += vel[1] * dt
            fl = heightAt(p[0], p[2], p[1] + 0.55)
            og = False
            if p[1] <= fl: p[1] = fl; vel[1] = 0; og = True
            elif p[1] - fl < 0.25 and vel[1] <= 0: p[1] = fl; vel[1] = 0; og = True
            resolve(p)
            u, v = G.UV(p[0], p[2]); trace.append((u, v, p[1], og)); t += dt
    return trace, t

out = {}

def report(name, tr, t, want_end, lo=None, hi=None):
    u, v, y, _ = tr[-1]
    air = max((i for i in range(1)), default=0)
    ymin = min(q[2] for q in tr); ymax = max(q[2] for q in tr)
    # biggest single-frame vertical drop (fall) and longest airborne run
    drops = max((tr[i][2] - tr[i + 1][2] for i in range(len(tr) - 1)), default=0)
    run = best = 0
    for q in tr:
        run = run + 1 if not q[3] else 0; best = max(best, run)
    ok = abs(y - want_end) <= 0.02 and best < 6 and t < 19.9
    print(f'{name:38s} end ({u:6.2f},{v:6.2f}) y {y:5.2f} want {want_end:4.2f}  y[{ymin:4.2f},{ymax:4.2f}] max frame drop {drops:4.2f} air frames {best:2d} t {t:4.1f}s  {"OK" if ok else "FAIL"}')
    out[name] = ok

def route(name, pts, y0, want):
    tr, t = walk(pts[0], pts[1:], speed=4.2, y=y0); return report(name, tr, t, want)
import math as _m
def arc(a0, a1, n=8, r=65, c=(1113, 389)):
    import json
    J = json.loads(open(repo + '/research/interiors/curry-student-center/plan_l1_r5.json').read())
    A = complex(*J['transform']['a']); B = complex(*J['transform']['b'])
    out = []
    for k in range(n + 1):
        t = _m.radians(a0 + (a1 - a0) * k / n); x, y = c[0] + r * _m.cos(t), c[1] + r * _m.sin(t)
        q = A * (x - 1j * y) + B; out.append((q.real, q.imag))
    return out

CAGE, L1 = 0.15, 0.79
# annex (door 'in' point of quad_main: plan (-2.865, 41.834))
route('quad door in -> annex west end', [(-2.865, 41.834), (-10.0, 46.0), (-17.5, 52.3)], L1, L1)
route('annex: along the Cage wall', [(-1.0, 41.2), (-1.0, 52.3)], L1, L1)
route('annex: corner sweep', [(-17.6, 41.1), (-17.6, 52.4), (-0.9, 52.4), (-0.9, 41.1), (-17.6, 41.1)], L1, L1)
# Cage floor: perimeter + diagonals (between columns / nets)
route('Cage: Huntington side (v 3)', [(1.2, 3.0), (56.5, 3.0)], CAGE, CAGE)
route('Cage: NE side (u 2)', [(2.0, 1.2), (2.0, 50.8)], CAGE, CAGE)
route('Cage: SE lanes (lane 2, round the L-screen)', [(1.5, 50.3), (39.5, 49.6), (40.5, 47.6), (42.5, 47.6), (43.5, 49.6), (56.5, 49.4)], CAGE, CAGE)
route('Cage: diagonal over the turf', [(3.0, 3.0), (39.0, 41.0)], CAGE, CAGE)
route('Cage: Forsyth side (u 55.5)', [(55.5, 1.2), (55.5, 49.0)], CAGE, CAGE)
route('Cage: inside the batting tunnel', [(37.5, 46.8), (17.5, 46.8)], CAGE, CAGE)
route('Cage: SE corner pocket (u 57, v 50)', [(50.0, 46.0), (56.9, 49.8)], CAGE, CAGE)
def guard(name, a, b, y, cond):
    tr, t = walk(a, [b], y=y, tmax=4); u, v, yy, _ = tr[-1]
    ok = cond(u, v, yy); print(f'{name:38s} end ({u:6.2f},{v:6.2f}) y {yy:4.2f} {"blocked OK" if ok else "ESCAPED"}'); out[name] = ok
guard('Huntington skin', (20.0, 2.0), (20.0, -3.0), CAGE, lambda u, v, y: v > 0.3)
guard('NE skin (glazing/doors)', (2.0, 17.0), (-3.0, 17.0), CAGE, lambda u, v, y: u > 0.3)
guard('NE skin (annex wall)', (2.0, 46.0), (-3.0, 46.0), CAGE, lambda u, v, y: u > 0.3)
guard('Forsyth skin', (55.0, 20.0), (60.0, 20.0), CAGE, lambda u, v, y: u < 57.45)
guard('SE skin', (30.0, 49.0), (30.0, 55.0), CAGE, lambda u, v, y: v < 51.4)
guard('annex north glass', (-5.0, 42.0), (-5.0, 37.0), L1, lambda u, v, y: v > 40.45)
guard('annex east wall', (-16.0, 46.0), (-22.0, 46.0), L1, lambda u, v, y: u > -18.25)
guard('annex SE wall', (-9.0, 51.0), (-9.0, 56.0), L1, lambda u, v, y: v < 52.98)
guard('annex -> Cage wall (closed, ASK)', (-2.0, 46.0), (3.0, 46.0), L1, lambda u, v, y: u < -0.3)
guard('tunnel side net', (30.0, 46.8), (30.0, 43.0), CAGE, lambda u, v, y: v > 45.0)
guard('lattice column (Huntington u 19.26)', (19.26, 5.0), (19.26, 0.5), CAGE, lambda u, v, y: v > 1.9)
print('SUMMARY', sum(out.values()), '/', len(out), 'passed;', [k for k, v in out.items() if not v])
