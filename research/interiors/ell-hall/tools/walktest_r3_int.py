"""Ell Hall r3 integration walk test (I-10 / acceptance 1 + 4 of research/interiors/ell-hall/r3-integration.md).

Run on a full 7-zone scratch build (the un-compacted .blend that ell-hall.py --out=<dir> saves next to the GLB):
  flock /tmp/neu-blender.lock python3 -I research/interiors/ell-hall/tools/walktest_r3_int.py <dir>/ell-hall.blend <repo>

Engine replica (copied from .agent/ell-r3-tg/walktest_tg.py <- research/interiors/curry-student-center/tools/walktest_r5.py):
walkable.heightAt (max surface <= y + 0.55, ground 0), colliders.resolve (R 0.35, body 1.8, skip if below the knee
+0.3 or above the head), player walk update (4.2 m/s, gravity 14, snap down <= 0.25).

Part A = the lead's 24 checks of walktest_tg.py (routes + guards), with the I-9 guards moved to the new elevator group
(fire-door leaf u 39.31-40.31, elevator u 43.10-44.70). Part B = the integration routes: the end-to-end line
Curry portal frame (tunnel start, VP - 0.04; VP = plan.json tunnel_r3.portal_v, 63.05 since r6.7, 68.5 r6.2-r6.6) -> tunnel -> Ell Ground corridor -> Stair 1 -> elevator lobby -> east passage
-> lobby -> west passage -> print gallery -> west stair -> Ground, its reverse, every entrance -> both passages / foyer,
the r2 foyer + corridor routes, and guards on the new walls. Every route also reports the largest free fall (a drop is a
fall > 0.30 m; stairs and ramps snap, so a pass has none) and the lowest height reached on it.
Part C = the I-10 collider check (see check_colliders()).
r6.8 (curry-student-center/r6.8-brief.md §4 E1-E7, notes research/interiors/ell-hall/r6.8-notes.md): tunnel + Ground at
F = plan.json levels.ground (-2.14); heightAt replicates the lane B wrapper src/world/interiors/sunken.js (inside any own
surface: the highest own surface <= maxY, the engine's implicit 0 never wins there); STORE_OPEN absolute 71.90-73.90; Stair 1
rebuilt 12 + 12 (B u 39.50-41.56, "1" door u 40.40-41.30), STAIR 2 scissor 10 + 14 (B -> band A -> half landing -> band B ->
top landing -> walkway -> gallery); + guards for the new stair walls / well.
r7.0 (curry-student-center/r7.0-brief.md §4 E6): F = levels.ground = -0.85; Stair 1 8 + 8 (first riser u 42.68, half landing
0.45; B opening u 40.30-41.56 kept, half wall from 41.56); STAIR 2 one straight flight of 16 along the west face (u 0.60-2.00,
risers v 11.25 -> 7.05) into the gallery, well parapet u 2.00-2.12 over v 7.05-9.01; r6.8 STAIR 2 guards replaced by the
well / red wall / closed band-A guards; Part D regions follow the new STAIR 2 + gallery.
"""
import sys, math
import bpy, mathutils
blend, repo = sys.argv[1], sys.argv[2]
sys.path.insert(0, repo + '/assets/blender/interiors/ell-hall')
bpy.ops.wm.open_mainfile(filepath=blend)
import georef as G
import zone_tunnel as ZT

surfaces, segs, boxes = [], [], []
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
    boxes.append((n, poly, y0, y1))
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
    """engine walkable.heightAt (best starts at 0) wrapped by src/world/interiors/sunken.js sunkenFloors() (r6.8 C0)"""
    best, inside, own = 0.0, False, None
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
    """returns (trace [(x, z, y, on_ground)], time, largest free fall)"""
    x, z = pts[0]; p = [x, y, z]; vel = [0, 0, 0]; tr = []; dt = 1 / 60; t = 0
    fall, top, maxfall = 0.0, None, 0.0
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
            if og:
                if top is not None: maxfall = max(maxfall, top - p[1]); top = None
            elif top is None: top = tr[-1][2] if tr else y
            resolve(p); tr.append((p[0], p[2], p[1], og)); t += dt
    return tr, t, maxfall


