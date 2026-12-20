"""Snell Library interior: plan -> world georeference (owned by the Snell lead).

Plan data: research/interiors/snell-library/plan.json (official NEU floor maps traced in plan pixels).
World: game metres, x = east, z = south, y = up (origin 42.3398N 71.0892W).

    import georef as G
    G.w('F1', (px, py))          -> (x, z)           one plan point
    G.poly('F1', [(px,py),...])  -> [(x,z),...]
    G.Y['F2']                    -> floor level (top of finished floor) of floor F2
    G.CEIL['F1']                 -> underside of the F1 ceiling
    G.FOOT['MAIN'] ...           -> exterior footprints, parsed read-only from src/world/b/core/snell-library.js
    G.envelope('F1')             -> shapely Polygon: usable interior area of that floor (inside the exterior shell, inset)
    G.ANCH[...]                  -> exterior entrance anchors (recess edge, depth, door positions) from the exterior module
    G.U, G.N                     -> building frame: U along the NW facade (toward NE), N = inward from the NW facade
    G.ROT                        -> rot_y (bkit/game convention) that aligns a box's local +X with U
Run `python3 -I georef.py` to print the fit (transform, residuals).
"""
import json, math, os, re
import numpy as np

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..', '..'))
PLAN = json.load(open(os.path.join(ROOT, 'research/interiors/snell-library/plan.json')))

# ---- floor levels (exterior spec research/buildings/snell-library/spec.md: floors 1.1, 5.2, 9.3, 13.4; terrace T = 1.1)
Y = {k: f['y'] for k, f in PLAN['floors'].items()}           # LL -3.0, F1 1.1, F2 5.2, F3 9.3, F4 13.4
SLAB = 0.25                                                   # structural slab + finish under each floor
CEIL = {'LL': Y['F1'] - 0.75, 'F1': Y['F2'] - 0.75, 'F2': Y['F3'] - 0.75, 'F3': Y['F4'] - 0.75, 'F4': 17.6}

# ---- per-floor affine fit (least squares over the control points)
AFF, RES = {}, {}
for k, f in PLAN['floors'].items():
    P = np.array([c['px'] for c in f['control_points']], float)
    Wd = np.array([c['world'] for c in f['control_points']], float)
    A = np.c_[P, np.ones(len(P))]
    M, *_ = np.linalg.lstsq(A, Wd, rcond=None)
    AFF[k] = M
    r = np.hypot(*(A @ M - Wd).T)
    RES[k] = {'per_point': dict(zip([c['id'] for c in f['control_points']], np.round(r, 2).tolist())),
              'rms': float(np.sqrt((r ** 2).mean())), 'max': float(r.max())}

def w(floor, p):
    M = AFF[floor]
    return (float(p[0] * M[0, 0] + p[1] * M[1, 0] + M[2, 0]), float(p[0] * M[0, 1] + p[1] * M[1, 1] + M[2, 1]))

def poly(floor, pts):
    return [w(floor, p) for p in pts]

def trace(floor):
    return PLAN['floors'][floor].get('trace', {})

# ---- exterior footprints (read only) ----
_ext = open(os.path.join(ROOT, 'src/world/b/core/snell-library.js')).read()
FOOT = {}
for name in ['TOWER', 'NW_WING', 'ENTRY', 'NE_WING', 'CORNER', 'SW_WING', 'MAIN', 'OSM']:
    m = re.search(r'const ' + name + r' = (\[\[.*?\]\]);', _ext, re.S)
    FOOT[name] = [tuple(p) for p in json.loads(m.group(1))]
T = 1.1   # exterior terrace / ground-floor level

# ---- building frame ----
_e7 = np.array([110.7 - 68.2, 112.0 - 136.3]); _e7 /= np.linalg.norm(_e7)
U = (float(_e7[0]), float(_e7[1]))          # along the NW facade toward NE (0.868, -0.496)
N = (float(-_e7[1]), float(_e7[0]))         # inward from the NW facade, toward SSE (0.496, 0.868)
ROT = math.atan2(-U[1], U[0])               # box local +X -> U

def yaw_toward(dx, dz):
    """player yaw (rad) looking along (dx,dz): forward = (-sin yaw, -cos yaw)"""
    return math.atan2(-dx, -dz)

