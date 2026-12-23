"""Cabot Center zone `shell` (prefix S_): floor-1 envelope (round 1).

Owns: Cage floor slab + WALK_ (0.15), inner skins of all hall walls (Huntington / NE quad / Forsyth glazing with bronze
frames over brick / white bases, solid SE wall), the gable infills, the 2 closed grey steel door groups in the NE base,
the annex (F1) floor + WALK_, its inner skins with the quad window ribbon + entrance doors, its ceiling.
Every number below carries its source; see research/interiors/cabot-center/shell-notes.md (element -> source table).

Conventions: plan (u, v) from georef (G); heights are world y. Visible geometry is built in plan-local meshes
(vertex = (u, v, y)) placed with the exact plan affine (G.TU / G.NV columns, no skew error); helpers use G / K only.
"""
import math

# ------------------------------------------------------------------ measured / exterior constants
CAGE = 0.15          # plan.json levels.cage
L1 = 0.79            # plan.json levels.l1 (4 risers, lead)
EAVE_IN = 10.8       # plan.json levels.cage_eave_in: deck underside at the long faces (exterior eave 11.4 - roof build-up)
RIDGE_IN = 12.3      # exterior ridge 12.9 - same 0.6 build-up; ridge line v 26.3 (exterior)
V_RIDGE = 26.3
MOD, ROW = 1.93, 1.34            # exterior glazing module / pane row (cabot-center.js MOD/ROW)
BASE_HUNT, BASE_NE, BASE_FOR = 4.8, 3.3, 4.8   # exterior brick/white base heights (cabot-center.js wall()/glassBand())
ANNEX_H = 7.8                    # exterior annex roof; Cage side of the annex wall solid below 7.92 (exterior glassBand y0)
SE_SPLIT = 3.0                   # SE wall: dark lower wall up to 3.0 (ngn07 dark ledge band ~3.0 m; track26 right side)
# NE steel door groups (3 leaves each), measured by ray casting Street View X1Jb h200/h230/h260 (fov 80 -> f 381 px,
# solved from the same jambs in 2 headings; residual <= 0.25 m), see shell-notes.md
# -> plan.json door `cage_quad_service` groups (read in build(); r1 numbers v 12.0-15.0 / 16.85-19.85, h 2.2)
# Cage -> hallway door in the SE wall: POSITION ASK (brief 7 Q2). Set (u0, u1) to cut the opening (2.2 m high).
SE_DOOR = None
# annex north face (v ~ 40.5): exterior window ribbon u -9.04..-0.6 (face-u 9.5..L-0.6 from A_N), y 0..2.7, and the
# exterior's glass double door u -3.79..-1.89 (cabot-center.js r0/r1, dr0/dr1). Real door group measured from Street View
# (u -10.8..-3.4, head ~3.15) differs: reported in the notes for the lead/lane A; the interior follows the exterior openings.
RIB = (-9.04, -0.6)
RIB_Y = (0.0, 2.7)
ENT_DOOR = (-3.79, -1.89)
ANNEX_CEIL = 3.25    # = real glazing head (~3.0 above grade 0.15, sv NJYEkn h138 measured on the facade) + 0.1; ASK


def y_deck(v):
    """deck underside of the gable roof (same function as zone_cage)."""
    return EAVE_IN + (RIDGE_IN - EAVE_IN) * max(0.0, 1 - abs(v - V_RIDGE) / (V_RIDGE - 0.3))


