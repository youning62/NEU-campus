"""Marino Center interior, zone FITNESS (prefix F_): free weight room (F3 wing), all fitness equipment on F2/F3,
F1 atrium + lounge furniture, red NEU banner.  Brief: research/interiors/marino-center/zone-fitness.md.

Every position is derived from plan.json (rooms weight_room / f2 / f3 / atrium_f1 / lounge, void atrium, lines
corner_ui / huntington_ui / wing_ui / wing_ribbon / sign_ui / sign_glass, inner_doors weight_corr, columns_round, stairs)
plus the layout rules read off the cited photos:
  px4 (weight room): central aisle along the room (v) with red|grey|red lane blocks and white lines; squat racks on
      2.4 x 2.4 wood platforms on both sides, racks toward the walls; shallow white vault bays across the room with
      linear lights at the bay joints; one round duct along the aisle; ribbon windows on the wing side.
  S5 marino_1400: F2 treadmills in a row along the curve windows; F3 selectorized machines + a red rack.
  px2: F1 dark carpet with round gold motifs under the void, red machines at F1, the red banner on the sign-wall pier.
Small constants (machine sizes, pitches, clearances) are local.  Machine rows are laid out by rule and every machine is
validated against the floor polygon, the void (1.5 m clear walkway), the stair openings and the round columns.
"""
import math

P = 'F_'


