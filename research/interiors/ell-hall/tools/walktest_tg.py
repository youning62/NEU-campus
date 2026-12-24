"""r3 tunnel+ground walk test (lead; committed copy of .agent/ell-r3-tg/walktest_tg.py, r6.2: nook route/guard lines VP-relative; r6.4: nook at STORE_OPEN VP+3.4..5.4, + throat nib / east wall / leaf guards and door-line routes; r6.5: door line VP+2.30..2.45, LEAF_L 1.10, nib u 3.10, + east-wall guard d1..STORE_OPEN; r6.6: door line VP+2.14..2.29, LEAF_L 1.08 at hinges 3.255 / 5.415, east nib u 5.57, door-line routes u 3.4 / 4.35 / 5.2; r6.7: VP 63.05, + asserts that the absolute SV openings stay north of the door frame, west-wall guards / route over the new 5.45 m segment). Engine replica copied from research/interiors/curry-student-center/tools/walktest_r5.py
(walkable.heightAt with ground 0, colliders.resolve R 0.35, player walk update).  python3 -I walktest_tg.py <blend> <repo>
r6.8 (curry-student-center/r6.8-brief.md §4 E1-E7): floor F = plan.json levels.ground (-2.14); heightAt wrapped as
src/world/interiors/sunken.js does (inside an own surface: highest own <= maxY); STORE_OPEN absolute 71.90-73.90; FedEx at
u 42.60-43.35; Stair 1 12 + 12 from the B opening u 40.30-41.56; STAIR 2 10 + 14 scissor U (same routes as walktest_r3_int).
r7.0 (curry-student-center/r7.0-brief.md §4 E6): F = levels.ground = -0.85; Stair 1 8 + 8 (first riser u 42.68), STAIR 2 one
straight flight of 16 (u 0.60-2.00, v 11.25 -> 7.05) into the gallery; same routes as walktest_r3_int."""
import sys, math, os
import bpy, mathutils
blend, repo = sys.argv[1], sys.argv[2]
sys.path.insert(0, repo + '/assets/blender/interiors/ell-hall')
bpy.ops.wm.open_mainfile(filepath=blend)
import georef as G
import zone_tunnel as ZT
surfaces, segs = [], []
for o in bpy.data.objects:
    if o.type != 'MESH' or not o.name.startswith(('COL_', 'WALK_', 'STAIR_')): continue
    n = o.name; vs = [v.co for v in o.data.vertices]
    lx = [v.x for v in vs]; ly = [v.y for v in vs]; lz = [v.z for v in vs]; mw = o.matrix_world
    cl = mathutils.Vector(((min(lx) + max(lx)) / 2, (min(ly) + max(ly)) / 2, (min(lz) + max(lz)) / 2)); cw = mw @ cl
    cx, cz = cw.x, -cw.y; ax = mw.to_3x3() @ mathutils.Vector((1, 0, 0)); rot = math.atan2(ax.y, ax.x); sc = mw.to_scale()
    w, d = (max(lx) - min(lx)) * sc.x, (max(ly) - min(ly)) * sc.y
    ysw = [(mw @ mathutils.Vector((x, y, z))).z for x in (min(lx), max(lx)) for y in (min(ly), max(ly)) for z in (min(lz), max(lz))]
    y0, y1 = min(ysw), max(ysw); c, s = math.cos(rot), math.sin(rot)
    poly = [(cx + u * c + v * s, cz - u * s + v * c) for u, v in ((-w / 2, -d / 2), (w / 2, -d / 2), (w / 2, d / 2), (-w / 2, d / 2))]
    if n.startswith('COL_'):
        for i in range(4): a, b = poly[i], poly[(i + 1) % 4]; segs.append((a[0], a[1], b[0], b[1], y0, y1, n))
    elif n.startswith('WALK_'): surfaces.append((poly, (lambda yy: (lambda x, z: yy))(y1), n))
    else:
        def mk(cx=cx, cz=cz, c=c, s=s, w=w, y0=y0, y1=y1):
            def f(x, z):
                u = (x - cx) * c - (z - cz) * s; t = min(1, max(0, u / w + 0.5)); return y0 + t * (y1 - y0)
            return f
        surfaces.append((poly, mk(), n))
def pip(x, z, poly):
    ins = False; n = len(poly)
    for i in range(n):
        (a, b), (c_, d_) = poly[i], poly[(i + 1) % n]
        if (b > z) != (d_ > z) and x < a + (z - b) * (c_ - a) / (d_ - b): ins = not ins
    return ins