C = lambda u, v: G.CW(u, v)                 # Curry plan
E = lambda u, n: G.T(u, ZT.vax(u) + n)      # Ell Ground corridor frame (u, offset n from the OSM axis, + = south)
P = lambda u, v: G.T(u, v)                  # Ell plan
cu = lambda x, z: G.C_inv(x, z)
ep = lambda x, z: G.T_inv(x, z)
out = {}


F = G.level('ground')                       # r7.0: -0.85 (tunnel = Ground = Curry L1; r6.8 -2.14)


def route(name, pts, want=F, y0=F, ymin_ok=None, part='A'):
    tr, t, mf = walk(pts, y0); x, z, y, _ = tr[-1]; tx, tz = pts[-1]
    miss = math.hypot(x - tx, z - tz); ymin = min(q[2] for q in tr)
    lo = (min(want, y0) - 0.02) if ymin_ok is None else ymin_ok
    ok = miss < 0.15 and abs(y - want) < 0.02 and ymin > lo and t < 39.9 and mf <= 0.30
    print(f'{part} {name:64s} miss {miss:5.2f} y {y:5.3f} ymin {ymin:5.3f} fall {mf:4.2f} t {t:5.1f}s {"OK" if ok else "FAIL"}')
    out[part + ' ' + name] = ok
    return tr


def guard(name, a, b, cond, y0=F, part='A'):
    tr, t, mf = walk([a, b], y0, tmax=4); x, z, y, _ = tr[-1]
    ok = cond(x, z) and mf <= 0.30
    print(f'{part} {name:64s} {"blocked OK" if ok else "ESCAPED"} (end y {y:4.2f}, fall {mf:4.2f})'); out[part + ' ' + name] = ok


VP = G.PLAN['tunnel_r3']['portal_v']
L2, LAND = 1.75, 2.585
# ================================================================ Part A: the lead's walktest_tg.py (24 checks)
route('portal (V_P-0.04) -> tunnel -> Ell south face -> junction', [C(4.35, VP - 0.04), C(4.35, 90.0), C(4.35, 105.45), C(4.6, 110.0), E(5.0, 0.0)])
route('junction -> Ground east -> elevator -> Stair 1 foot (r6.8 B opening u 40.30-41.56)', [E(5.0, 0.0), E(20.0, 0.3), E(37.5, 0.0), E(39.0, 0.2), E(43.9, 1.1), E(40.95, -1.0), P(40.95, 12.2)])
route('junction -> west vestibule (fire doors)', [E(5.0, 0.0), E(3.4, -0.2), E(1.2, -0.6)])
route('Ground east end -> back to portal', [E(45.3, 0.0), E(20.0, 0.0), E(5.0, 0.0), C(4.4, 105.0), C(4.4, VP + 0.3)])
S0, S1 = ZT.STORE_OPEN; SM = (S0 + S1) / 2          # r6.8 E4: absolute 71.90-73.90 (was VP + 3.40 .. 5.40)
route('tunnel -> store nook (open entrance) -> back', [C(4.35, S1 - 0.2), C(7.0, SM), C(4.4, SM)])
guard('store glass blocks', C(5.4, 85.0), C(8.0, 85.0), lambda x, z: cu(x, z)[0] < 6.0)
guard('store glass blocks (inside Ell)', C(5.4, 108.0), C(8.0, 108.0), lambda x, z: cu(x, z)[0] < 6.0)
guard('nook backdrop blocks', C(6.6, SM), C(9.5, SM), lambda x, z: cu(x, z)[0] < 7.5)   # r6.8: STORE_OPEN absolute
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
guard('r6.7 nook north side blocks (r6.8: store glass from S1 73.90)', C(5.0, S1 + 0.5), C(7.5, S1 + 0.5), lambda x, z: cu(x, z)[0] < ZT.U_G)
route('r6.7 new segment: portal -> VP + 5.45 (r6.6 VP) -> VP + 8.95 at u 3.6 / 5.0 zigzag -> back', [C(4.35, VP - 0.04), C(3.6, VP + 3.0), C(5.0, VP + 5.45), C(3.6, VP + 8.95), C(4.35, VP + 0.3)])
for uu in (3.4, 4.35, 5.2):
    route(f'r6.6 portal -> through the door line at u {uu} -> v VP+6 -> back', [C(uu, VP - 0.04), C(uu, VP + 6.0), C(uu, VP + 0.3)])
