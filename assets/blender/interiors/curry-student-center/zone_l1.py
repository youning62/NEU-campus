"""Curry Student Center r5: the user's 1st floor (NEU Ground) rebuilt from the PCA ground-floor plan (user image 07).

Geometry source: research/interiors/curry-student-center/plan_l1_r5.json (hand trace + similarity fit, written by
research/interiors/curry-student-center/tools/trace_r5.py).  P(x, y) = plan px -> exterior (u, v); G.W(u, v) -> world.
Level table (r5-l1-notes.md):
  L1   0.15  1st floor: food court, hall, dining band, sunken dining pit (area 4), market, corridor, Starbucks lower floor
  RIM  0.75  street level inside (4 x 0.15 above L1): West Addition rims + bump (street doors), Starbucks bar platform
  CEIL 3.90  underside of the 2nd-floor slab (top 4.30) everywhere except the double-height void + West Addition (7.0)
Everything north/east of the shop counters inside the user's red outline (area 1) is closed by solid walls.
"""
import json, math, pathlib
import bpy

ROOT = pathlib.Path(__file__).resolve().parents[4]
J = json.loads((ROOT / 'research/interiors/curry-student-center/plan_l1_r5.json').read_text())
_A = complex(*J['transform']['a']); _B = complex(*J['transform']['b'])
SCALE = J['transform']['px_per_m']

L1, RIM, CEIL, SLAB, HIGH = 0.15, 0.75, 3.9, 4.3, 7.0
VLIN, VF = 57.33, 57.255                 # north corridor liner centre / face (r5.1)
TUN, STORE = (6.6, 10.0), (11.0, 16.2)     # u ranges on the north wall: tunnel portal to Ell Hall, Campus Store
# r5.2 widened corridor: south (market) side moved from v 53.53 (plan x 73) to a wall centred on v 50.2 (face 50.3),
# just clear of the market column row (v 49.67 +- 0.375); clear width 3.62 -> 6.96 m between u 11.3 and 28.6. The plan's
# angled wall facing the canopy entrance (plan px (100,530)-(80,542)) is rebuilt at the new step back to the plan's corridor
# line v 52.33 (u 28.6 -> 30.0, just west of the NE stair room) and carries the Bank of America ATM.
VS2, U_W, U_A, U_B = 50.2, 11.3, 28.6, 30.0
RISE, GOING = 0.15, 0.30

def P(x, y):
    q = _A * (x - 1j * y) + _B
    return (q.real, q.imag)

def Pl(pts): return [P(*p) for p in pts]

# ------------------------------------------------------------------ helpers (all in plan (u, v); y = world height)
bk = G = M = None
_n = [0]
def nm(s):
    _n[0] += 1; return f'{s}_{_n[0]}'

def box(name, mat, u0, u1, y0, y1, v0, v1):
    return G.ubox(nm(name), mat, u0, u1, y0, y1, v0, v1)

def seg(name, mat, a, b, t, y0, y1):
    """box centred on the plan segment a -> b (uv), thickness t"""
    (u0, v0), (u1, v1) = a, b
    L = math.hypot(u1 - u0, v1 - v0)
    if L < 1e-4: return None
    nu, nv = -(v1 - v0) / L, (u1 - u0) / L
    a2 = (u0 - nu * t / 2, v0 - nv * t / 2); b2 = (u1 - nu * t / 2, v1 - nv * t / 2)
    return G.useg(nm(name), mat, a2, b2, t, y0, y1, side=1)

def wall(name, mat, pts, y0=L1, y1=CEIL, t=0.2, col=True, colmat=None):
    for a, b in zip(pts, pts[1:]):
        seg(name, mat, a, b, t, y0, y1)
        if col: seg('COL_' + name, None, a, b, max(t, 0.2), y0, max(y1, y0 + 2.0))

def wall_gaps(name, mat, a, b, gaps, y0=L1, y1=CEIL, t=0.2, fill=None):
    """straight wall a -> b with openings gaps=[(s0, s1, y_top or None, fillmat)] in metres along the wall; an opening
    with fillmat gets a glass/panel infill (no collider unless fillmat is not glass-door)"""
    (u0, v0), (u1, v1) = a, b
    L = math.hypot(u1 - u0, v1 - v0); du, dv = (u1 - u0) / L, (v1 - v0) / L
    at = lambda s: (u0 + du * s, v0 + dv * s)
    s = 0.0
    for g0, g1, top, infill, solid in sorted(gaps):
        if g0 > s: wall(name, mat, [at(s), at(g0)], y0, y1, t)
        if top is not None and top < y1: seg(name, mat, at(g0), at(g1), t, top, y1)
        if infill is not None: seg(name + '_in', infill, at(g0), at(g1), 0.05, y0, top if top is not None else y1)
        if solid: seg('COL_' + name, None, at(g0), at(g1), 0.2, y0, y0 + 2.2)
        s = g1
    if s < L: wall(name, mat, [at(s), at(L)], y0, y1, t)

def cyl(name, mat, u, v, r, y0, y1, n=12):
    x, z = G.W(u, v)
    bpy.ops.mesh.primitive_cylinder_add(vertices=n, radius=r, depth=y1 - y0, location=(x, -z, (y0 + y1) / 2), end_fill_type='NGON')
    o = bpy.context.active_object; o.name = nm(name)
    if mat is not None: o.data.materials.append(mat)
    return o

def walk(name, u0, u1, v0, v1, y):
    return box('WALK_' + name, None, u0, u1, y - 0.1, y, v0, v1)

def ramp(name, a, b, w, ya, yb):
    """STAIR_ ramp from plan point a (height ya) to b (yb), width w (rises toward the higher end)"""
    if yb < ya: a, b, ya, yb = b, a, yb, ya
    return seg('STAIR_' + name, None, a, b, w, ya, yb)

def frac(a, b, t): return (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)
def seglen(a, b): return math.hypot(b[0] - a[0], b[1] - a[1])
def unit(a, b):
    L = seglen(a, b); return ((b[0] - a[0]) / L, (b[1] - a[1]) / L)
def left(a, b, d):
    """offset vector d metres to the left of a -> b"""
    eu, ev = unit(a, b); return (-ev * d, eu * d)
def add(p, q, k=1.0): return (p[0] + q[0] * k, p[1] + q[1] * k)

def subtract(rect, holes):
    """axis-aligned rect minus holes -> list of rects (grid decomposition, merged along v)"""
    u0, u1, v0, v1 = rect
    us = sorted({u0, u1, *[c for h in holes for c in h[:2] if u0 < c < u1]})
    vs = sorted({v0, v1, *[c for h in holes for c in h[2:] if v0 < c < v1]})
    out = []
    for i in range(len(us) - 1):
        run = None
        for j in range(len(vs) - 1):
            cu, cv = (us[i] + us[i + 1]) / 2, (vs[j] + vs[j + 1]) / 2
            free = not any(h[0] <= cu <= h[1] and h[2] <= cv <= h[3] for h in holes)
            if free:
                run = [us[i], us[i + 1], run[2] if run else vs[j], vs[j + 1]]
            elif run:
                out.append(run); run = None
        if run: out.append(run)
    return out

def steps(name, u_top, u_dir, v0, v1, mat, top=RIM, n=4, rails=True):
    """n risers going down from `top` at u_top in direction u_dir (+1/-1); tread k (0..n-1) at top - (k+1)*RISE, the last
    tread is the lower floor. WALK per raised tread + visible treads; steel handrails at both sides (v0, v1)."""
    for k in range(n - 1):
        ua = u_top + u_dir * GOING * k; ub = ua + u_dir * GOING
        y = top - RISE * (k + 1)
        walk(name, min(ua, ub), max(ua, ub), v0, v1, y)
        box(name, mat, min(ua, ub), max(ua, ub), L1, y, v0, v1)
        e = ua if u_dir > 0 else ua - 0.03
        box(name + '_nose', M['steel'], min(ua, ua + u_dir * 0.03), max(ua, ua + u_dir * 0.03), y - 0.01, y + 0.004, v0, v1)
    if rails:
        uend = u_top + u_dir * GOING * n
        for v in (v0 + 0.08, v1 - 0.08):
            for k in range(-1, n + 1):
                ua = u_top + u_dir * GOING * k; ub = ua + u_dir * GOING
                yk = top - RISE * max(0, min(n, k + 0.5)) + 0.9
                box(name + '_rail', M['steel'], min(ua, ub), max(ua, ub), yk - 0.04, yk, v - 0.025, v + 0.025)
            for uu, yb in ((u_top - u_dir * 0.25, top), (uend + u_dir * 0.25, top - RISE * n)):
                box(name + '_post', M['steel'], uu - 0.025, uu + 0.025, yb, yb + 0.9, v - 0.025, v + 0.025)

def wdisc(name, mat, u, v, y, r, facing, off=0.0, n=16):
    """flat disc on a wall: axis along plan direction `facing`, centre (u, v) + facing*off"""
    fu, fv = facing
    o = cyl(name, mat, u + fu * off, v + fv * off, r, y - 0.005, y + 0.005, n)
    fx = fu * G.TU[0] + fv * G.NV[0]; fz = fu * G.TU[1] + fv * G.NV[1]
    o.rotation_euler = (math.pi / 2, 0, math.atan2(fx, fz))
    return o

def guard(name, a, b, y0, h=1.05, glass=False):
    """guard rail (steel posts + rails or glass panel) along a -> b at floor y0, with collider"""
    L = seglen(a, b); n = max(1, int(L / 1.5))
    if glass:
        seg(name, M['glass'], a, b, 0.03, y0, y0 + h)
    else:
        seg(name, M['steel'], a, b, 0.04, y0 + 0.5, y0 + 0.54)
    seg(name + '_top', M['steel'], a, b, 0.06, y0 + h - 0.05, y0 + h)
    for k in range(n + 1):
        p = frac(a, b, k / n); box(name + '_post', M['steel'], p[0] - 0.03, p[0] + 0.03, y0, y0 + h, p[1] - 0.03, p[1] + 0.03)
    seg('COL_' + name, None, a, b, 0.2, y0 - 0.6, y0 + 1.8)

def text(name, mat, s, uv, y, facing, size, depth=0.03):
    return G.utext(nm(name), mat, s, uv[0], uv[1], y, facing, size, depth=depth)

# ------------------------------------------------------------------ prototypes (linked duplicates, one mesh each)
PROTO = {}
def _join(objs, name):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.join(); o = bpy.context.view_layer.objects.active
    me = o.data; me.name = name
    bpy.data.objects.remove(o, do_unlink=True)
    return me

