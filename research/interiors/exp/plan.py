"""EXP interior plan generator (OWNED BY THE EXP LEAD).  python3 -I research/interiors/exp/plan.py
Writes research/interiors/exp/plan.json (read by assets/blender/interiors/exp/georef.py) and a plan figure
.agent/exp-lead/plan.png.

r2: fitted to the OFFICIAL design-stage plans in the BPDA Project Notification Form (May 2019, Payette), Appendix A
Level 1 / Level 2 (www.bostonplans.org/getattachment/1463f4bf-05a4-4996-8593-2e6cfcb7453e, raw only). As-built changes
known from photos are kept (spiral stair core, cafe). Other evidence:
  - the exterior outline (src/world/b/columbus/exp.js, ported exactly in georef.py) and its 3 doors,
  - NEU News 2023-06-07 tour text + photos (robotics high bay at the street with 12-ton crane, curved glazing + glass
    garage door; front-entrance lobby with a large staircase up to the 2nd-floor cafe/Ideation space, which overlooks
    the robotics bay and the makerspace; spiral stair through the core under a skylight),
  - the exterior/Esri skylight domes on the L roof (game (137,297) and (128.5,308)) = top of the spiral-stair core,
  - the BPDA slab levels (ground 0, F2 5.0, then 4.5 m floors).
Every record carries 'conf': 'exterior' (fixed by the exterior), 'text' (stated in an NEU source), 'photo' (seen in a
photo, position inferred), 'inferred' (layout guess). All plan coords (u, v): see georef.py docstring.
"""
import json, math, pathlib, sys

ROOT = pathlib.Path(__file__).resolve().parents[3]
sys.path.insert(0, str(ROOT / 'assets/blender/interiors/exp'))
import georef as G
from shapely.geometry import Polygon, Point, box
from shapely import affinity

GI = Polygon(G.RING_UV['Gi']).buffer(0)      # interior ground-floor inner face (0.15 m inside the exterior glass)
UI = Polygon(G.RING_UV['Ui']).buffer(0)      # interior upper-floor inner face
FG = Polygon(G.RING_UV['Fg']).buffer(0)


def R(x, nd=2):
    return round(x, nd)


def poly_of(geom):
    if geom.geom_type == 'MultiPolygon':
        geom = max(geom.geoms, key=lambda g: g.area)
    c = list(geom.exterior.coords)[:-1]
    if Polygon(c).exterior.is_ccw is False:
        c = c[::-1]
    return [[R(u), R(v)] for u, v in c]


def clip(rect):
    return poly_of(box(rect[0], rect[2], rect[1], rect[3]).intersection(GI))


levels = {
    'ground': 0.0, 'ceil_g': 4.6, 'f2': 5.0, 'ceil_f2': 9.1, 'f3': 9.5, 'f4': 14.0, 'f5': 18.5, 'f6': 23.0,
    'f7': 27.5, 'f8': 32.0, 'roof_l': 38.5, 'robotics_ceiling': 9.3, 'crane_rail': 7.9, 'slab': 0.4,
}

# ------------------------------------------------------------------ official plan fit (r2)
# BPDA PNF 2019 (Payette), Appendix A "Level 1 Plan" (pdf p.113, image p-005.jpg 1444x1315) and "Level 2 Plan" (p.114,
# p-008.jpg 1444x1259); fit by fit_pnf.py (chamfer fit of the exterior F / Fin ring, v < 12 = Columbus face, notch,
# E corner, S corner), rotation fixed to 0 (the free fit drifts to -4 deg: design-stage vs as-built OSM outline):
#   L1: image (X, Y) = (551.3 + 15.992 u, 1165.9 - 15.992 v)   RMS 0.53 m (median 0.13, p90 0.96; S-corner tower face off ~1.5-3 m)
#   L2: image (X, Y) = (566.0 + 17.831 u, 1132.7 - 17.831 v)   RMS 0.44 m (median 0.11, p90 0.67) against Fin
# Independent checks: the L1 east door lands on the exterior EN notch (46.5, 22.9) and the west door on the W face
# (-24.2, 21.6); the main vestibule sits in the exterior blue-glass notch (u -5.4..0.5).
FIT = {'L1': {'s': 15.992, 'tx': 551.3, 'ty': 1165.9, 'rms_m': 0.53}, 'L2': {'s': 17.831, 'tx': 566.0, 'ty': 1132.7, 'rms_m': 0.44}}
def L1(X, Y): f = FIT['L1']; return (R((X - f['tx']) / f['s']), R(-(Y - f['ty']) / f['s']))
def L2(X, Y): f = FIT['L2']; return (R((X - f['tx']) / f['s']), R(-(Y - f['ty']) / f['s']))