# ---- exterior entrance anchors: edge p->q as in the exterior module E(m,p,q); u = metres from p toward q ----
def _anchor(p, q, u0, u1, dep, doors=(), top=None):
    p, q = np.array(p, float), np.array(q, float); L = float(np.linalg.norm(q - p)); t = (q - p) / L
    n_in = np.array([-t[1], t[0]])
    c = np.array([100.0, 165.0])            # a point well inside the building
    if np.dot(c - p, n_in) < 0: n_in = -n_in
    def at(u, d):  # world point at u along, d metres inward (negative = outside)
        r = p + t * u + n_in * d; return (float(r[0]), float(r[1]))
    return {'p': tuple(p), 'q': tuple(q), 'L': L, 't': tuple(t), 'n_in': tuple(n_in), 'u0': u0, 'u1': u1, 'dep': dep,
            'doors': list(doors), 'top': top, 'at': at}

ANCH = {
    # NW plaza main entrance: double-height void 2.4..15.4, glass + doors at depth 5.2 (floor-2 glass at 3.0)
    'ENT': _anchor((83.5, 127.3), (68.2, 136.3), 2.4, 15.4, 5.2, [(4.4, 2.2), (6.8, 2.2), (11.6, 2.0)], top=7.9),
    # west main entrance (SNELL LIBRARY, bronze doors) = plan "Library Classroom Entrance"
    'W3': _anchor((72.6, 169.5), (80.1, 182.1), 0.6, 11.0, 4.6, [(3.6, 2.3), (7.6, 2.3)], top=7.9),
    # "Snell Library Classrooms" door under an overhang
    'W2': _anchor((69.0, 162.4), (72.6, 169.5), 0.8, 7.2, 2.4, [(4.0, 2.0)], top=4.6),
    # west double-height arcade (columns), no doors
    'W1': _anchor((58.4, 142.8), (69.0, 162.4), 1.2, 22.29 - 0.6, 3.0, top=7.9),
    # NW low-wing single-height arcade
    'NWW': _anchor((110.7, 112.0), (83.5, 127.3), 0.5, 31.3 - 0.5, 2.6, top=4.6),
    # NW corner block arcade bay
    'COR': _anchor((61.4, 134.2), (55.6, 137.5), 0.4, 6.3, 2.2, top=4.6),
}

INSET = 0.35   # interior face of perimeter walls sits this far inside the exterior wall plane (exterior reveals are 0.28-0.3 deep)

def envelope(floor):
    """Usable interior polygon of a floor (shapely). F1/F2 exclude the exterior recess voids (+INSET).
    LL (below grade): footprint union inset, cut by plan.json LL.trace.envelope_cut (the LL map's set-backs)."""
    from shapely.geometry import Polygon
    from shapely.ops import unary_union
    parts = [Polygon(FOOT[k]).buffer(0) for k in ['MAIN', 'NW_WING', 'ENTRY', 'NE_WING', 'CORNER', 'SW_WING', 'TOWER']]
    env = unary_union(parts).buffer(0.05, join_style=2).buffer(-0.05, join_style=2)
    if floor == 'LL':
        env = env.buffer(-INSET, join_style=2).intersection(Polygon(poly('LL', trace('LL')['envelope_cut']['poly'])))
        if env.geom_type == 'MultiPolygon':
            env = max(env.geoms, key=lambda g: g.area)
        return env.simplify(0.03)
    y0 = Y[floor]
    for k, a in ANCH.items():
        if a['top'] is None or y0 >= a['top']: continue
        dep = a['dep']
        if k in ('ENT', 'W3') and floor == 'F2': dep = {'ENT': 3.0, 'W3': 2.8}[k]   # floor-2 glass set back less
        if k in ('NWW', 'COR', 'W2') and floor != 'F1': continue
        void = Polygon([a['at'](a['u0'], -1.0), a['at'](a['u1'], -1.0), a['at'](a['u1'], dep), a['at'](a['u0'], dep)])
        env = env.difference(void)
    env = env.buffer(-INSET, join_style=2)
    if env.geom_type == 'MultiPolygon':
        env = max(env.geoms, key=lambda g: g.area)
    return env.simplify(0.03)

if __name__ == '__main__':
    for k in AFF:
        M = AFF[k]
        sx, sz = np.hypot(M[0, 0], M[0, 1]), np.hypot(M[1, 0], M[1, 1])
        rot = math.degrees(math.atan2(M[0, 1], M[0, 0]))
        print(f"{k}: x = {M[0,0]:+.5f}*px {M[1,0]:+.5f}*py {M[2,0]:+.3f};  z = {M[0,1]:+.5f}*px {M[1,1]:+.5f}*py {M[2,1]:+.3f}"
              f"  | scale {sx:.4f}/{sz:.4f} m/px, image +x -> {rot:.1f} deg | resid rms {RES[k]['rms']:.2f} max {RES[k]['max']:.2f} m")
        print('   ', RES[k]['per_point'])
    for f in ['LL', 'F1', 'F2', 'F3', 'F4']:
        e = envelope(f); print(f, 'envelope area', round(e.area), 'm2, verts', len(e.exterior.coords))
    print('U', U, 'N', N, 'ROT', ROT)

