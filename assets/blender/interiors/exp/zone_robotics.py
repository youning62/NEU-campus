"""EXP interior zone: robotics high bay (prefix R_). Owner: robotics specialist. Brief: research/interiors/exp/zone-robotics.md (r2).
Geometry from plan.json r2 (fitted to the BPDA PNF 2019 L1/L2 plans): G.room('robotics') = u 0.54 .. E corner, v Gi .. 12.6;
furniture anchors 'robots', 'garage_door' (bifold), 'gantry_rails_u', 'gantry_v'; rooms ideation / seminar_f2 for the F2
fronts; the exterior Columbus door group (G.DOORS_EXT) for the glazing jog. Local constants are sizes only.
Reference photos (reference only, never committed): research/raw/interiors/exp/img/053123_AS_EXP_003.jpg, _004.jpg.
The player never enters the bay: it is seen from the stair hall (glass wall u 0.54), the F2 ideation (overlook glass on
v 12.6) and the street."""
import math


def build(bk, G, M, K):
    room = G.room('robotics')
    poly = G.rpoly(room)
    UW = min(p[0] for p in poly)                     # 0.54  west glass wall (stair hall)
    VN = max(p[1] for p in poly)                     # 12.6  north wall (labs_s / seminar_f2 / ideation)
    VC = min(p[1] for p in poly)                     # 1.95  Columbus Gi
    y0 = G.Y('ground'); yc = G.Y('ceil_g'); yf2 = G.Y('f2'); yf2c = G.Y('ceil_f2')
    ytop = G.Y('robotics_ceiling'); yrail = G.Y('crane_rail')
    ideation = G.room('ideation')['rect']; seminar = G.room('seminar_f2')['rect']
    UE_core = ideation[1]                            # 28.3  east of it the north wall is the stair core (full height)

    # facade line = room polygon minus its north edge: (0.54, 3.22) .. notch .. Columbus .. E corner .. (42.2, 12.6)
    i_nw = next(i for i, p in enumerate(poly) if abs(p[0] - UW) < 1e-6 and abs(p[1] - VN) < 1e-6)
    fac = poly[i_nw + 1:] + poly[:i_nw]
    if fac[0][0] > fac[-1][0]: fac = fac[::-1]
    u_ne = fac[-1][0]                                # 42.2: NE face at v = VN
    ui_w = _hits(G.RING_UV['Ui'], 0, UW, (VC - 1.0, VC + 1.0))[0]      # Ui at u = UW  (~0.54, 1.63)
    ui_n = _hits(G.RING_UV['Ui'], 1, VN, (u_ne, u_ne + 3.0))[0]        # Ui at v = VN  (~43.47, 12.6)
    ui = K.ring_part(G.RING_UV['Ui'], ui_w, ui_n)

    # bifold door + the exterior's (guessed) Columbus door group: the glazing jogs back behind it (brief r2)
    bf = G.F('garage_door')                          # [16.8, 22.12]
    ex = next(d for d in G.DOORS_EXT if d[0] == 'columbus')
    exu = G.UV(ex[1], ex[2])[0]; exw = ex[3] / 2 + 0.15             # exterior door centre u, half width incl. side jambs
    fg_v = VC - (1.95 - G.GROUND_IN)                 # Fg on the Columbus face (1.8)
    vj = round(fg_v + 0.7 + 0.2, 2)                  # 2.70: 0.2 m behind the exterior door posts (0.7 m behind Fg)
    j0 = min(bf[0], exu - exw - 0.25); j1 = exu + exw + 0.3        # 16.8 .. 25.6
    gl = _jog(fac, VC, j0, j1, vj)

    # ------------------------------------------------------------------ 1. floor, safety lines, anchor plates
    K.slab('R_floor', M['concrete'], poly, [], y0 - 0.3, y0)
    gu0, gu1 = G.F('gantry_rails_u'); gv0, gv1 = G.F('gantry_v')
    yl = (y0, y0 + 0.006); w = 0.1
    wa = (gu0 + 1.2, gu1 - 0.6, vj + 0.9, VN - 1.6)                 # marked work area under the gantry
    for nm, r in (('s', (wa[0], wa[1], wa[2], wa[2] + w)), ('n', (wa[0], wa[1], wa[3] - w, wa[3])),
                  ('w', (wa[0], wa[0] + w, wa[2], wa[3])), ('e', (wa[1] - w, wa[1], wa[2], wa[3])),
                  ('m', ((wa[0] + wa[1]) / 2 - 0.05, (wa[0] + wa[1]) / 2 + 0.05, wa[2], wa[3]))):
        G.ubox(f'R_line_{nm}', M['accent_yellow'], r[0], r[1], *yl, r[2], r[3])
    for i in range(10):                               # anchor plates in two rows
        pu = wa[0] + 2.0 + i * (wa[1] - wa[0] - 4.0) / 9
        for j, pv in enumerate((wa[2] + 1.2, wa[3] - 1.2)):
            G.ubox(f'R_anchor_{i}_{j}', M['sign_dark'], pu - 0.25, pu + 0.25, y0, y0 + 0.008, pv - 0.25, pv + 0.25)

    # ------------------------------------------------------------------ 2. facade glazing (0..4.94), ledge, Ui skin (5..9.3)
    s_bf = (_arc_at(gl, bf[0], vj), _arc_at(gl, bf[1], vj))       # bifold opening on the jogged line
    K.glazing('R_gl', M, gl, y0, 4.94, module=1.5, transoms=(3.1,), skip=[s_bf])
    G.ubox('R_post_ne', M['dark_metal'], u_ne - 0.15, u_ne, y0, ytop, VN - 0.15, VN)
    K.slab('R_ledge', M['dark_metal'], list(fac) + list(reversed(ui)), [], yc, yf2)
    G.ubox('R_ledge_jog', M['dark_metal'], j0, j1, yc, yf2, VC, vj + 0.12)
    K.glazing('R_up', M, ui, yf2, ytop, module=1.5, transoms=(7.0,))

    # ------------------------------------------------------------------ 3. bifold door (4 glass leaves, yellow frame) on v = vj
    bh = 4.2; fr = 0.12; dv0 = vj + 0.04; dv1 = dv0 + 0.08
    bw = bf[1] - bf[0]
    G.ubox('R_bf_head', M['dark_metal'], bf[0], bf[1], bh, 4.94, vj, vj + 0.14)
    for nm, (a, b) in (('l', (bf[0], bf[0] + fr)), ('r', (bf[1] - fr, bf[1]))):
        G.ubox(f'R_bf_jamb_{nm}', M['accent_yellow'], a, b, y0, bh, vj, vj + 0.16)
    G.ubox('R_bf_top', M['accent_yellow'], bf[0], bf[1], bh - fr, bh, vj, vj + 0.16)
    G.ubox('R_bf_sill', M['dark_metal'], bf[0], bf[1], y0, y0 + 0.03, vj, vj + 0.16)
    n_leaf = 4; lw = (bw - 2 * fr) / n_leaf
    for k in range(n_leaf):
        a = bf[0] + fr + k * lw; b = a + lw
        G.ubox(f'R_bf_glass_{k}', M['glass'], a + 0.05, b - 0.05, y0 + 0.1, bh - fr - 0.05, dv0 + 0.03, dv0 + 0.05)
        for jn, (p, q) in (('a', (a, a + 0.06)), ('b', (b - 0.06, b))):
            G.ubox(f'R_bf_st_{k}{jn}', M['accent_yellow'], p, q, y0 + 0.03, bh - fr, dv0, dv1)
        for r in range(1, 7):                        # section rails every 0.6 m
            yy = y0 + r * 0.6
            G.ubox(f'R_bf_rail_{k}_{r}', M['dark_metal'], a + 0.06, b - 0.06, yy - 0.025, yy + 0.025, dv0 + 0.01, dv1 - 0.01)
        G.ubox(f'R_bf_bot_{k}', M['accent_yellow'], a, b, y0 + 0.03, y0 + 0.1, dv0, dv1)
    G.ubox('R_bf_track', M['dark_metal'], bf[0], bf[1], bh - 0.02, bh + 0.1, vj + 0.14, vj + 0.3)

    # ------------------------------------------------------------------ 4. north wall v = VN
    t = 0.25
    span = UE_core - UW
    doors = [UW + span * f for f in (0.045, 0.18, 0.305, 0.565, 0.68, 0.825, 0.94)]   # PNF L1 lab-door swings (fractions)
    niche = (UW + span * 0.42, UW + span * 0.42 + 1.8)                                 # utility niche (photo 003 left)
    ops = sorted([(d - 0.5, d + 0.5, 2.4, 'door') for d in doors] + [(niche[0], niche[1], 2.9, 'niche')])
    cur = UW
    for i, (a, b, h, kind) in enumerate(ops):
        G.useg(f'R_nw_{i}', M['wall_dark'], (cur, VN), (a, VN), t, y0, yc, side=1)
        G.useg(f'R_nw_lint_{i}', M['wall_dark'], (a, VN), (b, VN), t, h, yc, side=1)
        for jn, (p, q) in (('l', (a, a + 0.07)), ('r', (b - 0.07, b))):     # white returns (photo 003)
            G.ubox(f'R_op{i}_trim_{jn}', M['wall_white'], p, q, y0, h, VN - 0.03, VN + t)
        G.ubox(f'R_op{i}_trim_t', M['wall_white'], a, b, h - 0.07, h, VN - 0.03, VN + t)
        if kind == 'niche':
            G.ubox('R_niche_back', M['wall_dark'], a, b, y0, h, VN + 0.6, VN + 0.7)
            for jn, (p, q) in (('l', (a, a + 0.05)), ('r', (b - 0.05, b))):
                G.ubox(f'R_niche_side_{jn}', M['wall_dark'], p, q, y0, h, VN + t, VN + 0.6)
            G.ubox('R_niche_top', M['wall_dark'], a, b, h - 0.05, h, VN + t, VN + 0.6)
            for s in range(6):
                yy = y0 + 0.15 + s * 0.42
                G.ubox(f'R_shelf_{s}', M['steel'], a + 0.12, b - 0.12, yy, yy + 0.03, VN + 0.1, VN + 0.58)
            for jn, uu in (('l', a + 0.14), ('r', b - 0.14)):
                G.ubox(f'R_shelf_post_{jn}', M['steel'], uu - 0.02, uu + 0.02, y0, y0 + 2.6, VN + 0.1, VN + 0.14)
        else:                                       # recessed closed lab door (dark leaf, lever, room plate)
            G.ubox(f'R_op{i}_leaf', M['sign_dark'], a + 0.07, b - 0.07, y0, h - 0.07, VN + 0.15, VN + 0.2)
            G.ubox(f'R_op{i}_handle', M['steel'], b - 0.25, b - 0.12, 1.0, 1.04, VN + 0.1, VN + 0.15)
            G.ubox(f'R_op{i}_plate', M['ceiling_white'], b + 0.12, b + 0.32, 1.45, 1.65, VN - 0.01, VN)
        cur = b
    G.useg('R_nw_end', M['wall_dark'], (cur, VN), (UE_core, VN), t, y0, yc, side=1)
    G.useg('R_core', M['wall_dark'], (UE_core, VN), (u_ne, VN), t, y0, ytop, side=1)          # stair core, full height
    G.useg('R_core_up', M['wall_dark'], (u_ne, VN), (ui_n[0] - 0.05, VN), 0.15, yc, ytop, side=1)
    G.ubox('R_alarm', M['accent_yellow'], UW + 1.0, UW + 1.15, 1.9, 2.05, VN - 0.05, VN)
    for i in range(5):                               # wall lights / speakers on the dark wall (photo 003)
        uu = UW + 4.0 + i * (span - 6.0) / 4
        K.cyl(f'R_wall_lamp_{i}', M['sign_dark'], uu, VN - 0.15, 0.12, 3.5, 3.8, seg=8)
    G.ubox('R_fascia', M['ceiling_white'], UW, UE_core, yc, yf2, VN - 0.15, VN + 0.05)      # F2 slab edge 4.6..5.0
    # seminar windows (u UW .. seminar u1): white sill 5..6.0, glass band 6.0..8.6, white head 8.6..9.1
    su1 = seminar[1]
    G.useg('R_sem_sill', M['wall_white'], (UW, VN), (su1, VN), 0.2, yf2, 6.0, side=1)
    G.useg('R_sem_head', M['wall_white'], (UW, VN), (su1, VN), 0.2, 8.6, yf2c, side=1)
    K.glazing('R_sem', M, [(UW, VN + 0.04), (su1, VN + 0.04)], 6.0, 8.6, module=1.5, depth=0.06)
    # ideation overlook: frameless glass 5..9.1, steel cap at guard height, thin butt joints
    o0, o1 = max(su1, ideation[0]), UE_core
    G.ubox('R_ovl_shoe', M['dark_metal'], o0, o1, yf2, yf2 + 0.08, VN - 0.02, VN + 0.08)
    G.ubox('R_ovl_glass', M['glass'], o0, o1, yf2 + 0.08, yf2c, VN + 0.02, VN + 0.04)
    G.ubox('R_ovl_cap', M['steel'], o0, o1, yf2 + 1.02, yf2 + 1.07, VN - 0.02, VN + 0.08)
    nj = max(1, round((o1 - o0) / 2.4))
    for i in range(1, nj):
        uu = o0 + i * (o1 - o0) / nj
        G.ubox(f'R_ovl_joint_{i}', M['dark_metal'], uu - 0.01, uu + 0.01, yf2 + 0.08, yf2c, VN + 0.015, VN + 0.045)
    G.ubox('R_ovl_post', M['dark_metal'], su1 - 0.05, su1 + 0.05, yf2, yf2c, VN - 0.02, VN + 0.2)
    G.ubox('R_n_head', M['ceiling_dark'], UW, UE_core, yf2c, ytop + 0.1, VN - 0.1, VN + 0.2)   # 9.1..9.4 closure
    K.col_seg('COL_R_n_g', (UW, VN), (u_ne, VN), y0, 3.0, 0.2, side=-1)
    K.col_seg('COL_R_n_f2', (UW, VN), (UE_core, VN), yf2, yf2 + 3.0, 0.2, side=-1)

    # ------------------------------------------------------------------ 5. west glass wall u = UW (stair hall), 0..9.1
    west = [(UW, VN), (UW, fac[0][1])]               # walking -v: thickness to the left = +u (into the bay)
    wd = [6.8, 9.6]                                  # PNF door swings (double glass doors, centre v)
    dw = 1.8; dh = 2.7
    K.glazing('R_wgl', M, west, y0, yf2c, module=1.5, transoms=(3.1, 4.8), skip=[(VN - c - dw / 2, VN - c + dw / 2) for c in wd])
    K.glazing('R_wgl_up', M, [(UW, fac[0][1]), (UW, ui_w[1])], yf2, yf2c, module=1.5, transoms=(7.0,))
    for k, c in enumerate(wd):
        a0, a1 = c - dw / 2, c + dw / 2
        for nm, (a, b) in (('l', (a0 + 0.04, c - 0.01)), ('r', (c + 0.01, a1 - 0.04))):
            G.ubox(f'R_wd{k}_gl_{nm}', M['glass'], UW + 0.04, UW + 0.06, y0 + 0.1, dh - 0.06, a, b)
            for jn, (p, q) in (('a', (a, a + 0.05)), ('b', (b - 0.05, b))):
                G.ubox(f'R_wd{k}_st_{nm}{jn}', M['dark_metal'], UW + 0.02, UW + 0.08, y0, dh, p, q)
            G.ubox(f'R_wd{k}_bot_{nm}', M['dark_metal'], UW + 0.02, UW + 0.08, y0, y0 + 0.1, a, b)
        for sd, uu in (('i', UW + 0.11), ('o', UW - 0.03)):
            for nm, vv in (('l', c - 0.12), ('r', c + 0.12)):
                G.ubox(f'R_wd{k}_pull_{sd}{nm}', M['steel'], uu - 0.015, uu + 0.015, 0.9, 1.9, vv - 0.015, vv + 0.015)
        for nm, (r0, r1) in (('head', (dh, dh + 0.08)), ('hd2', (3.1, 3.18)), ('hd3', (4.8, 4.88)), ('top', (yf2c - 0.08, yf2c))):
            G.ubox(f'R_wd{k}_{nm}', M['dark_metal'], UW, UW + 0.12, r0, r1, a0, a1)
        G.ubox(f'R_wd{k}_tr', M['glass'], UW + 0.04, UW + 0.06, dh + 0.08, yf2c - 0.08, a0, a1)
        for nm, vv in (('a', a0), ('b', a1)):
            G.ubox(f'R_wd{k}_jamb_{nm}', M['dark_metal'], UW, UW + 0.12, y0, yf2c, vv - 0.04, vv + 0.04)
    G.ubox('R_w_sign', M['sign_dark'], UW - 0.02, UW, 1.45, 1.8, wd[1] + 1.2, wd[1] + 2.4)
    G.utext('R_w_sign_t', M['light'], 'ROBOTICS HIGH BAY', UW - 0.025, wd[1] + 1.8, 1.57, (-1, 0), 0.09, depth=0.005)
    G.ubox('R_w_head', M['ceiling_dark'], UW - 0.1, UW + 0.12, yf2c, ytop + 0.1, ui_w[1] + 0.35, VN)
    G.ubox('R_w_post', M['dark_metal'], UW, UW + 0.12, y0, ytop, VN - 0.12, VN)
    K.col_seg('COL_R_w_g', (UW, VN), (UW, fac[0][1]), y0, 3.0, 0.2, side=1)
    K.col_seg('COL_R_w_f2', (UW, VN), (UW, ui_w[1]), yf2, yf2 + 3.0, 0.2, side=1)

    # ------------------------------------------------------------------ 6. ceiling 9.3: black deck, joists, ducts, trays, lights
    K.slab('R_ceiling', M['ceiling_dark'], list(ui) + [(UW, VN)], [], ytop, ytop + 0.1)
    for i in range(13):                               # deck joists along v
        uu = UW + 1.2 + i * 3.4
        hs = _hits(ui, 0, uu, (-5.0, VN), closed=False)
        if not hs: continue
        vs = min(p[1] for p in hs) + 0.4
        if vs > VN - 1.0: continue
        G.ubox(f'R_joist_{i}', M['ceiling_dark'], uu - 0.1, uu + 0.1, ytop - 0.2, ytop, vs, VN)
    # round ducts along u above the bridge (bridge top 8.85), grey pipe bundle, cable trays
    for i, vv in enumerate((4.6, 8.4)):
        _hcyl(G, K, f'R_duct_{i}', M['steel'], (UW + 0.3, vv), (gu1 + 3.0, vv), 0.22, ytop - 0.25, 12)
    for i, vv in enumerate((6.0, 6.22, 6.44)):
        _hcyl(G, K, f'R_pipe_{i}', M['steel'], (UW + 0.3, vv), (gu1 + 1.0, vv), 0.07, ytop - 0.3, 8)
    for i, vv in enumerate((3.4, 11.2)):
        G.ubox(f'R_tray_{i}', M['steel'], UW + 0.3, gu1 + 2.0, ytop - 0.33, ytop - 0.28, vv - 0.2, vv + 0.2)
    lights = [(UW + 5.0 + i * 9.0, vv) for i in range(4) for vv in (5.3, 10.0)]
    hb = K.cyl('R_hb_0', M['sign_dark'], lights[0][0], lights[0][1], 0.32, ytop - 0.3, ytop - 0.12, seg=12)
    hl = K.cyl('R_hbl_0', M['light'], lights[0][0], lights[0][1], 0.26, ytop - 0.32, ytop - 0.3, seg=12)
    x0, z0 = G.W(*lights[0])
    for i, (lu, lv) in enumerate(lights[1:], 1):     # linked duplicates of one fixture
        x, z = G.W(lu, lv)
        for o, nm in ((hb, 'R_hb_'), (hl, 'R_hbl_')):
            o2 = _dup(o, f'{nm}{i}'); o2.location.x += x - x0; o2.location.y += -(z - z0)

    # ------------------------------------------------------------------ 7. overhead gantry crane (runways along u, bridge spans v)
    rv_s, rv_n = gv0 + 0.8, gv1 - 0.56               # runway centre lines (v 2.42 / 12.0)
    rtop = yrail + 0.6
    ncol = 4                                         # PNF L1: 4 column ticks per runway (3 bays)
    c0 = max(gu0, fac[2][0] + 0.4)                   # first column clear of the entrance-notch glazing
    cu = [c0 + k * (gu1 - 1.5 - c0) / (ncol - 1) for k in range(ncol)]
    for nm, rv in (('s', rv_s), ('n', rv_n)):
        G.ubox(f'R_rw_{nm}', M['crane_yellow'], gu0, gu1, yrail, rtop, rv - 0.2, rv + 0.2)
        G.ubox(f'R_rw_rail_{nm}', M['dark_metal'], gu0, gu1, rtop, rtop + 0.06, rv - 0.04, rv + 0.04)
        for jn, (p, q) in (('a', (gu0, gu0 + 0.15)), ('b', (gu1 - 0.15, gu1))):
            G.ubox(f'R_rw_stop_{nm}{jn}', M['sign_dark'], p, q, rtop, rtop + 0.25, rv - 0.15, rv + 0.15)
        for i, uu in enumerate(cu):
            if nm == 's' and j0 - 0.3 < uu < j1 + 0.3: uu = j1 + 0.5          # not inside the door jog
            G.ubox(f'R_rwcol_{nm}{i}', M['wall_dark'], uu - 0.2, uu + 0.2, y0, yrail, rv - 0.2, rv + 0.2)
            G.ubox(f'R_rwcap_{nm}{i}', M['dark_metal'], uu - 0.25, uu + 0.25, yrail - 0.05, yrail, rv - 0.25, rv + 0.25)
            G.ubox(f'R_rwbase_{nm}{i}', M['dark_metal'], uu - 0.3, uu + 0.3, y0, y0 + 0.03, rv - 0.3, rv + 0.3)
    for i in range(8):                               # festoon loops along the north runway (photo 004)
        uu = gu0 + 1.0 + i * 0.45
        G.ubox(f'R_fest_r{i}', M['accent_yellow'], uu - 0.18, uu + 0.18, rtop - 0.7, rtop, rv_n - 0.3, rv_n - 0.25)
    # bridge line: PNF L1 x 940 ~ 70 % along the gantry (plan.json has no key for it: request in robotics-notes.md)
    bu = G.PLAN['furniture'].get('gantry_bridge_u', gu0 + 0.69 * (gu1 - gu0))
    bu = bu[0] if isinstance(bu, list) else bu
    gbot, gtop = rtop - 0.55, rtop + 0.35            # 0.9 m box girders hung between the end trucks (top 8.85)
    for nm, (a, b) in (('a', (bu - 0.95, bu - 0.45)), ('b', (bu + 0.45, bu + 0.95))):   # double box girder spanning v
        G.ubox(f'R_girder_{nm}', M['crane_yellow'], a, b, gbot, gtop, rv_s + 0.25, rv_n - 0.25)
    for nm, rv in (('s', rv_s), ('n', rv_n)):        # end trucks riding on the runway rails
        G.ubox(f'R_truck_{nm}', M['crane_yellow'], bu - 1.5, bu + 1.5, rtop + 0.06, gtop, rv - 0.25, rv + 0.25)
        for jn, uu in (('a', bu - 1.2), ('b', bu + 1.2)):
            G.ubox(f'R_wheel_{nm}{jn}', M['sign_dark'], uu - 0.2, uu + 0.2, rtop + 0.01, rtop + 0.2, rv - 0.12, rv + 0.12)
        G.ubox(f'R_motor_{nm}', M['sign_dark'], bu + 1.55, bu + 1.9, gbot + 0.1, gbot + 0.4, rv - 0.2, rv + 0.2)
    hv = rv_s + 3.6                                  # hoist trolley position along the bridge
    G.ubox('R_trolley', M['crane_yellow'], bu - 0.95, bu + 0.95, gtop - 0.1, gtop + 0.04, hv - 0.7, hv + 0.7)
    G.ubox('R_hoist', M['sign_dark'], bu - 0.4, bu + 0.4, gbot - 0.35, gtop - 0.1, hv - 0.6, hv + 0.6)
    G.ubox('R_hoist_drum', M['dark_metal'], bu - 0.25, bu + 0.25, gbot - 0.55, gbot - 0.35, hv - 0.5, hv + 0.5)
    yhook = 5.6
    for nm, dd in (('a', -0.08), ('b', 0.08)):
        G.ubox(f'R_rope_{nm}', M['steel'], bu - 0.012, bu + 0.012, yhook + 0.5, gbot - 0.55, hv + dd - 0.012, hv + dd + 0.012)
    G.ubox('R_hookblock', M['crane_yellow'], bu - 0.12, bu + 0.12, yhook, yhook + 0.55, hv - 0.2, hv + 0.2)
    G.ubox('R_hook', M['sign_dark'], bu - 0.05, bu + 0.05, yhook - 0.35, yhook, hv - 0.05, hv + 0.05)
    G.ubox('R_hook_tip', M['sign_dark'], bu - 0.05, bu + 0.05, yhook - 0.4, yhook - 0.3, hv - 0.05, hv + 0.15)
    fu = bu - 1.1                                    # festoon on the bridge: messenger wire + hanging loops
    G.ubox('R_fest_wire', M['steel'], fu - 0.015, fu + 0.015, gtop - 0.05, gtop - 0.02, rv_s + 0.3, rv_n - 0.3)
    for i in range(8):
        vv = rv_n - 0.6 - i * 0.42
        G.ubox(f'R_fest_a{i}', M['accent_yellow'], fu - 0.025, fu + 0.025, gtop - 0.75, gtop - 0.05, vv - 0.025, vv + 0.025)
        G.ubox(f'R_fest_b{i}', M['accent_yellow'], fu - 0.025, fu + 0.025, gtop - 0.75, gtop - 0.05, vv - 0.22, vv - 0.17)
        G.ubox(f'R_fest_u{i}', M['accent_yellow'], fu - 0.025, fu + 0.025, gtop - 0.8, gtop - 0.75, vv - 0.22, vv + 0.025)
    for nm, uu, fc in (('w', bu - 0.951, (-1, 0)), ('e', bu + 0.951, (1, 0))):   # "12 TON" + white label, both faces
        G.utext(f'R_ton_{nm}', M['sign_dark'], '12 TON', uu, rv_s + 2.0 if fc[0] > 0 else rv_n - 2.0, gbot + 0.28, fc, 0.32, depth=0.01)
        G.ubox(f'R_label_{nm}', M['ceiling_white'], uu - 0.004, uu + 0.004, gbot + 0.3, gbot + 0.6, hv + 0.2, hv + 1.7)
    G.ubox('R_radio', M['sign_dark'], bu - 0.95, bu - 0.8, gbot - 0.6, gbot - 0.05, rv_n - 1.6, rv_n - 1.3)

    # ------------------------------------------------------------------ 8. equipment (not enterable: visual only)
    (r1u, r1v), (r2u, r2v) = G.F('robots')
    # robot 1: wheeled mobile manipulator (base 1.0 x 0.7 x 0.5 + mast + 2-link arm)
    G.ubox('R_rb1_base', M['dark_metal'], r1u - 0.5, r1u + 0.5, 0.12, 0.5, r1v - 0.35, r1v + 0.35)
    G.ubox('R_rb1_bumper', M['accent_yellow'], r1u - 0.52, r1u + 0.52, 0.12, 0.2, r1v - 0.37, r1v + 0.37)
    for i, (du, dv) in enumerate([(-0.33, -0.36), (0.33, -0.36), (-0.33, 0.36), (0.33, 0.36)]):
        G.ubox(f'R_rb1_wheel{i}', M['sign_dark'], r1u + du - 0.13, r1u + du + 0.13, 0.0, 0.26, r1v + dv - 0.04, r1v + dv + 0.04)
    G.ubox('R_rb1_mast', M['steel'], r1u - 0.3, r1u - 0.15, 0.5, 1.4, r1v - 0.08, r1v + 0.08)
    G.ubox('R_rb1_arm1', M['ceiling_white'], r1u - 0.3, r1u + 0.25, 1.3, 1.42, r1v - 0.06, r1v + 0.06)
    G.ubox('R_rb1_arm2', M['ceiling_white'], r1u + 0.2, r1u + 0.32, 0.95, 1.42, r1v - 0.05, r1v + 0.05)
    G.ubox('R_rb1_grip', M['sign_dark'], r1u + 0.18, r1u + 0.34, 0.85, 0.95, r1v - 0.08, r1v + 0.08)
    G.ubox('R_rb1_screen', M['light'], r1u - 0.45, r1u - 0.3, 0.52, 0.62, r1v - 0.2, r1v + 0.2)
    # robot 2: yellow quadruped on a low test stand, inside a safety fence
    G.ubox('R_rb2_stand', M['dark_metal'], r2u - 0.7, r2u + 0.7, 0.0, 0.3, r2v - 0.45, r2v + 0.45)
    G.ubox('R_rb2_body', M['accent_yellow'], r2u - 0.45, r2u + 0.45, 0.78, 0.98, r2v - 0.16, r2v + 0.16)
    G.ubox('R_rb2_head', M['sign_dark'], r2u + 0.45, r2u + 0.58, 0.8, 0.94, r2v - 0.12, r2v + 0.12)
    for i, (du, dv) in enumerate([(-0.35, -0.2), (0.35, -0.2), (-0.35, 0.2), (0.35, 0.2)]):
        G.ubox(f'R_rb2_thigh{i}', M['sign_dark'], r2u + du - 0.05, r2u + du + 0.05, 0.55, 0.82, r2v + dv - 0.04, r2v + dv + 0.04)
        G.ubox(f'R_rb2_shin{i}', M['sign_dark'], r2u + du - 0.11, r2u + du - 0.03, 0.3, 0.58, r2v + dv - 0.035, r2v + dv + 0.035)
    fpts = [(r2u - 2.0, r2v - 2.0), (r2u - 2.0, r2v + 2.2), (r2u + 2.2, r2v + 2.2)]
    pi = 0
    for i in range(len(fpts) - 1):
        a, b = fpts[i], fpts[i + 1]
        G.useg(f'R_fence_mesh{i}', M['glass'], a, b, 0.015, 0.15, 1.35, side=1)   # wire mesh reads see-through
        G.useg(f'R_fence_rail{i}', M['accent_yellow'], a, b, 0.04, 1.35, 1.4, side=1)
        Ls = math.hypot(b[0] - a[0], b[1] - a[1]); n = max(1, round(Ls / 1.4))
        for k in range(n + (1 if i == len(fpts) - 2 else 0)):
            pu, pv = a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n
            G.ubox(f'R_fence_post{pi}', M['accent_yellow'], pu - 0.04, pu + 0.04, 0.0, 1.45, pv - 0.04, pv + 0.04); pi += 1
    X0, Z0 = G.W(0.0, 0.0)

    def place(objs, u, v):
        x, z = G.W(u, v)
        for o in objs:
            o.location.x += x - X0; o.location.y += -(z - Z0)

    # 3 workbenches along the north wall between lab doors (linked duplicates)
    bench = _bench(G, M, 'R_bench0')
    gaps = [(ops[i][1], ops[i + 1][0]) for i in range(len(ops) - 1) if ops[i + 1][0] - ops[i][1] > 2.4]
    b_u = [(a + b) / 2 for a, b in gaps][:3]
    sets = [bench] + [[_dup(o, f'R_bench{i}_{k}') for k, o in enumerate(bench)] for i in range(1, len(b_u))]
    for bu_, objs in zip(b_u, sets):
        place(objs, bu_, VN - 0.45)
    # 2 tool carts (linked)
    cart = _cart(G, M, 'R_cart0')
    carts = [cart, [_dup(o, f'R_cart1_{k}') for k, o in enumerate(cart)]]
    for objs, (cu_, cv_) in zip(carts, [(r1u + 2.2, r1v + 1.6), (r2u - 3.4, VN - 1.6)]):
        place(objs, cu_, cv_)
    # AV test platform (small autonomous vehicle) in the east part of the bay, beyond the gantry
    au, av = (gu1 + u_ne) / 2 - 0.5, (VC + VN) / 2 + 1.0
    G.ubox('R_av_body', M['ceiling_white'], au - 1.1, au + 1.1, 0.25, 0.75, av - 0.6, av + 0.6)
    G.ubox('R_av_cabin', M['glass'], au - 0.5, au + 0.6, 0.75, 1.15, av - 0.55, av + 0.55)
    G.ubox('R_av_roof', M['sign_dark'], au - 0.55, au + 0.65, 1.15, 1.2, av - 0.58, av + 0.58)
    K.cyl('R_av_lidar', M['sign_dark'], au + 0.05, av, 0.12, 1.2, 1.35, seg=10)
    G.ubox('R_av_stripe', M['accent_yellow'], au - 1.11, au + 1.11, 0.5, 0.56, av - 0.61, av + 0.61)
    for i, (du, dv) in enumerate([(-0.7, -0.6), (0.7, -0.6), (-0.7, 0.6), (0.7, 0.6)]):
        G.ubox(f'R_av_wheel{i}', M['sign_dark'], au + du - 0.25, au + du + 0.25, 0.0, 0.5, av + dv - 0.1, av + dv + 0.1)


