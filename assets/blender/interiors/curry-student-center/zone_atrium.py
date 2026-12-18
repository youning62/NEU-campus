"""zone 'atrium' (prefix A_): the skylit 4-storey void above the Indoor Quad pit.

Owned by the atrium specialist (brief: research/interiors/curry-student-center/zone-atrium.md). Visual only above the
ground floor (nothing up there is walkable); the only helpers are COL_ boxes on the white columns at the player's level.

Everything is derived from plan.json: the void = room('atrium').rect, levels f2/f3/f4/skylight, columns_sq, elevators[0].
Photos (reference only): img/curry-sabo-... (white columns through the void, white slab fascias + glass rails, glazed
rooms behind the balconies, red soffit panels, bright skylight, hanging wire sculpture), img/neu_m041v018x (two balcony
levels above the pit, glass rail + steel handrail, glazed elevator tower with white mullions).
"""
import math

D = 3.0          # balcony depth from the void edge to the back wall (brief)
DR = 1.4         # shallow rooms/corridor behind the back wall (so openings show an interior, not a hole)
WT = 0.2         # wall thickness
SLAB = 0.35      # slab thickness (brief)
FASCIA = 0.6     # deep white fascia / edge beam on the void edge (photo: fascias read ~2x the slab)
RAIL_H = 1.07    # balustrade height
COL = 0.85       # column size
EXPAND = 1.0     # columns_sq points inside the atrium rect expanded by this belong to the atrium
LIGHT_STEP = 3.0
MULL = 1.5       # skylight grid
POST_STEP = 2.4  # thin steel balustrade posts (photo neu_m041 ~1.5 m; coarser to stay < +1k tris)