# ------------------------------------------------------------------ doors: REAL positions from the PNF Level 1 plan
# (the exterior exp.js DOORS are guesses at other places: requests.md #15 asks lane A to move them)
doors = []
fg = G.RING_UV['Fg']
SEEDS = [('main', L1(512, 1190), 5.0, 'Main entrance (Columbus Ave, in the glass notch)'),
         ('east', L1(1295, 800), 3.0, 'East entrance (ISEC plaza side)'),
         ('west', L1(165, 820), 2.4, 'West entrance (busway / Ruggles side)')]
for did, (u0, v0), w, label in SEEDS:
    best = None
    for i in range(len(fg)):
        a, b = fg[i], fg[(i + 1) % len(fg)]
        du, dv = b[0] - a[0], b[1] - a[1]; L2_ = du * du + dv * dv
        if L2_ < 0.25: continue                         # skip the tiny offset-artifact segments in the notches
        t = max(0, min(1, ((u0 - a[0]) * du + (v0 - a[1]) * dv) / L2_))
        pu, pv = a[0] + du * t, a[1] + dv * t; d = math.hypot(pu - u0, pv - v0)
        if best is None or d < best[0]:
            L = math.sqrt(L2_); best = (d, pu, pv, du / L, dv / L)
    _, pu, pv, tu, tv = best
    nu, nv = -tv, tu
    if not FG.contains(Point(pu + nu * 0.5, pv + nv * 0.5)): nu, nv = -nu, -nv
    doors.append({'id': did, 'label': label, 'conf': 'plan', 'w': w, 'opening_w': R(w + 0.3), 'plan_px_L1': None,
                  'glass': [R(pu), R(pv)], 'door_line': [R(pu + nu * 0.15), R(pv + nv * 0.15)],
                  't': [R(tu, 4), R(tv, 4)], 'n': [R(nu, 4), R(nv, 4)],
                  'out': [R(pu - nu * 3.1), R(pv - nv * 3.1)], 'in': [R(pu + nu * 3.2), R(pv + nv * 3.2)],
                  'vestibule': {'depth': 2.6, 'from': 'door_line'}})
D = {d['id']: d for d in doors}

