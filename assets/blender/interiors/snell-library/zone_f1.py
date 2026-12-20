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
    fu = tr['furniture']

    # ---------------- double-height voids published by F2 (plan_f2.json voids_world): F1 is open to the F2 ceiling there ----------------
    import json
    _pf2 = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', '..', 'research/interiors/snell-library/plan_f2.json')
    _vw = json.load(open(_pf2)).get('voids_world', []) if os.path.exists(_pf2) else []
    voids = unary_union([Polygon(v).buffer(0) for v in _vw]) if _vw else Polygon()
    yf2 = G.Y['F2']

    # ---------------- floor, walkable, ceiling ----------------
    # r3 (2026-12-20, user photo 4 of today's entrance): the entrance lobby (plan "lobby" polygon, entrance doors -> gates -> Hub) has a large
    # grey floor tile and a dark acoustic-baffle ceiling with a white LED ring over the gate area; the rest of the public stone stays.
    def fr(u, n): return (U[0] * u + N[0] * n, U[1] * u + N[1] * n)
    def frpoly(u0_, u1_, n0_, n1_): return Polygon([fr(u0_, n0_), fr(u1_, n0_), fr(u1_, n1_), fr(u0_, n1_)])
    lobby = Polygon(P(tr['lobby'])).intersection(env).buffer(0)
    stone = Polygon(P(tr['public_grey'])).intersection(env).difference(lobby).buffer(0)
    carpet = env.difference(stone).difference(lobby).buffer(0)
    BAFFLE_N = 177.8                       # photo 4: the baffle ceiling ends at a dark beam ~2.5 m past the gate line (gates at n ~174.9)
    bz = lobby.intersection(frpoly(-60, 60, 100, BAFFLE_N)).buffer(0)
    ga, gb = P(fu['gates']['line'])
    # r3.1 (user 2026-12-20: the "column" before the gates is a ROUND help desk, the exit is to its left, no gates there): round yellow desk
    # on the left end of the gate line, the white LED ring centred over it (photo 4), the exit passage between it and the left (mk161) side.
    HD_UN, HD_R = (9.3, 174.55), 1.8
    RING_C = fr(*HD_UN)
    RING_R = 2.65
    hs = unary_union(G.holes(F)) if G.holes(F) else Polygon()
    if G.stair1_bottom() == 'LL' and G.holes(F):
        # LL round (lead): stair 1 continues down to the Lower Level (zone_ll_vc), so the F1 slab is open over the whole opening.
        K.slab_shape('F1_floor_c', M.get('floor_carpet'), carpet.difference(hs), y0 - G.SLAB, y0, min_area=0.5)
        K.slab_shape('F1_floor_s', M.get('floor_stone'), stone.difference(hs), y0 - G.SLAB, y0 + 0.004, min_area=0.5)
        K.slab_shape('F1_floor_g', M.get('core'), lobby.difference(hs), y0 - G.SLAB, y0 + 0.004, min_area=0.5)
    else:
        for i, g in enumerate(getattr(carpet, 'geoms', [carpet])):
            if g.area > 0.5: K.slab(f'F1_floor_c{i}', M.get('floor_carpet'), list(orient(g, 1).exterior.coords), y0 - G.SLAB, y0)
        K.slab_shape('F1_floor_s', M.get('floor_stone'), stone, y0 - G.SLAB, y0 + 0.004, min_area=0.5)
        K.slab_shape('F1_floor_g', M.get('core'), lobby, y0 - G.SLAB, y0 + 0.004, min_area=0.5)
    # tile joints of the lobby (large-format tile, ~1.2 m module in the photo)
    from shapely.geometry import LineString
    import numpy as np
    lb_in = lobby.difference(hs.buffer(0.1)).buffer(-0.05)
    for k in np.arange(-40, 40, 1.2):
        for ln in (LineString([fr(k, 150), fr(k, 200)]), LineString([fr(-30, 170 + k), fr(40, 170 + k)])):
            g = ln.intersection(lb_in)
            for q in getattr(g, 'geoms', [g]):
                if q.is_empty or q.geom_type != 'LineString' or q.length < 0.3: continue
                cc = list(q.coords)
                K.seg_box(K.uid('F1_tj_'), M.get('frame'), cc[0], cc[-1], y0 + 0.003, y0 + 0.007, 0.012)
    K.walk_tiles('F1_', env.difference(hs), y0, U, N)
    if not os.environ.get('SNELL_NOCEIL'):   # diagnostic top-down builds hide ceilings
        hl = unary_union(G.holes(F) + G.holes('F2')) if (G.holes(F) or G.holes('F2')) else Polygon()
        K.slab_shape('F1_ceiling_', M.get('ceiling_lt'), env.difference(hl).difference(voids).difference(bz), yc, yc + 0.12)   # open over stair 1 (VC) + F2 voids
        K.slab_shape('F1_ceild_', M.get('ceiling'), bz.difference(hl), yc, yc + 0.12)
    # ---- entrance ceiling (photo 4): long dark acoustic baffles parallel to the gate line, downlights between them, and a large white
    # ring with a glowing LED ring and a dark recessed centre over the gate area
    from shapely.geometry import Point
    ring = Point(RING_C).buffer(RING_R, 8)
    bz_in = bz.buffer(-0.15)
    for nn in np.arange(160.7, BAFFLE_N - 0.2, 0.5):
        g = LineString([fr(-40, nn), fr(40, nn)]).intersection(bz_in).difference(ring.buffer(0.1))
        for q in getattr(g, 'geoms', [g]):
            if q.is_empty or q.geom_type != 'LineString' or q.length < 0.4: continue
            cc = list(q.coords)
            K.seg_box(K.uid('F1_baf_'), M.get('core'), cc[0], cc[-1], yc - 0.32, yc - 0.02, 0.05)
    for uu in np.arange(-3.0, 14.0, 2.4):
        for nn in np.arange(160.7 + 0.25 + 0.5 * 2, BAFFLE_N - 0.5, 0.5 * 5):
            q = fr(uu, nn)
            if not bz_in.contains(Point(q)) or ring.buffer(0.4).contains(Point(q)): continue
            box_rot(None, 'F1_dl_', M.get('light'), q[0], q[1], 0.16, 0.16, yc - 0.03, yc, ROT)
    ry = yc - 0.75                         # ring underside ~2.6 m above the floor (photo: below the baffles)
    K.slab_shape('F1_ring_', M.get('desk_white'), ring.difference(Point(RING_C).buffer(1.95, 8)), ry, ry + 0.32)
    K.slab_shape('F1_ringl_', M.get('light'), Point(RING_C).buffer(2.18, 8).difference(Point(RING_C).buffer(2.0, 8)), ry - 0.01, ry)
    K.slab_shape('F1_ringw_', M.get('desk_white'), Point(RING_C).buffer(1.95, 8).difference(Point(RING_C).buffer(1.9, 8)), ry, yc - 0.15)
    K.cyl(K.uid('F1_ringc_'), M.get('core'), RING_C[0], RING_C[1], 1.92, 1.92, yc - 0.2, yc - 0.15, 32)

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

    # ---------------- void edges: slab-edge fascia (ceiling -> F2 floor) on the free edges, spandrel band on the perimeter ----------------
    if not voids.is_empty:
        from shapely.geometry import LineString
        perim = env.exterior.buffer(0.6)
        for vg in getattr(voids, 'geoms', [voids]):
            vc = list(orient(vg, 1).exterior.coords)
            for a, b in zip(vc, vc[1:]):
                seg = LineString([a, b])
                free = seg.difference(perim)          # edge inside the floor plate: fascia of the F2 slab edge (behind F2's glass guard)
                for g in getattr(free, 'geoms', [free]):
                    if g.is_empty or g.length < 0.1: continue
                    q = list(g.coords)
                    K.seg_box(K.uid('F1_vfas_'), M.get('wall'), q[0], q[-1], yc, yf2, 0.12)
        # perimeter parts that face a void: close the 4.55..F2 gap between the F1 wall/glass top and the F2 wall/curtain bottom
        cc = list(env.exterior.coords)
        vb = voids.buffer(0.6)
        for a, b in zip(cc, cc[1:]):
            part = LineString([a, b]).intersection(vb)
            for g in getattr(part, 'geoms', [part]):
                if g.is_empty or g.geom_type != 'LineString' or g.length < 0.1: continue
                q = list(g.coords)
                K.seg_box(K.uid('F1_vspan_'), M.get('wall'), q[0], q[-1], yc, yf2 + 0.1, 0.2, off=-0.1)

    # ---------------- partitions (traced walls) ----------------
    for wdef in tr['walls']:
        K.wall('F1_p_', M.get('wall'), P(wdef['pts']), y0, yc, t=wdef.get('t', 0.15))

    # ---------------- solid cores / shafts (closed volumes, colliders on every edge) ----------------
    hclip = hs.buffer(0.14, join_style=2) if not hs.is_empty else Polygon()
    for s in tr['solids']:
        if s['id'] == 'stair1': continue        # r3.1 (user: "the wall in front of the cafe can be removed"): the cafe block is gone; the stair's
                                                 # orange back wall is now the cafe's back wall (menu boards, back counter, cabinet moved onto it)
        pts = P(s['poly'])
        shp = Polygon(pts).buffer(0).difference(hclip)          # r3: the stair-1 opening moved 0.75 m into the cafe block (r3-notes.md)
        for j, g in enumerate(getattr(shp, 'geoms', [shp])):
            if g.area < 0.05: continue
            g = orient(g, 1)
            K.slab(f"F1_solid_{s['id']}{'' if j == 0 else j}", M.get('wall'), list(g.exterior.coords), y0, yc)
            cc = list(g.exterior.coords)
            for a, b in zip(cc, cc[1:]):
                K.seg_box(K.uid('F1_scol_'), None, a, b, y0, yc, 0.2, col=True)
    # r3.1 (user: the orange wall right past the gates in photo 4 is the ELEVATOR wall): orange skin on the faces of the main elevator core
    # (core_N) that face the stair/gates (the elevator front) and the lobby
    cpx = [(520, 440), (466, 440), (466, 410), (450, 410), (450, 370)]
    cpoly = Polygon(P([p for p in next(s_['poly'] for s_ in tr['solids'] if s_['id'] == 'core_N')]))
    cw = P(cpx)
    for a_, b_ in zip(cw, cw[1:]):
        L_ = math.hypot(b_[0] - a_[0], b_[1] - a_[1]); nx_, nz_ = -(b_[1] - a_[1]) / L_, (b_[0] - a_[0]) / L_
        m_ = ((a_[0] + b_[0]) / 2 + nx_ * 0.3, (a_[1] + b_[1]) / 2 + nz_ * 0.3)
        sg_ = -1 if cpoly.contains(Point(m_)) else 1
        K.seg_box(K.uid('F1_elor_'), M.get('fab_orange'), a_, b_, y0, yc, 0.02, off=sg_ * 0.012)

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
    solids = unary_union([Polygon(P(s["poly"])).buffer(0.5) for s in tr["solids"]] + [h.buffer(0.3) for h in G.holes(F)] + [voids.buffer(0.3)])   # r3: no lights/tables in the stair-1 shaft or under F2 voids
    inner = env.buffer(-0.8)
    lt_open = unary_union([h for h in G.holes(F)] + [voids]).buffer(0.2)   # the whole 2.2 m strip (not just its centre) stays clear of shaft/voids
    us = [p[0] * U[0] + p[1] * U[1] for p in env.exterior.coords]
    ns = [p[0] * N[0] + p[1] * N[1] for p in env.exterior.coords]
    for u in np.arange(min(us) + 1.5, max(us), 3.2):
        for nn in np.arange(min(ns) + 1.5, max(ns), 3.0):
            x, z = U[0] * u + N[0] * nn, U[1] * u + N[1] * nn
            pt = Point(x, z)
            if not inner.contains(pt) or solids.contains(pt) or lt_open.intersects(pt.buffer(1.15)) or bz.buffer(0.3).contains(pt): continue
            box_rot(bk, 'F1_lt_', M.get('light'), x, z, 0.12, 2.2, yc - 0.04, yc, ROT)

    # ---------------- furniture & fittings (plan positions) ----------------
    # Help & Information Desk (r3.1, user 2026-12-20: a ROUND desk under the ring, the exit to its left; photo 4: glossy yellow front, glass/white
    # top, Dell monitors facing the staff). Ring counter Ø 3.6 m, 1.0 m high, with a staff opening toward the library side (+n). It replaces the r2
    # straight white counter (plan help_desk) and the white research-desk block (plan research_desk); both stay removed.
    a1, a2 = math.radians(110.0), math.radians(110.0 + 320.0)
    nseg = 24
    def hp(r, th): return fr(HD_UN[0] + r * math.cos(th), HD_UN[1] + r * math.sin(th))
    ths = [a1 + (a2 - a1) * k / nseg for k in range(nseg + 1)]
    for k in range(nseg):
        t0, t1 = ths[k], ths[k + 1]
        tm0, tm1 = t0 - (t1 - t0) * 0.03, t1 + (t1 - t0) * 0.03
        K.seg_box(K.uid('F1_hd_'), M.get('fab_yellow'), hp(HD_R - 0.03, tm0), hp(HD_R - 0.03, tm1), y0, y0 + 1.0, 0.06)
        K.seg_box(K.uid('F1_hdt_'), M.get('desk_white'), hp(HD_R - 0.14, tm0), hp(HD_R - 0.14, tm1), y0 + 1.0, y0 + 1.04, 0.36)
        K.seg_box(K.uid('F1_hdk_'), M.get('frame'), hp(HD_R - 0.07, tm0), hp(HD_R - 0.07, tm1), y0, y0 + 0.08, 0.1)
        K.seg_box(K.uid('F1_hdc_'), None, hp(HD_R - 0.2, t0), hp(HD_R - 0.2, t1), y0, y0 + 1.05, 0.4, col=True)
        K.seg_box(K.uid('F1_hdw_'), M.get('desk_white'), hp(HD_R - 0.6, tm0), hp(HD_R - 0.6, tm1), y0 + 0.72, y0 + 0.76, 0.56)
    for th in (a1, a2):                    # end panels at the staff opening
        K.seg_box(K.uid('F1_hde_'), M.get('fab_yellow'), hp(HD_R - 0.9, th), hp(HD_R, th), y0, y0 + 1.0, 0.06, col=True)
    for th in (math.radians(200), math.radians(250), math.radians(300)):   # monitors facing the staff
        c0, c1 = hp(HD_R - 0.45, th + 0.12), hp(HD_R - 0.45, th - 0.12)
        K.seg_box(K.uid('F1_hdm_'), M.get('black'), c0, c1, y0 + 1.1, y0 + 1.44, 0.03)
        cm = hp(HD_R - 0.47, th)
        K.cyl(K.uid('F1_hdms_'), M.get('black'), cm[0], cm[1], 0.03, 0.03, y0 + 1.04, y0 + 1.1, 6)
    # Access gates (r3, photo 4): slim stainless speed-gate pedestals (~0.16 x 1.3 x 1.0 m), black glass top, a black strip with a green
    # arrow light on each end and clear glass flaps meeting in the middle of each ~0.85 m lane, along the plan gate line; the plan's access gap stays open.
    # Flaps have no collider (they open for the player); the pedestals do.
    L = math.hypot(gb[0] - ga[0], gb[1] - ga[1])
    gt = ((gb[0] - ga[0]) / L, (gb[1] - ga[1]) / L)
    # r3.1 (user: 6 gates; right of the last one a wall that continues from the stair's side-glass line): 7 pedestals (6 lanes, 1.0 m pitch)
    # starting at the desk's right edge, then a full-height wall along the gate line to the stair's lobby-side glass. No gates left of the desk.
    ut = gt[0] * U[0] + gt[1] * U[1]                      # du per metre along the line (~ -1)
    u_ga = ga[0] * U[0] + ga[1] * U[1]
    s_desk = (HD_UN[0] - HD_R - u_ga) / ut                # gate-line distance of the desk's right edge
    ss = [s_desk + 0.12 + k * 1.0 for k in range(7)]
    s_wall_end = (-3.64 - u_ga) / ut                      # the stair's lobby-side glass (u1 + 0.06)
    gnm = (-gt[1], gt[0])                  # left normal of the gate line
    def gpt(s_, o_): return (ga[0] + gt[0] * s_ + gnm[0] * o_, ga[1] + gt[1] * s_ + gnm[1] * o_)
    K.seg_box(K.uid('F1_gw_'), M.get('wall'), gpt(ss[-1] + 0.1, 0), gpt(s_wall_end, 0), y0, yc, 0.2, col=True)
    for j, s_ in enumerate(ss):
        K.seg_box(K.uid('F1_gate_'), M.get('steel'), gpt(s_ - 0.08, 0), gpt(s_ + 0.08, 0), y0, y0 + 1.0, 1.3, col=True)
        K.seg_box(K.uid('F1_gatet_'), M.get('black'), gpt(s_ - 0.085, 0), gpt(s_ + 0.085, 0), y0 + 1.0, y0 + 1.02, 1.32)
        for sg_ in (-1, 1):                # black glass strip on each end face with the green arrow light (photo)
            K.seg_box(K.uid('F1_gatep_'), M.get('black'), gpt(s_ - 0.035, sg_ * 0.652), gpt(s_ + 0.035, sg_ * 0.652), y0 + 0.15, y0 + 0.95, 0.012)
            K.seg_box(K.uid('F1_gatea_'), M.get('led_green'), gpt(s_ - 0.025, sg_ * 0.662), gpt(s_ + 0.025, sg_ * 0.662), y0 + 0.68, y0 + 0.8, 0.012)
        if j + 1 < len(ss) and ss[j + 1] - s_ < 1.05:       # flaps into the lane to the next pedestal
            w = (ss[j + 1] - s_ - 0.16 - 0.04) / 2
            K.seg_box(K.uid('F1_gatg_'), M.get('glass'), gpt(s_ + 0.08, 0.1), gpt(s_ + 0.08 + w, 0.1), y0 + 0.25, y0 + 1.1, 0.015)
            K.seg_box(K.uid('F1_gatg_'), M.get('glass'), gpt(ss[j + 1] - 0.08 - w, 0.1), gpt(ss[j + 1] - 0.08, 0.1), y0 + 0.25, y0 + 1.1, 0.015)
    # dark charcoal round columns (photo 4) on the structural grid assumed by the F2 zone (plan_f2.json columns: F2 px (415,482), (415,412)
    # stand in the F1 lobby beyond the gates, (345,482) left of the gates, past the gate line; photo 4: a column behind the desk). Same world positions as the F2 columns (they stack).
    for p in [(415, 482), (415, 412), (345, 482)]:
        q = G.w('F2', p)
        K.cyl(K.uid('F1_lcol_'), M.get('frame'), q[0], q[1], 0.33, 0.33, y0, yc, 16)
        K.box('COL_' + K.uid('F1_lcolc_'), None, q[0] - 0.33, q[0] + 0.33, y0, yc, q[1] - 0.33, q[1] + 0.33)
    # Café = Equator Coffees at Snell Library (F1-fix, zone-f1-fix.md; NEU News 2024-10-16 photos): curved blue counter with a yellow
    # kick strip and white top in front of the stair-1 back block (map "Café", right of the gates when entering), blue canopy soffit with
    # downlights and pendants, black menu boards on the back wall, tall blue cabinet with the "EQUATOR COFFEES / AT SNELL LIBRARY" sign.
    from zone_vc import _text
    blue = M.get('cafe_blue')
    cx_, cy_, rx_, ry_ = 492.0, 530.0, 28.0, 30.0
    arc = [(cx_ + rx_ * math.cos(math.pi * k / 16), cy_ + ry_ * math.sin(math.pi * k / 16)) for k in range(17)]
    arcw = P(arc)
    for a, b in zip(arcw, arcw[1:]):
        K.seg_box(K.uid('F1_cafe_'), blue, a, b, y0 + 0.08, y0 + 0.98, 0.55, col=True, off=0.27)
        K.seg_box(K.uid('F1_cafek_'), M.get('fab_yellow'), a, b, y0, y0 + 0.08, 0.5, off=0.27)
        K.seg_box(K.uid('F1_cafet_'), M.get('desk_white'), a, b, y0 + 0.98, y0 + 1.03, 0.65, off=0.27)
    can = orient(Polygon(arcw).buffer(0.9, join_style=1).difference(frpoly(-60, 60, 170.75, 400)).buffer(0), 1)   # r3.1: canopy as before (it ended at the removed block face)
    K.slab('F1_cafecan', blue, list(can.simplify(0.05).exterior.coords), y0 + 2.95, y0 + 3.25)
    for k in (3, 8, 13):
        q = G.w(F, (cx_ + (rx_ - 8) * math.cos(math.pi * k / 16), cy_ + (ry_ - 8) * math.sin(math.pi * k / 16)))
        K.cyl(K.uid('F1_cafepw_'), M.get('frame'), q[0], q[1], 0.01, 0.01, y0 + 2.2, y0 + 2.95, 4)
        K.cyl(K.uid('F1_cafepl_'), M.get('light'), q[0], q[1], 0.22, 0.05, y0 + 2.05, y0 + 2.2, 8)
    for k in range(1, 16, 3):
        q = G.w(F, (cx_ + (rx_ + 2) * math.cos(math.pi * k / 16), cy_ + (ry_ + 2) * math.sin(math.pi * k / 16)))
        K.cyl(K.uid('F1_cafedl_'), M.get('light'), q[0], q[1], 0.09, 0.09, y0 + 2.93, y0 + 2.95, 8)
    bw = [fr(-3.3, 173.69), fr(-9.0, 173.69)]   # r3.1: the stair's orange back wall (faces the entrance); the cafe block in front of it is removed
    for s0 in (0.15, 0.4, 0.65):
        a = K.lerp(bw[0], bw[1], s0 - 0.11); b = K.lerp(bw[0], bw[1], s0 + 0.11)
        K.seg_box(K.uid('F1_cafemb_'), M.get('frame'), a, b, y0 + 1.9, y0 + 2.6, 0.04, off=0.03)
        for j in range(5):
            K.seg_box(K.uid('F1_cafemt_'), M.get('desk_white'), K.lerp(a, b, 0.12), K.lerp(a, b, 0.7 - 0.08 * (j % 2)), y0 + 2.45 - j * 0.1, y0 + 2.47 - j * 0.1, 0.01, off=0.06)
    K.seg_box(K.uid('F1_cafebc_'), M.get('steel'), K.lerp(bw[0], bw[1], 0.1), K.lerp(bw[0], bw[1], 0.72), y0, y0 + 0.95, 0.6, off=0.45)
    K.seg_box(K.uid('F1_cafeem_'), M.get('steel'), K.lerp(bw[0], bw[1], 0.3), K.lerp(bw[0], bw[1], 0.45), y0 + 0.95, y0 + 1.45, 0.45, off=0.45)
    a, b = K.lerp(bw[0], bw[1], 0.76), K.lerp(bw[0], bw[1], 0.98)            # tall blue cabinet + sign, passage end
    K.seg_box(K.uid('F1_cafecab_'), blue, a, b, y0, y0 + 2.9, 0.6, col=True, off=0.35)
    _text(K.uid('F1_cafes_'), M.get('frame'), 'EQUATOR', a, b, y0 + 2.25, 0.17, off=0.66)
    _text(K.uid('F1_cafes_'), M.get('frame'), 'COFFEES', a, b, y0 + 2.0, 0.17, off=0.66)
    _text(K.uid('F1_cafes_'), M.get('frame'), 'AT SNELL LIBRARY', a, b, y0 + 1.78, 0.08, off=0.66)
    pc = arcw[3]; pd = arcw[5]
    K.seg_box(K.uid('F1_cafepc_'), M.get('glass'), pc, pd, y0 + 1.03, y0 + 1.45, 0.4, off=0.27)
    # F1-fix: window bar with high stools along the W glazing of the widened passage (Equator photo, right of the café)
    def frw(u, n): return (U[0] * u + N[0] * n, U[1] * u + N[1] * n)
    for (na, nb) in [(167.8, 172.6), (173.4, 178.2)]:
        K.seg_box(K.uid('F1_wbar_'), M.get('wood'), frw(-16.7, na), frw(-16.7, nb), y0 + 1.0, y0 + 1.05, 0.45, col=False)
        K.seg_box(K.uid('F1_wbarl_'), M.get('frame'), frw(-16.8, na + 0.1), frw(-16.8, nb - 0.1), y0, y0 + 1.0, 0.06, col=True)
        n_ = na + 0.5
        while n_ < nb - 0.3:
            q = frw(-16.05, n_)
            K.cyl(K.uid('F1_stool_'), M.get('frame'), q[0], q[1], 0.03, 0.03, y0, y0 + 0.72, 6)
            K.cyl(K.uid('F1_stoolt_'), M.get('fab_orange'), q[0], q[1], 0.19, 0.19, y0 + 0.72, y0 + 0.78, 8)
            n_ += 0.75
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
    import random
    rng = random.Random(7)
    SPINE = ['desk_white', 'desk_white', 'wall', 'black', 'black', 'fab_orange', 'frame', 'fab_teal', 'fab_yellow', 'wood', 'sign', 'core']
    _sp = {}
    def spine(mk, a, b, sg, s0, s1, h0, h1, dep):
        """front + top quad of one book spine; s along a->b, dep = front-face distance from the wall line (toward sg side)"""
        L_ = math.hypot(b[0] - a[0], b[1] - a[1]); tx, tz = (b[0] - a[0]) / L_, (b[1] - a[1]) / L_; nx, nz = -tz * sg, tx * sg
        P_ = lambda s_, o_, y_: (a[0] + tx * s_ + nx * o_, -(a[1] + tz * s_ + nz * o_), y_)
        V, Fc = _sp.setdefault(mk, ([], []))
        i = len(V)
        V += [P_(s0, dep, h0), P_(s1, dep, h0), P_(s1, dep, h1), P_(s0, dep, h1), P_(s0, dep - 0.2, h1), P_(s1, dep - 0.2, h1)]
        Fc += [(i, i + 1, i + 2, i + 3) if sg < 0 else (i + 3, i + 2, i + 1, i), (i + 3, i + 2, i + 5, i + 4) if sg < 0 else (i + 4, i + 5, i + 2, i + 3)]
    def flush_spines():
        import bpy
        for mk, (V, Fc) in _sp.items():
            me = bpy.data.meshes.new('F1_books_' + mk); me.from_pydata(V, [], Fc); me.update()
            me.materials.append(M.get(mk))
            o = bpy.data.objects.new('F1_books_' + mk, me); bpy.context.collection.objects.link(o)
    def chair(mk, x, z, rot):
        """tub lounge chair (photo): seat block + light-grey shell, back toward the wall (-d), facing +d"""
        box_rot_l(mk, x, z, 0.0, 0.0, 0.72, 0.66, y0, y0 + 0.42, rot)
        box_rot_l('fab_grey', x, z, 0.0, -0.27, 0.76, 0.14, y0 + 0.2, y0 + 0.84, rot)
        for sx in (-0.32, 0.32):
            box_rot_l('fab_grey', x, z, sx, -0.02, 0.12, 0.62, y0 + 0.2, y0 + 0.66, rot)
    def box_rot_l(mk, x, z, ou, od, lu, ld, ya, yb, rot):
        """box in a local frame rotated by rot (local +X = wall direction, local d = wall normal into the room)"""
        ca, sa = math.cos(rot), math.sin(rot)
        tx_, tz_ = ca, -sa; nx_, nz_ = wn[0], wn[1]
        cx_, cz_ = x + tx_ * ou + nx_ * od, z + tz_ * ou + nz_ * od
        K.box(K.uid('F1_tub_'), M.get(mk), cx_ - lu / 2, cx_ + lu / 2, ya, yb, cz_ - ld / 2, cz_ + ld / 2, rot_y=rot)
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
            for j in range(nd):          # r3: individual spines (front + top quads only), varied width/height/colour/depth
                s0 = 0.2 + (L - 0.4) * j / nd + 0.03; s1 = 0.2 + (L - 0.4) * (j + 1) / nd - 0.03
                s = s0 + rng.uniform(0, 0.06)
                while s < s1 - 0.03:
                    wd = min(s1 - s, rng.choice([0.025, 0.03, 0.035, 0.04, 0.05, 0.06]))
                    if rng.random() < 0.06: s += wd; continue          # occasional gap
                    hh = rng.uniform(0.20, 0.29) if rng.random() > 0.15 else rng.uniform(0.15, 0.2)
                    spine(rng.choice(SPINE), a, b, sg, s, s + wd - 0.004, y0 + h0 + 0.03, y0 + h0 + 0.03 + hh, 0.36 - rng.uniform(0, 0.035))
                    s += wd
        K.seg_box(K.uid('F1_hubbase_'), M.get('wood_lt'), K.along(a, b, 0.2), K.along(a, b, L - 0.2), y0, y0 + 0.95, 0.36, off=sg * 0.28)
        K.seg_box(K.uid('F1_hubshf_'), M.get('wood_lt'), K.along(a, b, 0.2), K.along(a, b, L - 0.2), y0 + 2.22, y0 + 2.25, 0.36, off=sg * 0.28)
        if hb.index(b) == 1:   # one "The Hub" sign, on the 107 wall (photo)
            if sg > 0: K.text(K.uid('F1_hubtxt_'), M.get('core'), 'The Hub', a, b, y0 + 2.6, 0.5, off=0.13)
            else: K.text(K.uid('F1_hubtxt_'), M.get('core'), 'The Hub', b, a, y0 + 2.6, 0.5, off=0.13)
    flush_spines()

    # Hub lounge (r3, laid out from the "Student-in-Hub" photo in the frame of the 107 shelf wall: s = metres along the wall
    # from its W end, d = metres out from it): two staggered rows of round dish tables (0.9 m white top, conical maple base),
    # each with a tub chair on the wall side (navy/orange seat block + light-grey shell back), an orange bench sofa at the
    # W end running toward the wall, and a round slate column beyond the wall end.
    wa, wb = hb[0], hb[1]
    WL = math.hypot(wb[0] - wa[0], wb[1] - wa[1]); wt = ((wb[0] - wa[0]) / WL, (wb[1] - wa[1]) / WL)
    wn = (-wt[1], wt[0])
    if (hubc[0] - wa[0]) * wn[0] + (hubc[1] - wa[1]) * wn[1] < 0: wn = (-wn[0], -wn[1])
    HW = lambda s_, d_: (wa[0] + wt[0] * s_ + wn[0] * d_, wa[1] + wt[1] * s_ + wn[1] * d_)
    wrot = math.atan2(-wt[1], wt[0])
    seats = ['core', 'core', 'fab_orange', 'core', 'core', 'core', 'fab_orange']
    for i, (s_, d_) in enumerate([(1.3, 3.0), (2.9, 3.0), (4.5, 3.0), (6.1, 3.0), (2.1, 4.9), (3.7, 4.9), (5.3, 4.9)]):
        x, z = HW(s_, d_)
        K.cyl(K.uid('F1_hubtb_'), M.get('wood_lt'), x, z, 0.30, 0.16, y0, y0 + 0.64, 14)
        K.cyl(K.uid('F1_hubtt_'), M.get('desk_white'), x, z, 0.40, 0.45, y0 + 0.64, y0 + 0.70, 20)
        K.box('COL_' + K.uid('F1_hubtc_'), None, x - 0.3, x + 0.3, y0, y0 + 0.7, z - 0.3, z + 0.3)
        cx, cz = HW(s_ + 0.15, d_ - 0.9)
        chair(seats[i], cx, cz, wrot)
    a, b = HW(-0.45, 8.0), HW(-0.45, 4.6)          # orange bench sofa (photo foreground, left)
    K.seg_box(K.uid('F1_sofa_'), M.get('fab_orange'), a, b, y0, y0 + 0.45, 0.8, col=True)
    K.seg_box(K.uid('F1_sofab_'), M.get('fab_orange'), a, b, y0 + 0.45, y0 + 0.82, 0.18, off=-0.31)
    cx, cz = HW(-2.8, 2.2)                          # round slate column (photo left; structural grid otherwise unknown)
    K.cyl(K.uid('F1_col_'), M.get('core'), cx, cz, 0.3, 0.3, y0, yc, 16)
    K.box('COL_' + K.uid('F1_colc_'), None, cx - 0.3, cx + 0.3, y0, yc, cz - 0.3, cz + 0.3)

    # tables: open study area (4-seat tables), classrooms (rows facing the board), event space (none: flexible room)
    rnd = 0
    def tables(poly_px, w, d, su, sn, margin, mat_top, sides=(-1, 1)):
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
                for lu in (-w / 2 + 0.06, w / 2 - 0.06):     # r3: two end legs instead of a modesty panel
                    box_rot(bk, 'F1_tleg_', M.get('frame'), x + U[0] * lu, z + U[1] * lu, 0.05, d * 0.8, y0, y0 + 0.72, ROT)
                # chairs (seat + back) on the given long sides (sg = +-1 along N); sg side = chair sits there, faces the table
                for sg in sides:
                    for k in range(max(1, int(w // 0.8))):
                        off_u = (k + 0.5) * w / max(1, int(w // 0.8)) - w / 2
                        cx = x + U[0] * off_u + N[0] * sg * (d / 2 + 0.3); cz = z + U[1] * off_u + N[1] * sg * (d / 2 + 0.3)
                        col = [M.get('fab_orange'), M.get('fab_teal'), M.get('fab_yellow')][rnd % 3]; rnd += 1
                        box_rot(bk, 'F1_ch_', col, cx, cz, 0.45, 0.45, y0 + 0.42, y0 + 0.47, ROT)
                        bx, bz = cx + N[0] * sg * 0.2, cz + N[1] * sg * 0.2
                        box_rot(bk, 'F1_chb_', col, bx, bz, 0.45, 0.05, y0 + 0.47, y0 + 0.85, ROT)
    tables(tr['open_study'], 1.6, 0.9, 3.9, 3.2, 1.6, M.get('wood'))   # r3: 3.6 -> 3.9 m pitch along U (triangle budget for the entrance rework)
    # classrooms (r3): whiteboard on the inside face of the room's first traced wall (the plan-top wall, no door on the map), all
    # desks in rows facing it (chairs on the side away from the board). Board = white panel in a dark frame with a marker tray.
    for k, poly in tr['classrooms'].items():
        q = P(poly); a, b = q[0], q[1]
        L = math.hypot(b[0] - a[0], b[1] - a[1])
        cen = Polygon(q).centroid
        nx, nz = -(b[1] - a[1]) / L, (b[0] - a[0]) / L
        sgn = 1 if (cen.x - a[0]) * nx + (cen.y - a[1]) * nz > 0 else -1
        bside = 1 if ((a[0] + b[0]) / 2 - cen.x) * N[0] + ((a[1] + b[1]) / 2 - cen.y) * N[1] > 0 else -1
        tables(poly, 1.8, 0.6, 2.6, 1.9, 1.1, M.get('desk_white'), sides=(-bside,))
        if L > 3:
            bw = min(4.8, L * 0.6); s0, s1 = L / 2 - bw / 2, L / 2 + bw / 2
            K.seg_box(K.uid('F1_boardf_'), M.get('frame'), K.along(a, b, s0 - 0.04), K.along(a, b, s1 + 0.04), y0 + 0.86, y0 + 2.24, 0.02, off=sgn * 0.085)
            K.seg_box(K.uid('F1_board_'), M.get('desk_white'), K.along(a, b, s0), K.along(a, b, s1), y0 + 0.9, y0 + 2.2, 0.02, off=sgn * 0.1)
            K.seg_box(K.uid('F1_boardt_'), M.get('frame'), K.along(a, b, s0), K.along(a, b, s1), y0 + 0.86, y0 + 0.9, 0.08, off=sgn * 0.12)

    # room-number / wayfinding signs at classroom doors (teal plaques) are skipped: positions not on the map


def box_rot(bk, prefix, mat, x, z, lu, ln, y0, y1, rot, col=False):
    """Box centred at (x,z), size lu along the building U axis, ln along N, rotated by rot."""
    o = K.box(K.uid(prefix), mat, x - lu / 2, x + lu / 2, y0, y1, z - ln / 2, z + ln / 2, rot_y=rot)
    if col: K.box('COL_' + K.uid(prefix), None, x - lu / 2, x + lu / 2, y0, y1, z - ln / 2, z + ln / 2, rot_y=rot)
    return o