def heightAt(x, z, maxY=1e9):
    best, inside, own = 0.0, False, None          # engine (best from 0) + r6.8 sunken.js wrapper
    for poly, f, n in surfaces:
        if pip(x, z, poly):
            y = f(x, z); inside = True
            if best < y <= maxY: best = y
            if y <= maxY and (own is None or y > own): own = y
    if not inside or own is None: return best
    return best if (best > 0 and best <= maxY and best > own) else own
def resolve(p, R=0.35, h=1.8):
    for it in range(3):
        moved = False
        for (x1, z1, x2, z2, y0, y1, n) in segs:
            if p[1] + h < y0 or p[1] + 0.3 > y1: continue
            ex, ez = x2 - x1, z2 - z1; L2 = ex * ex + ez * ez or 1e-9
            t = max(0, min(1, ((p[0] - x1) * ex + (p[2] - z1) * ez) / L2)); qx, qz = x1 + ex * t, z1 + ez * t
            dx, dz = p[0] - qx, p[2] - qz; d2 = dx * dx + dz * dz
            if d2 < R * R:
                d = math.sqrt(d2) or 1e-6; push = R - d; p[0] += dx / d * push; p[2] += dz / d * push; moved = True
        if not moved: break
def walk(pts, y, tmax=40):
    x, z = pts[0]; p = [x, y, z]; vel = [0, 0, 0]; tr = []; dt = 1 / 60; t = 0
    for tx, tz in pts[1:]:
        while t < tmax:
            dx, dz = tx - p[0], tz - p[2]; dist = math.hypot(dx, dz)
            if dist < 0.08: break
            wx, wz = dx / dist, dz / dist; k = 1 - math.exp(-dt * 12)
            vel[0] += (wx * 4.2 - vel[0]) * k; vel[2] += (wz * 4.2 - vel[2]) * k; vel[1] -= 14 * dt
            p[0] += vel[0] * dt; p[2] += vel[2] * dt; p[1] += vel[1] * dt
            fl = heightAt(p[0], p[2], p[1] + 0.55); og = False
            if p[1] <= fl: p[1] = fl; vel[1] = 0; og = True
            elif p[1] - fl < 0.25 and vel[1] <= 0: p[1] = fl; vel[1] = 0; og = True
            resolve(p); tr.append((p[0], p[2], p[1], og)); t += dt
    return tr, t
C = lambda u, v: G.CW(u, v)
E = lambda u, n: G.T(u, ZT.vax(u) + n)
P = lambda u, v: G.T(u, v)
F = G.level('ground')                                   # r7.0: -0.85 (r6.8 -2.14)
out = {}
def route(name, pts, want=F, y0=F):
    tr, t = walk(pts, y0); x, z, y, _ = tr[-1]; tx, tz = pts[-1]
    miss = math.hypot(x - tx, z - tz); ymin = min(q[2] for q in tr)
    ok = miss < 0.15 and abs(y - want) < 0.02 and ymin > min(want, y0) - 0.02 and t < 39.9
    print(f'{name:52s} end miss {miss:5.2f} m  y {y:4.2f} ymin {ymin:4.2f} t {t:5.1f}s {"OK" if ok else "FAIL"}'); out[name] = ok
def guard(name, a, b, cond, y0=F):
    tr, t = walk([a, b], y0, tmax=4); x, z, y, _ = tr[-1]
    ok = cond(x, z); print(f'{name:52s} {"blocked OK" if ok else "ESCAPED"}'); out[name] = ok