# ------------------------------------------------------------------ rooms (L1 = ground, L2 = F2), PNF pixel -> plan
rooms = [
    # ground floor (y 0)
    {'id': 'vest_main', 'level': 'ground', 'conf': 'plan', 'poly': clip([-5.4, 0.54, -5.0, 6.0]),
     'note': 'main vestibule in the exterior blue-glass notch (PNF L1 x 465-560); double doors at both ends'},
    {'id': 'lobby', 'level': 'ground', 'conf': 'plan', 'rect': [-5.4, 0.54, 6.0, 19.1],
     'note': 'stair hall (PNF L1 yellow x 465-560, y 860-1060): the front stair runs up its east side; double height over lobby_void; '
             'glass wall to the robotics bay on u 0.54 (doors at v 6.8 and 9.6)'},
    {'id': 'robotics', 'level': 'ground', 'conf': 'plan', 'poly': clip([0.54, 50.0, -5.0, 12.6]),
     'note': 'ROBOTICS HIGH BAY LAB (PNF L1 x 560-1290, y 965-1170): Columbus face + E corner glazing, bifold door u 16.8-22.2, '
             'overhead gantry; open to robotics_ceiling'},
    {'id': 'labs_s', 'level': 'ground', 'conf': 'plan', 'rect': [0.54, 32.5, 12.6, 19.1],
     'note': 'NOT public: lab strip between robotics and the corridor (glass-fronted rooms, doors to corr_main)'},
    {'id': 'corr_main', 'level': 'ground', 'conf': 'plan', 'poly': clip([-30.0, 50.0, 19.1, 23.5]),
     'note': 'E-W public corridor (PNF L1 y 790-860) from the west door to the east door'},
    {'id': 'elev_hall', 'level': 'ground', 'conf': 'plan', 'poly': clip([-30.0, -20.0, 6.6, 19.1]),
     'note': 'west N-S hall (PNF L1 x 178-230) with the south elevator bank (2 cars facing -u)'},
    {'id': 'makerspace_g', 'level': 'ground', 'conf': 'plan', 'rect': [-6.0, 22.8, 23.5, 32.9],
     'note': 'NOT public: L1 makerspace/workshops (green), 3 double doors to corr_main at u 1, 11, 18'},
    {'id': 'restrooms_g', 'level': 'ground', 'conf': 'plan', 'rect': [-20.0, -13.2, 23.8, 32.9], 'note': 'restrooms, doors to corr_main'},
    # 2nd floor (y 5.0)
    {'id': 'f2_walk_w', 'level': 'f2', 'conf': 'plan', 'rect': [-5.4, -3.7, 3.6, 19.1],
     'note': 'F2 walkway west of the lobby_void (PNF L2 x 465-500), lounge seats at its south end'},
    {'id': 'f2_corridor', 'level': 'f2', 'conf': 'plan', 'poly': clip([-21.5, 34.0, 19.1, 24.3]),
     'note': 'F2 E-W public corridor (PNF L2 y 700-800); the front stair arrives at its south edge (u -2..0.3, v 19.1)'},
    {'id': 'ideation', 'level': 'f2', 'conf': 'plan+text', 'rect': [15.9, 28.3, 12.6, 19.1],
     'note': 'open area (PNF L2 x 850-1070, y 810-910) on the robotics void edge = cafe/Ideation overlook (text: overlooks robotics)'},
    {'id': 'east_lounge', 'level': 'f2', 'conf': 'plan', 'poly': poly_of(box(28.3, 19.1, 50.0, 62.0).intersection(UI.buffer(-0.1))),
     'note': 'lounge along the NE face (PNF L2 x 1060-1290, y 40-800) with soft seating; the ISEC bridge door at u 35-40.6, v 40-44.5'},
    {'id': 'cafe', 'level': 'f2', 'conf': 'inferred', 'rect': [29.5, 37.5, 24.3, 31.5],
     'note': 'cafe counter placed at the south end of the east lounge (not on the 2019 plan; text: public cafe with seating)'},
    {'id': 'spiral_lounge', 'level': 'f2', 'conf': 'photo', 'rect': [12.0, 28.3, 24.3, 33.0],
     'note': 'as built: lounge around the spiral-stair foot (photo x760: blue sofas, gold slats, elevators behind); the 2019 plan has makerspace here'},
    {'id': 'seminar_f2', 'level': 'f2', 'conf': 'plan', 'rect': [0.54, 15.9, 12.6, 19.1], 'note': 'NOT public: 4 seminar rooms with glass fronts to the corridor'},
    {'id': 'makerspace', 'level': 'f2', 'conf': 'plan', 'rect': [-6.0, 12.0, 24.3, 36.0],
     'note': 'NOT walkable: MAKERSPACE (PNF L2) behind a glass wall along v 24.3 and u 12'},
]

