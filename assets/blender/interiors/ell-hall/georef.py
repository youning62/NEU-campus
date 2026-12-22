"""Ell Hall interior georeference (owned by the Ell Hall lead).

Plan frame (research/interiors/ell-hall/plan.json): u along the north front from the NW exterior corner toward the NE
corner, v inward (south) from the outer face of the north front, metres. World: x east, z south, y up (game coords).

The OSM footprint of w88150272 (the polygon the exterior module src/world/b/core/ell-hall.js uses) is not a perfect
rectangle (front 46.44 m, rear 46.85 m, sides 20.93 / 20.80 m). T() is therefore the BILINEAR map of the plan rectangle
[0,L]x[0,D] onto the 4 OSM corners: exact (0 residual) on every exterior edge, so the interior front wall and doors sit
exactly on the exterior's front face frame. A least-squares similarity fit (offset, rotation, scale) is also computed
and reported as the diagnostic "how rectangular is the footprint" (residual 0.31 m rms / 0.40 m max). r1 adds independent
checks: the 3 entrances against the exterior's perpendicular front frame (entrance_residuals) and the Blackman auditorium
block mapped onto Ell's south face (blackman_u). The official Blackman packet plan is a schematic (not to scale, no Ell
spaces), so it gives no metric control points; see brief.md. Run this file directly to print
the transform and the residuals:  python3 -I assets/blender/interiors/ell-hall/georef.py
"""
import json, math, pathlib

ROOT = pathlib.Path(__file__).resolve().parents[4]
PLAN = json.loads((ROOT / 'research/interiors/ell-hall/plan.json').read_text())
L, D = PLAN['footprint']['L'], PLAN['footprint']['D']

# control points: plan (u, v) -> world (x, z). OSM corners + the OSM front-edge vertex (87.7,-8.7) projected on the front.
CONTROL = [
    ((0.0, 0.0), (67.4, 2.3)),      # NW
    ((L, 0.0), (108.3, -19.7)),     # NE
    ((L, D), (117.8, -1.2)),        # SE
    ((0.0, D), (76.6, 21.1)),       # SW
]

def _fit(pairs):
    # complex least squares: w = a * p + b  (a = s e^{i th}), with p = u + i v mapped to x + i z
    n = len(pairs)
    pm = sum(complex(*p) for p, _ in pairs) / n
    wm = sum(complex(*w) for _, w in pairs) / n
    num = sum((complex(*w) - wm) * (complex(*p) - pm).conjugate() for p, w in pairs)
    den = sum(abs(complex(*p) - pm) ** 2 for p, _ in pairs)
    a = num / den
    return a, wm - a * pm

A, B = _fit(CONTROL)
SCALE = abs(A)
THETA = math.atan2(A.imag, A.real)          # angle of the +u axis in the (x, z) plane
ROT_Y = -THETA                               # game/bkit rot_y: local +X maps to world (cos r, -sin r)

_NW, _NE, _SE, _SW = (w for _, w in CONTROL)

def T(u, v):
    """plan (u, v) -> world (x, z), bilinear onto the OSM corners (exact on the exterior edges)"""
    s, t = u / L, v / D
    x = (1 - s) * (1 - t) * _NW[0] + s * (1 - t) * _NE[0] + s * t * _SE[0] + (1 - s) * t * _SW[0]
    z = (1 - s) * (1 - t) * _NW[1] + s * (1 - t) * _NE[1] + s * t * _SE[1] + (1 - s) * t * _SW[1]
    return (x, z)

def T_sim(u, v):
    w = A * complex(u, v) + B
    return (w.real, w.imag)

def rot_at(u, v):
    """local rot_y (game/bkit convention) of the plan +u axis at (u, v)"""
    x0, z0 = T(u - 0.5, v); x1, z1 = T(u + 0.5, v)
    return -math.atan2(z1 - z0, x1 - x0)

