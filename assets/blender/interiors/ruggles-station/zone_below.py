"""Ruggles Station zone 'below' (prefix BD_). Z3 below the deck: OL hall (ceiling, light wells, walls, map frame), CR ceiling
under the deck, deck-underside girders / lights over the lower busway and the SE extension.
Brief: research/interiors/ruggles-station/zone-below.md; notes + measurements: research/interiors/ruggles-station/below-notes.md.

Sources (every position):
  - track centrelines: plan.json 'tracks' (OSM building_passage ways, the same ones greenline lays its rails on);
  - wall offsets (track -/+ 2.9 m), cove section, ceiling at P + 4.0, light wells W1/W2, map frame: OL platform photos (1) Aug 2018
    and July 2025, measured in below-notes.md;
  - ceiling openings: GTFS top nodes (G.node) + Z2's game runs (zone-circulation.md: C->P run ~16 m);
  - bridge / SE-extension / landing edges: plan.json 'concourse' polygons (G.area); girder profile: View under concourse Sep 2025;
  - no cross beams (lead review-below.md #1).
"""
import math

PFX = 'BD_'
RUN_CP = 16.0          # Z2 brief: game run of every C->P flight (stairs and escalators), from the top node
HEADROOM = 2.1         # ceiling opening ends where the flight is this far under the ceiling
WALL_OFF = 2.9         # wall face offset from the outer track centreline (photo (1); greenline's cut wall is at 3.0)
COVE_SPRING = 2.3      # cove meets the wall at P + 2.3 (photo (1))
MESH_TOP = 1.8         # black perforated panels up to P + 1.8 (photo (1))
CEIL = 4.0             # ceiling P + 4.0 (brief)
WELLS = [(48.2, 20.0), (66.0, 21.0)]   # light wells W1 (photo (1)), W2 (July 2025): below-notes.md
WELL_R, COLLAR_R, WELL_DEPTH = 1.4, 2.0, 0.4    # photo depth ~0.7; kept 0.4 so the disc stays under the terrain at y 0
FRAME = ((46.0, 20.8), (48.7, 20.8), 2.6)   # map frame (photo (1)): ends, height
GIRDER_D, GIRDER_W = 0.6, 0.8         # girder below the deck soffit (brief 0.6) / width; rounded outer bottom (photo Sep 2025)
CROSS_BEAM_STEP = 0                   # lead review-below.md #1: no source -> dropped (was 7.4 in the brief)
U0, U1 = 1.5, 68.1                    # deck SW / NE edges (lane A)