def _pbox(mat, x0, x1, y0, y1, z0, z1):
    return bk.box('proto_part', mat, x0, x1, y0, y1, z0, z1)
def _pcyl(mat, r, y0, y1, n=12, x=0.0, z=0.0):
    bpy.ops.mesh.primitive_cylinder_add(vertices=n, radius=r, depth=y1 - y0, location=(x, -z, (y0 + y1) / 2), end_fill_type='NGON')
    o = bpy.context.active_object; o.data.materials.append(mat); return o

def _chair(mat, x, z, out):
    """chair at (x, z) whose back is on the side `out` (angle in the xz plane, away from the table): thin seat, two back
    posts + a back panel, four steel legs (r5.1: reads as a chair, not a box)"""
    r = -out
    B = lambda m, x0, x1, y0, y1, z0, z1: bk.box('proto_part', m, x0, x1, y0, y1, z0, z1, rot_y=r, pivot=(x, z))
    S = M['steel']
    parts = [B(mat, x - 0.22, x + 0.2, 0.43, 0.47, z - 0.21, z + 0.21),
             B(mat, x + 0.17, x + 0.21, 0.62, 0.88, z - 0.21, z + 0.21)]
    for dz in (-0.19, 0.17):
        parts.append(B(S, x + 0.17, x + 0.2, 0.47, 0.62, z + dz, z + dz + 0.02))
    for dx in (-0.2, 0.16):
        for dz in (-0.19, 0.17):
            parts.append(B(S, x + dx, x + dx + 0.025, 0.0, 0.43, z + dz, z + dz + 0.025))
    return parts

def build_protos():
    D, S, R = M['dark_metal'], M['steel'], M['neu_red']
    def setp(name, table, chairs):
        objs = table()
        for (x, z, f) in chairs:
            for o in _chair(D, x, z, f): objs.append(o)
        PROTO[name] = _join(objs, name)
    # red round table + 4 chairs (photos 02-05)
    setp('round4', lambda: [_pcyl(R, 0.6, 0.72, 0.75, 16), _pcyl(S, 0.05, 0.0, 0.72, 6), _pcyl(S, 0.3, 0.0, 0.03, 8)],
         [(0.95, 0, 0), (-0.95, 0, math.pi), (0, 0.95, math.pi / 2), (0, -0.95, -math.pi / 2)])
    # lime long table (2.4 x 0.9) + 6 chairs (photo 02), long axis = local x
    setp('long6', lambda: [_pbox(M['accent_green'], -1.2, 1.2, 0.72, 0.76, -0.45, 0.45), _pbox(M['steel'], -1.1, -1.0, 0.0, 0.72, -0.4, 0.4),
                           _pbox(M['steel'], 1.0, 1.1, 0.0, 0.72, -0.4, 0.4)],
         [(x, z, math.copysign(math.pi / 2, z)) for x in (-0.8, 0, 0.8) for z in (-0.75, 0.75)])
    # high round red table + 3 stools (photo 06)
    def high():
        objs = [_pcyl(R, 0.42, 1.02, 1.05, 14), _pcyl(S, 0.04, 0.0, 1.02, 6), _pcyl(S, 0.28, 0.0, 0.03, 8)]
        for k in range(3):
            a = k * 2 * math.pi / 3; x, z = 0.75 * math.cos(a), 0.75 * math.sin(a)
            objs += [_pcyl(D, 0.2, 0.72, 0.77, 10, x, z), _pcyl(S, 0.025, 0.0, 0.72, 5, x, z),
                     _pbox(D, x - 0.18, x + 0.18, 0.77, 1.15, z - 0.02, z + 0.02)]
        return objs
    PROTO['high3'] = _join(high(), 'high3')
    # Starbucks: high white table + 2 navy mesh stools (photo 10)
    def sbhigh():
        objs = [_pcyl(M['trim_white'], 0.38, 1.0, 1.03, 14), _pcyl(S, 0.035, 0.0, 1.0, 6), _pcyl(S, 0.25, 0.0, 0.03, 8)]
        for x in (-0.65, 0.65):
            objs += [_pbox(M['navy'], x - 0.2, x + 0.2, 0.7, 0.75, -0.2, 0.2),
                     _pbox(M['navy'], (x - 0.2) if x < 0 else (x + 0.17), (x - 0.17) if x < 0 else (x + 0.2), 0.75, 1.1, -0.2, 0.2),
                     _pbox(S, x - 0.025, x + 0.025, 0.0, 0.7, -0.025, 0.025)]
        return objs
    PROTO['sbhigh2'] = _join(sbhigh(), 'sbhigh2')
    # Starbucks low round table + 2 black mesh chairs (photo 11)
    setp('sblow2', lambda: [_pcyl(M['wall_paint'], 0.4, 0.72, 0.75, 14), _pcyl(S, 0.04, 0.0, 0.72, 6), _pcyl(S, 0.25, 0.0, 0.03, 8)],
         [(0.75, 0, 0), (-0.75, 0, math.pi)])
    # olive armchair (photo 11)
    PROTO['armchair'] = _join([_pbox(M['floor_dark'], -0.4, 0.4, 0.0, 0.45, -0.4, 0.4), _pbox(M['floor_dark'], -0.4, -0.22, 0.45, 0.85, -0.4, 0.4),
                               _pbox(M['wood_light'], -0.42, 0.42, 0.0, 0.06, -0.42, 0.42)], 'armchair')
    # pendant disc (photos 02, 05)
    PROTO['disc'] = _join([_pcyl(M['light'], 0.6, 0.0, 0.08, 16), _pcyl(S, 0.01, 0.08, 2.5, 4)], 'disc')
    # downlight
    PROTO['dl'] = _join([_pcyl(M['light'], 0.1, 0.0, 0.02, 8)], 'dl')
    # market shelf unit 1.2 x 0.5 x 1.6
    PROTO['shelf'] = _join([_pbox(M['wall_paint'], -0.6, 0.6, 0.0, 1.6, -0.25, 0.25), _pbox(M['wood'], -0.58, 0.58, 0.4, 0.43, -0.3, 0.3),
                            _pbox(M['wood'], -0.58, 0.58, 0.85, 0.88, -0.3, 0.3), _pbox(M['wood'], -0.58, 0.58, 1.3, 1.33, -0.3, 0.3)], 'shelf')

def inst(proto, u, v, y=L1, yaw_uv=0.0):
    """instance of a prototype at plan (u, v), floor y; yaw_uv = angle of the proto's local +x in the plan (rad, from +u to +v)"""
    me = PROTO[proto]
    o = bpy.data.objects.new(nm('F_' + proto), me); bpy.context.collection.objects.link(o)
    x, z = G.W(u, v)
    o.location = (x, -z, y)
    o.rotation_euler = (0, 0, G.ROT + yaw_uv)
    return o

