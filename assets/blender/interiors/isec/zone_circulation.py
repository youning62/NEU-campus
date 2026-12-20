"""ISEC zone 'circulation' (prefix VC_): white helix stair (ground -> L6, flight 1 walkable to L2) and the west straight
stair (walkable to L2). Brief: research/interiors/isec/zone-circulation.md. Notes: research/interiors/isec/circulation-notes.md.

Helix (plan.json layout.stairs.helix: centre, r_outer, r_eye, first_treads):
  * rotation: ascending CLOCKWISE seen from above (plan angle atan2(v - vc, u - uc) INCREASES going up). Evidence:
    news/052821_RW (a man walking DOWN toward the camera has the eye on his left), img/ISEC_Atrium (the flight rises away
    to the W/SW from its NE foot, the next turn sweeps S -> N on the far W side) and the plan's first treads (walking
    direction (-0.59, +0.81) with the loop centre on the walker's right).
  * flight 1 = a fanned bottom flight from the plan's first tread (NE tip) inside the teardrop (inner edge along the plan
    tail, outer edge along the teardrop's S edge) that merges tangentially into the circle at MERGE_DEG, then winds on the
    circle to the L2 landing; 36 risers (0.161).  Flights 2..5 = one turn minus the landing each (L2->L3 ... L5->L6).
  * landings at every level sit on the side facing the nearest drum balcony edge (ray BRIDGE angle = nearest point of
    layout.void.edge_default), each with a short white bridge (BRIDGE_W wide) that runs under the balcony plate.
  * visual: white treads + risers, white outer/inner stringer bands, white ruled soffit, glass balustrades both sides
    (photos show glass on the outer edge too, above the white band), steel handrails.
  * helpers: STAIR_ chain along flight 1's walkline, WALK_ on the L2 landing + bridge, COL_ along both balustrades of
    flight 1, round the L2 landing and a COL_ stop across the start of flight 2 (5.85 .. 7.0).
West straight stair (layout.stairs.west_straight, rooms.west_stair): 36 risers x 0.161, 35 treads x 0.30, rising -u
from u 18.9 to the top step at u 8.4 / landing u 8.1 (L2 5.85).  N side: wall_dark closure + white stringer + glass +
steel handrail; S side (shell's board-formed wall): steel handrail on brackets.  Treads = one linked mesh (terrazzo top,
white riser).
"""
import math

# ---------------- local constants (m) ----------------
RISE_MAX = 0.165
OUT_T, IN_T = 0.12, 0.10          # outer / inner stringer band thickness
OUT_DEPTH, IN_DEPTH = 0.85, 0.55  # band bottom below the structure line (outer band is the deep white ribbon)
CURB = 0.22                       # band top above the structure line on flights (hides the tread ends)
RAIL_H = 1.07                     # handrail top above the structure line
HR = 0.05                         # handrail tube size
MERGE_DEG = 45.0                  # flight 1 joins the circle here (plan angle, deg)
FOOT_W = 3.1                      # flight 1 first-tread length (plan line 1.41 m, extended: review r1 #1)
CLOSE_Y0, CLOSE_Y1 = 2.5, 4.0     # flight 1 outer side closed down to the floor below CLOSE_Y0, blending up to CLOSE_Y1
LAND_BEFORE, LAND_AFTER = 22.0, 36.0   # landing extent around the bridge ray (deg)
BRIDGE_W = 1.8
BRIDGE_OVER = 0.9                 # bridge runs this far past the default balcony edge (hidden in the plate)
DROP = 0.03                       # bridge/landing visual top below the level (no z-fight with the plate top)
SEG_DEG = 9.0                     # sampling of the circle (40 per turn)
STAIR_SEG = 0.45                  # STAIR_ helper segment length along the walkline
STAIR_EXT = 0.12                  # overlap (extrapolated) at both ends of each STAIR_ segment

WS_RISERS = 36
WS_GO = 0.30

_G = None


class Mesh:
    """Collects quads in plan coords (u, v, y) per material slot, then builds one object."""
    def __init__(self, name, mats):
        self.name = name; self.mats = mats; self.verts = []; self.faces = []; self.fm = []

    def quad(self, pts, m=0):
        base = len(self.verts)
        for (u, v, y) in pts:
            x, z = _G.W(u, v); self.verts.append((x, -z, y))
        self.faces.append(tuple(range(base, base + len(pts)))); self.fm.append(m)

    def build(self):
        import bpy
        me = bpy.data.meshes.new(self.name)
        me.from_pydata(self.verts, [], self.faces)
        for m in self.mats: me.materials.append(m)
        for p, m in zip(me.polygons, self.fm): p.material_index = m
        me.validate(); me.update()
        o = bpy.data.objects.new(self.name, me); bpy.context.collection.objects.link(o)
        return o


def _lerp(a, b, t):
    return (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)

