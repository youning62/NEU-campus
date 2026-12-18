"""Zone F1: Snell Library first floor (owned by the Snell lead).
Geometry comes from research/interiors/snell-library/plan.json -> floors.F1.trace (official NEU map, plan pixels),
transformed with georef (G.poly('F1', ...)). Perimeter = exterior shell (G.envelope) with the exterior's window openings.
"""
import math, os
import kit as K
from shapely.geometry import Polygon
from shapely.geometry.polygon import orient
from shapely.ops import unary_union

F = 'F1'

def build(bk, G, M):
    tr = G.trace(F)
    y0, yc = G.Y[F], G.CEIL[F]                  # 1.1 .. 4.45
    P = lambda pts: G.poly(F, pts)
    env = orient(G.envelope(F), 1)
    U, N, ROT = G.U, G.N, G.ROT

    # ---------------- floor, walkable, ceiling ----------------
    stone = unary_union([Polygon(P(tr['public_grey'])), Polygon(P(tr['lobby']))]).intersection(env).buffer(0)
    carpet = env.difference(stone).buffer(0)
    for i, g in enumerate(getattr(carpet, 'geoms', [carpet])):
        if g.area > 0.5: K.slab(f'F1_floor_c{i}', M.get('floor_carpet'), list(orient(g, 1).exterior.coords), y0 - G.SLAB, y0)
    for i, g in enumerate(getattr(stone, 'geoms', [stone])):
        if g.area > 0.5: K.slab(f'F1_floor_s{i}', M.get('floor_stone'), list(orient(g, 1).exterior.coords), y0 - G.SLAB, y0 + 0.004)
    K.walk_tiles('F1_', env.difference(unary_union(G.holes(F)) if G.holes(F) else Polygon()), y0, U, N)
    if not os.environ.get('SNELL_NOCEIL'):   # diagnostic top-down builds hide ceilings
        K.slab('F1_ceiling', M.get('ceiling_lt'), list(env.exterior.coords), yc, yc + 0.12)

    # ---------------- perimeter: exterior shell inside face, with windows / recess glazing ----------------
    c = list(env.exterior.coords)
    for a, b in zip(c, c[1:]):
        L = math.hypot(b[0] - a[0], b[1] - a[1])
        if L < 0.05: continue
        rec = G.recess_glass_for_edge(a, b, F)
        if rec:   # back of an entrance / arcade recess: storefront glazing, mullions every ~1.5 m, transom at 4.3
            K.seg_box(K.uid('F1_rg_'), M.get('window'), a, b, y0, yc, 0.04, off=-0.12)
            n = max(1, round(L / 1.5))
            for k in range(n + 1):
                p = K.along(a, b, min(L, max(0, L * k / n)))
                K.seg_box(K.uid('F1_mul_'), M.get('frame'), K.along(a, b, max(0, L * k / n - 0.04)), K.along(a, b, min(L, L * k / n + 0.04)), y0, yc, 0.12, off=-0.12)
            K.seg_box(K.uid('F1_tr_'), M.get('frame'), a, b, y0 + 3.15, y0 + 3.25, 0.12, off=-0.12)
            K.seg_box(K.uid('F1_rgcol_'), None, a, b, y0 - 0.2, yc, 0.2, col=True, off=-0.12)
        else:
            K.window_wall('F1_', M.get('wall'), M.get('window'), a, b, y0 - 0.1, yc + 0.1,
                          G.windows_for_edge(a, b, y0, yc), t=0.2, off=-0.1)

    # ---------------- partitions (traced walls) ----------------
    for wdef in tr['walls']:
        K.wall('F1_p_', M.get('wall'), P(wdef['pts']), y0, yc, t=wdef.get('t', 0.15))

    # ---------------- solid cores / shafts (closed volumes, colliders on every edge) ----------------
    for s in tr['solids']:
        pts = P(s['poly'])
        shp = orient(Polygon(pts).buffer(0), 1)
        K.slab(f"F1_solid_{s['id']}", M.get('wall'), list(shp.exterior.coords), y0, yc)
        cc = list(shp.exterior.coords)
        for a, b in zip(cc, cc[1:]):
            K.seg_box(K.uid('F1_scol_'), None, a, b, y0, yc, 0.2, col=True)

    # ---------------- glass group-study rooms (130H-130V) ----------------
    for r in tr['glass_rooms']:
        pts = P(r['poly']); fi = r['front']; n = len(pts)
        for i in range(n):
            a, b = pts[i], pts[(i + 1) % n]
            L = math.hypot(b[0] - a[0], b[1] - a[1])
            if i == fi:   # glass front with a 0.9 m door opening at its right end + mullions
                K.seg_box(K.uid('F1_gl_'), M.get('glass'), a, K.along(a, b, L - 1.05), y0, yc, 0.03)
                K.seg_box(K.uid('F1_glc_'), None, a, K.along(a, b, L - 1.05), y0, yc, 0.15, col=True)
                for s in (0.0, L - 1.05, L - 0.08):
                    K.seg_box(K.uid('F1_glm_'), M.get('frame'), K.along(a, b, max(0, s)), K.along(a, b, min(L, s + 0.08)), y0, yc, 0.08)
                K.seg_box(K.uid('F1_glh_'), M.get('frame'), K.along(a, b, L - 1.05), b, y0 + 2.2, yc, 0.08)
                K.seg_box(K.uid('F1_sgn_'), M.get('sign'), K.along(a, b, L - 1.0), K.along(a, b, L - 0.75), y0 + 1.45, y0 + 1.7, 0.02, off=0.06)
            else:
                K.wall('F1_gw_', M.get('wall'), [a, b], y0, yc, t=0.12)
        # table + screen inside
        cx = sum(p[0] for p in pts) / n; cz = sum(p[1] for p in pts) / n
        box_rot(bk, 'F1_grtab_', M.get('desk_white'), cx, cz, 1.6, 0.9, y0 + 0.72, y0 + 0.76, ROT)
        box_rot(bk, 'F1_grleg_', M.get('frame'), cx, cz, 0.2, 0.5, y0, y0 + 0.72, ROT)

    # ---------------- inner entrance doors (NW "Library Entrance", W "Library Classroom Entrance") ----------------
    for key, e in tr['entrances'].items():
        a, b = P(e['door_line'])
        L = math.hypot(b[0] - a[0], b[1] - a[1])
        n = max(2, round(L / 1.6))
        for k in range(n + 1):
            s = L * k / n
            K.seg_box(K.uid('F1_dpost_'), M.get('frame'), K.along(a, b, max(0, s - 0.05)), K.along(a, b, min(L, s + 0.05)), y0, y0 + 2.6, 0.12)
        K.seg_box(K.uid('F1_dhead_'), M.get('frame'), a, b, y0 + 2.6, yc, 0.15)
        K.seg_box(K.uid('F1_dsign_'), M.get('sign'), K.along(a, b, L / 2 - 1.1), K.along(a, b, L / 2 + 1.1), y0 + 2.75, y0 + 3.15, 0.02, off=0.09)
        K.seg_box(K.uid('F1_dsign_'), M.get('sign'), K.along(a, b, L / 2 - 1.1), K.along(a, b, L / 2 + 1.1), y0 + 2.75, y0 + 3.15, 0.02, off=-0.09)

    # ---------------- ceiling lights: linear LED strips on a 3 m grid (building frame), skip over solids ----------------
    solids = unary_union([Polygon(P(s['poly'])).buffer(0.5) for s in tr['solids']])
    inner = env.buffer(-0.8)
    import numpy as np
    us = [p[0] * U[0] + p[1] * U[1] for p in env.exterior.coords]
    ns = [p[0] * N[0] + p[1] * N[1] for p in env.exterior.coords]
    for u in np.arange(min(us) + 1.5, max(us), 3.2):
        for nn in np.arange(min(ns) + 1.5, max(ns), 3.0):
            x, z = U[0] * u + N[0] * nn, U[1] * u + N[1] * nn
            from shapely.geometry import Point
            pt = Point(x, z)
            if not inner.contains(pt) or solids.contains(pt): continue
            box_rot(bk, 'F1_lt_', M.get('light'), x, z, 0.12, 2.2, yc - 0.04, yc, ROT)

    # ---------------- furniture & fittings (plan positions) ----------------
    fu = tr['furniture']
    # Help & Information Desk: curved white counter (two facets) with a teal fascia
    hd = P(fu['help_desk']['poly'])
    a = ((hd[0][0] + hd[1][0]) / 2, (hd[0][1] + hd[1][1]) / 2); b = ((hd[2][0] + hd[3][0]) / 2, (hd[2][1] + hd[3][1]) / 2)
    K.seg_box(K.uid('F1_desk_'), M.get('desk_white'), a, b, y0, y0 + 1.05, 0.9, col=True)
    K.seg_box(K.uid('F1_deskf_'), M.get('sign'), a, b, y0 + 0.75, y0 + 0.95, 0.02, off=0.46)
    K.seg_box(K.uid('F1_deskt_'), M.get('wood'), a, b, y0 + 1.05, y0 + 1.1, 1.0)
    # Research help desk: small round desk
    rc = G.w(F, fu['research_desk']['arc_center'])
    box_rot(bk, 'F1_rdesk_', M.get('desk_white'), rc[0], rc[1], 1.6, 0.8, y0, y0 + 0.76, ROT + 0.6, col=True)
    # Access Point gates: posts along the line, opening where the access point is
    ga, gb = P(fu['gates']['line'])
    L = math.hypot(gb[0] - ga[0], gb[1] - ga[1])
    gp0, gp1 = [G.w(F, (x, 500)) for x in fu['gates']['gap'][0]]
    s_gap0 = math.hypot(gp0[0] - ga[0], gp0[1] - ga[1]); s_gap1 = math.hypot(gp1[0] - ga[0], gp1[1] - ga[1])
    s = 0.3
    while s < L - 0.2:
        if not (s_gap0 - 0.3 < s < s_gap1 + 0.3):
            K.seg_box(K.uid('F1_gate_'), M.get('frame'), K.along(ga, gb, s - 0.1), K.along(ga, gb, s + 0.1), y0, y0 + 1.0, 0.9, col=True)
            K.seg_box(K.uid('F1_gatet_'), M.get('light'), K.along(ga, gb, s - 0.1), K.along(ga, gb, s + 0.1), y0 + 1.0, y0 + 1.03, 0.9)
            K.seg_box(K.uid('F1_gatg_'), M.get('glass'), K.along(ga, gb, s + 0.1), K.along(ga, gb, s + 0.55), y0 + 0.4, y0 + 1.1, 0.02)
        s += 0.75
    # Café counter + back counter + menu board
    cp = orient(Polygon(P(fu['cafe_counter']['poly'])).buffer(0), 1)
    K.slab('F1_cafe', M.get('wood'), list(cp.exterior.coords), y0, y0 + 1.05)
    K.slab('F1_cafe_top', M.get('desk_white'), list(cp.buffer(0.05).exterior.coords), y0 + 1.05, y0 + 1.09)
    cc = list(cp.exterior.coords)
    for a, b in zip(cc, cc[1:]): K.seg_box(K.uid('F1_cafecol_'), None, a, b, y0, y0 + 1.1, 0.2, col=True)
    # Tech Bar (ITS) counter, ITS lockers, printers
    tb = G.w(F, fu['tech_bar']['pt'])
    box_rot(bk, 'F1_tech_', M.get('desk_white'), tb[0], tb[1], 3.0, 0.8, y0, y0 + 1.05, ROT, col=True)
    box_rot(bk, 'F1_techf_', M.get('fab_teal'), tb[0] + N[0] * -0.41, tb[1] + N[1] * -0.41, 3.0, 0.02, y0 + 0.1, y0 + 0.95, ROT)
    lk = G.w(F, fu['its_lockers']['pt'])
    box_rot(bk, 'F1_lock_', M.get('core'), lk[0], lk[1], 0.6, 2.4, y0, y0 + 1.9, ROT, col=True)
    for p in fu['printers']:
        q = G.w(F, p); box_rot(bk, 'F1_prn_', M.get('desk_white'), q[0], q[1], 0.9, 0.7, y0, y0 + 1.15, ROT, col=True)
    # The Hub (NEU photo "Student-in-Hub"): light maple panelled wall on the 107 side with "The Hub" letters, built-in
    # new-books shelving below, round white tables on conical maple bases, orange lounge seating.
    hb = P(fu['hub_display']['pts'])
    hubc = G.w(F, tr['rooms']['The Hub'])
    for a, b in zip(hb, hb[1:]):
        L = math.hypot(b[0] - a[0], b[1] - a[1]); nx, nz = -(b[1] - a[1]) / L, (b[0] - a[0]) / L
        sg = 1 if (hubc[0] - a[0]) * nx + (hubc[1] - a[1]) * nz > 0 else -1
        K.seg_box(K.uid('F1_hubpan_'), M.get('wood_lt'), a, b, y0, yc, 0.04, off=sg * 0.1)
        K.seg_box(K.uid('F1_hubshc_'), None, a, b, y0, y0 + 2.25, 0.36, col=True, off=sg * 0.28)
        nd = max(2, round(L / 0.9))
        for k in range(nd + 1):   # vertical dividers
            s0 = 0.2 + (L - 0.4) * k / nd
            K.seg_box(K.uid('F1_hubdv_'), M.get('wood_lt'), K.along(a, b, s0 - 0.02), K.along(a, b, s0 + 0.02), y0, y0 + 2.25, 0.36, off=sg * 0.28)
        cols = ['desk_white', 'wall', 'black', 'fab_orange', 'desk_white', 'frame', 'wall']
        for j in range(1, round(L / 1.2)):   # upper panel joints
            sj = L * j / round(L / 1.2)
            K.seg_box(K.uid('F1_hubjt_'), M.get('wood'), K.along(a, b, sj - 0.01), K.along(a, b, sj + 0.01), y0 + 2.3, yc, 0.02, off=sg * 0.125)
        K.seg_box(K.uid('F1_hubjh_'), M.get('wood'), a, b, y0 + 3.3, y0 + 3.32, 0.02, off=sg * 0.125)
        for j in range(round(L / 0.55)):     # face-out books on the top ledge
            if j % 2: continue
            sj = L * (j + 0.5) / round(L / 0.55)
            K.seg_box(K.uid('F1_hubfo_'), M.get(['black', 'fab_orange', 'desk_white', 'fab_teal'][j // 2 % 4]), K.along(a, b, sj - 0.12), K.along(a, b, sj + 0.12), y0 + 2.26, y0 + 2.56, 0.03, off=sg * 0.2)
        for k, h0 in enumerate([0.95, 1.38, 1.81]):     # three book shelves above a solid maple base (photo)
            K.seg_box(K.uid('F1_hubshf_'), M.get('wood_lt'), K.along(a, b, 0.2), K.along(a, b, L - 0.2), y0 + h0, y0 + h0 + 0.03, 0.36, off=sg * 0.28)
            for j in range(nd):          # one colour run per bay, varied heights
                s0 = 0.2 + (L - 0.4) * j / nd + 0.04; s1 = 0.2 + (L - 0.4) * (j + 1) / nd - 0.04
                hh = 0.24 + 0.06 * ((j * 7 + k * 3) % 3)
                K.seg_box(K.uid('F1_hubbk_'), M.get(cols[(j * 5 + k * 2) % len(cols)]), K.along(a, b, s0), K.along(a, b, s1), y0 + h0 + 0.03, y0 + h0 + 0.03 + hh, 0.22, off=sg * 0.24)
        K.seg_box(K.uid('F1_hubbase_'), M.get('wood_lt'), K.along(a, b, 0.2), K.along(a, b, L - 0.2), y0, y0 + 0.95, 0.36, off=sg * 0.28)
        K.seg_box(K.uid('F1_hubshf_'), M.get('wood_lt'), K.along(a, b, 0.2), K.along(a, b, L - 0.2), y0 + 2.22, y0 + 2.25, 0.36, off=sg * 0.28)
        if hb.index(b) == 1:   # one "The Hub" sign, on the 107 wall (photo)
            if sg > 0: K.text(K.uid('F1_hubtxt_'), M.get('core'), 'The Hub', a, b, y0 + 2.6, 0.5, off=0.13)
            else: K.text(K.uid('F1_hubtxt_'), M.get('core'), 'The Hub', b, a, y0 + 2.6, 0.5, off=0.13)
    for (px, py) in [(400, 372), (425, 378), (395, 398), (420, 402), (372, 392)]:
        x, z = G.w(F, (px, py))
        K.cyl(K.uid('F1_hubtb_'), M.get('wood_lt'), x, z, 0.36, 0.2, y0, y0 + 0.68, 14)
        K.cyl(K.uid('F1_hubtt_'), M.get('desk_white'), x, z, 0.38, 0.46, y0 + 0.68, y0 + 0.76, 18)
        # light-grey tub chair behind the table (toward the shelves) + navy ottoman beside
        cxx, czz = x - G.N[0] * -0.85, z - G.N[1] * -0.85
        K.cyl(K.uid('F1_tub_'), M.get('desk_white'), cxx, czz, 0.38, 0.42, y0, y0 + 0.75, 12)
        K.cyl(K.uid('F1_ott_'), M.get('core'), x + G.U[0] * 0.8, z + G.U[1] * 0.8, 0.3, 0.3, y0, y0 + 0.42, 10)
        K.box('COL_' + K.uid('F1_hubtc_'), None, x - 0.35, x + 0.35, y0, y0 + 0.76, z - 0.35, z + 0.35)
    a, b = G.poly(F, [(352, 382), (352, 425)])
    K.seg_box(K.uid('F1_sofa_'), M.get('fab_orange'), a, b, y0, y0 + 0.45, 0.85, col=True)
    K.seg_box(K.uid('F1_sofab_'), M.get('fab_orange'), a, b, y0 + 0.45, y0 + 0.8, 0.2, off=0.33)

    # tables: open study area (4-seat tables), classrooms (rows facing the board), event space (none: flexible room)
    rnd = 0
    def tables(poly_px, w, d, su, sn, margin, mat_top):
        nonlocal rnd
        shp = Polygon(P(poly_px)).buffer(-margin)
        if shp.is_empty: return
        us = [p[0] * U[0] + p[1] * U[1] for p in shp.exterior.coords]; ns = [p[0] * N[0] + p[1] * N[1] for p in shp.exterior.coords]
        from shapely.geometry import Point
        for u in np.arange(min(us) + su / 2, max(us), su):
            for nn in np.arange(min(ns) + sn / 2, max(ns), sn):
                x, z = U[0] * u + N[0] * nn, U[1] * u + N[1] * nn
                if not shp.contains(Point(x, z)) or solids.contains(Point(x, z)): continue
                box_rot(bk, 'F1_tab_', mat_top, x, z, w, d, y0 + 0.72, y0 + 0.76, ROT)
                box_rot(bk, 'F1_tleg_', M.get('frame'), x, z, w * 0.8, 0.06, y0, y0 + 0.72, ROT)
                # chairs (simple seat + back blocks) on both long sides
                for sg in (-1, 1):
                    for k in range(max(1, int(w // 0.8))):
                        off_u = (k + 0.5) * w / max(1, int(w // 0.8)) - w / 2
                        cx = x + U[0] * off_u + N[0] * sg * (d / 2 + 0.3); cz = z + U[1] * off_u + N[1] * sg * (d / 2 + 0.3)
                        col = [M.get('fab_orange'), M.get('fab_teal'), M.get('fab_yellow')][rnd % 3]; rnd += 1
                        box_rot(bk, 'F1_ch_', col, cx, cz, 0.45, 0.45, y0 + 0.42, y0 + 0.47, ROT)
                        bx, bz = cx + N[0] * sg * 0.2, cz + N[1] * sg * 0.2
                        box_rot(bk, 'F1_chb_', col, bx, bz, 0.45, 0.05, y0 + 0.47, y0 + 0.85, ROT)
    tables(tr['open_study'], 1.6, 0.9, 3.6, 3.2, 1.6, M.get('wood'))
    for k, poly in tr['classrooms'].items():
        tables(poly, 1.8, 0.6, 2.6, 1.9, 1.1, M.get('desk_white'))
    # classroom whiteboards on the corridor-side wall? (unknown) -> board on the NNW-facing wall of each classroom
    for k, poly in tr['classrooms'].items():
        q = P(poly); a, b = q[0], q[1]
        L = math.hypot(b[0] - a[0], b[1] - a[1])
        if L > 3: K.seg_box(K.uid('F1_board_'), M.get('desk_white'), K.along(a, b, L * 0.2), K.along(a, b, L * 0.8), y0 + 0.9, y0 + 2.2, 0.03, off=-0.1)

    # room-number / wayfinding signs at classroom doors (teal plaques) are skipped: positions not on the map


def box_rot(bk, prefix, mat, x, z, lu, ln, y0, y1, rot, col=False):
    """Box centred at (x,z), size lu along the building U axis, ln along N, rotated by rot."""
    o = K.box(K.uid(prefix), mat, x - lu / 2, x + lu / 2, y0, y1, z - ln / 2, z + ln / 2, rot_y=rot)
    if col: K.box('COL_' + K.uid(prefix), None, x - lu / 2, x + lu / 2, y0, y1, z - ln / 2, z + ln / 2, rot_y=rot)
    return o
