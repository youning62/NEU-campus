"""Zone CORRIDORS: the two level-2 corridors W/E off the Blackman foyer's side openings, their closed classroom/office
doors, and the 2 enclosed stair cores with closed double doors (owner: corridors specialist).
Brief: research/interiors/ell-hall/zone-corridors.md. Layout INFERRED (no plan, no photo): OSM tunnel spine v ~14.3.
All geometry in PLAN coordinates via G.pbox / G.pslab / G.pwalk / G.pcol; object names start with CORRIDORS_ (visible)
or COL_CORRIDORS_ / WALK_CORRIDORS_.

Other zones may import this module and call door_positions(G) (e.g. fixtures: room-number plaques, EXIT signs).
"""

# ---- facade strip constants (not in plan.json)
PITCH = 3.85        # src: ext ell-hall.js: PITCH = 3.85 (strip 2.70 + pier 1.15)
STRIP_W = 2.70      # src: ext ell-hall.js: SW = 2.7
STRIP_K = range(11) # src: ext ell-hall.js: strip centres k = 0..10, cK(k) = MID + (k - 5) * PITCH, MID = FN.L / 2
# ---- door constants (brief: zone-corridors.md)
DOOR_W, DOOR_H = 0.95, 2.2   # src: brief (single classroom/office doors)
DDOOR_W = 1.8                # src: brief (double doors into the stair cores)
JAMB, CASE, PROUD = 0.05, 0.07, 0.015   # src: inferred (frame inside the opening, casing on the faces)
LEAF_T = 0.045               # src: inferred (door leaf thickness)
T = 0.2                      # partition thickness (plan.json walls.partition)
FOYER_WALL_T = 0.2           # src: zone-foyer.md: foyer side walls u 10.9-11.1 / 35.34-35.54 (owned by the foyer)


def strip_centres_u(G):
    """u of the facade window-strip centres: u = L - cK(k)"""
    L = G.PLAN['footprint']['L']
    return [L - (L / 2 + (k - 5) * PITCH) for k in STRIP_K]


def pier_centres_u(G):
    """u of the facade piers between strips: u = L - (cK(k) + PITCH/2) = 46.44 - (3.97 + 3.85k) - 1.925"""
    return [u - PITCH / 2 for u in strip_centres_u(G)]


def door_positions(G):
    """[(id, side 'N'|'S'|'W'|'E', u, v_face, width)] -- v_face = corridor-side face of the wall (for N/S doors);
    for the end doors (W/E) u is the corridor-side face of the core wall and v the door centre."""
    Z = G.PLAN['zones']
    out = []
    for cid, z in (('W', Z['corridor_w']), ('E', Z['corridor_e'])):
        (a0, v0), (a1, _), (_, v1) = z['poly'][0], z['poly'][1], z['poly'][2]
        lo, hi = _span(G, cid)
        us = sorted(u for u in pier_centres_u(G)
                    if lo + 0.3 <= u - DOOR_W / 2 - JAMB - CASE and u + DOOR_W / 2 + JAMB + CASE <= hi - 0.3)
        for i, u in enumerate(us):
            out.append((f'{cid}{i}N', 'N', round(u, 3), v0, DOOR_W))
            out.append((f'{cid}{i}S', 'S', round(u, 3), v1, DOOR_W))
        out.append((f'{cid}end', cid, a0 if cid == 'W' else a1, (v0 + v1) / 2, DDOOR_W))
    return out


def _span(G, cid):
    """visible corridor wall span (u) between the core wall and the foyer side wall"""
    Z = G.PLAN['zones']
    if cid == 'W':
        return Z['corridor_w']['poly'][0][0], Z['corridor_w']['poly'][1][0] - FOYER_WALL_T
    return Z['corridor_e']['poly'][0][0] + FOYER_WALL_T, Z['corridor_e']['poly'][1][0]