def scale_at(u, v):
    x0, z0 = T(u - 0.5, v); x1, z1 = T(u + 0.5, v); x2, z2 = T(u, v - 0.5); x3, z3 = T(u, v + 0.5)
    return math.hypot(x1 - x0, z1 - z0), math.hypot(x3 - x2, z3 - z2)

def residuals(fn=None):
    fn = fn or T_sim
    out = []
    for p, w in CONTROL:
        x, z = fn(*p)
        out.append(math.hypot(x - w[0], z - w[1]))
    return out

LV = PLAN['levels']
def level(name):
    return LV[name] if isinstance(name, str) else name

def yaw_deg_inward(u=23.22, v=1.0):
    """screenshot yaw (deg; 0 = north/-z, 90 = west/-x) looking along +v (into the building from the front)"""
    x0, z0 = T(u, v); x1, z1 = T(u, v + 1)
    dx, dz = x1 - x0, z1 - z0
    return math.degrees(math.atan2(-dx, -dz)) % 360

# ---------------------------------------------------------------- plan-frame modelling helpers (wrap bkit)
# Zone scripts call these with PLAN coordinates; bkit receives WORLD coordinates (see research/interiors/tools/bkit.py).
bk = None          # set by assets/blender/interiors/ell-hall.py: G.bk = bkit module

def pbox(name, material, u0, u1, y0, y1, v0, v1):
    """box spanning plan [u0,u1] x [v0,v1], world height [y0,y1]; oriented with the local plan axes"""
    uc, vc = (u0 + u1) / 2, (v0 + v1) / 2
    su, sv = scale_at(uc, vc)
    w, d = abs(u1 - u0) * su, abs(v1 - v0) * sv
    x, z = T(uc, vc)
    return bk.box(name, material, x - w / 2, x + w / 2, y0, y1, z - d / 2, z + d / 2, rot_y=rot_at(uc, vc))

def pprism(name, material, poly_uv, y0, y1):
    """vertical prism from a plan polygon [(u,v),...]"""
    return bk.prism(name, material, [T(u, v) for u, v in poly_uv], y0, y1)

def pslab(name, material, poly_uv, y, t=0.02):
    """thin horizontal slab with its TOP at y (floors) -- use a negative t for a slab hanging down from y (ceilings)"""
    return pprism(name, material, poly_uv, y - t, y) if t > 0 else pprism(name, material, poly_uv, y, y - t)

def pstair(name, u0, u1, v0, v1, y0, y1, up='+v'):
    """invisible STAIR_ ramp (walkable) rising from y0 to y1 in plan direction up ('+v','-v','+u','-u').
    bkit/glb.js: the ramp rises along the object's local +X, so the box is built with its local X along the rise."""
    uc, vc = (u0 + u1) / 2, (v0 + v1) / 2
    su, sv = scale_at(uc, vc)
    lu, lv = abs(u1 - u0) * su, abs(v1 - v0) * sv
    x, z = T(uc, vc)
    r = rot_at(uc, vc)
    rise_len, across = (lv, lu) if up in ('+v', '-v') else (lu, lv)
    extra = {'+u': 0.0, '-u': math.pi, '+v': -math.pi / 2, '-v': math.pi / 2}[up]
    o = bk.box(name if name.startswith('STAIR_') else 'STAIR_' + name, None,
               x - rise_len / 2, x + rise_len / 2, y0, y1, z - across / 2, z + across / 2, rot_y=r + extra)
    return o

def pwalk(name, u0, u1, v0, v1, y):
    """invisible WALK_ slab (top at y)"""
    return pbox(name if name.startswith('WALK_') else 'WALK_' + name, None, u0, u1, y - 0.1, y, v0, v1)

def pcol(name, u0, u1, v0, v1, y0, y1):
    """invisible COL_ collider box"""
    return pbox(name if name.startswith('COL_') else 'COL_' + name, None, u0, u1, y0, y1, v0, v1)

