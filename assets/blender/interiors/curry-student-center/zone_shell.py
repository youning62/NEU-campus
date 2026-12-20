"""zone 'shell' (prefix G_), round r4.1: the main-block shell of the Curry Student Center.

r4.1 stacking (research/interiors/curry-student-center/stacking.md r4.1, plan.json v4 / r4.1): every street door lands on
L1 0.15 (user 1st floor = NEU Ground; the canopy's sunken steps are outside), except the NW court (inside landing 0.6 +
3 steps, circulation); F1 4.3 = user 2nd floor (NEU First), reached by the canopy U-stair (circulation) in u_stair_well.
Built here (everything read from plan.json through G; see zone-shell.md "r4.1 delta" / "r4 delta" and shell-notes.md):
  * L1 floor 0.15 over the main outline + canopy block, continuous under every stair and landing (r4.2); the only hole
    is the pit poly (quad). WALK_ rects <= 12 m.
  * F1 slab 3.9-4.3 (its underside is the L1 ceiling) over the outline minus the atrium rect, u_stair_well and
    f1_plate.curved_stair_top; carpet top + WALK_ at 4.3 over f1_plate.rects (0.3 short of the voids, except at the
    curved-stair / U-stair arrivals and the elevator bridge); closed (no WALK_) over the east wing.
  * Perimeter walls 0.3 inside the exterior outline from 0 to F1_ceiling 8.1: door gaps, ground-floor windows (1.0-3.3),
    First-floor windows (5.0-7.4) at the exterior's positions, NW-court slot, Gallery 360 opening u 7.4-9.8 y 4.3-7.0 in
    the north wall; the old west wall (u 0.3, v 10.9-40.7) is open at L1 and closed from 3.9 up.
  * F1 closures: east of the plate (u 29.3 / 29.08). Flat F1 ceiling 8.1 (U-stair well included), downlights on both
    ceilings.
  * L1 partitions of the east wing (corridor_e, Crossroads, Market, BOH, Starbucks/afterHOURS shop front + west door).
  * Red piers (QP columns_sq outside the atrium) L1 -> 3.9 and F1 -> 8.1.
  * Door landings + steps: r4.1 keeps only the NW court one, owned by circulation (zone-circulation.md r4.1 item 1);
    DOOR_STEPS = True builds it here instead (generic code from the r4 coordinator assignment; see shell-notes.md r4.1).
"""
import math

DOOR_STEPS = False  # r4.1: the only remaining door landing (NW court) is circulation's; True builds it here

SLAB_TOP = 0.1      # carpet / floor finish layer on top of the F1 slab
PT = 0.15           # partition thickness
RAIL_H = 1.07       # guard height
PIER = 0.85         # pier size
DOOR_H = 2.3        # interior door head above floor
WALK_MAX = 12.0     # max WALK_ rect side
F1_WIN = (5.0, 7.4)     # exterior First-floor punched windows (curry-student-center.js punched(..., 5.0, 7.4))
L1_WIN = (1.0, 3.3)     # exterior ground-floor windows
GAL_TOP = 7.0           # Gallery 360 opening head (stacking.md section 6, lane A #20)


def inset(poly, d):
    """Offset a CCW plan polygon inward by d (straight edges; parallel neighbours keep the start point)."""
    n = len(poly); lines = []
    for i in range(n):
        (u0, v0), (u1, v1) = poly[i], poly[(i + 1) % n]
        du, dv = u1 - u0, v1 - v0; L = math.hypot(du, dv)
        nu, nv = -dv / L, du / L
        lines.append(((u0 + nu * d, v0 + nv * d), (du, dv)))
    out = []
    for i in range(n):
        (p, a), (q, b) = lines[i - 1], lines[i]
        den = a[0] * b[1] - a[1] * b[0]
        if abs(den) < 1e-9: out.append(q); continue
        t = ((q[0] - p[0]) * b[1] - (q[1] - p[1]) * b[0]) / den
        out.append((p[0] + a[0] * t, p[1] + a[1] * t))
    return out