def _bez(p0, p1, p2, p3, t):
    s = 1 - t
    return (s ** 3 * p0[0] + 3 * s * s * t * p1[0] + 3 * s * t * t * p2[0] + t ** 3 * p3[0],
            s ** 3 * p0[1] + 3 * s * s * t * p1[1] + 3 * s * t * t * p2[1] + t ** 3 * p3[1])

def _add(a, b, k=1.0):
    return (a[0] + b[0] * k, a[1] + b[1] * k)

def _unit(d):
    L = math.hypot(*d) or 1.0
    return (d[0] / L, d[1] / L)

def _dist(a, b):
    return math.hypot(b[0] - a[0], b[1] - a[1])

def obox(name, a, b, w, y0, y1, mat=None):
    """Oriented box centred on plan segment a->b, width w (valid for COL_/WALK_)."""
    d = _unit((b[0] - a[0], b[1] - a[1])); n = (-d[1], d[0])
    a2 = _add(a, n, -w / 2); b2 = _add(b, n, -w / 2)
    return _G.useg(name, mat, a2, b2, w, y0, y1, side=1)


# =====================================================================================================================
#  HELIX
# =====================================================================================================================
def helix_geometry(G):
    """Returns (samples, flights, info). samples: list of dict(I, O, y, kind, flight) along the whole helix;
    flights: list of dict(i0, i1, y0, y1, n) (sample index range, levels, riser count)."""
    H = G.L['stairs']['helix']
    C = tuple(H['centre']); R_OUT = H['r_outer']; R_EYE = H['r_eye']
    pol = lambda r, deg: (C[0] + r * math.cos(math.radians(deg)), C[1] + r * math.sin(math.radians(deg)))
    tang = lambda deg: (-math.sin(math.radians(deg)), math.cos(math.radians(deg)))   # CW-ascending tangent

    # bridge ray: nearest point of the default balcony edge to the helix centre
    e = [tuple(p) for p in G.L['void']['edge_default']]
    best = None
    for a, b in zip(e, e[1:]):
        d = (b[0] - a[0], b[1] - a[1]); L2 = d[0] ** 2 + d[1] ** 2
        t = max(0.0, min(1.0, ((C[0] - a[0]) * d[0] + (C[1] - a[1]) * d[1]) / L2))
        p = (a[0] + d[0] * t, a[1] + d[1] * t); r = _dist(p, C)
        if best is None or r < best[0]: best = (r, p)
    r_edge, p_edge = best
    th_b = math.degrees(math.atan2(p_edge[1] - C[1], p_edge[0] - C[0]))
    th_l0 = th_b - LAND_BEFORE; th_l1 = th_b + LAND_AFTER
    if th_l0 < MERGE_DEG + 30: raise RuntimeError('landing too close to the merge angle')

    # flight 1 fan: plan's first tread (NE tip) -> circle at MERGE_DEG
    t0 = H['first_treads'][0]
    P0, Q0 = tuple(t0[0]), tuple(t0[1])
    if _dist(P0, C) > _dist(Q0, C): P0, Q0 = Q0, P0      # P = inner end (nearer the loop centre)
    hd = _unit((-(Q0[1] - P0[1]), Q0[0] - P0[0]))       # walking direction = tread normal pointing toward the loop
    if hd[0] * (C[0] - P0[0]) + hd[1] * (C[1] - P0[1]) < 0: hd = (-hd[0], -hd[1])
    tail = [tuple(p) for p in H['tail']]
    td = _unit((tail[2][0] - tail[1][0], tail[2][1] - tail[1][1]))   # inner edge leaves along the plan tail
    P3 = pol(R_EYE, MERGE_DEG); Q3 = pol(R_OUT, MERGE_DEG); tg = tang(MERGE_DEG)
    # flare (review r1 #1): the first tread keeps the plan's line but runs FOOT_W from its inner end, toward the teardrop's
    # S side; the outer edge tapers to the helix band by the merge
    Q0 = _add(P0, _unit((Q0[0] - P0[0], Q0[1] - P0[1])), FOOT_W)
    P1 = _add(P0, td, 2.6); P2 = _add(P3, tg, -2.0)
    Q1 = _add(Q0, hd, 1.5); Q2 = _add(Q3, tg, -1.5)

    samples = []; flights = []
    def push(I, O, kind, fl):
        samples.append({'I': I, 'O': O, 'kind': kind, 'flight': fl, 'th': None})

    lv = ['floor', 'L2', 'L3', 'L4', 'L5', 'L6']
    # flight 1
    i0 = len(samples)
    NF = 22
    for k in range(NF):
        t = k / NF
        push(_bez(P0, P1, P2, P3, t), _bez(Q0, Q1, Q2, Q3, t), 'fan', 0)
    nb = max(2, int(math.ceil((th_l0 - MERGE_DEG) / SEG_DEG)))
    for k in range(nb + 1):
        th = MERGE_DEG + (th_l0 - MERGE_DEG) * k / nb
        push(pol(R_EYE, th), pol(R_OUT, th), 'circle', 0); samples[-1]['th'] = th
    flights.append({'i0': i0, 'i1': len(samples) - 1, 'y0': G.Y('floor'), 'y1': G.Y('L2'), 'n': 36})
    # landings + flights 2..5
    for f in range(1, 6):
        base = 360.0 * (f - 1)
        a0, a1 = th_l0 + base, th_l1 + base
        nl = max(2, int(math.ceil((a1 - a0) / SEG_DEG)))
        for k in range(1, nl + 1):
            th = a0 + (a1 - a0) * k / nl
            push(pol(R_EYE, th), pol(R_OUT, th), 'landing', f); samples[-1]['th'] = th
        if f == 5: break
        i0 = len(samples) - 1
        b0, b1 = a1, th_l0 + base + 360.0
        nf = int(math.ceil((b1 - b0) / SEG_DEG))
        for k in range(1, nf + 1):
            th = b0 + (b1 - b0) * k / nf
            push(pol(R_EYE, th), pol(R_OUT, th), 'circle', f); samples[-1]['th'] = th
        rise = G.Y(lv[f + 1]) - G.Y(lv[f])
        flights.append({'i0': i0, 'i1': len(samples) - 1, 'y0': G.Y(lv[f]), 'y1': G.Y(lv[f + 1]),
                        'n': int(math.ceil(rise / RISE_MAX))})

    # walkline arc length + structure line y
    for s in samples: s['W'] = _lerp(s['I'], s['O'], 0.5)
    for fl in flights:
        acc = [0.0]
        for i in range(fl['i0'] + 1, fl['i1'] + 1):
            acc.append(acc[-1] + _dist(samples[i - 1]['W'], samples[i]['W']))
        fl['L'] = acc[-1]; fl['acc'] = acc
        for k, i in enumerate(range(fl['i0'], fl['i1'] + 1)):
            samples[i]['y'] = fl['y0'] + (fl['y1'] - fl['y0']) * acc[k] / fl['L']
            samples[i]['s'] = acc[k]
    li = 0
    for s in samples:
        if s['kind'] == 'landing':
            s['y'] = G.Y(lv[s['flight']])
    info = {'C': C, 'R_OUT': R_OUT, 'R_EYE': R_EYE, 'th_b': th_b, 'th_l0': th_l0, 'th_l1': th_l1,
            'r_edge': r_edge, 'p_edge': p_edge, 'pol': pol}
    return samples, flights, info