class PM:
    """plan-local mesh accumulator: vertices (u, v, y), faces; build() places it with the exact plan affine."""
    def __init__(self):
        self.vs, self.fs = [], []

    def _add(self, pts, faces):
        k = len(self.vs); self.vs += pts; self.fs += [tuple(k + i for i in f) for f in faces]

    def box(self, u0, u1, v0, v1, y0, y1):
        u0, u1 = sorted((u0, u1)); v0, v1 = sorted((v0, v1)); y0, y1 = sorted((y0, y1))
        p = [(u, v, y) for u in (u0, u1) for v in (v0, v1) for y in (y0, y1)]
        self._add(p, [(0, 2, 3, 1), (4, 5, 7, 6), (0, 1, 5, 4), (2, 6, 7, 3), (0, 4, 6, 2), (1, 3, 7, 5)])

    def obox(self, a, b, t, y0, y1, side=1, ya=None, yb=None):
        """wall box along plan segment a->b, thickness t to side (1 = (-dv, du)); optional sloped top ya/yb at a/b."""
        (ua, va), (ub, vb) = a, b; L = math.hypot(ub - ua, vb - va)
        nu, nv = -(vb - va) / L * side * t, (ub - ua) / L * side * t
        ta = y1 if ya is None else ya; tb = y1 if yb is None else yb
        p = [(ua, va, y0), (ub, vb, y0), (ub + nu, vb + nv, y0), (ua + nu, va + nv, y0),
             (ua, va, ta), (ub, vb, tb), (ub + nu, vb + nv, tb), (ua + nu, va + nv, ta)]
        self._add(p, [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)])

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


_G = None


def glazing(pm_glass, pm_frame, a, b, y0, y1, t_side=1, skip=(), heavy=True):
    """inner glazing skin along plan segment a->b: one glass sheet (0.02) + bronze mullions every MOD m (heavier every
    2nd, exterior rule) + transoms every ~ROW m; skip = list of (s0, s1) arc ranges (m) left open."""
    (ua, va), (ub, vb) = a, b; L = math.hypot(ub - ua, vb - va); eu, ev = (ub - ua) / L, (vb - va) / L
    P = lambda s: (ua + eu * s, va + ev * s)
    cuts = sorted(set([0.0, L] + [c for sk in skip for c in sk if 0 < c < L]))
    for s0, s1 in zip(cuts, cuts[1:]):
        if any(k0 <= (s0 + s1) / 2 <= k1 for k0, k1 in skip): continue
        pm_glass.obox(P(s0), P(s1), 0.02, y0, y1, t_side)
        rows = max(1, round((y1 - y0) / ROW)); dy = (y1 - y0) / rows
        for r in range(rows + 1):
            yy = y0 + r * dy
            pm_frame.obox(P(s0), P(s1), 0.10, max(y0, yy - 0.05), min(y1, yy + 0.05) if r else y0 + 0.1, t_side)
    n = max(1, round(L / MOD)); du = L / n
    for k in range(n + 1):
        s = k * du
        if any(k0 - 0.01 <= s <= k1 + 0.01 for k0, k1 in skip): continue
        w = 0.09 if (k % 2 == 0 or not heavy) else 0.06
        pm_frame.obox(P(max(0, s - w)), P(min(L, s + w)), 0.12, y0, y1, t_side)


