"""zone 'addition' (prefix WA_): Curry Student Center West Addition — bottom tier (wa_low 0.15) + middle tier (wa_mid 0.6)
floors and walkables, interior side of the two-storey curtain glass (mullions on the exterior's 1.2 m module, sill/head
trims, slab band 3.6-4.3), bulkhead over the open east side (u ~ 0, 4.2-7.0), mezzanine (floor1 4.3) with glass balustrade,
ceiling 7.0 with downlights + linear diffusers, 3 red mid-house piers, screen + podium, furniture.
Brief: research/interiors/curry-student-center/zone-addition.md. Notes: addition-notes.md.

Everything is read from G.PLAN (rooms wa_low / wa_mid / wa_mezz, shell.addition_outline, stairs wa_tier_steps / wa_stair,
door west_addition, furniture wa_columns_mid). Mullion positions repeat the exterior module's glassWall() arithmetic
(s0 = 0.1, n = round((s1 - s0) / 1.2)) so the interior frames line up with the exterior glass modules.
"""
import math
import bpy

# small local constants (metres)
IN_WALL = 0.3          # interior face of the outline (shell.inset)
MUL_D = (0.25, 0.37)   # mullion depth range inside the outline (>= 0.25, no z-fight with the exterior glass at 0.12)
MUL_W = 0.05
LO, UP = (0.15, 3.6), (4.3, 6.8)   # exterior glass storeys (exterior module LO / UP)
SLAB = (4.0, 4.3)      # mezzanine slab (soffit 4.0, floor1 4.3)
PIER = 0.85
RAIL_H = 1.07


# ------------------------------------------------------------------ helpers
def inset(poly, d):
    """Offset a CCW plan polygon inward by d (straight edges, any angle)."""
    n = len(poly); lines = []
    for i in range(n):
        (u0, v0), (u1, v1) = poly[i], poly[(i + 1) % n]
        du, dv = u1 - u0, v1 - v0; L = math.hypot(du, dv)
        lines.append(((u0 - dv / L * d, v0 + du / L * d), (du, dv)))
    out = []
    for i in range(n):
        (p, a), (q, b) = lines[i - 1], lines[i]
        den = a[0] * b[1] - a[1] * b[0]
        if abs(den) < 1e-9: out.append(q); continue
        t = ((q[0] - p[0]) * b[1] - (q[1] - p[1]) * b[0]) / den
        out.append((p[0] + a[0] * t, p[1] + a[1] * t))
    return out


def circle(u, v, r, n=8):
    return [(u + r * math.cos(2 * math.pi * (k + 0.5) / n), v + r * math.sin(2 * math.pi * (k + 0.5) / n)) for k in range(n)]


def join(objs, name):
    objs = [o for o in objs if o is not None]
    if not objs: return None
    for o in bpy.context.selected_objects: o.select_set(False)
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    if len(objs) > 1: bpy.ops.object.join()
    o = bpy.context.view_layer.objects.active
    o.name = name
    return o


class Parts:
    """Collect visible parts per material and join them into one object per material (few big objects)."""
    def __init__(self, prefix): self.prefix, self.d = prefix, {}
    def add(self, key, o): self.d.setdefault(key, []).append(o); return o
    def done(self):
        for k, objs in self.d.items(): join(objs, f'{self.prefix}_{k}')
        self.d = {}


def edge_frame(a, b):
    """unit tangent, inward (left) normal and length of plan segment a->b of a CCW outline"""
    du, dv = b[0] - a[0], b[1] - a[1]; L = math.hypot(du, dv)
    e = (du / L, dv / L)
    return e, (-e[1], e[0]), L


def band(G, name, mat, a, b, d0, d1, y0, y1, s0=0.0, s1=None):
    """Box along outline edge a->b, between s0..s1 along it and d0..d1 inward from it."""
    e, n, L = edge_frame(a, b)
    s1 = L if s1 is None else s1
    pa = (a[0] + e[0] * s0 + n[0] * d0, a[1] + e[1] * s0 + n[1] * d0)
    pb = (a[0] + e[0] * s1 + n[0] * d0, a[1] + e[1] * s1 + n[1] * d0)
    return G.useg(name, mat, pa, pb, d1 - d0, y0, y1, side=1)


# ------------------------------------------------------------------ furniture prototypes (built at the world origin,
# local x = plan +u, local game z = plan -v; linked duplicates are placed with rotation G.ROT + extra)
def _proto(bk, parts, name):
    objs = []
    for mat, x0, x1, y0, y1, z0, z1 in parts:
        objs.append(bk.box(f'{name}_p', mat, x0, x1, y0, y1, z0, z1))
    return objs


def _cyl(bk, name, mat, r, y0, y1, n):
    return bk.prism(name, mat, [(r * math.cos(2 * math.pi * (k + 0.5) / n), r * math.sin(2 * math.pi * (k + 0.5) / n)) for k in range(n)], y0, y1)


def _apply_loc(objs):
    for o in bpy.context.selected_objects: o.select_set(False)
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)


