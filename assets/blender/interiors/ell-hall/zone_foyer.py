"""Zone FOYER: Blackman Auditorium inner lobby behind the 3 mahogany lobby doors (owner: foyer specialist).
Brief: research/interiors/ell-hall/zone-foyer.md. Report: research/interiors/ell-hall/foyer-notes.md.

Everything is in PLAN coordinates read from G.PLAN (plan.json -> zones.foyer, blackman_doors, levels).
Visible geometry uses G.pprism with the 4 plan corners (exact under the bilinear georef; a pbox that is long in v is
skewed by up to 0.19 m because the footprint is not a rectangle). Colliders/walkables use G.pcol / G.pwalk (oriented
boxes, required by glb.js), made a little thicker to absorb that skew.
Names: FOYER_* (visible), COL_FOYER_*, WALK_FOYER_*.
Layout is INFERRED (no photo or drawing of the inner lobby exists; see foyer-notes.md).
"""

# ---- dimensions not in plan.json (named, with sources) ----
WALL_T = 0.2              # src: plan.json walls.partition
LINING_GAP = 0.01         # src: brief (foyer-side lining of the lobby door wall >= 1 cm off the lobby's wall, v >= 10.31)
LINING_T = 0.02           # src: inferred (plaster lining on studs)
WAINSCOT_H = 1.0          # src: brief (1.0 m wood wainscot)
WAINSCOT_T = 0.02         # src: inferred (panel thickness)
RAIL_H, RAIL_T = 0.04, 0.035   # src: inferred (dark cap rail on the wainscot)
SIDE_HEAD = 2.6           # src: brief (side opening head at foyer + 2.6 m)
AUD_DOOR_W, AUD_DOOR_H = 1.8, 2.3   # src: brief (auditorium double doors 1.8 x 2.3 m)
CASING_W, CASING_T = 0.10, 0.03     # src: inferred (door casing)
LEAF_V = (0.05, 0.10)     # src: inferred (closed leaves 5 cm thick, set 5 cm into the 0.2 m wall)
VISION = 0.25             # src: brief ("small square vision panels"), centre at floor + 1.55 (inferred)
PUSH = (0.10, 0.30, 1.0)  # src: inferred (brass push plate w x h, bottom at floor + 1.0)
LIGHT_PITCH = 2.4         # src: brief (recessed downlight grid ~2.4 m, photo003 through the door glass)
LIGHT_S, LIGHT_DROP = 0.3, 0.02     # src: brief (0.3 m squares, 2 cm below the ceiling)
CEIL_T, CAP_GAP = 0.3, 0.6   # shadow cap thickness / gap above the ceiling (render fix, see build(); not architecture)
EXIT_W, EXIT_H = 0.35, 0.15         # src: brief
COL_SEG = 1.3             # max length (m) of a side-wall collider piece (georef skew of long v boxes, see notes)
PLACE_EXIT_SIGNS = False  # zone-materials.md: the fixtures specialist places FIXTURES_exit_* above the 4 door pairs