# ---------------------------------------------------------------------- helpers
def _arc_at(pts, u, v):
    """arc length along a polyline to its point nearest (u, v)"""
    best = None; s = 0.0
    for i in range(len(pts) - 1):
        a, b = pts[i], pts[i + 1]; du, dv = b[0] - a[0], b[1] - a[1]; L2 = du * du + dv * dv
        if L2 < 1e-12: continue
        Ls = math.sqrt(L2); t = max(0.0, min(1.0, ((u - a[0]) * du + (v - a[1]) * dv) / L2))
        d = math.hypot(a[0] + du * t - u, a[1] + dv * t - v)
        if best is None or d < best[0] - 1e-9: best = (d, s + t * Ls)
        s += Ls
    return best[1]


def _jog(fac, vc, j0, j1, vj):
    """insert a set-back (v = vj) between u j0..j1 into the straight Columbus run (v = vc) of the facade polyline"""
    out = []
    for i, p in enumerate(fac):
        out.append(p)
        if i + 1 < len(fac):
            q = fac[i + 1]
            if abs(p[1] - vc) < 1e-6 and abs(q[1] - vc) < 1e-6 and p[0] < j0 < q[0]:
                out += [(j0, vc), (j0, vj), (j1, vj), (j1, vc)]
    return out


def _hits(R, fixed, val, rng, closed=True):
    """points where a ring/polyline crosses u = val (fixed=0) or v = val (fixed=1), other coordinate within rng"""
    out = []
    n = len(R) if closed else len(R) - 1
    for i in range(n):
        a, b = R[i], R[(i + 1) % len(R)]
        ka, kb = a[fixed], b[fixed]
        if ka != kb and (ka - val) * (kb - val) <= 0:
            t = (val - ka) / (kb - ka); o = 1 - fixed
            wv = a[o] + (b[o] - a[o]) * t
            if rng[0] <= wv <= rng[1]:
                out.append((val, wv) if fixed == 0 else (wv, val))
    return out