def chair_parts(M, cx, cz, face):
    """shell chair at local (cx, cz) facing local direction face = (fx, fz) (unit, axis-aligned); seat 0.47, back to 0.85"""
    fx, fz = face; w, d = 0.48, 0.46
    hx, hz = (w / 2, d / 2) if fx == 0 else (d / 2, w / 2)
    bx, bz = cx - fx * (d / 2 - 0.02), cz - fz * (d / 2 - 0.02)          # back sits on the far side from the face
    bhx, bhz = (w / 2, 0.025) if fx == 0 else (0.025, w / 2)
    return [(M['chair'], cx - hx, cx + hx, 0.43, 0.48, cz - hz, cz + hz),
            (M['chair'], bx - bhx, bx + bhx, 0.48, 0.86, bz - bhz, bz + bhz),
            (M['steel'], cx - hx * 0.7, cx + hx * 0.7, 0.0, 0.43, cz - 0.02, cz + 0.02)]


def make_round_set(bk, M, name, top_mat, r=0.55, chairs=4, high=False):
    ty = 1.05 if high else 0.75
    objs = [_cyl(bk, f'{name}_top', top_mat, r, ty - 0.03, ty, 12),
            bk.box(f'{name}_ped', M['steel'], -0.04, 0.04, 0.02, ty - 0.03, -0.04, 0.04),
            _cyl(bk, f'{name}_base', M['steel'], 0.3 if not high else 0.25, 0.0, 0.02, 8)]
    k = 0
    for fx, fz in [(1, 0), (-1, 0), (0, 1), (0, -1)][:chairs]:
        dd = r + 0.22
        if high:   # bar stool: round seat at 0.75 on a steel post
            objs.append(_cyl(bk, f'{name}_st{k}', M['chair'], 0.2, 0.72, 0.77, 6))
            objs.append(bk.box(f'{name}_sp{k}', M['steel'], -fx * dd - 0.025, -fx * dd + 0.025, 0, 0.72, -fz * dd - 0.025, -fz * dd + 0.025))
            objs[-2].location = (-fx * dd, fz * dd, 0)
        else:
            objs += _proto(bk, chair_parts(M, -fx * dd, -fz * dd, (fx, fz)), name)
        k += 1
    _apply_loc(objs)
    return join(objs, name)


def make_rect_set(bk, M, name, top_mat, lu, lv, per_side, leg_mat=None):
    """rectangular table lu (along u) x lv (along v), per_side chairs on the two long (+-v) sides"""
    leg_mat = leg_mat or M['dark_metal']
    objs = [bk.box(f'{name}_top', top_mat, -lu / 2, lu / 2, 0.72, 0.75, -lv / 2, lv / 2)]
    for sx in (-1, 1):
        objs.append(bk.box(f'{name}_leg', leg_mat, sx * (lu / 2 - 0.08) - 0.025, sx * (lu / 2 - 0.08) + 0.025, 0, 0.72, -lv / 2 + 0.05, lv / 2 - 0.05))
    for k in range(per_side):
        cx = -lu / 2 + lu * (k + 0.5) / per_side
        for sz in (-1, 1):
            objs += _proto(bk, chair_parts(M, cx, sz * (lv / 2 + 0.2), (0, -sz)), name)
    _apply_loc(objs)
    return join(objs, name)


def make_lounge(bk, M, name):
    """4 lounge armchairs around a low table (bottom-tier lounge cluster)"""
    objs = [bk.box(f'{name}_tbl', M['wood'], -0.4, 0.4, 0, 0.42, -0.4, 0.4)]
    for fx, fz in [(1, 0), (-1, 0), (0, 1), (0, -1)]:
        cx, cz = -fx * 0.95, -fz * 0.95
        hx, hz = (0.42, 0.38) if fx == 0 else (0.38, 0.42)
        objs.append(bk.box(f'{name}_seat', M['chair'], cx - hx, cx + hx, 0, 0.42, cz - hz, cz + hz))
        bx, bz = cx - fx * 0.3, cz - fz * 0.3
        bhx, bhz = (0.42, 0.08) if fx == 0 else (0.08, 0.42)
        objs.append(bk.box(f'{name}_back', M['neu_red'], bx - bhx, bx + bhx, 0.42, 0.82, bz - bhz, bz + bhz))
    _apply_loc(objs)
    return join(objs, name)


def place(G, proto, name, u, v, y, extra=0.0, first=[]):
    """linked duplicate of proto at plan (u, v), floor y, rotated extra rad about vertical (plan frame)"""
    if proto.get('_placed'):
        o = proto.copy(); bpy.context.collection.objects.link(o)
    else:
        o = proto; proto['_placed'] = 1
    o.name = name
    x, z = G.W(u, v)
    o.location = (x, -z, y)
    o.rotation_euler = (0, 0, G.ROT + extra)
    return o