# ---- exterior windows (transcribed from the group()/ribbon() calls of src/world/b/core/snell-library.js, read only) ----
ROWS = {'G': (1.7, 4.0), 'F2': (6.2, 7.6), 'F3': (10.0, 11.7), 'F4': (14.8, 16.1), 'RIB': (9.9, 12.0), 'CLR': (16.6, 17.8)}
def _grp(p, q, u, n, wd, pitch, rows):
    s0 = u - ((n - 1) * pitch + wd) / 2
    return [(p, q, s0 + k * pitch, s0 + k * pitch + wd, *ROWS[r]) for r in rows for k in range(n)]
def _ext_windows():
    W = []
    p, q = (110.7, 112.0), (83.5, 127.3)
    for k in range(5): W += _grp(p, q, (k + 0.5) * 6.26, 3, 1.3, 1.75, ['F2', 'F3'])
    W += _grp((110.7, 112.0), (115.1, 119.6), 4.0, 2, 1.3, 1.75, ['F2', 'F3'])
    p, q = (83.5, 127.3), (68.2, 136.3)
    W += [(p, q, 2.9, 14.9, *ROWS['RIB'])]
    W += _grp(p, q, 5.6, 4, 1.05, 1.6, ['F4']) + _grp(p, q, 12.2, 4, 1.05, 1.6, ['F4'])
    W += _grp(p, q, 0.85, 1, 1.0, 1, ['F2', 'F3']) + _grp(p, q, 16.9, 1, 0.9, 1, ['F3'])
    W += _grp((59.8, 131.1), (61.4, 134.2), 1.75, 1, 0.9, 1, ['F3'])
    W += _grp((61.4, 134.2), (55.6, 137.5), 3.3, 1, 1.0, 1, ['F3', 'F4'])
    W += _grp((55.6, 137.5), (58.4, 142.8), 3.15, 1, 1.0, 1, ['F2', 'F3', 'F4'])
    p, q = (58.4, 142.8), (69.0, 162.4); L1 = math.hypot(q[0] - p[0], q[1] - p[1]); bw = (L1 - 1.8) / 4
    for k in range(4): W += _grp(p, q, 1.2 + (k + 0.5) * bw, 3, 1.3, 1.75, ['F3']) + _grp(p, q, 1.2 + (k + 0.5) * bw, 4, 1.05, 1.5, ['F4'])
    p, q = (69.0, 162.4), (72.6, 169.5)
    W += _grp(p, q, 4.0, 3, 1.3, 1.75, ['F2', 'F3']) + _grp(p, q, 4.0, 4, 1.05, 1.5, ['F4'])
    p, q = (72.6, 169.5), (80.1, 182.1)
    W += [(p, q, 1.0, 10.6, *ROWS['RIB'])] + _grp(p, q, 3.1, 4, 1.05, 1.5, ['F4']) + _grp(p, q, 8.5, 4, 1.05, 1.5, ['F4'])
    W += _grp(p, q, 13.2, 1, 1.0, 1, ['F2', 'F3', 'F4'])
    W += _grp((76.9, 183.8), (80.3, 190.8), 3.9, 2, 1.3, 1.75, ['F2', 'F3', 'F4'])
    W += _grp((80.3, 190.8), (72.3, 194.8), 4.5, 3, 1.3, 1.75, ['G', 'F2', 'F3'])
    for k in range(3): W += _grp((72.3, 194.8), (82.0, 212.9), 3.4 + k * 6.85, 3, 1.3, 1.75, ['G', 'F2', 'F3'])
    W += _grp((82.0, 212.9), (89.5, 208.8), 4.3, 3, 1.3, 1.75, ['G', 'F2', 'F3'])
    saw = [[89.5, 208.8], [103.5, 201.1], [102.2, 198.1], [109.2, 194.4], [107.9, 192.3], [115.0, 188.8], [114.2, 186.4], [121.8, 182.4], [120.0, 179.9], [126.4, 176.5], [125.6, 173.8], [131.9, 170.6], [131.0, 168.1], [138.1, 164.1], [136.9, 161.5], [144.5, 157.6], [143.0, 154.9]]
    for a, b in zip(saw, saw[1:]):
        L = math.hypot(b[0] - a[0], b[1] - a[1])
        if L > 6:
            n = 2 if L > 12 else 1
            for j in range(n): W += _grp(tuple(a), tuple(b), L * (j + 0.5) / n, 3, 1.3, 1.75, ['G', 'F2', 'F3', 'F4'])
        elif L > 2.4:
            W += [(tuple(a), tuple(b), L / 2 - 0.3, L / 2 + 0.3, 5.2, 16.1)]
    W += _grp((149.5, 151.7), (143.0, 154.9), 3.6, 2, 1.3, 1.75, ['G', 'F2', 'F3'])
    for k in range(5): W += _grp((139.7, 132.5), (149.5, 151.7), 2.16 + k * 4.3, 2, 1.3, 1.75, ['G', 'F2', 'F3'])
    W += _grp((133.3, 136.0), (139.7, 132.5), 3.6, 2, 1.3, 1.75, ['F2', 'F3'])
    W += _grp((125.9, 140.1), (133.3, 136.0), 6.4, 1, 1.0, 1, ['F2', 'F3', 'F4'])
    for k in range(5): W += _grp((115.1, 119.6), (125.9, 140.1), 2.33 + k * 4.66, 2, 1.3, 1.75, ['G', 'F2', 'F3', 'F4'])
    for k in range(5): W += _grp((115.1, 119.6), (87.5, 134.2), 3.1 + k * 6.26, 3, 1.05, 1.5, ['CLR'])
    return W
