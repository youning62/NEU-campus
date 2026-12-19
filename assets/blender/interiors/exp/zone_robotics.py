"""EXP interior zone: robotics high bay (prefix R_). Owner: robotics specialist.
Brief: research/interiors/exp/zone-robotics.md. Everything is read from plan.json (G.room('robotics'), levels,
furniture anchors 'robots' / 'garage_door', exterior rings Gi / Ui); local constants are sizes only.
Reference photos (reference only): research/raw/interiors/exp/img/053123_AS_EXP_003.jpg, _004.jpg.
The player never enters the bay: it is seen from the lobby (glass wall u 30.3) and from F2 (overlook glass)."""
import math


def build(bk, G, M, K):
    room = G.room('robotics')
    poly = G.rpoly(room)
    us = [p[0] for p in poly]; vs = [p[1] for p in poly]
    UW = min(us)                         # 30.3  west boundary (glass wall to the lobby / F2 overlook)
    VN = max(vs)                         # 21.2  NW wall
    VC = min(vs)                         # 1.95  Columbus Gi
    y0 = G.Y('ground'); yc = G.Y('ceil_g'); yf2 = G.Y('f2'); yf2c = G.Y('ceil_f2')
    ytop = G.Y('robotics_ceiling'); yrail = G.Y('crane_rail')

    # NE end of the facade glazing = last poly point before the notch (vertex with max u)
    i_ne = max(range(len(poly)), key=lambda i: poly[i][0])
    ne = poly[i_ne]                                  # (43.79, 20.59)
    notch = [p for p in poly[i_ne + 1:] if p[1] < VN] + [(max(p[0] for p in poly[i_ne + 1:] if p[1] >= VN), VN)]
    notch = [ne] + notch                             # ne -> (42.39, 21.07) -> (42.32, 21.2)
    u_nw = notch[-1][0]                              # east end of the NW wall at ground level

    gi = K.ring_part(G.RING_UV['Gi'], (UW, VC), ne)
    # Ui upper skin: from u = UW on the Columbus face to where Ui crosses v = VN on the NE face
    ui = K.ring_part(G.RING_UV['Ui'], (UW, 0.7), (u_nw + 3.0, VN))
    ui = [(UW, ui[0][1])] + ui[1:]
    v_ui = ui[0][1]                                  # 0.7
    u_ui_n = ui[-1][0]                               # ~45.2 (Ui at v = VN)

    def line_len(pts):
        return sum(math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]) for i in range(len(pts) - 1))

    # ------------------------------------------------------------------ 1. floor + safety lines + anchor plates
    K.slab('R_floor', M['concrete'], poly, [], y0 - 0.3, y0)
    lu0, lu1, lv0, lv1 = UW + 1.7, UW + 9.3, 5.6, 18.6          # marked work area
    w = 0.1; yl = (y0, y0 + 0.006)
    for nm, r in (('s', (lu0, lu1, lv0, lv0 + w)), ('n', (lu0, lu1, lv1 - w, lv1)),
                  ('w', (lu0, lu0 + w, lv0, lv1)), ('e', (lu1 - w, lu1, lv0, lv1)),
                  ('aisle', (UW + 0.6, lu0 - 0.4, lv1 + 0.6, lv1 + 0.7))):
        G.ubox(f'R_line_{nm}', M['accent_yellow'], r[0], r[1], *yl, r[2], r[3])
    for i, (pu, pv) in enumerate([(lu0 + 1.5, 7.5), (lu0 + 4.5, 7.5), (lu0 + 1.5, 11.0), (lu0 + 4.5, 17.0),
                                  (lu0 + 6.5, 9.5), (lu0 + 1.5, 15.5)]):
        G.ubox(f'R_anchor_{i}', M['sign_dark'], pu - 0.25, pu + 0.25, y0, y0 + 0.008, pv - 0.25, pv + 0.25)

    # ------------------------------------------------------------------ 2. facade inner glazing (Gi 0..4.94) + ledge + Ui skin
    gd = G.F('garage_door')[0]                     # u range on the Columbus glazing
    s_gd = (gd[0] - UW, gd[1] - UW)                # arc length from (UW, VC) along the straight Columbus run
    K.glazing('R_gl', M, gi, y0, 4.94, module=1.5, transoms=(3.1,), skip=[s_gd])
    for nm, (pu, pv) in (('w', (UW, VC)), ('ne', ne)):   # corner posts where my glazing meets the neighbours
        G.ubox(f'R_post_{nm}', M['dark_metal'], pu, pu + 0.12 if nm == 'w' else pu - 0.15, y0, ytop, pv, pv + 0.12 if nm == 'w' else pv - 0.12)
    ledge = list(gi) + notch[1:] + list(reversed(ui))
    K.slab('R_ledge', M['dark_metal'], ledge, [], yc, yf2)
    K.glazing('R_up', M, ui, yf2, ytop, module=1.5, transoms=(7.0,))

    # ------------------------------------------------------------------ 3. glass garage door (u gd[0]..gd[1], 4.2 high)
    gw = gd[1] - gd[0]; gh = 4.2
    # door plane set back behind the start of the corner curve (garage_door u range runs ~1.1 m into the curve)
    gv0 = max(v for u, v in gi if u <= gd[1] + 0.3) + 0.1; gv1 = gv0 + 0.06
    fr = 0.12
    G.ubox('R_gd_glass', M['glass'], gd[0] + fr, gd[1] - fr, y0 + fr, gh - fr, gv0 + 0.02, gv0 + 0.04)
    for nm, r in (('l', (gd[0] - 0.02, gd[0] + fr, y0, yc)), ('r', (gd[1] - fr, gd[1] + 0.02, y0, yc))):   # jambs/tracks to 4.6
        G.ubox(f'R_gd_jamb_{nm}', M['accent_yellow'], r[0], r[1], r[2], r[3], gv0 - 0.06, gv1 + 0.04)
    G.ubox('R_gd_bot', M['accent_yellow'], gd[0], gd[1], y0, y0 + fr, gv0, gv1)
    G.ubox('R_gd_top', M['accent_yellow'], gd[0], gd[1], gh - fr, gh, gv0, gv1)
    G.ubox('R_gd_head', M['dark_metal'], gd[0] - 0.02, gd[1] + 0.02, gh, 4.94, gv0 - 0.06, gv1 + 0.04)   # header panel above
    k = 1
    while y0 + k * 0.6 < gh - fr - 0.1:            # section rails every 0.6 m
        yy = y0 + k * 0.6
        G.ubox(f'R_gd_rail_{k}', M['dark_metal'], gd[0] + fr, gd[1] - fr, yy - 0.03, yy + 0.03, gv0, gv1)
        k += 1
    for j in range(1, 4):                           # vertical stiles (4 lites wide)
        uu = gd[0] + j * gw / 4
        G.ubox(f'R_gd_stile_{j}', M['dark_metal'], uu - 0.03, uu + 0.03, y0 + fr, gh - fr, gv0, gv1)
    for nm, uu in (('l', gd[0] + 0.05), ('r', gd[1] - 0.05)):       # overhead tracks running into the bay
        G.ubox(f'R_gd_track_{nm}', M['dark_metal'], uu - 0.05, uu + 0.05, yc - 0.2, yc - 0.1, VC + 0.1, VC + 4.6)
    G.ubox('R_gd_opener', M['sign_dark'], (gd[0] + gd[1]) / 2 - 0.3, (gd[0] + gd[1]) / 2 + 0.3, yc - 0.35, yc - 0.05,
           VC + 4.0, VC + 4.6)

    # ------------------------------------------------------------------ 4a. NW wall (v VN) + notch wall, wall_dark 0..ceiling
    t = 0.3
    openings = [('niche', UW + 0.6, UW + 2.3, 2.9), ('doorA', UW + 2.8, UW + 4.4, 3.0), ('doorB', UW + 5.2, UW + 7.2, 3.2)]
    cur = UW
    for i, (nm, a, b, h) in enumerate(openings):
        G.useg(f'R_nw_{i}', M['wall_dark'], (cur, VN), (a, VN), t, y0, ytop, side=-1)   # side=-1: thickness to +v (outside)
        G.useg(f'R_nw_lint_{i}', M['wall_dark'], (a, VN), (b, VN), t, h, ytop, side=-1)
        # white trim frame (photo 003: white returns around the openings)
        for jn, (p, q) in (('l', (a, a + 0.08)), ('r', (b - 0.08, b))):
            G.ubox(f'R_{nm}_trim_{jn}', M['wall_white'], p, q, y0, h, VN - 0.03, VN + t)
        G.ubox(f'R_{nm}_trim_t', M['wall_white'], a, b, h - 0.08, h, VN - 0.03, VN + t)
        if nm == 'niche':                           # utility niche with steel shelving
            G.ubox('R_niche_back', M['wall_dark'], a, b, y0, h, VN + 0.6, VN + 0.7)
            for jn, (p, q) in (('l', (a, a + 0.05)), ('r', (b - 0.05, b))):
                G.ubox(f'R_niche_side_{jn}', M['wall_dark'], p, q, y0, h, VN + t, VN + 0.6)
            G.ubox('R_niche_top', M['wall_dark'], a, b, h - 0.05, h, VN + t, VN + 0.6)
            for s in range(6):
                yy = y0 + 0.15 + s * 0.42
                G.ubox(f'R_shelf_{s}', M['steel'], a + 0.12, b - 0.12, yy, yy + 0.03, VN + 0.1, VN + 0.58)
            for jn, uu in (('l', a + 0.14), ('r', b - 0.14)):
                G.ubox(f'R_shelf_post_{jn}', M['steel'], uu - 0.02, uu + 0.02, y0, y0 + 2.4, VN + 0.1, VN + 0.14)
        else:                                       # recessed closed dark door leaf(s)
            G.ubox(f'R_{nm}_leaf', M['sign_dark'], a + 0.08, b - 0.08, y0, h - 0.08, VN + 0.2, VN + 0.25)
            if b - a > 1.8:
                G.ubox(f'R_{nm}_meet', M['dark_metal'], (a + b) / 2 - 0.01, (a + b) / 2 + 0.01, y0, h - 0.08, VN + 0.18, VN + 0.2)
            G.ubox(f'R_{nm}_handle', M['steel'], b - 0.3, b - 0.27, 0.9, 1.6, VN + 0.14, VN + 0.2)
        cur = b
    G.useg('R_nw_end', M['wall_dark'], (cur, VN), (u_nw, VN), t, y0, ytop, side=-1)
    G.useg('R_nw_up', M['wall_dark'], (u_nw, VN), (u_ui_n - 0.05, VN), 0.15, yc, ytop, side=-1)   # above the notch to Ui
    for i in range(len(notch) - 1):                                                     # notch wall (ground)
        G.useg(f'R_notch_{i}', M['wall_dark'], notch[i], notch[i + 1], 0.15, y0, yc, side=1)
    # fire-alarm / wall lights like photo 003 (small details on the dark wall)
    G.ubox('R_alarm', M['accent_yellow'], UW + 0.3, UW + 0.45, 1.9, 2.05, VN - 0.05, VN)
    for i, uu in enumerate((UW + 2.6, UW + 4.8, UW + 7.6)):
        K.cyl(f'R_wall_lamp_{i}', M['sign_dark'], uu, VN - 0.15, 0.12, 3.6, 3.9, seg=8)
    K.col_seg('COL_R_nw', (UW, VN), (u_nw, VN), y0, 3.0, 0.2, side=-1)

    # ------------------------------------------------------------------ 4b. west side: lobby glass wall + fascia + F2 overlook
    dv0, dv1 = 8.0, 10.0                            # closed double glass door (brief)
    west = [(UW, VN), (UW, VC)]                     # walking -v: thickness to the left = +u (into the bay)
    K.glazing('R_wgl', M, west, y0, yc, module=1.5, transoms=(3.0,), skip=[(VN - dv1, VN - dv0)])
    dh = 3.0
    for nm, (a, b) in (('l', (dv0 + 0.04, dv0 + 0.98)), ('r', (dv0 + 1.02, dv1 - 0.04))):
        G.ubox(f'R_wdoor_gl_{nm}', M['glass'], UW + 0.04, UW + 0.06, y0 + 0.08, dh - 0.06, a, b)
        for jn, (p, q) in (('a', (a, a + 0.05)), ('b', (b - 0.05, b))):
            G.ubox(f'R_wdoor_st_{nm}{jn}', M['dark_metal'], UW + 0.02, UW + 0.08, y0, dh, p, q)
        G.ubox(f'R_wdoor_bot_{nm}', M['dark_metal'], UW + 0.02, UW + 0.08, y0, y0 + 0.1, a, b)
    for side, uu in (('i', UW + 0.1), ('o', UW - 0.04)):
        for nm, vv in (('l', dv0 + 0.88), ('r', dv0 + 1.12)):
            G.ubox(f'R_wdoor_pull_{side}{nm}', M['steel'], uu - 0.015, uu + 0.015, 0.9, 1.9, vv - 0.015, vv + 0.015)
    G.ubox('R_wdoor_head', M['dark_metal'], UW, UW + 0.12, dh, dh + 0.08, dv0, dv1)
    G.ubox('R_wdoor_tr', M['glass'], UW + 0.04, UW + 0.06, dh + 0.08, yc - 0.08, dv0, dv1)
    G.ubox('R_wdoor_hd2', M['dark_metal'], UW, UW + 0.12, yc - 0.08, yc, dv0, dv1)
    for nm, vv in (('a', dv0), ('b', dv1)):
        G.ubox(f'R_wdoor_jamb_{nm}', M['dark_metal'], UW, UW + 0.12, y0, yc, vv - 0.04, vv + 0.04)
    G.ubox('R_wdoor_sign', M['sign_dark'], UW - 0.02, UW, 1.45, 1.75, dv1 + 0.3, dv1 + 0.9)   # lobby-side room sign
    G.utext('R_wdoor_sign_t', M['light'], 'ROBOTICS', UW - 0.025, dv1 + 0.6, 1.55, (-1, 0), 0.1, depth=0.005)
    G.ubox('R_fascia', M['ceiling_white'], UW - 0.3, UW + 0.15, yc, yf2, VC, VN)               # F2 slab edge 4.6..5.0
    # F2 overlook: frameless glass 5.0..9.1, steel cap at guard height, header to the bay ceiling
    G.ubox('R_ovl_shoe', M['dark_metal'], UW - 0.02, UW + 0.1, yf2, yf2 + 0.08, v_ui, VN)
    G.ubox('R_ovl_glass', M['glass'], UW + 0.03, UW + 0.05, yf2 + 0.08, yf2c, v_ui, VN)
    G.ubox('R_ovl_cap', M['steel'], UW - 0.02, UW + 0.1, yf2 + 1.02, yf2 + 1.07, v_ui, VN)
    for i in range(1, int((VN - v_ui) / 2.4) + 1):  # butt joints (thin)
        vv = v_ui + i * (VN - v_ui) / (int((VN - v_ui) / 2.4) + 1)
        G.ubox(f'R_ovl_joint_{i}', M['dark_metal'], UW + 0.025, UW + 0.055, yf2 + 0.08, yf2c, vv - 0.01, vv + 0.01)
    G.ubox('R_ovl_head', M['ceiling_dark'], UW - 0.3, UW + 0.12, yf2c, ytop + 0.1, v_ui, VN)
    G.ubox('R_ovl_end', M['dark_metal'], UW, UW + 0.12, yc, ytop, v_ui, VC)                      # between Ui and Gi
    K.col_seg('COL_R_west_g', (UW, VN), (UW, VC), y0, 3.0, 0.2, side=1)
    K.col_seg('COL_R_west_f2', (UW, VN), (UW, v_ui), yf2, yf2 + 3.0, 0.2, side=1)

    # ------------------------------------------------------------------ 5. ceiling 9.3 (black deck), beams, ducts, trays, lights
    ceil = list(ui) + [(UW, VN)]
    K.slab('R_ceiling', M['ceiling_dark'], ceil, [], ytop, ytop + 0.1)
    for i, vv in enumerate((4.0, 8.5, 13.0, 17.5)):            # deck beams along u (above the crane)
        G.ubox(f'R_beam_{i}', M['ceiling_dark'], UW, UW + 11.0 if vv < 5 else UW + 12.0, ytop - 0.2, ytop, vv - 0.12, vv + 0.12)
    # big ducts: outside the crane envelope (Columbus side v < runway start and along the NW wall)
    rw_v0, rw_v1 = 5.0, 20.6                         # crane runway extent (east columns stay inside the curved glazing)
    duct = lambda name, a, b, r, yy, seg=12: _hcyl(G, K, name, M['steel'], a, b, r, yy, seg)
    duct('R_duct_c', (UW + 0.2, 3.3), (UW + 7.0, 3.3), 0.4, ytop - 0.55)
    duct('R_duct_c2', (UW + 0.2, 4.3), (UW + 6.0, 4.3), 0.25, ytop - 0.4)
    duct('R_duct_n', (UW + 0.2, VN - 0.45), (u_nw - 0.6, VN - 0.45), 0.3, ytop - 0.35)
    for i, uu in enumerate((UW + 1.6, UW + 1.9, UW + 2.2, UW + 6.8)):   # grey pipe bundle along v above the bridge
        duct(f'R_pipe_{i}', (uu, rw_v0 - 1.0), (uu, VN - 0.9), 0.08, ytop - 0.28, seg=8)
    for i, uu in enumerate((UW + 3.0, UW + 8.0)):                       # cable trays along v
        G.ubox(f'R_tray_{i}', M['steel'], uu - 0.2, uu + 0.2, ytop - 0.3, ytop - 0.24, rw_v0 - 1.5, VN - 0.3)
    for i, (uu, vv) in enumerate([(UW + 2.6, 6.5), (UW + 6.2, 6.5), (UW + 2.6, 11.0), (UW + 6.2, 15.0),
                                  (UW + 2.6, 18.5), (UW + 8.5, 11.0)]):
        K.cyl(f'R_hb_{i}', M['sign_dark'], uu, vv, 0.32, ytop - 0.3, ytop - 0.12, seg=12)
        K.cyl(f'R_hbl_{i}', M['light'], uu, vv, 0.26, ytop - 0.32, ytop - 0.3, seg=12)

    # ------------------------------------------------------------------ 6. 12-ton bridge crane
    ruw, rue = UW + 0.7, UW + 9.7                    # runway centre lines (u 31.0 / 40.0)
    rtop = yrail + 0.6
    cv = [rw_v0 + 0.2, 12.0, rw_v1 - 1.0]            # runway column stations (v)
    for nm, ru in (('w', ruw), ('e', rue)):
        G.ubox(f'R_rw_{nm}', M['crane_yellow'], ru - 0.2, ru + 0.2, yrail, rtop, rw_v0, rw_v1)
        G.ubox(f'R_rw_rail_{nm}', M['dark_metal'], ru - 0.04, ru + 0.04, rtop, rtop + 0.06, rw_v0, rw_v1)
        for i, vv in enumerate(cv):
            G.ubox(f'R_rwcol_{nm}{i}', M['wall_dark'], ru - 0.2, ru + 0.2, y0, yrail, vv - 0.2, vv + 0.2)
            G.ubox(f'R_rwcap_{nm}{i}', M['dark_metal'], ru - 0.25, ru + 0.25, yrail - 0.05, yrail, vv - 0.25, vv + 0.25)
            G.ubox(f'R_rwbase_{nm}{i}', M['dark_metal'], ru - 0.3, ru + 0.3, y0, y0 + 0.03, vv - 0.3, vv + 0.3)
            K.col_seg(f'COL_R_rwcol_{nm}{i}', (ru - 0.2, vv), (ru + 0.2, vv), y0, 3.0, 0.4, side=0)
        for jn, vv in (('a', rw_v0), ('b', rw_v1)):  # end stops
            G.ubox(f'R_rw_stop_{nm}{jn}', M['sign_dark'], ru - 0.15, ru + 0.15, rtop, rtop + 0.25, vv - 0.15 if jn == 'b' else vv,
                   vv if jn == 'b' else vv + 0.15)
    bv = 12.0                                         # bridge position (v)
    gbot, gtop = rtop - 0.5, rtop + 0.4             # girder 0.9 tall hung between the end trucks
    for nm, (a, b) in (('a', (bv - 0.95, bv - 0.45)), ('b', (bv + 0.45, bv + 0.95))):   # double box girder
        G.ubox(f'R_girder_{nm}', M['crane_yellow'], ruw + 0.25, rue - 0.25, gbot, gtop, a, b)
    for nm, ru in (('w', ruw), ('e', rue)):           # end trucks riding on the runway rails
        G.ubox(f'R_truck_{nm}', M['crane_yellow'], ru - 0.25, ru + 0.25, rtop + 0.06, gtop, bv - 1.5, bv + 1.5)
        for jn, vv in (('a', bv - 1.2), ('b', bv + 1.2)):
            G.ubox(f'R_wheel_{nm}{jn}', M['sign_dark'], ru - 0.12, ru + 0.12, rtop + 0.01, rtop + 0.2, vv - 0.2, vv + 0.2)
        G.ubox(f'R_motor_{nm}', M['sign_dark'], ru - 0.2 if nm == 'w' else ru - 0.2, ru + 0.2, gbot + 0.1, gbot + 0.4,
               bv + 1.55, bv + 1.9)
    # hoist trolley between the girders + hook block
    hu = UW + 4.2
    G.ubox('R_trolley', M['crane_yellow'], hu - 0.7, hu + 0.7, gtop - 0.1, gtop + 0.05, bv - 0.95, bv + 0.95)
    G.ubox('R_hoist', M['sign_dark'], hu - 0.6, hu + 0.6, gbot - 0.35, gtop - 0.1, bv - 0.4, bv + 0.4)
    G.ubox('R_hoist_drum', M['dark_metal'], hu - 0.5, hu + 0.5, gbot - 0.55, gbot - 0.35, bv - 0.25, bv + 0.25)
    yhook = 5.9
    for nm, dd in (('a', -0.08), ('b', 0.08)):
        G.ubox(f'R_rope_{nm}', M['steel'], hu + dd - 0.012, hu + dd + 0.012, yhook + 0.45, gbot - 0.55, bv - 0.012, bv + 0.012)
    G.ubox('R_hookblock', M['crane_yellow'], hu - 0.2, hu + 0.2, yhook, yhook + 0.55, bv - 0.12, bv + 0.12)
    G.ubox('R_hook', M['sign_dark'], hu - 0.05, hu + 0.05, yhook - 0.35, yhook, bv - 0.05, bv + 0.05)
    G.ubox('R_hook_tip', M['sign_dark'], hu - 0.05, hu + 0.15, yhook - 0.4, yhook - 0.3, bv - 0.05, bv + 0.05)
    # festoon cable: messenger wire along girder a (-v side) + hanging yellow loops
    fv = bv - 1.1
    G.ubox('R_fest_wire', M['steel'], ruw + 0.3, rue - 0.3, gtop - 0.05, gtop - 0.02, fv - 0.015, fv + 0.015)
    for i in range(7):
        uu = ruw + 0.6 + i * 0.42
        G.ubox(f'R_fest_a{i}', M['accent_yellow'], uu - 0.025, uu + 0.025, gtop - 0.75, gtop - 0.05, fv - 0.025, fv + 0.025)
        G.ubox(f'R_fest_b{i}', M['accent_yellow'], uu + 0.17, uu + 0.22, gtop - 0.75, gtop - 0.05, fv - 0.025, fv + 0.025)
        G.ubox(f'R_fest_u{i}', M['accent_yellow'], uu - 0.025, uu + 0.22, gtop - 0.8, gtop - 0.75, fv - 0.025, fv + 0.025)
    # festoon along the runway too (photo 004: cable loops along the west runway)
    for i in range(5):
        vv = rw_v0 + 1.0 + i * 0.45
        G.ubox(f'R_fest_r{i}', M['accent_yellow'], ruw - 0.3, ruw - 0.25, rtop - 0.7, rtop, vv - 0.18, vv + 0.18)
    # "12 TON" plates (both faces of the bridge) + capacity labels
    for nm, vv, fc in (('n', bv + 0.951, (0, 1)), ('s', bv - 0.951, (0, -1))):
        G.utext(f'R_ton_{nm}', M['sign_dark'], '12 TON', rue - 1.6, vv, gbot + 0.28, fc, 0.32, depth=0.01)
        G.ubox(f'R_label_{nm}', M['ceiling_white'], ruw + 2.6, ruw + 4.1, gbot + 0.3, gbot + 0.6,
               vv - 0.005 if fc[1] > 0 else vv - 0.003, vv + 0.003 if fc[1] > 0 else vv + 0.005)
    G.ubox('R_pendant_box', M['sign_dark'], hu + 0.9, hu + 1.2, gbot - 0.6, gbot - 0.05, bv - 0.95, bv - 0.8)   # radio receiver

    # ------------------------------------------------------------------ 7. equipment (robots, benches, cart, fence)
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
    K.col_seg('COL_R_rb1', (r1u - 0.55, r1v), (r1u + 0.55, r1v), y0, 1.5, 0.8, side=0)
    # robot 2: yellow quadruped standing on a low test stand
    G.ubox('R_rb2_stand', M['dark_metal'], r2u - 0.7, r2u + 0.7, 0.0, 0.3, r2v - 0.45, r2v + 0.45)
    G.ubox('R_rb2_body', M['accent_yellow'], r2u - 0.45, r2u + 0.45, 0.78, 0.98, r2v - 0.16, r2v + 0.16)
    G.ubox('R_rb2_head', M['sign_dark'], r2u + 0.45, r2u + 0.58, 0.8, 0.94, r2v - 0.12, r2v + 0.12)
    for i, (du, dv) in enumerate([(-0.35, -0.2), (0.35, -0.2), (-0.35, 0.2), (0.35, 0.2)]):
        G.ubox(f'R_rb2_thigh{i}', M['sign_dark'], r2u + du - 0.05, r2u + du + 0.05, 0.55, 0.82, r2v + dv - 0.04, r2v + dv + 0.04)
        G.ubox(f'R_rb2_shin{i}', M['sign_dark'], r2u + du - 0.11, r2u + du - 0.03, 0.3, 0.58, r2v + dv - 0.035, r2v + dv + 0.035)
    K.col_seg('COL_R_rb2', (r2u - 0.75, r2v), (r2u + 0.75, r2v), y0, 1.5, 1.0, side=0)
    # workbenches along the NW wall (east of the doors): linked duplicates
    bench = _bench(G, M, 'R_bench0', 0.0, 0.0)
    b_u = [openings[-1][2] + 1.4, openings[-1][2] + 3.6]
    x0, z0 = G.W(0.0, 0.0)
    sets = [bench] + [[_dup(o, f'R_bench{i}_{k}') for k, o in enumerate(bench)] for i in range(1, len(b_u))]
    for i, (bu, objs) in enumerate(zip(b_u, sets)):
        x, z = G.W(bu, VN - 0.45)
        for o in objs:
            o.location.x += x - x0; o.location.y += -(z - z0)
        K.col_seg(f'COL_R_bench{i}', (bu - 1.0, VN - 0.45), (bu + 1.0, VN - 0.45), y0, 1.2, 0.8, side=0)
    # tool cart (red/black in reality; dark with yellow drawer pulls)
    cu, cvv = UW + 3.2, 17.3
    G.ubox('R_cart_body', M['sign_dark'], cu - 0.45, cu + 0.45, 0.15, 1.0, cvv - 0.25, cvv + 0.25)
    G.ubox('R_cart_top', M['steel'], cu - 0.47, cu + 0.47, 1.0, 1.03, cvv - 0.27, cvv + 0.27)
    for k in range(4):
        G.ubox(f'R_cart_pull{k}', M['accent_yellow'], cu - 0.3, cu + 0.3, 0.3 + k * 0.18, 0.33 + k * 0.18, cvv - 0.26, cvv - 0.25)
    G.ubox('R_cart_handle', M['steel'], cu + 0.45, cu + 0.55, 0.9, 0.95, cvv - 0.2, cvv + 0.2)
    G.ubox('R_cart_wheels', M['dark_metal'], cu - 0.4, cu + 0.4, 0.0, 0.15, cvv - 0.2, cvv + 0.2)
    K.col_seg('COL_R_cart', (cu - 0.5, cvv), (cu + 0.6, cvv), y0, 1.2, 0.6, side=0)
    # safety fence: L around the quadruped test area (yellow posts + steel mesh)
    fpts = [(r2u - 1.6, r2v + 2.4), (r2u + 1.6, r2v + 2.4), (r2u + 1.6, r2v - 1.4)]
    pi = 0
    for i in range(len(fpts) - 1):
        a, b = fpts[i], fpts[i + 1]
        G.useg(f'R_fence_mesh{i}', M['steel'], a, b, 0.015, 0.15, 1.35, side=1)
        G.useg(f'R_fence_rail{i}', M['accent_yellow'], a, b, 0.04, 1.35, 1.4, side=1)
        L = math.hypot(b[0] - a[0], b[1] - a[1]); n = max(1, round(L / 1.6))
        for k in range(n + (1 if i == len(fpts) - 2 else 0)):
            pu, pv = a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n
            G.ubox(f'R_fence_post{pi}', M['accent_yellow'], pu - 0.04, pu + 0.04, 0.0, 1.45, pv - 0.04, pv + 0.04); pi += 1
        K.col_seg(f'COL_R_fence{i}', a, b, y0, 1.5, 0.1)