# ------------------------------------------------------------------ voids, stairs, elevators
voids = [
    {'id': 'lobby_void', 'conf': 'plan', 'rect': [-3.7, 0.54, 3.6, 19.1], 'y0': 0.0, 'y1': 9.1,
     'note': 'double-height stair hall (PNF L2 "open to below" x 500-560, y 905-1090) incl. the stair opening; F2 guard on u -3.7 and on v 19.1 east of the stair top'},
    {'id': 'stair_open', 'conf': 'plan', 'rect': [-2.1, 0.4, 12.5, 19.1], 'note': 'part of lobby_void above the upper flight'},
    {'id': 'robotics_void', 'conf': 'plan', 'room': 'robotics', 'y0': 0.0, 'y1': 9.3,
     'note': 'robotics bay open to 9.3 (PNF L2 x 565-1290, y 910-1150); F2 overlook glass along v 12.6 (ideation) and u 0.54 (lobby_void side)'},
    {'id': 'spiral', 'conf': 'photo', 'center': [R(G.UV(137.0, 297.0)[0]), R(G.UV(137.0, 297.0)[1])], 'ru': 4.6, 'rv': 3.6,
     'levels': ['f3', 'f4', 'f5', 'f6', 'f7', 'f8'], 'skylight': 'roof_l',
     'note': 'NOT on the 2019 plan (design had a scissor stair in the makerspace); as built (photos) the spiral rises through the core under the L-roof skylight dome at game (137,297)'},
]
sc = voids[-1]['center']
stairs = [
    {'id': 'front_stair', 'conf': 'plan', 'rect': [-2.1, 0.3, 9.6, 19.1], 'rise': [0, 1], 'y0': 0.0, 'y1': 5.0,
     'landing': [-2.1, 0.3, 13.75, 14.95], 'risers': 30,
     'note': 'PNF L1 x 520-555, y 860-1010 (straight, along the east side of the stair hall, rising north to the F2 corridor). '
             '2 flights x 15 risers (0.1667) + landing 1.2 m; tread 0.277; 2.4 m wide'},
    {'id': 'spiral', 'conf': 'photo', 'center': sc, 'ru': 3.4, 'rv': 2.6, 'y0': 5.0, 'walk_to': 'f3', 'visual_to': 'f8',
     'note': 'white sculptural stair in a rounded-triangle plan; walkable F2 -> F3 ring only, visual up to F8'},
]
elevators = [
    {'id': 'elev_s', 'conf': 'plan', 'cars': [[-19.9, -17.4, 9.9, 12.5], [-19.9, -17.4, 12.7, 15.3]], 'door_face': [-1, 0],
     'core': [-20.0, -13.2, 9.7, 16.3], 'levels': ['ground', 'f2'], 'note': 'PNF L1/L2 south passenger bank (x 230-300), doors into elev_hall'},
    {'id': 'elev_n', 'conf': 'plan', 'cars': [[-13.0, -9.9, 24.5, 26.9], [-9.7, -6.5, 24.5, 26.9]], 'door_face': [0, -1],
     'core': [-13.2, -6.3, 23.5, 27.2], 'levels': ['ground', 'f2'], 'note': 'PNF L1/L2 north bank (x 340-450, y 735-775), doors into the corridor'},
]

# ------------------------------------------------------------------ columns (PNF L1/L2 column marks near the public rooms)
cols = [list(L1(X, Y)) for X, Y in [(190, 665), (190, 780), (420, 625), (560, 860), (733, 860), (905, 860), (1080, 860), (470, 1085)]]

