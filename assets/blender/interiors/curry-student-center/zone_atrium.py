"""zone 'atrium' (prefix A_): the void above the Indoor Quad floor (r4).

Owned by the atrium specialist (brief: research/interiors/curry-student-center/zone-atrium.md, "r4 delta").
r4 stacking (stacking.md r4): L1 0.15 (user 1st floor, the atrium floor) -> F1 4.3 (user 2nd floor, WALKABLE gallery round
the void) -> NEU Floor 2 8.5 and Floor 3 12.5 (balcony rings, visual only) -> skylight 16.6.

Everything is derived from plan.json v4: the void = room('atrium').rect, levels L1_ceiling/F1/F1_ceiling/f2/f3/skylight,
columns_sq, elevators[0], room('elev_bridge_f1'), stair('curved_stair').
Panorama Curry-Atrium (YouVisit, reference only) + photos curry-sabo / neu_m041v018x:
  * F1 gallery: white fascia + frameless glass balustrade with a stainless top rail on every void edge.
  * the void is split along the middle column row (columns_sq u ~21.1): WEST of it the high skylit part with the F1
    gallery + 2 balcony rings (white coffered skylight); EAST of it a one-storey-high part (L1 + F1 gallery round it)
    covered by a white coffered ceiling with red panels at the F1 ceiling level (method + error in atrium-notes.md r4).
Helpers: COL_ on the gallery rails at F1 and on the white columns at L1 (and at F1 where the column stands in the plate).
"""
import math

D = 3.0          # balcony depth from the void edge to the back wall (rings f2/f3)
DR = 1.4         # shallow rooms/corridor behind the back wall
WT = 0.2         # wall thickness
SLAB = 0.35      # balcony slab thickness
FASCIA = 0.6     # white fascia on the void edge
RAIL_H = 1.1     # F1 gallery balustrade (brief r4: 1.1)
RING_RAIL = 1.07 # visual rings
COL = 0.85       # column size
EXPAND = 1.0     # columns_sq points inside the atrium rect expanded by this belong to the atrium
LIGHT_STEP = 3.0
POST_STEP = 2.4  # thin steel balustrade posts (photo neu_m041 ~1.5 m; coarser for the budget)
SKY_GRID = 1.2   # white coffer ribs of the skylight (panorama: fine white coffer grid)
LOW_GRID = 1.2   # coffers of the low red-panel ceiling (panorama: small coffers, a red square centred in each)
LEDGE = 0.3      # east face: ledge in front of the closed F1 wall (brief r4 item 2)