def _hcyl(G, K, name, mat, a, b, r, yc, seg=12):
    """horizontal round duct from plan point a to b at centre height yc (visible). Built as a prism in a local frame."""
    import bpy
    from mathutils import Matrix
    L = math.hypot(b[0] - a[0], b[1] - a[1])
    o = K._mesh(name, mat, [(0.0, r * math.cos(2 * math.pi * k / seg), r * math.sin(2 * math.pi * k / seg)) for k in range(seg)]
                + [(L, r * math.cos(2 * math.pi * k / seg), r * math.sin(2 * math.pi * k / seg)) for k in range(seg)],
                [tuple(range(seg))[::-1], tuple(range(seg, 2 * seg))]
                + [(k, (k + 1) % seg, seg + (k + 1) % seg, seg + k) for k in range(seg)])
    x0, z0 = G.W(*a); x1, z1 = G.W(*b)
    ang = math.atan2(-(z1 - z0), x1 - x0)          # Blender: x = x, y = -z
    o.matrix_world = Matrix.Translation((x0, -z0, yc)) @ Matrix.Rotation(ang, 4, 'Z')
    import bmesh
    bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(o.data); bm.free()
    return o


def _bench(G, M, pre, u, v):
    """workbench 2.0 x 0.8 x 0.9 centred at plan (u, v) (world location added by the caller via origin shift)."""
    import bpy
    parts = [G.ubox(f'{pre}_top', M['wood'], u - 1.0, u + 1.0, 0.86, 0.92, v - 0.4, v + 0.4),
             G.ubox(f'{pre}_shelf', M['steel'], u - 0.95, u + 0.95, 0.2, 0.23, v - 0.35, v + 0.35),
             G.ubox(f'{pre}_back', M['steel'], u - 1.0, u + 1.0, 0.92, 1.7, v + 0.36, v + 0.4),
             G.ubox(f'{pre}_lamp', M['light'], u - 0.8, u + 0.8, 1.62, 1.66, v + 0.1, v + 0.36)]
    for k, (du, dv) in enumerate([(-0.95, -0.35), (0.95, -0.35), (-0.95, 0.35), (0.95, 0.35)]):
        parts.append(G.ubox(f'{pre}_leg{k}', M['steel'], u + du - 0.03, u + du + 0.03, 0.0, 0.86, v + dv - 0.03, v + dv + 0.03))
    return parts


def _dup(o, name):
    import bpy
    o2 = o.copy(); o2.name = name; bpy.context.collection.objects.link(o2)
    return o2