# ------------------------------------------------------------------ the build
def build(bk_, G_, M_):
    global bk, G, M
    bk, G, M = bk_, G_, M_
    build_protos()
    W = J['walls']; Dn = J['dining']
    wuv = lambda k: [tuple(p) for p in W[k]['uv']]

    # ---------------- envelope pieces from the exterior (lane A, READ ONLY): holes = open court + outside west of E1
    MAIN = (0.0, 50.4, 0.0, 57.3)
    HOLES = [(-0.1, 7.05, 41.0, 46.05), (-0.1, 2.35, 46.0, 58.0)]
    # floors: tile base over the main block, WA walkable L-shape at L1 (the pit) and rims at RIM
    for r in subtract(MAIN, HOLES):
        box('FL_tile', M['floor_tile'], r[0], r[1], L1 - 0.1, L1, r[2], r[3]); walk('l1', r[0], r[1], r[2], r[3], L1)
    WA = [(-11.4, 0.0, 16.6, 40.85), (-4.3, 0.0, 10.7, 16.6)]
    for r in WA:
        walk('wa', r[0], r[1], r[2], r[3], L1)

    # ---------------- ceilings: 2nd-floor slab (3.9-4.3) minus the void, the open court and the canopy stair shaft
    VOID = (2.6, 7.0, 12.4, 39.0)
    STAIR_NW = (2.3, 7.3, 48.1, 51.9)
    for r in subtract(MAIN, HOLES + [VOID, STAIR_NW]):
        box('CE_slab', M['ceiling'], r[0], r[1], CEIL, SLAB, r[2], r[3])
    # double height: West Addition + void (ceiling 7.0, under the exterior's WA top 6.8 + fascia)
    for r in subtract((-11.5, 7.0, 10.6, 41.0), [(-11.6, -4.4, 10.5, 16.6)]):
        box('CE_high', M['ceiling'], r[0], r[1], HIGH, HIGH + 0.15, r[2], r[3])
    # mezzanine (plan dashed rects: U of strips round the void) = slab pieces above; grey wood soffit + glass balustrade
    for r in ((0.0, 2.6, 10.6, 41.0), (2.6, 7.0, 39.0, 41.0), (2.6, 7.0, 10.6, 12.4)):
        box('CE_mezz_soffit', M['floor_tile'], r[0], r[1], CEIL - 0.03, CEIL, r[2], r[3])
    for a, b in (((7.0, 12.4), (7.0, 39.0)), ((2.6, 12.4), (2.6, 39.0)), ((2.6, 12.4), (7.0, 12.4)), ((2.6, 39.0), (7.0, 39.0)),
                 ((0.0, 10.7), (0.0, 40.9))):
        seg('MZ_fascia', M['trim_white'], a, b, 0.12, CEIL - 0.05, SLAB + 0.05)
        seg('MZ_glass', M['glass'], a, b, 0.03, SLAB, SLAB + 1.05)
        seg('MZ_rail', M['steel'], a, b, 0.07, SLAB + 1.0, SLAB + 1.06)
    # Starbucks open black ceiling (photos 10-12)
    box('CE_sb', M['dark_metal'], P(1022, 740)[0], P(1022, 228)[0], CEIL - 0.04, CEIL - 0.01, P(1253, 0)[1] + 0.25, P(1022, 0)[1])

    # ---------------- columns
    for key, c in J['columns'].items():
        su, sv = c['size_m']
        for (u, v) in c['uv']:
            top = HIGH if key == 'row_H' else CEIL
            mat = M['neu_red'] if key in ('row_e', 'row_m', 'row_H') else (M['wall_paint'] if key == 'market' else M['wood_light'])
            if key == 'starbucks' and v > 2.5 and u > 30: mat = M['navy']
            box('COLUMN', mat, u - su / 2, u + su / 2, L1, top, v - sv / 2, v + sv / 2)
            box('COL_column', None, u - su / 2, u + su / 2, L1, top, v - sv / 2, v + sv / 2)
            if mat is M['neu_red']:   # thin silver joints of the cladding (photo 02)
                for yy in (1.4, 2.65) + ((4.6, 5.85) if top > 4 else ()):
                    box('COLUMN_joint', M['steel'], u - su / 2 - 0.01, u + su / 2 + 0.01, yy, yy + 0.02, v - sv / 2 - 0.01, v + sv / 2 + 0.01)
                if key in ('row_e', 'row_H'):   # white bin cabinet at the base (render 13, photo 06)
                    box('BIN', M['trim_white'], u - su / 2 - 0.55, u - su / 2, L1, L1 + 1.0, v - 0.6, v + 0.6)
                    box('COL_bin', None, u - su / 2 - 0.55, u - su / 2, L1, L1 + 1.0, v - 0.6, v + 0.6)

    # ---------------- closed walls (area 1 boundary, market, corridor, Starbucks, SE corner)
    # r5.2: corridor south side (market west wall) + market north wall clipped; corr_e_info shortened (see VS2)
    wall('WL_corr_s', M['wall_paint'], [(U_W, VS2), (U_A, VS2)])
    wall('WL_corr_e_info', M['wall_paint'], [(U_B, 52.33), wuv('corr_e_info')[0]])
    wall('WL_market_n', M['wall_paint'], [(wuv('market_n')[0][0], VS2 - 0.1), wuv('market_n')[1]])
    wall('WL_market_wend', M['wall_paint'], [(U_W, VS2), wuv('market_w')[-1]])
    for k in ('corr_ne', 'market_e', 'hall_w', 'shops_back_a', 'shops_back_b', 'shops_mid', 'shops_end',
              'sb_top', 'sb_s', 'hall_se', 'sw_vest_w'):
        wall('WL_' + k, M['wall_paint'], wuv(k))
    # north party liner (r5.1): straight at v 57.33 (face 57.255), inside the exterior's north wall (v 57.41-57.83);
    # gaps = NU tunnel portal (open, closed door behind) + Campus Store glass front (see build_nw)
    wall_gaps('WL_party', M['wall_paint'], (2.45, VLIN), (30.99, VLIN),
              [(TUN[0] - 2.45, TUN[1] - 2.45, 2.9, None, False), (STORE[0] - 2.45, STORE[1] - 2.45, 2.6, M['glass'], True)], t=0.15)
    # Starbucks west wall: purple in the lounge (photo 11)
    a, b = wuv('sb_w'); mid = P(1022, 450)
    wall('WL_sbw', M['wall_paint'], [a, mid, b]); seg('WL_sbw_face', M['purple'], add(mid, (0, -0.11)), add(b, (0, -0.11)), 0.02, L1, CEIL)
    # diagonal wall hall -> Starbucks with the double doorway (open)
    a, b = wuv('sb_diag'); L = seglen(a, b)
    d0 = seglen(a, P(1035, 795)); d1 = seglen(a, P(1070, 836))
    wall_gaps('WL_sbdiag', M['wall_paint'], a, b, [(d0, d1, 2.6, None, False)])
    # band south wall toward the NW court (plan y 893) with the plan's two double doors (closed glass)
    bs = wuv('band_s'); wall('WL_band_s', M['wall_paint'], bs[:3])
    gaps = []
    for x0, x1 in W['band_s']['doors_px_x']:
        g0, g1 = sorted([seglen(bs[2], P(x0, 893)), seglen(bs[2], P(x1, 893))])
        gaps.append((g0, g1, 2.4, M['glass'], True))
    wall_gaps('WL_band_s', M['wall_paint'], bs[2], bs[3], gaps)
    wall('WL_wa_n', M['wall_paint'], wuv('wa_n_liner'))
    # kiosk (closed box)
    k = wuv('kiosk'); us = [p[0] for p in k]; vs = [p[1] for p in k]
    box('KIOSK', M['trim_white'], min(us), max(us), L1, L1 + 2.6, min(vs), max(vs)); box('COL_kiosk', None, min(us), max(us), L1, L1 + 2.6, min(vs), max(vs))
    box('KIOSK_band', M['neu_red'], min(us) - 0.02, max(us) + 0.02, L1 + 2.2, L1 + 2.45, min(vs) - 0.02, max(vs) + 0.02)

    build_shops(wuv)
    build_dining(Dn)
    build_nw(wuv)
    build_atm()
    build_market()
    build_starbucks()
    build_sw()
    build_furniture()

# ------------------------------------------------------------------ food-court shops (photo 06)
SHOPS_A = [('TACO BELL', 1, 2), ('UBURGER', 3, 4), ('boost', 4, 4.5), ('KITCHEN', 4.5, 5), ('POPEYES', 5, 6), (None, 6, 7)]
def build_shops(wuv):
    F = wuv('shops_front_a'); B = wuv('shops_back_a')
    Fb = wuv('shops_front_b'); Bb = wuv('shops_back_b')
    def pt(L, t):
        i = int(t); f = t - i
        return L[i] if i >= len(L) - 1 else frac(L[i], L[i + 1], f)
    # counters along every front segment (red front, steel top) + fascia above + menu boards
    for Fl, Bl in ((F, B), (Fb, Bb)):
        for i in range(len(Fl) - 1):
            a, b = Fl[i], Fl[i + 1]
            if Fl is F and i == 0:      # (300,612)-(345,612): return wall, closed
                wall('SH_return', M['wall_paint'], [a, b]); continue
            off = left(a, b, 0.35)      # counter body sits just behind the front line (toward the kitchen)
            seg('SH_counter', M['neu_red'], add(a, off), add(b, off), 0.6, L1, L1 + 1.0)
            seg('SH_top', M['steel'], add(a, off), add(b, off), 0.66, L1 + 1.0, L1 + 1.05)
            seg('SH_kick', M['floor_dark'], add(a, off, 0.17), add(b, off, 0.17), 0.06, L1, L1 + 0.25)
            seg('COL_SH_counter', None, add(a, off), add(b, off), 0.6, L1, L1 + 2.0)
            seg('SH_fascia', M['wall_paint'], add(a, off), add(b, off), 0.25, 2.75, CEIL)
            seg('SH_cove', M['light'], add(a, off, 1.4), add(b, off, 1.4), 0.05, 2.72, 2.75)
            # menu boards hang behind the counter (photo 06)
            L = seglen(a, b); n = max(1, int(L / 1.6))
            for k in range(n):
                p0 = frac(a, b, (k + 0.15) / n); p1 = frac(a, b, (k + 0.85) / n)
                seg('SH_menu', M['sign_bg'], add(p0, off, 4.0), add(p1, off, 4.0), 0.05, 2.0, 2.6)
                seg('SH_menu_glow', M['light'], add(p0, off, 3.9), add(p1, off, 3.9), 0.02, 2.4, 2.55)
            # kitchen: dark back wall face + steel equipment line
            pa, pb = Bl[i], Bl[i + 1]
            seg('SH_kitchen', M['floor_dark'], add(pa, left(pa, pb, -0.12)), add(pb, left(pa, pb, -0.12)), 0.03, L1, 2.75)
            seg('SH_equip', M['steel'], frac(a, pa, 0.72), frac(b, pb, 0.72), 0.6, L1, L1 + 0.95)
        # dividers between shops (each front vertex to its back vertex)
        for i in range(1, len(Fl) - 1):
            wall('SH_div', M['wall_paint'], [Fl[i], Bl[i]])
        wall('SH_div', M['wall_paint'], [Fl[-1], Bl[-1]])
        if Fl is Fb: wall('SH_div', M['wall_paint'], [Fl[0], Bl[0]])
    # extra dividers inside the long segment 488->606 (boost | Kitchen) and the right group (3 shops)
    m = frac(F[4], F[5], 0.5); mb = frac(B[4], B[5], 0.5); wall('SH_div', M['wall_paint'], [m, mb])
    for t in (1 / 3, 2 / 3): wall('SH_div', M['wall_paint'], [frac(Fb[0], Fb[1], t), frac(Bb[0], Bb[1], t)])
    # names: readable ones only (photos 05, 06); the rest stay plain panels
    face = (-1.0, 0.0)
    names = [(frac(F[1], F[2], 0.5), 'TACO BELL'), (frac(F[3], F[4], 0.5), 'UBURGER'), (frac(F[4], F[5], 0.25), 'boost'),
             (frac(F[4], F[5], 0.75), 'KITCHEN'), (frac(F[5], F[6], 0.5), 'POPEYES')]
    for p, s in names:
        q = add(p, (0.2, 0))
        if s == 'UBURGER':      # red oval sign (photo 06)
            box('SH_sign_bg', M['neu_red'], q[0] - 0.03, q[0] + 0.02, 3.0, 3.55, q[1] - 1.3, q[1] + 1.3)
            q = add(q, (-0.04, 0))
        text('SH_name', M['sign_text'] if s in ('UBURGER',) else M['neu_red'] if s == 'POPEYES' else M['sign_bg'], s, q, 3.08, face, 0.38)