VP = G.PLAN['tunnel_r3']['portal_v']
cu = lambda x, z: G.C_inv(x, z)
route('portal (V_P-0.04) -> tunnel -> Ell south face -> junction', [C(4.35, VP - 0.04), C(4.35, 90.0), C(4.35, 105.45), C(4.6, 110.0), E(5.0, 0.0)])
route('junction -> Ground east -> elevator -> Stair 1 foot', [E(5.0, 0.0), E(20.0, 0.3), E(37.5, 0.0), E(39.0, 0.2), E(43.9, 1.1), E(40.95, -1.0), P(40.95, 12.2)])
route('junction -> west vestibule (fire doors)', [E(5.0, 0.0), E(3.4, -0.2), E(1.2, -0.6)])
route('Ground east end -> back to portal', [E(45.3, 0.0), E(20.0, 0.0), E(5.0, 0.0), C(4.4, 105.0), C(4.4, VP + 0.3)])
S0, S1 = ZT.STORE_OPEN; SM = (S0 + S1) / 2          # r6.8 E4: absolute 71.90-73.90
route('tunnel -> store nook (open entrance) -> back', [C(4.35, S1 - 0.2), C(7.0, SM), C(4.4, SM)])
guard('store glass blocks', C(5.4, 85.0), C(8.0, 85.0), lambda x, z: cu(x, z)[0] < 6.0)
guard('store glass blocks (inside Ell)', C(5.4, 108.0), C(8.0, 108.0), lambda x, z: cu(x, z)[0] < 6.0)
guard('nook backdrop blocks', C(6.6, SM), C(9.5, SM), lambda x, z: cu(x, z)[0] < 7.5)
guard('r6.8 the r6.7 opening (VP + 4.4) is plain east wall now', C(5.0, VP + 4.4), C(7.5, VP + 4.4), lambda x, z: cu(x, z)[0] < ZT.U_G)
# r6.4 E4 (review-r6.3 E4.7): throat nib / east face / held-open leaves + routes through the door line.
# r6.5 (curry-student-center/review-o-r2.md Ell 5): THROAT_W 3.10; the leaf guards sit at D0 - 0.7 (r6.6: VP + 1.44, inside the leaves).
D0 = VP + ZT.DOOR_V[0]; D1 = VP + ZT.DOOR_V[1]
assert VP + 0.2 < D0 - ZT.LEAF_L < D0 - 0.7 < D0, 'leaf guard v must fall on the leaves'
# r6.6 (curry-student-center/review-r6.5.md Ell 4, H5 / H6 / H9): DOOR_V VP + 2.14 .. 2.29, LEAF_L 1.08 (leaves VP + 1.06 ..
# 2.14) hinged at the inner post faces HINGE_W 3.255 / HINGE_E 5.415; east nib u 5.57 (THROAT_E) .. 6.0 from VP to d1.
# The nib guards sit at VP + 0.5 (south of the leaves); the door-line routes run at u 3.4 / 4.35 / 5.2 (5.6 is in the nib).
assert ZT.HINGE_E - 0.05 - (ZT.HINGE_W + 0.04) >= 2.0, 'clear lane between the leaf colliders must be >= 2.0 (review-r6.5 E3)'
guard('r6.6 west nib blocks (throat, u 3.10)', C(3.6, VP + 0.5), C(2.0, VP + 0.5), lambda x, z: cu(x, z)[0] > ZT.THROAT_W)
guard('r6.6 east nib throat_nibE blocks (throat, end u < 5.57)', C(5.0, VP + 0.5), C(7.5, VP + 0.5), lambda x, z: cu(x, z)[0] < ZT.THROAT_E)
guard('r6.6 west leaf blocks a sideways push', C(4.0, D0 - 0.7), C(2.0, D0 - 0.7), lambda x, z: cu(x, z)[0] > ZT.HINGE_W + 0.04)
guard('r6.6 east leaf blocks a sideways push', C(5.0, D0 - 0.7), C(7.5, D0 - 0.7), lambda x, z: cu(x, z)[0] < ZT.HINGE_E - 0.05)
guard('r6.5 east wall blocks between the door line and the store opening (nook_S)', C(5.0, (D1 + S0) / 2),
      C(7.5, (D1 + S0) / 2), lambda x, z: cu(x, z)[0] < ZT.U_G)
# r6.7 (curry-student-center/r6.7-brief.md §4 E1/E3, notes research/interiors/ell-hall/r6.7-tunnel-notes.md): VP 68.5 -> 63.05.
# The SV west-wall openings / radiator 0 / EL panel stay absolute: they must stay clear of the (moved) door frame, and the
# new 5.45 m of tunnel (old VP .. new VP) must be closed on both sides.
OPN = {o['id']: o for o in G.PLAN['tunnel_r3']['openings']}
assert OPN['steel_stair_window']['v'][0] > D1 + 0.3, 'steel-stair window must stay north of the door frame'
assert ZT.RADIATORS[0][0] > D1 + 0.3 and ZT.EL_PANEL[0] > D1 + 0.3, 'radiator 0 / EL panel must stay north of the door frame'
assert min(a for a, b in ZT.EXTRA_WINDOWS) > S1, 'no infill window in the throat / nook'
for vv in (VP + 3.0, VP + 4.5, VP + 5.2):   # the new segment = VP .. VP + 5.45 (r6.7 shift)
    guard(f'r6.7 west wall blocks in the new segment (v {vv:.2f})', C(4.0, vv), C(0.5, vv), lambda x, z: cu(x, z)[0] > ZT.U_W)
