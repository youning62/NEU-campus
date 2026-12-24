"""r5/r6 walk test (Curry L1 from the PCA plan): replicates src/core/engine.js (walkable.heightAt, colliders.resolve) and
src/core/player.js (walk update) over the helper objects of an exported .blend.  Usage:
  python3 -I walktest.py <blend> <repo>"""
import sys, math, json
import bpy
blend, repo = sys.argv[1], sys.argv[2]
sys.path.insert(0, repo + '/assets/blender/interiors/curry-student-center')
bpy.ops.wm.open_mainfile(filepath=blend)
import georef as G
# r6.8 C1 (r6.8-brief §4 C1): the .blend is in world heights = model-local + DY (read from the generator, no bpy import)
import re as _re
DY = float(_re.search(r'^DY\s*=\s*(-?[0-9.]+)', open(repo + '/assets/blender/interiors/curry-student-center.py').read(), _re.M).group(1))
import zone_l1 as Z          # r6.7 (r6.7-brief §3 C5): entry positions relative to Z.V_ENT / Z.V_P (no hard-coded 57.4 / 68.5)
E, VP = Z.V_ENT, Z.V_P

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
    """r6.8: engine heightAt (implicit 0) wrapped by src/world/interiors/sunken.js sunkenFloors(): inside any own surface
    the highest own surface <= maxY wins (no lane A surfaces in this offline test, so the engine value is the implicit 0)"""
    inside, own = False, None
    for poly, f, n in surfaces:
        if not pip(x, z, poly): continue
        inside = True
        y = f(x, z)
        if y <= maxY and (own is None or y > own): own = y
    if not inside or own is None: return 0.0
    return own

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
L1, RIM = 0.15 + DY, 0.75 + DY      # r6.8: every expected y + DY
WA_RIM = 0.45 + DY         # r6: West Addition bump/rims 2 risers above the pit
S_SILL = Z.S_SILL + DY     # r6.9 / r7.0 C2: Starbucks S door landing, 10 x 0.16 above L1 (world 0.75)
SIN = (25.4, 2.9)          # r7.0 C3 (r6.9 v 3.9): S door `in` on the landing (v 2.35-3.55)
SFOOT = [(25.5, 3.3), (25.5, 6.6)]   # r6.9 / r7.0 C3 (-1.0): landing -> down the 10 risers on the door axis -> stair foot (L1)
# street doors -> 1st floor (in points of src/world/interiors/curry-student-center.js)
# r6.7 (r6.7-brief §3 C3/C5): the canopy door `in` is W(3.4, V+2.62) = W(3.4, 54.57) in the vestibule (V_ENT 51.95); the
# inner sliding opening (1.70 m, centred on the 4-leaf unit (7.02, V+1.70) -> (4.71, V+4.19)) has its centre at
# (5.87, V+2.95); seam V_P = V + 11.10 = 63.05. The lobby is open to the corridor (no liner u < 11.5)
CIN = [(3.4, E + 2.62), (4.9, E + 2.9), (5.87, E + 2.95), (6.75, E + 3.75)]
route('canopy in -> sliding opening -> lobby', CIN + [(6.0, E + 6.6)], L1, L1)
route('canopy in -> slider -> straight east to the ATM (r6.7)', CIN + [(9.0, 54.8), (26.0, 54.0)], L1, L1)
route('canopy in -> lobby -> corridor -> band -> hall', CIN + [(6.0, E + 6.6), (8.0, 54.0), (10.3, 52.5), (9.3, 47.0), (12.0, 30.0)], L1, L1)
route('lobby <-> corridor, no wall at u 8 (r6.7)', [(8.0, 53.0), (8.0, 60.0), (8.0, 53.0)], L1, L1)
route('vestibule -> slider -> lobby at u 5 (r6.7)', [(5.0, 53.0), (5.87, E + 2.95), (6.75, E + 3.75), (5.3, E + 5.4), (5.3, 61.5)], L1, L1)
route('old liner line crossed at u 5.3 (r6.7)', [(5.3, 61.5), (5.3, 56.9), (6.6, 55.0), (5.3, 61.5)], L1, L1)
route('lobby -> corridor east -> lobby (r6.7)', [(6.0, E + 5.6), (12.5, E + 2.6), (6.0, E + 5.6)], L1, L1)
route('lobby -> OPEN_U -> stair-room door -> 2nd-floor landing (r6.7)', [(8.0, 54.0), (10.3, 52.6), (10.3, 51.0), (9.0, 50.9), (6.9, 50.9), (3.0, 50.9), (3.0, 49.0), (6.9, 49.0)], L1, 4.3 + DY)
route('corridor over the old M station (r6.7 M1)', [(9.0, 52.6), (12.0, 51.0), (15.5, 51.0), (20.0, 52.0)], L1, L1)
route('NW court door -> band -> hall', [(9.6, 43.5), (10.5, 38.0), (12.0, 25.0)], L1, L1)
route('SW door -> enclosure -> vestibule -> hall', [(0.95, 6.3), (0.95, 9.6), (7.9, 9.6), (9.6, 9.6), (10.5, 12.8)], L1, L1)
# r6.9: the S door `in` is on the landing (S_SILL); every S door route starts there and walks down the 10 risers first.
# Stair foot -> hall doorway goes round the TV column on its north side (r6.9-brief §2 S5), between the poufs
SHALL = [(24.9, 8.85), (21.57, 8.85), (21.57, 6.5)]
route('S door in (landing) -> 10 risers DN -> lounge (r6.9)', [SIN] + SFOOT + SHALL, S_SILL, L1)
# r7.0 C3: the flight now ends at v 6.07, 1.33 m south of the TV column (v 7.40): the foot also reaches the west band directly
route('S landing -> 10 DN -> south of the TV column -> west band (r7.0)', [SIN] + SFOOT + [(22.0, 6.6), (17.0, 6.6)], S_SILL, L1)
route('WA door -> bump -> 2 steps DN -> pit', [(-10.0, 27.6), (-6.0, 27.6), (-2.5, 27.6)], WA_RIM, L1)
route('pit -> band -> hall (H row gap)', [(-2.5, 27.4), (3.0, 27.4), (12.0, 27.4)], L1, L1)
route('band -> library-side (south) rim steps -> rim', [(1.5, 13.5), (-3.5, 13.5)], L1, WA_RIM)
route('band -> WA ramp -> left rim', [(3.0, 39.8), (-4.6, 39.8), (-7.0, 38.0)], L1, WA_RIM)
route('left rim -> bump -> WA door', [(-7.0, 38.0), (-7.0, 30.0), (-10.0, 27.6)], WA_RIM, WA_RIM)
route('pit -> bump steps UP -> bump', [(-2.5, 27.6), (-6.0, 27.6)], L1, WA_RIM)
route('green stair: hall -> flight 1 -> landing', [(10.0, 35.45), (5.0, 35.45), (4.2, 35.45)], L1, 2.30 + DY)
route('green stair landing -> back down', [(4.2, 35.45), (9.8, 35.45)], 2.30 + DY, L1)
route('canopy 180-deg stair -> 2nd-floor landing', [(9.0, 50.9), (6.9, 50.9), (3.0, 50.9), (3.0, 49.0), (6.9, 49.0)], L1, 4.3 + DY)
route('corridor: lobby -> info -> exit vestibule', [(7.6, 54.6), (8.3, 56.6), (13.6, 56.8), (16.0, 54.6), (30.0, 54.6), (31.5, 53.75), (37.6, 54.0)], L1, L1)
route('east exit door (in) -> corridor -> slider -> vestibule (r6.7)', [(37.6, 54.0), (31.5, 53.75), (30.0, 54.6), (10.0, 54.6), (6.75, E + 3.75), (5.87, E + 2.95), (4.0, 54.6)], L1, L1)
route('band -> market (past the r6.7 M counter)', [(9.5, 47.0), (11.0, 47.2), (14.5, 47.6), (18.0, 47.9)], L1, L1)
route('market: aisle -> widened east part -> coolers', [(10.5, 47.5), (13.0, 47.3), (16.9, 48.3), (19.05, 47.0), (19.05, 45.6), (23.8, 45.6), (23.9, 44.3)], L1, L1)
route('market (r6.7 M2): band -> staff aisle behind the checkout', [(10.5, 47.0), (11.3, 43.1), (15.5, 43.1), (15.8, 42.4)], L1, L1)
route('corridor -> strip -> band -> market M2 area (r6.7)', [(14.0, 54.0), (10.3, 52.5), (10.0, 49.0), (10.5, 47.0), (11.3, 43.0), (15.5, 42.6)], L1, L1)
route('corridor -> strip -> band -> checkout aisle (r6.7)', [(14.0, 54.0), (10.3, 52.5), (10.0, 49.0), (11.0, 46.5), (15.0, 46.4), (15.5, 45.6)], L1, L1)
route('market: aisle to the cooler wall', [(18.0, 48.75), (21.5, 46.2), (23.9, 45.9)], L1, L1)
route('corridor (r5.2 width): south side -> ATM recess -> exit', [(8.0, 54.0), (10.0, 55.0), (14.6, 54.0), (15.0, 50.8), (27.6, 50.8), (28.4, 52.2), (30.5, 53.8), (31.5, 53.75), (37.6, 54.0)], L1, L1)
route('hall aisle (r6: between row_m bins and the elevator)', [(12.0, 38.0), (12.0, 16.5)], L1, L1)
route('queue lane in front of the grille (r6)', [(15.0, 40.0), (14.8, 35.0), (15.0, 18.0)], L1, L1)
route('hall -> Starbucks doorway', [(10.0, 12.0), (11.0, 10.0), (12.3, 9.3), (14.0, 7.5), (22.0, 6.0)], L1, L1)
# r6.1 option A: ring centre (31.58, 6.47 + 2.9), plan radii: ramp lane r 2.415 .. 3.523
SBC, SBR = (31.579, 9.367), (2.415 + 3.523) / 2
sbarc = [(SBC[0] + SBR * _m.cos(_m.radians(f)), SBC[1] + SBR * _m.sin(_m.radians(f))) for f in range(180, 271, 10)]
route('Starbucks (r6.9): S door in -> stair DN -> ramp (right) -> bar platform', [SIN] + SFOOT + [(26.0, 8.0), (27.4, 10.5), (28.6, 10.4)] + sbarc + [(33.0, 5.2), (35.0, 5.0)], S_SILL, RIM)
route('Starbucks (r6.9): S landing -> stair -> lounge -> hall doorway', [SIN] + SFOOT + SHALL + [(14.5, 7.0), (12.3, 9.3), (10.0, 12.0)], S_SILL, L1)
# r6.9: the west band (v 4-7) reaches the east lounge north of the TV column (r7.0: also south of it, flight ends v 6.07)
# r7.0: ST_sb removed (owner): the lounge -> stair (left) route is now a guard check
# route('Starbucks: lounge -> stair (left) -> bar platform', [(22.0, 6.0)] + SHALL[::-1] + [(26.0, 9.0), (27.8, 10.8), (29.2, 12.75), (33.9, 12.75), (33.9, 11.4), (36.5, 11.4)], L1, RIM)
route('Starbucks: platform -> inside the ring', [(35.0, 8.5), (31.0, 9.4)], RIM, RIM)
# r7.0 ST_sb removed: route('Starbucks: platform -> stair -> lounge', [(36.5, 11.4), (33.9, 11.4), (33.9, 12.75), (29.2, 12.75), (27.8, 10.8), (26.0, 9.0)] + SHALL + [(22.0, 6.0)], RIM, L1)
route('Starbucks (r6.9): platform -> ramp DN -> stair UP -> S landing', [(35.0, 5.0), (33.0, 5.2)] + sbarc[::-1] + [(28.6, 10.4), (27.4, 10.5), (26.0, 8.0)] + SFOOT[::-1] + [SIN], RIM, S_SILL)
route('Starbucks: lounge -> NW corner of the extension', [(26.0, 8.0), (27.6, 10.6), (31.0, 12.8), (33.5, 12.9)], L1, L1)
def guard(name, a, b, y, cond):
    tr, t = walk(a, [b], y=y, tmax=3); u, v, yy, _ = tr[-1]
    ok = cond(u, v, yy); print(f'{name:38s} end ({u:6.2f},{v:6.2f}) y {yy:4.2f} {"blocked OK" if ok else "ESCAPED"}'); out[name] = ok