def build(bk, G, M, K):
    import bpy
    from mathutils import Matrix

    F1, F2, F3 = G.Y('f1'), G.Y('f2'), G.Y('f3')
    CEIL3 = G.Y('ceil_f3')
    n_obj = [0]

    # ------------------------------------------------------------------ small geometry helpers (plan coords)
    def box(name, key, u0, u1, y0, y1, v0, v1):
        return G.ubox(P + name, M[key] if key else None, u0, u1, y0, y1, v0, v1)

    def col(name, u0, u1, y0, y1, v0, v1):
        return G.ubox(f'COL_{P}{name}', None, u0, u1, y0, y1, v0, v1)

    def seg_dist(p, a, b):
        ax, av = b[0] - a[0], b[1] - a[1]; L2 = ax * ax + av * av or 1e-9
        t = max(0.0, min(1.0, ((p[0] - a[0]) * ax + (p[1] - a[1]) * av) / L2))
        return math.hypot(p[0] - a[0] - ax * t, p[1] - a[1] - av * t)

    def poly_dist(p, poly):
        return min(seg_dist(p, poly[i], poly[(i + 1) % len(poly)]) for i in range(len(poly)))

    def rot(du, dv, th):
        c, s = math.cos(th), math.sin(th)
        return (du * c - dv * s, du * s + dv * c)

    def corners(cu, cv, hw, hd, th):
        return [(cu + x, cv + y) for x, y in (rot(a, b, th) for a, b in ((-hw, -hd), (hw, -hd), (hw, hd), (-hw, hd)))]

    def edge_samples(cs, n=4):
        out = []
        for i in range(4):
            a, b = cs[i], cs[(i + 1) % 4]
            out += [(a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n) for k in range(n)]
        return out

    def sat_overlap(A, B, gap=0.05):
        for poly in (A, B):
            for i in range(4):
                a, b = poly[i], poly[(i + 1) % 4]
                nx, ny = b[1] - a[1], a[0] - b[0]; L = math.hypot(nx, ny); nx /= L; ny /= L
                pa = [p[0] * nx + p[1] * ny for p in A]; pb = [p[0] * nx + p[1] * ny for p in B]
                if max(pa) + gap <= min(pb) or max(pb) + gap <= min(pa): return False
        return True

    COLS = [(tuple(c['uv']), c['r']) for c in G.PLAN['columns_round']]

    def fits(cs, floor, holes, placed, wall=0.3):
        pts = edge_samples(cs)
        for p in pts:
            if not G.pip(p[0], p[1], floor) or poly_dist(p, floor) < wall: return False
            for h, clr in holes:
                if G.pip(p[0], p[1], h) or poly_dist(p, h) < clr: return False
        for h, _ in holes:          # hole corners inside the machine
            for q in h:
                if G.pip(q[0], q[1], cs): return False
        for (cu, cv), r in COLS:
            if G.pip(cu, cv, cs) or min(seg_dist((cu, cv), cs[i], cs[(i + 1) % 4]) for i in range(4)) < r + 0.15:
                return False
        return not any(sat_overlap(cs, o) for o in placed)

    # ------------------------------------------------------------------ templates (linked duplicates)
    def join_ops(objs, name):
        objs = [o for o in objs if o is not None]
        bpy.ops.object.select_all(action='DESELECT')
        for o in objs: o.select_set(True)
        bpy.context.view_layer.objects.active = objs[0]
        if len(objs) > 1: bpy.ops.object.join()
        o = bpy.context.view_layer.objects.active; o.name = name; o.data.name = name
        return o

    def template(name, parts):
        """parts [(key, u0, u1, y0, y1, v0, v1)] relative to the machine centre (0, 0) and its floor (y 0), front of the
        machine (where the user looks) toward -v. One multi-material object, origin at plan (0, 0) / y 0."""
        objs = [box(f'{name}_p{i}', k, u0, u1, y0, y1, v0, v1) for i, (k, u0, u1, y0, y1, v0, v1) in enumerate(parts)]
        ox, oz = G.W(0, 0)
        # shift so plan (0,0) is the origin: the boxes were built around plan (0,0) already -> just set the origin there
        o = join_ops(objs, P + name)
        o.data.transform(Matrix.Translation((-ox, oz, 0.0)) @ o.matrix_world)
        o.matrix_world = Matrix.Identity(4)
        o.location = (ox, -oz, 0.0)
        return o

    tpl_used = {}

    def place(tpl, name, u, v, y, th):
        """linked duplicate of tpl, centre at plan (u, v), floor y, rotated th (rad, plan CCW) from 'front toward -v'."""
        x, z = G.W(u, v)
        c = tpl.copy(); c.name = P + name
        bpy.context.collection.objects.link(c)
        c.location = (x, -z, y); c.rotation_euler = (0, 0, th)
        tpl_used[tpl.name] = tpl_used.get(tpl.name, 0) + 1
        n_obj[0] += 1
        return c

    def face_th(nu, nv):
        """rotation that turns the template's back (+v) toward plan direction (nu, nv)."""
        return math.atan2(nv, nu) - math.pi / 2

    # --- treadmill 0.85 x 2.0 (S5 / S6)
    T_TREAD = template('tpl_treadmill', [
        ('machine_black', -0.42, 0.42, 0.0, 0.22, -0.85, 1.0),          # deck
        ('machine_black', -0.40, 0.40, 0.0, 0.30, -1.0, -0.85),         # motor hood
        ('steel_light', -0.42, -0.36, 0.22, 1.30, -0.98, -0.90),        # uprights
        ('steel_light', 0.36, 0.42, 0.22, 1.30, -0.98, -0.90),
        ('machine_black', -0.40, 0.40, 1.22, 1.50, -1.05, -0.80),       # console
        ('steel_light', -0.42, -0.37, 1.02, 1.07, -0.90, -0.30),        # side rails
        ('steel_light', 0.37, 0.42, 1.02, 1.07, -0.90, -0.30),
    ])
    TREAD = (0.85, 2.05)
    # --- elliptical 0.7 x 1.9
    T_ELLI = template('tpl_elliptical', [
        ('machine_black', -0.30, 0.30, 0.0, 0.14, -0.95, 0.95),         # base rail
        ('machine_black', -0.22, 0.22, 0.0, 0.75, 0.50, 0.95),          # flywheel housing (rear)
        ('steel_light', -0.30, -0.12, 0.30, 0.36, -0.30, 0.40),         # pedals
        ('steel_light', 0.12, 0.30, 0.30, 0.36, -0.30, 0.40),
        ('machine_black', -0.06, 0.06, 0.14, 1.35, -0.92, -0.80),       # mast
        ('machine_black', -0.22, 0.22, 1.25, 1.48, -0.98, -0.82),       # console
        ('steel_light', -0.34, -0.30, 0.6, 1.70, -0.75, -0.70),         # arms
        ('steel_light', 0.30, 0.34, 0.6, 1.70, -0.75, -0.70),
    ])
    ELLI = (0.7, 1.95)
    # --- selectorized strength machine 1.1 x 1.5 (S5: light grey / white frames, grey stacks, red pads)
    T_SEL = template('tpl_selectorized', [
        ('steel_light', -0.55, 0.55, 0.0, 0.06, -0.75, 0.75),           # base frame
        ('steel_dark', -0.20, 0.20, 0.06, 2.00, 0.40, 0.72),            # weight stack (rear), grey (S5, review r1 #2)
        ('steel_light', -0.55, -0.49, 0.06, 2.05, 0.40, 0.72),          # frame posts
        ('steel_light', 0.49, 0.55, 0.06, 2.05, 0.40, 0.72),
        ('steel_light', -0.55, 0.55, 2.00, 2.08, 0.40, 0.72),
        ('steel_light', -0.04, 0.04, 0.06, 0.45, -0.40, 0.40),          # seat post
        ('rubber_red', -0.22, 0.22, 0.45, 0.55, -0.45, 0.05),           # seat pad
        ('rubber_red', -0.22, 0.22, 0.55, 1.15, 0.08, 0.16),            # back pad
        ('steel_light', -0.50, 0.50, 1.05, 1.10, -0.35, -0.30),         # handles
    ])
    SEL = (1.1, 1.5)
    # --- red rack (S5 F3, banner_red)
    T_RED = template('tpl_red_rack', [
        ('banner_red', -0.62, -0.54, 0.0, 2.40, -0.55, -0.47),
        ('banner_red', 0.54, 0.62, 0.0, 2.40, -0.55, -0.47),
        ('banner_red', -0.62, -0.54, 0.0, 2.40, 0.47, 0.55),
        ('banner_red', 0.54, 0.62, 0.0, 2.40, 0.47, 0.55),
        ('banner_red', -0.62, 0.62, 2.32, 2.40, -0.55, -0.47),
        ('banner_red', -0.62, 0.62, 2.32, 2.40, 0.47, 0.55),
        ('banner_red', -0.62, -0.54, 2.32, 2.40, -0.55, 0.55),
        ('banner_red', 0.54, 0.62, 2.32, 2.40, -0.55, 0.55),
        ('steel_light', -1.05, 1.05, 1.38, 1.42, -0.53, -0.49),         # bar on the hooks
        ('machine_black', -0.95, -0.88, 1.18, 1.62, -0.73, -0.29),      # plates
        ('machine_black', 0.88, 0.95, 1.18, 1.62, -0.73, -0.29),
    ])
    RED = (1.3, 1.2)

    # ------------------------------------------------------------------ machine rows (F2, F3)
    void = G.rpoly(G.void('atrium'))
    stair_holes = [G.rpoly(G.stair(s)) for s in ('f1f2', 'f2f3')]
    WALKWAY = 1.5

    def curve_row(tag, tpl, size, y, floor, holes, off, pitch, placed, seg_ok=lambda a, b: True):
        """one row of machines along corner_ui facing the windows; returns [(u, v, th)] + COL_ per segment run."""
        pts = G.L('corner_ui'); out = []
        for i in range(len(pts) - 1):
            a, b = pts[i], pts[i + 1]; L = math.hypot(b[0] - a[0], b[1] - a[1])
            if not seg_ok(a, b): continue
            eu, ev = (b[0] - a[0]) / L, (b[1] - a[1]) / L; nu, nv = -ev, eu        # interior normal (left of a->b)
            th = face_th(nu, nv)
            run = []
            n = int((L - 0.2) // pitch)
            s0 = (L - (n - 1) * pitch) / 2 if n > 0 else L / 2
            for k in range(max(n, 0)):
                s = s0 + k * pitch
                cu, cv = a[0] + eu * s + nu * (off + size[1] / 2), a[1] + ev * s + nv * (off + size[1] / 2)
                cs = corners(cu, cv, size[0] / 2, size[1] / 2, th)
                if fits(cs, floor, holes, placed):
                    placed.append(cs); run.append(s); out.append((cu, cv, th))
            if run:
                s_lo, s_hi = min(run) - size[0] / 2, max(run) + size[0] / 2
                pa = (a[0] + eu * s_lo + nu * off, a[1] + ev * s_lo + nv * off)
                pb = (a[0] + eu * s_hi + nu * off, a[1] + ev * s_hi + nv * off)
                K.col_seg(f'COL_{P}{tag}_curve_{i}', pa, pb, y, y + 2.0, size[1], 1)
        return out

    def strip_row(tag, tpl, size, y, floor, holes, vc, u_lo, u_hi, pitch, placed):
        """one row along the Huntington strip facing -v (the windows)."""
        out = []
        n = int((u_hi - u_lo - size[0]) // pitch) + 1
        for k in range(n):
            cu = u_lo + size[0] / 2 + k * pitch
            cs = corners(cu, vc, size[0] / 2, size[1] / 2, 0.0)
            if fits(cs, floor, holes, placed):
                placed.append(cs); out.append((cu, vc, 0.0))
        if out:
            col(f'{tag}_strip_{vc:.1f}', min(o[0] for o in out) - size[0] / 2, max(o[0] for o in out) + size[0] / 2,
                y, y + 2.0, vc - size[1] / 2, vc + size[1] / 2)
        return out

    HU = G.L('huntington_ui'); HV = HU[0][1]          # v 0.35
    U_STRIP0 = 5.0 + 0.5        # leave the corridor mouth (u -0.46/0 .. 5.0, EAP corridor) clear
    U_STRIP1 = HU[1][0] - 0.4
    V_STRIP1 = G.room('f2')['poly'][1][1]             # 6.6: gym wall line of the strip
    OFF = 0.75                  # from ui: glazing skin + column radius clear

    def floor_level(rid, y, holes_extra):
        floor = G.rpoly(G.room(rid))
        holes = [(void, WALKWAY)] + [(h, 1.0) for h in holes_extra]
        return floor, holes

    # F2: treadmills along the curve windows (S5) ; strip: treadmills by the windows + ellipticals behind
    floor2, holes2 = floor_level('f2', F2, stair_holes)
    placed2 = []
    # review r1 #1: S5 shows 2-3 treadmill rows back to back along the curve windows (no aisle between them) and a
    # cluster of white-framed selectorized machines on the corridor side of the curve (u -2..2)
    # F2 rows start 0.4 from ui (machines that would hit a round column are dropped by fits()).
    RG = 0.08                                           # gap between rows (back to back)
    OFF2 = 0.4
    near_corr = lambda a, b: (a[0] + b[0]) / 2 > -4.5   # last curve segments (toward A0 / the corridor)
    rows = [(OFF2, T_TREAD, TREAD, 1.2, lambda a, b: True),
            (OFF2 + TREAD[1] + RG, T_TREAD, TREAD, 1.2, lambda a, b: not near_corr(a, b)),
            (OFF2 + TREAD[1] + RG, T_SEL, SEL, 1.6, near_corr),
            (OFF2 + 2 * (TREAD[1] + RG), T_TREAD, TREAD, 1.2, lambda a, b: not near_corr(a, b))]
    for r, (off, tpl, size, pitch, ok) in enumerate(rows):
        tag = 'f2_tread' if tpl is T_TREAD else 'f2_sel'
        _rr = curve_row(f"{tag}_r{r}", tpl, size, F2, floor2, holes2, off, pitch, placed2, ok)
        for cu, cv, th in _rr:
            place(tpl, f'{tag}_c{r}_{len(placed2)}_{cu:.1f}', cu, cv, F2, th)
    # last row backed onto the 1.5 m void walkway: along the void's -v edge (the edge facing the curve), facing the windows
    ie = min(range(len(void)), key=lambda i: (void[i][1] + void[(i + 1) % len(void)][1]) / 2)
    va, vb = void[ie], void[(ie + 1) % len(void)]
    Lv = math.hypot(vb[0] - va[0], vb[1] - va[1]); eu, ev = (vb[0] - va[0]) / Lv, (vb[1] - va[1]) / Lv
    nu, nv = ev, -eu                                    # away from the void (toward the curve)
    if G.pip(va[0] + (vb[0] - va[0]) / 2 + nu, va[1] + (vb[1] - va[1]) / 2 + nv, void): nu, nv = -nu, -nv
    th = face_th(-nu, -nv)                              # back (+v of the template) toward the void
    vrow = []
    for k in range(int(Lv // 1.2)):
        s_ = 0.6 + k * 1.2
        cu = va[0] + eu * s_ + nu * (WALKWAY + 0.05 + TREAD[1] / 2); cv = va[1] + ev * s_ + nv * (WALKWAY + 0.05 + TREAD[1] / 2)
        cs = corners(cu, cv, TREAD[0] / 2, TREAD[1] / 2, th)
        if fits(cs, floor2, holes2, placed2):
            placed2.append(cs); vrow.append(s_); place(T_TREAD, f'f2_tread_vr_{k}', cu, cv, F2, th)
    if vrow:
        o_ = WALKWAY + 0.05
        pa = (va[0] + eu * (min(vrow) - 0.45) + nu * o_, va[1] + ev * (min(vrow) - 0.45) + nv * o_)
        pb = (va[0] + eu * (max(vrow) + 0.45) + nu * o_, va[1] + ev * (max(vrow) + 0.45) + nv * o_)
        G.useg(f'COL_{P}f2_tread_voidrow', None, pa, pb, TREAD[1], F2, F2 + 2.0, 1 if (-(pb[1] - pa[1]) * nu + (pb[0] - pa[0]) * nv) > 0 else -1)
    v_c1 = HV + 0.55 + SEL[1] / 2
    for r, vc in enumerate((v_c1, v_c1 + SEL[1] + RG)):
        for cu, cv, th in strip_row(f'f2_sel_corner{r}', T_SEL, SEL, F2, floor2, holes2, vc, -1.0, 2.6, 1.6, placed2):
            place(T_SEL, f'f2_sel_k{r}_{cu:.1f}', cu, cv, F2, th)
    OFF_S = 0.55                # strip: no columns past u 2.4, only the glazing skin
    v_r1 = HV + OFF_S + TREAD[1] / 2
    v_r2 = V_STRIP1 - WALKWAY - ELLI[1] / 2
    for cu, cv, th in strip_row('f2_tread', T_TREAD, TREAD, F2, floor2, holes2, v_r1, U_STRIP0, U_STRIP1, 1.2, placed2):
        place(T_TREAD, f'f2_tread_s_{cu:.1f}', cu, cv, F2, th)
    for cu, cv, th in strip_row('f2_elli', T_ELLI, ELLI, F2, floor2, holes2, v_r2, U_STRIP0, U_STRIP1, 1.2, placed2):
        place(T_ELLI, f'f2_elli_s_{cu:.1f}', cu, cv, F2, th)

    # F3: selectorized machines (S5) along the curve + 2 rows on the strip; one red rack (S5, -u end of the balcony)
    floor3, holes3 = floor_level('f3', F3, stair_holes)
    placed3 = []
    cur3 = curve_row('f3_sel', T_SEL, SEL, F3, floor3, holes3, OFF, 1.6, placed3)
    red_target = COLS[1][0]                                       # column (-14.56, 6.64): S5 right-hand column
    red_i = min(range(len(cur3)), key=lambda i: (cur3[i][0] - red_target[0]) ** 2 + (cur3[i][1] - red_target[1]) ** 2) if cur3 else -1
    for i, (cu, cv, th) in enumerate(cur3):
        if i == red_i: place(T_RED, f'f3_red_rack', cu, cv, F3, th)
        else: place(T_SEL, f'f3_sel_c_{i}', cu, cv, F3, th)
    v_s1 = HV + OFF_S + SEL[1] / 2
    v_s2 = V_STRIP1 - WALKWAY - SEL[1] / 2
    for row, vc in (('r1', v_s1), ('r2', v_s2)):
        for cu, cv, th in strip_row(f'f3_sel_{row}', T_SEL, SEL, F3, floor3, holes3, vc, U_STRIP0, U_STRIP1, 1.6, placed3):
            place(T_SEL, f'f3_sel_{row}_{cu:.1f}', cu, cv, F3, th)

    # ------------------------------------------------------------------ 1. WEIGHT ROOM (F3 wing)
    wr = G.room('weight_room')['rect']
    WU0, WU1, WV0, WV1 = wr
    wing = G.L('wing_ui')               # (-10.056,28.771) (-10.065,37.607) (-10.924,59.039)
    rib = G.L('wing_ribbon')
    def wing_u(v):                      # u of wing_ui at v
        for a, b in zip(wing, wing[1:]):
            if a[1] <= v <= b[1] + 1e-6:
                return a[0] + (b[0] - a[0]) * (v - a[1]) / (b[1] - a[1])
        return wing[-1][0]
    ROOF_IN = CEIL3 + 0.45              # walls run up into the vault crowns
    floor_poly = [(WU0, WV0), (WU1, WV0), (WU1, WV1), (wing[-1][0], WV1), wing[-1], wing[1], (wing_u(WV0), WV0)]
    floor_poly = [p for i, p in enumerate(floor_poly) if i == 0 or math.hypot(p[0] - floor_poly[i - 1][0], p[1] - floor_poly[i - 1][1]) > 0.01]
    K.slab(P + 'wr_floor', M['rubber_dark'], floor_poly, [], F3 - G.Y('slab'), F3)
    K.walk_rect(f'WALK_{P}wr_0', WU0, WU1, WV0, WV1, F3)
    K.walk_rect(f'WALK_{P}wr_1', wing[-1][0], WU0, wing[1][1], WV1, F3)      # sliver to the slanted wing face

    # floor markings (px4): central aisle with lanes; red zones under the rack stations
    UC = (WU0 + WU1) / 2
    AW = 3.6; LANE = 0.93; MARG = (AW - 3 * LANE) / 2
    A_U0, A_U1 = UC - AW / 2, UC + AW / 2
    STATION_P, ST = 2.4, 3.3                  # platform 2.4 x 2.4, pitch along v
    sv = [WV0 + 2.0 + STATION_P / 2 + k * ST for k in range(4)]                 # 4 stations a side
    DB_D = 0.7                                                                    # dumbbell rack depth
    A_V0, A_V1 = WV0 + 0.15, WV1 - DB_D - 1.1
    yb = F3 + 0.003
    box('wr_aisle', 'floor_grey', A_U0, A_U1, F3, yb, A_V0, A_V1)
    for k in range(int((A_V1 - A_V0) // 2.0)):
        if k % 2: continue
        v0 = A_V0 + k * 2.0; v1 = min(v0 + 2.0, A_V1)
        for j in (0, 2):
            l0 = A_U0 + MARG + j * LANE
            box(f'wr_lane_red_{k}_{j}', 'rubber_red', l0, l0 + LANE, yb, yb + 0.002, v0, v1)
    for j in range(4):
        lu = A_U0 + MARG + j * LANE
        box(f'wr_line_{j}', 'wall_white', lu - 0.025, lu + 0.025, yb + 0.002, yb + 0.004, A_V0, A_V1)
    for side, (z0, z1) in (('w', (WU0 + 0.3, A_U0 - 0.1)), ('e', (A_U1 + 0.1, WU1 - 0.5))):
        box(f'wr_red_zone_{side}', 'rubber_red', z0, z1, F3, F3 + 0.003, sv[0] - STATION_P / 2 - 0.4, sv[-1] + STATION_P / 2 + 0.4)

    # squat rack station: platform + rack (rack at the +v/back end) + bench in front; back turned toward the wall
    T_RACK = template('tpl_squat_rack', [
        ('wood_light', -1.2, 1.2, 0.0, 0.05, -1.2, 1.2),                # platform 2.4 x 2.4
        ('steel_dark', -0.62, -0.54, 0.05, 2.35, 0.10, 0.18),           # 4 uprights
        ('steel_dark', 0.54, 0.62, 0.05, 2.35, 0.10, 0.18),
        ('steel_dark', -0.62, -0.54, 0.05, 2.35, 1.02, 1.10),
        ('steel_dark', 0.54, 0.62, 0.05, 2.35, 1.02, 1.10),
        ('steel_dark', -0.62, 0.62, 2.27, 2.35, 0.10, 0.18),            # top crossbars
        ('steel_dark', -0.62, 0.62, 2.27, 2.35, 1.02, 1.10),
        ('steel_dark', -0.62, -0.54, 2.27, 2.35, 0.10, 1.10),
        ('steel_dark', 0.54, 0.62, 2.27, 2.35, 0.10, 1.10),
        ('steel_light', -1.10, 1.10, 1.38, 1.42, 0.12, 0.16),           # bar on the J-hooks
        ('machine_black', -0.98, -0.90, 1.17, 1.63, -0.09, 0.37),       # bumper plates on the bar
        ('machine_black', 0.90, 0.98, 1.17, 1.63, -0.09, 0.37),
        ('steel_dark', -0.80, -0.62, 0.50, 0.54, 0.88, 0.92),           # plate storage horns on the rear uprights
        ('steel_dark', 0.62, 0.80, 0.50, 0.54, 0.88, 0.92),
        ('machine_black', -0.74, -0.68, 0.28, 0.74, 0.67, 1.13),        # plates on the horns
        ('machine_black', 0.68, 0.74, 0.28, 0.74, 0.67, 1.13),
        ('machine_black', -0.15, 0.15, 0.38, 0.46, -1.05, -0.05),       # bench pad (in front of the rack)
        ('steel_dark', -0.18, 0.18, 0.05, 0.38, -1.00, -0.92),          # bench legs
        ('steel_dark', -0.18, 0.18, 0.05, 0.38, -0.18, -0.10),
    ])
    racks = []
    for side, uc, wall_dir in (('w', A_U0 - 0.2 - STATION_P / 2, (-1, 0)), ('e', A_U1 + 0.2 + STATION_P / 2, (1, 0))):
        th = face_th(*wall_dir)
        for k, vc in enumerate(sv):
            place(T_RACK, f'wr_rack_{side}{k}', uc, vc, F3, th)
            # COL_: rack + bench (rack 0.10..1.10 behind the centre, bench to -1.05 in front)
            r0, r1 = (uc - 1.10, uc + 1.05) if side == 'w' else (uc - 1.05, uc + 1.10)
            col(f'wr_rack_{side}{k}', r0, r1, F3, F3 + 2.4, vc - 0.65, vc + 0.65)
            racks.append((side, uc, vc))

    # dumbbell racks along the rear wall (px4: plate / dumbbell shelving along the walls), front toward -v
    T_DB = template('tpl_dumbbell_rack', [
        ('steel_dark', -1.2, -1.14, 0.0, 0.95, -0.35, 0.35),
        ('steel_dark', 1.14, 1.2, 0.0, 0.95, -0.35, 0.35),
        ('steel_dark', -1.2, 1.2, 0.40, 0.45, -0.35, 0.05),             # lower tier
        ('steel_dark', -1.2, 1.2, 0.80, 0.85, -0.10, 0.35),             # upper tier (stepped back)
        ('machine_black', -1.1, 1.1, 0.45, 0.60, -0.30, 0.00),          # dumbbells
        ('machine_black', -1.1, 1.1, 0.85, 1.00, -0.05, 0.30),
    ])
    v_db = WV1 - 0.2 - 0.05 - DB_D / 2          # 0.2 = rear wall thickness (inside the room)
    for k, uc in enumerate((WU0 + 0.5 + 1.2, UC, WU1 - 0.2 - 0.3 - 1.2)):
        place(T_DB, f'wr_db_{k}', uc, v_db, F3, 0.0)
        col(f'wr_db_{k}', uc - 1.2, uc + 1.2, F3, F3 + 1.0, v_db - DB_D / 2, v_db + DB_D / 2)

    # flat benches on the window side beyond the racks (px4 benches by the platforms), along u
    T_BENCH = template('tpl_bench', [
        ('machine_black', -0.15, 0.15, 0.38, 0.46, -0.60, 0.60),
        ('steel_dark', -0.18, 0.18, 0.0, 0.38, -0.55, -0.45),
        ('steel_dark', -0.18, 0.18, 0.0, 0.38, 0.45, 0.55),
    ])
    wuc = A_U0 - 0.2 - STATION_P / 2
    for k in range(2):
        vc = sv[-1] + STATION_P / 2 + 1.6 + k * 2.2
        place(T_BENCH, f'wr_bench_{k}', wuc, vc, F3, math.pi / 2)
        col(f'wr_bench_{k}', wuc - 0.6, wuc + 0.6, F3, F3 + 0.5, vc - 0.2, vc + 0.2)

    # walls: u = WU1 (0) with the open weight_corr doorway; v = WV1 rear wall (the v 34.1 wall is shell's)
    WT = 0.2
    d = next(x for x in G.PLAN['inner_doors'] if x['id'] == 'weight_corr')
    dv0, dv1 = sorted((d['a'][1], d['b'][1])); DH = 2.2
    box('wr_wall_u0_a', 'wall_white', WU1 - WT, WU1, F3, ROOF_IN, WV0, dv0)
    box('wr_wall_u0_b', 'wall_white', WU1 - WT, WU1, F3, ROOF_IN, dv1, WV1)
    box('wr_wall_u0_head', 'wall_white', WU1 - WT, WU1, F3 + DH, ROOF_IN, dv0, dv1)
    col('wr_wall_u0_a', WU1 - WT, WU1, F3, ROOF_IN, WV0, dv0)
    col('wr_wall_u0_b', WU1 - WT, WU1, F3, ROOF_IN, dv1, WV1)
    FR = 0.08
    box('wr_door_jamb_a', 'steel_dark', WU1 - WT - 0.02, WU1 + 0.02, F3, F3 + DH, dv0, dv0 + FR)
    box('wr_door_jamb_b', 'steel_dark', WU1 - WT - 0.02, WU1 + 0.02, F3, F3 + DH, dv1 - FR, dv1)
    box('wr_door_head', 'steel_dark', WU1 - WT - 0.02, WU1 + 0.02, F3 + DH - FR, F3 + DH, dv0, dv1)
    box('wr_wall_rear', 'wall_white', wing[-1][0] - 0.05, WU1, F3, ROOF_IN, WV1 - WT, WV1)
    col('wr_wall_rear', wing[-1][0] - 0.05, WU1, F3, ROOF_IN, WV1 - WT, WV1)

    # inner skin on wing_ui (v WV0..WV1): white wall, ribbon window band on wing_ribbon (12.2..13.4)
    RIB0, RIB1 = 12.2, 13.4
    a1 = (wing_u(WV0), WV0)
    seg1 = [wing[1], a1]                      # reversed: left side = interior (+u)
    G.useg(P + 'wr_skin_s1', M['wall_white'], seg1[0], seg1[1], 0.15, F3, ROOF_IN, 1)
    K.col_seg(f'COL_{P}wr_skin_s1', seg1[0], seg1[1], F3, ROOF_IN, 0.2, 1)
    r_a, r_b = rib[1], rib[0]                 # reversed (v decreasing): left = +u = interior
    G.useg(P + 'wr_skin_s2_lo', M['wall_white'], r_a, r_b, 0.15, F3, RIB0, 1)
    G.useg(P + 'wr_skin_s2_hi', M['wall_white'], r_a, r_b, 0.15, RIB1, ROOF_IN, 1)
    K.glazing(P + 'wr_ribbon', M, [r_a, r_b], RIB0, RIB1, module=1.5)
    K.col_seg(f'COL_{P}wr_skin_s2', r_a, r_b, F3, ROOF_IN, 0.2, 1)

    # ceiling: shallow vault bays (axis along u) springing at ceil_f3, linear lights at the bay joints, duct on the aisle
    NB = max(1, round((WV1 - WV0) / 3.2))
    bw = (WV1 - WV0) / NB; RISE = 0.35; SEGS = 6; TH = 0.05
    cu0, cu1 = wing[-1][0] - 0.05, WU1
    def vault(name, va, vb):
        prof_lo, prof_hi = [], []
        for k in range(SEGS + 1):
            t = k / SEGS; vv = va + (vb - va) * t
            yy = CEIL3 + RISE * math.sin(math.pi * t)
            prof_lo.append((vv, yy)); prof_hi.append((vv, yy + TH))
        prof = prof_lo + prof_hi[::-1]                      # closed profile in (v, y)
        n = len(prof); verts = []
        for uu in (cu0, cu1):
            for vv, yy in prof:
                x, z = G.W(uu, vv); verts.append((x, -z, yy))
        faces = [tuple(range(n)), tuple(range(n, 2 * n))[::-1]]
        faces += [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]
        o = K._mesh(P + name, M['ceiling_white'], verts, faces)
        import bmesh
        bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(o.data); bm.free()
        return o
    for k in range(NB):
        vault(f'wr_vault_{k}', WV0 + k * bw, WV0 + (k + 1) * bw)
    for k in range(NB + 1):
        vj = WV0 + k * bw
        if 0 < k < NB:
            box(f'wr_light_{k}', 'light', cu0 + 0.4, cu1 - 0.4, CEIL3 - 0.06, CEIL3, vj - 0.07, vj + 0.07)
    box('wr_duct', 'wall_white', UC - 0.25, UC + 0.25, CEIL3 - 0.55, CEIL3 - 0.05, WV0 + 0.3, WV1 - WT - 0.1)

    # ------------------------------------------------------------------ 4. F1 atrium + lounge
    atr = G.rpoly(G.room('atrium_f1'))
    # red machines at F1 below the void (px2): 3 plain units in a row by the +v edge of the void, facing -v
    T_F1M = template('tpl_f1_machine', [
        ('rubber_red', -0.40, 0.40, 0.0, 1.70, -0.35, 0.35),
        ('machine_black', -0.32, 0.32, 0.9, 1.45, -0.37, -0.35),
    ])
    vm = max(p[1] for p in void) - 2.2                    # 2.2 m in from the void's +v edge (stair / landing above)
    vu = [p for p in void if p[1] > vm]
    f1m = []
    um = (min(p[0] for p in vu) + max(p[0] for p in vu)) / 2
    for k in (-1, 0, 1):
        cu = um + k * 1.1
        cs = corners(cu, vm, 0.4, 0.35, 0.0)
        if all(G.pip(p[0], p[1], atr) and G.pip(p[0], p[1], void) for p in cs):
            place(T_F1M, f'f1_machine_{k + 1}', cu, vm, F1, 0.0)
            col(f'f1_machine_{k + 1}', cu - 0.4, cu + 0.4, F1, F1 + 1.7, vm - 0.35, vm + 0.35)
            f1m.append(cs)

    # gold motif discs on the carpet under the void (px2 pitch -45), wood_light, 0.005 high, staggered 1.6 m grid
    disc0 = K.cyl(P + 'tpl_disc', M['wood_light'], 0.0, 0.0, 0.32, 0.0, 0.005, 12)
    ox, oz = G.W(0, 0)
    disc0.data.transform(Matrix.Translation((-ox, oz, 0.0))); disc0.location = (ox, -oz, 0.0)
    us = [p[0] for p in void]; vs = [p[1] for p in void]
    PITCH = 1.6; nd = 0
    v = min(vs) + 0.8; row = 0
    while v < max(vs):
        u = min(us) + 0.8 + (PITCH / 2 if row % 2 else 0)
        while u < max(us):
            ok = G.pip(u, v, void) and poly_dist((u, v), void) > 0.4 and G.pip(u, v, atr) and poly_dist((u, v), atr) > 0.5
            ok = ok and not any(G.pip(u, v, cs) or min(math.hypot(u - q[0], v - q[1]) for q in cs) < 0.6 for cs in f1m)
            if ok:
                place(disc0, f'f1_disc_{nd}', u, v, F1 + 0.001, 0.0); nd += 1
            u += PITCH
        v += PITCH * 0.866; row += 1

    # lounge: 2 seating groups (2 sofas facing across a low table), clear of the gate line / stair foot / elevator /
    # equip door: centred on the lounge, v from the elevator door + 3.5 m
    lr = G.room('lounge')['rect']
    T_SOFA = template('tpl_sofa', [
        ('carpet', -1.0, 1.0, 0.0, 0.42, -0.45, 0.45),
        ('carpet', -1.0, 1.0, 0.42, 0.85, 0.22, 0.45),
        ('carpet', -1.0, -0.82, 0.42, 0.62, -0.45, 0.22),
        ('carpet', 0.82, 1.0, 0.42, 0.62, -0.45, 0.22),
    ])
    T_TABLE = template('tpl_low_table', [
        ('wood_light', -0.6, 0.6, 0.36, 0.40, -0.3, 0.3),
        ('steel_dark', -0.55, 0.55, 0.0, 0.36, -0.25, 0.25),
    ])
    elev1 = next(x for x in G.PLAN['inner_doors'] if x['id'] == 'elev1')
    lv = max(elev1['a'][1], elev1['b'][1]) + 1.5 + 1.3            # sofa row beyond the elevator door
    lu_c = (lr[0] + lr[1]) / 2
    for g, gu in enumerate((lu_c - 2.75, lu_c + 2.75)):
        place(T_TABLE, f'lounge_table_{g}', gu, lv, F1, 0.0)
        place(T_SOFA, f'lounge_sofa_{g}a', gu, lv - 1.3, F1, math.pi)       # faces +v
        place(T_SOFA, f'lounge_sofa_{g}b', gu, lv + 1.3, F1, 0.0)           # faces -v
        col(f'lounge_g{g}', gu - 1.0, gu + 1.0, F1, F1 + 0.85, lv - 1.75, lv + 1.75)

    # ------------------------------------------------------------------ 5. red NEU banner (px2 yaw 90-110)
    sg = G.L('sign_glass'); su = G.L('sign_ui')
    a = sg[1]; b = su[1]                                        # sign wall beyond the glass, toward E8
    L = math.hypot(b[0] - a[0], b[1] - a[1]); eu, ev = (b[0] - a[0]) / L, (b[1] - a[1]) / L
    nu, nv = -ev, eu                                             # interior (left of a->b)
    if nu < 0: nu, nv = -nu, -nv
    OFFB = 0.20                                                  # clear of shell's ashlar skin on sign_ui
    def pt(s, o): return (a[0] + eu * s + nu * o, a[1] + ev * s + nv * o)
    s0, s1 = 0.3, 1.5
    G.useg(P + 'banner', M['banner_red'], pt(s0, OFFB), pt(s1, OFFB), 0.02, 6.0, 12.0, 1)
    G.useg(P + 'banner_stripe', M['wall_white'], pt(s0 + 0.08, OFFB + 0.02), pt(s0 + 0.33, OFFB + 0.02), 0.005, 6.1, 11.9, 1)
    G.useg(P + 'banner_rod', M['steel_dark'], pt(s0 - 0.05, OFFB), pt(s1 + 0.05, OFFB), 0.04, 12.0, 12.05, 1)

    # cleanup: templates are hidden originals; drop them from the export by unlinking (copies keep the mesh)
    for o in [o for o in bpy.data.objects if o.name.startswith(P + 'tpl_')]:
        bpy.data.objects.remove(o, do_unlink=True)
    print(f'[fitness] placed {n_obj[0]} linked duplicates: {tpl_used}; discs {nd}')