guard('r6.7 nook north side blocks (r6.8: store glass from S1)', C(5.0, S1 + 0.5), C(7.5, S1 + 0.5), lambda x, z: cu(x, z)[0] < ZT.U_G)
route('r6.7 new segment: portal -> VP + 5.45 (r6.6 VP) -> VP + 8.95 at u 3.6 / 5.0 zigzag -> back', [C(4.35, VP - 0.04), C(3.6, VP + 3.0), C(5.0, VP + 5.45), C(3.6, VP + 8.95), C(4.35, VP + 0.3)])
for uu in (3.4, 4.35, 5.2):
    route(f'r6.6 portal -> through the door line at u {uu} -> v VP+6 -> back', [C(uu, VP - 0.04), C(uu, VP + 6.0), C(uu, VP + 0.3)])
guard('"Ell Hall" exterior door blocks', C(4.0, 95.7), C(0.5, 95.7), lambda x, z: cu(x, z)[0] > 2.7)
guard('EXIT door blocks', C(4.0, 78.15), C(0.5, 78.15), lambda x, z: cu(x, z)[0] > 2.7)
guard('west wall blocks (window)', C(4.0, 90.0), C(0.5, 90.0), lambda x, z: cu(x, z)[0] > 2.7)
guard('end wall blocks (north)', E(5.0, 0.0), E(5.0, -4.0), lambda x, z: G.T_inv(x, z)[1] > ZT.vax(5.0) - ZT.GN - 0.01)
guard('lockers block', E(14.0, 0.0), E(14.0, -3.0), lambda x, z: G.T_inv(x, z)[1] > ZT.vax(14.0) - ZT.GN + 0.45)
guard('elevator (south wall) blocks', E(40.7, 0.0), E(40.7, 3.0), lambda x, z: G.T_inv(x, z)[1] < ZT.vax(40.7) + ZT.GN)
guard('south wall closed at the east end', E(44.0, 0.0), E(44.0, 3.0), lambda x, z: G.T_inv(x, z)[1] < ZT.vax(44.0) + ZT.GN)
guard('vestibule south side closed', E(1.5, 0.0), E(1.5, 3.0), lambda x, z: G.T_inv(x, z)[1] < ZT.vax(1.5) + ZT.GN)
guard('EE door (closed) blocks', E(25.7, 0.0), E(25.7, -3.0), lambda x, z: G.T_inv(x, z)[1] > ZT.vax(25.7) - ZT.GN)
guard('copy door (closed) blocks', E(14.5, 0.0), E(14.5, 3.0), lambda x, z: G.T_inv(x, z)[1] < ZT.vax(14.5) + ZT.GN)
guard('east end doors block', E(44.5, 0.0), E(48.0, 0.0), lambda x, z: G.T_inv(x, z)[0] < ZT.U_END_E)
guard('west fire doors block', E(1.5, -0.6), E(-2.0, -0.6), lambda x, z: G.T_inv(x, z)[0] > ZT.U_END_W)
guard('fire-door leaf blocks (side)', E(38.6, 0.0), E(38.6, -3.0), lambda x, z: G.T_inv(x, z)[1] > ZT.vax(38.6) - ZT.GN + 0.42)
guard('FedEx box blocks (r6.8 u 42.60-43.35)', E(43.0, 0.0), E(43.0, -3.0), lambda x, z: G.T_inv(x, z)[1] > ZT.vax(43.0) - ZT.GN + 0.6)
if any(n.startswith('WALK_STR') or n.startswith('STAIR_STR') for *_, n in segs) or any(n.startswith(('WALK_STR', 'STAIR_STR')) for _, _, n in surfaces):
    ST1 = [E(41.0, 0.0), E(40.95, -1.0), P(40.95, 12.0), P(45.2, 12.0), P(45.2, 10.6), P(40.85, 10.6)]
    ST2 = [E(5.0, 0.0), E(1.3, 0.0), E(1.3, -1.5), P(1.3, 11.8), P(1.3, 6.4), P(2.9, 6.4), P(2.9, 8.0)]   # r7.0: straight flight
    route('[+stairs] Stair 1: corridor -> B -> lower -> half landing -> upper -> "1" landing 1.75', ST1, want=1.75)
    route('[+stairs] STAIR 2: junction -> vestibule -> B -> straight flight (16) -> gallery 1.75', ST2, want=1.75)
    route('[+stairs] Stair 1 back down -> corridor', list(reversed(ST1)), want=F, y0=1.75)
    route('[+stairs] STAIR 2 back down -> junction', list(reversed(ST2)), want=F, y0=1.75)
print('SUMMARY', sum(out.values()), '/', len(out), 'passed;', [k for k, v in out.items() if not v])