# ------------------------------------------------------------------ dining (area 4), West Addition, green stair
def build_dining(Dn):
    C = M['carpet']
    pu = lambda k, i: Dn[k]['uv'][i]
    # carpet: band between row_m and row_H + the WA
    u_band0 = P(0, 897)[0] - 0.5
    for r in ((0.0, u_band0, 10.6, 41.0),):
        box('FL_carpet', C, r[0], r[1], L1, L1 + 0.006, r[2], r[3])
    for r in ((-11.4, 0.0, 16.6, 40.85), (-4.3, 0.0, 10.7, 16.6)):
        box('FL_carpet', C, r[0], r[1], L1 - 0.1, L1 + 0.006, r[2], r[3])
    # levels from the plan: pit (dashed rect) + band at L1; rims + bump at RIM (street doors)
    (pu0, pv0), (pu1, pv1) = pu('pit_px', 0), pu('pit_px', 1)       # px (477,1097) -> (892,1192)
    pit_u_top, pit_u_bot = pu0, pu1                                   # ~ -0.9, ~ -5.2
    pit_v_n, pit_v_s = pv0, pv1                                       # ~ 35.0 (north side), ~ 16.3 (south side)
    ramp_v1, ramp_v0 = P(362, 0)[1], P(385, 0)[1]                     # ramp lane (plan 'DN' along the north glass)
    ramp_u_hi, ramp_u_lo = P(0, 1028)[0], P(0, 1170)[0]
    U_STEP_TOP = pit_u_bot                                            # bump steps: top edge at the 'DN' line y 1192
    U_STEP_BOT = U_STEP_TOP + 4 * GOING
    # raised zones (RIM): bump + rims, clipped to the exterior's WA glass
    vbump0, vbump1 = 16.6, P(462, 0)[1]
    RIMS = [('bump', -11.4, U_STEP_TOP, vbump0, vbump1),
            ('rim_l_s', -11.4, -4.2, pit_v_n, 40.85),
            ('rim_l_n', -4.2, pit_u_top, pit_v_n, ramp_v0 - 0.1),
            ('rim_r', -4.3, -0.9 - 4 * GOING, 10.75, pit_v_s)]
    for n, u0, u1, v0, v1 in RIMS:
        walk(n, u0, u1, v0, v1, RIM)
        box('FL_rim', C, u0, u1, L1, RIM, v0, v1)
    # bump steps DN into the pit (plan line y 1192, x 485-913)
    steps('ST_bump', U_STEP_TOP, +1, vbump0 + 0.05, pit_v_n - 0.05, C)
    # right rim: steps DN toward the band (photo 02 riser + rail at H column 883)
    steps('ST_rimr', -0.9 - 4 * GOING, +1, 10.8, pit_v_s - 0.05, C)
    # (r5.1: the r5 left-rim steps were inferred, not drawn on the plan -> removed; the north rim is reached by the WA
    #  ramp and from the bump)
    guard('GR_riml_e', (pit_u_top, pit_v_n), (U_STEP_TOP + 0.05, pit_v_n), RIM)
    guard('GR_riml_n', (pit_u_top, pit_v_n), (pit_u_top, ramp_v0 - 0.1), RIM)
    guard('GR_ramp_e', (-4.2, ramp_v0 - 0.05), (ramp_u_hi, ramp_v0 - 0.05), L1 + 0.0)
    guard('GR_rimr_w', (-0.9 - 4 * GOING, pit_v_s), (-4.3, pit_v_s), RIM)
    guard('GR_bump_n', (U_STEP_TOP, vbump0), (-4.3, vbump0), RIM)
    # ramp along the north glass (plan 'DN', px 362-385 x 1028-1170): L1 at the hall end -> RIM at the WA end
    ramp('ramp_wa', (ramp_u_hi, (ramp_v0 + ramp_v1) / 2), (ramp_u_lo, (ramp_v0 + ramp_v1) / 2), ramp_v1 - ramp_v0, L1, RIM)
    walk('ramp_end', -4.2 - 0.0, ramp_u_lo + 0.01, ramp_v0, 40.85, RIM)
    n = 8
    for k in range(n):
        ua = ramp_u_hi + (ramp_u_lo - ramp_u_hi) * k / n; ub = ramp_u_hi + (ramp_u_lo - ramp_u_hi) * (k + 1) / n
        box('RAMP', M['wall_paint'], min(ua, ub), max(ua, ub), L1, L1 + (RIM - L1) * (k + 1) / n, ramp_v0, ramp_v1)
    seg('COL_ramp_glassside', None, (ramp_u_hi, 40.95), (-11.4, 40.95), 0.2, L1, 3.0)
    for v in (ramp_v1 + 0.05,):
        for k in range(n):
            ua = ramp_u_hi + (ramp_u_lo - ramp_u_hi) * k / n; ub = ramp_u_hi + (ramp_u_lo - ramp_u_hi) * (k + 1) / n
            yk = L1 + (RIM - L1) * (k + 0.5) / n + 0.9
            box('RAMP_rail', M['steel'], min(ua, ub), max(ua, ub), yk - 0.04, yk, v - 0.025, v + 0.025)
    # pendant discs over the dining (photos 02, 05) + downlights
    for v in (14.0, 19.0, 24.0, 29.0, 34.0, 38.5):
        for u in (-2.5, -6.5, -9.5):
            if not (v < 16.6 and u < -4.3): inst('disc', u, v, 3.9)
    # green glass stair (photo 03): flight 1 (foot at the plan 'UP', px 455,880) rising west to the landing, then
    # flight 2 north to the left mezzanine strip (slab edge v 39.0); flight 2 is visual + gated (2nd floor out of scope)
    f1_u0, f1_u1 = 9.0, 5.1; sv0, sv1 = 34.7, 36.2
    land_u0, land_u1 = 3.3, 5.1; Y1 = 2.30
    ramp('gs_f1', (f1_u0, (sv0 + sv1) / 2), (f1_u1, (sv0 + sv1) / 2), sv1 - sv0, L1, Y1)
    walk('gs_landing', land_u0, land_u1, sv0, sv1, Y1)
    nr = 13
    for k in range(nr):
        ua = f1_u0 - (f1_u0 - f1_u1) * k / nr; ub = f1_u0 - (f1_u0 - f1_u1) * (k + 1) / nr
        yk = L1 + (Y1 - L1) * (k + 1) / nr
        box('GS_tread', M['glass'], ub, ua, yk - 0.05, yk, sv0, sv1)
        box('GS_tread_glow', M['accent_mint'], ub, ub + 0.03, yk - 0.05, yk - 0.01, sv0, sv1)
    box('GS_landing', M['glass'], land_u0, land_u1, Y1 - 0.08, Y1, sv0, sv1)
    box('GS_landing_glow', M['accent_mint'], land_u0, land_u1, Y1 - 0.11, Y1 - 0.08, sv0, sv1)
    nr2 = 12; f2_v0, f2_v1 = sv1, 39.0
    for k in range(nr2):
        va = f2_v0 + (f2_v1 - f2_v0) * k / nr2; vb = f2_v0 + (f2_v1 - f2_v0) * (k + 1) / nr2
        yk = Y1 + (SLAB - Y1) * (k + 1) / nr2
        box('GS_tread', M['glass'], land_u0, 4.6, yk - 0.05, yk, va, vb)
        box('GS_tread_glow', M['accent_mint'], land_u0, 4.6, yk - 0.05, yk - 0.01, va, va + 0.03)
    # stringers + glass balustrades
    for v in (sv0 - 0.05, sv1 + 0.05):
        for k in range(nr):
            ua = f1_u0 - (f1_u0 - f1_u1) * k / nr; ub = f1_u0 - (f1_u0 - f1_u1) * (k + 1) / nr; yk = L1 + (Y1 - L1) * (k + 1) / nr
            box('GS_stringer', M['steel'], ub, ua, yk - 0.3, yk - 0.05, v - 0.04, v + 0.04)
            box('GS_balus', M['glass'], ub, ua, yk, yk + 1.0, v - 0.015, v + 0.015)
            box('GS_hand', M['steel'], ub, ua, yk + 0.95, yk + 1.0, v - 0.03, v + 0.03)
        seg('COL_gs_side', None, (f1_u0 + 0.3, v), (land_u0, v), 0.15, L1, Y1 + 1.8)
    for u in (land_u0 - 0.05, 4.65):
        for k in range(nr2):
            va = f2_v0 + (f2_v1 - f2_v0) * k / nr2; vb = f2_v0 + (f2_v1 - f2_v0) * (k + 1) / nr2; yk = Y1 + (SLAB - Y1) * (k + 1) / nr2
            box('GS_stringer', M['steel'], u - 0.04, u + 0.04, yk - 0.3, yk - 0.05, va, vb)
            box('GS_balus', M['glass'], u - 0.015, u + 0.015, yk, yk + 1.0, va, vb)
    box('GS_under', M['steel'], land_u0, land_u1, Y1 - 0.4, Y1 - 0.11, sv0 + 0.1, sv1 - 0.1)
    seg('COL_gs_landing_w', None, (land_u0 - 0.1, sv0), (land_u0 - 0.1, sv1), 0.15, Y1 - 0.5, Y1 + 1.8)
    # closed glass gate at the foot of flight 2 (2nd floor not built in r5)
    seg('GS_gate', M['glass'], (land_u0, sv1 + 0.02), (4.6, sv1 + 0.02), 0.04, Y1, Y1 + 1.05)
    seg('GS_gate_frame', M['steel'], (land_u0, sv1 + 0.02), (4.6, sv1 + 0.02), 0.06, Y1 + 1.0, Y1 + 1.06)
    seg('COL_gs_gate', None, (land_u0 - 0.1, sv1 + 0.05), (land_u1, sv1 + 0.05), 0.15, Y1 - 0.5, Y1 + 1.8)
    # block walking under flight 1's high end / landing
    seg('COL_gs_under', None, (f1_u1 + 0.8, sv0 + 0.2), (land_u0, sv0 + 0.2), 0.1, L1, Y1 - 0.6)
    seg('COL_gs_under2', None, (f1_u1 + 0.8, sv1 - 0.2), (land_u0, sv1 - 0.2), 0.1, L1, Y1 - 0.6)
    seg('COL_gs_under3', None, (land_u0, sv0 + 0.2), (land_u0, 39.0), 0.1, L1, 2.0)

# ------------------------------------------------------------------ NW: corridor (08/09), canopy vestibule, 180-deg stair
def W_doors(key):
    return J['walls'][key].get('doors_px_y', [])