guard('"Ell Hall" exterior door blocks', C(4.0, 95.7), C(0.5, 95.7), lambda x, z: cu(x, z)[0] > 2.7)
guard('EXIT door blocks', C(4.0, 78.15), C(0.5, 78.15), lambda x, z: cu(x, z)[0] > 2.7)
guard('west wall blocks (window)', C(4.0, 90.0), C(0.5, 90.0), lambda x, z: cu(x, z)[0] > 2.7)
guard('end wall blocks (north)', E(5.0, 0.0), E(5.0, -4.0), lambda x, z: ep(x, z)[1] > ZT.vax(5.0) - ZT.GN - 0.01)
guard('lockers block', E(14.0, 0.0), E(14.0, -3.0), lambda x, z: ep(x, z)[1] > ZT.vax(14.0) - ZT.GN + 0.45)
guard('elevator (south wall, I-9 u 43.10-44.70) blocks', E(43.9, 0.0), E(43.9, 3.0), lambda x, z: ep(x, z)[1] < ZT.vax(43.9) + ZT.GN)
guard('south wall closed at the east end', E(44.0, 0.0), E(44.0, 3.0), lambda x, z: ep(x, z)[1] < ZT.vax(44.0) + ZT.GN)
guard('vestibule south side closed', E(1.5, 0.0), E(1.5, 3.0), lambda x, z: ep(x, z)[1] < ZT.vax(1.5) + ZT.GN)
guard('EE door (closed) blocks', E(25.7, 0.0), E(25.7, -3.0), lambda x, z: ep(x, z)[1] > ZT.vax(25.7) - ZT.GN)
guard('copy door (closed) blocks', E(14.5, 0.0), E(14.5, 3.0), lambda x, z: ep(x, z)[1] < ZT.vax(14.5) + ZT.GN)
guard('east end doors block', E(44.5, 0.0), E(48.0, 0.0), lambda x, z: ep(x, z)[0] < ZT.U_END_E)
guard('west fire doors block', E(1.5, -0.6), E(-2.0, -0.6), lambda x, z: ep(x, z)[0] > ZT.U_END_W)
guard('fire-door leaf blocks (side; I-9 leaf u 39.31-40.31)', E(39.8, 0.0), E(39.8, -3.0), lambda x, z: ep(x, z)[1] > ZT.vax(39.8) - ZT.GN + 0.42)
guard('FedEx box blocks (r6.8 u 42.60-43.35)', E(43.0, 0.0), E(43.0, -3.0), lambda x, z: ep(x, z)[1] > ZT.vax(43.0) - ZT.GN + 0.6)
guard('r6.8 Stair 1 white half wall blocks (corridor side, u 44.0)', E(44.0, 0.0), E(44.0, -3.0), lambda x, z: ep(x, z)[1] > ZT.vax(44.0) - ZT.GN)
guard('r6.8 Stair 1 wall behind MEN blocks (u 39.9)', E(39.9, 0.0), E(39.9, -3.0), lambda x, z: ep(x, z)[1] > ZT.vax(39.9) - ZT.GN)
# r7.0 E3: Stair 1 8 + 8 (B u 39.50-42.68, opening 40.30-41.56; lower flight south strip v 11.37-12.70 rising east from u 42.68;
# half landing u 44.64-45.84 at 0.45; upper flight north strip v 9.95-11.25 rising west; "1" landing u 39.50-42.68, door u
# 40.40-41.30); STAIR 2 one straight flight of 16 (u 0.60-2.00, risers v 11.25 -> 7.05) up into the gallery
ST1 = [E(41.0, 0.0), E(40.95, -1.0), P(40.95, 12.0), P(45.2, 12.0), P(45.2, 10.6), P(40.85, 10.6)]
ST2 = [E(5.0, 0.0), E(1.3, 0.0), E(1.3, -1.5), P(1.3, 11.8), P(1.3, 6.4), P(2.9, 6.4), P(2.9, 8.0)]   # r7.0: straight flight
route('[+stairs] Stair 1: corridor -> B -> lower flight -> half landing -> upper flight -> "1" landing 1.75', ST1, want=L2)
route('[+stairs] STAIR 2: junction -> vestibule -> B -> straight flight (16) -> gallery 1.75', ST2, want=L2)
route('[+stairs] Stair 1 back down: "1" landing -> B -> corridor', list(reversed(ST1)), want=F, y0=L2)
route('[+stairs] STAIR 2 back down: gallery -> flight -> B -> vestibule -> junction', list(reversed(ST2)), want=F, y0=L2)
nA = sum(v for k, v in out.items() if k.startswith('A ')); tA = sum(1 for k in out if k.startswith('A '))
print(f'PART A (lead walktest_tg, full 7-zone build): {nA} / {tA}')