def build(bk, G, M, K):
    global _G
    _G = G
    hall = G.L('hall_ui')          # (0.3,0.3) (57.475,0.3) (57.429,50.461) (0.3,52.231); side=1 = interior
    A, B, C, D = hall
    def v_se(u):                   # SE inner skin line v at u
        return D[1] + (C[1] - D[1]) * (u - D[0]) / (C[0] - D[0])

    # ============================================================ Cage floor slab (rubber, 2010 renovation) + WALK_
    K.slab('S_cage_floor', M['track'], hall, [], CAGE - 0.3, CAGE)
    # WALK_ rectangles (rectangles only): 10 strips along u, each up to the SE line at its larger-v end
    n = 10
    for i in range(n):
        u0 = A[0] + (B[0] - A[0]) * i / n; u1 = A[0] + (B[0] - A[0]) * (i + 1) / n
        K.walk_rect(f'WALK_S_cage_{i}', u0, u1, A[1], min(v_se(u0), v_se(u1)) + 0.02, CAGE)

    wb = PM(); wc = PM(); ww = PM(); wd = PM(); gl = PM(); fr = PM(); dg = PM(); sd = PM()

    # ============================================================ Huntington face (v = 0.3): buff base 0-4.8, glazing to the deck
    wb.obox(A, B, 0.15, CAGE, BASE_HUNT, 1)
    fr.obox(A, B, 0.22, BASE_HUNT - 0.1, BASE_HUNT, 1)                           # sill ledge
    glazing(gl, fr, A, B, BASE_HUNT, EAVE_IN + 0.05, 1)

    # ============================================================ Forsyth face (u = 57.45): white base 0-4.8, glazing, gable infill
    ww.obox(B, C, 0.15, CAGE, BASE_FOR, 1)
    fr.obox(B, C, 0.22, BASE_FOR - 0.1, BASE_FOR, 1)
    glazing(gl, fr, B, C, BASE_FOR, EAVE_IN, 1)
    _gable(wc, B, C, 1)

    # ============================================================ SE face (solid): dark lower wall + cream above, optional door
    L_se = math.hypot(D[0] - C[0], D[1] - C[1])
    def P_se(s): return (C[0] + (D[0] - C[0]) * s / L_se, C[1] + (D[1] - C[1]) * s / L_se)
    spans = [(0.0, L_se)]
    if SE_DOOR:
        s0, s1 = sorted((C[0] - SE_DOOR[1], C[0] - SE_DOOR[0]))          # u -> arc from C (u decreases along C->D)
        spans = [(0.0, s0), (s1, L_se)]
        wd.obox(P_se(s0), P_se(s1), 0.15, CAGE + 2.2, SE_SPLIT, 1)
        dg.obox(P_se(s0 - 0.1), P_se(s0), 0.2, CAGE, CAGE + 2.3, 1); dg.obox(P_se(s1), P_se(s1 + 0.1), 0.2, CAGE, CAGE + 2.3, 1)
    for s0, s1 in spans:
        wd.obox(P_se(s0), P_se(s1), 0.15, CAGE, SE_SPLIT, 1)
    wd.obox(C, D, 0.22, SE_SPLIT, SE_SPLIT + 0.25, 1)                         # dark ledge band (ngn07)
    wc.obox(C, D, 0.15, SE_SPLIT + 0.25, y_deck(C[1]) + 0.15, 1, ya=y_deck(C[1]) + 0.15, yb=y_deck(D[1]) + 0.15)

    # ============================================================ NE (quad) face (u = 0.3)
    v_an = 40.21                                                             # annex abuts the hall NE face (annex_foot)
    a_ne, m_ne = D, (0.3, v_an)                                              # D = (0.3, 52.231) -> (0.3, 40.21) -> A
    # annex part: Cage-side solid cream wall up to 7.92 (exterior glassBand from ANNEX_H + 0.12), glazing above
    # r1.1 (lead review): interior partition, plan.json `annex_cage_partition`: cream wall 0.15..4.5, bronze glazing
    # 4.5..7.92 (track26/ngn09), white backing 1.0 m behind the glass on the annex side (closed box: reads as a lit room)
    gy0, gy1 = G.door('annex_cage_partition')['glazed_y']
    wc.obox(a_ne, m_ne, 0.15, CAGE, gy0, 1)
    glazing(gl, fr, a_ne, m_ne, gy0, gy1, 1)
    ww.box(-0.7, -0.55, m_ne[1], a_ne[1], gy0 - 0.1, gy1 + 0.1)                 # backing wall (u -0.7)
    ww.box(-0.7, 0.3, m_ne[1], a_ne[1], gy0 - 0.1, gy0)                         # sill / floor of the box
    ww.box(-0.7, 0.3, m_ne[1], a_ne[1], gy1, gy1 + 0.1)                         # head
    ww.box(-0.7, 0.3, m_ne[1], m_ne[1] + 0.12, gy0, gy1)                        # end walls
    ww.box(-0.7, 0.3, a_ne[1] - 0.12, a_ne[1], gy0, gy1)
    wc.obox(a_ne, m_ne, 0.15, gy1, ANNEX_H + 0.12, 1)
    glazing(gl, fr, a_ne, m_ne, ANNEX_H + 0.12, EAVE_IN, 1)
    # quad part: buff brick base 0-3.3 with 2 closed steel door groups, glazing 3.3 - deck
    cq = G.door('cage_quad_service')
    NE_DOORS = [tuple(g['v']) for g in cq['groups']]
    NE_DOOR_H = cq['groups'][0]['h']                                         # leaves stay closed (teleport door)
    def P_q(v): return (0.3, v)
    edges = [A[1]] + [x for d in NE_DOORS for x in d] + [v_an]
    pairs = [(edges[0], edges[1]), (edges[2], edges[3]), (edges[4], edges[5])]
    for v0, v1 in pairs:                                                     # brick between / beside the doors
        wb.obox(P_q(v1), P_q(v0), 0.15, CAGE, BASE_NE, 1)
    for v0, v1 in NE_DOORS:
        wb.obox(P_q(v1), P_q(v0), 0.15, CAGE + NE_DOOR_H, BASE_NE, 1)        # header
        dg.obox(P_q(v1), P_q(v0), 0.06, CAGE, CAGE + NE_DOOR_H, 1)           # 3 grey leaves (closed)
        nl = next(g['leaves'] for g in cq['groups'] if tuple(g['v']) == (v0, v1))
        for k in range(nl + 1):                                              # frame jambs + meeting stiles
            vv = v0 + (v1 - v0) * k / nl
            sd.obox(P_q(min(v1, vv + 0.04)), P_q(max(v0, vv - 0.04)), 0.1, CAGE, CAGE + NE_DOOR_H, 1)
        sd.obox(P_q(v1), P_q(v0), 0.1, CAGE + NE_DOOR_H - 0.06, CAGE + NE_DOOR_H + 0.04, 1)
    fr.obox(m_ne, A, 0.22, BASE_NE - 0.1, BASE_NE, 1)
    glazing(gl, fr, m_ne, A, BASE_NE, EAVE_IN, 1)
    _gable(wc, D, A, 1)

    # ============================================================ annex (F1 = l1 0.79): floor, skins, ribbon glazing, ceiling
    an = G.L('annex_notch_ui')     # (-0.3,40.509) (-7.753,40.44) (-18.242,40.488) (-18.201,52.962) (-0.3,52.98) (-0.3,52.54); side=-1 interior
    an_poly = an[:5]               # the last vertex is collinear (u = -0.3)
    K.slab('S_annex_floor', M['granite'], an_poly, [], L1 - 0.4, L1)
    K.walk_rect('WALK_S_annex_0', -18.2, -0.3, 40.5, 52.96, L1)
    K.slab('S_annex_ceiling', M['wall_white'], an_poly, [], ANNEX_CEIL, ANNEX_CEIL + 0.15)
    ann = PM()
    # north face, two segments, with the ribbon opening RIB (glass + bronze frames) and the exterior's door
    for a, b in ((an[0], an[1]), (an[1], an[2])):
        lo, hi = sorted((a[0], b[0]))
        def P(u, a=a, b=b): return (u, a[1] + (b[1] - a[1]) * (u - a[0]) / (b[0] - a[0]))
        r0, r1 = max(lo, RIB[0]), min(hi, RIB[1])
        if r1 <= r0:
            ann.obox(a, b, 0.15, L1 - 0.4, ANNEX_CEIL, -1); continue
        for s0, s1 in ((lo, r0), (r1, hi)):          # P(larger u) -> P(smaller u) = a->b direction: interior side -1
            if s1 - s0 > 0.02: ann.obox(P(s1), P(s0), 0.15, L1 - 0.4, ANNEX_CEIL, -1)
        ann.obox(P(r1), P(r0), 0.15, RIB_Y[1], ANNEX_CEIL, -1)              # wall above the ribbon head
        # glass + frames (ribbon panes; the exterior door as a glazed double door, closed visual; teleport door)
        sk = []
        if ENT_DOOR[0] < r1 and ENT_DOOR[1] > r0:
            sk = [(r1 - min(r1, ENT_DOOR[1]), r1 - max(r0, ENT_DOOR[0]))]
        glazing(gl, fr, P(r1), P(r0), L1, RIB_Y[1], -1, skip=sk, heavy=False)
        for s0, s1 in sk:
            u1, u0 = r1 - s0, r1 - s1
            gl.obox(P(u1), P(u0), 0.02, L1, RIB_Y[1] - 0.1, -1)
            for uu in (u0, (u0 + u1) / 2, u1):
                fr.obox(P(uu + 0.05), P(uu - 0.05), 0.12, L1, RIB_Y[1], -1)
            fr.obox(P(u1), P(u0), 0.12, RIB_Y[1] - 0.12, RIB_Y[1], -1)
            sd.obox(P((u0 + u1) / 2 - 0.2), P(u0 + 0.2), 0.16, L1 + 1.0, L1 + 1.04, -1)      # push bars
            sd.obox(P(u1 - 0.2), P((u0 + u1) / 2 + 0.2), 0.16, L1 + 1.0, L1 + 1.04, -1)
    # east (u -18.2), SE party wall (v 52.98) and the Cage wall (u -0.3): plain white (no openings known: ASK)
    ann.obox(an[2], an[3], 0.15, L1 - 0.4, ANNEX_CEIL, -1)
    ann.obox(an[3], an[4], 0.15, L1 - 0.4, ANNEX_CEIL, -1)
    ann.obox(an[4], an[0], 0.15, L1 - 0.4, ANNEX_CEIL, -1)
    ann.build('S_annex_walls', M['wall_white'])

    for pm, nm, mk in ((wb, 'S_brick', 'brick_buff'), (wc, 'S_wall_cream', 'wall_cream'), (ww, 'S_wall_white', 'wall_white'),
                       (wd, 'S_wall_dark', 'wall_dark'), (gl, 'S_glass', 'glass'), (fr, 'S_frames', 'bronze'),
                       (dg, 'S_doors', 'door_grey'), (sd, 'S_door_frames', 'steel_dark')):
        if pm.vs: pm.build(nm, M[mk])

    # ============================================================ colliders (outer side of each skin, 0..3 m)
    for i, (a, b) in enumerate(zip(hall, hall[1:] + hall[:1])):
        K.col_seg(f'COL_S_hall_{i}', a, b, CAGE - 0.1, CAGE + 3.0, t=0.3, side=-1)
    for i, (a, b) in enumerate(zip(an_poly, an_poly[1:] + an_poly[:1])):
        K.col_seg(f'COL_S_annex_{i}', a, b, L1 - 0.1, L1 + 3.0, t=0.3, side=1)


def _gable(pm, a, b, side):
    """gable infill between the glazing head (EAVE_IN) and the deck along a gable face a->b (v varies)."""
    (ua, va), (ub, vb) = a, b
    vs = sorted({va, vb, V_RIDGE} if min(va, vb) < V_RIDGE < max(va, vb) else {va, vb}, key=lambda v: (v - va) * (1 if vb > va else -1))
    for v0, v1 in zip(vs, vs[1:]):
        t0 = (v0 - va) / (vb - va); t1 = (v1 - va) / (vb - va)
        p0 = (ua + (ub - ua) * t0, v0); p1 = (ua + (ub - ua) * t1, v1)
        pm.obox(p0, p1, 0.15, EAVE_IN - 0.05, EAVE_IN + 0.2, side, ya=y_deck(v0) + 0.2, yb=y_deck(v1) + 0.2)