def build_nw(wuv):
    """r5.1 corridor, after the user's walk-through: enter at the red-canopy 'diamond' (steps down inside) -> on the LEFT
    (north wall): NU tunnel portal to Ell Hall, Campus Store (BOOKSTORE, photo 08), info desk + map walls (photos 08/09)
    -> exit vestibule at the east end (plan px 25-100 x 232-405), exterior glass facing Mugar Life Sciences."""
    D = M['floor_dark']
    cu0 = P(0, 1027)[0]
    ui, uo = P(0, 405)[0], P(0, 232)[0]                   # exit vestibule inner glass ~31.0, outer glass ~38.8
    cv0 = P(100, 0)[1]                                     # 52.3
    vxn = P(25, 0)[1]                                      # vestibule north wall ~55.7
    box('FL_corr', D, cu0, U_W, L1, L1 + 0.006, cv0, VF)
    box('FL_corr', D, U_W, U_B, L1, L1 + 0.006, VS2 + 0.1, VF)
    box('FL_corr', D, U_B, ui, L1, L1 + 0.006, cv0, VF)
    box('FL_exit', M['floor_tile'], ui, uo, L1, L1 + 0.006, cv0, vxn)
    for k, (u, v, lu, mat) in enumerate([(8.0, 54.2, 2.5, 'neu_red'), (12.5, 52.0, 1.6, 'floor_tile'), (15.0, 54.6, 3.0, 'neu_red'),
                                         (17.5, 51.4, 2.2, 'neu_red'), (19.5, 53.0, 2.2, 'floor_tile'), (22.5, 55.2, 2.8, 'neu_red'),
                                         (24.0, 51.2, 2.5, 'floor_tile'), (26.0, 53.4, 2.5, 'neu_red'), (29.0, 55.0, 1.6, 'floor_tile')]):
        box('FL_stripe', M[mat], u - lu / 2, u + lu / 2, L1, L1 + 0.009, v - 0.2, v + 0.2)
    # dropped white ceiling + red bands along both sides (photos 08/09), following the r5.2 width; vestibule ceiling
    box('CE_corr', M['ceiling'], cu0, U_W, 3.3, 3.35, cv0 - 1.0, VLIN)
    box('CE_corr', M['ceiling'], U_W, U_B, 3.3, 3.35, VS2, VLIN)
    box('CE_corr', M['ceiling'], U_B, ui, 3.3, 3.35, cv0 - 1.0, VLIN)
    box('CE_corr_red', M['neu_red'], cu0 + 2.0, ui, 3.0, 3.3, VF - 1.0, VF)
    for u0_, u1_, v0_ in ((cu0 + 2.0, U_W, cv0), (U_W, U_A, VS2 + 0.1), (U_B, ui, cv0)):
        box('CE_corr_red', M['neu_red'], u0_, u1_, 3.0, 3.3, v0_, v0_ + 1.0)
    for k in range(6):
        u = cu0 + 3.0 + k * 4.2
        rows = (52.6, 55.2) if U_W + 1.5 < u < U_A - 1.5 else (54.6,)
        for vr in rows:
            box('CE_corr_strip', M['light'], u - 1.5, u + 1.5, 3.28, 3.3, vr, vr + 0.12)
    box('CE_exit', M['ceiling'], ui, uo, 3.0, 3.05, cv0, vxn)
    # ---- north wall, west -> east (left-hand side walking from the diamond)
    # (1) NU tunnel portal to Ell Hall: open red-framed portal; the tunnel heads north (+v, toward Ell Hall ~60 m away,
    #     past Blackman); it is not built yet -> closed double door 0.1 m behind the liner face (exterior wall behind)
    t0, t1 = TUN
    for uu in (t0, t1):
        box('TUN_jamb', M['neu_red'], uu - 0.2, uu + 0.2, L1, 2.9, VF - 0.12, VLIN + 0.06)
    box('TUN_head', M['neu_red'], t0 - 0.2, t1 + 0.2, 2.9, 3.3, VF - 0.12, VLIN + 0.06)
    box('TUN_door', M['dark_metal'], t0 + 0.2, t1 - 0.2, L1, 2.9, VLIN + 0.02, VLIN + 0.07)
    for uu in ((t0 + t1) / 2 - 0.75, (t0 + t1) / 2 + 0.75):
        box('TUN_door_glass', M['glass'], uu - 0.55, uu + 0.55, L1 + 0.9, 2.5, VLIN + 0.0, VLIN + 0.02)
    box('TUN_floor', M['floor_dark'], t0 + 0.2, t1 - 0.2, L1, L1 + 0.006, VF, VLIN + 0.02)
    seg('COL_tun_door', None, (t0, VLIN), (t1, VLIN), 0.2, L1, 3.0)
    # (2) Campus Store glass front (gap glass in the liner): mullions, closed double door, BOOKSTORE sign (photo 08),
    #     shallow lit display behind the glass (the exterior party wall is right behind)
    s0, s1 = STORE
    box('BK_back', M['light'], s0, s1, L1, 2.6, VLIN + 0.05, VLIN + 0.07)
    for k in range(4):
        box('BK_shelf', M['wood'], s0 + 0.2, s1 - 0.2, 0.6 + k * 0.5, 0.64 + k * 0.5, VLIN + 0.035, VLIN + 0.05)
        for j in range(9):
            uu = s0 + 0.4 + j * (s1 - s0 - 0.8) / 8
            if (j + k) % 3: box('BK_goods', M[('neu_red', 'teal', 'sign_bg', 'accent_green')[(j + 2 * k) % 4]], uu - 0.18, uu + 0.18, 0.64 + k * 0.5, 0.92 + k * 0.5, VLIN + 0.035, VLIN + 0.048)
    for uu in [s0 + (s1 - s0) * t for t in (0.0, 0.25, 0.75, 1.0)]:
        box('BK_mull', M['steel'], uu - 0.04, uu + 0.04, L1, 2.6, VLIN - 0.06, VLIN + 0.03)
    um = (s0 + s1) / 2
    for (x0_, x1_, y0_, y1_) in ((um - 0.95, um - 0.89, L1, 2.25), (um + 0.89, um + 0.95, L1, 2.25), (um - 0.03, um + 0.03, L1, 2.25),
                                 (um - 0.95, um + 0.95, 2.19, 2.25), (um - 0.95, um + 0.95, 1.05, 1.09)):
        box('BK_door', M['steel'], x0_, x1_, y0_, y1_, VLIN - 0.07, VLIN - 0.03)
    box('BK_door_glass', M['glass'], um - 0.85, um + 0.85, L1 + 0.1, 2.15, VLIN - 0.09, VLIN - 0.07)
    box('BK_fascia', M['wall_paint'], s0 - 0.2, s1 + 0.2, 2.6, 3.0, VF - 0.06, VF)
    text('BK_name', M['sign_bg'], 'BOOKSTORE', (um - 1.2, VF - 0.07), 2.68, (0, -1), 0.24)
    # (3) teal "i" pillar + white info desk (photos 08/09)
    pi0, pi1 = 16.6, 17.5
    box('INFO_pillar', M['teal'], pi0, pi1, L1, 3.3, VF - 0.9, VF)
    box('COL_info_pillar', None, pi0, pi1, L1, 3.0, VF - 0.9, VF)
    wdisc('INFO_i_disc', M['trim_white'], (pi0 + pi1) / 2, VF - 0.9, 1.85, 0.36, (0, -1), 0.01)
    box('INFO_i', M['teal'], (pi0 + pi1) / 2 - 0.05, (pi0 + pi1) / 2 + 0.05, 1.55, 1.95, VF - 0.93, VF - 0.91)
    box('INFO_i', M['teal'], (pi0 + pi1) / 2 - 0.05, (pi0 + pi1) / 2 + 0.05, 2.02, 2.12, VF - 0.93, VF - 0.91)
    d0, d1, dv0, dv1 = 17.9, 22.6, VF - 1.75, VF - 1.05
    box('INFO_desk', M['trim_white'], d0, d1, L1, L1 + 1.1, dv0, dv1)
    cyl('INFO_desk_end', M['trim_white'], d0, (dv0 + dv1) / 2, 0.35, L1, L1 + 1.1, 12)
    box('INFO_desk_cove', M['light'], d0, d1, L1 + 0.02, L1 + 0.06, dv0 - 0.02, dv0)
    box('COL_info_desk', None, d0 - 0.35, d1, L1, L1 + 1.1, dv0, dv1)
    # (4) teal patterned map wall with a red column (photo 08)
    m0, m1 = pi1, 23.2
    box('MAP_wall', M['teal'], m0, m1, L1, 3.0, VF - 0.03, VF)
    for k in range(10):
        uu = m0 + 0.3 + k * (m1 - m0 - 0.6) / 9
        box('MAP_street', M['wall_paint'], uu - 0.03, uu + 0.03, 0.9 + 0.1 * (k % 3), 2.8, VF - 0.045, VF - 0.03)
    for y in (1.2, 1.7, 2.3):
        box('MAP_street', M['wall_paint'], m0 + 0.2, m1 - 0.2, y, y + 0.04, VF - 0.045, VF - 0.03)
    box('MAP_col', M['neu_red'], 20.4, 21.0, L1, 3.3, VF - 0.35, VF)
    box('COL_map_col', None, 20.4, 21.0, L1, 3.0, VF - 0.35, VF)
    # (5) dark circles wall above a maple counter + wood panel (photo 09)
    g0, g1 = 23.4, 27.2
    box('INFO_circles', D, g0, g1, L1 + 1.0, 3.0, VF - 0.03, VF)
    for k in range(6):
        u = g0 + 0.5 + (g1 - g0 - 1.0) * k / 5; y = 1.6 + 0.5 * (k % 3)
        wdisc('INFO_ring', M['wall_paint'], u, VF, y, 0.42, (0, -1), 0.035, 12)
        wdisc('INFO_ring', D, u, VF, y, 0.36, (0, -1), 0.045, 12)
    box('INFO_counter', M['wood_light'], g0, g1, L1, L1 + 1.0, VF - 0.65, VF)
    box('COL_info_counter', None, g0, g1, L1, L1 + 1.0, VF - 0.65, VF)
    box('INFO_woodpanel', M['wood_light'], g1, g1 + 0.6, L1, 3.0, VF - 0.05, VF)
    # (6) big circular campus map on teal (photo 09; stylised impression only)
    b0, b1 = 27.8, 30.8
    box('MAP2_wall', M['teal'], b0, b1, L1, 3.0, VF - 0.03, VF)
    mc = (b0 + b1) / 2
    wdisc('MAP2_disc', M['sign_bg'], mc, VF, 1.6, 1.25, (0, -1), 0.04, 20)
    for y in (1.0, 1.35, 1.7, 2.05):
        w = math.sqrt(max(0.0, 1.2 ** 2 - (y - 1.6) ** 2))
        box('MAP2_street', M['wall_paint'], mc - w, mc + w, y, y + 0.03, VF - 0.06, VF - 0.045)
    for du in (-0.7, 0.0, 0.7):
        h = math.sqrt(max(0.0, 1.2 ** 2 - du ** 2))
        box('MAP2_street', M['wall_paint'], mc + du - 0.015, mc + du + 0.015, 1.6 - h, 1.6 + h, VF - 0.06, VF - 0.045)
    # ---- exit vestibule (plan px 25-100 x 232-405): inner glass screen with a doorway, exterior glass + exit door
    #      (faces east = Mugar Life Sciences; Dodge Hall's ramp on its left). Daylight panel behind the exterior glass
    #      (the exterior module continues the building there, see requests.md).
    a, b = wuv('exit_inner')            # (ui, 55.75) -> (ui, 52.35)
    wall_gaps('VX_inner', M['steel'], a, b, [(0.0, 1.4, None, M['glass'], True), (1.4, 2.6, 2.6, None, False), (2.6, seglen(a, b), None, M['glass'], True)], y1=3.0, t=0.08)
    a, b = wuv('exit_outer')
    wall_gaps('VX_outer', M['steel'], a, b, [(0.0, 1.0, None, M['glass'], True), (1.0, 2.6, 2.4, M['glass'], True), (2.6, seglen(a, b), None, M['glass'], True)], y1=3.0, t=0.08)
    pd = frac(a, b, 1.8 / seglen(a, b))
    box('VX_door_bar', M['steel'], pd[0] - 0.1, pd[0] - 0.06, 1.0, 1.05, pd[1] - 0.7, pd[1] + 0.7)
    box('VX_daylight', M['light'], uo + 0.5, uo + 0.55, L1, 3.0, cv0, vxn)
    box('VX_exit_sign', M['accent_green'], ui - 0.1, ui - 0.05, 2.65, 2.9, (cv0 + vxn) / 2 - 0.3, (cv0 + vxn) / 2 + 0.3)
    for key, mat in (('exit_vest_n', M['wood']), ('exit_vest_s', M['wood'])):
        a, b = wuv(key); L = seglen(a, b)
        gaps = []
        for y0_, y1_ in W_doors(key):
            g = sorted([abs(P(0, y0_)[0] - a[0]), abs(P(0, y1_)[0] - a[0])])
            gaps.append((g[0], g[1], 2.2, mat, True))
        wall_gaps('WL_' + key, M['wall_paint'], a, b, gaps, y1=3.0)
    # ---- canopy vestibule (plan 'diamond', clipped to the exterior E1 face u 2.3): landing 4 risers up (RIM), steps
    #      down into the corridor through the glass screen's opening (user: "the door with the sunken stairs")
    vu = P(0, 983)[0]
    walk('vest', 2.5, vu, 52.0, VF - 0.05, RIM)
    box('FL_vest', M['floor_tile'], 2.5, vu, L1, RIM, 52.0, VF)
    steps('ST_vest', vu, +1, 53.0, 55.4, M['floor_tile'])
    seg('VS_glass', M['glass'], (vu, 51.95), (vu, 53.0), 0.04, L1, 3.0)
    seg('VS_glass', M['glass'], (vu, 55.4), (vu, VF), 0.04, L1, 3.0)
    seg('COL_VS', None, (vu, 51.95), (vu, 53.0), 0.15, L1 - 0.6, 2.5); seg('COL_VS', None, (vu, 55.4), (vu, VF), 0.15, L1 - 0.6, 2.5)
    seg('VS_head', M['steel'], (vu, cv0), (vu, VF), 0.08, 3.0, 3.3)
    # E1 inner liner with the canopy doorway (exterior door v 50.3-53.7; only 51.9-53.7 is clear of the stair)
    wall_gaps('WL_e1', M['wall_paint'], (2.45, cv0), (2.45, VF), [(0.0, 53.7 - cv0, 3.35, M['glass'], False)], t=0.15)
    # 180-deg two-flight stair next to the canopy entrance (plan grey stair, px 100-185 x 917-1090; clipped to u >= 2.3)
    u0, u1, v0, v1 = 2.35, 7.3, 48.1, 51.9
    wall('NS_wall', M['wall_paint'], [(u1, v0), (u0, v0)], y1=6.6)
    wall('NS_wall', M['wall_paint'], [(u0, v1), (u1, v1)], y1=6.6)
    wall('NS_wall', M['wall_paint'], [(u0 + 0.1, v0), (u0 + 0.1, v1)], y1=6.6)
    dv0, dv1 = P(137, 0)[1], P(117, 0)[1]
    wall_gaps('NS_front', M['wall_paint'], (u1, v0), (u1, v1), [(dv0 - v0, dv1 - v0, 2.4, None, False)], y1=6.6)
    box('NS_ceiling', M['ceiling'], u0, u1, 6.6, 6.7, v0, v1)
    vm = (v0 + v1) / 2
    YM = 2.15
    # flight A (entry side, v vm..v1): rises -u from u 6.3 (L1) to 3.5 (YM); mid landing u 2.45..3.5; flight B (v v0..vm)
    # rises +u to the upper landing at F1 4.3 with a closed door (2nd floor out of scope)
    ramp('ns_a', (6.3, (vm + v1) / 2), (3.5, (vm + v1) / 2), v1 - vm - 0.15, L1, YM)
    walk('ns_mid', 2.45, 3.5, v0 + 0.1, v1 - 0.1, YM)
    ramp('ns_b', (3.5, (v0 + vm) / 2), (6.3, (v0 + vm) / 2), vm - v0 - 0.15, YM, SLAB)
    walk('ns_top', 6.3, u1 - 0.1, v0 + 0.1, vm - 0.05, SLAB)
    for (ua, ub, ya, yb, va, vb) in ((6.3, 3.5, L1, YM, vm + 0.08, v1 - 0.1), (3.5, 6.3, YM, SLAB, v0 + 0.1, vm - 0.08)):
        nrr = 10
        for k in range(nrr):
            pa = ua + (ub - ua) * k / nrr; pb = ua + (ub - ua) * (k + 1) / nrr; yk = ya + (yb - ya) * (k + 1) / nrr
            box('NS_tread', M['floor_tile'], min(pa, pb), max(pa, pb), yk - 0.2, yk, va, vb)
    box('NS_mid', M['floor_tile'], 2.45, 3.5, YM - 0.25, YM, v0 + 0.1, v1 - 0.1)
    box('NS_top', M['floor_tile'], 6.3, u1 - 0.1, SLAB - 0.3, SLAB, v0 + 0.1, vm - 0.05)
    box('NS_div', M['wall_paint'], 3.5, 6.3, L1, SLAB + 1.0, vm - 0.06, vm + 0.06)
    seg('COL_ns_div', None, (3.5, vm), (6.3, vm), 0.12, L1, SLAB + 1.8)
    seg('COL_ns_div2', None, (6.3, vm), (u1, vm), 0.12, SLAB - 0.4, SLAB + 1.8)
    guard('GR_ns_top', (6.3, vm - 0.05), (u1 - 0.15, vm - 0.05), SLAB)
    box('NS_door', M['wood'], u1 - 0.2, u1 - 0.12, SLAB, SLAB + 2.1, v0 + 0.3, vm - 0.3)    # closed door to the 2nd floor
    box('NS_rail', M['steel'], 3.5, 6.3, SLAB + 0.15, SLAB + 0.2, vm - 0.1, vm - 0.07)
    seg('COL_ns_div3', None, (6.3, vm), (u1, vm), 0.12, L1, 2.6)                             # no walking under the top landing