# ================================================================ Part B: integration routes
# stair legs as plan waypoints (Ell plan); the Stair 1 path is the one of Part A, the west stair runs straight on u 1.3
ST1_UP = [E(41.0, 0.0), E(40.95, -1.0), P(40.95, 12.0), P(45.2, 12.0), P(45.2, 10.6), P(40.85, 10.6), P(40.85, 9.6), P(40.85, 8.0)]   # r6.8
ST1_DN = list(reversed(ST1_UP))
PASS_E = [P(40.85, 8.0), P(36.0, 8.0), P(29.5, 8.0), P(27.0, 6.6)]
LOBBY_X = [P(27.0, 6.6), P(20.0, 6.6), P(17.0, 7.8)]
PASS_W = [P(17.0, 7.8), P(10.0, 7.8), P(5.4, 7.6), P(4.3, 7.6), P(2.9, 8.0)]           # r7.0: ends on the gallery beside the well
WST_DN = [P(2.9, 8.0), P(2.9, 6.4), P(1.3, 6.4), P(1.3, 11.8), E(1.3, -1.5), E(1.3, 0.0), E(5.0, 0.0)]   # r7.0
TUN_IN = [C(4.35, VP - 0.04), C(4.35, 90.0), C(4.35, 105.45), C(4.6, 110.0), E(5.0, 0.0), E(20.0, 0.0), E(37.5, 0.0), E(41.0, 0.0)]
B = lambda *legs: [p for i, leg in enumerate(legs) for p in (leg if i == 0 else leg[1:])]
LINE = B(TUN_IN, ST1_UP, PASS_E, LOBBY_X, PASS_W, WST_DN)
route('END-TO-END: Curry portal -> tunnel -> Ground -> Stair 1 -> E passage -> lobby -> W passage -> gallery -> W stair -> Ground',
      LINE, want=F, part='B')
route('END-TO-END reverse: Ground -> W stair -> W passage -> lobby -> E passage -> Stair 1 -> Ground -> tunnel -> portal',
      B(list(reversed(WST_DN)), list(reversed(PASS_W)), list(reversed(LOBBY_X)), list(reversed(PASS_E)), ST1_DN,
        [E(41.0, 0.0), E(20.0, 0.0), E(5.0, 0.0), C(4.6, 110.0), C(4.4, 105.0), C(4.4, VP + 0.3)]), want=F, part='B')
for eid, eu in (('N1', 19.37), ('N2', 23.22), ('N3', 27.07)):
    ent = [P(eu, -0.25), P(eu, 1.5), P(eu, 3.0)]
    route(f'entrance {eid} -> lobby -> W passage -> gallery head (1.75)', ent + [P(19.5 if eu < 25 else 25.5, 6.6), P(17.0, 7.8), P(10.0, 7.8), P(5.4, 7.6), P(3.0, 7.6)],
          want=L2, y0=L2, part='B')
    route(f'entrance {eid} -> lobby -> E passage -> "1" door (1.75)', ent + [P(26.5 if eu < 25 else 27.07, 6.6), P(29.5, 8.0), P(40.85, 8.0), P(40.85, 9.6), P(40.85, 10.4)],
          want=L2, y0=L2, part='B')
route('entrance N3 -> E passage -> Stair 1 down -> Ground -> tunnel -> Curry portal',
      B([P(27.07, -0.25), P(27.07, 3.0), P(27.07, 6.6)], [P(29.5, 8.0), P(40.85, 8.0)], ST1_DN,
        [E(41.0, 0.0), E(20.0, 0.0), E(5.0, 0.0), C(4.6, 110.0), C(4.4, 105.0), C(4.4, VP + 0.3)]), want=F, y0=L2, part='B')