def build(bk, G, M):
    import bpy, bmesh
    u0, u1, v0, v1 = G.room('atrium')['rect']
    L1, CL, F1, F1C = G.Y('L1'), G.Y('L1_ceiling'), G.Y('F1'), G.Y('F1_ceiling')
    f2, f3, sky = G.Y('f2'), G.Y('f3'), G.Y('skylight')
    ub = G.ubox
    E = D + WT + DR + WT                                     # ring width from the void edge to the rear wall face

    # middle column row (columns_sq strictly inside the void): the line between the high part and the low east part
    mid = [c for c in G.F('columns_sq') if u0 + 2 < c[0] < u1 - 2 and v0 - EXPAND <= c[1] <= v1 + EXPAND]
    uc = sum(c[0] for c in mid) / len(mid)
    BW = 0.9                                                 # beam width on that line (panorama: deep beam overhead)
    ue = uc + BW / 2                                         # east end of the high part's rings / skylight

    # ---------------------------------------------------------------- generic strip along a void side
    def wb(name, mat, side, e, t, a, b, y0, y1):
        """box of thickness t starting at offset e outward from the void edge `side`, spanning a..b (absolute v for W/E,
        absolute u for S/N), y0..y1."""
        if side == 'W': ub(name, mat, u0 - e - t, u0 - e, y0, y1, a, b)
        elif side == 'E': ub(name, mat, u1 + e, u1 + e + t, y0, y1, a, b)
        elif side == 'S': ub(name, mat, a, b, y0, y1, v0 - e - t, v0 - e)
        else: ub(name, mat, a, b, y0, y1, v1 + e, v1 + e + t)

    def pt(side, e, s):
        """plan point at offset e outward from `side`, along-coordinate s"""
        return {'W': (u0 - e, s), 'E': (u1 + e, s), 'S': (s, v0 - e), 'N': (s, v1 + e)}[side]

    def subtract(a, b, gaps):
        """span a..b minus the gap intervals -> list of spans"""
        out = []; s = a
        for g0, g1 in sorted(gaps):
            if g1 <= s or g0 >= b: continue
            if g0 - s > 0.05: out.append((s, g0))
            s = max(s, g1)
        if b - s > 0.05: out.append((s, b))
        return out

    posts = []

    def rail(tag, side, a, b, y, h, gaps=(), col=False):
        """frameless glass + stainless top rail at offset -0.1 (on the slab, 0.1 back from the edge); posts; COL_"""
        for j, (s0, s1) in enumerate(subtract(a, b, gaps)):
            wb(f'{tag}_bal_{side}{j}', M['glass'], side, 0.09, 0.02, s0, s1, y, y + h - 0.04)
            wb(f'{tag}_rail_{side}{j}', M['steel'], side, 0.065, 0.07, s0, s1, y + h - 0.05, y + h)
            if col:
                wb(f'COL_{tag}_rail_{side}{j}', None, side, 0.05, 0.1, s0, s1, y, y + h)
            n = max(1, round((s1 - s0) / POST_STEP))
            for i in range(n + 1):
                s = s0 + 0.05 + (s1 - s0 - 0.1) * i / n
                posts.append(pt(side, 0.1, s) + (y, h))

    def wall_with_openings(name, side, e, a, b, y, top, kinds_shift=0, door=True):
        """wall (thickness WT at offset e) from a to b with glazed openings (sill 0.9, head 2.95) and glass doors
        alternating every ~6 m; dark mullions."""
        L = b - a
        n = max(1, int((L - 1.2) // 6.0))
        ops = []
        for i in range(n):
            c = a + 0.6 + (L - 1.2) * (i + 0.5) / n
            if not door or (i + kinds_shift) % 2 == 0: ops.append((c - 2.1, c + 2.1, 0.9, 2.95))
            else: ops.append((c - 0.9, c + 0.9, 0.0, 2.4))
        s = a; k = 0
        for (o0, o1, sill, head) in ops + [(b, b, 0, 0)]:
            if o0 - s > 0.02: wb(f'{name}_p{k}', M['wall_paint'], side, e, WT, s, o0, y, top); k += 1
            if o1 <= o0: break
            wb(f'{name}_h{k}', M['wall_paint'], side, e, WT, o0, o1, y + head, top)
            if sill > 0.02: wb(f'{name}_s{k}', M['wall_paint'], side, e, WT, o0, o1, y, y + sill)
            wb(f'{name}_g{k}', M['glass'], side, e + WT / 2 - 0.01, 0.02, o0, o1, y + sill, y + head)
            nm = max(1, round((o1 - o0) / 1.4))
            for i in range(nm + 1):
                sm = min(max(o0 + (o1 - o0) * i / nm, o0 + 0.03), o1 - 0.03)
                wb(f'{name}_m{k}_{i}', M['dark_metal'], side, e + WT / 2 - 0.03, 0.06, sm - 0.03, sm + 0.03, y + sill, y + head)
            wb(f'{name}_t{k}', M['dark_metal'], side, e + WT / 2 - 0.03, 0.06, o0, o1, y + head - 0.06, y + head)
            s = o1; k += 1

    # ---------------------------------------------------------------- white columns (needed for the rail gaps)
    h = COL / 2
    cols = []                                                # (u, v, base, top, in_plate)
    for (cu, cv) in G.F('columns_sq'):
        if (u0 - EXPAND <= cu <= u1 + EXPAND) and (v0 - EXPAND <= cv <= v1 + EXPAND):
            cols.append((cu, cv, L1, sky - 0.45))
        elif cu < ue and (u0 - E < cu < u1 + E) and (v0 - E < cv < v1 + E):
            cols.append((cu, cv, f2, sky - SLAB))            # shell pier below; white through the balcony rings (r1 OK)
    col_gaps = {'W': [], 'S': [], 'N': [], 'E': []}
    for (cu, cv, base, top) in cols:
        if base != L1: continue
        if cu - h < u0 - 0.1 < cu + h: col_gaps['W'].append((cv - h - 0.02, cv + h + 0.02))
        if cu - h < u1 + 0.1 < cu + h: col_gaps['E'].append((cv - h - 0.02, cv + h + 0.02))
        if cv - h < v0 - 0.1 < cv + h: col_gaps['S'].append((cu - h - 0.02, cu + h + 0.02))
        if cv - h < v1 + 0.1 < cv + h: col_gaps['N'].append((cu - h - 0.02, cu + h + 0.02))

    # ================================================================ 1. F1 gallery edge at 4.3 (walkable behind it)
    br = G.room('elev_bridge_f1')['rect']                     # circulation builds the bridge: rail open there
    cs = G.stair('curved_stair')['rect']                      # curved stair arrival in the north edge: rail open
    for sd in 'WSN':
        a, b = (v0, v1) if sd == 'W' else (u0, u1)
        wb(f'A_g1_fascia_{sd}', M['trim_white'], sd, -0.03, 0.09, a - (0.06 if sd != 'W' else 0), b + (0.06 if sd != 'W' else 0), CL - 0.02, F1 + 0.01)
    gaps = {'W': [(br[2], br[3])] + col_gaps['W'], 'S': col_gaps['S'], 'N': [(cs[0], cs[1])] + col_gaps['N']}
    rail('A_g1', 'W', v0 - 0.1, v1 + 0.1, F1, RAIL_H, gaps['W'], col=True)
    rail('A_g1', 'S', u0, u1, F1, RAIL_H, gaps['S'], col=True)
    rail('A_g1', 'N', u0, u1, F1, RAIL_H, gaps['N'], col=True)

    # ================================================================ 2. east face (u1): F1 east of the void NOT FOUND -> closed
    wb('A_e_fascia', M['trim_white'], 'E', -0.03, 0.09, v0, v1, CL - 0.02, F1 + 0.01)
    wb('A_e_ledge_slab', M['ceiling'], 'E', 0.06, LEDGE - 0.06, v0, v1, CL + 0.05, F1 - 0.02)
    wb('A_e_ledge_floor', M['carpet'], 'E', 0.06, LEDGE - 0.06, v0, v1, F1 - 0.02, F1)
    rail('A_g1', 'E', v0, v1, F1, RAIL_H, col_gaps['E'], col=True)
    wall_with_openings('A_e_wall', 'E', LEDGE, v0 - WT, v1 + WT, F1, F1C + 0.3, door=False)

    # ================================================================ 3. low east part: white coffered ceiling, red panels
    # extent: from the beam on the middle column row (ue) to the east wall (u1 + LEDGE), v0..v1; height: F1_ceiling
    # (underside of the NEU Floor 2 slab); panorama method in atrium-notes.md r4.
    lu0, lu1, lv0, lv1 = ue, u1 + LEDGE, v0, v1
    ub('A_low_plate', M['trim_white'], lu0, lu1, F1C, F1C + 0.3, lv0, lv1)
    RD = 0.32                                                # rib depth
    nu = max(2, round((lu1 - lu0) / LOW_GRID)); nv = max(2, round((lv1 - lv0) / LOW_GRID))
    du, dv = (lu1 - lu0) / nu, (lv1 - lv0) / nv
    for i in range(nu + 1):
        uu = min(max(lu0 + du * i, lu0 + 0.08), lu1 - 0.08)
        ub(f'A_low_ru_{i}', M['trim_white'], uu - 0.08, uu + 0.08, F1C - RD, F1C, lv0, lv1)
    for j in range(nv + 1):
        vv = min(max(lv0 + dv * j, lv0 + 0.08), lv1 - 0.08)
        ub(f'A_low_rv_{j}', M['trim_white'], lu0, lu1, F1C - RD, F1C, vv - 0.08, vv + 0.08)
    # red panels in every coffer except the outer ring (panorama: white border coffers, red field inside)
    for i in range(1, nu - 1):
        for j in range(1, nv - 1):
            a0, a1 = lu0 + du * i + 0.3, lu0 + du * (i + 1) - 0.3
            b0, b1 = lv0 + dv * j + 0.3, lv0 + dv * (j + 1) - 0.3
            ub(f'A_low_red_{i}_{j}', M['neu_red'], a0, a1, F1C - 0.04, F1C - 0.005, b0, b1)
    # red frame round the coffer field (panorama: red edge lines)
    for nm, a0, a1, b0, b1 in (('W', lu0, lu0 + 0.12, lv0, lv1), ('E', lu1 - 0.12, lu1, lv0, lv1),
                               ('S', lu0, lu1, lv0, lv0 + 0.12), ('N', lu0, lu1, lv1 - 0.12, lv1)):
        ub(f'A_low_frame_{nm}', M['neu_red'], a0, a1, F1C - RD - 0.02, F1C - RD + 0.04, b0, b1)

    # the deep beam on the middle column row + the high part's east face above it (wall, up to the skylight)
    ub('A_beam_mid', M['trim_white'], uc - BW / 2, uc + BW / 2, F1C - 0.9, F1C + 0.35, v0 - 0.3, v1 + 0.3)
    ub('A_beam_mid_red', M['neu_red'], uc + BW / 2, uc + BW / 2 + 0.02, F1C - 0.9, F1C - 0.82, v0, v1)
    ub('A_highwall_E', M['wall_paint'], uc - 0.1, uc + 0.1, F1C + 0.35, sky, v0 - E, v1 + E)

    # ================================================================ 4. balcony rings f2 (8.5), f3 (12.5): high part only
    soffit = {f2: f3 - SLAB, f3: sky - SLAB}
    for li, y in enumerate((f2, f3)):
        tag = f'A_f{li + 2}'
        top = soffit[y]
        y_slab0 = (F1C + 0.08) if y == f2 else (y - SLAB)    # f2 slab sits above the shell's F1 ceiling (8.1)
        spans = {'W': (v0 - E, v1 + E), 'S': (u0, uc - 0.1), 'N': (u0, uc - 0.1)}
        for sd, (a, b) in spans.items():
            wb(f'{tag}_slab_{sd}', M['ceiling'], sd, 0.0, E, a, b, y_slab0, y - 0.02)
            wb(f'{tag}_floor_{sd}', M['carpet'], sd, 0.0, E, a, b, y - 0.02, y)
            fa, fb = (v0 - 0.06, v1 + 0.06) if sd == 'W' else (u0, uc - 0.1)
            wb(f'{tag}_fascia_{sd}', M['trim_white'], sd, -0.03, 0.09, fa, fb, y - FASCIA, y + 0.01)
            ba, bb = (v0 - D - WT, v1 + D + WT) if sd == 'W' else (u0 - D, uc - 0.1)
            wall_with_openings(f'{tag}_back_{sd}', sd, D, ba, bb, y, top, li)
            ra, rb = (v0 - E, v1 + E) if sd == 'W' else (u0 - D - WT - DR, uc - 0.1)
            wb(f'{tag}_rear_{sd}', M['wall_paint'], sd, D + WT + DR, WT, ra, rb, y, top)
            wb(f'{tag}_rlight_{sd}', M['light'], sd, D + WT + DR / 2 - 0.15, 0.3, ra + 1.0, rb - 1.0, top - 0.02, top)
            # downlights in the soffit above the balcony
            la, lb = (v0 - 1.6, v1 + 1.6) if sd == 'W' else (u0, uc - 0.1)
            n = int((lb - la) // LIGHT_STEP)
            for i in range(n):
                s = la + (lb - la - (n - 1) * LIGHT_STEP) / 2 + i * LIGHT_STEP
                wb(f'{tag}_dl_{sd}{i}', M['light'], sd, 1.45, 0.3, s - 0.15, s + 0.15, top - 0.02, top)
            # red soffit band under the top ring's ceiling (curry-sabo + panorama: red bands at the upper ring)
            if y == f3:
                wb(f'{tag}_redsoffit_{sd}', M['neu_red'], sd, 0.3, 0.9, a + 0.3 if sd == 'W' else a, b - 0.3 if sd == 'W' else b, top - 0.03, top)
            rail(tag, sd, fa + 0.05, fb - 0.05, y, RING_RAIL)

    # ================================================================ 5. skylight over the high part: white coffer grid
    ring_w = E
    ub('A_roofring_W', M['ceiling'], u0 - ring_w, u0, sky - SLAB, sky, v0 - ring_w, v1 + ring_w)
    ub('A_roofring_S', M['ceiling'], u0, uc, sky - SLAB, sky, v0 - ring_w, v0)
    ub('A_roofring_N', M['ceiling'], u0, uc, sky - SLAB, sky, v1, v1 + ring_w)
    for nm, a0, a1, b0, b1 in (('W', u0, u0 + 0.45, v0, v1), ('E', uc - 0.45, uc, v0, v1),
                               ('S', u0, uc, v0, v0 + 0.45), ('N', u0, uc, v1 - 0.45, v1)):
        ub(f'A_edgebeam_{nm}', M['trim_white'], a0, a1, sky - 0.75, sky, b0, b1)
    gu0, gu1, gv0, gv1 = u0 + 0.45, uc - 0.45, v0 + 0.45, v1 - 0.45
    ub('A_sky_glass', M['glass'], gu0, gu1, sky - 0.03, sky - 0.01, gv0, gv1)
    ub('A_sky_daylight', M['light'], gu0, gu1, sky + 0.02, sky + 0.04, gv0, gv1)
    nu = max(1, round((gu1 - gu0) / SKY_GRID)); nv = max(1, round((gv1 - gv0) / SKY_GRID))
    for i in range(1, nu):
        uu = gu0 + (gu1 - gu0) * i / nu
        ub(f'A_sky_ru_{i}', M['trim_white'], uu - 0.06, uu + 0.06, sky - 0.45, sky, gv0, gv1)
    for j in range(1, nv):
        vv = gv0 + (gv1 - gv0) * j / nv
        ub(f'A_sky_rv_{j}', M['trim_white'], gu0, gu1, sky - 0.45, sky, vv - 0.06, vv + 0.06)

    # ================================================================ 6. white columns
    k = 0
    for (cu, cv, base, top) in cols:
        ub(f'A_col_{k}', M['trim_white'], cu - h, cu + h, base, top, cv - h, cv + h)
        if base == L1:
            ub(f'COL_A_col_{k}', None, cu - h, cu + h, base, base + 3.0, cv - h, cv + h)
            in_plate = cu - h < u0 or cv - h < v0 or cv + h > v1 or cu + h > u1
            if in_plate:
                ub(f'COL_A_col_{k}_f1', None, cu - h, cu + h, F1, F1 + 3.0, cv - h, cv + h)
        for y in (F1, f2, f3):
            ry = y - FASCIA - 0.12
            if base + 0.5 < ry < top:
                ub(f'A_col_{k}_red{int(y)}', M['neu_red'], cu - h - 0.012, cu + h + 0.012, ry, ry + 0.06, cv - h - 0.012, cv + h + 0.012)
        k += 1

    # ================================================================ 7. elevator tower above the circulation shaft (f2 up)
    eu0, eu1, ev0, ev1 = G.PLAN['elevators'][0]['rect']
    yb, etop = f2, f3 + 3.0
    for nm, a0, a1, b0, b1 in (('S', eu0, eu1, ev0, ev0 + 0.02), ('N', eu0, eu1, ev1 - 0.02, ev1),
                               ('W', eu0, eu0 + 0.02, ev0, ev1), ('E', eu1 - 0.02, eu1, ev0, ev1)):
        ub(f'A_elev_glass_{nm}', M['glass'], a0, a1, yb, etop, b0, b1)
    m = 0.1
    for i, (cu, cv) in enumerate(((eu0, ev0), (eu1, ev0), (eu0, ev1), (eu1, ev1),
                                  ((eu0 + eu1) / 2, ev0), ((eu0 + eu1) / 2, ev1), (eu0, (ev0 + ev1) / 2), (eu1, (ev0 + ev1) / 2))):
        ub(f'A_elev_mull_{i}', M['trim_white'], cu - m / 2, cu + m / 2, yb, etop, cv - m / 2, cv + m / 2)
    yy, j = yb + 2.0, 0
    while yy < etop - 0.5:
        for nm, a0, a1, b0, b1 in (('S', eu0, eu1, ev0 - 0.04, ev0 + 0.04), ('N', eu0, eu1, ev1 - 0.04, ev1 + 0.04),
                                   ('W', eu0 - 0.04, eu0 + 0.04, ev0, ev1), ('E', eu1 - 0.04, eu1 + 0.04, ev0, ev1)):
            ub(f'A_elev_tr_{j}{nm}', M['trim_white'], a0, a1, yy, yy + 0.08, b0, b1)
        yy += 2.0; j += 1
    ub('A_elev_cap', M['trim_white'], eu0 - 0.05, eu1 + 0.05, etop, etop + 0.35, ev0 - 0.05, ev1 + 0.05)

    # ================================================================ 8. hanging wire sculpture (curry-sabo), high part
    su = (u0 + uc) / 2
    sv = (v0 + v1) / 2 + 3.8
    sy, ry, ru, rv = 12.0, 1.4, 1.3, 2.4
    NSEG = 12
    for r_i, t in enumerate((-0.8, -0.4, 0.0, 0.4, 0.8)):
        f = math.sqrt(1 - t * t)
        y = sy + t * ry
        pts = [(su + ru * f * math.cos(2 * math.pi * i / NSEG), sv + rv * f * math.sin(2 * math.pi * i / NSEG)) for i in range(NSEG)]
        for i in range(NSEG):
            G.useg(f'A_sculpt_r{r_i}_{i}', M['steel'], pts[i], pts[(i + 1) % NSEG], 0.03, y, y + 0.03)
    for i, (du_, dv_) in enumerate(((0, rv * 0.6), (0, -rv * 0.6), (ru * 0.6, 0))):
        ub(f'A_sculpt_wire_{i}', M['steel'], su + du_ - 0.01, su + du_ + 0.01, sy + ry * 0.6, sky - 0.45, sv + dv_ - 0.01, sv + dv_ + 0.01)

    # ================================================================ 9. balustrade posts: linked duplicates (2 heights)
    meshes = {}
    def post_mesh(hh):
        if hh in meshes: return meshes[hh]
        me = bpy.data.meshes.new(f'A_post_{int(hh * 100)}'); bm = bmesh.new()
        hp = 0.02
        vs = [bm.verts.new((x, y, z)) for z in (0.0, hh) for (x, y) in ((-hp, -hp), (hp, -hp), (hp, hp), (-hp, hp))]
        for i in range(4):
            jj = (i + 1) % 4
            bm.faces.new((vs[i], vs[jj], vs[4 + jj], vs[4 + i]))
        bm.to_mesh(me); bm.free(); me.materials.append(M['steel'])
        meshes[hh] = me
        return me
    for i, (pu, pv, py, ph) in enumerate(posts):
        x, z = G.W(pu, pv)
        o = bpy.data.objects.new(f'A_post_{i}', post_mesh(round(ph - 0.05, 2))); bpy.context.collection.objects.link(o)
        o.location = (x, -z, py); o.rotation_euler = (0, 0, G.ROT)
