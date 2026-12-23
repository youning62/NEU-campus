"""Curry L2 part A (zone-l2.md): shell, closing walls, ceilings, columns, circulation (NW lobby, SW door, glass elevator).

Every position is traced in QP p8 pixels (Indoor_Quad_Packet.pdf p8, IQ-000.png, 1227 x 827; git-ignored reference) and
mapped with Z.QP (zone_l2.py; 25.61 px/m, rot -90.09 deg, RMS 0.05 m), or taken from Z.ROOMS / Z.VOID / r5.  The px and
uv of every feature are listed in research/interiors/curry-student-center/l2-notes.md (section "Trace").
QP image axes: image x -> -v (left = north), image y -> -u (bottom = the gallery / dining-band side).
QPu(y) / QPv(x): u of a horizontal QP line at image y, v of a vertical QP line at image x (evaluated mid-image; the fit's
0.09 deg rotation moves them < 0.03 m over the Quad).

Not built here (zone-l2.md): pit interior (Q1), WA mezzanine (Q2 / part C), wide stair (Q3), furniture (part B).
Names: visible L2_SHELL_*, helpers COL_L2_* / WALK_L2_*.  Materials: materials.py keys only.
"""
import math, bpy

Z = M = G = None

def QPu(y): return Z.QP(600.0, y)[0]
def QPv(x): return Z.QP(x, 500.0)[1]

# ------------------------------------------------------------------ trace (QP px -> uv at import of build())
def trace():
    T = {}
    # horizontal QP lines (constant u)
    for k, y in dict(rec_end=45, rec_mid=130, east=178, east_s=188, strip_top=190, lounge_e=225, strip_n=300,
                     pit_n=330, pit_w=520, nw_step=655, vest_door=729, gallery=757, sw=760).items():
        T['u_' + k] = QPu(y)
    # vertical QP lines (constant v)
    for k, x in dict(lobby_dot=25, north_a=40, north_b=45, lounge_ne=70, lounge_glass=75, vest_n=75, door_n=135,
                     ne_diag=137, lounge_e_s=140, lg_glass0=190, lg_glass1=230, door_s=178, vest_s=224, rec_w=247,
                     rec_w2=255, d1a=268, d1b=310, d2a=323, d2b=367, rec_e=378, rec_e2=398, pit_x413=413,
                     east_step=870, se_door0=960, se_door1=985, strip_wall=990, tv=1010, notch=1005, swd0=1059, swd1=1085,
                     south=1110).items():
        T['v_' + k] = QPv(x)
    # glass elevator box (QP 897-972 x 590-662; r6 2.6: the PCA kiosk, 0.05 m)
    a, b = Z.QP(897, 662), Z.QP(972, 590)
    T['elev'] = (min(a[0], b[0]), max(a[0], b[0]), min(a[1], b[1]), max(a[1], b[1]))
    return T

# QP column squares (pixel-detected hollow squares, see notes) -> (px x, px y, size m)
COLS_PX = [(238.5, 736.5), (394.0, 737.0), (547.0, 737.0), (700.0, 737.0), (854.0, 737.0),             # row_m (u 8.6)
           (86.5, 535.5), (238.5, 535.5), (394.0, 536.0), (547.0, 536.0), (700.0, 536.0), (854.0, 536.0), (1007.5, 535.5),  # row_e
           (86.5, 336.5), (238.5, 336.5), (393.5, 336.5), (546.5, 336.5), (699.5, 336.5), (853.5, 336.5)]  # u 24.2 row
COLS_SMALL_PX = [(376.5, 199.5), (376.5, 302.5), (1025.0, 200.0), (1025.0, 303.0),                    # sofa-pod pairs
                 (984.5, 589.5), (1097.5, 589.5), (985.0, 674.0), (1098.0, 674.0)]                    # SW pods

def nm(s): return Z.nm(s)

def seg(name, mat, a, b, t, y0, y1):
    return Z.seg(name, mat, a, b, t, y0, y1)

def box(name, mat, u0, u1, y0, y1, v0, v1):
    return Z.box(name, mat, u0, u1, y0, y1, v0, v1)