def build(bk, G, M):
    import bpy, bmesh
    P = G.PLAN; R = G.room
    D = P['shell']['inset']['d']; T = P['shell']['wall_t']
    L1, LAND, L1C, F1, F1C = G.Y('L1'), G.Y('landing'), G.Y('L1_ceiling'), G.Y('F1'), G.Y('F1_ceiling')
    before = set(bpy.data.objects.keys())
    cnt = {}

    def nm(tag):
        cnt[tag] = cnt.get(tag, 0) + 1
        return f'{tag}_{cnt[tag]}'

    # ------------------------------------------------------------------ outline: main block + canopy block (one space)
    main = [tuple(p) for p in P['shell']['main_outline']['poly']]
    can = [tuple(p) for p in P['shell']['canopy_block']['poly']]
    sh = [p for p in main if p in can]
    i0, i1 = main.index(sh[0]), main.index(sh[-1])
    comb = main[:i0 + 1] + [p for p in can if p not in main] + main[i1:]
    ins = inset(comb, D)
    N = len(ins)
    U_MAX = max(p[0] for p in comb)

    north = [(ins[i], ins[(i + 1) % N]) for i in range(N)
             if min(ins[i][1], ins[(i + 1) % N][1]) > 50 and abs(ins[i][0] - ins[(i + 1) % N][0]) > 0.5]
    def vtop(u):
        for (a, b) in north:
            lo, hi = sorted((a[0], b[0]))
            if lo - 1e-6 <= u <= hi + 1e-6:
                return a[1] + (u - a[0]) * (b[1] - a[1]) / (b[0] - a[0])
        return min(min(a[1], b[1]) for a, b in north)
    north_pts = sorted({p for e in north for p in e})
    GT = math.floor(min(p[1] for p in north_pts) * 100) / 100   # grid top (below every v_top)

    def in_rect(u, v, r, m=0.0):
        return r[0] - m <= u <= r[1] + m and r[2] - m <= v <= r[3] + m

    def cell_in(c, r):          # cell fully inside rect
        return c[0] >= r[0] - 1e-6 and c[1] <= r[1] + 1e-6 and c[2] >= r[2] - 1e-6 and c[3] <= r[3] + 1e-6

    def cmid(c):
        return ((c[0] + c[1]) / 2, (c[2] + c[3]) / 2)

    # ------------------------------------------------------------------ edge-aligned boxes
    def frame_of(a, b):
        du, dv = b[0] - a[0], b[1] - a[1]; L = math.hypot(du, dv)
        e = (du / L, dv / L); n = (-e[1], e[0])
        return e, n, L

    def put(name, mat, a, b, s0, s1, d0, d1, y0, y1):
        """box along a->b from s0..s1, d0..d1 to the LEFT (d > 0 = inward of a CCW outline), y0..y1"""
        if s1 - s0 < 1e-3 or d1 - d0 < 1e-4 or y1 - y0 < 1e-4: return None
        e, n, _ = frame_of(a, b)
        pa = (a[0] + e[0] * s0 + n[0] * d0, a[1] + e[1] * s0 + n[1] * d0)
        pb = (a[0] + e[0] * s1 + n[0] * d0, a[1] + e[1] * s1 + n[1] * d0)
        return G.useg(name, mat, pa, pb, d1 - d0, y0, y1, side=1)

    def proj(a, b, p):
        e, n, L = frame_of(a, b)
        dx, dy = p[0] - a[0], p[1] - a[1]
        return dx * e[0] + dy * e[1], dx * n[0] + dy * n[1], L

    def glazing(tag, a, b, s0, s1, yb, yt, dc, mull=1.6):
        put(nm(f'G_{tag}_glass'), M['glass'], a, b, s0, s1, dc - 0.01, dc + 0.01, yb, yt)
        f = 0.05; dd = 0.04
        put(nm(f'G_{tag}_fr'), M['dark_metal'], a, b, s0, s0 + f, dc - dd, dc + dd, yb, yt)
        put(nm(f'G_{tag}_fr'), M['dark_metal'], a, b, s1 - f, s1, dc - dd, dc + dd, yb, yt)
        put(nm(f'G_{tag}_fr'), M['dark_metal'], a, b, s0, s1, dc - dd, dc + dd, yt - f, yt)
        put(nm(f'G_{tag}_fr'), M['dark_metal'], a, b, s0, s1, dc - dd, dc + dd, yb, yb + f)
        k = max(1, math.ceil((s1 - s0) / mull))
        for j in range(1, k):
            s = s0 + (s1 - s0) * j / k
            put(nm(f'G_{tag}_mul'), M['dark_metal'], a, b, s - f / 2, s + f / 2, dc - dd, dc + dd, yb, yt)

    def door_frame(tag, a, b, s0, s1, y0, yt, d0, d1):
        f = 0.06
        put(nm(f'G_{tag}_jamb'), M['dark_metal'], a, b, s0, s0 + f, d0 - 0.01, d1 + 0.01, y0, yt)
        put(nm(f'G_{tag}_jamb'), M['dark_metal'], a, b, s1 - f, s1, d0 - 0.01, d1 + 0.01, y0, yt)
        put(nm(f'G_{tag}_head'), M['dark_metal'], a, b, s0, s1, d0 - 0.01, d1 + 0.01, yt - f, yt)

    def solid_ranges(y0, y1, holes):
        out, cur = [], y0
        for hb, ht in sorted(holes):
            hb, ht = max(hb, y0), min(ht, y1)
            if ht <= hb: continue
            if hb > cur + 1e-4: out.append((cur, hb))
            cur = max(cur, ht)
        if y1 > cur + 1e-4: out.append((cur, y1))
        return tuple((round(a, 4), round(b, 4)) for a, b in out)

    def wall(tag, a, b, d0, d1, y0, y1, mat, ops=(), col=True):
        """Wall along a->b (depth d0..d1 left of a->b), y0..y1, with openings ops = dicts(s0, s1, yb, yt[, walk]).
        Openings may overlap in s at different heights. COL_ follows the solid parts except across 'walk' openings
        (doors, passages), so windows never let the player through."""
        _, _, L = frame_of(a, b)
        ops = [dict(o, s0=max(0.0, o['s0']), s1=min(L, o['s1'])) for o in ops if o['s1'] > 0 and o['s0'] < L]
        cuts = sorted({0.0, L} | {o['s0'] for o in ops} | {o['s1'] for o in ops})
        vis, cols = [], []
        for c0, c1 in zip(cuts, cuts[1:]):
            if c1 - c0 < 1e-4: continue
            m = (c0 + c1) / 2
            here = [o for o in ops if o['s0'] <= m <= o['s1']]
            vis.append((c0, c1, solid_ranges(y0, y1, [(o['yb'], o['yt']) for o in here])))
            wk = [o for o in here if o.get('walk')]
            cols.append((c0, c1, solid_ranges(y0, y1, [(o['yb'] - 0.05, o['yt']) for o in wk])))
        def emit(runs, name, m_):
            merged = []
            for c0, c1, rg in runs:
                if merged and merged[-1][2] == rg and abs(merged[-1][1] - c0) < 1e-6: merged[-1][1] = c1
                else: merged.append([c0, c1, rg])
            for c0, c1, rg in merged:
                for (ya, yb_) in rg: put(nm(name), m_, a, b, c0, c1, d0, d1, ya, yb_)
        emit(vis, f'G_{tag}', mat)
        if col: emit(cols, f'COL_G_{tag}', None)

    def walk_rect(tag, u0, u1, v0, v1, top, th=0.1):
        """WALK_ rectangles, split into pieces <= WALK_MAX on both axes"""
        nu = max(1, math.ceil((u1 - u0) / WALK_MAX - 1e-6)); nv = max(1, math.ceil((v1 - v0) / WALK_MAX - 1e-6))
        for i in range(nu):
            for j in range(nv):
                e = 0.02    # small overlap: no seam exactly on shared edges
                G.ubox(nm(f'WALK_G_{tag}'), None, u0 + (u1 - u0) * i / nu - e, u0 + (u1 - u0) * (i + 1) / nu + e, top - th, top,
                       v0 + (v1 - v0) * j / nv - e, v0 + (v1 - v0) * (j + 1) / nv + e)

    # ------------------------------------------------------------------ plan records
    at = R('atrium')['rect']
    pit = G.rpoly(R('pit'))
    plate = R('f1_plate'); prects = plate['rects']; cst = plate['curved_stair_top']
    ehr = R('entry_hall')['rect']
    well = R('u_stair_well')['rect']                                # canopy U-stair well: open L1 -> F1 ceiling
    us2 = G.stair('u_stair_2')['rect']                              # flight 2 arrives at F1 on the well's north edge
    stairs_in = [s for s in P['stairs'] if G.pip(*cmid(s['rect']), ins)]
    landings = [(d, d['landing'], G.stair(d['steps'])) for d in P['doors'] if d.get('landing') and d.get('steps')]
    lands_in = [l for _, l, _ in landings if G.pip(*cmid(l), ins)]
    holes_l1 = [s['rect'] for s in stairs_in] + lands_in + [P['u_stair_landing']['rect']]
    br = R('elev_bridge_f1')['rect']
    keep = [[at[0] - 0.31, at[0] + 0.01, br[2], br[3]],                 # F1 WALK_ up to the elevator bridge
            [cst[0], cst[1], cst[3] - 0.01, cst[3] + 0.31],              # ... to the curved-stair arrival
            [us2[0], us2[1], us2[3] - 0.01, us2[3] + 0.31]]              # ... and to the U-stair (flight 2) arrival
    voids3 = [[r[0] - 0.3, r[1] + 0.3, r[2] - 0.3, r[3] + 0.3] for r in (at, cst, well)]
    _pe = G.edge('pit_wall_e')
    SB_W = min(_pe['a'], _pe['b'], key=lambda p: p[1])[0]           # Starbucks west wall continues the pit east wall (QP)
    PE_N = max(_pe['a'], _pe['b'], key=lambda p: p[1])              # pit east wall north end (29.08, 38.98)
    ce, sb, mkt, cr, bo = (R(x)['rect'] for x in ('corridor_e', 'starbucks_afterhours', 'market', 'crossroads', 'boh'))
    TILE_ROOMS = [R(x)['rect'] for x in ('foodcourt', 'market', 'crossroads', 'boh')]

    # ------------------------------------------------------------------ grid
    us, vs = set(), set()
    for p in ins: us.add(round(p[0], 3)); vs.add(round(p[1], 3))
    for p in pit: us.add(round(p[0], 3)); vs.add(round(p[1], 3))
    rects = holes_l1 + prects + keep + voids3 + [at, cst, well, ehr, ce, sb] + TILE_ROOMS
    for r in rects:
        us.update((round(r[0], 3), round(r[1], 3))); vs.update((round(r[2], 3), round(r[3], 3)))
    us.update((SB_W,)); vs.update((GT,))
    U = sorted(us)
    V = sorted(y for y in vs if y <= GT)

    def merge(keyf):
        """greedy rectangle merge of grid cells with equal key -> [(u0,u1,v0,v1,key)]"""
        nu, nv = len(U) - 1, len(V) - 1
        key = [[keyf((U[i], U[i + 1], V[j], V[j + 1])) if U[i + 1] - U[i] > 1e-6 and V[j + 1] - V[j] > 1e-6 else None
                for j in range(nv)] for i in range(nu)]
        used = [[False] * nv for _ in range(nu)]
        out = []
        for j in range(nv):
            for i in range(nu):
                k = key[i][j]
                if k is None or used[i][j]: continue
                i2 = i
                while i2 + 1 < nu and key[i2 + 1][j] == k and not used[i2 + 1][j]: i2 += 1
                j2 = j
                while j2 + 1 < nv and all(key[x][j2 + 1] == k and not used[x][j2 + 1] for x in range(i, i2 + 1)): j2 += 1
                for x in range(i, i2 + 1):
                    for y in range(j, j2 + 1): used[x][y] = True
                out.append((U[i], U[i2 + 1], V[j], V[j2 + 1], k))
        return out

    def top_wedge(name, mat, u0, u1, y0, y1):
        G.uprism(nm(name), mat, [(u0, GT), (u1, GT), (u1, vtop(u1)), (u0, vtop(u0))], y0, y1)

    # ------------------------------------------------------------------ 1. L1 floor 0.15 + WALK_
    def l1_key(c):
        u, v = cmid(c)
        if not G.pip(u, v, ins): return None
        # r4.2: no holes under stairs / landings (every stair starts at or above L1); only the pit is cut
        corners = [(c[0], c[2]), (c[1], c[2]), (c[0], c[3]), (c[1], c[3])]
        inpit = [G.pip(x, y, pit) for x, y in corners]
        if all(inpit) or G.pip(u, v, pit) and sum(inpit) >= 3: return None        # quad's pit floor
        top = L1 - 0.004 if any(inpit) or G.pip(u, v, pit) else L1                 # under quad's floor at its slanted edges
        if in_rect(u, v, ehr) or in_rect(u, v, well): mk = 'floor_tile'
        elif in_rect(u, v, ce): mk = 'carpet'
        elif u >= SB_W and v < sb[3]: mk = 'wood'
        elif u >= SB_W or any(in_rect(u, v, r) for r in TILE_ROOMS): mk = 'floor_tile'
        else: mk = 'carpet'
        return (mk, top)

    nwalk1 = 0
    for (u0, u1, v0, v1, (mk, top)) in merge(l1_key):
        G.ubox(nm('G_floor'), M[mk], u0, u1, 0.0, top, v0, v1)
        vt = v1
        if abs(v1 - GT) < 1e-6:
            top_wedge('G_floor_n', M[mk], u0, u1, 0.0, top)
            vt = vtop(max(u0, u1))
        walk_rect('l1', u0, u1, v0, vt, L1); nwalk1 += 1

    # ------------------------------------------------------------------ 2. F1 slab 3.9-4.3 (underside = L1 ceiling) + WALK_ 4.3
    def slab_key(c):
        u, v = cmid(c)
        if not G.pip(u, v, ins): return None
        if cell_in(c, at) or cell_in(c, cst) or cell_in(c, well): return None
        return 'plate' if any(cell_in(c, r) for r in prects) else 'closed'

    for (u0, u1, v0, v1, k) in merge(slab_key):
        fm = M['carpet' if k == 'plate' else 'floor_dark']
        G.ubox(nm('G_slab'), M['ceiling'], u0, u1, L1C, F1 - SLAB_TOP, v0, v1)
        G.ubox(nm('G_f1floor'), fm, u0, u1, F1 - SLAB_TOP, F1, v0, v1)
        if abs(v1 - GT) < 1e-6:
            top_wedge('G_slab_n', M['ceiling'], u0, u1, L1C, F1 - SLAB_TOP)
            top_wedge('G_f1floor_n', fm, u0, u1, F1 - SLAB_TOP, F1)

    def walk_key(c):
        u, v = cmid(c)
        if not G.pip(u, v, ins): return None
        if not any(cell_in(c, r) for r in prects): return None
        if any(cell_in(c, r) for r in voids3) and not any(cell_in(c, r) for r in keep): return None
        return 'w'
    for (u0, u1, v0, v1, _) in merge(walk_key):
        walk_rect('f1', u0, u1, v0, vtop(max(u0, u1)) if abs(v1 - GT) < 1e-6 else v1, F1)

    # ------------------------------------------------------------------ 3. F1 ceiling 8.1 (over the U-stair well too)
    def ceil_key(c):
        u, v = cmid(c)
        if not G.pip(u, v, ins) or cell_in(c, at): return None
        return 'c'
    for (u0, u1, v0, v1, _) in merge(ceil_key):
        G.ubox(nm('G_ceiling'), M['ceiling'], u0, u1, F1C, F1C + 0.05, v0, v1)
        if abs(v1 - GT) < 1e-6: top_wedge('G_ceiling_n', M['ceiling'], u0, u1, F1C, F1C + 0.05)

    # ------------------------------------------------------------------ 4. perimeter walls (doors, windows, Gallery 360)
    doors = [G.door(x) for x in ('south', 'southwest', 'nw_court', 'nw_canopy')]
    west = G.edge('west_edge')
    w_open = sorted((west['a'][1], west['b'][1]))                   # u 0.3, v 10.9..40.7: open at L1
    Lx = math.hypot(comb[1][0] - comb[0][0], comb[1][1] - comb[0][1])
    S_L1 = [Lx / 2 + (k - 8.5) * 2.6 + 1.3 for k in range(0, 18, 2) if k != 8]   # exterior iS ground-floor windows (1.8 m)
    S_F1 = [Lx / 2 + (k - 8.5) * 2.6 for k in range(18)]                          # exterior iS First-floor windows (1.0 m)
    E_L1 = [6.4, 11.6, 16.8, 22.0]                                                # exterior iE ground-floor windows (1.8 m)
    E_F1 = [s for s in (2.5 + k * 2.6 for k in range(12)) if s <= 32.5]           # exterior iE First-floor windows (1.0 m)
    SW_F1 = [2.0]                                                                  # exterior iSW First-floor window (v)
    d0w, d1w = -0.22, 0.0     # r4.2: wall body 0.08..0.30 inside the outline, FACE on the plan inset 0.30 (all perimeter walls)
    court_u = G.door('nw_court')['inner_u']

    def door_pt(dd):
        nu, nv = dd['n']; pts = []
        for u0 in {dd['u'], dd.get('inner_u', dd['u'])}:
            pts.append((u0 - nu * D, dd['v'] - nv * D))
        return pts

    for i in range(N):
        a, b = ins[i], ins[(i + 1) % N]
        ca, cbb = comb[i], comb[(i + 1) % N]
        ops, wins = [], []
        for dd in doors:
            for p in door_pt(dd):
                s, off, L = proj(a, b, p)
                if abs(off) < 0.6 and 0 < s < L:
                    w = dd['w'] + 0.4
                    ops.append({'s0': s - w / 2, 's1': s + w / 2, 'yb': -1, 'yt': dd['y'] + dd['h'] + 0.2, 'walk': True}); break
        if ca[1] == 0 and cbb[1] == 0:                                   # south facade
            wins += [((c, a[1]), 1.8) + L1_WIN for c in S_L1] + [((c, a[1]), 1.0) + F1_WIN for c in S_F1]
        elif ca[0] == U_MAX and cbb[0] == U_MAX:                         # east facade
            wins += [((a[0], c), 1.8) + L1_WIN for c in E_L1] + [((a[0], c), 1.0) + F1_WIN for c in E_F1]
        elif ca[0] == 0 and cbb[0] == 0:                                 # SW stub + old west wall line
            wins += [((a[0], c), 1.0) + F1_WIN for c in SW_F1]
        for (p, w, yb, yt) in wins:
            s, _, L = proj(a, b, p)
            ops.append({'s0': s - w / 2, 's1': s + w / 2, 'yb': yb, 'yt': yt, 'win': True})
        if ca[0] == cbb[0] and abs(ca[0] - court_u) < 1e-6:            # NW court back wall: exterior glazed slot 44.9..45.8
            s0, _, _ = proj(a, b, (a[0], 45.8)); s1, _, _ = proj(a, b, (a[0], 44.9))
            for yb, yt in ((L1 + 0.05, L1C - 0.25), (F1 + 0.05, 5.6)):
                ops.append({'s0': min(s0, s1), 's1': max(s0, s1), 'yb': yb, 'yt': yt, 'win': True})
        if min(a[1], b[1]) > 50:                                         # north party wall: Gallery 360 opening (elllink)
            g = R('ell_link')['rect']
            s0, _, _ = proj(a, b, (g[0], a[1])); s1, _, _ = proj(a, b, (g[1], a[1]))
            if max(s0, s1) > 0 and min(s0, s1) < math.hypot(b[0] - a[0], b[1] - a[1]):
                ops.append({'s0': min(s0, s1), 's1': max(s0, s1), 'yb': F1, 'yt': GAL_TOP, 'walk': True, 'gal': True})
        # (the exterior steel service door on u 2.3 at v 47.3 now opens under the U-stair mid landing 2.225: no interior
        #  leaf, reported to the lead in shell-notes.md r4.1)
        if ca[0] == 0 and cbb[0] == 0:
            # old west wall line: closed v 0.3..10.9 (SW stub), open at L1 v 10.9..40.7 (WA middle tier, addition's rail)
            _, _, L = frame_of(a, b)
            sA, _, _ = proj(a, b, (a[0], w_open[1])); sB, _, _ = proj(a, b, (a[0], w_open[0]))
            sA, sB = sorted((max(0.0, sA), min(L, sB)))
            ops.append({'s0': sA, 's1': sB, 'yb': -1, 'yt': L1C, 'walk': True})
        wall(f'wall{i}', a, b, d0w, d1w, 0.0, F1C, M['wall_paint'], ops)
        for o in ops:
            if not o.get('win') and not o.get('gal'): continue
            s0, s1, yb, yt = o['s0'], o['s1'], o['yb'], o['yt']
            rd0 = -0.11 if o.get('win') else d0w                           # reveal liners from 0.19 inside the outline
            put(nm('G_reveal'), M['wall_paint'], a, b, s0, s0 + 0.03, rd0, d1w, yb, yt)
            put(nm('G_reveal'), M['wall_paint'], a, b, s1 - 0.03, s1, rd0, d1w, yb, yt)
            put(nm('G_reveal'), M['wall_paint'], a, b, s0, s1, rd0, d1w, yt - 0.03, yt)
            if o.get('win'):
                put(nm('G_sill'), M['counter_top'], a, b, s0 - 0.06, s1 + 0.06, rd0, d1w + 0.08, yb - 0.04, yb)

    # ------------------------------------------------------------------ 5. F1 closures (closed areas, guard)
    def nface(u): return vtop(u)          # r4.2: wall faces on the inset line
    S_FACE = D
    lb = R('lobby_s')['rect']; ln = R('lounge_n')['rect']
    # east of the F1 plate: closed (CIE 144 / LGBTQA 101 NOT FOUND)
    wall('f1_e_s', (lb[1], S_FACE), (lb[1], lb[3]), -PT / 2, PT / 2, F1, F1C, M['wall_paint'])
    wall('f1_e_n', (ln[1], at[3]), (ln[1], nface(ln[1])), -PT / 2, PT / 2, F1, F1C, M['wall_paint'])

    # ------------------------------------------------------------------ 6. L1 partitions (east wing)
    E_FACE = U_MAX - D
    partition_lines = []

    def part(tag, a, b, ops=(), y0=L1, y1=L1C, mat=None, col=True):
        partition_lines.append((a, b))
        wall(tag, a, b, -PT / 2, PT / 2, y0, y1, mat or M['wall_paint'], ops, col)

    def sign(tag, text, p, facing, y, size=0.22, wlen=None):
        fu, fv = facing
        w = wlen or (0.62 * size * len(text) + 0.3)
        tu, tv = -fv, fu
        a = (p[0] - tu * w / 2, p[1] - tv * w / 2); b = (p[0] + tu * w / 2, p[1] + tv * w / 2)
        G.useg(nm(f'G_{tag}_plate'), M['sign_bg'], a, b, 0.03, y - 0.08, y + size + 0.1, side=-1)
        o = G.utext(nm(f'G_{tag}_txt'), M['sign_text'], text, p[0] + fu * 0.035, p[1] + fv * 0.035, y, facing, size, depth=0.02)
        md = o.modifiers.new('dec', 'DECIMATE'); md.ratio = 0.22
        bpy.context.view_layer.objects.active = o
        bpy.ops.object.modifier_apply(modifier=md.name)

    cx0 = PE_N[0]                                                          # corridor walls start at the pit east wall line
    part('cor_s', (cx0, ce[2]), (ce[1] + PT / 2, ce[2]))
    part('kitchen_n', (cx0, PE_N[1]), (cx0, ce[2] + PT / 2))               # closes the kitchen strip behind the pit wall
    xo0, xo1 = (cr[0] + cr[1]) / 2 - 1.5, (cr[0] + cr[1]) / 2 + 1.5        # 3 m opening into Crossroads (r1 accepted)
    # L1 pocket wall between the area under the lounge and Crossroads: QP (L1 plan) line, lead review r4.1 fix 1 (read on
    # overlay-shell-r4-y5.5: u 26.6 from the corridor north wall to v 54.5, then diagonal to u 28.6 at the party wall)
    PK = [(26.6, ce[3]), (26.6, 54.5), (28.6, nface(28.6))]
    a, b = (PK[0][0], ce[3]), (ce[1] + PT / 2, ce[3])
    part('cor_n', a, b, [{'s0': xo0 - a[0], 's1': xo1 - a[0], 'yb': -1, 'yt': L1 + 2.7, 'walk': True}])
    door_frame('cor_n_door', a, b, xo0 - a[0], xo1 - a[0], L1, L1 + 2.7, -PT / 2, PT / 2)
    a, b = (ce[1], ce[2]), (ce[1], ce[3])
    h = ce[3] - ce[2]; dops = []
    for f in (0.30, 0.75):                                                 # QP door swings at ~30 % and ~75 %
        c = h * f
        dops.append({'s0': c - 0.95, 's1': c + 0.95, 'yb': -1, 'yt': L1 + DOOR_H, 'walk': True})
    part('cor_e', a, b, dops)
    for o in dops:
        door_frame('cor_e_door', a, b, o['s0'], o['s1'], L1, L1 + DOOR_H, -PT / 2, PT / 2)
        put(nm('G_cor_e_transom'), M['glass'], a, b, o['s0'] + 0.06, o['s1'] - 0.06, -0.01, 0.01, L1 + DOOR_H, L1 + DOOR_H + 0.5)
        for s, sg in ((o['s0'] + 0.06, -1), (o['s1'] - 0.06, 1)):
            p = (a[0], a[1] + s); q = (p[0] + 0.9, p[1])
            G.useg(nm('G_cor_e_leaf'), M['glass'], p, q, 0.03, L1 + 0.05, L1 + DOOR_H - 0.05, side=sg)
            G.useg(nm('G_cor_e_leaf_fr'), M['dark_metal'], p, q, 0.05, L1 + DOOR_H - 0.12, L1 + DOOR_H - 0.05, side=sg)
            G.useg(nm('G_cor_e_leaf_fr'), M['dark_metal'], p, q, 0.05, L1 + 0.05, L1 + 0.2, side=sg)
    sign('fc', 'Food Court', (ce[1] - PT / 2, ce[2] + h * 0.525), (-1, 0), L1 + 2.6, size=0.22)
    part('pocket_w', (PK[1][0], PK[1][1]), (PK[0][0], PK[0][1] + PT / 2))     # closed pocket between the lounge and Crossroads
    part('pocket_w2', PK[2], PK[1])
    part('xr_w', (cr[0], ce[3] + PT / 2), (cr[0], nface(cr[0])))
    part('xr_e', (cr[1], mkt[3] - PT / 2), (cr[1], nface(cr[1])))
    part('mkt_s', (ce[1] - PT / 2, mkt[2]), (mkt[1], mkt[2]))
    part('mkt_n', (mkt[0], mkt[3]), (mkt[1], mkt[3]))
    part('boh_w', (bo[0], mkt[2] - PT / 2), (bo[0], nface(bo[0])))
    bx1 = min(bo[1], max(p[0] for p in ins if p[1] > 50))
    a, b = (bo[0], bo[2]), (bx1, bo[2])
    part('boh_s', a, b)
    ds = (bx1 - bo[0]) / 2
    put(nm('G_boh_door_fr'), M['dark_metal'], a, b, ds - 0.55, ds + 0.55, -PT / 2 - 0.02, PT / 2 + 0.02, L1, L1 + 2.25)
    put(nm('G_boh_door'), M['wood'], a, b, ds - 0.47, ds + 0.47, -PT / 2 - 0.03, PT / 2 + 0.03, L1, L1 + 2.17)
    sign('staff', 'Staff Only', (bo[0] + ds, bo[2] - PT / 2 - 0.03), (0, -1), L1 + 2.35, size=0.14)
    # Starbucks / afterHOURS: glazed shop front on its north side (opening u sb.u0+0.4..+3.4), west partition with door
    so0, so1 = sb[0] + 0.4, sb[0] + 3.4
    a, b = (SB_W, sb[3]), (E_FACE, sb[3])
    gh = L1 + 2.6
    gl_ops = [{'s0': so0 - a[0], 's1': so1 - a[0], 'yb': -1, 'yt': gh, 'walk': True}]
    for g0, g1 in ((sb[0], so0), (so1, E_FACE - 0.3)):
        gl_ops.append({'s0': g0 - a[0], 's1': g1 - a[0], 'yb': L1 + 1.0, 'yt': gh, 'glass': True})
    part('sb_n', a, b, gl_ops)
    for o in gl_ops:
        if o.get('glass'): glazing('sb_n', a, b, o['s0'], o['s1'], o['yb'], o['yt'], 0.0)
        else: door_frame('sb_n_door', a, b, o['s0'], o['s1'], L1, o['yt'], -PT / 2, PT / 2)
    a, b = (SB_W, S_FACE), (SB_W, sb[3] - PT / 2)
    w_ops = [{'s0': 0.15, 's1': 1.3, 'yb': L1 + 0.1, 'yt': gh, 'glass': True},
             {'s0': 1.3, 's1': 3.1, 'yb': -1, 'yt': L1 + DOOR_H, 'walk': True},    # afterHOURS west door v 1.8..3.6
             {'s0': 3.1, 's1': 4.1, 'yb': L1 + 0.1, 'yt': gh, 'glass': True}]
    part('sb_w', a, b, w_ops)
    for o in w_ops:
        if o.get('glass'): glazing('sb_w', a, b, o['s0'], o['s1'], o['yb'], o['yt'], 0.0)
        else: door_frame('sb_w_door', a, b, o['s0'], o['s1'], L1, o['yt'], -PT / 2, PT / 2)

    # ------------------------------------------------------------------ 7. door landings 0.75 + 4 steps down to L1
    if DOOR_STEPS:
        for dd, lr, st in landings:
            sid = st['id']
            ru, rv = st['rise_dir']; n = st['risers']
            ya, yb_ = G.Y(st['y0']), G.Y(st['y1'])
            hh = (yb_ - ya) / n
            G.ubox(f'G_land_{dd["id"]}', M['floor_tile'], lr[0], lr[1], 0.0, yb_, lr[2], lr[3])
            G.ubox(f'WALK_G_land_{dd["id"]}', None, lr[0], lr[1], yb_ - 0.1, yb_, lr[2], lr[3])
            u0, u1, v0, v1 = st['rect']
            run = (u1 - u0) if rv == 0 else (v1 - v0); g = run / n
            for k in range(n):                     # tread k from the foot; top = y0 + (k+1) h (top tread flush with the landing)
                a0, a1 = k * g, (k + 1) * g
                if ru > 0: r = [u0 + a0, u0 + a1, v0, v1]
                elif ru < 0: r = [u1 - a1, u1 - a0, v0, v1]
                elif rv > 0: r = [u0, u1, v0 + a0, v0 + a1]
                else: r = [u0, u1, v1 - a1, v1 - a0]
                top = ya + (k + 1) * hh
                G.ubox(nm('G_step'), M['floor_tile'], r[0], r[1], 0.0, top, r[2], r[3])
                # dark nosing strip on the tread's foot-side edge
                if ru > 0: nr = [r[0], r[0] + 0.04, r[2], r[3]]
                elif ru < 0: nr = [r[1] - 0.04, r[1], r[2], r[3]]
                elif rv > 0: nr = [r[0], r[1], r[2], r[2] + 0.04]
                else: nr = [r[0], r[1], r[3] - 0.04, r[3]]
                G.ubox(nm('G_step_nose'), M['dark_metal'], nr[0], nr[1], top - 0.03, top + 0.003, nr[2], nr[3])
            G.ubox_dir(f'STAIR_G_{sid}', None, u0, u1, ya, yb_, v0, v1, rise=st['rise_dir'])
            # guards on both open sides of landing + flight (glass from L1 to landing + 1.07, steel top rail, posts)
            nu_, nv_ = dd['n']                     # outward normal of the door; walk axis = -n
            if nu_:
                lo, hi = (lr[0], u1) if nu_ < 0 else (u0, lr[1])
                sides = [((lo, lr[2]), (hi, lr[2]), -1), ((lo, lr[3]), (hi, lr[3]), 1)]
            else:
                lo, hi = (lr[2], v1) if nv_ < 0 else (v0, lr[3])
                sides = [((lr[0], lo), (lr[0], hi), 1), ((lr[1], lo), (lr[1], hi), -1)]
            for a, b, sd in sides:                 # side=sd puts the box OUTSIDE the landing/flight rect
                gt = yb_ + RAIL_H
                G.useg(nm('G_land_glass'), M['glass'], a, b, 0.02, ya, gt - 0.05, side=sd)
                G.useg(nm('G_land_rail'), M['steel'], a, b, 0.05, gt - 0.05, gt, side=sd)
                for p in (a, b):
                    e = (b[0] - a[0], b[1] - a[1]); L = math.hypot(*e); e = (e[0] / L, e[1] / L)
                    q = (p[0] + e[0] * 0.05, p[1] + e[1] * 0.05) if p == a else (p[0] - e[0] * 0.05, p[1] - e[1] * 0.05)
                    G.useg(nm('G_land_post'), M['steel'], *((p, q) if p == a else (q, p)), 0.05, ya, gt, side=sd)
                G.useg(nm('COL_G_land'), None, a, b, 0.08, ya, gt + 0.6, side=sd)

    # (r1-r4 canopy vestibule screen at u 4.9 removed in r4.1: it stood in the U-stair well / flight 2; no source for it
    #  inside the new hall layout)

    # ------------------------------------------------------------------ 8. piers (red cladding outside the atrium), per level
    atx = [at[0] - 1.0, at[1] + 1.0, at[2] - 1.0, at[3] + 1.0]
    hp = PIER / 2
    blockers = holes_l1
    def overlaps(pu, pv, r): return not (pu + hp <= r[0] or pu - hp >= r[1] or pv + hp <= r[2] or pv - hp >= r[3])
    piers_l1, piers_f1, skipped = [], [], []
    for (pu, pv) in G.F('columns_sq'):
        if in_rect(pu, pv, atx) or not G.pip(pu, pv, ins): continue
        if any(overlaps(pu, pv, r) for r in blockers): skipped.append(('L1', pu, pv))
        else: piers_l1.append((pu, pv))
        if any(in_rect(pu, pv, r) for r in prects) and not overlaps(pu, pv, cst) and not overlaps(pu, pv, well):
            piers_f1.append((pu, pv))
    def pier(k, pu, pv, y0, y1, tag):
        H3 = (y1 - y0) / 3
        G.ubox(f'G_pier{tag}_{k}', M['neu_red'], pu - hp, pu + hp, y0, y1, pv - hp, pv + hp)
        for j in (1, 2):
            y = y0 + H3 * j
            G.ubox(f'G_pier{tag}_{k}_band{j}', M['trim_white'], pu - hp - 0.008, pu + hp + 0.008, y - 0.012, y + 0.012,
                   pv - hp - 0.008, pv + hp + 0.008)
        for su_ in (-1, 1):
            for sv_ in (-1, 1):
                cu, cvv = pu + su_ * hp, pv + sv_ * hp
                G.ubox(f'G_pier{tag}_{k}_edge{su_}{sv_}', M['trim_white'], cu - 0.012, cu + 0.012, y0, y1, cvv - 0.012, cvv + 0.012)
        G.ubox(f'COL_G_pier{tag}_{k}', None, pu - hp, pu + hp, y0, y1, pv - hp, pv + hp)
    for k, (pu, pv) in enumerate(piers_l1): pier(k, pu, pv, L1, L1C, 'L1')
    for k, (pu, pv) in enumerate(piers_f1): pier(k, pu, pv, F1, F1C, 'F1')

    # ------------------------------------------------------------------ 9. downlights (L1 ceiling 3.9, F1 ceiling 8.1), slot diffusers
    def seg_dist(p, a, b):
        ax, ay = b[0] - a[0], b[1] - a[1]; L2 = ax * ax + ay * ay
        t_ = max(0.0, min(1.0, ((p[0] - a[0]) * ax + (p[1] - a[1]) * ay) / L2))
        return math.hypot(p[0] - a[0] - ax * t_, p[1] - a[1] - ay * t_)
    edges_in = [(ins[i], ins[(i + 1) % N]) for i in range(N)]
    closed_l1 = [[cr[1], bo[0], mkt[3], 60.0], [bo[0], 60.0, bo[2], 60.0], [PK[0][0], cr[0], ce[3], 60.0]]
    def ok_pt(u, v, piers):
        p = (u, v)
        return (G.pip(u, v, ins) and all(seg_dist(p, a, b) > 0.7 for a, b in edges_in)
                and all(max(abs(u - pu), abs(v - pv)) > 0.8 for pu, pv in piers))
    l1_lights, f1_lights = [], []
    u = 1.8
    while u < U_MAX:
        v = 1.8
        while v < 58:
            if ok_pt(u, v, piers_l1 + piers_f1):
                if (not in_rect(u, v, at, 0.6) and not in_rect(u, v, well, 0.3) and not in_rect(u, v, cst, 0.3)
                        and not any(in_rect(u, v, r) for r in closed_l1)
                        and all(seg_dist((u, v), a, b) > 0.4 for a, b in partition_lines)):
                    l1_lights.append((u, v))
                if (not in_rect(u, v, at, 0.6) and not in_rect(u, v, cst, 0.3)
                        and (in_rect(u, v, well) or any(in_rect(u, v, r) for r in prects))):
                    f1_lights.append((u, v))
            v += 3.0
        u += 3.0
    def discs(name, pts, y):
        me = bpy.data.meshes.new(name); ob = bpy.data.objects.new(name, me)
        bpy.context.collection.objects.link(ob)
        bm = bmesh.new(); r = 0.15
        for (lu, lv) in pts:
            x, z = G.W(lu, lv)
            vs_ = [bm.verts.new((x + r * math.cos(2 * math.pi * j / 8), -(z + r * math.sin(2 * math.pi * j / 8)), y)) for j in range(8)]
            f = bm.faces.new(vs_); f.normal_update()
            if f.normal.z > 0: f.normal_flip()
        bm.to_mesh(me); bm.free(); me.materials.append(M['light'])
    discs('G_downlights_l1', l1_lights, L1C - 0.004)
    discs('G_downlights_f1', f1_lights, F1C - 0.004)
    # linear slot diffusers along the F1 west strip (between the pier rows; photo West_Addition_Curry style)
    q = R('quad')['rect']
    col_us = sorted({round(pu) for pu, pv in piers_f1 if pu < q[1]})
    lines_u = [(col_us[j] + col_us[j + 1]) / 2 for j in range(len(col_us) - 1)] if len(col_us) > 1 else [(q[0] + q[1]) / 2]
    for k, lu in enumerate(lines_u):
        for off in (-0.05, 0.05):
            G.ubox(f'G_diffuser_{k}_{off > 0:d}', M['dark_metal'], lu + off - 0.018, lu + off + 0.018, F1C - 0.006, F1C,
                   q[2] + D + 0.6, q[3] - 0.6)

    # ------------------------------------------------------------------ merge visible objects per material (few big objects)
    mine = [o for o in bpy.data.objects if o.name not in before and o.type == 'MESH']
    vis = [o for o in mine if not o.name.startswith(('COL_', 'WALK_', 'STAIR_'))]
    groups = {}
    for o in vis:
        m = o.data.materials[0] if o.data.materials else None
        groups.setdefault(m.name if m else 'none', []).append(o)
    bpy.ops.object.select_all(action='DESELECT')
    for key, objs in groups.items():
        if len(objs) > 1:
            for o in objs: o.select_set(True)
            bpy.context.view_layer.objects.active = objs[0]
            bpy.ops.object.join()
            bpy.ops.object.select_all(action='DESELECT')
        o = objs[0]
        o.name = 'G_' + key.replace('csc_', '')
    tris = sum(sum(len(p.vertices) - 2 for p in o.data.polygons) for o in bpy.data.objects
               if o.name.startswith('G_') and o.type == 'MESH')
    nh = {p: sum(1 for o in bpy.data.objects if o.name not in before and o.name.startswith(p)) for p in ('COL_', 'WALK_', 'STAIR_')}
    print(f'[shell r4.2] visible tris {tris}, objects {len(groups)}, helpers {nh}, piers L1 {len(piers_l1)} F1 {len(piers_f1)}, '
          f'lights L1 {len(l1_lights)} F1 {len(f1_lights)}, skipped piers {skipped}')