def _interp_at(samples, fl, s):
    """inner/outer point at walkline arc length s of flight fl"""
    acc = fl['acc']; i0 = fl['i0']
    s = max(0.0, min(fl['L'], s))
    k = 0
    while k < len(acc) - 2 and acc[k + 1] < s: k += 1
    t = (s - acc[k]) / max(1e-9, acc[k + 1] - acc[k])
    a, b = samples[i0 + k], samples[i0 + k + 1]
    return _lerp(a['I'], b['I'], t), _lerp(a['O'], b['O'], t)


def build_helix(G, M, K):
    samples, flights, info = helix_geometry(G)
    C = info['C']
    white = Mesh('VC_helix_white', [M['white']])
    glass = Mesh('VC_helix_glass', [M['glass']])
    steel = Mesh('VC_helix_steel', [M['steel']])
    dark = Mesh('VC_helix_nosing', [M['dark_metal']])     # the photos' dark anti-slip strips at every nosing

    def inward(p, d):       # move point p toward the centre by d
        u = _unit((C[0] - p[0], C[1] - p[1])); return _add(p, u, d)

    def is_open(s):          # bridge opening on a landing (no glass/handrail on the outer side there)
        if s['kind'] != 'landing' or s['th'] is None: return False
        dth = (s['th'] - info['th_b'] + 180) % 360 - 180
        return abs(dth) < math.degrees(math.asin((BRIDGE_W / 2) / info['R_OUT'])) + 0.5

    floor = G.Y('floor')
    def curb(s): return 0.0 if s['kind'] == 'landing' else CURB

    # outward normals for the fan part (centre-based inward() is wrong far from the loop): use local edge normals
    def edge_in(pts, i, other):
        a = pts[max(0, i - 1)]; b = pts[min(len(pts) - 1, i + 1)]
        d = _unit((b[0] - a[0], b[1] - a[1])); n = (-d[1], d[0])
        if n[0] * (other[0] - pts[i][0]) + n[1] * (other[1] - pts[i][1]) < 0: n = (-n[0], -n[1])
        return n
    Ipts = [s['I'] for s in samples]; Opts = [s['O'] for s in samples]
    for i, s in enumerate(samples):
        s['nO'] = edge_in(Opts, i, s['I'])   # unit normal at O pointing toward I (into the stair)
        s['nI'] = edge_in(Ipts, i, s['O'])   # unit normal at I pointing toward O

    def band_bottom(smp, depth, closed):
        y = smp['y']
        if closed and smp['flight'] == 0 and smp['kind'] != 'landing':
            if y <= CLOSE_Y0: return floor
            if y < CLOSE_Y1:
                k = (y - CLOSE_Y0) / (CLOSE_Y1 - CLOSE_Y0); k = k * k * (3 - 2 * k)      # smooth sweep up from the floor
                return floor + k * (CLOSE_Y1 - depth - floor)
        return max(floor, y - depth)

    def band(pts_key, n_key, t, depth, i, j, closed=False):
        a, b = samples[i], samples[j]
        if a['flight'] != b['flight'] and not (b['kind'] == 'landing' or a['kind'] == 'landing'): return
        pa, pb = a[pts_key], b[pts_key]
        qa, qb = _add(pa, a[n_key], t), _add(pb, b[n_key], t)
        ya0, yb0 = band_bottom(a, depth, closed), band_bottom(b, depth, closed)
        ya1, yb1 = a['y'] + curb(a), b['y'] + curb(b)
        white.quad([(pa[0], pa[1], ya0), (pb[0], pb[1], yb0), (pb[0], pb[1], yb1), (pa[0], pa[1], ya1)])   # outer face
        white.quad([(qa[0], qa[1], ya0), (qa[0], qa[1], ya1), (qb[0], qb[1], yb1), (qb[0], qb[1], yb0)])   # inner face
        white.quad([(pa[0], pa[1], ya1), (pb[0], pb[1], yb1), (qb[0], qb[1], yb1), (qa[0], qa[1], ya1)])   # top
        if ya0 > floor + 0.01 or yb0 > floor + 0.01:
            white.quad([(pa[0], pa[1], ya0), (qa[0], qa[1], ya0), (qb[0], qb[1], yb0), (pb[0], pb[1], yb0)])  # bottom

    def rail(pts_key, n_key, off, i, j, skip_open=False):
        a, b = samples[i], samples[j]
        if skip_open and (is_open(a) or is_open(b)): return
        pa, pb = _add(a[pts_key], a[n_key], off), _add(b[pts_key], b[n_key], off)
        ya, yb = a['y'], b['y']
        glass.quad([(pa[0], pa[1], ya + curb(a)), (pb[0], pb[1], yb + curb(b)),
                    (pb[0], pb[1], yb + RAIL_H - HR), (pa[0], pa[1], ya + RAIL_H - HR)])
        # handrail: square tube centred on the glass line
        ha0, hb0 = _add(pa, a[n_key], -HR / 2), _add(pb, b[n_key], -HR / 2)
        ha1, hb1 = _add(pa, a[n_key], HR / 2), _add(pb, b[n_key], HR / 2)
        for (p0, q0, p1, q1, y0a, y0b, y1a, y1b) in [
                (ha0, hb0, ha1, hb1, ya + RAIL_H, yb + RAIL_H, ya + RAIL_H, yb + RAIL_H),               # top
                (ha0, hb0, ha1, hb1, ya + RAIL_H - HR, yb + RAIL_H - HR, ya + RAIL_H - HR, yb + RAIL_H - HR)]:   # bottom
            steel.quad([(p0[0], p0[1], y0a), (q0[0], q0[1], y0b), (q1[0], q1[1], y1b), (p1[0], p1[1], y1a)])
        for (p, q) in [(ha0, hb0), (ha1, hb1)]:                                                       # sides
            steel.quad([(p[0], p[1], ya + RAIL_H - HR), (q[0], q[1], yb + RAIL_H - HR), (q[0], q[1], yb + RAIL_H), (p[0], p[1], ya + RAIL_H)])

    n = len(samples)
    for i in range(n - 1):
        j = i + 1
        band('O', 'nO', OUT_T, OUT_DEPTH, i, j, closed=True)
        band('I', 'nI', IN_T, IN_DEPTH, i, j)
        rail('O', 'nO', OUT_T / 2, i, j, skip_open=True)
        rail('I', 'nI', IN_T / 2, i, j)
        # ruled soffit between the band bottoms
        a, b = samples[i], samples[j]
        pa, pb = _add(a['I'], a['nI'], IN_T), _add(b['I'], b['nI'], IN_T)
        qa, qb = _add(a['O'], a['nO'], OUT_T), _add(b['O'], b['nO'], OUT_T)
        ya_i, yb_i = max(floor + 0.01, a['y'] - IN_DEPTH), max(floor + 0.01, b['y'] - IN_DEPTH)
        ya_o, yb_o = max(floor + 0.01, a['y'] - OUT_DEPTH), max(floor + 0.01, b['y'] - OUT_DEPTH)
        white.quad([(pa[0], pa[1], ya_i), (qa[0], qa[1], ya_o), (qb[0], qb[1], yb_o), (pb[0], pb[1], yb_i)])
        if 'landing' in (a['kind'], b['kind']) and abs(a['y'] - b['y']) < 1e-6:   # landing deck
            y = a['y'] - DROP
            white.quad([(pa[0], pa[1], y), (qa[0], qa[1], y), (qb[0], qb[1], y), (pb[0], pb[1], y)])

    # treads + risers per flight
    for fl in flights:
        nr = fl['n']; rise = (fl['y1'] - fl['y0']) / nr; g = fl['L'] / (nr - 1)
        prev = None
        for j in range(nr):
            I, O = _interp_at(samples, fl, j * g)
            ytop = fl['y0'] + (j + 1) * rise if j < nr - 1 else fl['y1'] - DROP
            ybot = fl['y0'] + j * rise
            white.quad([(I[0], I[1], ybot), (O[0], O[1], ybot), (O[0], O[1], ytop), (I[0], I[1], ytop)])   # riser
            if j < nr - 1:
                I2, O2 = _interp_at(samples, fl, (j + 1) * g)
                white.quad([(I[0], I[1], ytop), (O[0], O[1], ytop), (O2[0], O2[1], ytop), (I2[0], I2[1], ytop)])
                fa, fb = 0.03 / g, 0.065 / g                    # strip 0.03 .. 0.065 behind the nosing
                ka, kb = IN_T / max(0.5, _dist(I, O)), 1 - OUT_T / max(0.5, _dist(I, O))
                Ia, Oa = _lerp(I, I2, fa), _lerp(O, O2, fa); Ib, Ob = _lerp(I, I2, fb), _lerp(O, O2, fb)
                pts = [_lerp(Ia, Oa, ka), _lerp(Ia, Oa, kb), _lerp(Ib, Ob, kb), _lerp(Ib, Ob, ka)]
                dark.quad([(q[0], q[1], ytop + 0.004) for q in pts])
        fl['rise'] = rise; fl['g'] = g

    # landing bridges L2..L6 (visual; the plate covers the part beyond the edge, DROP keeps them apart)
    pol = info['pol']; th_b = info['th_b']; d = (math.cos(math.radians(th_b)), math.sin(math.radians(th_b)))
    nrm = (-d[1], d[0])
    r0 = info['R_OUT'] - OUT_T - 0.05; r1 = info['r_edge'] + BRIDGE_OVER
    for lvn in ['L2', 'L3', 'L4', 'L5', 'L6']:
        y = G.Y(lvn) - DROP; yb = G.Y(lvn) - 0.45
        A = _add(info['C'], d, r0); B = _add(info['C'], d, r1)
        c = [_add(A, nrm, -BRIDGE_W / 2), _add(B, nrm, -BRIDGE_W / 2), _add(B, nrm, BRIDGE_W / 2), _add(A, nrm, BRIDGE_W / 2)]
        white.quad([(p[0], p[1], y) for p in c])
        white.quad([(p[0], p[1], yb) for p in c[::-1]])
        for k in (0, 2):
            p, q = c[k], c[k + 1]
            white.quad([(p[0], p[1], yb), (q[0], q[1], yb), (q[0], q[1], y), (p[0], p[1], y)])
        # bridge side glass + handrail up to the default edge
        re = info['r_edge'] - 0.08
        for side in (-1, 1):
            a = _add(_add(info['C'], d, info['R_OUT'] - 0.02), nrm, side * (BRIDGE_W / 2 - 0.05))
            b = _add(_add(info['C'], d, re), nrm, side * (BRIDGE_W / 2 - 0.05))
            Y = G.Y(lvn)
            glass.quad([(a[0], a[1], Y), (b[0], b[1], Y), (b[0], b[1], Y + RAIL_H - HR), (a[0], a[1], Y + RAIL_H - HR)])
            for (o0, o1) in [(-HR / 2, HR / 2)]:
                a0, b0 = _add(a, nrm, o0), _add(b, nrm, o0); a1, b1 = _add(a, nrm, o1), _add(b, nrm, o1)
                for yy in (Y + RAIL_H, Y + RAIL_H - HR):
                    steel.quad([(a0[0], a0[1], yy), (b0[0], b0[1], yy), (b1[0], b1[1], yy), (a1[0], a1[1], yy)])
                for (p, q) in [(a0, b0), (a1, b1)]:
                    steel.quad([(p[0], p[1], Y + RAIL_H - HR), (q[0], q[1], Y + RAIL_H - HR), (q[0], q[1], Y + RAIL_H), (p[0], p[1], Y + RAIL_H)])
            if lvn == 'L2':
                obox(f'COL_VC_bridge_{"ab"[side > 0]}', a, b, 0.1, Y - 0.1, Y + RAIL_H + 0.05)
        if lvn == 'L2':
            obox('WALK_VC_bridge', _add(info['C'], d, info['R_OUT'] - 0.4), _add(info['C'], d, r1), BRIDGE_W - 0.1, G.Y('L2') - 0.05, G.Y('L2'))

    for m in (white, glass, steel, dark): m.build()

    # ---------------- helpers: flight 1 ----------------
    f1 = flights[0]; y0, y1 = f1['y0'], f1['y1']; g = f1['g']
    # ramp: y linear from y0 at s=-g/2 to y1 at s=L+g/2 (passes through the middle of every tread)
    Ltot = f1['L'] + g
    def ramp(s): return y0 + (y1 - y0) * (s + g / 2) / Ltot
    def lane(s, f):
        """point at fraction f across the clear tread span (inside both stringers) at walkline arc length s; s outside
        [0, L] is extrapolated along the lane's own direction"""
        def at(q):
            I, O = _interp_at(samples, f1, q); d = _unit((O[0] - I[0], O[1] - I[1]))
            Ic, Oc = _add(I, d, IN_T), _add(O, d, -OUT_T)
            return _lerp(Ic, Oc, f), _dist(Ic, Oc)
        if 0.0 <= s <= f1['L']: return at(s)
        e = 0.0 if s < 0 else f1['L']; e2 = 0.05 if s < 0 else f1['L'] - 0.05
        p0, w0 = at(e); p1, _ = at(e2); dd = _unit((p0[0] - p1[0], p0[1] - p1[1]))
        return _add(p0, dd, abs(s - e) * _dist(p0, p1) / 0.05), w0
    # STAIR_: NLANE parallel chains (the flared foot is up to 3 m wide), each lane following its own line across the
    # treads, segments <= STAIR_SEG on the walkline, extrapolated overlap STAIR_EXT at both ends of every box
    NLANE = 3
    nseg = int(math.ceil((f1['L'] + g) / STAIR_SEG))
    sa = -g / 2; step = (f1['L'] + g) / nseg
    stair_segs = []
    for ln in range(NLANE):
        fc = (ln + 0.5) / NLANE
        for k in range(nseg):
            s0, s1 = sa + k * step, sa + (k + 1) * step
            a, wa = lane(s0, fc); b, wb = lane(s1, fc)
            L = _dist(a, b)
            if L < 1e-3: continue
            dd = _unit((b[0] - a[0], b[1] - a[1]))
            ea = STAIR_EXT if k > 0 else 0.0; eb = STAIR_EXT if k < nseg - 1 else 0.0
            A = _add(a, dd, -ea); B = _add(b, dd, eb)
            ya = ramp(s0) - (ramp(s1) - ramp(s0)) * ea / L
            yb = ramp(s1) + (ramp(s1) - ramp(s0)) * eb / L
            w = min(wa, wb) / NLANE + 0.12
            _G.useg_dir(f'STAIR_VC_helix_{ln}_{k:02d}', None, A, B, w, ya, yb)
            stair_segs.append((A, B, w, ya, yb))
    # balustrade colliders along flight 1 (inner + outer), y from the structure line - 0.3 to + 1.1
    for key, nk, t in (('I', 'nI', IN_T), ('O', 'nO', OUT_T)):
        for k, i in enumerate(range(f1['i0'], f1['i1'])):
            a, b = samples[i], samples[i + 1]
            pa, pb = _add(a[key], a[nk], t / 2), _add(b[key], b[nk], t / 2)
            ylo = min(a['y'], b['y']) - 0.3; yhi = max(a['y'], b['y']) + RAIL_H + 0.05
            if key == 'O' and min(a['y'], b['y']) < CLOSE_Y1: ylo = -0.1      # outer side closed down to the floor
            obox(f'COL_VC_helix_{key}_{k:02d}', pa, pb, 0.12, max(-0.2, ylo), yhi)
    # L2 landing: WALK_ (chord boxes) + colliders on the eye side, the outer side outside the bridge, stop at flight 2
    Y2 = G.Y('L2')
    land = [s for s in samples if s['kind'] == 'landing' and s['flight'] == 1]
    land = [samples[f1['i1']]] + land
    rm = (info['R_EYE'] + IN_T + info['R_OUT'] - OUT_T) / 2; wland = info['R_OUT'] - OUT_T - info['R_EYE'] - IN_T
    for k in range(len(land) - 1):
        a = _lerp(land[k]['I'], land[k]['O'], 0.5); b = _lerp(land[k + 1]['I'], land[k + 1]['O'], 0.5)
        dd = _unit((b[0] - a[0], b[1] - a[1]))
        obox(f'WALK_VC_landing_{k:02d}', _add(a, dd, -0.15 if k else 0.0), _add(b, dd, 0.15), wland + 0.1, Y2 - 0.05, Y2)
        pa, pb = _add(land[k]['I'], land[k]['nI'], IN_T / 2), _add(land[k + 1]['I'], land[k + 1]['nI'], IN_T / 2)
        obox(f'COL_VC_landing_eye_{k:02d}', pa, pb, 0.12, Y2 - 0.3, Y2 + RAIL_H + 0.05)
        if not (is_open(land[k]) and is_open(land[k + 1])):
            pa, pb = _add(land[k]['O'], land[k]['nO'], OUT_T / 2), _add(land[k + 1]['O'], land[k + 1]['nO'], OUT_T / 2)
            obox(f'COL_VC_landing_out_{k:02d}', pa, pb, 0.12, Y2 - 0.3, Y2 + RAIL_H + 0.05)
    e = land[-1]
    obox('COL_VC_helix_stop', e['I'], e['O'], 0.2, Y2, 7.0)
    return {'samples': samples, 'flights': flights, 'info': info, 'stair_segs': stair_segs}