# ------------------------------------------------------------------ furniture anchors
furniture = {
    'welcome_desk': [[-5.0, -3.6, 15.0, 18.5]],          # rect along the west wall of the stair hall, opposite the stair
    'lobby_benches': [[-4.5, 8.0], [-4.5, 11.5]],
    'cafe_counter': [[30.5, 36.5, 25.0, 26.2]],
    'ideation_clusters': [[18.5, 15.5], [23.0, 15.8], [26.5, 16.2], [16.0, 28.5], [25.5, 29.5], [35.0, 36.0], [35.5, 50.0], [33.5, 57.0]],
    'pendant_globes': [[17.0, 15.0], [21.0, 16.0], [25.0, 15.0], [15.5, 30.0], [26.0, 27.0], [34.0, 34.0]],
    'robots': [[10.0, 6.0], [28.0, 7.0]],
    'garage_door': [L1(820, 1170)[0], L1(905, 1170)[0]],  # u range: BIFOLD DOOR on the Columbus glazing (PNF L1)
    'gantry_rails_u': [L1(565, 0)[0] + 0.6, L1(1100, 0)[0]],   # overhead gantry span (PNF L1 dashed frame x 565-1100)
    'gantry_v': [L1(0, 1140)[1], L1(0, 965)[1]],
    'sign_exp_lobby': [[-5.3, 12.0]],                     # wall sign on the west wall of the stair hall, facing +u
    'lounge_f2_south': [[-4.6, 2.0]],                     # PNF L2 lounge chairs above the vestibule (clipped to Ui)
}

plan = {
    'frame': {'O': list(G.O), 'TU': list(G.TU), 'NV': list(G.NV), 'rot': G.ROT},
    'levels': levels, 'doors': doors, 'rooms': rooms, 'voids': voids, 'stairs': stairs, 'elevators': elevators,
    'columns_round': cols, 'furniture': furniture, 'fit': FIT,
    'sources': {'L1': 'BPDA PNF 2019 Appendix A p.113 (research/raw/interiors/exp/bpda/img/p-005.jpg)', 'L2': 'p.114 (p-008.jpg)'},
    'rings_uv': {k: [[R(u), R(v)] for u, v in G.RING_UV[k]] for k in ('Gi', 'Ui')},
}
out = ROOT / 'research/interiors/exp/plan.json'
out.write_text(json.dumps(plan, indent=1))
print('wrote', out)
for d in doors: print(d['id'], 'glass', d['glass'], 'n', d['n'], 'in', d['in'], 'out', d['out'])

# ------------------------------------------------------------------ figure
try:
    import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
    fig, ax = plt.subplots(figsize=(12, 12))
    for k, c in (('F', 'k'), ('Fg', 'b'), ('Gi', 'c')):
        p = G.RING_UV[k] + [G.RING_UV[k][0]]; ax.plot([a for a, b in p], [b for a, b in p], c, lw=0.8)
    def draw(poly, c, lab, ls='-'):
        p = list(poly) + [poly[0]]; ax.plot([a for a, b in p], [b for a, b in p], c, ls=ls, lw=1.3)
        cu = sum(a for a, b in poly) / len(poly); cv = sum(b for a, b in poly) / len(poly); ax.text(cu, cv, lab, color=c, fontsize=8, ha='center')
    for r in rooms: draw(G.rpoly(r), 'g' if r['level'] == 'ground' else 'm', r['id'], '-' if r['level'] == 'ground' else '--')
    for v in voids:
        if 'rect' in v: draw(G.rect(v['rect']), 'orange', v['id'], ':')
    e = voids[3]; ax.add_patch(plt.matplotlib.patches.Ellipse(e['center'], 2 * e['ru'], 2 * e['rv'], fill=False, color='r'))
    for s in stairs[:1]: draw(G.rect(s['rect']), 'r', s['id'])
    for c in elevators[0]['cars']: draw(G.rect(c), 'k', '')
    for u, v in cols: ax.add_patch(plt.Circle((u, v), 0.3, color='grey'))
    for d in doors:
        ax.plot(*d['glass'], 'g^', ms=9); ax.plot(*d['in'], 'gx'); ax.plot(*d['out'], 'go'); ax.text(*d['glass'], d['id'])
    ax.set_aspect('equal'); ax.grid(True); ax.set_xticks(range(-30, 50, 5)); ax.set_yticks(range(-10, 70, 5))
    pathlib.Path(ROOT / '.agent/exp-lead').mkdir(parents=True, exist_ok=True)
    plt.savefig(ROOT / '.agent/exp-lead/plan.png', dpi=80)
except Exception as ex:
    print('figure skipped', ex)
