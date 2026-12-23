"""Cabot Center zone `cage` (prefix C_): the Cage (Solomon Indoor Track) structure and fit-out, round 1.

Owns: white diamond-lattice steel columns, roof trusses + gable girders + purlins + deck underside, high-bay lights, turf
infield, lane lines of the SE straight, the divider net curtain, the batting tunnel, the L-screen, the SE wall pads.
Sources and the solved cameras: research/interiors/cabot-center/cage-notes.md. Conventions as zone_shell (plan-local
meshes (u, v, y) placed with the exact plan affine; helpers through G / K).
"""
import math

CAGE = 0.15
EAVE_IN, RIDGE_IN, V_RIDGE = 10.8, 12.3, 26.3     # same deck function as zone_shell (exterior eave/ridge - 0.6)
HALL_U = 57.775                                   # hall_foot Huntington length
BAY = HALL_U / 6                                  # 9.63 m = 5 glazing modules (1.93): NE-gable column rhythm solved in
                                                  # track26 (9.5-9.9 m) and the 6 equal bays it gives along u
TRUSS_U = [BAY * k for k in range(1, 6)]
COL_TOP = 8.4        # truss bottom chord / column top: track26 solved camera, far-wall column tops at y 445 px -> 8.4 m
# NE gable lattice columns (v): anchored on the brick pier between the 2 NE door groups (Street View, v 15.0-16.85,
# centre 15.9) with the 9.65 m rhythm; track26 solve gives 6.1 / 15.75 / 25.4 / 35.05 (+-0.5)
GABLE_V = [15.9 + 9.65 * k for k in (-1, 0, 1, 2, 3)]
PAD_H = 2.0          # red column pads (track26 far wall: pads to ~2 m)
# turf infield + divider curtain + tunnel + L-screen: track26 solved camera (cage-notes.md), +-1 column module
TURF = (0.8, 40.0, 0.8, 42.5)                     # u0, u1, v0, v1: green/red edge back-projected v 41.9 / 42.3 / 43.8, corner u 40.3
NET_END = ((38.96, 46.97), (41.97, 44.23))        # full-height net, floor edge back-projected (observed span only)
TUNNEL = (17.0, 38.0, 45.0, 48.7)                 # batting tunnel: full-height net sides seen end-on behind the L-screen
                                                  # (v 45.7 / 48.7 back-projected, 3.8 m wide); u0 = 21 m (70 ft) back: ASK
LSCREEN = (41.3, 48.4, 50.16)                     # u, v0, v1: base/wheel points back-projected (2.13 m = 7 ft screen)
LANE_OFF = [0.88, 1.74, 2.63, 3.51]               # lane lines from the SE skin: back-projected v 50.03 / 49.17 / 48.28 / 47.40 at u 43
LANE_FULL = 2                                     # lines 1-2 along the whole straight (seen to the vanishing point); 3-4 only u >= 38


def y_deck(v):
    return EAVE_IN + (RIDGE_IN - EAVE_IN) * max(0.0, 1 - abs(v - V_RIDGE) / (V_RIDGE - 0.3))


_G = None


class PM:
    def __init__(self):
        self.vs, self.fs = [], []

    def _add(self, pts, faces):
        k = len(self.vs); self.vs += pts; self.fs += [tuple(k + i for i in f) for f in faces]

    def hexa(self, p):
        """8 corners: bottom quad 0-3, top quad 4-7 (same order)."""
        self._add(p, [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)])

    def box(self, u0, u1, v0, v1, y0, y1):
        u0, u1 = sorted((u0, u1)); v0, v1 = sorted((v0, v1))
        self.hexa([(u0, v0, y0), (u1, v0, y0), (u1, v1, y0), (u0, v1, y0), (u0, v0, y1), (u1, v0, y1), (u1, v1, y1), (u0, v1, y1)])

    def beam(self, p0, p1, w, h=None):
        """square-ish member between 3D plan points p0, p1 (u, v, y); w across (horizontal), h the other way."""
        h = w if h is None else h
        d = [p1[i] - p0[i] for i in range(3)]; L = math.sqrt(sum(c * c for c in d)) or 1e-6; d = [c / L for c in d]
        up = (0, 0, 1)
        s = (d[1] * up[2] - d[2] * up[1], d[2] * up[0] - d[0] * up[2], d[0] * up[1] - d[1] * up[0])
        if math.sqrt(sum(c * c for c in s)) < 1e-6: s = (1, 0, 0)
        ls = math.sqrt(sum(c * c for c in s)); s = [c / ls for c in s]
        t = (s[1] * d[2] - s[2] * d[1], s[2] * d[0] - s[0] * d[2], s[0] * d[1] - s[1] * d[0])
        def q(p, a, b): return tuple(p[i] + s[i] * a * w / 2 + t[i] * b * h / 2 for i in range(3))
        # plan-local axes: (u, v, y) -> index 0, 1, 2 with y "up" = index 2
        P0 = [q(p0, a, b) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
        P1 = [q(p1, a, b) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
        self._add(P0 + P1, [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)])

    def quad(self, a, b, c, d, t=0.0):
        if t:
            n = (0, 0, t)
            self.hexa([a, b, c, d] + [tuple(p[i] + n[i] for i in range(3)) for p in (a, b, c, d)])
        else:
            self._add([a, b, c, d], [(0, 1, 2, 3)])

    def build(self, name, mat):
        import bpy, bmesh
        from mathutils import Matrix
        G = _G
        me = bpy.data.meshes.new(name); me.from_pydata(self.vs, [], self.fs); me.update()
        bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
        me.materials.append(mat)
        o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o)
        o.matrix_world = Matrix(((G.TU[0], G.NV[0], 0, G.N0[0]), (-G.TU[1], -G.NV[1], 0, -G.N0[1]), (0, 0, 1, 0), (0, 0, 0, 1)))
        self.vs, self.fs = [], []
        return o


