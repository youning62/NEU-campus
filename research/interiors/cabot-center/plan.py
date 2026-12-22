"""Cabot Center interior plan (OWNED BY THE CABOT LEAD). Run:  python3 -I research/interiors/cabot-center/plan.py
Writes research/interiors/cabot-center/plan.json (never edit the JSON by hand; zones read it through georef.py).

Frame (u, v), metres, = the exterior module's own hall corners (src/world/b/westvillage/cabot-center.js, READ ONLY):
  origin = hall corner N (-38.2, -9.1)  (Huntington Ave / Cabot Quad corner)
  +u = unit(N -> W)  along the Huntington Ave face toward Forsyth St   (world dir (-0.8689, 0.4950))
  +v = unit(N -> E)  along the quad (NE) face, into the block, toward Barletta (world dir (0.4924, 0.8704))
  W(u, v) = N + u*TU + v*NV.  NOTE: this frame is LEFT-handed in plan view (TU x NV = -1 in x/z); georef.py handles rotations.

Every record carries `src` (where the number comes from) and `conf`:
  exterior = from the exterior module / OSM / BPDA (exact by construction)
  photo    = counted/measured on a photo listed in brief.md (precision noted)
  eap      = topology from the official EAP facility maps (NOT to scale: order/adjacency only, never a coordinate)
  ask      = NOT KNOWN: placeholder extent only, listed in brief.md "待问用户"; zones must keep these plain and minimal
"""
import json, math, pathlib

ROOT = pathlib.Path(__file__).resolve().parents[3]
OUT = ROOT / 'research/interiors/cabot-center/plan.json'

N = (-38.2, -9.1); Wc = (-88.4, 19.5); E = (-12.33, 36.63); S = (-63.37, 63.65)
A_NW = (-18.4, 25.9); A_M = (-11.7, 22.0); A_N = (-2.3, 16.7); A_E = (4.1, 28.1); A_S = (-62.1, 65.9)


def unit(a, b):
    d = (b[0] - a[0], b[1] - a[1]); L = math.hypot(*d); return (d[0] / L, d[1] / L)


TU = unit(N, Wc); NV = unit(N, E)


DET = TU[0] * NV[1] - TU[1] * NV[0]


def UV(p):
    """exact inverse of W(u, v) = N + u*TU + v*NV (same as georef.UV)"""
    dx, dz = p[0] - N[0], p[1] - N[1]
    return (round((dx * NV[1] - dz * NV[0]) / DET, 3), round((TU[0] * dz - TU[1] * dx) / DET, 3))


def inset(poly, d):
    """offset a closed plan polygon by d (d < 0 = inward), miter joins."""
    n = len(poly)
    area = sum(poly[i][0] * poly[(i + 1) % n][1] - poly[(i + 1) % n][0] * poly[i][1] for i in range(n)) / 2
    sg = 1 if area > 0 else -1
    out = []
    for i in range(n):
        a, b, c = poly[i - 1], poly[i], poly[(i + 1) % n]
        def nrm(p, q):
            L = math.hypot(q[0] - p[0], q[1] - p[1]) or 1
            return ((q[1] - p[1]) / L * sg, -(q[0] - p[0]) / L * sg)
        n1, n2 = nrm(a, b), nrm(b, c)
        mx, mv = n1[0] + n2[0], n1[1] + n2[1]; ml = math.hypot(mx, mv) or 1; mx /= ml; mv /= ml
        k = 1 / max(0.35, mx * n1[0] + mv * n1[1])
        out.append((round(b[0] + mx * k * d, 3), round(b[1] + mv * k * d, 3)))
    return out


hall = [UV(p) for p in (N, Wc, S, E)]
annex = [UV(p) for p in (A_NW, A_M, A_N, A_E, A_S, S, E)]   # notch on the quad + 0.7-2.6 m strip along the SE face
_ae, _as = UV(A_E), UV(A_S)
annex_notch = [UV(A_NW), UV(A_M), UV(A_N), _ae, (0.0, round(_ae[1] + (_as[1] - _ae[1]) * (-_ae[0]) / (_as[0] - _ae[0]), 3)), UV(E)]

GRADE = 0.15
RISER = 0.16          # assumed riser for the 4 counted entrance steps (to be measured by the shell specialist)