# ------------------------------------------------------------------ build
def build(bk, G, M):
    P = G.PLAN
    outline = [tuple(p) for p in P['shell']['addition_outline']['poly']]      # CCW, exterior PAVP
    inner = inset(outline, IN_WALL)
    Ylow, Ymid, Ymez, Yc = G.Y('wa_low'), G.Y('wa_mid'), G.Y('floor1'), G.Y('wa_ceiling')
    low, mid, mez = G.room('wa_low'), G.room('wa_mid'), G.room('wa_mezz')
    steps, wstair = G.stair('wa_tier_steps'), G.stair('wa_stair')
    dr = G.door('west_addition')
    cols = G.F('wa_columns_mid')
    lu0, lu1, lv0, lv1 = low['rect']
    tu0, tu1 = steps['rect'][0], steps['rect'][1]            # tier steps u range (zone circulation)
    mid_poly = G.rpoly(mid)
    mid_u0 = min(p[0] for p in mid_poly); wall_u = max(p[0] for p in mid_poly)   # 0.3 = open west_edge (Quad strip step face)
    mez_poly = G.rpoly(mez)
    east_u = max(p[0] for p in mez_poly)                                             # -0.3: bulkhead face / mezz strip end
    edge_u = max(p[0] for p in mez_poly if p[1] < 30)                              # open mezz edge u (-3.0)
    land_v = min(p[1] for p in mez_poly if p[0] > edge_u + 0.1)                    # north strip start (38.4)
    mv0, mv1 = min(p[1] for p in mez_poly), max(p[1] for p in mez_poly)
    mu0 = min(p[0] for p in mez_poly)
    su0, su1 = wstair['rect'][0], wstair['rect'][1]           # glass stair lands at land_v between su0..su1

    def floor_at(u):
        return Ymid if u > mid_u0 + 0.5 else Ylow

    # ---------------------------------------------------------------- 1. floors + walkables
    pf = Parts('WA_floor')
    pf.add('carpet', G.ubox('WA_f_low', M['carpet'], lu0, tu0 + 0.02, 0.0, Ylow, lv0, lv1))
    # visible mid floor starts at the top of the tier steps (u tu1) where the steps run (circulation owns the risers)
    mid_vis = [(max(p[0], tu1) if (p[0] > mid_u0 + 0.1 and p[0] < tu1) else p[0], p[1]) for p in mid_poly]
    pf.add('carpet', G.uprism('WA_f_mid', M['carpet'], mid_vis, 0.0, Ymid))
    pf.done()
    G.ubox('WALK_WA_low', None, lu0, tu0, Ylow - 0.1, Ylow, lv0, lv1)
    south_v1 = max(p[1] for p in mid_poly if p[0] < tu1 - 0.3 and p[1] < 30)       # 16.9: south return of the mid tier
    mid_v0 = min(p[1] for p in mid_poly)
    G.ubox('WALK_WA_mid_n', None, tu1, wall_u, Ymid - 0.1, Ymid, south_v1, max(p[1] for p in mid_poly))
    G.ubox('WALK_WA_mid_s', None, mid_u0, wall_u, Ymid - 0.1, Ymid, mid_v0, south_v1)

    # ---------------------------------------------------------------- 2. glass walls (inside): mullions, trims, slab band, COL
    pg = Parts('WA_glass')
    n_out = len(outline)
    glass_edges = []
    for i in range(n_out):
        a, b = outline[i], outline[(i + 1) % n_out]
        if abs(a[0]) < 1e-6 and abs(b[0]) < 1e-6: continue      # u = 0: old west wall, not glass
        glass_edges.append((i, a, b))
    for i, a, b in glass_edges:
        e, nrm, L = edge_frame(a, b)
        s0, s1 = 0.1, L - 0.1
        if abs(a[1] - b[1]) < 1e-6 and a[1] < 12 and b[0] > a[0]: s1 = L - 0.4       # exterior iPs2 (south return) ends 0.4 short
        nmod = max(1, round((s1 - s0) / 1.2)); du = (s1 - s0) / nmod
        for k in range(nmod + 1):
            s = s0 + k * du
            pu, pv = a[0] + e[0] * s, a[1] + e[1] * s
            fl = floor_at(pu + nrm[0] * 0.3)
            for y0, y1 in ((max(fl, LO[0]), LO[1]), (UP[0], UP[1])):
                pg.add('dark_metal', band(G, f'WA_mul_{i}_{k}', M['dark_metal'], a, b, MUL_D[0], MUL_D[1], y0, y1, s - MUL_W / 2, s + MUL_W / 2))
        # sill trim (floor level), head trim (6.8 .. ceiling), base trim on the mezzanine / band top
        # split the ground sill where the floor level changes (north face crosses both tiers)
        cuts = [0.0, L]
        for uu in (mid_u0 + 0.5,):
            if (a[0] - uu) * (b[0] - uu) < 0: cuts.insert(1, (uu - a[0]) / e[0])
        for c0, c1 in zip(cuts, cuts[1:]):
            um = a[0] + e[0] * (c0 + c1) / 2 + nrm[0] * 0.3
            fl = floor_at(um)
            pg.add('dark_metal', band(G, f'WA_sill_{i}_{c0:.0f}', M['dark_metal'], a, b, MUL_D[0], 0.33, fl, fl + 0.08, c0, c1))
        pg.add('trim_white', band(G, f'WA_head_{i}', M['trim_white'], a, b, MUL_D[0], 0.4, UP[1], Yc, 0, L))
        # slab band: under the mezzanine a dropped soffit 3.6-4.0 (the slab itself carries 4.0-4.3); elsewhere a 3.6-4.3 spandrel
        mid_pt = (a[0] + e[0] * L / 2 + nrm[0] * 0.5, a[1] + e[1] * L / 2 + nrm[1] * 0.5)
        under_mezz = G.pip(mid_pt[0], mid_pt[1], mez_poly)
        if under_mezz:
            pg.add('ceiling', band(G, f'WA_band_{i}', M['ceiling'], a, b, MUL_D[0], 0.6, LO[1], SLAB[0], 0, L))
            pg.add('dark_metal', band(G, f'WA_msill_{i}', M['dark_metal'], a, b, MUL_D[0], 0.33, Ymez, Ymez + 0.08, 0, L))
        else:
            pg.add('ceiling', band(G, f'WA_band_{i}', M['ceiling'], a, b, MUL_D[0], 0.45, LO[1], UP[0], 0, L))
            pg.add('dark_metal', band(G, f'WA_bsill_{i}', M['dark_metal'], a, b, 0.45, 0.5, UP[0] - 0.05, UP[0] + 0.03, 0, L))
    pg.done()
    # COL_ along the inner glass lines, with the door gap in the west face (head COL above the door)
    for i in range(len(inner)):
        a, b = inner[i], inner[(i + 1) % len(inner)]
        if abs(a[0] - east_u) < 1e-6 and abs(b[0] - east_u) < 1e-6: continue     # u = 0 line: open (bulkhead COL above 4.2)
        e, nrm, L = edge_frame(a, b)
        gaps = []
        if abs(a[0] - b[0]) < 1e-6 and abs(a[0] - (dr['u'] + IN_WALL)) < 0.05:
            sd = (dr['v'] - a[1]) / e[1]
            gaps.append((sd - dr['w'] / 2 - 0.1, sd + dr['w'] / 2 + 0.1))
        prev = 0.0
        for k, (g0, g1) in enumerate(sorted(gaps) + [(L, L)]):
            if g0 - prev > 0.05:
                band(G, f'COL_WA_glass_{i}_{k}', None, a, b, -0.2, 0.0, 0.0, Yc, prev, g0)
            if g1 > g0:
                band(G, f'COL_WA_glass_{i}_head{k}', None, a, b, -0.2, 0.0, dr['y'] + dr['h'] + 0.3, Yc, g0, g1)
            prev = g1

    # ---------------------------------------------------------------- 2b. door frames: gameplay door (west face) + 2 end-face pairs
    pd = Parts('WA_doors')
    def door_pair(tag, a, b, s_c, w, fl, glass_leaves, bar_y=None):
        h = 2.4
        bar_y = fl + 0.95 if bar_y is None else bar_y
        for s0_, s1_ in ((s_c - w / 2 - 0.08, s_c - w / 2), (s_c + w / 2, s_c + w / 2 + 0.08), (s_c - 0.03, s_c + 0.03)):
            pd.add('dark_metal', band(G, f'WA_dj_{tag}_{s0_:.1f}', M['dark_metal'], a, b, 0.26, 0.36, fl, fl + h, s0_, s1_))
        pd.add('dark_metal', band(G, f'WA_dh_{tag}', M['dark_metal'], a, b, 0.26, 0.36, fl + h, fl + h + 0.1, s_c - w / 2 - 0.08, s_c + w / 2 + 0.08))
        for sgn in (-1, 1):
            pd.add('steel', band(G, f'WA_dbar_{tag}_{sgn}', M['steel'], a, b, 0.36, 0.42, bar_y, bar_y + 0.05, s_c + sgn * (w / 2 - 0.1) - 0.45 * (sgn > 0), s_c + sgn * (w / 2 - 0.1) + 0.45 * (sgn < 0)))
            if glass_leaves:
                lo_, hi_ = sorted((s_c + sgn * 0.03, s_c + sgn * w / 2))
                pd.add('glass', band(G, f'WA_dleaf_{tag}_{sgn}', M['glass'], a, b, 0.3, 0.31, fl, fl + h, lo_, hi_))
    for i, a, b in glass_edges:
        e, nrm, L = edge_frame(a, b)
        if abs(a[0] - b[0]) < 1e-6 and abs(a[0] - dr['u']) < 1e-6:                  # west face: gameplay door
            door_pair('west', a, b, (dr['v'] - a[1]) / e[1], dr['w'], Ylow, False)
        elif abs(a[1] - b[1]) < 1e-6 and min(a[0], b[0]) <= -11.0:                   # the two END faces (WP doors, u ~ -8.4)
            for uc in (-8.4,):
                door_pair(f'end{i}', a, b, (uc - a[0]) / e[0], 1.8, Ylow, True)
    pd.done()

    # ---------------------------------------------------------------- 3. open east side: bulkhead on u ~ 0 (main ceiling 4.2 -> 7.0)
    # (2026-12-18: the old west wall is open; shell builds the step face + rail on edge('west_edge'), circulation the steps)
    we = G.edge('west_edge')
    bv0, bv1 = min(we['a'][1], we['b'][1]), max(we['a'][1], we['b'][1])
    CLm = G.Y('L1_ceiling')        # r4: L1 ceiling / underside of the F1 slab (3.9); WA heights use wa_ceiling / floor1
    pw = Parts('WA_bulk')
    pw.add('wall_paint', G.ubox('WA_bulkhead', M['wall_paint'], east_u, we['a'][0], CLm + 0.03, Yc, bv0, bv1))
    pw.add('ceiling', G.ubox('WA_bulk_soffit', M['ceiling'], east_u, we['a'][0], CLm, CLm + 0.03, bv0, bv1))
    pw.add('trim_white', G.ubox('WA_bulk_edge', M['trim_white'], east_u - 0.02, east_u + 0.03, CLm - 0.06, CLm + 0.03, bv0, bv1))
    pw.done()
    G.ubox('COL_WA_bulkhead', None, east_u, we['a'][0], CLm, Yc, bv0, bv1)   # also closes F1 on the old wall line (r4)

    # ---------------------------------------------------------------- 3b. r4: west_edge step face (0.45, faces +u) + glass rail
    # on the WA side; the WA middle tier (0.6) is the upper side, the L1 floor under the F1 west strip (0.15) the lower side.
    # Open only at gap_v (wa_quad_n, circulation); wa_quad_s is withdrawn, so that gap is closed.
    eu = we['a'][0]
    Ylo_e = G.Y(we['h_from'])
    gaps = sorted(tuple(g) for g in we.get('gap_v', []))
    runs, cur = [], bv0
    for g0, g1 in gaps:
        if g0 > cur: runs.append((cur, g0))
        cur = max(cur, g1)
    if cur < bv1: runs.append((cur, bv1))
    pe = Parts('WA_edge')
    pe.add('trim_white', G.ubox('WA_edge_face', M['trim_white'], eu, eu + 0.02, Ylo_e, Ymid - 0.03, bv0, bv1))
    for k, (r0, r1) in enumerate(runs):
        pe.add('dark_metal', G.ubox(f'WA_edge_nose{k}', M['dark_metal'], eu - 0.05, eu + 0.02, Ymid - 0.03, Ymid + 0.005, r0, r1))
        pe.add('glass', G.ubox(f'WA_edge_glass{k}', M['glass'], eu - 0.14, eu - 0.128, Ymid, Ymid + RAIL_H - 0.05, r0 + 0.04, r1 - 0.04))
        pe.add('steel', G.ubox(f'WA_edge_rail{k}', M['steel'], eu - 0.164, eu - 0.104, Ymid + RAIL_H - 0.05, Ymid + RAIL_H, r0 + 0.02, r1 - 0.02))
        L_ = r1 - r0; npost = max(1, round(L_ / 2.4))
        for q in range(npost + 1):
            sv = r0 + 0.04 + (L_ - 0.08) * q / npost
            pe.add('steel', G.ubox(f'WA_edge_post{k}_{q}', M['steel'], eu - 0.16, eu - 0.11, Ymid, Ymid + RAIL_H - 0.05, sv - 0.025, sv + 0.025))
        # COL from L1 so it also stops a player on the lower side (the 0.45 face alone is a step-up)
        G.ubox(f'COL_WA_edge{k}', None, eu - 0.2, eu, 0.0, Ymid + RAIL_H + 0.1, r0, r1)
    pe.done()

    # ---------------------------------------------------------------- 4. mezzanine: slab, floor, fascia, balustrade, WALK, COL
    pm = Parts('WA_mezz')
    pm.add('ceiling', G.uprism('WA_mz_slab', M['ceiling'], mez_poly, SLAB[0], Ymez - 0.02))
    pm.add('carpet', G.uprism('WA_mz_floor', M['carpet'], mez_poly, Ymez - 0.02, Ymez))
    G.ubox('WALK_WA_mezz_main', None, mu0, edge_u, Ymez - 0.1, Ymez, mv0, mv1)
    G.ubox('WALK_WA_mezz_strip', None, edge_u, east_u, Ymez - 0.1, Ymez, land_v, mv1)
    # open edges: (axis, fixed, a0, a1) ; u-edge along v at u = edge_u, v-edges along u
    south_open_u0 = inner[[k for k, p in enumerate(inner) if abs(p[1] - mv0) < 0.05 and p[0] > mu0 + 1][0]][0]   # re-entrant corner (-4.2)
    open_edges = [('u', edge_u, mv0, land_v), ('v', land_v, edge_u, su0), ('v', land_v, su1, east_u), ('v', mv0, south_open_u0, edge_u)]
    piers = [(c[0], c[1]) for c in cols]
    for k, (ax, fx, a0, a1) in enumerate(open_edges):
        # edge fascia (brief: trim_white; photo: light grey band under the glass), proud of the slab edge by 0.03
        if ax == 'u':
            pm.add('trim_white', G.ubox(f'WA_mz_fascia{k}', M['trim_white'], fx - 0.01, fx + 0.04, SLAB[0] - 0.2, Ymez + 0.04, a0, a1))
        else:
            # both v-edges have the slab on their +v side and the void on -v
            pm.add('trim_white', G.ubox(f'WA_mz_fascia{k}', M['trim_white'], a0, a1, SLAB[0] - 0.2, Ymez + 0.04, fx - 0.04, fx + 0.01))
        # balustrade runs, split at the piers
        runs = [(a0, a1)]
        if ax == 'u':
            for pu, pv in piers:
                if abs(pu - fx) < 0.5:
                    runs = [r for rr in runs for r in ((rr[0], min(rr[1], pv - PIER / 2)), (max(rr[0], pv + PIER / 2), rr[1])) if r[1] - r[0] > 0.05]
        for j, (r0, r1) in enumerate(runs):
            t = 0.012
            if ax == 'u':
                g = (fx - 0.05 - t, fx - 0.05, Ymez, Ymez + RAIL_H - 0.05, r0 + 0.02, r1 - 0.02)
                rl = (fx - 0.08, fx - 0.02, Ymez + RAIL_H - 0.05, Ymez + RAIL_H, r0, r1)
                col = (fx - 0.12, fx - 0.0, Ymez, Ymez + RAIL_H + 0.1, r0, r1)
            else:
                c = fx + 0.05
                g = (r0 + 0.02, r1 - 0.02, Ymez, Ymez + RAIL_H - 0.05, c - t / 2, c + t / 2)
                rl = (r0, r1, Ymez + RAIL_H - 0.05, Ymez + RAIL_H, c - 0.03, c + 0.03)
                col = (r0, r1, Ymez, Ymez + RAIL_H + 0.1, c - 0.06, c + 0.06)
            pm.add('glass', G.ubox(f'WA_bal_g{k}_{j}', M['glass'], g[0], g[1], g[2], g[3], g[4], g[5]))
            pm.add('steel', G.ubox(f'WA_bal_r{k}_{j}', M['steel'], rl[0], rl[1], rl[2], rl[3], rl[4], rl[5]))
            G.ubox(f'COL_WA_bal{k}_{j}', None, col[0], col[1], col[2], col[3], col[4], col[5])
            # steel posts at ~2.4 m (photo: a few vertical posts with clamps)
            L_ = r1 - r0; npost = max(1, round(L_ / 2.4))
            for q in range(npost + 1):
                s = r0 + 0.04 + (L_ - 0.08) * q / npost
                if ax == 'u':
                    pm.add('steel', G.ubox(f'WA_bal_p{k}_{j}_{q}', M['steel'], fx - 0.09, fx - 0.04, Ymez, Ymez + RAIL_H - 0.05, s - 0.025, s + 0.025))
                else:
                    pm.add('steel', G.ubox(f'WA_bal_p{k}_{j}_{q}', M['steel'], s - 0.025, s + 0.025, Ymez, Ymez + RAIL_H - 0.05, rl[4] - 0.01, rl[5] + 0.01))
    pm.done()

    # ---------------------------------------------------------------- 5. ceiling 7.0 + lights, soffit lights under the mezzanine
    pc = Parts('WA_ceil')
    pc.add('ceiling', G.uprism('WA_ceiling', M['ceiling'], inner, Yc, Yc + 0.05))
    k = 0
    # double-height zone (east of the mezz edge) : downlights on a 2.4 m pitch + 2 linear slot diffusers along v
    dh_u = [edge_u + 0.9, (edge_u + east_u) / 2 + 0.45, east_u - 0.7]
    v = mid_v0 + 1.2
    while v < mv1 - 0.5:
        for uu in dh_u[::2]:
            if uu > mid_u0 + 0.4 or v > mv0:
                pc.add('light', G.uprism(f'WA_dl{k}', M['light'], circle(uu, v, 0.13), Yc - 0.02, Yc)); k += 1
        v += 2.4
    for uu in (edge_u + 0.5, east_u - 0.4):
        pc.add('dark_metal', G.ubox(f'WA_slot{uu:.1f}', M['dark_metal'], uu - 0.04, uu + 0.04, Yc - 0.01, Yc, mid_v0 + 0.8, land_v - 0.3))
    # mezzanine level (ceiling 7.0 over the mezz) and ground floor soffit (4.0) : 2.4 x 2.4 grid
    for y_c, tag in ((Yc, 'm'), (SLAB[0], 's')):
        uu = mu0 + 1.0
        while uu < edge_u - 0.4:
            v = mv0 + 1.0
            while v < mv1 - 0.4:
                pc.add('light', G.uprism(f'WA_dl{tag}{k}', M['light'], circle(uu, v, 0.13), y_c - 0.02, y_c)); k += 1
                v += 2.4
            uu += 2.4
        # one linear diffuser parallel to the mezz edge on each level
        pc.add('dark_metal', G.ubox(f'WA_slot_{tag}', M['dark_metal'], edge_u - 1.2, edge_u - 1.12, y_c - 0.01, y_c, mv0 + 0.8, mv1 - 0.8))
    pc.done()

    # ---------------------------------------------------------------- 6. three red mid-house piers (floor to 7.0) with white reveals
    pp = Parts('WA_pier')
    for j, (pu, pv) in enumerate(piers):
        h0 = Ylow
        pp.add('neu_red', G.ubox(f'WA_pier{j}', M['neu_red'], pu - PIER / 2, pu + PIER / 2, h0, Yc, pv - PIER / 2, pv + PIER / 2))
        for y in (2.0, 3.4, 5.7):    # horizontal white reveal lines (photo)
            pp.add('trim_white', G.ubox(f'WA_pier{j}_r{y}', M['trim_white'], pu - PIER / 2 - 0.006, pu + PIER / 2 + 0.006, y, y + 0.025,
                                        pv - PIER / 2 - 0.006, pv + PIER / 2 + 0.006))
        for cu in (-1, 1):           # vertical white corner reveals
            for cv in (-1, 1):
                x0 = pu + cu * PIER / 2; y0_ = pv + cv * PIER / 2
                pp.add('trim_white', G.ubox(f'WA_pier{j}_c', M['trim_white'], x0 - 0.016, x0 + 0.016, h0, Yc, y0_ - 0.016, y0_ + 0.016))
        G.ubox(f'COL_WA_pier{j}', None, pu - PIER / 2, pu + PIER / 2, 0.0, Yc, pv - PIER / 2, pv + PIER / 2)
    pp.done()

    # ---------------------------------------------------------------- 7. front: big screen + 3-riser podium (bottom tier, west glass)
    # NOTE: brief says screen centred v 28.8, but the gameplay door (v 27.6, in-point 1.2 m inside) sits right behind it;
    # moved north of the door so the in-point is clear (logged in addition-notes.md).
    sc_v = dr['v'] + dr['w'] / 2 + 1.6 + 2.0            # centre v (screen 4.0 wide starts 1.6 m north of the door leaf)
    sc_u = lu0 + 0.5
    ps = Parts('WA_front')
    ps.add('screen', G.ubox('WA_screen', M['screen'], sc_u, sc_u + 0.06, 1.4, 3.7, sc_v - 2.0, sc_v + 2.0))
    ps.add('dark_metal', G.ubox('WA_screen_fr', M['dark_metal'], sc_u - 0.04, sc_u + 0.0, 1.35, 3.75, sc_v - 2.05, sc_v + 2.05))
    for dv in (-1.6, 1.6):
        ps.add('dark_metal', G.ubox(f'WA_screen_rod{dv}', M['dark_metal'], sc_u - 0.02, sc_u + 0.0, 3.75, SLAB[0], sc_v + dv - 0.015, sc_v + dv + 0.015))
    G.ubox('COL_WA_screen', None, sc_u - 0.04, sc_u + 0.06, 1.4, 3.75, sc_v - 2.05, sc_v + 2.05)
    # podium: platform 0.45 above the bottom tier, 3 risers toward +u
    pv0, pv1 = sc_v - 2.3, sc_v + 2.3
    plat_u1 = lu0 + 1.5
    rise = 0.15; tread = 0.3
    ps.add('wood', G.ubox('WA_pod', M['wood'], lu0, plat_u1, Ylow, Ylow + 3 * rise, pv0, pv1))
    G.ubox('WALK_WA_pod', None, lu0, plat_u1, Ylow, Ylow + 3 * rise, pv0, pv1)
    for r in range(1, 3):
        uu0 = plat_u1 + (r - 1) * tread
        ps.add('wood', G.ubox(f'WA_pod_s{r}', M['wood'], uu0, uu0 + tread, Ylow, Ylow + (3 - r) * rise, pv0, pv1))
        G.ubox(f'WALK_WA_pod_s{r}', None, uu0, uu0 + tread, Ylow, Ylow + (3 - r) * rise, pv0, pv1)
    # lectern on the podium
    ps.add('wood', G.ubox('WA_lectern', M['wood'], plat_u1 - 0.7, plat_u1 - 0.2, Ylow + 0.45, Ylow + 0.45 + 1.1, sc_v + 1.0, sc_v + 1.6))
    G.ubox('COL_WA_lectern', None, plat_u1 - 0.7, plat_u1 - 0.2, Ylow + 0.45, Ylow + 1.55, sc_v + 1.0, sc_v + 1.6)
    # mezzanine projection screen on the south end (faces +v)
    ps.add('trim_white', G.ubox('WA_mz_screen', M['trim_white'], -9.0, -6.0, Ymez + 0.8, Ymez + 2.5, mv0 + 0.12, mv0 + 0.15))
    ps.add('dark_metal', G.ubox('WA_mz_screen_box', M['dark_metal'], -9.1, -5.9, Ymez + 2.5, Ymez + 2.62, mv0 + 0.08, mv0 + 0.2))
    ps.add('dark_metal', G.ubox('WA_projector', M['dark_metal'], -7.8, -7.2, Yc - 0.45, Yc - 0.25, mv0 + 7.0, mv0 + 7.5))
    ps.add('dark_metal', G.ubox('WA_projector_rod', M['dark_metal'], -7.52, -7.48, Yc - 0.25, Yc, mv0 + 7.23, mv0 + 7.27))
    ps.done()

    # ---------------------------------------------------------------- 8. furniture (linked duplicates)
    red_round = make_round_set(bk, M, 'WA_set_round_red', M['neu_red'])
    white_round = make_round_set(bk, M, 'WA_set_round_white', M['trim_white'])
    two_top = make_rect_set(bk, M, 'WA_set_2top', M['trim_white'], 0.75, 0.75, 1)
    lounge = make_lounge(bk, M, 'WA_set_lounge')
    mid_long = make_rect_set(bk, M, 'WA_set_long', M['accent_green'], 1.2, 0.76, 2)
    mez_long = make_rect_set(bk, M, 'WA_set_mzlong', M['wood'], 2.4, 0.76, 4)
    high_round = make_round_set(bk, M, 'WA_set_high', M['trim_white'], r=0.4, chairs=3, high=True)

    def table(proto, tag, u, v, y, hu, hv, ty=0.75, extra=0.0):
        place(G, proto, f'WA_{tag}', u, v, y, extra)
        G.ubox(f'COL_WA_{tag}', None, u - hu, u + hu, y, y + ty, v - hv, v + hv)

    clear = lambda u, v: not (lu0 - 0.1 < u < lu0 + 2.2 and dr['v'] - 1.8 < v < dr['v'] + 1.8)   # door in-point zone
    # r4.1: the WA door lands directly on the bottom tier (L1 0.15, no landing/steps): keep >= 1.5 m clear inside the door
    # leaf (u lu0 .. lu0 + 1.5, v over the leaf width) of any furniture incl. chairs (reach `ext`)
    keep_u1, keep_v = lu0 + 1.5, (dr['v'] - dr['w'] / 2, dr['v'] + dr['w'] / 2)
    free = lambda u, v, ext: not (u - ext < keep_u1 and v + ext > keep_v[0] and v - ext < keep_v[1])
    # and a straight aisle on the door axis from the door to the tier steps (table COL clear of the leaf width)
    aisle = lambda v, hv: not (v + hv > keep_v[0] and v - hv < keep_v[1])
    # bottom tier: row A (red rounds, by the tier edge), row B (white rounds), 2-tops along the west glass, 2 lounge clusters
    span = lv1 - lv0
    ua, ub, uc_ = tu0 - 1.1, (lu0 + tu0) / 2 + 0.2, lu0 + 0.75
    for j in range(7):
        v = lv0 + 1.9 + j * (span - 3.6) / 6
        if not (free(ua, v, 1.0) and aisle(v, 0.55)): continue
        table(red_round, f'rt_a{j}', ua, v, Ylow, 0.55, 0.55)
    for j in range(6):
        v = lv0 + 3.6 + j * (span - 7.0) / 5
        if not (free(ub, v, 1.0) and aisle(v, 0.55)): continue    # r4.1: rt_b2 dropped (door aisle)
        table(white_round, f'rt_b{j}', ub, v, Ylow, 0.55, 0.55)
    two_vs = [v for v in [lv0 + 4.9 + 1.9 * j for j in range(12)] if clear(uc_, v) and not (pv0 - 0.6 < v < pv1 + 0.6) and v < lv1 - 4.6]
    two_vs = [v for v in two_vs if free(uc_, v, 0.8)]
    for j, v in enumerate(two_vs):
        table(two_top, f'tt{j}', uc_, v, Ylow, 0.38, 0.38)
    for j, v in enumerate((lv0 + 3.0, lv1 - 3.0)):
        place(G, lounge, f'WA_lounge{j}', lu0 + 1.4, v, Ylow)
        G.ubox(f'COL_WA_lounge{j}', None, lu0 + 1.0, lu0 + 1.8, Ylow, Ylow + 0.45, v - 0.4, v + 0.4)
    # middle tier: 2 red rounds on the south return, long tables along v (tables run along u, WP existing set-up)
    for j, (uu, vv) in enumerate(((mid_u0 + 1.1, mid_v0 + 1.3), (east_u - 1.1, mid_v0 + 3.3))):
        table(red_round, f'rt_m{j}', uu, vv, Ymid, 0.55, 0.55)
    # 3 short tables (1.2 m along u) against the east side, chairs on their v sides only: keeps a >= 1.0 m aisle between
    # the piers (u -2.58) and the tables (u -1.55) from the tier steps to the stair, and >= 1.2 m clear before the stair foot
    lt_u1 = east_u + 0.1; lt_u0 = lt_u1 - 1.2          # u -1.4..-0.2: path at u -1.8 clears the table COL by the player radius
    lt_v1 = wstair['rect'][2] - 1.2 - 0.85            # last table centre: chairs (0.81) end >= 1.2 m before the stair foot
    for j in range(3):
        lv = lt_v1 - (2 - j) * 3.3
        table(mid_long, f'lt{j}', (lt_u0 + lt_u1) / 2, lv, Ymid, 0.6, 0.38)
    # mezzanine: 8 long tables (along u) + 4 high rounds along the balustrade
    for j in range(8):
        v = mv0 + 2.0 + j * (mv1 - mv0 - 4.0) / 7
        table(mez_long, f'mt{j}', (mu0 + edge_u) / 2 - 0.7, v, Ymez, 1.2, 0.38)
    for j, v in enumerate((mv0 + 4.8, mv0 + 12.3, mv0 + 19.1, mv1 - 1.6)):
        table(high_round, f'hr{j}', edge_u - 1.1, v, Ymez, 0.4, 0.4, ty=1.05)