def door_pose(u, v, y, facing='+v'):
    """{x,y,z,yaw} for registry doors; yaw in radians, game convention (0 = facing north/-z, +pi/2 = west)"""
    x, z = T(u, v)
    x1, z1 = T(u, v + (1 if facing == '+v' else -1))
    dx, dz = x1 - x, z1 - z
    return {'x': round(x, 2), 'y': round(y, 2), 'z': round(z, 2), 'yaw': round(math.atan2(-dx, -dz) % (2 * math.pi), 3)}

# ---------------------------------------------------------------- independent checks (r1)
def ext_front_point(s_from_ne, d_in):
    """the exterior module's FN.P(s, d=-d_in): s along the front from the NE corner, d_in metres inward (perpendicular)"""
    (nwx, nwz), (nex, nez) = _NW, _NE
    lx, lz = nwx - nex, nwz - nez
    ln = math.hypot(lx, lz); tx, tz = lx / ln, lz / ln
    nx, nz = -tz, tx                       # left normal of NE->NW = inward (south) for this footprint
    if (nx * (_SE[0] - _NE[0]) + nz * (_SE[1] - _NE[1])) < 0: nx, nz = -nx, -nz
    return (nex + tx * s_from_ne + nx * d_in, nez + tz * s_from_ne + nz * d_in)

def entrance_residuals(d_in=0.3):
    out = []
    for e in PLAN['entrances']:
        a = T(e['u'], d_in); b = ext_front_point(L - e['u'], d_in)
        out.append((e['id'], math.hypot(a[0] - b[0], a[1] - b[1])))
    return out

# Blackman Auditorium (lane-A module blackman-auditorium.js): footprint frame whose v=0 edge is snapped onto Ell's south
# face, u from its NW corner, UW = 40.4. blackman_u(bu) -> Ell plan u of the point bu on the shared south face.
_BL_NW, _BL_NE, _BL_UW = (79.4, 19.6), (115.0, 0.5), 40.4
def _snap_south(p):
    (ex, ez), (wx, wz) = _SE, _SW
    tx, tz = wx - ex, wz - ez; l2 = tx * tx + tz * tz
    t = ((p[0] - ex) * tx + (p[1] - ez) * tz) / l2
    return (ex + tx * t, ez + tz * t)

def blackman_u(bu):
    a, b = _snap_south(_BL_NW), _snap_south(_BL_NE)
    q = (a[0] + (b[0] - a[0]) * bu / _BL_UW, a[1] + (b[1] - a[1]) * bu / _BL_UW)
    return math.dist(_SW, q) / math.dist(_SW, _SE) * L

# ---------------------------------------------------------------- r3: Curry plan frame for the NU tunnel (zone_tunnel)
# The tunnel corridor Curry -> Ell runs along Blackman's west face, OUTSIDE Ell's footprint, where the bilinear T()
# would only extrapolate. It is modelled in the Curry plan frame instead (u ENE along Curry's south facade, v NNW), the
# same orthonormal frame as lane A's curry-student-center.js W(u, v) and assets/blender/interiors/curry-student-center/
# georef.py; Blackman's frame is Curry's shifted to within 0.3 deg (stacking.md E11). Source of the constants:
# src/world/b/core/curry-student-center.js (O, TU, NV), read only. Brief: research/interiors/ell-hall/r3-brief.md.
C_O, C_TU, C_NV = (127.4, 113.5), (0.8813619, -0.47244174), (-0.47244174, -0.8813619)
C_ROT_U = -math.atan2(C_TU[1], C_TU[0])     # bkit rot_y of the Curry +u axis
C_PARTY_V = 57.4                            # Curry north party wall (lane A vN(2.3)); the r3 Curry | Ell seam
C_ELL_SOUTH_V = 105.45                      # Ell's south face in Curry v (bookstore-research.md LA)

def CW(u, v):
    """Curry plan (u, v) -> world (x, z)"""
    return (C_O[0] + C_TU[0] * u + C_NV[0] * v, C_O[1] + C_TU[1] * u + C_NV[1] * v)