plan = {
    'frame': {'origin_world': N, 'TU': TU, 'NV': NV, 'note': 'W(u,v) = origin + u*TU + v*NV; left-handed in plan view'},
    'levels': {
        'grade': GRADE,                                   # game ground at the quad / Huntington (exterior convention)
        'cage': GRADE,                                    # conf photo: the 3 grey steel door pairs in the hall's NE face sit at quad grade (sv_2024-09_X1Jb_h230/h260, Kim 2022 photosphere)
        'l1': round(GRADE + 4 * RISER, 3),                # conf photo: 4 risers up to the entrance landing (huntnews Cabot.jpeg, sv_2024-09_NJYEkn_h173); riser height ASSUMED 0.16
        'l2': None,                                       # conf ask: floor 2 (Solomon Court level per EAP) height unknown
        'cage_eave_in': 11.4 - 0.6,                       # underside of roof structure ~ eave minus truss depth: conf ask (exterior eave 11.4, ridge 12.9)
        'annex_roof': 7.8,                                # exterior
    },
    'lines': {
        'hall_foot': hall,
        'hall_ui': inset(hall, -0.3),                     # inner skin line of the hall (exterior walls are single-sided)
        'annex_foot': annex,
        'annex_notch': annex_notch,                       # the 18.4 x 13.1 m block on the quad (lobby / main office / stairs per EAP)
        'annex_notch_ui': inset(annex_notch, -0.3),
    },
    'rooms': [
        {'id': 'cage', 'poly': inset(hall, -0.3), 'y': 'cage', 'conf': 'exterior+eap',
         'src': 'EAP-Cabot-Cage p2 ("Cage", floor 1); huntnews CabotTrack_01_23_2026 (track + turf + nets inside the glass hall); NGN 2022-05 testing photos',
         'note': 'the whole glazed hall = one volume; its SE side is a solid wall with a door to the hallway (NGN 041122_AS_Cabot_Testing_07)'},
        {'id': 'annex_l1', 'poly': inset(annex_notch, -0.3), 'y': 'l1', 'conf': 'exterior+eap',
         'src': 'EAP F1: entrance 1 -> hallway -> main office, 2 stair arrows north of the office; partition positions NOT known',
         'note': 'lobby/vestibule + main office + stairs inside; the internal walls are ASK (keep the room open, one desk max)'},
    ],
    'doors': [
        {'id': 'quad_main', 'label': 'Main entrance (Cabot Quad)', 'zh': '主入口（卡伯特广场）', 'conf': 'exterior+photo',
         'c': UV((-15.9, 24.5)), 'w': 1.9, 'n': (0.0, -1.0),
         'out': (UV((-15.9, 24.5))[0], round(UV((-15.9, 24.5))[1] - 2.2, 3)), 'in': (UV((-15.9, 24.5))[0], round(UV((-15.9, 24.5))[1] + 1.6, 3)),
         'y_out': GRADE, 'y': 'l1',
         'group_u_real': [-10.8, -3.4], 'head_real': 3.0,
         'exterior_openings': {'ribbon_u': [-9.04, -0.6], 'door_u': [-3.79, -1.89]},
         'src': 'exterior annex door (cabot-center.js dr0..dr1, world (-15.9, 24.5)); photo: granite-clad annex face with GODFREY LOWELL CABOT lettering, 4 steps + ramp, '
                'door group of ~4 glazed pairs WIDER than the exterior\'s 1.9 m door (sv_2024-09_TEbbDY_h206, huntnews Cabot.jpeg); exact door-group extent: shell specialist measures'},
        {'id': 'cage_quad_service', 'label': 'Cage door (Cabot Quad)', 'zh': '跑道馆侧门（卡伯特广场）', 'conf': 'photo', 'face': 'hall NE (u = 0)', 'open': False,
         'groups': [{'v': [12.0, 15.0], 'leaves': 3, 'h': 2.2}, {'v': [16.85, 19.85], 'leaves': 3, 'h': 2.2}],
         'pier': [15.0, 16.85],
         'c': (0.0, 18.35), 'n': (-1.0, 0.0), 'out': (-2.0, 18.35), 'in': (2.0, 18.35), 'y_out': GRADE, 'y': 'cage',
         'teleport': 'registered as the Cage door (lead r1 review): the only sourced opening between the quad and the Cage',
         'src': 'shell specialist r1 (shell-notes ASK 5): 2 groups of 3 grey steel leaves, both jambs ray-cast from Street View X1Jb '
                'h200/h230/h260 in 2 headings each (f 381 px), relative residual <= 0.08 m, absolute +-0.5 m (pano GPS); brick pier between'},
        {'id': 'annex_cage_partition', 'conf': 'photo', 'face': 'hall NE (u = 0), v 40.2..52.5 (wall between the Cage and the annex)',
         'glazed_y': [4.5, 7.92],
         'src': 'track26 / ngn09 inside views: this part of the NE wall is glazed from ~4.5 m up (interior windows from the annex upper floor '
                'into the Cage) above a white wall; it is an INTERIOR partition (the annex hides it from outside), so lane B owns it'},
        {'id': 'cage_hall_door', 'conf': 'eap+photo', 'face': 'hall SE wall (v = 52.5 side)', 'open': True,
         'src': 'EAP F1 (Cage door off the hallway, AED by it); NGN 041122_AS_Cabot_Testing_07 (door in the tall solid wall); POSITION ASK'},
    ],
    'not_found': [
        'metric floor plan of any floor (only the schematic EAP maps; Google Maps has no indoor map for Cabot)',
        'internal partitions of the annex (lobby / main office / stair positions)',
        'where the F1 hallway runs between the Cage and Barletta (the exterior strip along the SE face is only 0.7-2.6 m wide)',
        'stair type/size and the floor-2 level',
        'Solomon Court position: EAP puts it on floor 2 SE of the Cage, which is inside lane A\'s Barletta 15.3 m block (assumption to confirm)',
        'track layout (lane count, oval vs straights) and infield extents in the Cage',
    ],
}

OUT.write_text(json.dumps(plan, indent=1))
print('wrote', OUT)
for k, v in plan['lines'].items():
    print(k, v)