def _hcyl(G, K, name, mat, a, b, r, yc, seg=12):
    """horizontal round duct from plan point a to b at centre height yc (visible)."""
    from mathutils import Matrix
    import bmesh
    L = math.hypot(b[0] - a[0], b[1] - a[1])
    ring = [(r * math.cos(2 * math.pi * k / seg), r * math.sin(2 * math.pi * k / seg)) for k in range(seg)]
    o = K._mesh(name, mat, [(0.0, y, z) for y, z in ring] + [(L, y, z) for y, z in ring],
                [tuple(range(seg))[::-1], tuple(range(seg, 2 * seg))]
                + [(k, (k + 1) % seg, seg + (k + 1) % seg, seg + k) for k in range(seg)])
    x0, z0 = G.W(*a); x1, z1 = G.W(*b)
    ang = math.atan2(-(z1 - z0), x1 - x0)            # Blender: x = x, y = -z
    o.matrix_world = Matrix.Translation((x0, -z0, yc)) @ Matrix.Rotation(ang, 4, 'Z')
    bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(o.data); bm.free()
    return o


def _bench(G, M, pre):
    """workbench 2.0 x 0.8 x 0.9 at plan (0, 0) (caller translates); back panel on +v."""
    parts = [G.ubox(f'{pre}_top', M['wood'], -1.0, 1.0, 0.86, 0.92, -0.4, 0.4),
             G.ubox(f'{pre}_shelf', M['steel'], -0.95, 0.95, 0.2, 0.23, -0.35, 0.35),
             G.ubox(f'{pre}_back', M['steel'], -1.0, 1.0, 0.92, 1.7, 0.36, 0.4),
             G.ubox(f'{pre}_lamp', M['light'], -0.8, 0.8, 1.62, 1.66, 0.1, 0.36)]
    for k, (du, dv) in enumerate([(-0.95, -0.35), (0.95, -0.35), (-0.95, 0.35), (0.95, 0.35)]):
        parts.append(G.ubox(f'{pre}_leg{k}', M['steel'], du - 0.03, du + 0.03, 0.0, 0.86, dv - 0.03, dv + 0.03))
    return parts


def _cart(G, M, pre):
    parts = [G.ubox(f'{pre}_body', M['sign_dark'], -0.45, 0.45, 0.15, 1.0, -0.25, 0.25),
             G.ubox(f'{pre}_top', M['steel'], -0.47, 0.47, 1.0, 1.03, -0.27, 0.27),
             G.ubox(f'{pre}_handle', M['steel'], 0.45, 0.55, 0.9, 0.95, -0.2, 0.2),
             G.ubox(f'{pre}_wheels', M['dark_metal'], -0.4, 0.4, 0.0, 0.15, -0.2, 0.2)]
    for k in range(4):
        parts.append(G.ubox(f'{pre}_pull{k}', M['accent_yellow'], -0.3, 0.3, 0.3 + k * 0.18, 0.33 + k * 0.18, -0.26, -0.25))
    return parts


def _dup(o, name):
    import bpy
    o2 = o.copy(); o2.name = name; bpy.context.collection.objects.link(o2)
    return o2