guard('Starbucks platform W edge closed (r7.0, ST_sb removed)', (33.9, 11.6), (36.5, 11.6), L1, lambda u, v, y: u < 35.3)
guard('area 1: shop grille (food court, r6)', (14.5, 30.0), (24.0, 30.0), L1, lambda u, v, y: u < 16.3)
guard('market jog wall (r6.7 M2, u 16.15)', (15.0, 42.6), (20.0, 42.6), L1, lambda u, v, y: u < 16.15)
guard('market S wall west part (r6.7 M2, v 41.55)', (13.5, 40.2), (13.5, 45.0), L1, lambda u, v, y: v < 41.45)
guard('area 1: shops back wall (right group)', (17.0, 12.5), (26.0, 12.5), L1, lambda u, v, y: u < 21.5)
guard('area 1: hall west wall', (14.0, 39.0), (14.0, 47.0), L1, lambda u, v, y: v < 45.0)
guard('market south wall (r6.1 widened, v 43.36)', (23.0, 46.0), (23.0, 40.0), L1, lambda u, v, y: v > 43.4)
guard('market checkout (r6.7 moved, staff side)', (14.5, 47.0), (14.5, 42.0), L1, lambda u, v, y: v > Z.MK_CO_V)
guard('corridor -> market wall (r5.2 widened)', (15.0, 55.0), (15.0, 47.0), L1, lambda u, v, y: v > 50.25)
guard('corridor -> market wall at u 12 (r6.7 M1)', (12.0, 55.0), (12.0, 47.0), L1, lambda u, v, y: v > 50.25)
guard('market M counter (r6.7 M1)', (12.5, 46.5), (12.5, 50.0), L1, lambda u, v, y: v < 48.0)
guard('market cooler wall (r6)', (22.5, 48.5), (27.0, 48.5), L1, lambda u, v, y: u < 24.5)
guard('glass elevator (r6)', (10.5, 13.8), (16.0, 13.8), L1, lambda u, v, y: u < 11.6)
guard('ATM angled wall (niche back)', (27.6, 52.0), (30.5, 50.1), L1, lambda u, v, y: (u - 28.6) * 2.13 - (v - 50.2) * 1.4 < 0.0)
guard('angled wall beside the ATM', (27.8, 50.7), (30.5, 49.5), L1, lambda u, v, y: (u - 28.6) * 2.13 - (v - 50.2) * 1.4 < 0.0)
# r6.4 C4 / r6.5 / r6.6 portal passes (no collider in u 3.10-5.57; walkable to V_P) at u 3.4, 4.35, 5.2 (u 4.35 = Ell
# seam-probe u). r6.7: relative to V_P (63.05), approach from the canopy `in` through the slider and the lobby
for pu_ in (3.4, 4.35, 5.2):
    tr, t = walk(CIN[0], CIN[1:] + [(6.0, E + 6.6), (pu_, VP - 1.5), (pu_, VP)], y=L1); u_, v_, y_, _ = tr[-1]
    ok = v_ > VP - 0.15 and abs(y_ - L1) < 0.02 and t < 19.9
    print(f'{"canopy in -> lobby -> portal u " + str(pu_):38s} end ({u_:6.2f},{v_:6.2f}) y {y_:4.2f} {"OK" if ok else "FAIL"}'); out[f'canopy in -> portal u {pu_}'] = ok
    guard(f'portal passes at u {pu_} (v V_P)', (pu_, VP - 3.5), (pu_, VP), L1, lambda u, v, y: v > VP - 0.15 and abs(y - L1) < 0.02)
