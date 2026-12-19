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

    # ---------------- double-height voids published by F2 (plan_f2.json voids_world): F1 is open to the F2 ceiling there ----------------
    import json
    _pf2 = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', '..', 'research/interiors/snell-library/plan_f2.json')
    _vw = json.load(open(_pf2)).get('voids_world', []) if os.path.exists(_pf2) else []
    voids = unary_union([Polygon(v).buffer(0) for v in _vw]) if _vw else Polygon()
    yf2 = G.Y['F2']

    # ---------------- floor, walkable, ceiling ----------------
    stone = unary_union([Polygon(P(tr['public_grey'])), Polygon(P(tr['lobby']))]).intersection(env).buffer(0)
    carpet = env.difference(stone).buffer(0)
    if G.stair1_bottom() == 'LL' and G.holes(F):
        # LL round (lead): stair 1 continues down to the Lower Level (zone_ll_vc), so the F1 slab is open over the whole shaft;
        # zone_vc then builds the F1 floor landing itself (as on F2/F3). Holes need slab_shape (K.slab cannot do holes).
        sh = unary_union(G.holes(F))
        K.slab_shape('F1_floor_c', M.get('floor_carpet'), carpet.difference(sh), y0 - G.SLAB, y0, min_area=0.5)
        K.slab_shape('F1_floor_s', M.get('floor_stone'), stone.difference(sh), y0 - G.SLAB, y0 + 0.004, min_area=0.5)
    else:
        for i, g in enumerate(getattr(carpet, 'geoms', [carpet])):
            if g.area > 0.5: K.slab(f'F1_floor_c{i}', M.get('floor_carpet'), list(orient(g, 1).exterior.coords), y0 - G.SLAB, y0)
        for i, g in enumerate(getattr(stone, 'geoms', [stone])):
            if g.area > 0.5: K.slab(f'F1_floor_s{i}', M.get('floor_stone'), list(orient(g, 1).exterior.coords), y0 - G.SLAB, y0 + 0.004)
    K.walk_tiles('F1_', env.difference(unary_union(G.holes(F)) if G.holes(F) else Polygon()), y0, U, N)
    if not os.environ.get('SNELL_NOCEIL'):   # diagnostic top-down builds hide ceilings
        hl = unary_union(G.holes(F) + G.holes('F2')) if (G.holes(F) or G.holes('F2')) else Polygon()
        K.slab_shape('F1_ceiling_', M.get('ceiling_lt'), env.difference(hl).difference(voids), yc, yc + 0.12)   # open over stair 1 (VC) + F2 voids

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
    solids = unary_union([Polygon(P(s["poly"])).buffer(0.5) for s in tr["solids"]] + [h.buffer(0.3) for h in G.holes(F)] + [voids.buffer(0.3)])   # r3: no lights/tables in the stair-1 shaft or under F2 voids
    inner = env.buffer(-0.8)
    lt_open = unary_union([h for h in G.holes(F)] + [voids]).buffer(0.2)   # the whole 2.2 m strip (not just its centre) stays clear of shaft/voids
    import numpy as np
    us = [p[0] * U[0] + p[1] * U[1] for p in env.exterior.coords]
    ns = [p[0] * N[0] + p[1] * N[1] for p in env.exterior.coords]
    for u in np.arange(min(us) + 1.5, max(us), 3.2):
        for nn in np.arange(min(ns) + 1.5, max(ns), 3.0):
            x, z = U[0] * u + N[0] * nn, U[1] * u + N[1] * nn
            from shapely.geometry import Point
            pt = Point(x, z)
            if not inner.contains(pt) or solids.contains(pt) or lt_open.intersects(pt.buffer(1.15)): continue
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
            K.seg_box(K.uid('F1_gate_'), M.get('steel'), K.along(ga, gb, s - 0.1), K.along(ga, gb, s + 0.1), y0, y0 + 1.0, 0.9, col=True)
            K.seg_box(K.uid('F1_gatet_'), M.get('light'), K.along(ga, gb, s - 0.1), K.along(ga, gb, s + 0.1), y0 + 1.0, y0 + 1.03, 0.9)
            K.seg_box(K.uid('F1_gatg_'), M.get('glass'), K.along(ga, gb, s + 0.1), K.along(ga, gb, s + 0.55), y0 + 0.4, y0 + 1.1, 0.02)
        s += 0.75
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
    can = orient(Polygon(arcw).buffer(0.9, join_style=1).difference(Polygon(P(tr['solids'][[s_['id'] for s_ in tr['solids']].index('stair1')]['poly']))).buffer(0), 1)
    K.slab('F1_cafecan', blue, list(can.simplify(0.05).exterior.coords), y0 + 2.95, y0 + 3.25)
    for k in (3, 8, 13):
        q = G.w(F, (cx_ + (rx_ - 8) * math.cos(math.pi * k / 16), cy_ + (ry_ - 8) * math.sin(math.pi * k / 16)))
        K.cyl(K.uid('F1_cafepw_'), M.get('frame'), q[0], q[1], 0.01, 0.01, y0 + 2.2, y0 + 2.95, 4)
        K.cyl(K.uid('F1_cafepl_'), M.get('light'), q[0], q[1], 0.22, 0.05, y0 + 2.05, y0 + 2.2, 8)
    for k in range(1, 16, 3):
        q = G.w(F, (cx_ + (rx_ + 2) * math.cos(math.pi * k / 16), cy_ + (ry_ + 2) * math.sin(math.pi * k / 16)))
        K.cyl(K.uid('F1_cafedl_'), M.get('light'), q[0], q[1], 0.09, 0.09, y0 + 2.93, y0 + 2.95, 8)
    bw = P([(470, 531), (514, 531)])          # back wall face of the stair-1 block (faces the entrance, +py)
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
    tables(tr['open_study'], 1.6, 0.9, 3.6, 3.2, 1.6, M.get('wood'))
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