# ------------------------------------------------------------------ market (area 5)
def build_market():
    MF = J['market_fix']
    f = lambda k: [tuple(p) for p in MF[k]['uv']]
    a, b = f('shelf_long')
    a = frac(a, b, (a[1] - (VS2 - 1.0)) / (a[1] - b[1]))        # r5.2: clipped behind the moved corridor wall
    L = seglen(a, b); n = int(L / 1.25)
    for k in range(n):
        p = frac(a, b, (k + 0.5) / n); e = unit(a, b)
        inst('shelf', p[0], p[1], L1, math.atan2(e[1], e[0]))
    seg('COL_mk_shelf', None, a, b, 0.6, L1, 1.8)
    MOVED = {'display_c1': ((19.5, 47.4), (20.9, 48.9)), 'display_c2': ((16.4, 46.3), (17.8, 47.2)),
             'counter_l': ((14.2, 48.3), (16.0, 49.1))}          # r5.2: shifted out of the widened corridor
    for key in ('display_c1', 'display_c2', 'counter_l'):
        (ua, va), (ub, vb) = MOVED[key]
        box('MK_' + key, M['wood'] if key != 'counter_l' else M['wall_paint'], min(ua, ub), max(ua, ub), L1, L1 + 0.95, min(va, vb), max(va, vb))
        box('MK_top', M['steel'], min(ua, ub), max(ua, ub), L1 + 0.95, L1 + 0.98, min(va, vb), max(va, vb))
        box('COL_mk', None, min(ua, ub), max(ua, ub), L1, L1 + 1.0, min(va, vb), max(va, vb))
    (pa, pb) = f('checkout')
    a2, b2 = P(234, 730), P(233, 820)
    seg('MK_checkout', M['wood'], P(222, 734), P(240, 818), 1.0, L1, L1 + 1.0)
    seg('MK_checkout_top', M['steel'], P(222, 734), P(240, 818), 1.05, L1 + 1.0, L1 + 1.04)
    seg('COL_mk_checkout', None, P(222, 734), P(240, 818), 1.0, L1, L1 + 1.0)
    # wall shelving along the market's inner west + north walls
    for u in (15.37, 18.65, 21.75):                              # r5.2: against the new wall, between the columns
        inst('shelf', u, VS2 - 0.45, L1, 0.0)
        box('COL_mk_wshelf', None, u - 0.6, u + 0.6, L1, 1.8, VS2 - 0.75, VS2 - 0.1)
    for v in (48.4, 47.0):
        inst('shelf', 24.3, v, L1, math.pi / 2)