guard('portal: west jamb u 2.7-3.10 (r6.5, review-o-r2 #5)', (3.6, VP - 0.5), (1.0, VP - 0.5), L1, lambda u, v, y: u > 3.10)
guard('portal: east jamb u 5.57-6.25 (r6.6, review-r6.5 H6)', (5.2, VP - 0.3), (7.0, VP - 0.3), L1, lambda u, v, y: u < 5.57)
guard('north liner (old store front, plain)', (13.6, 55.0), (13.6, 59.0), L1, lambda u, v, y: v < 57.26)
guard('liner u 11.5-12.8 (r6.7, solid)', (12.2, 55.5), (12.2, 59.5), L1, lambda u, v, y: v < 57.26)
guard('purple wall south end (r6.7, to v 57.33)', (11.1, 57.5), (14.0, 57.5), L1, lambda u, v, y: u < 11.5)
guard('vestibule: brick wall = NS_wall (r6.7)', (3.4, E + 2.0), (3.4, E - 3.0), L1, lambda u, v, y: v > 52.0)
guard('lobby: filler wall on v = V (r6.7)', (8.0, 52.4), (8.0, 49.0), L1, lambda u, v, y: v > E)
guard('vestibule: SE ELEVATORS leaf', (6.0, E + 1.0), (8.5, E + 1.0), L1, lambda u, v, y: u < 7.0)
guard('vestibule: SE fixed leaf of the unit', (6.2, E + 1.8), (7.2, E + 2.7), L1, lambda u, v, y: (u - 7.02) * 2.49 + (v - (E + 1.70)) * 2.31 < 0)
guard('vestibule: NW fixed glass', (3.9, E + 3.9), (4.4, E + 5.2), L1, lambda u, v, y: (u - 4.30) * 0.369 + (v - (E + 4.24)) * 0.930 < 0)
guard('vestibule: outer doors (teleport)', (3.4, E + 2.62), (0.5, E + 2.62), L1, lambda u, v, y: u > 2.5)
guard('outer door S pier (r6.7)', (3.0, E + 0.5), (0.5, E + 0.5), L1, lambda u, v, y: u > 2.5)
guard('outer door N pier (r6.7, from the vestibule)', (3.0, E + 3.9), (3.0, E + 6.0), L1, lambda u, v, y: v < E + 4.27)
guard('lobby: Crossroads desk', (7.5, E + 6.6), (10.5, E + 6.6), L1, lambda u, v, y: u < 8.9)
guard('staff zone: purple wall', (10.5, E + 8.6), (13.0, E + 8.6), L1, lambda u, v, y: u < 11.5)
# r6.8 C2 (r6.8-brief §4 C2/C3): the BOOKSTORE main entrance (u 6.3-9.0) is open; L-shaped foyer behind it
route('lobby -> BOOKSTORE opening -> foyer back corner -> back (r6.8)', [(7.6, VP - 2.5), (7.65, VP - 0.5), (8.1, VP + 1.4), (9.9, VP + 1.75), (9.9, VP + 3.1), (11.15, VP + 3.1), (11.15, VP + 4.1), (11.15, VP + 3.1), (9.9, VP + 3.1), (9.9, VP + 1.75), (8.1, VP + 1.4), (7.65, VP - 0.5), (7.6, VP - 2.5)], L1, L1)
_tr, _t = walk((7.6, VP - 2.5), [(7.65, VP - 0.5), (8.1, VP + 1.4), (9.9, VP + 1.75), (9.9, VP + 3.1), (11.15, VP + 3.1), (11.15, VP + 4.1)], y=L1); _u, _v, _y, _ = _tr[-1]
_ok = math.hypot(_u - 11.15, _v - (VP + 4.1)) < 0.1 and abs(_y - L1) < 0.02 and _t < 19.9
print(f'{"bookstore foyer back corner reached (r6.8)":38s} end ({_u:6.2f},{_v:6.2f}) y {_y:5.2f} {"OK" if _ok else "FAIL"}'); out['bookstore foyer back corner reached (r6.8)'] = _ok
route('canopy in -> lobby -> BOOKSTORE foyer (r6.8)', CIN + [(6.0, E + 6.6), (7.6, VP - 1.5), (8.1, VP + 1.4)], L1, L1)
guard('bookstore: west leaf (open into the lobby)', (5.9, VP - 1.0), (7.5, VP - 1.0), L1, lambda u, v, y: u < 6.3)
guard('bookstore foyer: north wall (ii)', (11.15, VP + 3.0), (11.15, VP + 6.0), L1, lambda u, v, y: v < VP + 4.5)
guard('bookstore foyer: west wall (i) keeps Ell band', (6.6, VP + 1.0), (4.0, VP + 1.0), L1, lambda u, v, y: u > 6.25)
guard('bookstore foyer: east wall', (10.0, VP + 3.0), (13.0, VP + 3.0), L1, lambda u, v, y: u < 11.7)
guard('bookstore: wood counter', (9.8, VP + 1.4), (11.5, VP + 1.4), L1, lambda u, v, y: u < 10.4)
guard('lobby: CSC west wall', (4.0, E + 8.6), (1.0, E + 8.6), L1, lambda u, v, y: u > 2.7)
guard('exit vestibule: exterior glass', (36.0, 54.0), (41.0, 54.0), L1, lambda u, v, y: u < 38.8)
guard('exit vestibule: closed north door', (34.4, 54.5), (34.4, 57.5), L1, lambda u, v, y: v < 55.75)
guard('left rim edge (no steps, r5.1)', (-2.6, 31.0), (-2.6, 37.5), L1, lambda u, v, y: v < 35.3 and abs(y - L1) < 0.05)
guard('Starbucks platform N guard (ring - stair top)', (34.6, 9.8), (34.6, 11.5), RIM, lambda u, v, y: v < 10.35 and abs(y - RIM) < 0.05)
guard('Starbucks platform north edge (v 12.4)', (37.0, 11.5), (37.0, 13.3), RIM, lambda u, v, y: v < 12.4 and abs(y - RIM) < 0.05)
# r7.0 ST_sb removed (COL_sb_stair_n gone; u < 35.4 is open lounge floor): guard('Starbucks stair north side (from L1)', (34.9, 13.0), (34.9, 11.5), L1, lambda u, v, y: v > 12.4)
guard('Starbucks west leg wall (v 10.6)', (20.0, 6.0), (20.0, 14.0), L1, lambda u, v, y: v < 10.5)
guard('Starbucks new north wall (v 13.5)', (30.0, 12.5), (30.0, 16.0), L1, lambda u, v, y: v < 13.4)
guard('Starbucks return wall (u 24.6)', (26.0, 12.0), (22.0, 12.0), L1, lambda u, v, y: u > 24.7)
guard('Starbucks south liner glass (r7.0 v 2.27)', (20.0, 5.0), (20.0, 0.5), L1, lambda u, v, y: v > 2.3)
guard('Starbucks S door glass (r7.0, teleport, landing)', (25.4, 3.0), (25.4, 0.5), S_SILL, lambda u, v, y: v > 2.3 and abs(y - S_SILL) < 0.05)
# r6.9 (r6.9-brief §4): no walking off the landing / flight sides, no walking under the flight from the lounge
_fy = lambda y: y > L1 + 0.3
guard('S landing: west side (r6.9)', (24.9, 3.0), (22.0, 3.0), S_SILL, lambda u, v, y: u > 24.3 and abs(y - S_SILL) < 0.05)
guard('S landing: east side (r6.9)', (25.9, 3.0), (29.0, 3.0), S_SILL, lambda u, v, y: u < 26.5 and abs(y - S_SILL) < 0.05)
guard('S landing: NW corner jog (r6.9)', (24.7, 3.2), (23.5, 5.5), S_SILL, lambda u, v, y: (u > 24.3 or v < 3.55) and _fy(y))
guard('S flight: west side (r6.9)', (25.5, 4.8), (22.0, 4.8), Z.s_tread(4.8) + DY, lambda u, v, y: u > 24.5 and _fy(y))
guard('S flight: east side (r6.9)', (25.5, 4.8), (29.0, 4.8), Z.s_tread(4.8) + DY, lambda u, v, y: u < 26.5 and _fy(y))
guard('S flight: west side low (r6.9)', (25.0, 5.9), (22.0, 5.9), Z.s_tread(5.9) + DY, lambda u, v, y: u > 24.5 and y > L1 + 0.1)
guard('S flight: east side low (r6.9)', (26.0, 5.9), (29.0, 5.9), Z.s_tread(5.9) + DY, lambda u, v, y: u < 26.5 and y > L1 + 0.1)
guard('S flight: not under it from the west (r6.9)', (23.3, 5.0), (27.5, 5.0), L1, lambda u, v, y: u < 24.38)
guard('S flight: not under it from the east (r6.9)', (27.8, 5.0), (23.5, 5.0), L1, lambda u, v, y: u > 26.62)
guard('S landing: not under it from the lounge (r6.9)', (23.3, 3.3), (27.5, 3.3), L1, lambda u, v, y: u < 24.18)
guard('Starbucks ramp top: liner side (r6)', (33.0, 4.3), (33.0, 0.5), RIM, lambda u, v, y: v > 2.3 and abs(y - RIM) < 0.05)
guard('left rim guard (pit side)', (-1.2, 37.0), (-1.2, 30.0), WA_RIM, lambda u, v, y: v > 34.8 and abs(y - WA_RIM) < 0.05)
guard('right rim guard (pit side)', (-3.5, 13.0), (-3.5, 20.0), WA_RIM, lambda u, v, y: v < 16.5 and abs(y - WA_RIM) < 0.05)
guard('ramp side guard', (0.5, 39.8), (0.5, 37.0), 0.3 + DY, lambda u, v, y: v > 39.0)
guard('green stair gate (flight 2)', (4.0, 35.45), (4.0, 38.5), 2.30 + DY, lambda u, v, y: v < 36.3 and abs(y - (2.30 + DY)) < 0.05)
guard('green stair side (no jump off)', (4.2, 35.45), (4.2, 32.0), 2.30 + DY, lambda u, v, y: v > 34.5 and abs(y - (2.30 + DY)) < 0.05)
guard('ramp outer wall (no entry from the lounge, r6.1)', (27.5, 8.0), (29.3, 8.5), L1, lambda u, v, y: math.hypot(u - 31.58, v - 9.37) > 3.5)
print('SUMMARY', sum(out.values()), '/', len(out), 'passed;', [k for k, v in out.items() if not v])
