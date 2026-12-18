"""zone 'shell' (prefix G_): main-block shell of the Curry Student Center entrance level.

Floors (upper level 1.05 with holes for the atrium / stairs / entry hall / door landings), the canopy entry hall at the
sill (one space with the canopy vestibule since lane A removed the u = 4.8 / v = 49 colliders), perimeter walls 0.3 inside
the exterior outline with door gaps and the exterior's window openings (reveals + sill boards), the open west edge
(step face + glass rail onto the West Addition middle tier), partitions (corridor_e, Starbucks/afterHOURS shop front,
Market, back of house, Crossroads), flat ceilings 4.2 with downlights + slot diffusers, red clad piers.
Everything is read from plan.json via G (see research/interiors/curry-student-center/zone-shell.md and shell-notes.md).
"""
import math

# small local constants (metres)
SLAB = 0.1          # floor slab thickness (top layer carries the room material, the rest below is a painted plinth)
PT = 0.15           # partition thickness
RAIL_H = 1.07       # glass rail height
PIER = 0.85         # pier size
DOOR_H = 2.3        # interior door head above floor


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
    FL, SILL, COURT, CL, WAM = G.Y('upper'), G.Y('sill'), G.Y('court'), G.Y('ceiling'), G.Y('wa_mid')
    before = set(bpy.data.objects.keys())
    cnt = {}

    def nm(tag):
        cnt[tag] = cnt.get(tag, 0) + 1
        return f'{tag}_{cnt[tag]}'

    # ------------------------------------------------------------------ outline: main block + canopy block (one space)
    main = [tuple(p) for p in P['shell']['main_outline']['poly']]
    can = [tuple(p) for p in P['shell']['canopy_block']['poly']]
    sh = [p for p in main if p in can]                       # shared run in main order
    i0, i1 = main.index(sh[0]), main.index(sh[-1])
    comb = main[:i0 + 1] + [p for p in can if p not in main] + main[i1:]
    ins = inset(comb, D)
    N = len(ins)
    U_MAX = max(p[0] for p in comb)

    # north chain of the inset outline (slightly skewed party wall): v_top(u)
    north = [(ins[i], ins[(i + 1) % N]) for i in range(N)
             if min(ins[i][1], ins[(i + 1) % N][1]) > 50 and abs(ins[i][0] - ins[(i + 1) % N][0]) > 0.5]
    def vtop(u):
        for (a, b) in north:
            lo, hi = sorted((a[0], b[0]))
            if lo - 1e-6 <= u <= hi + 1e-6:
                return a[1] + (u - a[0]) * (b[1] - a[1]) / (b[0] - a[0])
        return min(min(a[1], b[1]) for a, b in north)
    north_pts = sorted({p for e in north for p in e})        # kink vertices
    GT = math.floor(min(p[1] for p in north_pts) * 100) / 100   # grid top (below every v_top)

    def in_rect(u, v, r, m=0.0):
        return r[0] - m <= u <= r[1] + m and r[2] - m <= v <= r[3] + m

    # ------------------------------------------------------------------ edge-aligned boxes
    def frame_of(a, b):
        du, dv = b[0] - a[0], b[1] - a[1]; L = math.hypot(du, dv)
        e = (du / L, dv / L); n = (-e[1], e[0])
        return e, n, L

    def put(name, mat, a, b, s0, s1, d0, d1, y0, y1):
        """box along a->b from s0..s1, d0..d1 to the LEFT (d > 0 = left/inward of a CCW outline), y0..y1"""
        if s1 - s0 < 1e-3 or d1 - d0 < 1e-4 or y1 - y0 < 1e-4: return None
        e, n, _ = frame_of(a, b)
        pa = (a[0] + e[0] * s0 + n[0] * d0, a[1] + e[1] * s0 + n[1] * d0)
        pb = (a[0] + e[0] * s1 + n[0] * d0, a[1] + e[1] * s1 + n[1] * d0)
        return G.useg(name, mat, pa, pb, d1 - d0, y0, y1, side=1)

    def proj(a, b, p):
        e, n, L = frame_of(a, b)
        dx, dy = p[0] - a[0], p[1] - a[1]
        return dx * e[0] + dy * e[1], dx * n[0] + dy * n[1], L

    def glazing(tag, a, b, s0, s1, yb, yt, dc, mull=1.6, gl=True):
        """glass pane centred at depth dc + dark frame (jambs, head, sill rail, mullions <= mull apart)"""
        if gl: put(nm(f'G_{tag}_glass'), M['glass'], a, b, s0, s1, dc - 0.01, dc + 0.01, yb, yt)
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

    def wall(tag, a, b, d0, d1, y0, y1, mat, ops=(), col=True):
        """Solid wall along a->b (depth d0..d1 to the left), with openings ops = dicts(s0, s1, yb, yt[, fill]).
        yb <= y0 means a door (no wall below). COL_ runs continuous except at doors."""
        ops = sorted(ops, key=lambda o: o['s0'])
        _, _, L = frame_of(a, b)
        cur = 0.0
        for o in ops:
            put(nm(f'G_{tag}'), mat, a, b, cur, o['s0'], d0, d1, y0, y1)
            if o['yb'] > y0 + 1e-3: put(nm(f'G_{tag}_lo'), mat, a, b, o['s0'], o['s1'], d0, d1, y0, o['yb'])
            if o['yt'] < y1 - 1e-3: put(nm(f'G_{tag}_hi'), mat, a, b, o['s0'], o['s1'], d0, d1, o['yt'], y1)
            cur = o['s1']
        put(nm(f'G_{tag}'), mat, a, b, cur, L, d0, d1, y0, y1)
        if col:
            cur = 0.0
            for o in ops:
                if o['yb'] <= y0 + 1e-3 and not o.get('solid_col'):
                    put(nm(f'COL_G_{tag}'), None, a, b, cur, o['s0'], d0, d1, y0, y1); cur = o['s1']
            put(nm(f'COL_G_{tag}'), None, a, b, cur, L, d0, d1, y0, y1)

    # ------------------------------------------------------------------ door landings (vestibules) from doors + steps
    def door_pt(dd):
        """candidate inner points of a door on the inset line (u, and inner_u if any)"""
        nu, nv = dd['n']; pts = []
        for u0 in {dd['u'], dd.get('inner_u', dd['u'])}:
            pts.append((u0 - nu * D, dd['v'] - nv * D))
        return pts

    LANDING_OF = {'southwest': 'sw_steps', 'south': 's_steps', 'nw_court': 'court_steps'}
    landings = []   # (rect, level, rise, door)
    for did, sid in LANDING_OF.items():
        dd, st = G.door(did), G.stair(sid)
        u0, u1, v0, v1 = st['rect']; ru, rv = st['rise_dir']
        pu, pv = dd.get('inner_u', dd['u']) - dd['n'][0] * D, dd['v'] - dd['n'][1] * D
        if ru > 0: r = [pu, u0, v0, v1]
        elif ru < 0: r = [u1, pu, v0, v1]
        elif rv > 0: r = [u0, u1, pv, v0]
        else: r = [u0, u1, v1, pv]
        landings.append((r, G.Y(st['y0']), (ru, rv), dd))

    # ------------------------------------------------------------------ entry hall geometry
    es = G.stair('entry_stair')['rect']                         # u 7.3..9.6, v 46.3..48.6 (rises -v)
    EH_U1, EH_V = es[1], es[3]                                  # lounge strip east bound, hall north part starts here
    cb = G.edge('curved_balustrade')['pts']
    curve = sorted([tuple(p) for p in cb], key=lambda p: -p[1])  # north -> south
    cv = [p for p in curve if p[1] > EH_V]
    lo = next(p for p in curve if p[1] <= EH_V)
    hi = cv[-1]
    t = (hi[1] - EH_V) / (hi[1] - lo[1])
    foot = (hi[0] + (lo[0] - hi[0]) * t, EH_V)                  # curve meets the stair-foot line
    ctop = (cv[0][0], vtop(cv[0][0]))                           # curve extended north to the wall line
    curve_line = [ctop] + cv + [foot]                           # north -> south
    def curve_u(v):
        for (a, b) in zip(curve_line, curve_line[1:]):
            if b[1] - 1e-6 <= v <= a[1] + 1e-6:
                return a[0] + (v - a[1]) * (b[0] - a[0]) / (b[1] - a[1])
        return curve_line[0][0] if v > curve_line[0][1] else foot[0]
    hall_u0 = min(p[0] for p in ins if p[1] > 45)               # canopy door line u 2.6
    hall_south = [hall_u0, es[0], es[2], EH_V]                  # u 2.6..7.3, v 46.3..48.6 at sill

    def special(u, v):      # hall north part + lounge strip west of the entry stair's east side: built as prisms
        return u < EH_U1 and v > EH_V

    # ------------------------------------------------------------------ floor material / level per point
    holes = [R('atrium')['rect']] + [s['rect'] for s in P['stairs']
                                     if G.pip((s['rect'][0] + s['rect'][1]) / 2, (s['rect'][2] + s['rect'][3]) / 2, ins)]
    MAT_ROOMS = [('corridor_e', 'carpet'), ('starbucks_afterhours', 'wood'), ('foodcourt', 'floor_tile'),
                 ('market', 'floor_tile'), ('crossroads', 'floor_tile'), ('boh', 'floor_tile'), ('quad', 'carpet'),
                 ('lobby_s', 'carpet'), ('lounge_n', 'carpet')]
    _pe = G.edge('pit_wall_e')
    SB_W = min(_pe['a'], _pe['b'], key=lambda p: p[1])[0]   # Starbucks west wall continues the pit east wall (QP)

    def floor_key(u, v):
        if not G.pip(u, v, ins): return None
        if special(u, v): return None
        if any(in_rect(u, v, h) for h in holes): return None
        for r, lev, _, _ in landings:
            if in_rect(u, v, r): return ('floor_tile', lev)
        if in_rect(u, v, hall_south): return ('floor_tile', SILL)
        if v < R('lobby_s')['rect'][3]:
            if u < SB_W: return ('carpet', FL)
            if u < R('starbucks_afterhours')['rect'][1]: return ('wood', FL)
        for rid, mk in MAT_ROOMS:
            if in_rect(u, v, R(rid)['rect']): return (mk, FL)
        return ('carpet' if u < SB_W else 'floor_tile', FL)

    # grid breakpoints from every rect that matters
    us, vs = set(), set()
    for p in ins: us.add(round(p[0], 3)); vs.add(round(p[1], 3))
    rects = holes + [r for r, _, _, _ in landings] + [hall_south] + [R(rid)['rect'] for rid, _ in MAT_ROOMS]
    for r in rects:
        us.update((round(r[0], 3), round(r[1], 3))); vs.update((round(r[2], 3), round(r[3], 3)))
    us.update((SB_W, EH_U1)); vs.update((EH_V, GT))
    U = sorted(us)
    V = sorted(y for y in vs if y <= GT)

    def merge(keyf):
        """greedy rectangle merge of grid cells with equal key -> [(u0,u1,v0,v1,key)]"""
        nu, nv = len(U) - 1, len(V) - 1
        key = [[keyf((U[i] + U[i + 1]) / 2, (V[j] + V[j + 1]) / 2) if U[i + 1] - U[i] > 1e-6 and V[j + 1] - V[j] > 1e-6 else None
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

    # ------------------------------------------------------------------ 1. floors + walkables
    for (u0, u1, v0, v1, (mk, lev)) in merge(floor_key):
        top = v1
        if lev > SILL + 1e-3:
            G.ubox(nm('G_floor'), M[mk], u0, u1, lev - SLAB, lev, v0, v1)
            G.ubox(nm('G_plinth'), M['wall_paint'], u0, u1, 0.0, lev - SLAB, v0, v1)
        else:
            G.ubox(nm('G_floor'), M[mk], u0, u1, 0.0, lev, v0, v1)
        if abs(v1 - GT) < 1e-6:     # wedge up to the skewed north wall
            G.uprism(nm('G_floor_n'), M[mk], [(u0, GT), (u1, GT), (u1, vtop(u1)), (u0, vtop(u0))], 0.0, lev)
            top = vtop(max(u0, u1))
        # WALK_ on every floor rect (also at the sill, so feet don't sink 0.15 at the foot of the entrance flights)
        G.ubox(nm('WALK_G_floor'), None, u0, u1, lev - min(SLAB, lev), lev, v0, top)

    # entry hall north part (sill) + lounge strip (upper) along the curved balustrade
    nk = [p for p in north_pts if hall_u0 < p[0] < ctop[0]]
    hall_n = [(hall_u0, EH_V), foot] + cv[::-1] + [ctop] + sorted(nk, key=lambda p: -p[0]) + [(hall_u0, vtop(hall_u0))]
    G.uprism('G_hall_floor', M['floor_tile'], hall_n, 0.0, SILL)
    strip = [foot, (EH_U1, EH_V), (EH_U1, vtop(EH_U1)), ctop] + cv
    G.uprism('G_lounge_edge', M['carpet'], strip, FL - SLAB, FL)
    G.uprism('G_lounge_edge_face', M['wall_paint'], strip, SILL, FL - SLAB)
    v = EH_V; k = 0
    while v < vtop(EH_U1) - 1e-6:
        v2 = min(v + 0.5, vtop(EH_U1))
        samples = [v, v2] + [p[1] for p in curve_line if v < p[1] < v2]
        uc = max(curve_u(s) for s in samples)
        if v2 >= vtop(EH_U1) - 1e-6: v2 = vtop(EH_U1)
        if uc < EH_U1 - 0.05:
            G.ubox(f'WALK_G_lounge_edge_{k}', None, uc, EH_U1, FL - SLAB, FL, v, v2); k += 1
        v = v2
    # hall (sill) walkable: 0.5 m slices west of the curve (rectangles only, never under the lounge strip)
    v = EH_V; k = 0
    while v < vtop(hall_u0) - 1e-6:
        v2 = min(v + 0.5, vtop(hall_u0))
        samples = [v, v2] + [p[1] for p in curve_line if v < p[1] < v2]
        uc = min(curve_u(s_) for s_ in samples)
        G.ubox(f'WALK_G_hall_{k}', None, hall_u0, uc, 0.0, SILL, v, v2); k += 1
        v = v2
    # COL along the hall/lounge edge (on the lounge side) and across the stair foot east of the curve
    for a, b in zip(curve_line, curve_line[1:]):
        G.useg(nm('COL_G_hall_edge'), None, a, b, 0.15, SILL, FL + 1.15, side=1)
    G.useg('COL_G_hall_edge_foot', None, foot, (EH_U1, EH_V), 0.15, SILL, FL + 1.15, side=1)

    # ------------------------------------------------------------------ 2. perimeter walls (+ door gaps, windows)
    doors = [G.door(x) for x in ('south', 'southwest', 'nw_court', 'nw_canopy')]
    west = G.edge('west_edge')
    Lx = math.hypot(comb[1][0] - comb[0][0], comb[1][1] - comb[0][1])
    S_WIN = [Lx / 2 + (k - 8.5) * 2.6 + 1.3 for k in range(0, 17, 2) if k != 8]   # exterior iS punched windows
    E_WIN = [6.4, 11.6, 16.8, 22.0]                                                # exterior iE punched windows
    WIN_W, WIN_HEAD = 1.8, 3.3
    win_sill = max(1.0, FL + 0.05)
    d0w, d1w = -0.02, T                       # wall occupies 0.28..0.5 inside the outline
    for i in range(N):
        a, b = ins[i], ins[(i + 1) % N]
        ca, cbb = comb[i], comb[(i + 1) % N]
        ops = []
        for dd in doors:
            for p in door_pt(dd):
                s, off, L = proj(a, b, p)
                if abs(off) < 0.6 and 0 < s < L:
                    w = dd['w'] + 0.4
                    ops.append({'s0': s - w / 2, 's1': s + w / 2, 'yb': -1, 'yt': dd['y'] + dd['h'] + 0.2, 'door': dd['id']}); break
        wins = []
        if ca[1] == 0 and cbb[1] == 0:
            wins = [(c, a[1]) for c in S_WIN]                    # (u, v) on the inset line
        elif ca[0] == U_MAX and cbb[0] == U_MAX:
            wins = [(a[0], v) for v in E_WIN]
        for p in wins:
            s, off, L = proj(a, b, p)
            ops.append({'s0': s - WIN_W / 2, 's1': s + WIN_W / 2, 'yb': win_sill, 'yt': WIN_HEAD, 'win': True})
        # NW court back wall (exterior u = 7.0): full-height glazed slot v 44.9..45.8 (exterior iCt opening)
        if ca[0] == cbb[0] and abs(ca[0] - G.door('nw_court')['inner_u']) < 1e-6:
            for (v0s, v1s) in [(44.9, 45.8)]:
                s0, _, _ = proj(a, b, (a[0], v1s)); s1, _, _ = proj(a, b, (a[0], v0s))
                ops.append({'s0': min(s0, s1), 's1': max(s0, s1), 'yb': FL + 0.05, 'yt': CL - 0.25, 'win': True})
        # the old west wall line is open now (edge west_edge): wall only on the SW stub
        if ca[0] == 0 and cbb[0] == 0:
            wa = west['a'] if west['a'][1] < west['b'][1] else west['b']
            a = (a[0], wa[1])
            ops = []
            for dd in doors:
                for p in door_pt(dd):
                    s, off, L = proj(a, b, p)
                    if abs(off) < 0.6 and 0 < s < L:
                        w = dd['w'] + 0.4
                        ops.append({'s0': s - w / 2, 's1': s + w / 2, 'yb': -1, 'yt': dd['y'] + dd['h'] + 0.2}); break
        # exterior steel service door on the canopy-block / tall wall (u = 2.3, v 46..49): interior leaf
        if ca[0] == cbb[0] and abs(ca[0] - G.door('nw_canopy')['u']) < 1e-6:
            s, _, L = proj(a, b, (a[0], 47.3))
            if 0.6 < s < L - 0.6: put(nm('G_svc_door_fr'), M['dark_metal'], a, b, s - 0.55, s + 0.55, T, T + 0.03, SILL, SILL + 2.3)
            if 0.6 < s < L - 0.6: put(nm('G_svc_door'), M['steel'], a, b, s - 0.48, s + 0.48, T, T + 0.045, SILL, SILL + 2.22)
        wall(f'G_wall{i}', a, b, d0w, d1w, 0.0, CL, M['wall_paint'], ops)
        for o in ops:
            if not o.get('win'): continue
            s0, s1, yb, yt = o['s0'], o['s1'], o['yb'], o['yt']
            rd0 = -0.11                                            # reveal liners from 0.19 inside the outline
            put(nm('G_reveal'), M['wall_paint'], a, b, s0, s0 + 0.03, rd0, d1w, yb, yt)
            put(nm('G_reveal'), M['wall_paint'], a, b, s1 - 0.03, s1, rd0, d1w, yb, yt)
            put(nm('G_reveal'), M['wall_paint'], a, b, s0, s1, rd0, d1w, yt - 0.03, yt)
            put(nm('G_sill'), M['counter_top'], a, b, s0 - 0.06, s1 + 0.06, rd0, d1w + 0.08, yb - 0.04, yb)

    # ------------------------------------------------------------------ 3. open west edge: step face + glass rail
    wa_, wb_ = sorted([tuple(west['a']), tuple(west['b'])], key=lambda p: p[1])   # south -> north (u 0.3)
    gaps = sorted(tuple(g) for g in west.get('gap_v', []))
    runs, cur = [], wa_[1]
    for g0, g1 in gaps:
        if g0 > cur: runs.append((cur, g0))
        cur = max(cur, g1)
    if cur < wb_[1]: runs.append((cur, wb_[1]))
    eu = wa_[0]
    for k, (r0, r1) in enumerate(runs):
        G.ubox(f'G_west_step_{k}', M['wood_light'], eu - 0.03, eu, WAM, FL + 0.005, r0, r1)
        G.ubox(f'G_west_rail_glass_{k}', M['glass'], eu + 0.04, eu + 0.06, FL, FL + RAIL_H - 0.05, r0 + 0.05, r1 - 0.05)
        G.ubox(f'G_west_rail_top_{k}', M['steel'], eu + 0.025, eu + 0.075, FL + RAIL_H - 0.05, FL + RAIL_H, r0 + 0.02, r1 - 0.02)
        for vv in (r0 + 0.05, r1 - 0.05):
            G.ubox(nm('G_west_rail_clamp'), M['steel'], eu + 0.02, eu + 0.08, FL, FL + 0.08, vv - 0.04, vv + 0.04)
        G.ubox(f'COL_G_west_rail_{k}', None, eu, eu + 0.12, WAM, FL + RAIL_H + 0.9, r0, r1)
    for g0, g1 in gaps:   # end posts at the gaps (steel), visual
        for vv in (g0, g1):
            if wa_[1] < vv < wb_[1]:
                G.ubox(nm('G_west_rail_post'), M['steel'], eu + 0.02, eu + 0.08, FL, FL + RAIL_H, vv - 0.03, vv + 0.03)

    # ------------------------------------------------------------------ 4. entrance landings: glass vestibule screens
    for r, lev, (ru, rv), dd in landings:
        u0, u1, v0, v1 = r
        # walk axis + the two side lines (outside the landing), from the wall face to the steps
        if ru:
            wall_end = u0 + T if ru > 0 else u1 - T
            stair_line = u1 if ru > 0 else u0
            segs = [((min(wall_end, stair_line), y), (max(wall_end, stair_line), y), sd) for (y, sd) in [(v0, -1), (v1, 1)]]
            inner = ((stair_line, v0), (stair_line, v1))
        else:
            wall_end = v0 + T if rv > 0 else v1 - T
            stair_line = v1 if rv > 0 else v0
            segs = [((x, min(wall_end, stair_line)), (x, max(wall_end, stair_line)), sd) for (x, sd) in [(u0, 1), (u1, -1)]]
            inner = ((u0, stair_line), (u1, stair_line))
        for (a, b, sd) in segs:
            # glass side panel standing on the upper floor next to the sunken landing + frame; COL on the outside
            G.useg(nm('G_vest_glass'), M['glass'], a, b, 0.03, FL, FL + 1.85, side=sd)
            G.useg(nm('G_vest_rail'), M['dark_metal'], a, b, 0.06, FL + 1.85, FL + 1.95, side=sd)
            G.useg(nm('G_vest_curb'), M['dark_metal'], a, b, 0.06, FL - 0.01, FL + 0.06, side=sd)
            for p in (a, b):
                e = (b[0] - a[0], b[1] - a[1]); L = math.hypot(*e); e = (e[0] / L, e[1] / L)
                q = (p[0] + e[0] * (0.06 if p == a else -0.06), p[1] + e[1] * (0.06 if p == a else -0.06))
                pa, pb = (p, q) if p == a else (q, p)
                G.useg(nm('G_vest_post'), M['dark_metal'], pa, pb, 0.06, lev, FL + 1.95, side=sd)
            G.useg(nm('COL_G_vest'), None, a, b, 0.12, lev, FL + 2.2, side=sd)
        # inner door frame at the foot of the steps (posts + header), open
        a, b = inner
        hd = lev + 2.75
        for p, q in ((a, (a[0] + (b[0] - a[0]) * 0.02, a[1] + (b[1] - a[1]) * 0.02)),
                     ((b[0] + (a[0] - b[0]) * 0.02, b[1] + (a[1] - b[1]) * 0.02), b)):
            G.useg(nm('G_vest_frame'), M['dark_metal'], p, q, 0.08, lev, hd, side=1)
        G.useg(nm('G_vest_head'), M['dark_metal'], a, b, 0.08, hd - 0.12, hd, side=1)
        G.useg(nm('G_vest_transom'), M['glass'], a, b, 0.02, hd, CL - 0.05, side=1)
        G.useg(nm('G_vest_transom_fr'), M['dark_metal'], a, b, 0.06, CL - 0.1, CL, side=1)

    # canopy vestibule: inner glass screen at u ~ 4.9 with the doors parked open, closed south side (v 49)
    cu1 = max(p[0] for p in can); cv0 = min(p[1] for p in can)
    cd = G.door('nw_canopy')
    su = cu1 + 0.1
    sv1 = vtop(su) - T
    a, b = (su, cv0), (su, sv1)
    dg0, dg1 = cd['v'] - cd['w'] / 2, cd['v'] + cd['w'] / 2
    hd = SILL + cd['h'] + 0.15
    for (p0, p1) in ((cv0, dg0), (dg1, sv1)):
        G.ubox(nm('G_canopy_fixed'), M['glass'], su - 0.01, su + 0.01, SILL, hd, p0, p1)
        G.ubox(nm('G_canopy_leaf'), M['glass'], su + 0.05, su + 0.07, SILL, hd - 0.1, p0 + 0.1, min(p1, p0 + 1.7))
        G.ubox(nm('COL_G_canopy_fixed'), None, su - 0.06, su + 0.1, SILL, hd, p0, p1)
        for vv in (p0, p1):
            G.ubox(nm('G_canopy_post'), M['dark_metal'], su - 0.04, su + 0.04, SILL, CL, vv - 0.04, vv + 0.04)
    G.ubox('G_canopy_head', M['dark_metal'], su - 0.05, su + 0.09, hd, hd + 0.12, cv0, sv1)
    G.ubox('G_canopy_transom', M['glass'], su - 0.01, su + 0.01, hd + 0.12, CL, cv0, sv1)
    G.ubox('G_canopy_sill', M['dark_metal'], su - 0.05, su + 0.09, SILL, SILL + 0.02, cv0, sv1)
    # south side of the vestibule (v 49) glazed, so the airlock reads as one
    G.ubox('G_canopy_s_glass', M['glass'], hall_u0 + T, su, SILL, CL - 0.1, cv0 - 0.01, cv0 + 0.01)
    G.ubox('G_canopy_s_rail', M['dark_metal'], hall_u0 + T, su, CL - 0.1, CL, cv0 - 0.04, cv0 + 0.04)
    G.ubox('G_canopy_s_rail2', M['dark_metal'], hall_u0 + T, su, SILL, SILL + 0.08, cv0 - 0.04, cv0 + 0.04)
    G.ubox('COL_G_canopy_s', None, hall_u0 + T, su, SILL, CL, cv0 - 0.06, cv0 + 0.06)

    # ------------------------------------------------------------------ 5. partitions
    ce, sb, mkt, cr, bo = (R(x)['rect'] for x in ('corridor_e', 'starbucks_afterhours', 'market', 'crossroads', 'boh'))
    ln = R('lounge_n')['rect']
    pe = G.edge('pit_wall_e')
    E_FACE = U_MAX - D - T                     # east wall interior face
    S_FACE = D + T                             # south wall interior face
    def nface(u): return vtop(u) - T           # north wall interior face
    partition_lines = []

    def part(tag, a, b, ops=(), y0=FL, y1=CL, mat=None, col=True):
        """centred partition along a->b (PT thick)"""
        partition_lines.append((a, b))
        wall(tag, a, b, -PT / 2, PT / 2, y0, y1, mat or M['wall_paint'], ops, col)

    def sign(tag, text, p, facing, y, size=0.22, wlen=None):
        """dark plate + illuminated letters on a wall face at plan point p (on the face), readable from `facing`"""
        fu, fv = facing
        w = wlen or (0.62 * size * len(text) + 0.3)
        tu, tv = -fv, fu
        a = (p[0] - tu * w / 2, p[1] - tv * w / 2); b = (p[0] + tu * w / 2, p[1] + tv * w / 2)
        G.useg(nm(f'G_{tag}_plate'), M['sign_bg'], a, b, 0.03, y - 0.08, y + size + 0.1, side=-1)
        o = G.utext(nm(f'G_{tag}_txt'), M['sign_text'], text, p[0] + fu * 0.035, p[1] + fv * 0.035, y, facing, size, depth=0.02)
        md = o.modifiers.new('dec', 'DECIMATE'); md.ratio = 0.22          # curve text is ~330 tris/glyph; small signs
        bpy.context.view_layer.objects.active = o
        bpy.ops.object.modifier_apply(modifier=md.name)

    # corridor_e (QP): south wall, north wall with the opening into Crossroads, end wall with 2 double doors
    c_u0 = R('lobby_s')['rect'][1]
    part('G_cor_s', (c_u0, ce[2]), (ce[1] + PT / 2, ce[2]))
    xo0, xo1 = (cr[0] + cr[1]) / 2 - 1.5, (cr[0] + cr[1]) / 2 + 1.5        # 3 m opening into Crossroads
    a, b = (ln[1], ce[3]), (ce[1] + PT / 2, ce[3])
    part('G_cor_n', a, b, [{'s0': xo0 - a[0], 's1': xo1 - a[0], 'yb': -1, 'yt': FL + 2.7}])
    door_frame('G_cor_n_door', a, b, xo0 - a[0], xo1 - a[0], FL, FL + 2.7, -PT / 2, PT / 2)
    a, b = (ce[1], ce[2]), (ce[1], ce[3])
    h = ce[3] - ce[2]; dops = []
    for f in (0.30, 0.75):                                                 # QP door swings at ~30 % and ~75 %
        c = h * f
        dops.append({'s0': c - 0.95, 's1': c + 0.95, 'yb': -1, 'yt': FL + DOOR_H})
    part('G_cor_e', a, b, dops)
    for o in dops:
        door_frame('G_cor_e_door', a, b, o['s0'], o['s1'], FL, FL + DOOR_H, -PT / 2, PT / 2)
        put(nm('G_cor_e_transom'), M['glass'], a, b, o['s0'] + 0.06, o['s1'] - 0.06, -0.01, 0.01, FL + DOOR_H, FL + DOOR_H + 0.5)
        for s, sg in ((o['s0'] + 0.06, -1), (o['s1'] - 0.06, 1)):         # leaves swung open against the jambs (+u side)
            p = (a[0], a[1] + s)
            q = (p[0] + 0.9, p[1])
            G.useg(nm('G_cor_e_leaf'), M['glass'], p, q, 0.03, FL + 0.05, FL + DOOR_H - 0.05, side=sg)
            G.useg(nm('G_cor_e_leaf_fr'), M['dark_metal'], p, q, 0.05, FL + DOOR_H - 0.12, FL + DOOR_H - 0.05, side=sg)
            G.useg(nm('G_cor_e_leaf_fr'), M['dark_metal'], p, q, 0.05, FL + 0.05, FL + 0.2, side=sg)
    sign('G_fc', 'Food Court', (ce[1] - PT / 2, ce[2] + h * 0.525), (-1, 0), FL + 2.6, size=0.22)
    # lounge east wall (QP: closed back-of-house pocket between the lounge and Crossroads)
    part('G_lounge_e', (ln[1], nface(ln[1])), (ln[1], ce[3] + PT / 2))
    # Crossroads side walls (the Market's frontage on u 36.5 is zone foodcourt's glazed shop front)
    part('G_xr_w', (cr[0], ce[3] + PT / 2), (cr[0], nface(cr[0])))
    part('G_xr_e', (cr[1], mkt[3] - PT / 2), (cr[1], nface(cr[1])))
    # Market: south wall (from the corridor end wall), north wall; Market/BOH wall
    part('G_mkt_s', (ce[1] - PT / 2, mkt[2]), (mkt[1], mkt[2]))
    part('G_mkt_n', (mkt[0], mkt[3]), (mkt[1], mkt[3]))
    part('G_boh_w', (bo[0], mkt[2] - PT / 2), (bo[0], nface(bo[0])))
    # BOH south wall with a closed staff door
    bx1 = min(bo[1], max(p[0] for p in ins if p[1] > 50)) - T
    a, b = (bo[0], bo[2]), (bx1, bo[2])
    part('G_boh_s', a, b)
    ds = (bx1 - bo[0]) / 2
    put(nm('G_boh_door_fr'), M['dark_metal'], a, b, ds - 0.55, ds + 0.55, -PT / 2 - 0.02, PT / 2 + 0.02, FL, FL + 2.25)
    put(nm('G_boh_door'), M['wood'], a, b, ds - 0.47, ds + 0.47, -PT / 2 - 0.03, PT / 2 + 0.03, FL, FL + 2.17)
    sign('G_staff', 'Staff Only', (bo[0] + ds, bo[2] - PT / 2 - 0.03), (0, -1), FL + 2.35, size=0.14)
    # Starbucks / afterHOURS: glazed shop front on its north side (opening u 30.0..33.0), glazed screen + door on its west side
    so0, so1 = sb[0] + 0.4, sb[0] + 3.4
    a, b = (pe['b'][0] if pe['b'][1] < pe['a'][1] else pe['a'][0], sb[3]), (E_FACE, sb[3])
    gh = FL + 2.6
    gl_ops = [{'s0': so0 - a[0], 's1': so1 - a[0], 'yb': -1, 'yt': gh}]
    for g0, g1 in ((sb[0], so0), (so1, E_FACE - 0.3)):
        gl_ops.append({'s0': g0 - a[0] + 0.0, 's1': g1 - a[0], 'yb': FL + 1.0, 'yt': gh, 'glass': True})
    part('G_sb_n', a, b, gl_ops)
    for o in gl_ops:
        if o.get('glass'): glazing('sb_n', a, b, o['s0'], o['s1'], o['yb'], o['yt'], 0.0)
        else: door_frame('G_sb_n_door', a, b, o['s0'], o['s1'], FL, o['yt'], -PT / 2, PT / 2)
    a, b = (SB_W, S_FACE), (SB_W, sb[3] - PT / 2)
    # QP: solid wall from v ~4.6 north, dotted (glazed) toward the facade; door into the room from the south strip
    w_ops = [{'s0': 0.15, 's1': 1.3, 'yb': FL + 0.1, 'yt': gh, 'glass': True},
             {'s0': 1.3, 's1': 3.1, 'yb': -1, 'yt': FL + DOOR_H},
             {'s0': 3.1, 's1': 4.1, 'yb': FL + 0.1, 'yt': gh, 'glass': True}]
    part('G_sb_w', a, b, w_ops)
    for o in w_ops:
        if o.get('glass'): glazing('sb_w', a, b, o['s0'], o['s1'], o['yb'], o['yt'], 0.0)
        else: door_frame('G_sb_w_door', a, b, o['s0'], o['s1'], FL, o['yt'], -PT / 2, PT / 2)

    # ------------------------------------------------------------------ 6. piers (red cladding outside the atrium)
    at = R('atrium')['rect']; atx = [at[0] - 1.0, at[1] + 1.0, at[2] - 1.0, at[3] + 1.0]
    piers, skipped = [], []
    hp = PIER / 2
    blockers = [s['rect'] for s in P['stairs']] + [r for r, _, _, _ in landings]
    for (pu, pv) in G.F('columns_sq'):
        if in_rect(pu, pv, atx) or not G.pip(pu, pv, ins): continue
        if any(not (pu + hp <= r[0] or pu - hp >= r[1] or pv + hp <= r[2] or pv - hp >= r[3]) for r in blockers):
            skipped.append((pu, pv)); continue
        piers.append((pu, pv))
    H3 = (CL - FL) / 3
    for k, (pu, pv) in enumerate(piers):
        G.ubox(f'G_pier_{k}', M['neu_red'], pu - hp, pu + hp, FL, CL, pv - hp, pv + hp)
        for j in (1, 2):
            y = FL + H3 * j
            G.ubox(f'G_pier_{k}_band{j}', M['trim_white'], pu - hp - 0.008, pu + hp + 0.008, y - 0.012, y + 0.012, pv - hp - 0.008, pv + hp + 0.008)
        for su_ in (-1, 1):
            for sv_ in (-1, 1):
                cu, cvv = pu + su_ * hp, pv + sv_ * hp
                G.ubox(f'G_pier_{k}_edge{su_}{sv_}', M['trim_white'], cu - 0.012, cu + 0.012, FL, CL, cvv - 0.012, cvv + 0.012)
        G.ubox(f'COL_G_pier_{k}', None, pu - hp, pu + hp, FL, CL, pv - hp, pv + hp)

    # ------------------------------------------------------------------ 7. ceilings, downlights, slot diffusers
    def ceil_key(u, v):
        if not G.pip(u, v, ins) or in_rect(u, v, at): return None
        return 'c'
    for (u0, u1, v0, v1, _) in merge(ceil_key):
        G.ubox(nm('G_ceiling'), M['ceiling'], u0, u1, CL, CL + 0.05, v0, v1)
    npts = sorted(north_pts)
    G.uprism('G_ceiling_n', M['ceiling'], [(npts[0][0], GT), (npts[-1][0], GT)] + npts[::-1], CL, CL + 0.05)

    closed = [[cr[1], bo[0], mkt[3], 60.0], [bo[0], 60.0, bo[2], 60.0], [ln[1], cr[0], ce[3], 60.0]]
    def seg_dist(p, a, b):
        ax, ay = b[0] - a[0], b[1] - a[1]; L2 = ax * ax + ay * ay
        t_ = max(0.0, min(1.0, ((p[0] - a[0]) * ax + (p[1] - a[1]) * ay) / L2))
        return math.hypot(p[0] - a[0] - ax * t_, p[1] - a[1] - ay * t_)
    edges_in = [(ins[i], ins[(i + 1) % N]) for i in range(N)]
    lights = []
    u = 1.8
    while u < U_MAX:
        v = 1.8
        while v < 58:
            p = (u, v)
            ok = (G.pip(u, v, ins) and not in_rect(u, v, at, 0.6) and not any(in_rect(u, v, r) for r in closed)
                  and all(seg_dist(p, a, b) > 0.7 for a, b in edges_in)
                  and all(seg_dist(p, a, b) > 0.4 for a, b in partition_lines)
                  and all(max(abs(u - pu), abs(v - pv)) > 0.8 for pu, pv in piers))
            if ok: lights.append(p)
            v += 3.0
        u += 3.0
    # one mesh of round recessed discs (8-gon, facing down)
    me = bpy.data.meshes.new('G_downlights'); ob = bpy.data.objects.new('G_downlights', me)
    bpy.context.collection.objects.link(ob)
    bm = bmesh.new(); r = 0.15; y = CL - 0.004
    for (lu, lv) in lights:
        x, z = G.W(lu, lv)
        vs_ = [bm.verts.new((x + r * math.cos(2 * math.pi * j / 8), -(z + r * math.sin(2 * math.pi * j / 8)), y)) for j in range(8)]
        f = bm.faces.new(vs_)
        f.normal_update()
        if f.normal.z > 0: f.normal_flip()
    bm.to_mesh(me); bm.free(); me.materials.append(M['light'])
    # linear slot diffusers along the Quad strip (between the pier rows), 2 dark slots each
    q = R('quad')['rect']
    col_us = sorted({round(pu) for pu, pv in piers if pu < q[1]})
    lines_u = [(col_us[j] + col_us[j + 1]) / 2 for j in range(len(col_us) - 1)] if len(col_us) > 1 else [(q[0] + q[1]) / 2]
    for k, lu in enumerate(lines_u):
        for off in (-0.05, 0.05):
            G.ubox(f'G_diffuser_{k}_{off > 0:d}', M['dark_metal'], lu + off - 0.018, lu + off + 0.018, CL - 0.006, CL,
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
    nh = sum(1 for o in bpy.data.objects if o.name not in before and o.name.startswith(('COL_', 'WALK_')))
    print(f'[shell] visible tris {tris}, objects {len(groups)}, helpers {nh}, piers {len(piers)}, lights {len(lights)}, '
          f'skipped piers (overlap stairs/landings) {skipped}')