def build(bk, G, M, K):
    import bpy, bmesh
    P = G.Y('P'); yc = P + CEIL; soffit = G.Y('C') - G.Y('deck'); floor = G.Y('T') - 0.4   # cut floor (greenline -6.0)
    n_obj = [0]

    # ------------------------------------------------------------------ helpers
    def gv(u, v, y):                      # plan + y -> blender coords
        x, z = G.W(u, v); return (x, -z, y)

    def mesh(name, mat, verts, faces, two_sided=False):
        me = bpy.data.meshes.new(name); o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o)
        bm = bmesh.new(); vs = [bm.verts.new(v) for v in verts]
        vb = [bm.verts.new(v) for v in verts] if two_sided else None   # own verts for the back faces (else 'face exists')
        for f in faces:
            try: bm.faces.new([vs[i] for i in f])
            except ValueError: pass
            if two_sided:
                try: bm.faces.new([vb[i] for i in f[::-1]])
                except ValueError: pass
        if not two_sided: bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        bm.to_mesh(me); bm.free()
        if mat is not None: me.materials.append(mat)
        n_obj[0] += 1
        return o

    def track(name):
        """centreline (u, v) of a building_passage track under the deck, sorted by u, clipped to U0..U1"""
        best = None
        for t in G.PLAN['tracks']:
            if t.get('tunnel') != 'building_passage' or t['name'] != name[0]: continue
            pts = sorted(G.UV(x, z) for x, z in t['line'])
            if not (name[1] - 3 < sum(p[1] for p in pts) / len(pts) < name[1] + 3): continue
            best = pts
        assert best, name
        def at(u):
            for a, b in zip(best, best[1:]):
                if a[0] - 1e-6 <= u <= b[0] + 1e-6:
                    return a[1] + (b[1] - a[1]) * (u - a[0]) / (b[0] - a[0])
            a, b = (best[0], best[1]) if u < best[0][0] else (best[-2], best[-1])
            return a[1] + (b[1] - a[1]) * (u - a[0]) / (b[0] - a[0])
        us = [U0] + [p[0] for p in best if U0 < p[0] < U1] + [U1]
        return at, us

    ol_nw, us_a = track(('Orange Line', 14.3))
    ol_se, us_b = track(('Orange Line', 27.3))
    cr_1, us_c = track(('Northeast Corridor', 32.5))
    cr_3, us_d = track(('Northeast Corridor', 43.0))
    US = sorted(set(round(u, 3) for u in us_a + us_b + us_c + us_d))

    v_nwwall = lambda u: ol_nw(u) - WALL_OFF                  # NW lining face
    v_sewall = lambda u: ol_se(u) + WALL_OFF                  # SE OL wall, OL face
    v_sewall_b = lambda u: ol_se(u) + WALL_OFF + 0.4          # its CR face
    v_cr_se = lambda u: cr_3(u) + WALL_OFF                    # SE edge of the CR ceiling (greenline wall ~ +3.0)

    # ------------------------------------------------------------------ ceiling openings (C->P flights, elevators)
    def flight_hole(top_ids, sgn, widths, v_ids=()):
        """rectangle from the top nodes along -U (sgn=-1) or +U (sgn=+1) to where the flight is HEADROOM under the ceiling"""
        tops = [G.node(t) for t in top_ids]
        s_end = RUN_CP * (G.Y('C') - (yc - HEADROOM)) / (G.Y('C') - P)
        ua = [t[0] for t in tops]
        if sgn > 0: u0, u1 = min(ua) - 0.3, max(ua) + s_end
        else: u0, u1 = min(ua) - s_end, max(ua) + 0.3
        vs = [(t[1], w) for t, w in zip(tops, widths)] + [(G.node(b)[1], w) for b, w in zip(v_ids, widths)]
        v0 = min(v - w / 2 for v, w in vs) - 0.2
        v1 = max(v + w / 2 for v, w in vs) + 0.2
        return (max(u0, U0 - 1), min(u1, U1 + 1), v0, v1)

    def wid(vid, d):
        try: return float(G.vert(vid).get('width') or d)
        except StopIteration: return d

    def shaft_hole(nid, s=2.6):
        u, v = G.node(nid); return (u - s / 2, u + s / 2, v - s / 2, v + s / 2)

    HOLES = {
        'OLN': flight_hole(['node-rugg-olnstairs-lobby', 'node-137-lobby'], +1, [wid('S_OLN', 2.5) + 0.3, wid('ESC137', 1.2) + 0.4], ['node-rugg-olnstairs-platform', 'node-137-platform']),
        'OLS': flight_hole(['node-rugg-olsstairs-lobby', 'node-136-lobby'], -1, [wid('S_OLS', 2.5) + 0.3, wid('ESC136', 1.2) + 0.4], ['node-rugg-olsstairs-platform', 'node-136-platform']),
        'E850': shaft_hole('node-850-lobby'),
        'CR': flight_hole(['node-rugg-crstairs-lobby'], -1, [wid('S_CR', 3.0) + 0.3], ['node-rugg-crstairs-platform']),
        'E849': shaft_hole('node-849-lobby'),
    }
    # lead change 2026-12-21 (review-circulation r1): OLN flights reach 2.1 m headroom only at U 38.2 -> open the hole 1.0 m further NE
    HOLES['OLN'] = (HOLES['OLN'][0], HOLES['OLN'][1] + 1.0, HOLES['OLN'][2], HOLES['OLN'][3])
    print('[zone below] ceiling holes (U0, U1, V0, V1):', {k: tuple(round(x, 2) for x in h) for k, h in HOLES.items()})

    # ------------------------------------------------------------------ ceilings as cells (no mesh holes except round wells)
    def ceiling(name, vlo, vhi, holes, wells, y0, y1, mat):
        ubr = set(US) | {U0, U1}
        for (a, b, _, _) in holes:
            for u in (a, b):
                if U0 < u < U1: ubr.add(round(u, 3))
        # no cell break across a round well (the well hole must sit inside one cell; track kinks are < 0.02 m there)
        ubr = sorted(u for u in ubr if u in (U0, U1) or all(abs(u - cu) > WELL_R + 0.2 for cu, _ in wells)); k = 0
        for ua, ub in zip(ubr, ubr[1:]):
            um = (ua + ub) / 2
            cut = sorted((h[2], h[3]) for h in holes if h[0] <= um <= h[1])
            # V intervals at this U strip, as functions of u (lo/hi follow the tracks; hole edges are constant)
            ivs = []; cur_lo = vlo
            for (h0, h1) in cut:
                ivs.append((cur_lo, (lambda c: (lambda u: c))(h0))); cur_lo = (lambda c: (lambda u: c))(h1)
            ivs.append((cur_lo, vhi))
            for lo, hi in ivs:
                if hi(um) - lo(um) < 0.05: continue
                poly = [(ua, lo(ua)), (ub, lo(ub)), (ub, hi(ub)), (ua, hi(ua))]
                wh = [K.oval(cu, cv, 2 * WELL_R, 2 * WELL_R, n=20) for cu, cv in wells
                      if ua + WELL_R < cu < ub - WELL_R and lo(cu) + WELL_R < cv < hi(cu) - WELL_R]
                K.slab(f'{PFX}{name}_{k}', mat, poly, wh, y0, y1); k += 1
        return k

    nol = ceiling('ol_ceiling', ol_nw, ol_se, [HOLES['OLN'], HOLES['OLS'], HOLES['E850']], WELLS, yc, yc + 0.1, M['grille'])
    ncr = ceiling('cr_ceiling', v_sewall_b, v_cr_se, [HOLES['CR'], HOLES['E849']], [], yc, yc + 0.1, M['grille'])

    # ------------------------------------------------------------------ helpers along a track-following line
    def line(fn):
        return [(u, fn(u)) for u in US]

    def band(name, mat, fn, w, y0, y1):
        pts = [(u, fn(u) - w / 2) for u in US]
        for i, (a, b) in enumerate(zip(pts, pts[1:])):
            G.useg(f'{PFX}{name}_{i}', mat, a, b, w, y0, y1, side=1)    # side=1: thickness toward +V

    def sweep(name, mat, fn, prof, two_sided=True):
        """surface along U following v = fn(u) + dv, profile [(dv, y), ...]"""
        verts = []; faces = []; n = len(prof)
        for u in US:
            for dv, y in prof: verts.append(gv(u, fn(u) + dv, y))
        for i in range(len(US) - 1):
            for j in range(n - 1):
                a = i * n + j; faces.append((a, a + 1, a + n + 1, a + n))
        return mesh(f'{PFX}{name}', mat, verts, faces, two_sided)

    # fluorescent strips along both edges of each grille ceiling (photo (1))
    for nm, fn in (('ol_strip_nw', ol_nw), ('ol_strip_se', ol_se), ('cr_strip_1', cr_1), ('cr_strip_3', cr_3)):
        band(nm, M['light'], fn, 0.22, yc - 0.07, yc)

    # coves: quarter ellipse from the ceiling edge (track centre) down to the wall face at P + COVE_SPRING
    a_h, b_v = WALL_OFF, CEIL - COVE_SPRING; NS = 6
    def cove(sign):   # sign -1: toward -V (NW), +1: toward +V (SE)
        return [(sign * a_h * math.sin(t), P + COVE_SPRING + b_v * math.cos(t)) for t in [k * math.pi / 2 / NS for k in range(NS + 1)]]
    sweep('ol_cove_nw', M['concrete'], ol_nw, cove(-1))
    sweep('ol_cove_se', M['concrete'], ol_se, cove(+1))

    # ------------------------------------------------------------------ OL hall walls
    nw = line(v_nwwall); se = line(v_sewall)
    for i, (a, b) in enumerate(zip(nw, nw[1:])):
        G.useg(f'{PFX}ol_wall_nw_{i}', M['concrete'], a, b, 0.3, floor, P + COVE_SPRING + 0.05, side=-1)     # behind the face (-V)
        G.useg(f'{PFX}ol_mesh_nw_{i}', M['grille'], a, b, 0.06, G.Y('T') - 0.2, P + MESH_TOP, side=1)      # panels in front
        G.useg(f'COL_{PFX}ol_wall_nw_{i}', None, a, b, 0.3, floor, P + CEIL, side=-1)
    for i, (a, b) in enumerate(zip(se, se[1:])):
        G.useg(f'{PFX}ol_wall_se_{i}', M['concrete'], a, b, 0.4, floor, soffit, side=1)                  # OL face -> +V (CR side)
        G.useg(f'{PFX}ol_mesh_se_{i}', M['grille'], a, b, 0.06, G.Y('T') - 0.2, P + MESH_TOP, side=-1)
        G.useg(f'COL_{PFX}ol_wall_se_{i}', None, a, b, 0.4, floor, soffit, side=1)

    # plenum closers at the deck ends (ceiling -> deck soffit), open over the flight holes that run out of the deck
    for ue, nm in ((U0, 'sw'), (U1, 'ne')):
        vlo, vhi = v_nwwall(ue) - 0.3, v_cr_se(ue)
        cuts = sorted((h[2], h[3]) for h in HOLES.values() if h[0] <= ue <= h[1])
        segs = []; cur = vlo
        for h0, h1 in cuts: segs.append((cur, h0)); cur = h1
        segs.append((cur, vhi))
        d = 0.3 if ue == U0 else -0.3
        for k, (va, vb) in enumerate(segs):
            if vb - va > 0.05:
                G.ubox(f'{PFX}end_{nm}_{k}', M['concrete'], ue, ue + d, yc, soffit, va, vb)
        # NE-end edge beam under the ceiling (July 2025: a dark band at the ceiling edge)
        if ue == U1:
            G.ubox(f'{PFX}edge_beam_ne', M['grille'], U1 - 0.4, U1, yc - 0.35, yc, ol_nw(U1), v_cr_se(U1))

    # ------------------------------------------------------------------ light wells (stainless drum + lit disc + tube)
    def ring(cu, cv, r0, r1, y0, y1, n=24):
        verts = []; faces = []
        for k in range(n):
            t = 2 * math.pi * k / n; c, s = math.cos(t), math.sin(t)
            for r, y in ((r0, y0), (r1, y0), (r1, y1), (r0, y1)): verts.append(gv(cu + r * c, cv + r * s, y))
        for k in range(n):
            a, b = 4 * k, 4 * ((k + 1) % n)
            for j in range(4): faces.append((a + j, b + j, b + (j + 1) % 4, a + (j + 1) % 4))
        return verts, faces

    for i, (cu, cv) in enumerate(WELLS):
        v, f = ring(cu, cv, WELL_R, COLLAR_R, yc - 0.12, yc - 0.02)
        mesh(f'{PFX}well{i}_collar', M['stainless'], v, f)
        v, f = ring(cu, cv, WELL_R - 0.03, WELL_R + 0.03, yc - 0.02, yc + WELL_DEPTH)   # inside the slab hole wall (no z-fight)
        mesh(f'{PFX}well{i}_drum', M['stainless'], v, f)
        disc = [gv(cu + WELL_R * math.cos(2 * math.pi * k / 24), cv + WELL_R * math.sin(2 * math.pi * k / 24), yc + WELL_DEPTH) for k in range(24)]
        mesh(f'{PFX}well{i}_disc', M['light'], disc, [tuple(range(24))], two_sided=True)
        G.ubox(f'{PFX}well{i}_tube', M['light'], cu - WELL_R + 0.1, cu + WELL_R - 0.1, yc + WELL_DEPTH - 0.25, yc + WELL_DEPTH - 0.17, cv - 0.05, cv + 0.05)

    # ------------------------------------------------------------------ map frame on the OL island (frame only; panel = Z4)
    (fa, fb, fh) = FRAME; r = 0.06
    for k, (u, v) in enumerate((fa, fb)):
        G.ubox(f'{PFX}mapframe_post_{k}', M['grille'], u - r, u + r, P, P + fh - 0.25, v - r, v + r)
    G.ubox(f'{PFX}mapframe_top', M['grille'], fa[0] + 0.25, fb[0] - 0.25, P + fh - r * 2, P + fh, fa[1] - r, fa[1] + r)
    for k, (u, s) in enumerate(((fa[0], 1), (fb[0], -1))):   # rounded corners as two chamfers
        G.useg(f'{PFX}mapframe_corner_{k}', M['grille'], (u, fa[1] - r), (u + s * 0.25, fa[1] - r), 2 * r, P + fh - 0.3, P + fh - 0.1, side=1)
    G.ubox(f'COL_{PFX}mapframe', None, fa[0] - 0.15, fb[0] + 0.15, P, P + fh, fa[1] - 0.15, fa[1] + 0.15)

    # ------------------------------------------------------------------ deck underside over the busway / SE extension
    br = G.area('bridge_over_busway'); se_x = G.area('se_extension'); land = G.area('busway_landing')
    def by_v(poly, v):   # U interval of a convex polygon at V = v
        xs = []
        for (a, b), (c, d) in zip(poly, poly[1:] + poly[:1]):
            if (b - v) * (d - v) <= 0 and b != d: xs.append(a + (c - a) * (v - b) / (d - b))
        return min(xs), max(xs)
    lv0, lv1 = min(p[1] for p in land), max(p[1] for p in land)
    lu0, lu1 = min(p[0] for p in land), max(p[0] for p in land)
    sv1 = max(p[1] for p in se_x)
    b_sw0, b_ne0 = by_v(br, lv1)                 # bridge edges where they leave the landing
    b_sw1, b_ne1 = by_v(br, max(p[1] for p in br) - 1e-6)
    s_sw1, s_ne1 = by_v(se_x, sv1 - 1e-6)
    edges = {   # name: (polyline, point inside the deck)
        'g_bridge_sw': ([(b_sw0, lv1), (b_sw1, max(p[1] for p in br)), (s_sw1, sv1)], 'ne'),
        'g_bridge_ne': ([(b_ne0, lv1), (b_ne1, max(p[1] for p in br)), (s_ne1, sv1)], 'sw'),
        'g_land_se_a': ([(lu0, lv1), (b_sw0, lv1)], 'nw'),
        'g_land_se_b': ([(b_ne0, lv1), (lu1, lv1)], 'nw'),
        'g_land_sw': ([(lu0, lv0), (lu0, lv1)], 'ne'),
        'g_land_ne': ([(lu1, lv0), (lu1, lv1)], 'sw'),
    }
    yb = soffit - GIRDER_D
    rnd = [(-GIRDER_D + GIRDER_D * math.cos(t), soffit - GIRDER_D * math.sin(t)) for t in [k * math.pi / 2 / 5 for k in range(6)]]
    prof = [(0.0, soffit)] + rnd[1:] + [(-GIRDER_W, yb), (-GIRDER_W, soffit)]       # (inward offset, y); outer face at 0
    for nm, (pts, side) in edges.items():
        for i, (a, b) in enumerate(zip(pts, pts[1:])):
            du, dv = b[0] - a[0], b[1] - a[1]; L = math.hypot(du, dv); nu, nv = -dv / L, du / L   # left normal
            want = {'ne': (1, 0), 'sw': (-1, 0), 'nw': (0, -1)}[side]
            # inside direction for the bridge edges: toward the vault axis
            if nm.startswith('g_bridge'):
                cm = ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2); want = (G.Uc(cm[1]) - cm[0], 0)
            s = 1 if nu * want[0] + nv * want[1] > 0 else -1
            iu, iv = nu * s, nv * s     # inward unit normal
            verts = []
            for (pu, pv) in (a, b):
                for (o, y) in prof: verts.append(gv(pu - iu * o, pv - iv * o, y))   # o <= 0: inward
            n = len(prof); faces = [(j, j + 1, n + j + 1, n + j) for j in range(n - 1)] + [(n - 1, 0, n, 2 * n - 1)]
            faces += [tuple(range(n))[::-1], tuple(range(n, 2 * n))]
            mesh(f'{PFX}{nm}_{i}', M['concrete'], verts, faces, two_sided=True)

    # cross beams across the bridge + SE extension, every CROSS_BEAM_STEP from the landing edge (brief)
    nb = 0
    if CROSS_BEAM_STEP > 0:
        v = lv1 + CROSS_BEAM_STEP
        while v < sv1 - 1.0:
            poly = br if v <= max(p[1] for p in br) else se_x
            ua, ub = by_v(poly, v)
            G.ubox(f'{PFX}xbeam_{nb}', M['concrete'], ua + GIRDER_W - 0.05, ub - GIRDER_W + 0.05, yb, soffit, v - 0.2, v + 0.2)
            nb += 1; v += CROSS_BEAM_STEP
    # strip lights under the bridge / SE extension soffit, 2 lines parallel to the vault axis (brief)
    for k, off in enumerate((-3.5, 3.5)):
        pts = [(G.Uc(lv1) + off, lv1 + 0.5), (G.Uc(sv1 - 0.5) + off, sv1 - 0.5)]
        G.useg(f'{PFX}bridge_light_{k}', M['light'], pts[0], pts[1], 0.25, soffit - 0.06, soffit - 0.005, side=1)
    # ------------------------------------------------------------------ platform walkables + edge colliders (review-below.md r1)
    # The engine ignores surfaces below 0 (#14); the runtime belowGrade() wrapper counts THIS GLB's below-0 helpers, so the
    # greenline islands get our own WALK_ at G.Y('P') (co-planar with greenline's visible platform top) and COL_ on every edge.
    def plat(name, passage):
        return [[G.UV(x, z) for x, z in r['poly']] for r in G.PLAN['platforms'] if r['name'] == name and r['passage'] == passage]
    ol_poly = plat('Ruggles - Orange Line', 'building_passage')[0]                  # one OSM polygon, U -56.9..68.2
    cr_a = plat('Ruggles - Commuter Rail - Tracks 1 & 3', 'building_passage')[0]    # under the deck, U -0.3..68.2
    cr_b = plat('Ruggles - Commuter Rail - Tracks 1 & 3', '')[0]                    # open SW part, U -56.5..-0.2 (S_CR foot)
    # merge the two CR polygons along their shared edge (-0.2, 41.5)-(-0.32, 34.98)
    a = cr_a[:-1] if cr_a[0] == cr_a[-1] else cr_a; b = cr_b[:-1] if cr_b[0] == cr_b[-1] else cr_b
    if (K._area(a) > 0) != (K._area(b) > 0): b = b[::-1]          # same orientation: b runs the shared edge backwards
    near = lambda q, r: math.hypot(q[0] - r[0], q[1] - r[1]) < 0.05
    n = len(a)
    i = next(k for k in range(n) if any(near(a[k], r) for r in b) and any(near(a[(k + 1) % n], r) for r in b))
    a = a[i + 1:] + a[:i + 1]                                   # a ends at a[i], starts at a[i+1] (both shared)
    j = next(k for k in range(len(b)) if near(b[k], a[-1]))
    b = b[j:] + b[:j]                                           # b[0] = a[i] ... b[-1] = a[i+1]
    assert near(b[-1], a[0]), 'CR merge'
    cr_poly = a + b[1:-1]
    assert abs(K._area(cr_poly)) > abs(K._area(cr_a)) + 100, 'CR merge'
    print('[zone below] CR platform polygon', [tuple(round(c, 2) for c in q) for q in cr_poly])
    nw = K.walk_fill(f'{PFX}olplat', ol_poly, P) + K.walk_fill(f'{PFX}crplat', cr_poly, P)
    # S_OLEXIT leaves the OL island at its SW end: gap in that end cap (GTFS bottom V, plan width)
    ex = G.vert('S_OLEXIT'); exv, exw = ex['uv_bottom'][1], float(ex.get('width', 3.0))
    gap = (exv - exw / 2 - 0.3, exv + exw / 2 + 0.3)
    ne = 0
    for nm, poly, gaps in (('ol', ol_poly, [gap]), ('cr', cr_poly, [])):
        pts = poly[:-1] if poly[0] == poly[-1] else poly
        side = -1 if K._area(pts) > 0 else 1                      # thickness toward the outside of the polygon
        u_min = min(q[0] for q in pts)
        for i in range(len(pts)):
            p0, p1 = pts[i], pts[(i + 1) % len(pts)]
            if math.hypot(p1[0] - p0[0], p1[1] - p0[1]) < 0.05: continue
            segs = [(p0, p1)]
            if gaps and abs(p0[0] - u_min) < 0.5 and abs(p1[0] - u_min) < 0.5:   # SW end cap: cut the gap out
                lo, hi = sorted((p0, p1), key=lambda q: q[1]); segs = []
                for (g0, g1) in gaps:
                    if lo[1] < g0: segs.append((lo, (lo[0] + (hi[0] - lo[0]) * (g0 - lo[1]) / (hi[1] - lo[1]), g0)))
                    if hi[1] > g1: segs.append(((lo[0] + (hi[0] - lo[0]) * (g1 - lo[1]) / (hi[1] - lo[1]), g1), hi))
            for q0, q1 in segs:
                if math.hypot(q1[0] - q0[0], q1[1] - q0[1]) < 0.05: continue
                if side < 0: q0, q1 = q1, q0                          # keep useg's side=1 = outward
                G.useg(f'COL_{PFX}platedge_{nm}_{ne}', None, q0, q1, 0.15, P - 1.0, P + 1.2, side=1); ne += 1
    print(f'[zone below] platform WALK_ strips {nw}, edge COL_ {ne}, OL exit gap V {gap[0]:.2f}..{gap[1]:.2f}')
    print(f'[zone below] ceilings OL {nol} + CR {ncr} cells, {len(WELLS)} wells, {nb} cross beams, {n_obj[0]} custom meshes')