EXT_WIN = _ext_windows()   # [(p, q, s0, s1, y0, y1)]: window s0..s1 metres from p toward q, y0..y1 world

def windows_for_edge(a, b, y0, y1, tol=0.8):
    """Exterior windows that sit on (parallel, within tol of) interior wall a->b and overlap y0..y1.
    Returns [(s0, s1, wy0, wy1)] in metres along a->b (clipped to y0..y1)."""
    ax, az = a; L = math.hypot(b[0] - ax, b[1] - az)
    if L < 0.3: return []
    tx, tz = (b[0] - ax) / L, (b[1] - az) / L
    out = []
    for (p, q, s0, s1, wy0, wy1) in EXT_WIN:
        if wy1 <= y0 or wy0 >= y1: continue
        pl = math.hypot(q[0] - p[0], q[1] - p[1]); ex, ez = (q[0] - p[0]) / pl, (q[1] - p[1]) / pl
        if abs(ex * tx + ez * tz) < 0.97: continue
        pts = [(p[0] + ex * s, p[1] + ez * s) for s in (s0, s1)]
        d = [abs((x - ax) * -tz + (z - az) * tx) for x, z in pts]
        if max(d) > INSET + tol: continue
        ss = sorted((x - ax) * tx + (z - az) * tz for x, z in pts)
        if ss[1] < 0.05 or ss[0] > L - 0.05: continue
        out.append((max(0.05, ss[0]), min(L - 0.05, ss[1]), max(wy0, y0), min(wy1, y1)))
    return out

def recess_glass_for_edge(a, b, floor, tol=0.6):
    """True if interior wall a->b lies on the back of an exterior recess (entrance/arcade glazing) on this floor."""
    for k, an in ANCH.items():
        if an['top'] is None or Y[floor] >= an['top']: continue
        dep = an['dep']
        if k in ('ENT', 'W3') and floor == 'F2': dep = {'ENT': 3.0, 'W3': 2.8}[k]
        if k in ('NWW', 'COR', 'W2') and floor != 'F1': continue
        P0, P1 = an['at'](an['u0'], dep + INSET), an['at'](an['u1'], dep + INSET)
        tx, tz = an['t']
        mid = ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)
        d = abs((mid[0] - P0[0]) * -tz + (mid[1] - P0[1]) * tx)
        L = math.hypot(b[0] - a[0], b[1] - a[1])
        if L < 0.2: continue
        if abs(((b[0] - a[0]) * tx + (b[1] - a[1]) * tz) / L) > 0.97 and d < tol: return k
    return None

def stair1_bottom():
    """Lowest floor of Main Stairwell 1: 'LL' once the LL VC zone publishes "stair1_bottom": "LL" in plan_ll_vc.json, else 'F1'.
    zone_vc (F1 landing) and zone_f1 (F1 slab over the shaft) read it, so the F1 shaft floor opens only when the LL flights exist."""
    f = os.path.join(ROOT, 'research/interiors/snell-library/plan_ll_vc.json')
    try: return json.load(open(f)).get('stair1_bottom', 'F1')
    except Exception: return 'F1'

def holes(floor):
    """Slab openings (stairs, voids) published by the vertical-circulation zone in plan_vc.json -> shapely polygons."""
    from shapely.geometry import Polygon
    f = os.path.join(ROOT, 'research/interiors/snell-library/plan_vc.json')
    if not os.path.exists(f): return []
    d = json.load(open(f)).get('slab_holes_world', {})
    return [Polygon(p) for p in d.get(floor, [])]