def build(bk, G, M):
    Z = G.PLAN['zones']['foyer']
    DR = G.PLAN['zones']['blackman_doors']
    LB = G.PLAN['zones']['lobby']
    us = [p[0] for p in Z['poly']]; vs = [p[1] for p in Z['poly']]
    U0, U1, V0, V1 = min(us), max(us), min(vs), max(vs)        # 11.1, 35.34, 10.3, 20.5
    LU0, LU1 = LB['poly'][0][0], LB['poly'][1][0]                # lobby door wall extent 17.37 .. 29.07
    VDW = DR['wall_v']                                            # 10.0 (lobby door wall north face)
    YF = G.level(Z['floor']) + 0.01                               # 2.585, = lobby landing top
    YC = G.level(Z['ceiling'])                                    # 5.4
    YT = YC + 0.05                                                # wall tops tuck into the ceiling slab
    YB = YF - 0.01                                                # wall cores start just under the floor top
    VN = V0 + LINING_GAP + LINING_T                               # 10.33 north finish plane (lining face)
    YCB = G.level(Z['floor']) - 0.2                               # r3 integration I-10: collider base 2.375 (floor - 0.2),
                                                                  # not y 0: the foyer walls stand over the r3 Ground corridor
                                                                  # (0.15) and next to the 1.75 passages (own colliders)

    def box(name, mat, u0, u1, y0, y1, v0, v1):
        G.pprism(name, M[mat], [(u0, v0), (u1, v0), (u1, v1), (u0, v1)], y0, y1)

    # ---------------- floor, thresholds, ceiling, walkable
    G.pslab('FOYER_floor', M['carpet'], Z['poly'], YF)
    for i, c in enumerate(DR['pairs_u']):
        # marble threshold through each lobby door opening (v 10.0..10.3): continues the landing, no gap, no step
        box(f'FOYER_threshold_{i}', 'step_marble', c - DR['pair_w'] / 2, c + DR['pair_w'] / 2, YF - 0.02, YF, VDW, V0)
    G.pslab('FOYER_ceiling', M['ceiling'], Z['poly'], YC, t=-(YT - YC))
    # shadow cap (hidden above the ceiling): three.js renders shadow casters with their BACK faces, so the stored depth
    # was the ceiling's underside and the bias let the sun light a ~0.3 m band along the top of the north wall (r1-r3
    # shots, band height changes with the hour). A slab CAP_GAP above it, overhanging the walls, moves that depth up.
    box('FOYER_ceiling_cap', 'ceiling', U0 - WALL_T, U1 + WALL_T, YC + CAP_GAP, YC + CAP_GAP + CEIL_T,
        VDW + 0.05, V1 + WALL_T)     # north edge inside the lobby door wall (v 10.0 face would z-fight in the lobby)
    # one slab; overlaps WALK_LOBBY_landing (v .. 10.25) and runs 0.15 m under the side walls (skew margin)
    G.pwalk('WALK_FOYER_floor', U0 - 0.15, U1 + 0.15, VDW + 0.05, V1 + 0.1, YF)

    # ---------------- wainscot + cap rail helper (on a finish plane, facing into the foyer)
    def wainscot(tag, a0, a1, axis, plane, inward, trim=(False, False)):
        """panel along `axis` ('u' or 'v') from a0 to a1, on the finish plane at `plane`, protruding `inward` (+1/-1);
        trim: shorten that end by the piece's own depth (the north/south panels own the corners)"""
        for nm, mat, y0, y1, t in (('wain', 'door_wood', YF, YF + WAINSCOT_H, WAINSCOT_T),
                                   ('rail', 'mahogany_dark', YF + WAINSCOT_H - RAIL_H / 2, YF + WAINSCOT_H + RAIL_H / 2, RAIL_T)):
            p0, p1 = sorted((plane, plane + inward * t))
            e0, e1 = a0 + (t if trim[0] else 0), a1 - (t if trim[1] else 0)
            if nm == 'wain': e0, e1 = e0 + 0.01, e1 - 0.01         # panel ends 1 cm inside the rail ends (no coplanar caps)
            if axis == 'u': box(f'FOYER_{nm}_{tag}', mat, e0, e1, y0, y1, p0, p1)
            else: box(f'FOYER_{nm}_{tag}', mat, p0, p1, y0, y1, e0, e1)

    # ---------------- north side: wall segments outside the lobby door wall + a lining over the full width
    for tag, a, b in (('W', U0, LU0), ('E', LU1, U1)):
        box(f'FOYER_north_{tag}', 'plaster', a, b, YB, YT, V0 - WALL_T, V0)
        G.pcol(f'COL_FOYER_north_{tag}', a - (WALL_T if tag == 'W' else 0), b + (WALL_T if tag == 'E' else 0),
               V0 - WALL_T, VN, YCB, YC)
    pw = DR['pair_w']; yh = YF - 0.01 + DR['door_h']             # opening head as the lobby's (landing + door_h)
    cuts = [U0] + sum(([c - pw / 2, c + pw / 2] for c in DR['pairs_u']), []) + [U1]
    l0, l1 = V0 + LINING_GAP, VN
    for i in range(0, len(cuts), 2):
        box(f'FOYER_lining_{i}', 'plaster', cuts[i], cuts[i + 1], YF, YC, l0, l1)
        wainscot(f'N{i}', cuts[i], cuts[i + 1], 'u', VN, +1)
    for i in range(1, len(cuts) - 1, 2):
        box(f'FOYER_lining_head_{i}', 'plaster', cuts[i], cuts[i + 1], yh, YC, l0, l1)

    # ---------------- side walls (u 10.9..11.1 and 35.34..35.54) with the corridor openings
    for side, ua, ub, face, inward in (('W', U0 - WALL_T, U0, U0, +1), ('E', U1, U1 + WALL_T, U1, -1)):
        op = next(o for o in Z['side_openings'] if o['side'] == side)
        segs = [(V0 - WALL_T, op['v0']), (op['v1'], V1 + WALL_T)]
        for k, (a, b) in enumerate(segs):
            box(f'FOYER_side{side}_{k}', 'plaster', ua, ub, YB, YT, a, b)
            wainscot(f'{side}{k}', max(a, VN), min(b, V1), 'v', face, inward, trim=(k == 0, k == 1))
            cu0, cu1 = (ua - 0.15, ub + 0.02) if side == 'W' else (ua - 0.02, ub + 0.15)
            n = max(1, round((b - a) / COL_SEG))      # short pieces: an oriented box long in v is skewed by the georef
            for q in range(n):
                G.pcol(f'COL_FOYER_side{side}_{k}_{q}', cu0, cu1, a + (b - a) * q / n, a + (b - a) * (q + 1) / n, YCB, YC)
        box(f'FOYER_side{side}_head', 'plaster', ua, ub, YF + SIDE_HEAD, YT, op['v0'], op['v1'])

    # ---------------- south wall with the 4 closed auditorium double doors
    S0, S1 = V1, V1 + WALL_T
    dw, dh = AUD_DOOR_W, AUD_DOOR_H
    pairs = Z['auditorium_door_pairs_u']
    scuts = [U0] + sum(([c - dw / 2, c + dw / 2] for c in pairs), []) + [U1]      # side walls own the corners
    for i in range(0, len(scuts), 2):
        box(f'FOYER_south_{i}', 'plaster', scuts[i], scuts[i + 1], YB, YT, S0, S1)
    wcuts = [U0] + sum(([c - dw / 2 - CASING_W, c + dw / 2 + CASING_W] for c in pairs), []) + [U1]
    for i in range(0, len(wcuts), 2):
        wainscot(f'S{i}', wcuts[i], wcuts[i + 1], 'u', S0, -1)
    G.pcol('COL_FOYER_south', U0 - WALL_T, U1 + WALL_T, S0 - WAINSCOT_T, S1 + 0.1, YCB, YC)
    for j, c in enumerate(pairs):
        a, b = c - dw / 2, c + dw / 2
        box(f'FOYER_south_head_{j}', 'plaster', a, b, YF + dh, YT, S0, S1)
        cv = (S0 - CASING_T, S0)
        box(f'FOYER_casing_{j}_l', 'mahogany_dark', a - CASING_W, a, YF, YF + dh + CASING_W, *cv)
        box(f'FOYER_casing_{j}_r', 'mahogany_dark', b, b + CASING_W, YF, YF + dh + CASING_W, *cv)
        box(f'FOYER_casing_{j}_h', 'mahogany_dark', a, b, YF + dh, YF + dh + CASING_W, *cv)
        lv0, lv1 = S0 + LEAF_V[0], S0 + LEAF_V[1]
        for k, (la, lb) in enumerate(((a, c - 0.005), (c + 0.005, b))):
            box(f'FOYER_door_{j}_{k}', 'door_wood', la, lb, YF, YF + dh, lv0, lv1)
            m = (la + lb) / 2; yv = YF + 1.55
            box(f'FOYER_door_{j}_{k}_vback', 'dark_marble', m - VISION / 2, m + VISION / 2, yv - VISION / 2, yv + VISION / 2,
                lv0 - 0.005, lv0)
            box(f'FOYER_door_{j}_{k}_vision', 'glass', m - VISION / 2 - 0.01, m + VISION / 2 + 0.01,
                yv - VISION / 2 - 0.01, yv + VISION / 2 + 0.01, lv0 - 0.012, lv0 - 0.005)
            pu = c - 0.15 if k == 0 else c + 0.15                      # push plate near the meeting stiles
            box(f'FOYER_door_{j}_{k}_push', 'brass', pu - PUSH[0] / 2, pu + PUSH[0] / 2, YF + PUSH[2], YF + PUSH[2] + PUSH[1],
                lv0 - 0.008, lv0)
        if PLACE_EXIT_SIGNS:
            box(f'FOYER_exit_{j}', 'sign_exit', c - EXIT_W / 2, c + EXIT_W / 2, YF + dh + 0.2, YF + dh + 0.2 + EXIT_H,
                S0 - 0.06, S0 - WAINSCOT_T)

    # ---------------- recessed downlight grid, symmetric about the lobby axis
    nu = max(1, round((U1 - U0) / LIGHT_PITCH)); nv = max(1, round((V1 - VN) / LIGHT_PITCH))
    du, dv = (U1 - U0) / nu, (V1 - VN) / nv
    for i in range(nu):
        for k in range(nv):
            uc, vc = U0 + (i + 0.5) * du, VN + (k + 0.5) * dv
            box(f'FOYER_light_{i}_{k}', 'downlight', uc - LIGHT_S / 2, uc + LIGHT_S / 2, YC - LIGHT_DROP, YC,
                vc - LIGHT_S / 2, vc + LIGHT_S / 2)