def build(bk, G, M):
    import os
    noceil = bool(os.environ.get('CORRIDORS_NOCEIL'))   # test only: top-down shots without the ceilings
    Z = G.PLAN['zones']
    F = G.level('foyer') + 0.01          # corridor floor = foyer floor (no step at the side openings)
    YC = G.level('corridor_ceiling')
    Y0 = F - 0.02                        # bottom of walls (= bottom of the floor slab)
    n_tris = [0]

    def box(name, mat, u0, u1, y0, y1, v0, v1):
        n_tris[0] += 12
        return G.pbox(name, mat, min(u0, u1), max(u0, u1), y0, y1, min(v0, v1), max(v0, v1))

    def wbox(axis, name, mat, a0, a1, y0, y1, n0, n1):
        """box in wall-local coords: a along the wall, n across it. axis 'u' = wall runs along u (n = v)."""
        return box(name, mat, a0, a1, y0, y1, n0, n1) if axis == 'u' else box(name, mat, n0, n1, y0, y1, a0, a1)

    def door(tag, axis, c, w, n_wall0, n_wall1, n_face, leaves=1, push_bar=False):
        """closed door centred at a = c in a wall spanning n_wall0..n_wall1 across; n_face = corridor-side face.
        Returns the opening [a0, a1] (the wall segments are built by the caller)."""
        s = 1 if n_face > (n_wall0 + n_wall1) / 2 else -1         # +1: corridor on the +n side
        n_room = n_wall0 if s > 0 else n_wall1                       # room-side face
        o0, o1 = c - w / 2 - JAMB, c + w / 2 + JAMB
        nm = f'CORRIDORS_door_{tag}'
        # frame: jambs + head (mahogany_dark), proud of both wall faces by PROUD, casing CASE wide
        f0, f1 = min(n_wall0, n_wall1) - PROUD, max(n_wall0, n_wall1) + PROUD
        wbox(axis, nm + '_jambA', M['mahogany_dark'], o0 - CASE, o0 + JAMB, F, F + DOOR_H + CASE, f0, f1)
        wbox(axis, nm + '_jambB', M['mahogany_dark'], o1 - JAMB, o1 + CASE, F, F + DOOR_H + CASE, f0, f1)
        wbox(axis, nm + '_head', M['mahogany_dark'], o0 + JAMB, o1 - JAMB, F + DOOR_H, F + DOOR_H + CASE, f0, f1)
        # lintel wall above the opening
        wbox(axis, nm + '_lintel', M['plaster'], o0, o1, F + DOOR_H + 0.01, YC, n_wall0, n_wall1)   # 1 cm into the head: no coplanar soffit
        # leaves (wood) with a vision panel (glass) and a dark backer on the room side
        nmid = (n_wall0 + n_wall1) / 2
        l0, l1 = nmid - LEAF_T / 2, nmid + LEAF_T / 2
        lw = w / leaves
        for j in range(leaves):
            a0, a1 = c - w / 2 + j * lw, c - w / 2 + (j + 1) * lw
            if leaves == 1:      # narrow lite toward the latch side (+a)
                g0, g1, gy0, gy1 = a1 - 0.30, a1 - 0.18, F + 1.1, F + 1.9
            else:                # stair door: wider lite centred on each leaf
                g0, g1, gy0, gy1 = (a0 + a1) / 2 - 0.12, (a0 + a1) / 2 + 0.12, F + 1.05, F + 1.85
            ln = f'{nm}_leaf{j}'
            wbox(axis, ln + '_a', M['door_wood'], a0, g0, F, F + DOOR_H, l0, l1)
            wbox(axis, ln + '_b', M['door_wood'], g1, a1, F, F + DOOR_H, l0, l1)
            wbox(axis, ln + '_c', M['door_wood'], g0, g1, F, gy0, l0, l1)
            wbox(axis, ln + '_d', M['door_wood'], g0, g1, gy1, F + DOOR_H, l0, l1)
            wbox(axis, ln + '_glass', M['glass'], g0, g1, gy0, gy1, nmid - 0.006, nmid + 0.006)
            if not push_bar:     # rooms are not modelled: dark backer behind the lite (room side)
                wbox(axis, ln + '_backer', M['dark_marble'], g0 - 0.05, g1 + 0.05, gy0 - 0.05, gy1 + 0.05,
                     n_room - s * 0.03, n_room - s * 0.01)
            # hardware on the corridor side
            cf = nmid + s * LEAF_T / 2
            if push_bar:
                wbox(axis, ln + '_bar', M['brass'], a0 + 0.08, a1 - 0.08, F + 0.98, F + 1.04, cf, cf + s * 0.06)
            else:
                wbox(axis, ln + '_lever', M['brass'], a1 - 0.20, a1 - 0.06, F + 1.0, F + 1.03, cf, cf + s * 0.05)
        return o0, o1

    def wall(tag, axis, a0, a1, n0, n1, openings, n_face, base=True):
        """plaster wall a0..a1 with openings [(o0, o1)] (door frame casings cover CASE beyond each opening);
        dark base 0.1 m on the corridor face (n_face), PROUD 0.01 m."""
        s = 1 if n_face > (n0 + n1) / 2 else -1
        cuts = [a0] + sum(([o0, o1] for o0, o1 in sorted(openings)), []) + [a1]
        for i in range(0, len(cuts), 2):
            if cuts[i + 1] - cuts[i] < 1e-3: continue
            wbox(axis, f'CORRIDORS_{tag}_{i}', M['plaster'], cuts[i], cuts[i + 1], Y0, YC, n0, n1)
            if base:
                b0 = cuts[i] + (CASE if i > 0 else 0)
                b1 = cuts[i + 1] - (CASE if i + 1 < len(cuts) - 1 else 0)
                wbox(axis, f'CORRIDORS_{tag}_base_{i}', M['dark_marble'], b0, b1, F, F + 0.1, n_face, n_face + s * 0.01)

    doors = door_positions(G)
    for cid, key, core_key in (('W', 'corridor_w', 'stair_w'), ('E', 'corridor_e', 'stair_e')):
        z = Z[key]
        (cu0, cv0), (cu1, _), (_, cv1) = z['poly'][0], z['poly'][1], z['poly'][2]
        lo, hi = _span(G, cid)
        # floor (exact corridor poly; starts at the foyer side wall plane), dropped ceiling, light panels
        G.pslab(f'CORRIDORS_{cid}_floor', M['corridor_floor'], z['poly'], F); n_tris[0] += 12
        if not noceil: G.pslab(f'CORRIDORS_{cid}_ceiling', M['ceiling'], [(lo, cv0 - T), (hi, cv0 - T), (hi, cv1 + T), (lo, cv1 + T)],
                YC, t=-0.05); n_tris[0] += 12
        # hidden shadow cap 0.6 m above the ceiling, overhanging the walls (lead fix, review-corridors.md: the ceiling slab's
        # back face let the sun light a band along the top of sun-facing walls and patches on the floor; same as FOYER_ceiling_cap)
        if not noceil: G.pbox(f'CORRIDORS_{cid}_ceiling_cap', M['ceiling'], lo, hi, YC + 0.6, YC + 0.9, cv0 - T - 0.2, cv1 + T + 0.2); n_tris[0] += 12
        # side walls N (v cv0-T..cv0) and S (v cv1..cv1+T) with the room doors
        my = [d for d in doors if d[0].startswith(cid) and d[1] in 'NS']
        for side, n0, n1, face in (('N', cv0 - T, cv0, cv0), ('S', cv1, cv1 + T, cv1)):
            ops = [door(f'{d[0]}', 'u', d[2], d[4], n0, n1, face) for d in my if d[1] == side]
            wall(f'{cid}_wall{side}', 'u', lo, hi, n0, n1, ops, face)
            G.pcol(f'COL_CORRIDORS_{cid}_wall{side}', lo, hi, n0, n1, 0, YC)
        uu = sorted(d[2] for d in my if d[1] == 'N')
        for i, u in enumerate(uu):          # 0.6 x 1.2 m light panels on the centre line, one per bay (3.85 m)
            box(f'CORRIDORS_{cid}_light_{i}', M['downlight'], u - 0.6, u + 0.6, YC - 0.02, YC, (cv0 + cv1) / 2 - 0.3,
                (cv0 + cv1) / 2 + 0.3)
        # walkable: overlap the foyer WALK by 0.1 m at the side opening
        if cid == 'W':
            G.pwalk(f'WALK_CORRIDORS_{cid}', cu0, cu1 + 0.1, cv0, cv1, F)
        else:
            G.pwalk(f'WALK_CORRIDORS_{cid}', cu0 - 0.1, cu1, cv0, cv1, F)

        # ---- stair core: enclosed box (walls 0.2, plaster), floor, ceiling, one light; closed double door
        c = Z[core_key]['poly']
        su0, sv0, su1, sv1 = c[0][0], c[0][1], c[2][0], c[2][1]
        G.pslab(f'CORRIDORS_core{cid}_floor', M['corridor_floor'], [(su0 + T, sv0 + T), (su1 - T, sv0 + T),
                (su1 - T, sv1 - T), (su0 + T, sv1 - T)], F); n_tris[0] += 12
        if not noceil: G.pslab(f'CORRIDORS_core{cid}_ceiling', M['ceiling'], c, YC, t=-0.05); n_tris[0] += 12
        if not noceil: G.pbox(f'CORRIDORS_core{cid}_ceiling_cap', M['ceiling'], su0, su1, YC + 0.6, YC + 0.9, sv0 - 0.2, sv1 + 0.2); n_tris[0] += 12
        mu, mv = (su0 + su1) / 2, (sv0 + sv1) / 2
        box(f'CORRIDORS_core{cid}_light', M['downlight'], mu - 0.3, mu + 0.3, YC - 0.02, YC, mv - 0.6, mv + 0.6)
        # N/S core walls full length, outer wall (towards the facade end) full; corridor-side wall with the double door
        wbox('u', f'CORRIDORS_core{cid}_wallN', M['plaster'], su0, su1, Y0, YC, sv0, sv0 + T)
        wbox('u', f'CORRIDORS_core{cid}_wallS', M['plaster'], su0, su1, Y0, YC, sv1 - T, sv1)
        G.pcol(f'COL_CORRIDORS_core{cid}_wallN', su0, su1, sv0, sv0 + T, 0, YC)
        G.pcol(f'COL_CORRIDORS_core{cid}_wallS', su0, su1, sv1 - T, sv1, 0, YC)
        ou0, ou1 = (su0, su0 + T) if cid == 'W' else (su1 - T, su1)          # outer (facade-end) wall
        iu0, iu1 = (su1 - T, su1) if cid == 'W' else (su0, su0 + T)          # corridor-side wall
        wbox('v', f'CORRIDORS_core{cid}_wallO', M['plaster'], sv0 + T, sv1 - T, Y0, YC, ou0, ou1)
        G.pcol(f'COL_CORRIDORS_core{cid}_wallO', ou0, ou1, sv0, sv1, 0, YC)
        face = iu1 if cid == 'W' else iu0                                     # = corridor end plane (4.2 / 42.24)
        end = next(d for d in doors if d[0] == f'{cid}end')
        op = door(f'{cid}end', 'v', end[3], end[4], iu0, iu1, face, leaves=2, push_bar=True)
        # corridor-side core wall: base only along the corridor face between the corridor walls
        wall(f'core{cid}_wallI', 'v', sv0 + T, sv1 - T, iu0, iu1, [op], face, base=False)
        wbox('v', f'CORRIDORS_{cid}end_base_a', M['dark_marble'], cv0, op[0] - CASE, F, F + 0.1, face,
             face + (0.01 if cid == 'W' else -0.01))
        wbox('v', f'CORRIDORS_{cid}end_base_b', M['dark_marble'], op[1] + CASE, cv1, F, F + 0.1, face,
             face + (0.01 if cid == 'W' else -0.01))
        G.pcol(f'COL_CORRIDORS_{cid}_end', iu0, iu1, sv0, sv1, 0, YC)       # closed doors: full collider
    print(f'[corridors] doors {[(d[0], d[2]) for d in doors]}  ~visible tris {n_tris[0]}')
