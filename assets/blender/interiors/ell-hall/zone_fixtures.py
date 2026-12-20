"""Zone FIXTURES: light fixtures, EXIT signs and room-number plaques (owner: materials/lighting/signage specialist).
Brief: research/interiors/ell-hall/zone-materials.md; report: research/interiors/ell-hall/materials-notes.md.
All geometry in PLAN coordinates via G.pbox / G.pprism; object names start with FIXTURES_. No colliders (everything is
on the ceiling or flush on a wall, out of the walking volume). Materials: only M['downlight'], M['sign_exit'],
M['dark_marble'], M['brass'] (emissive only on lights and signs).

Evidence per element:
- lobby downlights: photo003 (NGN, reference only) shows small round recessed downlights in the Blackman inner lobby
  ceiling through the door glass, and the two inner mahogany piers lit by a scallop from above (wall-wash row in front
  of the door wall). The lobby ceiling itself is out of frame: grid positions are INFERRED (on the 3 entrance axes).
- EXIT signs: green in Blackman (Commons DethWench photo, CC BY-SA 3.0: green running-man/EXIT signs over the hall's
  doors). Foyer south door pairs + corridor end doors per the zone briefs. Lobby entrance signs: INFERRED (code egress
  signage over the 3 exits; no photo of the lobby's north wall).
- room-number plaques: INFERRED (no photo of the corridors): small dark plaque with a brass number bar on the latch side
  of every corridor room door, centre 1.5 m above the floor (ADA 703.4.1: 48-60 in to the baseline).
"""
import math

# ---- dimensions not in plan.json
DL_R = 0.15           # src: photo003 -- round recessed downlights through the door glass (~0.3 m diameter, inferred size)
DL_PROUD = 0.012      # lens/trim below the ceiling plane (no coplanar faces with the ceiling)
WASH_V = 9.3          # src: photo003 -- wall-wash row ~0.7 m in front of the mahogany door wall (v 10.0), lights the piers
GRID_V = (2.0, 4.6, 7.2)   # src: inferred -- general lobby grid rows, ~2.6 m pitch (foyer brief uses ~2.4 m)
EXIT_W, EXIT_H, EXIT_T = 0.33, 0.20, 0.06   # src: standard LED EXIT sign (13 x 8 in face); foyer brief 0.35 x 0.15
EXIT_GAP = 0.15       # sign bottom above the door head/casing
FOYER_DOOR_H = 2.3    # src: zone-foyer.md (4 double doors 1.8 x 2.3 m)
PLQ_W, PLQ_H = 0.20, 0.20   # src: inferred -- room-number plaque
PLQ_YC = 1.50         # src: ADA 703.4.1 (tactile sign baseline 48-60 in) -> centre 1.5 m above the floor
PLQ_OFF = 0.10        # gap between the door casing and the plaque (latch side)


def _oct(u, v, r):
    return [(u + r * math.cos(math.pi / 8 + k * math.pi / 4), v + r * math.sin(math.pi / 8 + k * math.pi / 4)) for k in range(8)]