# =====================================================================================================================
#  WEST STRAIGHT STAIR
# =====================================================================================================================
def _side_prism(name, mat, poly_uy, v0, v1):
    """Prism from a polygon in the vertical (u, y) plane, extruded along v from v0 to v1."""
    m = Mesh(name, [mat]); n = len(poly_uy)
    m.quad([(u, v0, y) for u, y in poly_uy])
    m.quad([(u, v1, y) for u, y in poly_uy[::-1]])
    for i in range(n):
        (ua, ya), (ub, yb) = poly_uy[i], poly_uy[(i + 1) % n]
        m.quad([(ua, v0, ya), (ub, v0, yb), (ub, v1, yb), (ua, v1, ya)])
    return m.build()


def build_west_stair(G, M, K):
    import bpy
    ws = G.L['rooms']['west_stair']['poly']
    u_top = min(p[0] for p in ws); u_foot = max(p[0] for p in ws)
    vN = min(p[1] for p in ws); vS = max(p[1] for p in ws)
    yF, y2 = G.Y('floor'), G.Y('L2')
    rise = (y2 - yF) / WS_RISERS
    u_last = u_foot - WS_GO * (WS_RISERS - 1)          # last riser (onto the top step)
    WALL_T = 0.15
    v0, v1 = vN + WALL_T, vS                             # tread span (S end runs into shell's concrete wall)

    # treads: one linked mesh (terrazzo top + sides, white riser facing +u)
    tm = bpy.data.meshes.new('VC_ws_tread')
    w = v1 - v0
    # build in plan-local coords (x along -u, z along +v); faces
    import bmesh
    bm = bmesh.new()
    V = [bm.verts.new((0, 0, 0)) for _ in range(8)]
    def setv(i, du, dv, dy): V[i].co = (du, dv, dy)
    k = 0
    for du in (0.0, WS_GO + 0.02):
        for dv in (0.0, w):
            for dy in (-rise, 0.0):
                setv(k, du, dv, dy); k += 1
    # index = du_i*4 + dv_i*2 + dy_i
    f = lambda a, b, c, d: bm.faces.new((V[a], V[b], V[c], V[d]))
    riser = f(0, 2, 3, 1)            # du=0 face (front, toward +u = down the stair)
    top = f(1, 3, 7, 5)
    back = f(4, 5, 7, 6)
    s1 = f(0, 1, 5, 4); s2 = f(2, 6, 7, 3); bot = f(0, 4, 6, 2)
    tm.materials.append(M['floor']); tm.materials.append(M['white'])
    for fc in (top, back, s1, s2, bot): fc.material_index = 0
    riser.material_index = 1
    bm.to_mesh(tm); bm.free()
    # local frame: +x = -u (up the stair), +y = +v, z = y. Place each instance with a matrix.
    from mathutils import Matrix
    O = G.W(0, 0); TU, NV = G.TU, G.NV
    for k in range(WS_RISERS - 1):
        u_front = u_foot - WS_GO * k
        ytop = yF + rise * (k + 1)
        ob = bpy.data.objects.new(f'VC_ws_tread_{k:02d}', tm); bpy.context.collection.objects.link(ob)
        # map local (a, b, c) -> plan (u_front - a, v0 + b) -> world (x, z) -> blender (x, -z, y)
        ex = (-TU[0], TU[1])       # blender xy of +a  (u decreasing): world (-TU) -> blender (x, -z)
        ey = (NV[0], -NV[1])       # +b = +v
        ox, oz = G.W(u_front, v0)
        ob.matrix_world = Matrix(((ex[0], ey[0], 0, ox), (ex[1], ey[1], 0, -oz), (0, 0, 1, ytop), (0, 0, 0, 1)))
    # top step (u_last .. u_top) at L2
    G.ubox('VC_ws_topstep', M['floor'], u_top, u_last, y2 - 0.3, y2, v0, v1)
    G.ubox('VC_ws_topriser', M['white'], u_last - 0.005, u_last + 0.005, y2 - rise, y2, v0, v1)

    # structure (nosing) line: y at riser k = yF + rise*(k+1) at u = u_foot - 0.3k
    line = lambda u: yF + rise + (u_foot - u) / WS_GO * rise
    # N side: wall_dark closure under the stair, white stringer band, glass + handrail on top
    u_s = u_foot - 3 * WS_GO
    pts_dark = [(u_s, yF), (u_top, yF), (u_top, y2 - 0.35), (u_last, y2 - 0.35), (u_s, line(u_s) - 0.35)]
    _side_prism('VC_ws_north_wall', M['wall_dark'], pts_dark[::-1], vN, vN + WALL_T)
    pts_str = [(u_foot, yF), (u_foot, line(u_foot) + 0.12), (u_last, y2 + 0.12), (u_top, y2 + 0.12), (u_top, y2 - 0.35),
               (u_last, y2 - 0.35), (u_s, line(u_s) - 0.35), (u_s, yF)]
    _side_prism('VC_ws_north_stringer', M['white'], pts_str, vN - 0.01, vN + WALL_T + 0.01)
    gm = Mesh('VC_ws_glass', [M['glass']]); sm = Mesh('VC_ws_steel', [M['steel']])
    vg = vN + WALL_T / 2
    pts = [(u_foot, line(u_foot)), (u_last, y2)]
    a, b = pts
    gm.quad([(a[0], vg, a[1] + 0.12), (b[0], vg, b[1] + 0.12), (b[0], vg, b[1] + RAIL_H - HR), (a[0], vg, a[1] + RAIL_H - HR)])
    def tube(m, a, b, vc, yoff):
        for (dv0, dv1, y0f, y1f) in [(-HR / 2, HR / 2, 0, 0), (-HR / 2, HR / 2, -HR, -HR)]:
            m.quad([(a[0], vc + dv0, a[1] + yoff + y0f), (b[0], vc + dv0, b[1] + yoff + y0f),
                    (b[0], vc + dv1, b[1] + yoff + y1f), (a[0], vc + dv1, a[1] + yoff + y1f)])
        for dv in (-HR / 2, HR / 2):
            m.quad([(a[0], vc + dv, a[1] + yoff - HR), (b[0], vc + dv, b[1] + yoff - HR),
                    (b[0], vc + dv, b[1] + yoff), (a[0], vc + dv, a[1] + yoff)])
    tube(sm, a, b, vg, RAIL_H)
    # S side: steel handrail on brackets along shell's concrete wall (0.9 m above the nosing line)
    vh = v1 - 0.08
    tube(sm, (u_foot + 0.3, line(u_foot)), (u_last - 0.3, y2), vh, 0.9)
    for k in range(0, WS_RISERS, 6):
        uu = u_foot - WS_GO * k - 0.15; yy = line(uu)
        sm.quad([(uu - 0.015, vh, yy + 0.9 - HR), (uu + 0.015, vh, yy + 0.9 - HR), (uu + 0.015, v1, yy + 0.9 - HR), (uu - 0.015, v1, yy + 0.9 - HR)])
    # a middle handrail? (photo ISEC_Atrium shows the rails on the sides only) -> none
    gm.build(); sm.build()
    # W end closure under the top landing (u_top .. u_top + 0.15)
    G.ubox('VC_ws_west_end', M['wall_dark'], u_top + 0.05, u_top + 0.15, yF, y2 - 0.35, v0, v1 - 0.02)

    # ---------------- helpers ----------------
    # ramp from half a going in front of the first riser (floor) to half a tread past the last riser (L2): feet sit on the
    # nosing line (<= one riser above a tread at the very top) and the ramp meets any L2 WALK_ ending at u <= 8.66
    # (atrium's strips reach u 8.66 over the well) with a step < 0.1 (review r1 #2)
    u_ramp_top = u_last + WS_GO / 2
    G.ubox_dir('STAIR_VC_west', None, u_ramp_top, u_foot + WS_GO, yF, y2, v0 + 0.05, v1 - 0.05, (-1, 0))
    K.walk_fill('VC_west_top', [(u_top - 1.6, v0), (u_ramp_top, v0), (u_ramp_top, v1), (u_top - 1.6, v1)], y2, step=0.95)
    # side colliders, split in 1.8 m pieces with their own y range (floor .. nosing line + 1.1)
    nP = int(math.ceil((u_foot - u_last) / 1.8))
    for k in range(nP):
        ua = u_foot - (u_foot - u_last) * k / nP; ub = u_foot - (u_foot - u_last) * (k + 1) / nP
        yh = min(y2, line(ub)) + RAIL_H + 0.05
        G.ubox(f'COL_VC_ws_N_{k}', None, ub, ua, -0.1, yh, vN, vN + WALL_T)
        G.ubox(f'COL_VC_ws_S_{k}', None, ub, ua, -0.1, yh, v1 - 0.02, v1 + 0.12)
    # under the upper run nobody walks in from the W end / top landing gap
    G.ubox('COL_VC_ws_west_end', None, u_top + 0.05, u_top + 0.2, -0.1, y2 - 0.4, v0, v1)
    return {'u_top': u_top, 'u_foot': u_foot, 'u_last': u_last, 'v0': v0, 'v1': v1, 'rise': rise}


def build(bk, G, M, K):
    global _G
    _G = G
    h = build_helix(G, M, K)
    w = build_west_stair(G, M, K)
    i = h['info']
    print('[circulation] helix bridge ray %.1f deg, landing %.1f..%.1f, edge r %.2f at (%.2f, %.2f); flights %s'
          % (i['th_b'], i['th_l0'], i['th_l1'], i['r_edge'], i['p_edge'][0], i['p_edge'][1],
             [(f['n'], round(f['L'], 2), round(f.get('rise', 0), 3), round(f.get('g', 0), 3)) for f in h['flights']]))
    print('[circulation] west stair u %.2f..%.2f (last riser %.2f), v %.2f..%.2f, rise %.4f'
          % (w['u_top'], w['u_foot'], w['u_last'], w['v0'], w['v1'], w['rise']))