route('entrance N1 -> W passage -> gallery -> W stair down -> Ground -> tunnel -> Curry portal',
      B([P(19.37, -0.25), P(19.37, 3.0), P(18.5, 6.6), P(17.0, 7.8)], PASS_W, WST_DN,
        [E(5.0, 0.0), C(4.6, 110.0), C(4.4, 105.0), C(4.4, VP + 0.3)]), want=F, y0=L2, part='B')
# r2 foyer routes (each entrance -> steps -> landing -> Blackman doors -> foyer) and on into the foyer-level corridors
route('r2: N1 -> steps -> landing -> foyer W', [P(19.37, -0.25), P(19.37, 3.0), P(20.22, 7.5), P(20.22, 9.7), P(20.22, 11.5)], want=LAND, y0=L2, part='B')
route('r2: N2 -> plinth -> steps -> foyer C', [P(23.22, -0.25), P(23.22, 3.0), P(22.4, 4.0), P(22.4, 6.0), P(23.22, 7.5), P(23.22, 9.7), P(23.22, 11.5)], want=LAND, y0=L2, part='B')
route('r2: N3 -> steps -> landing -> foyer E', [P(27.07, -0.25), P(27.07, 3.0), P(26.22, 7.5), P(26.22, 9.7), P(26.22, 11.5)], want=LAND, y0=L2, part='B')
route('r2: foyer -> corridor W (foyer level 2.585) -> Wend doors', [P(23.22, 11.5), P(12.0, 14.3), P(5.0, 14.3)], want=LAND, y0=LAND, part='B')
route('r2: foyer -> corridor E (foyer level 2.585) -> Eend doors', [P(23.22, 11.5), P(34.0, 14.3), P(41.5, 14.3)], want=LAND, y0=LAND, part='B')
route('step end: passage -> along the east step end -> back to the lobby', [P(28.4, 8.0), P(28.4, 9.6), P(28.4, 7.2), P(25.0, 6.6)], want=1.76, y0=L2, ymin_ok=1.70, part='B')
# guards on the new walls (all at the 1.75 level)
gB = lambda nm, a, b, cond, y0=L2: guard(nm, a, b, cond, y0=y0, part='B')
gB('W passage north wall blocks', P(10.0, 8.0), P(10.0, 4.0), lambda x, z: ep(x, z)[1] > 6.15 + 0.3)
gB('W passage south wall blocks (foyer / void)', P(8.0, 8.0), P(8.0, 12.0), lambda x, z: ep(x, z)[1] < 10.0 - 0.3)
gB('W passage end stub blocks (stair void)', P(6.0, 9.6), P(3.0, 9.6), lambda x, z: ep(x, z)[0] > 4.80 + 0.3)
gB('gallery east wall blocks north of its doors', P(6.0, 6.5), P(3.0, 6.5), lambda x, z: ep(x, z)[0] > 4.80 + 0.3)
gB('E passage north wall blocks', P(36.0, 8.0), P(36.0, 4.0), lambda x, z: ep(x, z)[1] > 6.15 + 0.3)
gB('E passage south wall blocks (foyer)', P(33.0, 8.0), P(33.0, 12.0), lambda x, z: ep(x, z)[1] < 10.0 - 0.3)
gB('elevator lobby end wall blocks', P(44.5, 8.0), P(48.0, 8.0), lambda x, z: ep(x, z)[0] < 45.84 - 0.3)
gB('elevator lobby south wall (Stair 1 hall) blocks east of the "1" door', P(45.0, 8.0), P(45.0, 11.0), lambda x, z: ep(x, z)[1] < 9.75 - 0.3)
gB('r6.8 elevator lobby south wall blocks west of the "1" door (u 39.8)', P(39.8, 8.0), P(39.8, 11.0), lambda x, z: ep(x, z)[1] < 9.75 - 0.3)
gB('r6.8 E passage end at the jog blocks (u 39.0, v 10.0 face)', P(39.0, 8.0), P(39.0, 11.0), lambda x, z: ep(x, z)[1] < 10.0 - 0.3)
gB('r6.8 Stair 1 "1" landing: spine holds a landing walker (no drop to B)', P(40.2, 10.6), P(40.2, 12.4), lambda x, z: ep(x, z)[1] < 11.25 - 0.3)
import zone_stairs as ZS                     # r7.0 STAIR 2 constants (W_PAR, W_RED)
gB('r7.0 STAIR 2 gallery: well parapet holds a gallery walker (no drop onto the flight)', P(3.0, 8.2), P(0.9, 8.2),
   lambda x, z: ep(x, z)[0] > ZS.W_PAR[1] + 0.25)