def build(bk, G, M):
    Z = G.PLAN['zones']
    n = {'light': 0, 'exit': 0, 'plaque': 0}

    # ---------------- lobby downlights (replace the r0 LOBBY_light_* placeholders; the lead removes those)
    lob = Z['lobby']; dr = Z['blackman_doors']
    YC = G.level('lobby_ceiling')
    us = [e['u'] for e in G.PLAN['entrances']]                       # general grid on the 3 entrance axes
    pts = [(u, v, f'{i}_{j}') for i, u in enumerate(us) for j, v in enumerate(GRID_V)]
    pw = dr['pair_w']
    piers = [(a + b) / 2 for a, b in zip(dr['pairs_u'], dr['pairs_u'][1:])]   # inner piers 21.72 / 24.72
    u0, u1 = lob['poly'][0][0], lob['poly'][1][0]
    outer = [(u0 + dr['pairs_u'][0] - pw / 2) / 2, (dr['pairs_u'][-1] + pw / 2 + u1) / 2]       # outer wall panels
    pts += [(u, WASH_V, f'wash{k}') for k, u in enumerate(sorted(piers + outer))]
    for u, v, tag in pts:
        G.pprism(f'FIXTURES_lobby_light_{tag}', M['downlight'], _oct(u, v, DL_R), YC - DL_PROUD, YC)
        n['light'] += 1

    # ---------------- EXIT signs (green, emissive): face-mounted, EXIT_T proud of the wall into the room
    def exit_sign(tag, u, v_face, y0, into):
        """sign centred at u on a wall whose room-side face is v_face; into = +1 if the room is on the +v side"""
        a, b = sorted((v_face, v_face + into * EXIT_T))
        G.pbox(f'FIXTURES_exit_{tag}', M['sign_exit'], u - EXIT_W / 2, u + EXIT_W / 2, y0, y0 + EXIT_H, a, b)
        n['exit'] += 1

    def exit_sign_u(tag, u_face, v, y0, into):
        """same for a wall running along v (end walls); into = +1 if the room is on the +u side"""
        a, b = sorted((u_face, u_face + into * EXIT_T))
        G.pbox(f'FIXTURES_exit_{tag}', M['sign_exit'], a, b, y0, y0 + EXIT_H, v - EXIT_W / 2, v + EXIT_W / 2)
        n['exit'] += 1

    # lobby: over the 3 entrance doors, inside face of the front lining (v0 + 0.2 partition), INFERRED
    L2 = G.level('L2'); front_face = lob['poly'][0][1] + G.PLAN['walls']['partition']
    for e in G.PLAN['entrances']:
        exit_sign(f'lobby_{e["id"]}', e['u'], front_face, L2 + e['h'] + 0.06 + EXIT_GAP, +1)
    # foyer: over the 4 auditorium door pairs in the south wall (v 20.5 = foyer-side face)
    fy = Z['foyer']; F = G.level('foyer') + 0.01
    for k, u in enumerate(fy['auditorium_door_pairs_u']):
        exit_sign(f'foyer_{k}', u, fy['auditorium_doors_v'], F + FOYER_DOOR_H + EXIT_GAP, -1)

    # corridors: end doors + room-number plaques, from the corridors specialist's door list (single source of truth)
    try:
        import zone_corridors as C
        doors = C.door_positions(G)
        dh, case, jamb = C.DOOR_H, C.CASE, C.JAMB
    except Exception as ex:                      # corridors zone missing: no plaques / end signs
        print('[fixtures] no corridor doors:', ex); doors = []
    for did, side, u, vv, w in doors:
        if side in 'WE':                         # end double doors into the stair cores: u = corridor-side face
            exit_sign_u(f'corridor_{side}', u, vv, F + dh + case + EXIT_GAP, +1 if side == 'W' else -1)
            continue
        into = +1 if side == 'N' else -1         # N doors: wall face v0, corridor on +v
        a = u + w / 2 + jamb + case + PLQ_OFF    # latch side (+u: lever and vision lite are on +u)
        p0, p1 = sorted((vv, vv + into * 0.012))
        G.pbox(f'FIXTURES_plaque_{did}', M['dark_marble'], a, a + PLQ_W, F + PLQ_YC - PLQ_H / 2, F + PLQ_YC + PLQ_H / 2, p0, p1)
        q0, q1 = sorted((vv + into * 0.012, vv + into * 0.016))
        G.pbox(f'FIXTURES_plaque_{did}_no', M['brass'], a + 0.04, a + PLQ_W - 0.04, F + PLQ_YC + 0.01, F + PLQ_YC + 0.06, q0, q1)
        n['plaque'] += 1
    print(f'[fixtures] lights {n["light"]}  exit signs {n["exit"]}  plaques {n["plaque"]}')