# ------------------------------------------------------------------ Starbucks (light-green area; photos 10-12)
def build_starbucks():
    S = J['sb_ring']; cx, cy = S['c_px']
    def ring_pt(r_px, ang):
        return P(cx + r_px * math.cos(math.radians(ang)), cy + r_px * math.sin(math.radians(ang)))
    rc, ro = S['r_counter_px'], S['r_ramp_out_px']
    rm = (rc + ro) / 2; wm = (ro - rc) / SCALE - 0.25
    # floors: beige carpet (lounge), wood near the windows, light tile at the bar platform
    uA, uB = P(0, 228)[0], P(0, 740)[0]
    vW, vS = P(1022, 0)[1], P(1253, 0)[1] + 0.25
    vWood = P(1150, 0)[1]
    box('FL_sb_carpet', M['wood_light'], uB, uA, L1, L1 + 0.006, vWood, vW)
    box('FL_sb_wood', M['wood'], uB, uA, L1, L1 + 0.006, vS, vWood)
    # r5.1 (user + photo 10): the bar platform (RIM) is the raised area behind the ring; the round tan stucco "ring"
    # (plan circle c (1113,389), r 50 px) is the platform's curved parapet, not a counter. LEFT of the ring (north, seen
    # from the lounge) a straight stair; RIGHT (south) the accessible curved ramp between the ring and an outer wall that
    # continues as the platform's west edge to the south wall (the plan's right arc).
    cu, cv = P(cx, cy); R = rc / SCALE
    uE = 33.6                                   # platform west edge north/south of the ring
    vN_ = vW - 0.12                              # platform reaches the purple wall
    plat = [(uE, uA - 0.05, vS, vN_), (cu, uE, vS, 4.6), (32.3, uE, 4.6, 5.5),
            (cu - 1.6, uE, cv - 1.6, cv + 1.6), (cu - 2.1, uE, cv - 0.8, cv + 0.8), (cu - 0.8, uE, cv - 2.1, cv + 2.1)]
    for k, (u0, u1, v0, v1) in enumerate(plat):
        walk('sb_plat', u0, u1, v0, v1, RIM)
        if k < 3: box('FL_sb_plat', M['floor_tile'], u0, u1, L1, RIM, v0, v1)
    cyl('FL_sb_disc', M['floor_tile'], cu, cv, R, L1, RIM, 24)
    def pol(r, phi):                             # uv polar around the ring centre (phi deg: 0 = +u, 90 = +v)
        return (cu + r * math.cos(math.radians(phi)), cv + r * math.sin(math.radians(phi)))
    # ring parapet: phi 25 -> 270 (the half facing the lounge, the stair and the ramp); tan stucco, black cap, tile base
    N = 16
    for k in range(N):
        f0, f1 = 25 + 245 * k / N, 25 + 245 * (k + 1) / N
        p0, p1 = pol(R, f0), pol(R, f1)
        seg('SB_ring', M['wood_light'], p0, p1, 0.25, L1, RIM + 0.45)
        seg('SB_ring_cap', M['dark_metal'], p0, p1, 0.32, RIM + 0.45, RIM + 0.51)
        seg('SB_ring_base', M['floor_dark'], p0, p1, 0.29, L1, L1 + 0.2)
        seg('COL_sb_ring', None, p0, p1, 0.25, L1, RIM + 1.8)
    guard('GR_sb_n', (uE, cv + math.sqrt(R * R - (uE - cu) ** 2)), (uE, 8.8), RIM)
    # ramp: phi 180 (foot, L1, facing the lounge) -> 270 (top, RIM, onto the platform south of the ring), r R+0.15..3.5
    r_in, r_out = R + 0.15, ro / SCALE - 0.1
    rm_, wr = (r_in + r_out) / 2, r_out - r_in
    NR = 18
    for k in range(NR):
        f0, f1 = 180 + 90 * k / NR, 180 + 90 * (k + 1) / NR
        y0, y1 = L1 + (RIM - L1) * k / NR, L1 + (RIM - L1) * (k + 1) / NR
        ramp('sb_ramp', pol(rm_, f0 - 1.5), pol(rm_, f1 + 1.5), wr + 0.1, y0, y1)
        seg('SB_ramp', M['floor_tile'], pol(rm_, f0), pol(rm_, f1), wr + 0.1, L1, y1)
        q0, q1 = pol(r_out + 0.1, f0), pol(r_out + 0.1, f1)
        seg('SB_ramp_wall', M['wood_light'], q0, q1, 0.2, L1, y1 + 0.5)
        seg('SB_ramp_wall_cap', M['dark_metal'], q0, q1, 0.24, y1 + 0.5, y1 + 0.53)
        seg('COL_sb_ramp_wall', None, q0, q1, 0.2, L1, y1 + 1.9)
        for r in (r_in + 0.05, r_out - 0.05):
            seg('SB_hand', M['dark_metal'], pol(r, f0), pol(r, f1), 0.04, (y0 + y1) / 2 + 0.85, (y0 + y1) / 2 + 0.9)
    # outer wall continues as the platform's west edge to the south wall (plan right arc)
    q0, q1 = pol(r_out + 0.1, 270), (cu - 0.05, vS)
    seg('SB_ramp_wall', M['wood_light'], q0, q1, 0.2, L1, RIM + 0.5)
    seg('SB_ramp_wall_cap', M['dark_metal'], q0, q1, 0.24, RIM + 0.5, RIM + 0.55)
    seg('SB_hand', M['dark_metal'], q0, q1, 0.04, RIM + 0.85, RIM + 0.9)
    seg('COL_sb_platform_w', None, q0, q1, 0.2, L1, RIM + 1.8)
    # stair LEFT of the ring: 4 risers from the lounge (L1, west) up onto the platform (east), v 8.8 .. purple wall
    steps('ST_sb', uE, -1, 8.8, vN_, M['floor_tile'])
    # back bar + menu boards (photos 10-12)
    BB = J['sb_bar']
    (ua, va), (ub, vb) = [tuple(p) for p in BB['back_bar']['uv']]
    box('SB_backbar', M['wood'], min(ua, ub), max(ua, ub), RIM, RIM + 0.95, min(va, vb), max(va, vb))
    box('SB_backbar_top', M['dark_metal'], min(ua, ub), max(ua, ub), RIM + 0.95, RIM + 0.99, min(va, vb), max(va, vb))
    box('COL_sb_backbar', None, min(ua, ub), max(ua, ub), RIM, RIM + 1.0, min(va, vb), max(va, vb))
    for k in range(5):
        v = min(va, vb) + 0.5 + k * (abs(vb - va) - 1.0) / 4
        box('SB_menu', M['sign_bg'], uA - 0.25, uA - 0.2, RIM + 1.7, RIM + 2.5, v - 0.45, v + 0.45)
        box('SB_menu_glow', M['light'], uA - 0.27, uA - 0.25, RIM + 2.3, RIM + 2.45, v - 0.35, v + 0.35)
    (ua, va), (ub, vb) = [tuple(p) for p in BB['service']['uv']]
    seg('SB_service', M['wood'], (ua, va), (ub, vb), 0.7, RIM, RIM + 0.95)
    seg('SB_service_top', M['dark_metal'], (ua, va), (ub, vb), 0.76, RIM + 0.95, RIM + 0.99)
    seg('COL_sb_service', None, (ua, va), (ub, vb), 0.7, RIM, RIM + 1.0)
    pc = frac((ua, va), (ub, vb), 0.72)
    box('SB_pastry', M['glass'], pc[0] - 0.35, pc[0] + 0.35, RIM + 0.99, RIM + 1.5, pc[1] - 0.6, pc[1] + 0.6)
    pf = frac((ua, va), (ub, vb), 0.97)
    box('SB_fridge', M['steel'], pf[0] - 0.4, pf[0] + 0.4, RIM, RIM + 2.0, pf[1] - 0.45, pf[1] + 0.35)
    box('SB_fridge_glow', M['light'], pf[0] - 0.42, pf[0] - 0.4, RIM + 0.2, RIM + 1.8, pf[1] - 0.35, pf[1] + 0.25)
    for t in (0.15, 0.35):
        pm = frac((ua, va), (ub, vb), t)
        box('SB_machine', M['steel'], pm[0] - 0.3, pm[0] + 0.3, RIM + 0.99, RIM + 1.45, pm[1] - 0.35, pm[1] + 0.35)
    # siren logos: back wall + on the south glass (flat discs: green disc, white ring, green centre)
    for (u, v, f) in ((uA - 0.12, P(1120, 0)[1], (-1, 0)), (30.4, vS, (0, 1))):
        for r, m, d in ((0.55, M['sb_green'], 0.04), (0.45, M['trim_white'], 0.05), (0.33, M['sb_green'], 0.06)):
            wdisc('SB_siren', m, u, v, 2.6 if f[0] else 2.2, r, f, d)
    # STARBUCKS pillar (navy column at px 1148,382) with vertical letters facing the hall side (-u)
    pu, pv = P(1148, 382)
    for k, ch in enumerate('STARBUCKS'):
        text('SB_letter', M['sign_text'], ch, (pu - 0.45, pv), 2.88 - k * 0.19, (-1, 0), 0.16, 0.02)
    # coffered light-wood canopy over the round counter (photos 10, 12)
    for i in range(3):
        for j in range(3):
            du, dv = (i - 1) * 1.6, (j - 1) * 1.6
            box('SB_coffer', M['wood'], cu + du - 0.75, cu + du + 0.75, 3.15 + 0.12 * ((i + j) % 2), 3.3 + 0.12 * ((i + j) % 2), cv + dv - 0.75, cv + dv + 0.75)
            inst('dl', cu + du, cv + dv, 3.13 + 0.12 * ((i + j) % 2))
    # cylinder pendants elsewhere (black ceiling)
    for (x, y) in ((1100, 520), (1180, 520), (1100, 640), (1200, 640), (1060, 700), (1200, 450)):
        u, v = P(x, y)
        cyl('SB_pendant', M['dark_metal'], u, v, 0.14, 2.9, 3.25, 8); cyl('SB_pendant_lamp', M['light'], u, v, 0.12, 2.88, 2.9, 8)
    # south facade inner liner: windows at the exterior's punched-window positions + the plan's glazed entrance gap +
    # the exterior's door (u 25.4)
    gaps = []
    for uc in (20.0, 30.4, 35.6):
        gaps.append((uc - 0.9 - uB, uc + 0.9 - uB, None, M['glass'], True))
    gaps.append((24.4 - uB, 26.4 - uB, 2.75, M['glass'], True))
    eu0, eu1 = sorted([P(0, 740)[0], P(0, 615)[0]])
    wall_gaps('WL_sb_south', M['wall_paint'], (uB, vS), (uA, vS), [(0.0, eu1 - uB, 3.3, M['glass'], True)] + [g for g in gaps if g[0] > eu1 - uB], t=0.15)
    # lounge (photo 11): purple wall decor along x 1022 (red velvet curtain, TV, frames), olive armchairs, poufs, low tables
    vw = vW - 0.12
    c0, c1 = P(0, 700)[0], P(0, 760)[0]
    box('SB_curtain', M['neu_red'], c1, c0, L1, 3.3, vw - 0.12, vw)
    tv = P(0, 600)[0]
    box('SB_tv', M['sign_bg'], tv - 0.8, tv + 0.8, 2.0, 2.9, vw - 0.06, vw)
    for k in range(5):
        u = P(0, 500)[0] - k * 0.55
        box('SB_frame', M['wood_light'], u - 0.2, u + 0.2, 1.7 + 0.2 * (k % 2), 2.2 + 0.2 * (k % 2), vw - 0.04, vw)
    for (x, y) in ((1040, 560), (1040, 610), (1040, 660)):
        u, v = P(x, y); inst('armchair', u, v, L1, math.pi / 2 * 0 - math.pi / 2)
    for (x, y, m) in ((1075, 585, 'wood_light'), (1075, 635, 'wood')):
        u, v = P(x, y); cyl('SB_pouf', M[m], u, v, 0.4, L1, L1 + 0.42, 12)
    for (x, y) in ((1080, 500), (1120, 600), (1095, 690), (1170, 690)):
        u, v = P(x, y); inst('sblow2', u, v, L1, 0.0)
    # TV on the tan column (photo 11)
    cu2, cv2 = P(1148, 553)
    box('SB_tv2', M['sign_bg'], cu2 - 0.6, cu2 + 0.6, 2.2, 2.9, cv2 + 0.4, cv2 + 0.46)
    # purple booths along the windows + high white tables with navy stools (photo 10); purple wedge ottomans at the counter
    b0, b1 = P(0, 420)[0], P(0, 600)[0]
    # split around the exterior's south door (u 24.4..26.4) + 0.8 m clearance each side
    for k, (e0, e1) in enumerate(((b1, 23.6), (27.2, b0))):
        box('SB_booth', M['purple'], e0, e1, L1, L1 + 0.45, vS + 0.05, vS + 0.65)
        box('SB_booth_back', M['purple'], e0, e1, L1 + 0.45, L1 + 1.2, vS + 0.05, vS + 0.25)
        box('COL_sb_booth%d' % k, None, e0, e1, L1, L1 + 1.2, vS + 0.05, vS + 0.65)
    for u in (b1 + 0.9, 22.9, 28.0, b0 - 0.9):
        inst('sbhigh2', u, vS + 1.6, L1, 0.0)
    for phi in (145, 130):
        p = (cu + 2.6 * math.cos(math.radians(phi)), cv + 2.6 * math.sin(math.radians(phi)))
        box('SB_ottoman', M['purple'], p[0] - 0.35, p[0] + 0.35, L1, L1 + 0.42, p[1] - 0.35, p[1] + 0.35)