def wall(name, pts, y0=None, y1=None, t=0.2, mat=None, col=True):
    """polyline wall; jogs shorter than 0.45 m get no collider (the neighbours' 0.2 m colliders + the 0.35 m player
    radius already close them; COL budget)"""
    y0 = Z.SLAB if y0 is None else y0; y1 = Z.L2_CEIL if y1 is None else y1
    for a, b in zip(pts, pts[1:]):
        seg('L2_SHELL_' + name, M['wall_paint'] if mat is None else mat, a, b, t, y0, y1)
        if col and math.dist(a, b) >= 0.45: seg('COL_L2_' + name, None, a, b, max(t, 0.2), Z.L2 - 0.1, Z.L2 + 2.4)

def wall_doors(name, a, b, doors, t=0.2, door_mat=None, opened=False, one_col=False):
    """straight wall a -> b (axis aligned) with doors [(s0, s1)] given as plan coords along the wall axis; door head 2.2.
    closed doors: a 0.06 m leaf in the gap + collider; opened: glass leaves swung 90 deg toward -normal, walkable."""
    (u0, v0), (u1, v1) = a, b
    along_v = abs(u1 - u0) < 1e-6
    P = (lambda s: (u0, s)) if along_v else (lambda s: (s, v0))
    s_a, s_b = (v0, v1) if along_v else (u0, u1)
    sgn = 1 if s_b > s_a else -1
    if one_col:            # closed doors that stay closed (NOT FOUND beyond): one collider over the whole wall
        seg('COL_L2_' + name, None, a, b, 0.2, Z.L2 - 0.1, Z.L2 + 2.4)
    cur = s_a
    for d0, d1 in sorted(doors, key=lambda d: sgn * d[0]):
        d0, d1 = (d0, d1) if sgn * (d1 - d0) > 0 else (d1, d0)
        wall(name, [P(cur), P(d0)], t=t, col=not one_col)
        seg('L2_SHELL_' + name + '_head', M['wall_paint'], P(d0), P(d1), t, Z.L2 + 2.2, Z.L2_CEIL)
        for s in (d0, d1):   # steel frame jambs
            c = P(s); box('L2_SHELL_' + name + '_jamb', M['steel'], c[0] - 0.06, c[0] + 0.06, Z.L2, Z.L2 + 2.2, c[1] - 0.06, c[1] + 0.06)
        if not opened:
            seg('L2_SHELL_' + name + '_door', door_mat or M['wood'], P(d0), P(d1), 0.06, Z.L2, Z.L2 + 2.18)
            if not one_col: seg('COL_L2_' + name + '_door', None, P(d0), P(d1), 0.2, Z.L2 - 0.1, Z.L2 + 2.4)
        else:                  # glass leaves swung 90 deg out of the wall toward -normal (QP door swing), no collider
            w = abs(d1 - d0) / 2
            for s, k in ((d0, 1), (d1, -1)):
                c = P(s)
                if along_v:
                    q0, q1 = (c[0] - 0.05, c[1] + k * 0.05), (c[0] - 0.05 - w, c[1] + k * 0.05)
                else:
                    q0, q1 = (c[0] + k * 0.05, c[1] - 0.05), (c[0] + k * 0.05, c[1] - 0.05 - w)
                seg('L2_SHELL_' + name + '_leaf', M['glass'], q0, q1, 0.03, Z.L2 + 0.05, Z.L2 + 2.15)
                seg('L2_SHELL_' + name + '_leaf_frame', M['steel'], q0, q1, 0.05, Z.L2 + 0.05, Z.L2 + 0.15)
                seg('L2_SHELL_' + name + '_leaf_frame', M['steel'], q0, q1, 0.05, Z.L2 + 2.05, Z.L2 + 2.15)
        cur = d1
    wall(name, [P(cur), P(s_b)], t=t, col=not one_col)

def walk(name, u0, u1, v0, v1):
    Z.walk(name, u0, u1, v0, v1)

def floor(name, rects, mat='carpet', walkable=True, walk_rects=None):
    """visible finish rects (must not overlap: z-fighting) + WALK rects (default = the same; may overlap, WALK budget)"""
    for (u0, u1, v0, v1) in rects:
        box('L2_SHELL_FL_' + name, M[mat], u0, u1, Z.SLAB, Z.L2, v0, v1)
    if walkable:
        for (u0, u1, v0, v1) in (walk_rects or rects):
            walk(name, u0, u1, v0, v1)