def lattice_column(pm, pm_pad, cu, cv, axis, depth=0.35, w0=0.6, w1=2.2, top=COL_TOP, pad=False, flush=0):
    """diamond-lattice column: two chords in the plane spanned by plan `axis` ((1,0) or (0,1)) and y, X-lattice between
    them (5 diamonds, track26/ngn09), a cap plate; optional red pad around the foot (0.15..PAD_H).
    flush=0: symmetric taper about (cu, cv); flush=+1/-1: the chord on that side of the axis stays vertical at (cu, cv)
    (column standing against a wall, ngn07/ngn08: SE wall), the other one tapers outward."""
    au, av = axis
    def P(s, y): return (cu + au * s, cv + av * s, y)
    cw = 0.22
    ys = [CAGE + (top - CAGE) * k / 5 for k in range(6)]
    wid = lambda y: w0 + (w1 - w0) * (y - CAGE) / (top - CAGE)
    if flush == 0:
        lo = lambda y: -wid(y) / 2; hi = lambda y: wid(y) / 2
    elif flush > 0:
        lo = lambda y: -wid(y); hi = lambda y: 0.0
    else:
        lo = lambda y: 0.0; hi = lambda y: wid(y)
    ww = (cw, depth) if au == 0 else (depth, cw)
    pm.beam(P(lo(CAGE) + cw / 2, CAGE), P(lo(top) + cw / 2, top), *ww)
    pm.beam(P(hi(CAGE) - cw / 2, CAGE), P(hi(top) - cw / 2, top), *ww)
    for k in range(5):                                    # X diagonals per panel
        y0, y1 = ys[k], ys[k + 1]
        pm.beam(P(lo(y0) + cw, y0), P(hi(y1) - cw, y1), *((0.14, depth * 0.8) if au == 0 else (depth * 0.8, 0.14)))
        pm.beam(P(hi(y0) - cw, y0), P(lo(y1) + cw, y1), *((0.14, depth * 0.8) if au == 0 else (depth * 0.8, 0.14)))
    a0, a1 = lo(top), hi(top)
    if au:
        pm.box(cu + a0, cu + a1, cv - depth / 2, cv + depth / 2, top - 0.2, top)
    else:
        pm.box(cu - depth / 2, cu + depth / 2, cv + a0, cv + a1, top - 0.2, top)
    if pad:
        b0, b1 = lo(CAGE) - 0.1, hi(CAGE) + 0.1
        if au: pm_pad.box(cu + b0, cu + b1, cv - depth / 2 - 0.1, cv + depth / 2 + 0.1, CAGE, PAD_H)
        else: pm_pad.box(cu - depth / 2 - 0.1, cu + depth / 2 + 0.1, cv + b0, cv + b1, CAGE, PAD_H)