def build(bk, G, M):
    u0, u1, v0, v1 = G.room('atrium')['rect']
    f2, f3, f4, sky = G.Y('f2'), G.Y('f3'), G.Y('f4'), G.Y('skylight')
    CL = G.Y('ceiling')
    levels = [f2, f3, f4]
    soffit = {f2: f3 - SLAB, f3: f4 - SLAB, f4: sky - SLAB}      # ceiling height above each balcony
    E = D + WT + DR + WT                                         # ring width from the void edge to the rear wall face
    ub = G.ubox

    # ---- elevator tower (elevators[0]) and its bridges to the WEST balcony (circulation: shaft door faces -u)
    eu0, eu1, ev0, ev1 = G.PLAN['elevators'][0]['rect']
    bw0, bw1 = ev0 + 0.35, ev1 - 0.35                           # bridge width along v
    bridge_gap = (bw0, bw1) if eu0 > u0 else None                # only if the shaft stands inside the void

    def ring(name, mat, y0, y1, e0, e1, sides='WESN'):
        """4 strips around the void between offsets e0..e1 from the void edge (corners owned by W/E strips)."""
        if 'W' in sides: ub(f'{name}_W', mat, u0 - e1, u0 - e0, y0, y1, v0 - e1, v1 + e1)
        if 'E' in sides: ub(f'{name}_E', mat, u1 + e0, u1 + e1, y0, y1, v0 - e1, v1 + e1)
        if 'S' in sides: ub(f'{name}_S', mat, u0 - e0, u1 + e0, y0, y1, v0 - e1, v0 - e0)
        if 'N' in sides: ub(f'{name}_N', mat, u0 - e0, u1 + e0, y0, y1, v1 + e0, v1 + e1)

    def side_line(side, e):
        """plan segment (a, b) of the line at offset e outside the void on `side`, full length incl. corners."""
        return {'W': ((u0 - e, v0 - e), (u0 - e, v1 + e)), 'E': ((u1 + e, v0 - e), (u1 + e, v1 + e)),
                'S': ((u0 - e, v0 - e), (u1 + e, v0 - e)), 'N': ((u0 - e, v1 + e), (u1 + e, v1 + e))}[side]

    def wbox(name, mat, side, e, t, s0, s1, y0, y1):
        """box of thickness t starting at offset e from the void edge going outward, spanning s0..s1 along the side
        (s measured from the side line's start point)."""
        (a, b) = side_line(side, e)
        if side in 'WE':
            sgn = -1 if side == 'W' else 1
            uu = (a[0], a[0] + sgn * t)
            ub(name, mat, min(uu), max(uu), y0, y1, a[1] + s0, a[1] + s1)
        else:
            sgn = -1 if side == 'S' else 1
            vv = (a[1], a[1] + sgn * t)
            ub(name, mat, a[0] + s0, a[0] + s1, y0, y1, min(vv), max(vv))

    def side_len(side, e):
        (a, b) = side_line(side, e)
        return math.hypot(b[0] - a[0], b[1] - a[1])

    def wall_with_openings(name, side, y, top, openings):
        """back wall (offset D) with openings [(s0, s1, sill, head, kind)]; glass + mullions in each opening."""
        L = side_len(side, D)
        s = 0.0; k = 0
        for (o0, o1, sill, head, kind) in sorted(openings) + [(L, L, 0, 0, None)]:
            if o0 - s > 0.02:
                wbox(f'{name}_p{k}', M['wall_paint'], side, D, WT, s, o0, y, top); k += 1
            if kind is None: break
            if head < top - 0.02: wbox(f'{name}_h{k}', M['wall_paint'], side, D, WT, o0, o1, y + head, top)
            if sill > 0.02: wbox(f'{name}_s{k}', M['wall_paint'], side, D, WT, o0, o1, y, y + sill)
            # glass in the middle of the wall + dark frame mullions
            wbox(f'{name}_g{k}', M['glass'], side, D + WT / 2 - 0.01, 0.02, o0, o1, y + sill, y + head)
            n = max(1, round((o1 - o0) / 1.4))
            for i in range(n + 1):
                sm = o0 + (o1 - o0) * i / n
                sm = min(max(sm, o0 + 0.03), o1 - 0.03)
                wbox(f'{name}_m{k}_{i}', M['dark_metal'], side, D + WT / 2 - 0.03, 0.06, sm - 0.03, sm + 0.03, y + sill, y + head)
            wbox(f'{name}_t{k}', M['dark_metal'], side, D + WT / 2 - 0.03, 0.06, o0, o1, y + head - 0.06, y + head)
            s = o1; k += 1

    def openings_for(side, bay_shift=0):
        """openings along the part of the back wall that faces the void: glazed rooms and glass doors alternating."""
        L = side_len(side, D)
        a, b = D + 0.6, L - D - 0.6
        n = max(1, int((b - a) // 6.0))
        out = []
        for i in range(n):
            c = a + (b - a) * (i + 0.5) / n
            if (i + bay_shift) % 2 == 0: out.append((c - 2.1, c + 2.1, 0.9, 2.95, 'glaze'))
            else: out.append((c - 0.9, c + 0.9, 0.0, 2.4, 'door'))
        return out

    posts = []                                                   # (u, v, floor y) of the balustrade posts

    # ---- balconies f2, f3, f4
    for li, y in enumerate(levels):
        tag = f'A_f{li + 2}'
        top = soffit[y]
        sides = 'WESN'
        y_bot = (CL - 0.1) if y == f2 else (y - FASCIA)             # ground-floor soffit edge folded into the f2 fascia
        # slab (soffit colour), carpet top, white fascia on the void edge
        ring(f'{tag}_slab', M['ceiling'], y - SLAB + (0.06 if y == f2 else 0), y - 0.02, 0.0, E)
        ring(f'{tag}_floor', M['carpet'], y - 0.02, y, 0.0, E)
        ring(f'{tag}_fascia', M['trim_white'], y_bot, y + 0.01, -0.03, 0.06)
        # back wall with openings, rear wall, lit ceiling strip in the rear rooms
        for sd in sides:
            if y == f2 and sd == 'E':
                continue                                            # Ballroom floor, see below
            wall_with_openings(f'{tag}_back_{sd}', sd, y, top, openings_for(sd, li))
            wbox(f'{tag}_rear_{sd}', M['wall_paint'], sd, D + WT + DR, WT, 0, side_len(sd, D + WT + DR), y, top)
            wbox(f'{tag}_rlight_{sd}', M['light'], sd, D + WT + DR / 2 - 0.15, 0.3, D + 1.0, side_len(sd, D + WT + DR / 2) - D - 1.0, top - 0.02, top)
        # glass balustrade + steel top rail on the slab edge (gaps: Ballroom wall at f2 east, elevator bridge west)
        for sd in sides:
            if y == f2 and sd == 'E':
                continue
            L = side_len(sd, 0.1)
            spans = [(0.0, L)]
            if sd == 'W' and bridge_gap:
                g0, g1 = bridge_gap[0] - (v0 - 0.1), bridge_gap[1] - (v0 - 0.1)
                spans = [(0.0, g0), (g1, L)]
            for j, (s0, s1) in enumerate(spans):
                wbox(f'{tag}_bal_{sd}{j}', M['glass'], sd, 0.1, 0.02, s0, s1, y, y + RAIL_H - 0.04)
                wbox(f'{tag}_rail_{sd}{j}', M['steel'], sd, 0.07, 0.07, s0, s1, y + RAIL_H - 0.05, y + RAIL_H)
                (a, b) = side_line(sd, 0.105)
                n = max(1, round((s1 - s0) / POST_STEP))
                for i in range(n + 1):
                    t = (s0 + 0.05 + (s1 - s0 - 0.1) * i / n) / math.hypot(b[0] - a[0], b[1] - a[1])
                    posts.append((a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, y))
        # downlights along the balcony mid-line in the soffit above
        for sd in sides:
            if y == f2 and sd == 'E':
                continue
            L = side_len(sd, 1.6)
            n = int(L // LIGHT_STEP)
            for i in range(n):
                s = (L - (n - 1) * LIGHT_STEP) / 2 + i * LIGHT_STEP
                wbox(f'{tag}_dl_{sd}{i}', M['light'], sd, 1.45, 0.3, s - 0.15, s + 0.15, top - 0.02, top)
        # red soffit panels (curry-sabo photo, ceiling of the f3 balcony seen from below)
        if y == f3:
            for sd in sides:
                L = side_len(sd, 0.3)
                wbox(f'{tag}_redsoffit_{sd}', M['neu_red'], sd, 0.3, 0.9, 0.3, L - 0.3, top - 0.03, top)

    # ---- f2 east = Ballroom: blank wall on the void edge with 3 glazed openings; Ballroom room closed behind it
    Le = v1 - v0
    win = [(Le * f - 1.8, Le * f + 1.8) for f in (0.22, 0.5, 0.78)]
    s = 0.0; k = 0
    for (o0, o1) in win + [(Le, Le)]:
        if o0 - s > 0.02: ub(f'A_ballroom_wall_{k}', M['wall_paint'], u1, u1 + WT, f2, soffit[f2], v0 + s, v0 + o0); k += 1
        if o1 <= o0: break
        ub(f'A_ballroom_sill_{k}', M['wall_paint'], u1, u1 + WT, f2, f2 + 0.9, v0 + o0, v0 + o1)
        ub(f'A_ballroom_head_{k}', M['wall_paint'], u1, u1 + WT, f2 + 3.0, soffit[f2], v0 + o0, v0 + o1)
        ub(f'A_ballroom_glass_{k}', M['glass'], u1 + 0.09, u1 + 0.11, f2 + 0.9, f2 + 3.0, v0 + o0, v0 + o1)
        for i, vm in enumerate((o0, (o0 + o1) / 2, o1)):
            vm = min(max(vm, o0 + 0.03), o1 - 0.03)
            ub(f'A_ballroom_mul_{k}_{i}', M['dark_metal'], u1 + 0.07, u1 + 0.13, f2 + 0.9, f2 + 3.0, v0 + vm - 0.03, v0 + vm + 0.03)
        s = o1; k += 1
    ub('A_ballroom_back', M['wall_paint'], u1 + E - WT, u1 + E, f2, soffit[f2], v0 - E, v1 + E)
    ub('A_ballroom_endS', M['wall_paint'], u1, u1 + E - WT, f2, soffit[f2], v0 - WT, v0)
    ub('A_ballroom_endN', M['wall_paint'], u1, u1 + E - WT, f2, soffit[f2], v1, v1 + WT)
    for i in range(1, 6):
        vv = v0 + (v1 - v0) * i / 6
        ub(f'A_ballroom_light_{i}', M['light'], u1 + 1.2, u1 + E - 1.2, soffit[f2] - 0.02, soffit[f2], vv - 0.15, vv + 0.15)

    # ---- roof ring over the f4 balconies + deep white edge beams around the skylight
    ring('A_roofring', M['ceiling'], sky - SLAB, sky, 0.0, E)
    ring('A_edgebeam', M['trim_white'], sky - 0.75, sky, -0.45, 0.0)

    # ---- skylight: dark mullion grid, glass, bright sky panel just above (reads as daylight; under the roof at 16.7)
    gu0, gu1, gv0, gv1 = u0 + 0.45, u1 - 0.45, v0 + 0.45, v1 - 0.45
    ub('A_sky_glass', M['glass'], gu0, gu1, sky - 0.1, sky - 0.08, gv0, gv1)
    ub('A_sky_daylight', M['light'], gu0, gu1, sky + 0.02, sky + 0.04, gv0, gv1)
    nu = max(1, round((gu1 - gu0) / MULL)); nv = max(1, round((gv1 - gv0) / MULL))
    for i in range(1, nu):
        uu = gu0 + (gu1 - gu0) * i / nu
        ub(f'A_sky_mu_{i}', M['dark_metal'], uu - 0.04, uu + 0.04, sky - 0.2, sky, gv0, gv1)
    for j in range(1, nv):
        vv = gv0 + (gv1 - gv0) * j / nv
        ub(f'A_sky_mv_{j}', M['dark_metal'], gu0, gu1, sky - 0.14, sky - 0.02, vv - 0.04, vv + 0.04)
    # two main white trusses across the short span (photo: white structure under the skylight)
    for j in (1, 2):
        vv = gv0 + (gv1 - gv0) * j / 3
        ub(f'A_sky_truss_{j}', M['trim_white'], u0, u1, sky - 0.6, sky - 0.2, vv - 0.15, vv + 0.15)

    # ---- white columns (columns_sq inside the atrium rect expanded by 1.0) from their floor to the skylight
    pit = G.rpoly(G.room('pit'))
    yu, yp = G.Y('upper'), G.Y('pit')
    h = COL / 2
    ring_u = (u0 - E, u1 + E, v0 - E, v1 + E)
    k = 0
    for (cu, cv) in G.F('columns_sq'):
        inside = (u0 - EXPAND <= cu <= u1 + EXPAND) and (v0 - EXPAND <= cv <= v1 + EXPAND)
        in_ring = (ring_u[0] < cu < ring_u[1]) and (ring_u[2] < cv < ring_u[3])
        if inside:
            base = yp if G.pip(cu, cv, pit) else yu
            ub(f'A_col_{k}', M['trim_white'], cu - h, cu + h, base, sky - 0.2, cv - h, cv + h)
            ub(f'COL_A_col_{k}', None, cu - h, cu + h, base, base + 3.0, cv - h, cv + h)
        elif in_ring:
            # shell's red pier ends at the ground-floor ceiling; the column continues white through the balconies
            base = f2
            ub(f'A_col_{k}', M['trim_white'], cu - h, cu + h, base, sky - SLAB, cv - h, cv + h)
        else:
            continue
        for y in levels:
            ry = y - FASCIA - 0.12
            if ry > base + 0.5:
                ub(f'A_col_{k}_red{int(y)}', M['neu_red'], cu - h - 0.012, cu + h + 0.012, ry, ry + 0.06, cv - h - 0.012, cv + h + 0.012)
        k += 1

    # ---- elevator tower above the kiosk (circulation owns 0..f2): glazed shaft with white mullions + bridges
    etop = f4 + 3.0
    for nm, a0, a1, b0, b1 in (('S', eu0, eu1, ev0, ev0 + 0.02), ('N', eu0, eu1, ev1 - 0.02, ev1),
                               ('W', eu0, eu0 + 0.02, ev0, ev1), ('E', eu1 - 0.02, eu1, ev0, ev1)):
        ub(f'A_elev_glass_{nm}', M['glass'], a0, a1, f2, etop, b0, b1)
    m = 0.1
    for i, (cu, cv) in enumerate(((eu0, ev0), (eu1, ev0), (eu0, ev1), (eu1, ev1),
                                  ((eu0 + eu1) / 2, ev0), ((eu0 + eu1) / 2, ev1), (eu0, (ev0 + ev1) / 2), (eu1, (ev0 + ev1) / 2))):
        ub(f'A_elev_mull_{i}', M['trim_white'], cu - m / 2, cu + m / 2, f2, etop, cv - m / 2, cv + m / 2)
    hy = [f2 + 0.1 * 0]
    yy = f2
    while yy < etop - 0.5:
        hy.append(yy); yy += 2.0
    for j, yy in enumerate(sorted(set(hy))):
        for nm, a0, a1, b0, b1 in (('S', eu0, eu1, ev0 - 0.04, ev0 + 0.04), ('N', eu0, eu1, ev1 - 0.04, ev1 + 0.04),
                                   ('W', eu0 - 0.04, eu0 + 0.04, ev0, ev1), ('E', eu1 - 0.04, eu1 + 0.04, ev0, ev1)):
            ub(f'A_elev_tr_{j}{nm}', M['trim_white'], a0, a1, yy, yy + 0.08, b0, b1)
    ub('A_elev_cap', M['trim_white'], eu0 - 0.05, eu1 + 0.05, etop, etop + 0.35, ev0 - 0.05, ev1 + 0.05)
    if bridge_gap:
        for li, y in enumerate(levels):
            tag = f'A_f{li + 2}_bridge'
            ub(f'{tag}_slab', M['ceiling'], u0 - 0.05, eu0, y - SLAB, y - 0.02, bw0, bw1)
            ub(f'{tag}_floor', M['carpet'], u0 - 0.05, eu0, y - 0.02, y, bw0, bw1)
            for sd, vv in (('S', bw0), ('N', bw1)):
                ub(f'{tag}_fascia_{sd}', M['trim_white'], u0, eu0, y - SLAB, y + 0.01, vv - 0.03, vv + 0.03)
                vi = (vv + 0.09, vv + 0.11) if sd == 'S' else (vv - 0.11, vv - 0.09)
                ub(f'{tag}_bal_{sd}', M['glass'], u0, eu0, y, y + RAIL_H - 0.04, *vi)
                vr = (vv + 0.06, vv + 0.13) if sd == 'S' else (vv - 0.13, vv - 0.06)
                ub(f'{tag}_rail_{sd}', M['steel'], u0, eu0, y + RAIL_H - 0.05, y + RAIL_H, *vr)

    # ---- hanging wire sculpture (curry-sabo): an elongated wire ellipsoid of steel rings between the column rows
    cols_in = [c for c in G.F('columns_sq') if u0 <= c[0] <= u1 and v0 <= c[1] <= v1]
    su = (u0 + (min(c[0] for c in cols_in) if cols_in else u1)) / 2
    sv = (v0 + v1) / 2 + 3.8
    sy, ry, ru, rv = 12.0, 1.4, 1.3, 2.4
    NSEG = 12
    for r_i, t in enumerate((-0.8, -0.4, 0.0, 0.4, 0.8)):
        f = math.sqrt(1 - t * t)
        y = sy + t * ry
        pts = [(su + ru * f * math.cos(2 * math.pi * i / NSEG), sv + rv * f * math.sin(2 * math.pi * i / NSEG)) for i in range(NSEG)]
        for i in range(NSEG):
            G.useg(f'A_sculpt_r{r_i}_{i}', M['steel'], pts[i], pts[(i + 1) % NSEG], 0.03, y, y + 0.03)
    for i, (du, dv) in enumerate(((0, rv * 0.6), (0, -rv * 0.6), (ru * 0.6, 0))):
        ub(f'A_sculpt_wire_{i}', M['steel'], su + du - 0.01, su + du + 0.01, sy + ry * 0.6, sky - 0.2, sv + dv - 0.01, sv + dv + 0.01)

    # ---- balustrade posts: ONE 8-tri mesh (4 sides, no caps), linked duplicates (kept separate by the export compaction)
    import bpy, bmesh
    me = bpy.data.meshes.new('A_post'); bm = bmesh.new()
    hp, hh = 0.02, RAIL_H - 0.05
    vs = [bm.verts.new((x, y, z)) for z in (0.0, hh) for (x, y) in ((-hp, -hp), (hp, -hp), (hp, hp), (-hp, hp))]
    for i in range(4):
        j = (i + 1) % 4
        bm.faces.new((vs[i], vs[j], vs[4 + j], vs[4 + i]))
    bm.to_mesh(me); bm.free(); me.materials.append(M['steel'])
    for i, (pu, pv, py) in enumerate(posts):
        x, z = G.W(pu, pv)
        o = bpy.data.objects.new(f'A_post_{i}', me); bpy.context.collection.objects.link(o)
        o.location = (x, -z, py); o.rotation_euler = (0, 0, G.ROT)