# ------------------------------------------------------------------ SW door route: stair enclosure + vestibule
def build_atm():
    """r5.2: angled wall at the corridor's east end facing back toward the red-canopy entrance (plan px (100,530)-(80,542),
    rebuilt at the widened corridor's step-back) with a Bank of America ATM (user request): recessed niche, stainless frame,
    screen, keypad shelf, card slot, navy/red header with the name and a simple flag-like mark."""
    A, B = (U_A, VS2), (U_B, 52.33)
    L = seglen(A, B); d = unit(A, B); n = (-d[1], d[0])          # n points into the corridor (-u, +v: toward the canopy)
    if n[0] > 0: n = (-n[0], -n[1])
    pt = lambda sx, dn: (A[0] + d[0] * sx + n[0] * dn, A[1] + d[1] * sx + n[1] * dn)
    def pbox(name, mat, s0, s1, d0, d1, y0, y1):                  # box aligned with the wall: along s, across d
        return seg(name, mat, pt(s0, (d0 + d1) / 2), pt(s1, (d0 + d1) / 2), d1 - d0, y0, y1)
    sc = L / 2; s0, s1 = sc - 0.5, sc + 0.5
    wall_gaps('WL_atm', M['wall_paint'], A, B, [(s0, s1, 2.45, None, False)])
    pbox('COL_atm', None, s0, s1, -0.35, 0.05, L1, 2.45)
    # niche: back, sides, floor plate, stainless frame
    pbox('ATM_niche', M['steel'], s0, s1, -0.36, -0.32, L1, 2.45)
    for sx in (s0, s1 - 0.04):
        pbox('ATM_niche', M['steel'], sx, sx + 0.04, -0.36, 0.1, L1, 2.45)
    pbox('ATM_niche', M['steel'], s0, s1, -0.36, 0.1, 2.41, 2.45)
    for (a0, a1, y0, y1) in ((s0 - 0.08, s0, L1, 2.53), (s1, s1 + 0.08, L1, 2.53), (s0 - 0.08, s1 + 0.08, 2.45, 2.53)):
        pbox('ATM_frame', M['steel'], a0, a1, 0.1, 0.14, y0, y1)
    # ATM: lower cabinet, upper fascia, screen, keypad shelf + pad, card slot
    pbox('ATM_body', M['dark_metal'], s0 + 0.06, s1 - 0.06, -0.32, -0.05, L1, 1.0)
    pbox('ATM_body', M['steel'], s0 + 0.06, s1 - 0.06, -0.32, -0.15, 1.0, 2.1)
    pbox('ATM_screen', M['accent_mint'], sc - 0.25, sc + 0.25, -0.15, -0.13, 1.38, 1.76)
    pbox('ATM_screen_bezel', M['sign_bg'], sc - 0.3, sc + 0.3, -0.16, -0.15, 1.33, 1.81)
    pbox('ATM_shelf', M['steel'], s0 + 0.08, s1 - 0.08, -0.32, 0.08, 1.0, 1.05)
    pbox('ATM_keypad', M['sign_bg'], sc - 0.13, sc + 0.13, -0.12, 0.04, 1.05, 1.07)
    pbox('ATM_slot', M['dark_metal'], sc + 0.18, sc + 0.34, -0.15, -0.12, 1.2, 1.25)
    pbox('ATM_slot_light', M['accent_green'], sc + 0.18, sc + 0.34, -0.12, -0.115, 1.255, 1.27)
    pbox('ATM_cash', M['sign_bg'], sc - 0.2, sc + 0.2, -0.15, -0.13, 1.12, 1.16)
    # header: navy panel with a red stripe, the name (given by the user) and a simple flag-like mark (stacked bars)
    pbox('ATM_header', M['navy'], s0 - 0.25, s1 + 0.25, 0.1, 0.16, 2.55, 3.0)
    pbox('ATM_header_red', M['neu_red'], s0 - 0.25, s1 + 0.25, 0.1, 0.17, 2.55, 2.61)
    for k, mat in enumerate(('neu_red', 'trim_white', 'neu_red')):
        pbox('ATM_flag', M[mat], s0 - 0.18, s0 + 0.02, 0.16, 0.175, 2.7 + k * 0.07, 2.75 + k * 0.07)
    text('ATM_name', M['sign_text'], 'Bank of America', pt(sc + 0.12, 0.18), 2.7, n, 0.12)

def build_sw():
    u0, u1, v0, v1 = 0.3, P(0, 920)[0], P(1130, 0)[1], P(1025, 0)[1]
    vd0, vd1 = 8.9, v1 - 0.2
    wall('SW_wall', M['wall_paint'], [(u0, v0), (u1, v0)])
    wall_gaps('SW_front', M['wall_paint'], (u1, v0), (u1, v1), [(vd0 - v0, vd1 - v0, 2.4, None, False)])
    # exterior west face liner with the exterior SW doorway (v 5.0-7.0)
    wall_gaps('SW_liner', M['wall_paint'], (u0, v0), (u0, v1), [(0.0, 7.0 - v0, 2.75, M['glass'], False)], t=0.15)
    # vestibule toward the hall
    vu1 = P(0, 885)[0]
    wall('SW_vest', M['wall_paint'], [(u1, vd0), (vu1, vd0)])
    # grey stair (visual only, gated): flight rising -u toward the facade, px 1060-1125 x 995-1050
    sa, sb = P(0, 1050)[0], P(0, 995)[0]
    for k in range(9):
        pa = sb - (sb - sa) * k / 9; pb = sb - (sb - sa) * (k + 1) / 9; yk = L1 + 0.18 * (k + 1)
        box('SW_tread', M['floor_tile'], min(pa, pb), max(pa, pb), L1, yk, v0 + 0.15, 8.6)
    box('SW_gate', M['steel'], sb, sb + 0.05, L1, L1 + 1.0, v0 + 0.15, 8.6)
    box('COL_sw_stair', None, sa - 0.05, sb + 0.1, L1, 2.5, v0, 8.7)

# ------------------------------------------------------------------ furniture (photos 02-06, render 13)
def build_furniture():
    # food court: high round red tables + high stools in front of the shop counters (photo 06, "lower part of area 2")
    for x in range(365, 745, 62):
        y = 670
        # counter front y at this x (left group), tables 2.2 m in front
        F = J['walls']['shops_front_a']['px']
        for (xa, ya), (xb, yb) in zip(F, F[1:]):
            if xa <= x <= xb and xb > xa: y = ya + (yb - ya) * (x - xa) / (xb - xa)
        if y + 40 < 690:
            u, v = P(x, y + 40); inst('high3', u, v)
    for x in range(800, 1000, 60):
        for y in (655, 700):
            u, v = P(x, y); inst('high3', u, v)
    # main food-court floor between the column rows: red round tables (render 13 / photo 03 tile area)
    for x in (418, 551, 683, 816, 950):
        for y in (800, 870):
            if x == 950 and y == 800: continue
            u, v = P(x, y); inst('round4', u, v)
    # dining band (carpet): lime long tables + red round tables (photo 02)
    for x in (551, 683, 816, 950):
        for y in (945, 1040):
            u, v = P(x, y); inst('long6', u, v, L1, math.pi / 2)
        u, v = P(x, 992); inst('round4', u, v)
    u, v = P(420, 1040); inst('round4', u, v)
    # pit: red round tables
    for x in (530, 610, 690, 770, 840):
        u, v = P(x, 1132); inst('round4', u, v)
    # rims + bump (street level)
    for (x, y) in ((425, 1140), (425, 1220), (425, 1300), (960, 1150)):
        u, v = P(x, y); inst('round4', u, v, RIM)
    for x in (520, 590, 700, 770, 850):
        for y in (1235, 1300):
            u, v = P(x, y)
            if u > -11.0 and v > 17.3: inst('round4', u, v, RIM)
    # downlights in the hall ceilings
    for x in range(380, 1000, 66):
        for y in (620 + 0, 760, 830):
            u, v = P(x, y)
            if y == 620 and x < 760: continue
            inst('dl', u, v, CEIL - 0.02)
    # linear diffusers (photos 02, 06)
    for y in (812, 905, 960):
        (ua, va), (ub, vb) = P(360, y), P(1000, y)
        box('CE_diffuser', M['dark_metal'], ua - 0.04, ua + 0.04, CEIL - 0.02, CEIL - 0.01, min(va, vb), max(va, vb)) if y != 960 else \
            box('CE_diffuser', M['dark_metal'], ua - 0.04, ua + 0.04, HIGH - 0.02, HIGH - 0.01, min(va, vb), max(va, vb))