def build(bk, G, M, K):
    global _G
    _G = G
    A, B, C, D = G.L('hall_ui')
    def v_se(u): return D[1] + (C[1] - D[1]) * (u - D[0]) / (C[0] - D[0])
    st = PM(); pad = PM(); deck = PM(); lt = PM(); turf = PM(); line = PM(); net = PM(); dark = PM(); blk = PM(); wpad = PM()

    # ------------------------------------------------------------ columns
    cols = []                                              # (cu, cv, axis, depth) for colliders
    for u in TRUSS_U:                                      # long faces: lattice in the truss plane (v)
        lattice_column(st, pad, u, 1.5, (0, 1)); cols.append((u, 1.5, (0, 1)))          # Huntington: symmetric (ngn09)
        vw = v_se(u) - 0.3                                                                 # SE: against the wall (ngn07/08),
        lattice_column(st, pad, u, vw, (0, 1), w0=0.5, w1=1.8, flush=1)                    # clear of the lanes (track26)
        cols.append((u, vw - 0.3, (0, 1)))
    for v in GABLE_V:                                      # NE gable (u 0.3 skin): lattice parallel to the wall, red pads
        lattice_column(st, pad, 0.3 + 0.15 + 0.3, v, (0, 1), w1=1.9, pad=True); cols.append((0.75, v, (0, 1)))
    for v in GABLE_V[:-1]:                                 # SW (Forsyth) gable: same rhythm (ASK; v <= 50.4)
        lattice_column(st, pad, 57.45 - 0.45, v, (0, 1), w1=1.9); cols.append((57.0, v, (0, 1)))

    # ------------------------------------------------------------ trusses (span v), gable girders, purlins, deck
    def truss(u, v0, v1, d_top=0.45):
        span = v1 - v0; n = max(4, round(span / 2.5)); pts = [v0 + span * k / n for k in range(n + 1)]
        top = lambda v: y_deck(v) - 0.2 - 0.125
        bot = COL_TOP + 0.125
        st.beam((u, v0, bot), (u, v1, bot), 0.25)
        vv = sorted(set(pts + ([V_RIDGE] if v0 < V_RIDGE < v1 else [])))
        for a, b in zip(vv, vv[1:]):
            st.beam((u, a, top(a)), (u, b, top(b)), 0.25)
        for k, v in enumerate(pts):
            st.beam((u, v, bot), (u, v, top(v)), 0.15)
            if k < n:
                vn = pts[k + 1]
                if (v + vn) / 2 < V_RIDGE: st.beam((u, v, top(v)), (u, vn, bot), 0.15)   # Pratt diagonals toward mid-span
                else: st.beam((u, v, bot), (u, vn, top(vn)), 0.15)
        return pts
    pts = None
    for u in TRUSS_U:
        p = truss(u, 0.4, v_se(u) - 0.3)
        pts = pts or p
    for u, vend in ((0.75, D[1] - 0.3), (57.0, C[1] - 0.3)):          # gable girders on the gable column tops
        st.beam((u, 0.4, COL_TOP + 0.2), (u, vend, COL_TOP + 0.2), 0.3, 0.4)
        for a, b in ((0.4, V_RIDGE), (V_RIDGE, vend)):
            st.beam((u, a, y_deck(a) - 0.3), (u, b, y_deck(b) - 0.3), 0.25)
    for v in pts:                                                      # purlins along u at the panel points
        ve = min(v, 50.2)
        st.beam((0.4, v, y_deck(v) - 0.1), (57.3, ve, y_deck(v) - 0.1), 0.12, 0.2)
    # deck underside (two sloped slabs, 0.08) following hall_ui
    a0, a1 = (A[0], A[1], y_deck(A[1])), (B[0], B[1], y_deck(B[1]))
    r0, r1 = (A[0], V_RIDGE, RIDGE_IN), (B[0] - 0.01, V_RIDGE, RIDGE_IN)
    c1, c0 = (C[0], C[1], y_deck(C[1])), (D[0], D[1], y_deck(D[1]))
    deck.quad(a0, a1, r1, r0, 0.08); deck.quad(r0, r1, c1, c0, 0.08)

    # ------------------------------------------------------------ high-bay lights: bay centres x 4 rows (track26/ngn08)
    for k in range(6):
        u = BAY * (k + 0.5)
        for v in (6.5, 19.5, 33.0, 45.5):
            y = y_deck(v) - 0.9
            lt.box(u - 0.3, u + 0.3, v - 0.3, v + 0.3, y, y + 0.12)
            dark.box(u - 0.33, u + 0.33, v - 0.33, v + 0.33, y + 0.12, y + 0.4)
            dark.beam((u, v, y + 0.4), (u, v, y_deck(v) - 0.1), 0.03)

    # ------------------------------------------------------------ floor finishes (on the shell's rubber slab at 0.15)
    tu0, tu1, tv0, tv1 = TURF
    turf.box(tu0, tu1, tv0, tv1, CAGE, CAGE + 0.012)
    for k, off in enumerate(LANE_OFF):                                 # SE straight lane lines (parallel to the SE skin)
        ua, ub = (1.0 if k < LANE_FULL else TUNNEL[1]), 56.5
        line.hexa([(ua, v_se(ua) - off - 0.025, CAGE), (ub, v_se(ub) - off - 0.025, CAGE), (ub, v_se(ub) - off + 0.025, CAGE),
                   (ua, v_se(ua) - off + 0.025, CAGE), (ua, v_se(ua) - off - 0.025, CAGE + 0.008), (ub, v_se(ub) - off - 0.025, CAGE + 0.008),
                   (ub, v_se(ub) - off + 0.025, CAGE + 0.008), (ua, v_se(ua) - off + 0.025, CAGE + 0.008)])

    # ------------------------------------------------------------ nets: tunnel walls + the end net, hung from the trusses
    tu0_, tu1_, tv0_, tv1_ = TUNNEL
    def netwall(a, b):
        L = math.hypot(b[0] - a[0], b[1] - a[1]); nu, nv = -(b[1] - a[1]) / L * 0.01, (b[0] - a[0]) / L * 0.01
        net.hexa([(a[0] - nu, a[1] - nv, CAGE), (b[0] - nu, b[1] - nv, CAGE), (b[0] + nu, b[1] + nv, CAGE), (a[0] + nu, a[1] + nv, CAGE),
                  (a[0] - nu, a[1] - nv, COL_TOP), (b[0] - nu, b[1] - nv, COL_TOP), (b[0] + nu, b[1] + nv, COL_TOP), (a[0] + nu, a[1] + nv, COL_TOP)])
        dark.beam((a[0], a[1], COL_TOP - 0.03), (b[0], b[1], COL_TOP - 0.03), 0.04)          # top cable
        dark.beam((a[0], a[1], CAGE + 0.03), (b[0], b[1], CAGE + 0.03), 0.06)                # weighted bottom rope
    for v in (tv0_, tv1_):
        netwall((tu0_, v), (tu1_, v))
    netwall(*NET_END)
    lu, lv0, lv1 = LSCREEN
    for v in (lv0, lv1):
        blk.beam((lu, v, CAGE), (lu, v, CAGE + 2.13), 0.05)
    blk.beam((lu, lv0, CAGE + 2.13), (lu, lv1, CAGE + 2.13), 0.05)
    blk.beam((lu, lv0, CAGE + 0.05), (lu, lv1, CAGE + 0.05), 0.05)
    blk.beam((lu, lv0, CAGE + 0.05), (lu + 0.9, lv0, CAGE + 0.05), 0.05)
    blk.beam((lu, lv1, CAGE + 0.05), (lu + 0.9, lv1, CAGE + 0.05), 0.05)
    net.box(lu - 0.01, lu + 0.01, lv0, lv1, CAGE + 0.05, CAGE + 2.13)

    # ------------------------------------------------------------ SE wall pads (track26 right: dark pads ~2 m)
    u = 1.0
    while u + 1.2 <= 56.5:
        a, b = u, u + 1.2
        wpad.hexa([(a, v_se(a) - 0.15, CAGE + 0.05), (b, v_se(b) - 0.15, CAGE + 0.05), (b, v_se(b) - 0.25, CAGE + 0.05), (a, v_se(a) - 0.25, CAGE + 0.05),
                   (a, v_se(a) - 0.15, CAGE + 2.05), (b, v_se(b) - 0.15, CAGE + 2.05), (b, v_se(b) - 0.25, CAGE + 2.05), (a, v_se(a) - 0.25, CAGE + 2.05)])
        u += 1.25

    for pm, nm, mk in ((st, 'C_steel', 'steel_white'), (pad, 'C_col_pads', 'pad_red'), (deck, 'C_deck', 'deck'), (lt, 'C_lamps', 'light'),
                       (dark, 'C_lamp_housings', 'steel_dark'), (turf, 'C_turf', 'turf'), (line, 'C_lane_lines', 'track_line'),
                       (net, 'C_nets', 'net'), (blk, 'C_lscreen', 'black'), (wpad, 'C_wall_pads', 'wall_dark')):
        if pm.vs: pm.build(nm, M[mk])

    # ------------------------------------------------------------ colliders (0..2.5 m)
    for i, (cu, cv, ax) in enumerate(cols):
        K.col_seg(f'COL_C_col_{i}', (cu + 0.25, cv - 0.45), (cu + 0.25, cv + 0.45), CAGE, CAGE + 2.5, t=0.5, side=1)   # centred 0.5 x 0.9
    K.col_seg('COL_C_net_end', NET_END[0], NET_END[1], CAGE, CAGE + 2.5, t=0.1)
    K.col_seg('COL_C_tunnel_a', (tu0_, tv0_), (tu1_, tv0_), CAGE, CAGE + 2.5, t=0.1)
    K.col_seg('COL_C_tunnel_b', (tu0_, tv1_), (tu1_, tv1_), CAGE, CAGE + 2.5, t=0.1)
    K.col_seg('COL_C_lscreen', (lu, lv0), (lu, lv1), CAGE, CAGE + 2.2, t=0.1)