def mesh_quads(name, mat, quads, y, up=False):
    """one mesh of flat plan quads at height y (each quad = list of 4 uv) facing down (ceiling items) or up (floor items)"""
    me = bpy.data.meshes.new(name); o = bpy.data.objects.new(nm(name), me); bpy.context.collection.objects.link(o)
    verts, faces = [], []
    for q in quads:
        i = len(verts)
        for (u, v) in q:
            x, z = G.W(u, v); verts.append((x, -z, y))
        f = list(range(i, i + len(q)))
        faces.append(f if up else f[::-1])
    me.from_pydata(verts, [], faces); me.update()
    # make the normals point the requested way regardless of the plan handedness
    want = 1 if up else -1
    for p in me.polygons:
        if p.normal.z * want < 0: p.flip()
    me.update()
    me.materials.append(mat)
    return o

def disc_quads(u, v, r, n=8):
    return [(u + r * math.cos(2 * math.pi * k / n), v + r * math.sin(2 * math.pi * k / n)) for k in range(n)]

# ------------------------------------------------------------------ build
def build(bk, G_, M_, Z_):
    global Z, M, G
    Z, M, G = Z_, M_, G_
    T = trace()
    L2, SL, CE = Z.L2, Z.SLAB, Z.L2_CEIL
    uG, uDoor, uSW = T['u_gallery'], T['u_vest_door'], (T['u_gallery'] + T['u_sw']) / 2
    uPw, uPn, uE, uEs, uSt = T['u_pit_w'], T['u_pit_n'], T['u_east'], T['u_east_s'], T['u_strip_top']
    uLE, uStrN, uStep = T['u_lounge_e'], T['u_strip_n'], T['u_nw_step']
    vVs, vVn = T['v_vest_s'], T['v_vest_n']
    vNa, vNb, vGl = T['v_north_a'], T['v_north_b'], T['v_lounge_glass']
    vRw, vRw2, vRe, vRe2 = T['v_rec_w'], T['v_rec_w2'], T['v_rec_e'], T['v_rec_e2']
    uRm, uRend = T['u_rec_mid'], T['u_rec_end']
    vX413, vSW, vTV, vS = T['v_pit_x413'], T['v_strip_wall'], T['v_tv'], T['v_south']
    vEstep = T['v_east_step']
    V0, V1, VV0, VV1 = Z.VOID
    LOBBY_N = 50.0                                   # zone-l2.md: the NW lobby closes at v 50.0 (clears the stair door 48.4-49.75)
    U_NS = 7.3                                       # r5 NW 180-deg stair front wall (zone_l1 NS_front, u 7.3, top 6.6)
    COURT_V = 40.85                                  # wall body v 40.75-40.95: >= 0.05 inside lane A's court (hole from v 41.0)
    WEST_U = 0.05                                    # strip_w west guard (zone_l1 MZ_wa_upper / MZ_glass at u 0, no collider)
    BR_S = 10.6                                      # ROOMS bridge_s / strip_w south edge

    # ---------------- floors (finish SLAB -> L2 + WALK); non-overlapping visible rects
    floor('quad_w', [(Z.VOID[1], uPw, BR_S, COURT_V), (uG, uPw, COURT_V, vVs)])
    floor('quad_sw', [(uSW, uPw, vS, BR_S)])
    floor('quad_c', [(uPw, uPn, 34.28, vRw)], walk_rects=[(uPw, uRm, 34.28, vRw)])   # pit edge v 34.28; one WALK with quad_e
    floor('quad_e', [(uPn, uE, vX413, vRw)], walkable=False)       # north of the QP x 413 line (pods); WALK = quad_c's
    floor('quad_nw', [(uDoor, uPw, vVs, vNa)])
    pD = Z.QP(70, 260)                                              # lounge NE diagonal (QP (70,260) -> (137,232))
    floor('quad_n', [(uPw, uStrN, vRw, vNb), (uStrN, uLE, vRw, T['v_ne_diag']), (uStrN, pD[0], T['v_ne_diag'], vGl)],
          walk_rects=[(uPw, uStrN, vRw, vNb), (uStrN, uLE, vRw, T['v_ne_diag'])])
    floor('nw_vest', [(uG, uDoor, vVs, vVn)])
    floor('nw_lobby', [(U_NS + 0.1, uDoor, vVn, LOBBY_N), (uDoor, uStep, vNa, LOBBY_N)], walk_rects=[(U_NS + 0.1, uStep, vVn, LOBBY_N)])
    floor('recess', [(uE, uRm, vRe2, vRw), (uRm, uRend, vRe, vRw2)], walk_rects=[(uRm, uRend, vRe, vRw)])
    floor('quad_s', [(uPw, uSt, vS, vTV), (uPn, uSt, vTV, vSW)], walk_rects=[(uPw, uSt, vS, vTV), (uPn, uSt, vTV, vSW - 0.1)])   # QP south strip x 990-1110 (notes N-1)
    floor('bridge_n', [(Z.VOID[0], Z.VOID[1], VV1, COURT_V)])
    floor('bridge_s', [(Z.VOID[0], Z.VOID[1], BR_S, VV0)])
    floor('strip_w', [(WEST_U, Z.VOID[0], BR_S, COURT_V)])
    # pit (Q1): plain finish, NOT walkable (fenced: colliders below, glass rail in l2_quad)
    floor('pit', [(uPw, uPn, vTV, 34.28), (uPn, uE, vSW, vX413)], walkable=False)

    # ---------------- closing walls (wall_paint 0.2, SLAB -> L2_CEIL, colliders)
    wall('court_n', [(WEST_U, COURT_V), (uG, COURT_V)])                         # lane A open court (v 41.0)
    wall('vest_w', [(uG, COURT_V), (uG, vVn)])                                  # court-stair side (QP y 757), closed
    wall('vest_s', [(uG, vVs), (uDoor, vVs)])                                   # QP x 224
    wall_doors('vest_door', (uDoor, vVs), (uDoor, vVn), [(T['v_door_s'], T['v_door_n'])], opened=True)  # QP double door, open
    wall('corner_s', [(U_NS, vVn), (uDoor, vVn)])                               # QP x 75 between vestibule and lobby
    wall('corner_w', [(U_NS, vVn), (U_NS, 48.1)])                               # south of the NS shaft (zone_l1 NS_wall v 48.1)
    box('L2_SHELL_ns_head', M['wall_paint'], U_NS - 0.1, U_NS + 0.1, 6.6, CE, 48.1, LOBBY_N)   # over zone_l1 NS_front (top 6.6)
    wall('lobby_n', [(U_NS, LOBBY_N), (uStep, LOBBY_N), (uStep, vNa)])          # NOT FOUND beyond (zone-l2.md v 50.0)
    wall('north_a', [(uStep, vNa), (uPw - 0.6, vNa), (uPw - 0.6, vNb)])         # QP x 40 (v 48.7)
    wall('north_b', [(uPw - 0.6, vNb), (uStrN, vNb), (uStrN, vGl)])             # QP x 45 (v 48.5) + strip top QP y 300
    # lounge NE: QP (72,300) -> (70,260) -> (137,232) -> (140,225), then u 28.6 (QP y 225) south to the recess
    pNE = [Z.QP(72, 300), Z.QP(70, 260), Z.QP(137, 232), Z.QP(140, 225)]
    wall('lounge_ne', [(uStrN, vGl)] + pNE[1:])
    v_lg0, v_lg1 = T['v_lg_glass0'], T['v_lg_glass1']
    wall('lounge_e', [(uLE, T['v_lounge_e_s']), (uLE, v_lg0)], col=False)
    seg('L2_SHELL_lounge_e_glass', M['glass'], (uLE, v_lg0), (uLE, v_lg1), 0.04, L2, CE)        # QP dash-dot glazing
    wall('lounge_e', [(uLE, v_lg1), (uLE, vRw)], col=False)
    seg('COL_L2_lounge_e', None, (uLE, T['v_lounge_e_s']), (uLE, vRw), 0.2, L2 - 0.1, L2 + 2.4)
    # lounge north glazing (QP dash-dot x 75, u 16.5-25.7) in front of the window strip (QP x 45-75)
    seg('L2_SHELL_lounge_n_glass', M['glass'], (uPw - 0.6, vGl), (uStrN, vGl), 0.04, L2, CE)
    for k in range(7):
        u = uPw - 0.6 + (uStrN - uPw + 0.6) * k / 6
        box('L2_SHELL_lounge_n_mull', M['steel'], u - 0.04, u + 0.04, L2, CE, vGl - 0.04, vGl + 0.04)
    seg('COL_L2_lounge_n_glass', None, (uPw - 0.6 + 0.45, vGl), (uStrN, vGl), 0.2, L2 - 0.1, L2 + 2.4)
    # recess (QP protrusion x 247-398, y 45-178) with the closed double doors at its end (QP y 45)
    wall('recess_w', [(uLE, vRw), (uRm, vRw), (uRm, vRw2), (uRend, vRw2)])
    wall_doors('recess_end', (uRend, vRw2), (uRend, vRe), [(T['v_d1a'], T['v_d1b']), (T['v_d2a'], T['v_d2b'])], one_col=True)
    wall('recess_e', [(uRend, vRe), (uRm, vRe), (uRm, vRe2), (uE, vRe2)])
    # east closing wall QP y 178 / 188, closed door QP x 960-985; south strip end QP y 190
    wall('east', [(uE, vRe2), (uE, vEstep), (uEs, vEstep), (uEs, T['v_se_door0'])])
    wall_doors('east_door', (uEs, T['v_se_door0']), (uEs, vSW), [(T['v_se_door0'], T['v_se_door1'])], one_col=True)
    wall('east_s', [(uEs, vSW), (uSt, vSW), (uSt, vS)])
    # south: QP dash-dot glazing line x 1110 (v 6.95) in front of a closed back wall (NOT FOUND beyond)
    wall('south', [(uSt, vS - 0.12), (uSW, vS - 0.12)])
    seg('L2_SHELL_south_glass', M['glass'], (uSt, vS + 0.02), (uSW, vS + 0.02), 0.03, L2, CE - 0.3)
    for k in range(13):                                                          # mullions every ~1.7 m
        u = uSW + (uSt - uSW) * k / 12
        box('L2_SHELL_south_mull', M['steel'], u - 0.04, u + 0.04, L2, CE - 0.3, vS - 0.02, vS + 0.05)
    box('L2_SHELL_south_head', M['steel'], uSW, uSt, CE - 0.36, CE - 0.3, vS - 0.02, vS + 0.05)
    # SW: QP y 757-760 with the single door x 1059-1085 (to the SW stair: CLOSED until Q4 / L1 F3)
    wall_doors('sw', (uSW, vS - 0.02), (uSW, T['v_notch']), [(T['v_swd1'], T['v_swd0'])])
    # bridge_s / strip_w south end (v 10.6): closed SW stair room top (NOT FOUND layout, Q4)
    wall('br_s', [(WEST_U, BR_S - 0.1), (uSW - 0.1, BR_S - 0.1)])

    # ---------------- guards (colliders only; zone_l1 draws MZ glass / rail on the void, the pit rail is in l2_quad)
    for a, b in (((V0, VV0), (V1, VV0)), ((V1, VV0), (V1, VV1)), ((V0, VV1), (Z.GREEN_GAP[0], VV1)),
                 ((Z.GREEN_GAP[1], VV1), (V1, VV1)), ((V0, VV0), (V0, VV1))):
        seg('COL_L2_void', None, a, b, 0.12, L2 - 0.1, L2 + 1.8)
    seg('COL_L2_wa_edge', None, (WEST_U + 0.1, BR_S), (WEST_U + 0.1, COURT_V), 0.2, L2 - 0.1, L2 + 2.4)   # WA side (Q2)
    PIT = [((uPw, vTV), (uPw, 34.28)), ((uPw, 34.28), (uPn, 34.28)), ((uPn, vX413), (uE, vX413)),
           ((uPw, vTV), (uPn, vTV)), ((uPn, vTV), (uPn, vSW)), ((uPn, vSW), (uEs, vSW))]
    for a, b in PIT:
        seg('COL_L2_pit', None, a, b, 0.12, L2 - 0.1, L2 + 1.8)
    Z.PIT_EDGES = PIT                                                            # l2_quad draws the glass rail on these

    # ---------------- columns: QP squares, white (N1 / YV), SLAB -> L2_CEIL
    for (x, y) in COLS_PX:
        u, v = Z.QP(x, y); h = 0.425
        box('L2_SHELL_column', M['trim_white'], u - h, u + h, SL, CE, v - h, v + h)
        if uPw + 0.5 < u < uE and vTV + 0.5 < v < 34.0: continue      # inside the fenced pit: no collider (COL budget)
        box('COL_L2_column', None, u - h, u + h, L2 - 0.1, L2 + 2.4, v - h, v + h)
    for (x, y) in COLS_SMALL_PX:
        u, v = Z.QP(x, y); h = 0.35
        box('L2_SHELL_column', M['trim_white'], u - h, u + h, SL, CE, v - h, v + h)
        box('COL_L2_column', None, u - h, u + h, L2 - 0.1, L2 + 2.4, v - h, v + h)

    # ---------------- glass elevator, L2 part (QP box = PCA kiosk); no door until Q5
    eu0, eu1, ev0, ev1 = T['elev']
    box('COL_L2_elev', None, eu0, eu1, L2 - 0.1, L2 + 2.4, ev0, ev1)
    for a_, b_ in (((eu0, ev0), (eu1, ev0)), ((eu1, ev0), (eu1, ev1)), ((eu1, ev1), (eu0, ev1)), ((eu0, ev1), (eu0, ev0))):
        seg('L2_SHELL_elev_glass', M['glass'], a_, b_, 0.03, SL, CE)
        for t_ in (0.0, 0.5):
            p_ = (a_[0] + (b_[0] - a_[0]) * t_, a_[1] + (b_[1] - a_[1]) * t_)
            box('L2_SHELL_elev_mull', M['steel'], p_[0] - 0.05, p_[0] + 0.05, SL, CE, p_[1] - 0.05, p_[1] + 0.05)
        for y_ in (L2, L2 + 2.6):
            seg('L2_SHELL_elev_rail', M['steel'], a_, b_, 0.08, y_, y_ + 0.06)
    box('L2_SHELL_elev_cap', M['steel'], eu0, eu1, CE - 0.12, CE, ev0, ev1)

    # ---------------- ceiling at L2_CEIL (provisional 7.0) over the Quad, lobby and recess; zone_l1 CE_high covers u < 7.0
    CEIL_RECTS = [(Z.VOID[1], uE, vS - 0.25, vRw), (U_NS, uLE, vRw, LOBBY_N), (uE, uRend, vRe2, vRw)]
    for (u0, u1, v0, v1) in CEIL_RECTS:
        box('L2_SHELL_ceiling', M['ceiling'], u0, u1, CE, CE + 0.1, v0, v1)
    # downlight discs (as zone_l1: 'light'), 3.0 m grid over the walkable rooms; the coffered quad_e is lit in l2_quad
    lit = [(Z.VOID[1] + 0.6, uPw, vS + 0.6, vVs), (uPw, uPn, vS + 0.6, vRw), (uDoor, uLE, vVs, vNb),
           (U_NS + 0.4, uStep, vVn + 0.4, LOBBY_N - 0.3), (uE, uRend - 0.4, vRe + 0.4, vRw - 0.4)]
    discs = []
    for (u0, u1, v0, v1) in lit:
        nu = max(1, int((u1 - u0) / 3.0)); nv = max(1, int((v1 - v0) / 3.0))
        for i in range(nu):
            for j in range(nv):
                u = u0 + (u1 - u0) * (i + 0.5) / nu; v = v0 + (v1 - v0) * (j + 0.5) / nv
                if eu0 - 0.3 < u < eu1 + 0.3 and ev0 - 0.3 < v < ev1 + 0.3: continue
                discs.append(disc_quads(u, v, 0.12))
    mesh_quads('L2_SHELL_downlights', M['light'], discs, CE - 0.005)
    print(f'[l2 shell] downlights {len(discs)}')