def C_inv(x, z):
    """world (x, z) -> Curry plan (u, v)"""
    dx, dz = x - C_O[0], z - C_O[1]
    return (dx * C_TU[0] + dz * C_TU[1], dx * C_NV[0] + dz * C_NV[1])

def T_inv(x, z, it=30):
    """world (x, z) -> Ell plan (u, v) (Newton on the bilinear T)"""
    u, v = L / 2, D / 2
    for _ in range(it):
        X, Z = T(u, v); h = 1e-4
        au = ((T(u + h, v)[0] - X) / h, (T(u + h, v)[1] - Z) / h)
        av = ((T(u, v + h)[0] - X) / h, (T(u, v + h)[1] - Z) / h)
        det = au[0] * av[1] - au[1] * av[0]; ex, ez = x - X, z - Z
        u += (ex * av[1] - ez * av[0]) / det; v += (au[0] * ez - au[1] * ex) / det
    return (u, v)

def ell_from_curry(u, v):
    return T_inv(*CW(u, v))

def curry_from_ell(u, v):
    return C_inv(*T(u, v))

def cbox(name, material, u0, u1, y0, y1, v0, v1):
    """box spanning Curry plan [u0,u1] x [v0,v1], world height [y0,y1] (orthonormal frame: no scale correction)"""
    x, z = CW((u0 + u1) / 2, (v0 + v1) / 2)
    w, d = abs(u1 - u0), abs(v1 - v0)
    return bk.box(name, material, x - w / 2, x + w / 2, y0, y1, z - d / 2, z + d / 2, rot_y=C_ROT_U)

def cprism(name, material, poly_uv, y0, y1):
    return bk.prism(name, material, [CW(u, v) for u, v in poly_uv], y0, y1)

def cslab(name, material, poly_uv, y, t=0.02):
    return cprism(name, material, poly_uv, y - t, y) if t > 0 else cprism(name, material, poly_uv, y, y - t)

def cwalk(name, u0, u1, v0, v1, y):
    return cbox(name if name.startswith('WALK_') else 'WALK_' + name, None, u0, u1, y - 0.1, y, v0, v1)

def ccol(name, u0, u1, v0, v1, y0, y1):
    return cbox(name if name.startswith('COL_') else 'COL_' + name, None, u0, u1, y0, y1, v0, v1)

def cstair(name, u0, u1, v0, v1, y0, y1, up='+v'):
    """invisible STAIR_ ramp in the Curry frame rising toward plan direction up ('+v','-v','+u','-u')"""
    x, z = CW((u0 + u1) / 2, (v0 + v1) / 2)
    d = {'+u': C_TU, '-u': (-C_TU[0], -C_TU[1]), '+v': C_NV, '-v': (-C_NV[0], -C_NV[1])}[up]
    rise_len, across = (abs(v1 - v0), abs(u1 - u0)) if up in ('+v', '-v') else (abs(u1 - u0), abs(v1 - v0))
    return bk.box(name if name.startswith('STAIR_') else 'STAIR_' + name, None,
                  x - rise_len / 2, x + rise_len / 2, y0, y1, z - across / 2, z + across / 2, rot_y=-math.atan2(d[1], d[0]))

def door_pose_c(u, v, y, facing='+v'):
    """{x,y,z,yaw} in the Curry frame (yaw radians, game convention: 0 = north/-z, +pi/2 = west)"""
    d = {'+u': C_TU, '-u': (-C_TU[0], -C_TU[1]), '+v': C_NV, '-v': (-C_NV[0], -C_NV[1])}[facing]
    x, z = CW(u, v)
    return {'x': round(x, 2), 'y': round(y, 2), 'z': round(z, 2), 'yaw': round(math.atan2(-d[0], -d[1]) % (2 * math.pi), 3)}