gB('r7.0 STAIR 2 gallery: well parapet holds (v 7.3)', P(3.0, 7.3), P(0.9, 7.3), lambda x, z: ep(x, z)[0] > ZS.W_PAR[1] + 0.25)
gB('r7.0 STAIR 2 B landing: red east wall blocks', P(1.3, 11.8), P(4.0, 11.8), lambda x, z: ep(x, z)[0] < ZS.W_RED[0] - 0.25, y0=F)
gB('r7.0 STAIR 2 flight: red east wall blocks (v 10.0)', P(1.3, 10.0), P(4.0, 10.0), lambda x, z: ep(x, z)[0] < ZS.W_RED[0] - 0.25,
   y0=F + 5 * (L2 - F) / 16)
gB('r7.0 STAIR 2: the r6.8 band-A opening is closed (vestibule north wall u 2.7)', E(2.7, 0.0), E(2.7, -3.0),
   lambda x, z: ep(x, z)[1] > ZT.vax(2.7) - ZT.GN, y0=F)
gB('r7.0 Stair 1 half wall blocks beside the longer B landing (u 42.1)', E(42.1, 0.0), E(42.1, -3.0),
   lambda x, z: ep(x, z)[1] > ZT.vax(42.1) - ZT.GN, y0=F)
gB('lobby west wall blocks north of the opening', P(19.0, 3.0), P(15.0, 3.0), lambda x, z: ep(x, z)[0] > 17.37 + 0.3)
gB('slat wall blocks (east, north of the opening)', P(26.0, 4.0), P(31.0, 4.0), lambda x, z: ep(x, z)[0] < 29.07 - 0.15)
gB('landing end blocks a passage walker (no clipping into the steps)', P(28.6, 9.6), P(25.5, 9.6), lambda x, z: ep(x, z)[0] > 27.71 + 0.3)
gB('landing end holds a landing walker (no drop)', P(26.5, 9.7), P(29.0, 9.7), lambda x, z: ep(x, z)[0] < 27.71 - 0.3, y0=LAND)
gB('W landing end holds a landing walker (no drop)', P(20.0, 9.7), P(17.5, 9.7), lambda x, z: ep(x, z)[0] > 18.73 + 0.3, y0=LAND)
nB = sum(v for k, v in out.items() if k.startswith('B ')); tB = sum(1 for k in out if k.startswith('B '))
print(f'PART B (integration routes + guards): {nB} / {tB}')


# ================================================================ Part C: I-10 collider check
def check_colliders():
    """(1) literal I-10 list: every COL_ box that is not from the tunnel / ground / stairs zones, reaches Ell v > 9.75 and
    starts below y 2.4; (2) the blocking test that I-10 is about: every such upper-zone COL_ box that overlaps, in plan, a
    WALK_/STAIR_ helper of the tunnel / ground / stairs zones AND reaches into the body volume (feet + 0.3 .. feet + 1.8) of a
    walker standing on that helper. (2) must be empty."""
    low = ('COL_TUN', 'COL_GND', 'COL_STR')
    lowh = ('WALK_TUN', 'WALK_GND', 'WALK_STR', 'STAIR_TUN', 'STAIR_GND', 'STAIR_STR')
    up = [(n, poly, y0, y1) for n, poly, y0, y1 in boxes if n.startswith('COL_') and not n.startswith(low)]
    lit = []
    for n, poly, y0, y1 in up:
        vmax = max(ep(x, z)[1] for x, z in poly)
        if vmax > 9.75 and y0 < 2.4: lit.append((n, round(y0, 3), round(vmax, 2)))
    def overlap(pa, pb):
        # separating-axis test for two convex quads
        for poly in (pa, pb):
            for i in range(4):
                (x1, z1), (x2, z2) = poly[i], poly[(i + 1) % 4]; nx, nz = z1 - z2, x2 - x1
                a = [nx * x + nz * z for x, z in pa]; b = [nx * x + nz * z for x, z in pb]
                if max(a) <= min(b) + 1e-6 or max(b) <= min(a) + 1e-6: return False
        return True
    helpers = [(n, poly, y0, y1) for n, poly, y0, y1 in boxes if n.startswith(lowh)]
    hits = []
    for n, poly, y0, y1 in up:
        for hn, hp, hy0, hy1 in helpers:
            if not overlap(poly, hp): continue
            feet_lo = hy0 if hn.startswith('STAIR_') else hy1      # a ramp spans its height range; a slab = its top
            feet_hi = hy1
            if y0 < feet_hi + 1.8 and y1 > feet_lo + 0.3:
                hits.append((n, round(y0, 3), round(y1, 3), hn, round(feet_lo, 3), round(feet_hi, 3)))
    return lit, hits


