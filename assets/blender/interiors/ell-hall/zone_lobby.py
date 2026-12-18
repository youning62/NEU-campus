"""Zone LOBBY: entrance lobby behind the 3 north doors, King Husky, the full-width marble steps and the 3 Blackman door
bays (owner: lobby specialist; r0 shell by the Ell Hall lead). Brief: research/interiors/ell-hall/zone-lobby.md.
All geometry in PLAN coordinates via G.pbox / G.pprism / G.pslab (see georef.py); object names start with LOBBY_
(visible) or COL_LOBBY_ / WALK_LOBBY_ / STAIR_LOBBY_.
"""

def build(bk, G, M):
    Z = G.PLAN['zones']['lobby']
    S = G.PLAN['zones']['blackman_steps']
    DR = G.PLAN['zones']['blackman_doors']
    L2, YC = G.level('L2'), G.level('lobby_ceiling')
    (u0, v0), (u1, _), (_, v1) = Z['poly'][0], Z['poly'][1], Z['poly'][2]
    T = 0.2                          # partition thickness
    # floor (1 cm above the exterior vestibule floor at L2 to avoid z-fighting while lane A's vestibule still exists)
    G.pslab('LOBBY_floor', M['floor_marble'], Z['poly'], L2 + 0.01)
    G.pslab('LOBBY_ceiling', M['ceiling'], Z['poly'], YC, t=-0.05)
    # front wall lining (inside face at v0) with the 3 door openings of the exterior entrances
    ents = sorted(G.PLAN['entrances'], key=lambda e: e['u'])
    xs = [u0]
    for e in ents: xs += [e['u'] - e['w'] / 2 - 0.06, e['u'] + e['w'] / 2 + 0.06]
    xs.append(u1)
    for i in range(0, len(xs), 2):
        G.pbox(f'LOBBY_front_{i}', M['plaster'], xs[i], xs[i + 1], L2, YC, v0, v0 + T)
    for i in range(1, len(xs) - 1, 2):
        G.pbox(f'LOBBY_front_head_{i}', M['plaster'], xs[i], xs[i + 1], L2 + ents[0]['h'] + 0.06, YC, v0, v0 + T)
    # side walls with the corridor openings
    for side, u in (('W', u0 - T), ('E', u1)):
        op = [o for o in Z['side_openings'] if o['side'] == side]
        cuts = [v0] + sum(([o['v0'], o['v1']] for o in op), []) + [v1]
        for i in range(0, len(cuts), 2):
            G.pbox(f'LOBBY_side{side}_{i}', M['plaster'], u, u + T, L2, YC, cuts[i], cuts[i + 1])
        for o in op:
            G.pbox(f'LOBBY_side{side}_head', M['plaster'], u, u + T, L2 + 3.0, YC, o['v0'], o['v1'])
        G.pcol(f'COL_LOBBY_side{side}_a', u, u + T, v0, op[0]['v0'] if op else v1, 0, YC)
        if op: G.pcol(f'COL_LOBBY_side{side}_b', u, u + T, op[-1]['v1'], v1, 0, YC)
    # front wall colliders between the doors (the doors themselves stay open for walking)
    for i in range(0, len(xs), 2):
        G.pcol(f'COL_LOBBY_front_{i}', xs[i], xs[i + 1], v0 - 0.1, v0 + T, 0, YC)
    # marble steps up to the Blackman doors: full lobby width
    n, rise, tread, land = S['risers'], S['rise'], S['tread'], S['landing']
    vtop = S['v_top']
    vstart = vtop - land - (n - 1) * tread
    for j in range(1, n + 1):
        va = vstart + (j - 1) * tread
        G.pbox(f'LOBBY_step_{j}', M['step_marble'], u0, u1, L2, L2 + j * rise + 0.01, va, vtop)
    G.pbox('LOBBY_base_band', M['dark_marble'], u0, u1, L2 + 0.01, L2 + 0.03, vstart - 0.35, vstart)
    G.pstair('STAIR_LOBBY_steps', u0, u1, vstart - 0.05, vtop - land, L2, L2 + n * rise, up='+v')
    G.pwalk('WALK_LOBBY_landing', u0, u1, vtop - land, vtop + 0.25, L2 + n * rise)
    # door wall at v_top (shell only: mahogany wall with 3 openings; the lobby specialist details the doors)
    yl = L2 + n * rise
    pw = DR['pair_w']
    cuts = [u0] + sum(([c - pw / 2, c + pw / 2] for c in DR['pairs_u']), []) + [u1]
    for i in range(0, len(cuts), 2):
        G.pbox(f'LOBBY_doorwall_{i}', M['mahogany'], cuts[i], cuts[i + 1], yl, YC, vtop, vtop + DR['wall_t'])
        G.pcol(f'COL_LOBBY_doorwall_{i}', cuts[i], cuts[i + 1], vtop, vtop + DR['wall_t'], yl - 0.1, YC)
    for i in range(1, len(cuts) - 1, 2):
        G.pbox(f'LOBBY_doorwall_head_{i}', M['mahogany'], cuts[i], cuts[i + 1], yl + DR['door_h'], YC, vtop, vtop + DR['wall_t'])
    # King Husky (r0 placeholder massing: plinth + seated dog block; specialist models the statue)
    st = Z['statue']
    pu, pv, ph = st['plinth'][0] / 2, st['plinth'][1] / 2, st['plinth'][2]
    G.pbox('LOBBY_husky_plinth', M['dark_marble'], st['u'] - pu, st['u'] + pu, L2, L2 + ph, st['v'] - pv, st['v'] + pv)
    G.pbox('LOBBY_husky_body', M['bronze'], st['u'] - 0.3, st['u'] + 0.3, L2 + ph, L2 + ph + 0.75, st['v'] - 0.1, st['v'] + 0.4)
    G.pbox('LOBBY_husky_head', M['bronze'], st['u'] - 0.18, st['u'] + 0.18, L2 + ph + 0.75, L2 + ph + 1.1, st['v'] - 0.2, st['v'] + 0.12)
    G.pcol('COL_LOBBY_husky', st['u'] - pu, st['u'] + pu, st['v'] - pv, st['v'] + pv, 0, L2 + ph + 1.1)
    # downlights 3 x 2 (r0)
    for uu in (u0 + 2.5, (u0 + u1) / 2, u1 - 2.5):
        for vv in (2.5, 5.5):
            G.pbox(f'LOBBY_light_{uu:.0f}_{vv:.0f}', M['downlight'], uu - 0.3, uu + 0.3, YC - 0.07, YC - 0.05, vv - 0.3, vv + 0.3)
    # walkable lobby floor
    G.pwalk('WALK_LOBBY_floor', u0, u1, v0 - 0.3, vstart, L2)