def selftest_frames():
    """pure-python frame checks for r3 (no bpy): returns list of (name, ok, detail)"""
    out = []
    # 1. Curry frame orthonormal
    dot = C_TU[0] * C_NV[0] + C_TU[1] * C_NV[1]; n = math.hypot(*C_TU) * math.hypot(*C_NV)
    out.append(('curry frame orthonormal', abs(dot) < 1e-6 and abs(n - 1) < 1e-6, f'dot {dot:.2e} |TU||NV| {n:.6f}'))
    # 2. round trips
    e = max(math.dist(C_inv(*CW(u, v)), (u, v)) for u, v in ((0, 0), (3, 60), (6, 110)))
    out.append(('Curry W/W^-1 round trip', e < 1e-6, f'{e:.2e} m'))
    e = max(math.dist(T_inv(*T(u, v)), (u, v)) for u, v in ((2, 2), (4.1, 14), (40, 18)))
    out.append(('Ell T/T^-1 round trip', e < 1e-4, f'{e:.2e} m'))
    # 3. Ell's south face = Curry v 105.45 (Blackman/Ell seam, LA): Ell v of Curry (u 2.7..6.0, 105.45) ~ 20.9
    vs = [ell_from_curry(u, C_ELL_SOUTH_V)[1] for u in (2.7, 4.35, 6.0)]
    out.append(('Curry v 105.45 lies on Ell south face (v ~ 20.9)', all(abs(v - D) < 0.1 for v in vs), ', '.join(f'{v:.3f}' for v in vs)))
    # 4. OSM tunnel junction (77.2, 12.9) -> Ell (4.12, 13.97), Curry (3.28, 112.38) (tunnel-research.md section 2)
    eu, ev = T_inv(77.2, 12.9); cu, cv = C_inv(77.2, 12.9)
    ok = abs(eu - 4.12) < 0.05 and abs(ev - 13.97) < 0.05 and abs(cu - 3.28) < 0.05 and abs(cv - 112.38) < 0.05
    out.append(('OSM junction in both frames', ok, f'Ell ({eu:.2f}, {ev:.2f}) Curry ({cu:.2f}, {cv:.2f})'))
    # 5. inward door yaw along Curry +v points NNW (yaw between 0 and 90 deg, i.e. north-west quadrant)
    y = math.degrees(door_pose_c(4.35, 60, 0.15, '+v')['yaw'])
    out.append(('Curry +v door yaw is NNW', 0 < y < 90, f'{y:.1f} deg'))
    return out

if __name__ == '__main__':
    print('bilinear T residuals m:', ', '.join(f'{e:.3f}' for e in residuals(T)))
    r = residuals()
    print('similarity diagnostic:')
    print(f'scale {SCALE:.5f}  rotation(+u axis, from +x toward +z) {math.degrees(THETA):.3f} deg  rot_y {ROT_Y:.5f} rad')
    print(f'offset (plan origin in world) x {B.real:.3f} z {B.imag:.3f}')
    print('residuals m:', ', '.join(f'{e:.3f}' for e in r), f' rms {math.sqrt(sum(e*e for e in r)/len(r)):.3f}  max {max(r):.3f}')
    print('inward screenshot yaw deg', round(yaw_deg_inward(), 2))
    for e in PLAN['entrances']:
        x, z = T(e['u'], 0.3)
        print('entrance', e['id'], 'door plane world', round(x, 2), round(z, 2))
    print('entrance residual vs exterior FN.P(s, d=-0.3) m:', ', '.join(f'{i} {e:.3f}' for i, e in entrance_residuals()))
    mu0, mu1 = blackman_u(7.5), blackman_u(32.8)
    print(f'Blackman auditorium block (BPDA u 7.5..32.8) -> Ell u {mu0:.2f}..{mu1:.2f}, axis {(mu0 + mu1) / 2:.2f} (lobby axis 23.22)')
    print('door out (centre)', door_pose(23.22, -2.0, 1.75, '-v'), ' in', door_pose(23.22, 1.6, 1.75, '+v'))