lit, hits = check_colliders()
print(f'PART C literal list (non tunnel/ground/stairs COL_, Ell v > 9.75, y0 < 2.4): {len(lit)} boxes')
for n, y0, vmax in sorted(lit): print(f'   {n:40s} y0 {y0:5.3f}  v_max {vmax:6.2f}')
strict = [x for x in lit if x[1] < 1.5]
print(f'PART C of those, starting below 1.5 (i.e. at Ground level, the 18/24 failure mode): {len(strict)}')
for x in strict: print('   ', x)
out['C I-10 no upper-zone collider at v > 9.75 starts below 1.5'] = not strict
print(f'PART C blocking overlaps with Ground / tunnel / stair-well walkers: {len(hits)}')
for h in hits: print('   ', h)
out['C I-10 no upper-zone collider in a Ground/tunnel/stair walker volume'] = not hits


# ================================================================ Part D: r6.8 gap scan on the sunken level
def gap_scan(step=0.1):
    """r6.8: on the sunken floor a point outside every own WALK_ / STAIR_ helper gets the engine's y 0 from sunken.js, i.e.
    the player pops up 2.14 m. Every point of the lower-level walk areas (tunnel band, Ground corridor, both stairs + gallery)
    that is not inside a COL_ box must lie inside some helper. Returns the uncovered points (plan coords)."""
    cols = [poly for n, poly, y0, y1 in boxes if n.startswith('COL_')]
    regions = [   # (label, frame fn, a0, a1, b0, b1)
        ('tunnel throat', lambda a, b: C(a, b), 3.15, 5.52, VP, VP + ZT.DOOR_V[1]),
        ('tunnel', lambda a, b: C(a, b), 2.75, 5.95, VP + ZT.DOOR_V[1], ZT.v_north_end(G)),
        ('store nook', lambda a, b: C(a, b), 6.0, ZT.U_BACK - 0.35, S0 + 0.05, S1 - 0.05),   # player radius off the backdrop
        ('Ground corridor + vestibule', lambda a, b: E(a, b), 0.45, 46.0, -1.68, 1.68),
        ('Stair 1 hall', lambda a, b: P(a, b), 39.55, 45.80, 9.70, 12.85),
        ('STAIR 2 (r7.0 straight flight + B landing)', lambda a, b: P(a, b), 0.65, 1.95, 7.1, 12.2),
        ('gallery north of the well', lambda a, b: P(a, b), 0.65, 4.55, 5.0, 7.0),
        ('gallery beside the well', lambda a, b: P(a, b), 2.15, 4.55, 7.0, 8.95),
    ]
    miss = []
    for lab, fr, a0, a1, b0, b1 in regions:
        na, nb = int(round((a1 - a0) / step)), int(round((b1 - b0) / step))
        for i in range(na + 1):
            for k in range(nb + 1):
                a, b = a0 + (a1 - a0) * i / na, b0 + (b1 - b0) * k / nb
                x, z = fr(a, b)
                if any(pip(x, z, poly) for poly, f, n in surfaces): continue
                if any(pip(x, z, poly) for poly in cols): continue
                miss.append((lab, round(a, 2), round(b, 2)))
    return miss


gaps = gap_scan()
print(f'PART D r6.8 gap scan (lower level, 0.1 m grid): {len(gaps)} uncovered walk points')
for gp in gaps[:40]: print('   ', gp)
out['D r6.8 no helper gap on the sunken level'] = not gaps
ok = sum(out.values()); tot = len(out)
print('SUMMARY', ok, '/', tot, 'passed;', [k for k, v in out.items() if not v])
