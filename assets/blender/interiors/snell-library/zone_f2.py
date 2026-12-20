"""Zone F2: Snell Library second floor (floor 5.2, ceiling G.CEIL['F2']). Owner: F2 specialist, reviewer: Snell lead.
Geometry comes from research/interiors/snell-library/plan_f2.json (official NEU 2nd-floor map traced in plan pixels),
transformed with georef (G.poly('F2', ...)). Perimeter = exterior shell (G.envelope('F2')) with the exterior's window openings;
the recess backs of the double-height NW entrance / W main entrance are full-height glass curtains.
Architecture only: walls, glass rooms, cores/shafts (solids), door frames, columns, ceiling + lights, a few staff workstations.
Public furniture (tables, pods, carrels, booths, printers) is zone FU (plan_fu.json).
"""
import json, math, os
import kit as K
from shapely.geometry import Polygon, LineString, Point
from shapely.geometry.polygon import orient
from shapely.ops import unary_union

F = 'F2'
HERE = os.path.dirname(os.path.abspath(__file__))


def build(bk, G, M):
    tr = json.load(open(os.path.join(G.ROOT, 'research/interiors/snell-library/plan_f2.json')))
    y0, yc = G.Y[F], G.CEIL[F]                   # 5.2 .. 8.55
    P = lambda pts: G.poly(F, pts)
    W = lambda p: G.w(F, p)
    env = orient(G.envelope(F), 1)
    U, N, ROT = G.U, G.N, G.ROT
    hl = G.holes(F)
    holes = unary_union(hl) if hl else Polygon()
    usable = env.difference(holes).buffer(0)
    HDR = y0 + 2.2                               # door head height

    # ---------------- floor, walkable, ceiling ----------------
    vo = unary_union(voids(G, tr)) if voids(G, tr) else Polygon()     # open double-height voids behind the W/NW map edges
    sol = unary_union([Polygon(P(sd['poly'])).buffer(0) for sd in tr['solids']])
    floor = usable.difference(vo).buffer(0)
    K.slab_shape('F2_floor_', M.get('floor_carpet_blue'), floor, y0 - G.SLAB, y0)
    K.walk_tiles('F2_', floor.difference(sol).buffer(0), y0, U, N)
    if not os.environ.get('SNELL_NOCEIL'):       # diagnostic top-down builds hide ceilings (the ceiling stays over the voids)
        K.slab_shape('F2_ceil_', M.get('ceiling'), usable, yc, yc + 0.12)

    # ---------------- perimeter: exterior shell inside face, windows / recess glass curtain ----------------
    c = list(env.exterior.coords)
    for a, b in zip(c, c[1:]):
        L = math.hypot(b[0] - a[0], b[1] - a[1])
        if L < 0.05: continue
        rk = G.recess_glass_for_edge(a, b, F)
        # over the open double-height voids the shell faces run down to the F1 ceiling (no gap under the F2 level)
        yb = G.CEIL['F1'] - 0.1 if vo.buffer(0.3).contains(Point(K.lerp(a, b, 0.5))) else y0
        if rk:   # back of the double-height entrance recess: glass curtain up to the exterior F2 glass head (7.35)
            # The exterior's head beam over its F2 glass (7.35-7.9, from upDep to the F1 glass depth) reaches up to ~1.9 m past this
            # line into the room: wrap it in a white bulkhead from the glass head to the ceiling (no exterior surface visible inside).
            # (W1 is a plain recess, glazed to the soffit at its own depth: no head beam, full-height curtain.)
            GH = 7.3 if rk in ('ENT', 'W3') else yc
            K.seg_box(K.uid('F2_rg_'), M.get('window'), a, b, yb, GH, 0.04, off=-0.12)
            if GH < yc:
                bd = G.ANCH[rk]['dep'] - {'ENT': 3.0, 'W3': 2.8}[rk] - G.INSET + 0.25
                K.seg_box(K.uid('F2_bulk_'), M.get('wall'), a, b, GH, yc, bd, off=bd / 2 - 0.14)
                # ...and the exterior's floor-2 slab-edge upturn (4.45-5.05) under its F2 glass: wrap it in a white ledge
                K.seg_box(K.uid('F2_ledge_'), M.get('wall'), a, b, 4.4, 5.12, bd, off=bd / 2 - 0.14)
                # the exterior opening reveals at both recess ends also reach past the curtain: white piers wrap them
                ux, uz = (b[0] - a[0]) / L, (b[1] - a[1]) / L
                for s0, s1 in ((-0.45, 0.8), (L - 0.8, L + 0.45)):
                    pa_, pb_ = (a[0] + ux * s0, a[1] + uz * s0), (a[0] + ux * s1, a[1] + uz * s1)
                    K.seg_box(K.uid('F2_pier_'), M.get('wall'), pa_, pb_, yb, GH, bd, col=True, off=bd / 2 - 0.14)
            n = max(1, round(L / 1.5))
            for k in range(n + 1):
                s = L * k / n
                K.seg_box(K.uid('F2_mul_'), M.get('frame'), K.along(a, b, max(0, s - 0.04)), K.along(a, b, min(L, s + 0.04)), yb, GH, 0.12, off=-0.12)
            K.seg_box(K.uid('F2_tr_'), M.get('frame'), a, b, GH - 0.06, GH, 0.12, off=-0.12)
            K.seg_box(K.uid('F2_sill_'), M.get('frame'), a, b, yb, yb + 0.1, 0.14, off=-0.12)
            K.seg_box(K.uid('F2_rgcol_'), None, a, b, y0 - 0.2, yc, 0.2, col=True, off=-0.12)
        else:
            K.window_wall('F2_', M.get('wall'), M.get('window'), a, b, min(yb, y0 - 0.1), yc + 0.1,
                          G.windows_for_edge(a, b, y0, yc), t=0.2, off=-0.1)

    # ---------------- doors (plan gaps) ----------------
    doors = [dict(d, A=W(d['a']), B=W(d['b'])) for d in tr['doors']]

    def gaps_on(pa, pb):
        """door openings lying on segment pa->pb: [(s0, s1, door)] in metres from pa."""
        L = math.hypot(pb[0] - pa[0], pb[1] - pa[1]); tx, tz = (pb[0] - pa[0]) / L, (pb[1] - pa[1]) / L
        out = []
        for d in doors:
            ss, ok = [], True
            for q in (d['A'], d['B']):
                dx, dz = q[0] - pa[0], q[1] - pa[1]
                if abs(dx * -tz + dz * tx) > 0.4: ok = False
                ss.append(dx * tx + dz * tz)
            if not ok: continue
            s0, s1 = sorted(ss)
            if s1 < 0.05 or s0 > L - 0.05: continue
            out.append((max(0.0, s0), min(L, s1), d))
        return out

    def pieces(pts_w):
        """polyline (world) -> straight pieces clipped to the envelope."""
        for a, b in zip(pts_w, pts_w[1:]):
            g = LineString([a, b]).intersection(env)
            for p in getattr(g, 'geoms', [g]):
                if p.geom_type != 'LineString' or p.length < 0.05: continue
                cc = list(p.coords); yield cc[0], cc[-1]

    built_doors = set()

    def door_frame(d, pa, pb, s0, s1, t, glass=False):
        if d['id'] in built_doors: return
        built_doors.add(d['id'])
        da, db = K.along(pa, pb, s0), K.along(pa, pb, s1)
        if d.get('header', True):
            if glass:
                K.seg_box(K.uid('F2_dhg_'), M.get('glass'), da, db, HDR, yc, 0.03)
                K.seg_box(K.uid('F2_dhf_'), M.get('frame'), da, db, HDR - 0.05, HDR + 0.05, 0.08)
            else:
                K.seg_box(K.uid('F2_dh_'), M.get('wall'), da, db, HDR, yc, t)
                K.seg_box(K.uid('F2_dhf_'), M.get('frame'), da, db, HDR - 0.05, HDR, t + 0.04)
        for s in (s0, s1):     # dark jambs
            K.seg_box(K.uid('F2_dj_'), M.get('frame'), K.along(pa, pb, max(0, s - 0.04)), K.along(pa, pb, s + 0.04), y0, HDR, t + 0.04)

    # ---------------- partitions ----------------
    T = 0.15
    for wd in tr['walls']:
        for pa, pb in pieces(P(wd['pts'])):
            gp = gaps_on(pa, pb)
            K.wall('F2_p_', M.get('wall'), [pa, pb], y0, yc, t=T, gaps=[(0, s0, s1) for s0, s1, _ in gp])
            for s0, s1, d in gp: door_frame(d, pa, pb, s0, s1, T)
    # ---------------- guards at the double-height voids: 1.1 m glass balustrade, dark top rail + posts, full-height COL_ ----------------
    for gd in tr.get('guards', []):
        for pa, pb in pieces(P(gd['pts'])):
            L = math.hypot(pb[0] - pa[0], pb[1] - pa[1])
            K.seg_box(K.uid('F2_gd_'), M.get('glass'), pa, pb, y0 + 0.05, y0 + 1.05, 0.02)
            K.seg_box(K.uid('F2_gdr_'), M.get('frame'), pa, pb, y0 + 1.05, y0 + 1.1, 0.07)
            K.seg_box(K.uid('F2_gdb_'), M.get('frame'), pa, pb, y0 - 0.25, y0 + 0.05, 0.12)     # slab edge / base shoe
            n = max(1, round(L / 1.5))
            for k in range(n + 1):
                sm = L * k / n
                K.seg_box(K.uid('F2_gdp_'), M.get('frame'), K.along(pa, pb, max(0, sm - 0.025)), K.along(pa, pb, min(L, sm + 0.025)), y0, y0 + 1.05, 0.05)
            K.seg_box(K.uid('F2_gdc_'), None, pa, pb, y0, yc, 0.2, col=True)

    # doors with no wall under them (plan gap between two wall ends): header + jambs only
    for d in doors:
        if d['id'] not in built_doors and d.get('kind') != 'glass':
            L = math.hypot(d['B'][0] - d['A'][0], d['B'][1] - d['A'][1])
            door_frame(d, d['A'], d['B'], 0.0, L, T)

    # ---------------- glass group-study rooms 251 / 252 (angled, dark frames) ----------------
    for gd in tr['glass']:
        for pa, pb in pieces(P(gd['pts'])):
            L = math.hypot(pb[0] - pa[0], pb[1] - pa[1])
            gp = sorted(gaps_on(pa, pb), key=lambda g: g[0])
            s = 0.0
            for s0, s1, d in gp + [(L, L, None)]:
                if s0 - s > 0.03:
                    qa, qb = K.along(pa, pb, s), K.along(pa, pb, s0)
                    K.seg_box(K.uid('F2_gl_'), M.get('glass'), qa, qb, y0 + 0.05, yc, 0.03)
                    K.seg_box(K.uid('F2_glc_'), None, qa, qb, y0, yc, 0.15, col=True)
                if d is not None: door_frame(d, pa, pb, s0, s1, 0.08, glass=True)
                s = max(s, s1)
            n = max(1, round(L / 1.3))
            for k in range(n + 1):    # mullions
                sm = L * k / n
                if any(s0 - 0.05 < sm < s1 + 0.05 for s0, s1, _ in gp): continue
                K.seg_box(K.uid('F2_glm_'), M.get('frame'), K.along(pa, pb, max(0, sm - 0.03)), K.along(pa, pb, min(L, sm + 0.03)), y0, yc, 0.08)
            K.seg_box(K.uid('F2_glb_'), M.get('frame'), pa, pb, y0, y0 + 0.08, 0.08)          # base rail
            K.seg_box(K.uid('F2_glt_'), M.get('frame'), pa, pb, yc - 0.06, yc, 0.08)          # head rail
            # frosted band (manifestation) at eye height
            K.seg_box(K.uid('F2_glf_'), M.get('desk_white'), pa, pb, y0 + 1.35, y0 + 1.45, 0.035)

    # ---------------- solids: cores, shafts, elevators, emergency stairs (closed volumes) ----------------
    inner = env.buffer(-0.03, join_style=2)
    solid_shp = {}
    for sd in tr['solids']:
        shp = Polygon(P(sd['poly'])).buffer(0).intersection(inner).difference(holes.buffer(0.02) if not holes.is_empty else Polygon())
        solid_shp[sd['id']] = shp
        for i, g in enumerate(getattr(shp, 'geoms', [shp])):
            if g.geom_type != 'Polygon' or g.area < 0.3: continue
            g = orient(g.simplify(0.02), 1)
            K.slab(f"F2_solid_{sd['id']}_{i}", M.get('wall'), list(g.exterior.coords), y0, yc)
            cc = list(g.exterior.coords)
            for a, b in zip(cc, cc[1:]):
                if math.hypot(b[0] - a[0], b[1] - a[1]) > 0.05:
                    K.seg_box(K.uid('F2_scol_'), None, a, b, y0, yc, 0.2, col=True)
    # door leaves on solid faces (restrooms / staff), closed (no interiors behind them)
    for sd in tr['solid_doors']:
        a, b = W(sd['a']), W(sd['b'])
        shp = solid_shp[sd['solid']]; cen = shp.centroid
        L = math.hypot(b[0] - a[0], b[1] - a[1]); nx, nz = -(b[1] - a[1]) / L, (b[0] - a[0]) / L
        sg = -1 if (cen.x - a[0]) * nx + (cen.y - a[1]) * nz > 0 else 1    # off toward the outside of the solid
        m = K.lerp(a, b, 0.5); u = ((b[0] - a[0]) / L, (b[1] - a[1]) / L)
        da, db = (m[0] - u[0] * 0.48, m[1] - u[1] * 0.48), (m[0] + u[0] * 0.48, m[1] + u[1] * 0.48)
        K.seg_box(K.uid('F2_sdf_'), M.get('frame'), da, db, y0, y0 + 2.18, 0.03, off=sg * 0.02)
        ia, ib = (m[0] - u[0] * 0.42, m[1] - u[1] * 0.42), (m[0] + u[0] * 0.42, m[1] + u[1] * 0.42)
        K.seg_box(K.uid('F2_sdl_'), M.get('wood'), ia, ib, y0, y0 + 2.12, 0.03, off=sg * 0.04)
        if sd['kind'] == 'wc':
            pa_, pb_ = K.along(b, (b[0] + u[0], b[1] + u[1]), 0.1), K.along(b, (b[0] + u[0], b[1] + u[1]), 0.35)
            K.seg_box(K.uid('F2_sdsg_'), M.get('sign'), pa_, pb_, y0 + 1.4, y0 + 1.65, 0.02, off=sg * 0.03)

    # ---------------- columns (assumed ~9 m grid, see plan_f2.json) ----------------
    r = tr['columns']['d'] / 2
    walls_union = unary_union([LineString(P(wd['pts'])) for wd in tr['walls'] + tr['glass'] + tr.get('guards', [])]).buffer(0.4)
    blocked = unary_union([s for s in solid_shp.values() if not s.is_empty] + [walls_union]).buffer(0)
    ncol = 0
    for p in tr['columns']['pts']:
        x, z = W(p); pt = Point(x, z)
        if not env.buffer(-0.6).contains(pt) or blocked.contains(pt) or holes.buffer(0.6).contains(pt): continue
        K.cyl(K.uid('F2_colm_'), M.get('core'), x, z, r, r, y0, yc, 12)
        K.box('COL_' + K.uid('F2_colm_'), None, x - r, x + r, y0, yc, z - r, z + r)
        ncol += 1

    # ---------------- ceiling lights: linear LED strips on a 3.6 x 3.2 m grid (building frame), skip over solids ----------------
    sol_all = unary_union([s.buffer(0.5) for s in solid_shp.values() if not s.is_empty])
    linner = env.buffer(-0.8)
    import numpy as np
    us = [p[0] * U[0] + p[1] * U[1] for p in env.exterior.coords]
    ns = [p[0] * N[0] + p[1] * N[1] for p in env.exterior.coords]
    nl = 0
    for u in np.arange(min(us) + 1.8, max(us), 3.6):
        for nn in np.arange(min(ns) + 1.6, max(ns), 3.2):
            x, z = U[0] * u + N[0] * nn, U[1] * u + N[1] * nn
            pt = Point(x, z)
            if not linner.contains(pt) or sol_all.contains(pt) or holes.buffer(0.8).contains(pt) or walls_union.contains(pt): continue
            box_rot('F2_lt_', M.get('light'), x, z, 0.12, 2.2, yc - 0.04, yc, ROT)
            nl += 1

    # ---------------- room fittings (not public furniture) ----------------
    rooms = tr['rooms']
    def side_toward(a, b, room):
        rc = W(rooms[room]); L = math.hypot(b[0] - a[0], b[1] - a[1]); nx, nz = -(b[1] - a[1]) / L, (b[0] - a[0]) / L
        return 1 if (rc[0] - a[0]) * nx + (rc[1] - a[1]) * nz > 0 else -1
    # Library Instruction Room 216: whiteboard + projection screen on the 215 side wall (map: rows face image-up)
    a, b = P([[545, 241], [625, 243.5]])
    sg = side_toward(a, b, 'Library Instruction Room 216')
    L = math.hypot(b[0] - a[0], b[1] - a[1])
    K.seg_box(K.uid('F2_wb_'), M.get('desk_white'), K.along(a, b, 0.6), K.along(a, b, L * 0.45), y0 + 0.9, y0 + 2.1, 0.03, off=sg * 0.1)
    K.seg_box(K.uid('F2_wbt_'), M.get('frame'), K.along(a, b, 0.6), K.along(a, b, L * 0.45), y0 + 0.88, y0 + 0.92, 0.08, off=sg * 0.12)
    K.seg_box(K.uid('F2_scr_'), M.get('desk_white'), K.along(a, b, L * 0.52), K.along(a, b, L * 0.92), y0 + 1.0, y0 + 2.9, 0.02, off=sg * 0.2)
    K.seg_box(K.uid('F2_scrh_'), M.get('black'), K.along(a, b, L * 0.51), K.along(a, b, L * 0.93), y0 + 2.9, y0 + 3.0, 0.1, off=sg * 0.2)
    # 215 Research & Teaching Hub: wall display on its west wall (x=578), teaching hub screen
    a, b = P([[578, 158], [578, 195]])
    sg = side_toward(a, b, 'Research & Teaching Hub 215')
    K.seg_box(K.uid('F2_hubscr_'), M.get('black'), K.along(a, b, 0.8), K.along(a, b, 3.0), y0 + 1.0, y0 + 2.25, 0.06, off=sg * 0.12)
    # Recording studios: dark acoustic panels on the long wall (no photo: generic studio fit-out)
    a, b = P([[282, 206.5], [336, 206.5]])
    sg = side_toward(a, b, 'Recording Studios')
    L = math.hypot(b[0] - a[0], b[1] - a[1])
    for k in range(int(L // 1.4)):
        s0 = 0.4 + k * 1.4
        K.seg_box(K.uid('F2_acp_'), M.get('frame'), K.along(a, b, s0), K.along(a, b, s0 + 1.1), y0 + 0.9, y0 + 2.4, 0.05, off=sg * 0.11)
    # room signs (teal plaques) beside each real door
    for d in doors:
        if d.get('kind') == 'glass': continue
        A, B = d['A'], d['B']; L = math.hypot(B[0] - A[0], B[1] - A[1])
        if L < 0.3: continue
        ux, uz = (B[0] - A[0]) / L, (B[1] - A[1]) / L
        rc = W(rooms[d['room']]) if d['room'] in rooms else None
        nx, nz = -uz, ux
        sg = 1 if rc and (rc[0] - A[0]) * nx + (rc[1] - A[1]) * nz > 0 else -1
        p0 = (B[0] + ux * 0.15, B[1] + uz * 0.15); p1 = (B[0] + ux * 0.4, B[1] + uz * 0.4)
        K.seg_box(K.uid('F2_rsign_'), M.get('sign'), p0, p1, y0 + 1.35, y0 + 1.6, 0.02, off=-sg * 0.1)

    # staff workstations (staff areas are closed to the public: simple desk rows, no photo)
    # exterior mass edges that run through the interior (lane-A party walls, brief §5.1): keep desks clear of them
    party = unary_union([Polygon(G.FOOT[k]).exterior for k in ['MAIN', 'NW_WING', 'ENTRY', 'NE_WING', 'CORNER', 'SW_WING', 'TOWER']])
    party = party.intersection(env.buffer(-0.5)).buffer(1.0)

    def desks(poly_px, su, sn, margin):
        shp = Polygon(P(poly_px)).buffer(-margin)
        if shp.is_empty: return
        us_ = [p[0] * U[0] + p[1] * U[1] for p in shp.exterior.coords]; ns_ = [p[0] * N[0] + p[1] * N[1] for p in shp.exterior.coords]
        for u in np.arange(min(us_) + su / 2, max(us_), su):
            for nn in np.arange(min(ns_) + sn / 2, max(ns_), sn):
                x, z = U[0] * u + N[0] * nn, U[1] * u + N[1] * nn
                pt = Point(x, z)
                if not shp.contains(pt) or blocked.buffer(0.6).contains(pt) or party.contains(pt): continue
                box_rot('F2_sdk_', M.get('desk_white'), x, z, 1.5, 0.75, y0 + 0.72, y0 + 0.75, ROT)
                box_rot('F2_sdkl_', M.get('frame'), x, z, 1.4, 0.06, y0, y0 + 0.72, ROT)
                box_rot('F2_sdkp_', M.get('fab_grey'), x - N[0] * 0.39, z - N[1] * 0.39, 1.5, 0.04, y0 + 0.75, y0 + 1.2, ROT)
                box_rot('F2_sdkm_', M.get('black'), x - N[0] * 0.25, z - N[1] * 0.25, 0.55, 0.04, y0 + 0.85, y0 + 1.18, ROT)
                box_rot('F2_sdkc_', M.get('black'), x + N[0] * 0.55, z + N[1] * 0.55, 0.5, 0.5, y0 + 0.42, y0 + 0.48, ROT)
                K.box('COL_' + K.uid('F2_sdk_'), None, x - 0.6, x + 0.6, y0, y0 + 0.75, z - 0.6, z + 0.6, rot_y=ROT)
    desks([[20, 262], [195, 262], [195, 365], [135, 365], [135, 420], [20, 420]], 3.2, 3.4, 1.2)      # Staff Area 270
    desks([[140, 520], [300, 520], [300, 670], [140, 670]], 3.2, 3.4, 1.2)                            # Staff Area 260
    desks([[272, 172], [384, 172], [384, 202], [272, 202]], 3.0, 2.6, 0.7)                            # Staff Area 212
    print(f'[f2] columns {ncol}, lights {nl}, doors {len(built_doors)}')


def box_rot(prefix, mat, x, z, lu, ln, y0, y1, rot, col=False):
    """Box centred at (x,z), size lu along the building U axis, ln along N, rotated by rot."""
    o = K.box(K.uid(prefix), mat, x - lu / 2, x + lu / 2, y0, y1, z - ln / 2, z + ln / 2, rot_y=rot)
    if col: K.box('COL_' + K.uid(prefix), None, x - lu / 2, x + lu / 2, y0, y1, z - ln / 2, z + ln / 2, rot_y=rot)
    return o



def voids(G, tr):
    """Open double-height voids (world shapely polygons): the parts of the usable F2 area cut off by the traced guard lines
    (map edges over the F1 W arcade / NW vestibule) and the solids, i.e. every piece except the main floor."""
    env = G.envelope(F); hl = G.holes(F)
    usable = env.difference(unary_union(hl)) if hl else env
    edges = tr.get('guards', []) + [w for w in tr['walls'] if w['id'] == 'w216_S']   # 216's south wall closes the pocket behind it
    cut = unary_union([LineString(G.poly(F, g['pts'])) for g in edges] +
                      [Polygon(G.poly(F, sd['poly'])).buffer(0).exterior for sd in tr['solids']])
    sol = unary_union([Polygon(G.poly(F, sd['poly'])).buffer(0) for sd in tr['solids']])
    parts = [g for g in getattr(usable.difference(sol).difference(cut.buffer(0.35)), 'geoms', []) if g.area > 1.0]
    if not parts: return []
    main = max(parts, key=lambda g: g.area)
    return [g.buffer(0.35, join_style=2).intersection(env).difference(sol) for g in parts if g is not main]
