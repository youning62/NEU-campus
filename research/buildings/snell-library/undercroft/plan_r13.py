"""Snell r13 (structure + stairs/ramps from all owner photos, 2026-12-24): turn the r10 undercroft plan (the state of
owner-approved image 114 = commit 8217b25) into the r13 plan. Re-runnable: it always starts from the r10 plan kept in
git (8217b25:src/world/b/core/_site/snell-undercroft-plan.json, saved next to this script as plan_r10.json).

  python3 -I research/buildings/snell-library/undercroft/plan_r13.py

Evidence per item: .agent/snell/structure.md (photo map + structure sheet of this round).
"""
import json, os

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '..', '..', '..', '..'))
OUT = os.path.join(ROOT, 'src/world/b/core/_site/snell-undercroft-plan.json')
P = json.load(open(os.path.join(HERE, 'plan_r10.json')))
T = P['levels']['T']


def drop(lst, pred): return [x for x in lst if not pred(x)]


# ---------------------------------------------------------------- 1. W frontage e1: outer layer to the floor-3 soffit
# snell-45, snell-46, Commons 04, snell-43, isec-exp-22: the W columns (u 55.5) run from the terrace to the floor-3
# soffit (7.9); floor 2 is a recessed inner layer (face u 53.0) whose top meets that soffit; the ground floor (cafe
# storefront) is set back again under the floor-2 slab (F2 4.45).
for c in P['columns']:
    if abs(c['uv'][0] - 55.5) < 0.01: c['top'] = 'soffit'
P['high'].append({'name': 'e1High', 'p': [[53.0, -0.45], [55.9, -0.5], [56.0, 23.0], [53.0, 23.0]],
                  '_doc': 'r13: double-height strip between the W outer columns and the recessed floor-2 layer (snell-45/46, Commons 04)'})
P['floor2Faces'].append({'name': 'e1Inner', 'a': [53.0, -0.45], 'b': [53.0, 23.0],
                         '_doc': 'r13: recessed floor-2 layer of the W frontage, 4-lite window band per bay (snell-45/46, Commons 04)'})
P['floor2Faces'] += [{'name': 'e1South', 'a': [53.0, 23.0], 'b': [56.0, 23.0], 'solid': True},
                     {'name': 'e1North', 'a': [55.9, -0.5], 'b': [53.0, -0.45], 'solid': True}]
for bm in P['beams']:      # beams under the floor-2 slab stop at the recessed floor-2 face
    if bm['b'][0] == 56.0: bm['b'][0] = 53.0
# e3 north tall column (Commons 04: a full-height column left of the doors, flanking the stair with the s 7.3 one)
P['columns'].append({'uv': [61.0, 30.6], 'w': 1.2, 'd': 1.2, 'top': 'soffit', 'name': 'e3Col0',
                     '_doc': 'r13: Commons 04 (OK 1.17 %) tall column left of the doors; its right edge lines up with the stair top end'})

# ---------------------------------------------------------------- 2. NW stair: bike ramp beside the green column
# snell-34 / snell-32: two rails with a NO BICYCLE PARKING sign at their foot flank a smooth sloped strip just west of
# the #LIKEAHUSKY column (u 40.7-41.8); the flight is split there.
P['stairs'] = drop(P['stairs'], lambda s: s['name'] == 'nw')
P['stairs'] += [{'name': 'nwEast', 'a': [32.7, 0.0], 'b': [40.7, 0.0], 'out': [0, -1], 'n': 7, 'run': 0.38},
                {'name': 'nwWest', 'a': [41.8, 0.0], 'b': [47.8, 0.0], 'out': [0, -1], 'n': 7, 'run': 0.38, 'cheeks': True}]
# ---------------------------------------------------------------- 3. W stair: three flights split by two bike ramps
# snell-46 (strip 1 straight under the column at v 4.4, sign on its foot rail), snell-45 (strip 2 at the v 10.6
# column, south flight ends at the dark granite planter wall), Commons 04 (strip 2 seen from the south). No concrete
# planter in the stair (r2-r10 had one at v 6.05-8.55: no photo shows it).
P['stairs'] = drop(P['stairs'], lambda s: s['name'] == 'west')
P['stairs'] += [{'name': 'westA', 'a': [56.0, -0.5], 'b': [56.0, 3.85], 'out': [1, 0], 'n': 10, 'run': 0.33},
                {'name': 'westB', 'a': [56.0, 4.95], 'b': [56.0, 10.05], 'out': [1, 0], 'n': 10, 'run': 0.33},
                {'name': 'westC', 'a': [56.0, 11.15], 'b': [56.0, 14.0], 'out': [1, 0], 'n': 10, 'run': 0.33}]
P['planters'] = drop(P['planters'], lambda p: p['name'] == 'westStairConcrete')
DW = 9 * 0.33     # W flight depth
DN = 6 * 0.38     # NW flight depth
P['ramps'] += [
    {'name': 'bikeNW', 'kind': 'bike', 'a': [41.25, 0.0], 'b': [41.25, -DN], 'w': 1.1, 'y0': T, 'y1': 0.0},
    {'name': 'bikeW1', 'kind': 'bike', 'a': [56.0, 4.4], 'b': [56.0 + DW, 4.4], 'w': 1.1, 'y0': T, 'y1': 0.0},
    {'name': 'bikeW2', 'kind': 'bike', 'a': [56.0, 10.6], 'b': [56.0 + DW, 10.6], 'w': 1.1, 'y0': T, 'y1': 0.0},
]

# ---------------------------------------------------------------- 4. e3 entrance: stair between the two tall columns
# Commons 04: one straight flight between the columns (top v 31.2-37.7), 3 rails (both ends + centre), hedge planters
# on the terrace on both sides with stainless guard rails on the terrace edge; snell-42 / isec-exp-22: a granite
# planter with the spruce beside the s 7.3 column and an ADA ramp with rails on both sides running south from the
# stair's south end along the facade (its bottom end is not visible in any photo: asked the owner).
P['fanStairs'] = [{'name': 'e3Front', 'top': [[60.6, 31.2], [60.6, 37.7]], 'footU': 63.86, 'n': 7,
                   '_doc': 'r13: e3 flight between the tall columns only (Commons 04); was v 23-40 (r9-r12)'}]
P['terraceExtra'].append({'name': 'e2Front', 'p': [[58.29, 23.0], [61.6, 23.0], [61.6, 31.2], [59.43, 31.0]]})
P['planters'] = drop(P['planters'], lambda p: p['name'] in ('e3NorthPlanter', 'e2e3FlightSouthCheek', 'e2e3FlightNorthCheek'))
P['planters'] += [
    {'name': 'e2Hedge', 'p': [[59.7, 23.3], [61.45, 23.3], [61.45, 29.9], [59.7, 29.9]], 'h': 0.6, 'base': 'T', 'kind': 'granite',
     '_doc': 'r13: hedge planter on the terrace N of the e3 stair (Commons 04 left of the doors)'},
    {'name': 'e3Spruce', 'p': [[60.2, 39.05], [61.45, 39.05], [61.45, 41.2], [60.2, 41.2]], 'h': 0.45, 'base': 'T', 'kind': 'conifer',
     'tree': [60.8, 40.3], 'treeH': 3.3, '_doc': 'r13: granite planter with the spruce beside the s 7.3 column (snell-42)'},
    {'name': 'e3Hedge', 'p': [[60.2, 41.2], [61.45, 41.2], [61.45, 45.2], [60.2, 45.2]], 'h': 0.6, 'base': 'T', 'kind': 'granite',
     '_doc': 'r13: hedge planter on the terrace S of the e3 stair (Commons 04 right of the doors)'},
    {'name': 'e3FlightNorthCheek', 'p': [[60.6, 30.9], [63.86, 30.9], [63.86, 31.2], [60.6, 31.2]], 'h': 0.1, 'base': 0.0, 'kind': 'wall'},
    {'name': 'e3FlightSouthCheek', 'p': [[60.6, 37.7], [63.86, 37.7], [63.86, 38.0], [60.6, 38.0]], 'h': 0.1, 'base': 0.0, 'kind': 'wall'},
    {'name': 'e2PlantingBed', 'p': [[61.6, 23.0], [63.86, 23.0], [63.86, 30.9], [61.6, 30.9]], 'h': -0.95, 'base': 'ground', 'kind': 'granite',
     '_doc': 'r13: planting bed at grade below the e2 terrace edge (Commons 04 grasses with a low edge)'},
]
P['ramps'].append({'name': 'e3South', 'a': [62.4, 39.3], 'b': [62.4, 45.35], 'w': 1.6, 'y0': T, 'y1': 0.0,
                   '_doc': 'r13 PROVISIONAL: ADA ramp from the e3 stair south end running south along the facade (snell-42, isec-exp-22); bottom end not in any photo, owner asked'})
P['terraceExtra'].append({'name': 'e3RampHead', 'p': [[60.6, 38.0], [63.2, 38.0], [63.2, 39.3], [60.6, 39.3]]})

# rails: drop the r9-r12 e2/e3 flight rails and the mis-placed bike-sign rails, add the photo ones
P['rails'] = [r for r in P['rails'] if not (r['p'][0][0] in (59.9, 60.2, 60.45, 60.8) and r['p'][-1][0] == 63.4)]
P['rails'] = [r for r in P['rails'] if r['p'] not in ([[56.0, 2.2], [58.97, 2.2]], [[56.0, 12.6], [58.97, 12.6]],
                                                       [[39.9, 0.0], [39.9, -2.28]], [[41.1, 0.0], [41.1, -2.28]],
                                                       [[61.7, 25.6], [63.86, 25.6]], [[61.55, 40.0], [61.42, 45.55]])]
for v, sign in ((3.85, False), (4.95, True), (10.05, False), (11.15, True), (13.95, False)):
    r = {'p': [[56.0, v], [56.0 + DW, v]], 'y0': T, 'y1': 0.0, 'kind': 'pipe'}
    if sign: r['sign'] = 'NO BICYCLE PARKING'
    P['rails'].append(r)
for u, sign in ((40.7, False), (41.8, True)):
    r = {'p': [[u, 0.0], [u, -DN]], 'y0': T, 'y1': 0.0, 'kind': 'pipe'}
    if sign: r['sign'] = 'NO BICYCLE PARKING'
    P['rails'].append(r)
for v in (31.45, 34.45, 37.45):
    P['rails'].append({'p': [[60.6, v], [63.6, v]], 'y0': T, 'y1': 0.1, 'kind': 'stainless', '_doc': 'r13: e3 flight rails (Commons 04)'})
P['rails'] += [
    {'p': [[61.55, 23.0], [61.55, 30.0]], 'y': 'T', 'kind': 'stainless', '_doc': 'r13: guard on the e2 terrace edge (Commons 04)'},
    {'p': [[61.6, 39.3], [61.6, 45.35]], 'y0': T, 'y1': 0.0, 'kind': 'stainless', '_doc': 'r13: e3South ramp, facade side'},
    {'p': [[63.2, 39.3], [63.2, 45.35]], 'y0': T, 'y1': 0.0, 'kind': 'stainless', '_doc': 'r13: e3South ramp, outer side'},
]
# ---------------------------------------------------------------- 5. e3 inner layer is shallow, e2/e3 columns
# Commons 04 (the image-114 photo, pose OK 1.17 %): the soffit fascia back-projects to u 61.7 (the facade line) and the
# top of the floor-2 inner face to u 59.3-59.8, so the floor-2 layer stands ~2.2 m behind the columns (r7-r12: 7 m);
# the doors sit under it about 1 m further back. Coordinator-approved 2026-12-24. e2 is unchanged.
E3_F2U, E3_GU = 59.4, 58.4
P['floor2Faces'] = drop(P['floor2Faces'], lambda f: f['name'] == 'e3HighN')
P['floor2Faces'].append({'name': 'e2e3Step', 'a': [58.8, 30.95], 'b': [E3_F2U, 31.0], 'solid': True})
enc = P['enclosure']
assert enc[-1] == [53.1, 30.93]
# snell-41 (standing at the doors looking S) + snell-42 (OK pose): south of the door bay the ground floor is a deep covered
# terrace under floor 2 (cafe chairs, wave bike rack behind the tall pillar, back glazing far in) -- only the door bay
# between the tall columns (v 31-37.7) comes forward to u 58.4; the back glass stays on the r10 line u 53.1
E3_BU, E3_DV = 53.1, 37.7
# coordinator ruling 2026-12-24 (snell-42 OK pose sees the tall pillar and racks past the door bay): the door bay is a
# thin vestibule (1.2 m behind the door line), not a lobby box; the library glass stays on u 53.1 behind it
E3_VU = round(E3_GU - 1.2, 2)
P['enclosure'] = enc + [[E3_BU, 45.67]]
P['vestibuleE3'] = [[E3_VU, 31.0], [E3_GU, 31.0], [E3_GU, E3_DV], [E3_VU, E3_DV]]
for b_ in P['bikeRacks']:
    if b_['a'] == [59.1, 37.0]: b_['a'] = [59.1, 38.3]; b_['_doc'] += ' r13: starts at v 38.3, clear of the door-bay corner'
P['e3'] = {'floor2U': E3_F2U, 'glassU': E3_GU, 'backU': E3_BU, 'doorBayV': E3_DV, 'vestU': E3_VU,
           '_doc': 'r13: e3 floor-2 face u 59.4 (Commons 04); door bay v 31-37.7 forward at u 58.4 (Commons 04), deep covered terrace to u 53.1 south of it (snell-41, snell-42)'}
# ---- 5b. owner answer on snell-42 (2026-12-24): the library doors were at the photographer's ~10 o'clock (ahead-left) and
# the covered terrace in front of them is wide, NO box / vestibule on it. C04 (OK pose) door-frame rays run almost along
# -u, so they fix v; snell-42's 10 o'clock bearing (yaw ~215-230 from its OK pose) crosses them at u 53-55. C04's door
# proportions agree (pair 2.36 m wide, frame 2.84 m tall at u 53.1). Doors go ON the inner glass line u 53.1 (C04 rays at
# u 53.1: storefront v 31.70-39.67, left pair 32.54-34.90, fixed lite 34.90-36.42, right pair 36.42-38.83); no vestibule.
# e3Col0 slides along its C04 ray (v ~29.9-30.9) to u 53.9 (face 54.5): out of snell-42's frame at both the OK pose and
# the near-landmark re-fit (needs u <= 54.4 there); it then stands under floor 2, so it stops at F2 (.agent/snell/doors)
E3_GU = E3_BU
P.pop('vestibuleE3', None)
P['e3'] = {'floor2U': E3_F2U, 'glassU': E3_BU, 'backU': E3_BU, 'doorBayV': 39.67, 'doorFrontV': 31.7,
           'doors': [[33.72, 2.36], [37.63, 2.41]], 'lite': [34.90, 36.42], 'frameTop': 2.85,
           '_doc': 'r13b: doors on the inner line u 53.1 (owner: ~10 o\'clock from snell-42, no box on the terrace; C04 rays fix v); covered terrace full depth to u 53.1'}
# r13c (coordinator 2026-12-24): snell-42 re-fit with the camera held on the e3 terrace (v >= 31, near landmarks):
# CHECK 2.59 % at uv (57.60, 31.00), yaw 166.4 -- the hedge planter (e2Hedge) is then behind it, doors at 78-102 deg
# left, e3Col0 (61, 30.6) 53 deg right = outside the frame. So e3Col0 stays at its C04 place, full height to the soffit.
# snell-38 (photomap agent, CHECK 0.38 %): swPier (64.85, 49.7) would stand in front of the ISEC elevator door where the
# photo shows open space (bench, rail, door) -- removed; swCornerPier is the pier at the right edge of that photo.
P['columns'] = [c for c in P['columns'] if c.get('name') != 'swPier']
# walk test (terrain lane route to the LL NW door): the r10 pipe rail at u 46.2 ran down the nwWest flight through the
# middle of the Lower Level NW door (u 45.35-46.6); snell-34 shows that rail just right of the door -> u 46.9
for r in P['rails']:
    if r['p'] == [[46.2, 0.0], [46.2, -2.28]]: r['p'] = [[46.9, 0.0], [46.9, -2.28]]; r['_doc'] = 'r13d: just right of the LL NW door (snell-34), clear of its doorway'
# Commons 04: single tall columns evenly spaced across e2/e3 (7.1 m grid: e2 corner v ~24, e3 v 31.1, v 37.2); the
# e2Col1 at v 25.67 next to the e2 corner pier made a doubled pair the photo does not show
P['columns'] = drop(P['columns'], lambda c: c.get('name') == 'e2Col1')

# ---------------------------------------------------------------- 6. real plaza foot heights (W face)
# USGS 3DEP 2021 1 m DEM via the coordinator (game y = NAVD88 - 3.60): plaza at the stair foot about -0.35 at z 135,
# -0.45 at z 160, -0.70 at z 175-190; terrace stays T. The terrain agent lowers the plaza paving later; until then
# the lowest treads sit below the current ground (0). Rise per riser ~0.16 (Commons 04: ~10 risers at the e3 doors).
def foot_at(z):
    pts = [(135, -0.35), (160, -0.45), (175, -0.70)]
    if z <= pts[0][0]: return pts[0][1]
    for (za, ya), (zb, yb) in zip(pts, pts[1:]):
        if z <= zb: return round(ya + (yb - ya) * (z - za) / (zb - za), 2)
    return pts[-1][1]
W_FOOT, W_N, W_RUN = -0.38, 10, 0.33         # W stair z 138-152: 1.48 m / 10 = 0.148 (snell-46: 10 risers in both flights; DEM 1.25-1.45 m); foot line u 58.97
for s in P['stairs']:
    if s['name'] in ('westNorth', 'westA', 'westB', 'westC'): s.update(n=W_N, run=W_RUN, foot=W_FOOT)
for c in P['stairCorners']: c.update(n=W_N, run=W_RUN, foot=W_FOOT)
DW2 = (W_N - 1) * W_RUN
for r in P['ramps']:
    if r['name'] in ('bikeW1', 'bikeW2'): r['b'] = [56.0 + DW2, r['b'][1]]; r['y1'] = W_FOOT
    if r['name'] == 'west': r['y1'] = foot_at(153.9)          # its low end at v 14 (z 153.9)
    if r['name'] == 'e3South': r['y1'] = foot_at(182.3)
for r in P['rails']:
    if r['p'][0][0] == 56.0 and abs(r['p'][-1][0] - (56.0 + DW)) < 1e-6: r['p'][-1][0] = 56.0 + DW2; r['y1'] = W_FOOT
E3_FOOT = -0.66                               # e3 flight z 169-176: 1.76 m / 11 = 0.16
# plaza grid from the terrain lane (src/world/b/core/_site/snell-w-plaza.json; y int16 mm, row-major z then x)
import os as _os
_GP = _os.path.join(_os.path.dirname(OUT), 'snell-w-plaza.json')
GRID = json.load(open(_GP)) if _os.path.exists(_GP) else None
def grid_y(x, z):
    # bilinear plaza height (m) at world x,z; None outside the grid or where a corner cell is outside the mask
    if not GRID: return None
    from matplotlib.path import Path as _Path
    g = GRID; fi = (x - g['x0']) / g['c']; fj = (z - g['z0']) / g['c']; i0, j0 = int(fi // 1), int(fj // 1)
    if not (0 <= i0 < g['nx'] - 1 and 0 <= j0 < g['nz'] - 1): return None
    m = [_Path(r) for r in g['mask']]
    for (i, j) in ((i0, j0), (i0 + 1, j0), (i0, j0 + 1), (i0 + 1, j0 + 1)):
        if not any(pp.contains_point((g['x0'] + i * g['c'], g['z0'] + j * g['c'])) for pp in m): return None
    a, b = fi - i0, fj - j0; Y = lambda i, j: g['y'][j * g['nx'] + i] / 1000.0
    return (1 - a) * (1 - b) * Y(i0, j0) + a * (1 - b) * Y(i0 + 1, j0) + (1 - a) * b * Y(i0, j0 + 1) + a * b * Y(i0 + 1, j0 + 1)
if GRID:   # coordinator decision 2026-12-24 (terrain lane): the e3 lower-flight foot is at 0.00, on one paved surface with
    E3_FOOT = GRID['fixed']['e3Foot']   # the Egan sett landing / ISEC first tread (snell-42 + isec-exp-22)
P['fanStairs'][0].update(n=11, foot=E3_FOOT)
for r in P['rails']:
    if r.get('kind') == 'stainless' and r['p'][-1] in ([63.6, 31.45], [63.6, 34.45], [63.6, 37.45]): r['y1'] = E3_FOOT + 0.1
    if r.get('kind') == 'stainless' and r['p'][-1] in ([61.6, 45.35], [63.2, 45.35]): r['y1'] = foot_at(182.3)
for p in P['planters']:
    if p['name'] in ('e3FlightNorthCheek', 'e3FlightSouthCheek'): p['base'] = E3_FOOT     # top stays T + h
# walk test: the bike strips run up into the column on their line, so the rails beside them stop 0.6 m short of the top
# edge (0.65 m clear of the column face), leaving room to step off the strip sideways onto the terrace
for r in P['rails']:
    if r['p'][0] == [56.0, r['p'][0][1]] and r['p'][0][1] in (3.85, 4.95, 10.05, 11.15):
        r['p'][0] = [56.6, r['p'][0][1]]; r['y0'] = round(T - 0.6 / DW2 * (T - W_FOOT), 3)
# walk test: the e3South ramp bottom (v 45.35) meets the e3 jog wall; leave its outer rail open for the last 1.75 m so
# the ramp exits W onto the plaza (PROVISIONAL until the owner answers where it ends)
for r in P['rails']:
    if r['p'] == [[63.2, 39.3], [63.2, 45.35]]: r['p'] = [[63.2, 39.3], [63.2, 43.6]]; r['y1'] = round(T - (43.6 - 39.3) / 6.05 * (T - foot_at(182.3)), 3)
# ---------------------------------------------------------------- 7. the ADA ramp (owner answer 2026-12-24)
# Owner: ONE straight ramp along the W face, no turns: from the platform by the ISEC elevator (high) it slopes down N,
# runs flat across a landing shared with the e3 stair, then slopes down again and lands at the far right end of another
# stair segment = the S end of the W stair (Commons 04: the rails stop at the right end of the W stair; isec-exp-22 the
# same; snell-37: ramp seen from the platform with the shared landing). The r10 'west' ramp (u 59.95, v 21.6-14) was
# this ramp's lower part. Axis: from the platform north of the elevator (head centre u 66.2, v 45.6; snell-37 looks
# down it from there with the wide hedge planter on its E side) to the W stair S end (foot centre u 60.05, v 14).
K_R, W_R = round((66.2 - 60.05) / (45.6 - 14.0), 4), 1.6   # head centre u 66.2 at the platform, foot centre u 60.05 at the W stair S end
rc = lambda v: round(60.05 + K_R * (v - 14.0), 3)          # ramp centre u at v
ro = lambda v: round(rc(v) + W_R / 2, 3)                    # outer (W) edge
ri = lambda v: round(rc(v) - W_R / 2, 3)                    # inner (E) edge
V_HEAD, V_LS, V_LN, V_END = 45.6, 38.0, 31.2, 14.0
Y_L = round(T - 3 * 0.16, 2)                                # landing 0.62 (= 4 C04 risers of 0.12 below the terrace)
P['ramps'] = [r for r in P['ramps'] if r['name'] not in ('west', 'e3South')]
P['ramps'] += [
    {'name': 'adaSouth', 'a': [rc(V_HEAD), V_HEAD], 'b': [rc(V_LS), V_LS], 'w': W_R, 'y0': T, 'y1': Y_L,
     '_doc': 'r13: ADA ramp from the elevator platform down N to the e3 stair landing (owner; snell-37, isec-exp-22)'},
    {'name': 'adaLanding', 'a': [rc(V_LS), V_LS], 'b': [rc(V_LN), V_LN], 'w': W_R, 'y0': Y_L, 'y1': Y_L,
     '_doc': 'r13: flat stretch shared with the e3 stair (owner)'},
    {'name': 'adaNorth', 'a': [rc(V_LN), V_LN], 'b': [rc(V_END), V_END], 'w': W_R, 'y0': Y_L, 'y1': W_FOOT,
     '_doc': 'r13: down N to the S end of the W stair (Commons 04, isec-exp-22)'},
]
P['terraceExtra'] = [t for t in P['terraceExtra'] if t['name'] not in ('e3RampHead',)]
for t in P['terraceExtra']:
    if t['name'] == 'westRampHead': t['p'] = [[56.0, 21.0], [ri(21.0) - 0.05, 21.0], [ri(23.0) - 0.05, 23.0], [56.0, 23.0]]
    if t['name'] == 'e2Front': t['p'] = [[58.29, 23.0], [60.45, 23.0], [61.55, 31.0], [59.43, 31.0]]
# landing of the e3 stair at Y_L between the upper flight foot and the ramp
# C04 (face-on, all risers sharp): 4 risers door threshold -> landing, 5 landing -> plaza = 9. With the terrain-lane
# e3 foot 0.00 that is 0.12 per riser and the landing at T - 4 x 0.12 = 0.62 (= Y_L, the ADA ramp's flat stretch)
E3_UP_N = 4
E3_UP_FOOT = round(60.6 + (E3_UP_N - 1) * 0.33, 2)          # 4 risers, 3 treads of 0.33
P['landings'] = [{'name': 'e3Landing', 'p': [[E3_UP_FOOT, V_LN], [ro(V_LN), V_LN], [ro(37.7), 37.7], [E3_UP_FOOT, 37.7]], 'y': Y_L,
                  '_doc': 'r13: e3 stair landing shared with the ADA ramp (owner)'}]
E3_LO_N = 5 if abs(E3_FOOT) < 0.05 else max(1, round((Y_L - E3_FOOT) / 0.16))   # C04: 5 risers landing -> plaza (0.124 each)
P['fanStairs'] = [
    {'name': 'e3Upper', 'top': [[60.6, 31.2], [60.6, 37.7]], 'footU': E3_UP_FOOT, 'n': E3_UP_N, 'foot': Y_L,
     '_doc': 'r13: terrace -> shared landing (C04: 4 risers of 0.12)'},
    {'name': 'e3Lower', 'top': [[ro(31.2), 31.2], [ro(37.7), 37.7]], 'footU': round(ro(37.7) + (E3_LO_N - 1) * 0.33, 2), 'n': E3_LO_N,
     'topY': Y_L, 'foot': E3_FOOT, '_doc': 'r13: shared landing -> plaza (foot from snell-w-plaza.json fixed e3Foot)'},
]
E3_LO_FOOT = P['fanStairs'][1]['footU']
P['planters'] = [p for p in P['planters'] if p['name'] not in ('e3FlightNorthCheek', 'e3FlightSouthCheek')]
for p in P['planters']:
    if p['name'] == 'e2Hedge': p['p'] = [[59.5, 23.3], [60.5, 23.3], [60.5, 29.9], [59.5, 29.9]]
    if p['name'] == 'e2PlantingBed': p['p'] = [[ro(30.9) + 0.05, 23.0], [66.0, 23.0], [66.0, 30.9], [ro(30.9) + 0.05, 30.9]]
    if p['name'] == 'e3Spruce': p['p'] = [[61.7, 38.0], [ri(38.0) - 0.05, 38.0], [ri(38.0) - 0.05, 41.2], [61.7, 41.2]]   # rectangle (rim code uses the bbox); p['base'] = 'ground'; p['tree'] = [62.2, 39.8]
    if p['name'] == 'e3Hedge': p['p'] = [[61.6, 41.2], [ri(41.2) - 0.05, 41.2], [ri(41.2) - 0.05, 45.3], [61.6, 45.3]]; p['base'] = 'ground'
# rails: drop the old e3 flight / e3South / west-ramp / e2 guard rails, then add the ramp + both flights
def _old(r):
    q = r['p']
    return (q[0][0] == 60.6 and q[0][1] in (31.45, 34.45, 37.45)) or q[0] in ([61.6, 39.3], [63.2, 39.3], [59.08, 21.6], [60.82, 21.6], [61.55, 23.0])
P['rails'] = [r for r in P['rails'] if not _old(r)]
st = lambda **k: dict(kind='stainless', **k)
P['rails'] += [
    st(p=[[ro(V_HEAD), V_HEAD], [ro(V_LS), V_LS]], y0=T, y1=Y_L, _doc='r13: ADA ramp S, W side'),
    st(p=[[ri(V_HEAD), V_HEAD], [ri(V_LS), V_LS]], y0=T, y1=Y_L, _doc='r13: ADA ramp S, E side (snell-37)'),
    st(p=[[ro(V_LN), V_LN], [ro(V_END), V_END]], y0=Y_L, y1=W_FOOT, _doc='r13: ADA ramp N, W side (Commons 04)'),
    st(p=[[ri(V_LN), V_LN], [ri(V_END), V_END]], y0=Y_L, y1=W_FOOT, _doc='r13: ADA ramp N, E side (Commons 04)'),
    st(p=[[60.45, 23.0], [61.55, 31.0]], y='T', _doc='r13: guard on the e2 terrace edge (Commons 04)'),
    st(p=[[59.05, 21.0], [ri(21.0) - 0.05, 21.0]], y='T', _doc='r13: guard at the N edge of the ramp head terrace'),
]
for v in (31.45, 34.45, 37.45):
    P['rails'].append(st(p=[[60.6, v], [E3_UP_FOOT, v]], y0=T, y1=Y_L + 0.12, _doc='r13: e3 upper flight rail (Commons 04)'))
    P['rails'].append(st(p=[[ro(v) + 0.1, v], [E3_LO_FOOT - 0.3, v]], y0=Y_L, y1=E3_FOOT + 0.1, _doc='r13: e3 lower flight rail (Commons 04)'))
# platform by the elevator (owner; snell-38/39: bench platform in front of the elevator's ground door, level with the
# covered terrace and open to it through e4): the ramp head (v 45.6, u 65.4-67.0) arrives on its north edge
P['terraceExtra'].append({'name': 'elevatorPlatform', 'p': [[65.0, 45.3], [67.6, 45.3], [71.6, 48.6], [71.6, 49.1], [65.2, 49.1]],
                          '_doc': 'r13: platform at T by the ISEC elevator ground door (owner, snell-38/39); the ADA ramp starts on its N edge'})
P['podium'] = [[[65.2, 49.1], [65.5, 54.3]] if pd == [[65.0, 45.6], [65.5, 54.3]] else pd for pd in P['podium']]
P['podium'] += [[[ro(V_HEAD) + 0.05, 45.3], [67.6, 45.3]], [[67.6, 45.3], [71.6, 48.6]], [[71.6, 48.6], [71.6, 49.1]]]
for r in list(P['rails']):
    if r['p'] == [[61.45, 45.85], [64.85, 45.75], [65.33, 54.2]]:
        P['rails'].remove(r)
        P['rails'] += [dict(r, p=[[61.45, 45.85], [64.85, 45.75]]), dict(r, p=[[65.3, 49.6], [65.33, 54.2]])]
P['rails'].append(dict(kind='pipe', y='T', p=[[ro(V_HEAD) + 0.1, 45.4], [67.55, 45.4], [71.5, 48.65]], _doc='r13: guard on the platform edge (snell-39)'))
# planters standing on the W plaza: base at the DEM plaza height under their centre (terrain lane lowers the plaza;
# re-read src/world/b/core/_site/snell-w-plaza.json when it exists and use its grid instead)
for p in P['planters']:
    if p['name'] in ('westBoxwood', 'e2PlantingBed', 'e3Spruce', 'e3Hedge'):
        cu = sum(q[0] for q in p['p']) / len(p['p']); cv = sum(q[1] for q in p['p']) / len(p['p'])
        # lowest plaza grid value under the planter footprint (corners + centre); off the grid (e3 planters in the pocket
        # between the jog and the ramp) fall back to the e3 foot / DEM curve
        W = lambda u, v: (110.7 - 0.8681 * u + 0.4963 * v, 112.0 + 0.4963 * u + 0.8681 * v)
        ys = [y for y in (grid_y(*W(u, v)) for u, v in p['p'] + [[cu, cv]]) if y is not None]
        if ys: gy = min(ys)
        elif GRID: gy = E3_FOOT
        else: gy = foot_at(112.0 + cu * 0.4963 + cv * 0.8681)
        p['base'] = round(gy - 0.05, 2)
        if p['name'] == 'e2PlantingBed':   # Commons 04: low grasses bed with a few shrubs, edge ~0.3 above the plaza
            p['kind'] = 'grasses'; p['h'] = round(p['base'] + 0.05 + 0.3 - T, 2)
for st_ in P['stairs']:
    if st_['name'] in ('nwEast', 'nwWest'):   # grid nwStairFoot fixed 0.00 (samples -0.003..-0.005)
        st_['foot'] = GRID['fixed']['nwStairFoot'] if GRID else 0.0
    if st_['name'] == 'nwWest':   # coordinator 2026-12-24: smooth the 22 % plaza kink at (63.5,135.5) where the west-north
        st_.update(foot=-0.3, n=8, run=round(6 * 0.38 / 7, 3))   # foot -0.3: 8 x 0.175, same foot line (depth 2.28)
for p in P['planters']:
    if p['name'] == 'westBoxwood': p['base'] = W_FOOT   # off the plaza grid (in the ramp/stair hole); plaza beside it -0.30..-0.38

# ---------------------------------------------------------------- 8. r13e: straight, parallel ADA ramp (owner, v3 test)
# Owner: both runs are straight and parallel (to each other, the stair, the landing and the inner wall), with a level
# rectangular landing between them; the ramp runs tight against the inner (terrace / podium) wall and the planting hugs
# its outer edge; delete planting if needed. In the plan frame the e1 / e3 faces run along v (e3 BPDA edge u 61.61 ->
# 61.35 over 14.7 m), so the ramp is one constant-u strip u 61.6-63.2 (inner edge on the e3 podium face / e3 upper-flight
# foot u 61.59 / the e2 terrace edge, restored to u 61.55 as in r10): platform side T -> landing 0.62 -> plaza at the S
# end of the W stair (v 14; C04 looks along -u, so the rails ending at the W stair's right end fix v, not depth).
RU0, RU1 = 61.6, 63.2                       # inner (wall) and outer edge
RC = round((RU0 + RU1) / 2, 2)
V_HEAD, V_LS, V_LN, V_END = 45.6, 38.0, 31.2, 14.0
R_FOOT = -0.26                              # plaza grid at (62.4, 14): -0.25 (snell-w-plaza.json)
P['ramps'] = [r for r in P['ramps'] if r['name'] not in ('adaSouth', 'adaLanding', 'adaNorth')]
P['ramps'] += [
    {'name': 'adaSouth', 'a': [RC, V_HEAD], 'b': [RC, V_LS], 'w': RU1 - RU0, 'y0': T, 'y1': Y_L,
     '_doc': 'r13e: straight along v, inner edge on the e3 podium face; T -> 0.62 over 7.6 m = 1:15.8 (owner)'},
    {'name': 'adaLanding', 'a': [RC, V_LS], 'b': [RC, V_LN], 'w': RU1 - RU0, 'y0': Y_L, 'y1': Y_L,
     '_doc': 'r13e: level rectangle shared with the e3 stair (owner)'},
    {'name': 'adaNorth', 'a': [RC, V_LN], 'b': [RC, V_END], 'w': RU1 - RU0, 'y0': Y_L, 'y1': R_FOOT,
     '_doc': 'r13e: straight along v against the e2 terrace edge / boxwood planter wall; 0.62 -> -0.26 over 17.2 m = 1:19.5'},
]
P['landings'] = [{'name': 'e3Landing', 'p': [[E3_UP_FOOT, V_LN], [RU1, V_LN], [RU1, V_LS], [E3_UP_FOOT, V_LS]], 'y': Y_L,
                  '_doc': 'r13e: level rectangle, e3 upper-flight foot -> ramp outer edge (owner)'}]
E3_LO_FOOT = round(RU1 + (E3_LO_N - 1) * 0.33, 2)
P['fanStairs'][1].update(top=[[RU1, V_LN], [RU1, 37.7]], footU=E3_LO_FOOT, _doc='r13e: straight flight off the landing edge u 63.2 (5 x 0.124)')
# the e3 lower flight foot moved in from u 66.78 to 64.52: granite apron at plaza level 0 out to the old foot line
P['aprons'] = [{'name': 'e3Apron', 'p': [[E3_LO_FOOT, 31.0], [67.8, 31.0], [67.8, 38.0], [E3_LO_FOOT, 38.0]], 'y': 0.0,
                '_doc': 'r13e: paving between the e3 lower-flight foot and the plaza grid foot line (u 66.78, y 0)'}]
for t in P['terraceExtra']:
    if t['name'] == 'westRampHead': t['p'] = [[56.0, 21.0], [61.55, 21.0], [61.55, 23.0], [56.0, 23.0]]
    if t['name'] == 'e2Front': t['p'] = [[58.29, 23.0], [61.55, 23.0], [61.55, 31.0], [59.43, 31.0]]
# planters: the pocket between the old ramp and the wall is gone (the ramp is there now); spruce + planting hug the ramp
P['planters'] = [p for p in P['planters'] if p['name'] not in ('e3Spruce', 'e3Hedge')]
for p in P['planters']:
    if p['name'] == 'westBoxwood': p['p'] = [[56.1, 14.2], [61.55, 14.2], [61.55, 21.0], [56.1, 21.0]]; p['_doc'] = 'r13e: widened to the ramp (its inner wall), inferred'
    if p['name'] == 'e2PlantingBed': p['p'] = [[RU1 + 0.05, 23.0], [66.0, 23.0], [66.0, 30.9], [RU1 + 0.05, 30.9]]
P['planters'] += [
    {'name': 'e3Spruce', 'p': [[RU1 + 0.05, 38.1], [64.6, 38.1], [64.6, 40.6], [RU1 + 0.05, 40.6]], 'h': round(0.6 - T, 2), 'base': -0.05,
     'kind': 'conifer', 'tree': [63.9, 39.3], 'treeH': 3.3, '_doc': 'r13e: granite box with the spruce (snell-42), now on the ramp outer edge'},
    {'name': 'e3RampBedA', 'p': [[64.65, 38.1], [66.0, 38.1], [66.0, 40.6], [64.65, 40.6]], 'h': round(0.3 - T, 2), 'base': -0.05, 'kind': 'grasses',
     '_doc': 'r13e: planting hugging the ramp, joins the Egan garden'},
    {'name': 'e3RampBedB', 'p': [[RU1 + 0.05, 40.6], [66.9, 40.6], [66.9, 45.3], [RU1 + 0.05, 45.3]], 'h': round(0.3 - T, 2), 'base': -0.05, 'kind': 'grasses',
     '_doc': 'r13e: planting hugging the ramp, joins the Egan garden'},
]
# rails: both sides of both runs (parallel), lower-flight rails re-cut, guards made redundant by the wall-side ramp removed
def _ada_or_guard(r):
    d = r.get('_doc', '')
    return d.startswith('r13: ADA ramp') or d.startswith('r13: guard on the e2 terrace edge') or d.startswith('r13: guard at the N edge of the ramp head') or d.startswith('r13: e3 lower flight rail')
P['rails'] = [r for r in P['rails'] if not _ada_or_guard(r)]
P['rails'] += [
    st(p=[[RU0 + 0.1, V_HEAD], [RU0 + 0.1, V_LS]], y0=T, y1=Y_L, _doc='r13e: ADA upper run, wall side'),
    st(p=[[RU1 - 0.1, V_HEAD], [RU1 - 0.1, V_LS]], y0=T, y1=Y_L, _doc='r13e: ADA upper run, outer side'),
    st(p=[[RU0 + 0.1, V_LN], [RU0 + 0.1, V_END]], y0=Y_L, y1=R_FOOT, _doc='r13e: ADA lower run, wall side'),
    st(p=[[RU1 - 0.1, V_LN], [RU1 - 0.1, V_END]], y0=Y_L, y1=R_FOOT, _doc='r13e: ADA lower run, outer side'),
]
for v in (31.45, 34.45, 37.45):
    P['rails'].append(st(p=[[RU1 + 0.1, v], [E3_LO_FOOT - 0.3, v]], y0=Y_L, y1=E3_FOOT + 0.1, _doc='r13e: e3 lower flight rail'))
# ramp head: open the SW covered-terrace podium face and its pipe rail where the ramp arrives (u 61.6-63.2, v 45.6)
P['podium'] = [pd for pd in P['podium'] if pd != [[61.4, 45.7], [65.0, 45.6]]] + [[[RU1, 45.65], [65.0, 45.6]]]
for r in list(P['rails']):
    if r['p'] == [[61.45, 45.85], [64.85, 45.75]]: P['rails'].remove(r); P['rails'].append(dict(r, p=[[RU1 + 0.05, 45.8], [64.85, 45.75]]))

# ---------------------------------------------------------------- 9. r13f NW entrance (#LIKEAHUSKY), owner snell-34/32
# snell-34 re-fit (camera uv 28.2,-13.9, eye 0.81, hfov 74; .agent/snell/nw/fit): the double-height void is open over
# the whole front from the left pier (u 32.7-33.8) to the right pier (u 46.7); floor 2 shows as a glazed U: left arm
# along v at u 33.8, back faces, right arm along v at u 46.7 above the Lower Level vestibule (no solid precast panels).
NV0, NV1, ARM0 = 33.8, 46.7, 42.8
# snell-32 (band above the LL doors falls to the right = a face along u) + snell-34 (right glass u 41-47 at v 0): the right
# arm is a floor-2 block over the vestibule, u ARM0..NV1, v 0..3, glazed to the plaza and to the void
P['nwVoid'] = {'u0': NV0, 'u1': NV1, 'arm0': ARM0, '_doc': 'r13f: void u-extent at the NW front (snell-34) and the right floor-2 arm (snell-32)'}
for h in P['high']:
    if h['name'] == 'void':
        h['p'] = [[NV0, 0.0], [ARM0, 0.0], [ARM0, 3.0], [NV1, 3.0], [NV1, 7.0], [38.85, 7.0], [38.85, 3.0], [NV0, 3.0]]
P['floor2Faces'] = drop(P['floor2Faces'], lambda f: f['name'] in ('voidLeft', 'voidBackW', 'voidSouth', 'voidEast', 'voidVestN', 'voidVestW'))
P['floor2Faces'] += [{'name': 'voidLeft', 'a': [NV0, 0.2], 'b': [NV0, 3.0]},
                     {'name': 'voidBackW', 'a': [NV0, 3.0], 'b': [38.85, 3.0]},
                     {'name': 'voidSouth', 'a': [38.85, 7.0], 'b': [NV1, 7.0]},
                     {'name': 'voidEast', 'a': [NV1, 7.0], 'b': [NV1, 3.0]},
                     {'name': 'armBack', 'a': [NV1, 3.0], 'b': [ARM0, 3.0], '_doc': 'r13f: right arm, face to the deep void bay'},
                     {'name': 'armSide', 'a': [ARM0, 3.0], 'b': [ARM0, 0.0], '_doc': 'r13f: right arm, face to the void (snell-32 corner)'},
                     {'name': 'armFront', 'a': [ARM0, 0.0], 'b': [NV1 + 0.12, 0.0], '_doc': 'r13g: right arm, face to the plaza over the LL doors (snell-32); runs 0.12 past NV1 behind the fx-pre facade panel since the pier moved to v 0.5 (closes the light slit)'}]
# the ground-floor columns at v 3 (u 39.2 / 44.9) carry a floor-2 band across the void (snell-34: continuous precast band
# over the doors and the through-passage); without it their F2 tops stood free in the double-height space
P['f2Bridge'] = {'a': [38.85, 3.0], 'b': [ARM0, 3.0], 'w': 0.5, 'y0': 4.45 - 0.6, 'y1': 4.45 + 0.6,
                 '_doc': 'r13f: precast band at F2 on the column line v 3 (snell-34)'}
# NW stair: runs on to the tower plinth (snell-34: steps end at the tower's granite podium, about u 49)
for s in P['stairs']:
    if s['name'] == 'nwWest': s['b'] = [48.4, 0.0]
P['nwPodiumU'] = 48.4 + 0.55     # cheek 48.4-48.95, tower face (BPDA) at u 48.95
P['rails'].append({'p': [[48.15, 0.0], [48.15, -2.28]], 'y0': T, 'y1': -0.3, 'kind': 'pipe', '_doc': 'r13f: rail at the stair E end by the tower (snell-34)'})
# lowest NW tread runs on west in front of the low-wing ramp podium (snell-34: bottom steps continue past the frame edge)
P['steps'] = [{'name': 'nwLowTread', 'p': [[27.0, -2.28], [32.7, -2.28], [32.7, -1.9], [27.0, -1.9]], 'y': round(T / 7, 3), 'base': 0.0}]
# Lower Level vestibule: shallow NE return (snell-32: open passage seen left of the red-sign pier; snell-30: short return)
# r13f-2 (owner on the r13f game view: the covered space behind the column is too narrow; snell-32 at the re-fitted pose,
# .agent/snell/nw/fit/fit32.py, OK 0.73 %): the Lower Level vestibule front (red-sign pier, call box, LL doors) stands
# ~1.5 m behind the facade line, under the floor-2 block, behind the void right pier; the library glass with the Welcome
# doors stands ~6 m back (photo door feet back-project to v 6.5-7.0, the ground columns at v 3 stand in front of it)
# r13f-3 (owner: the protruding room at the corner squeezes the space; open it up by >= 0.7x): the vestibule's NE
# face moves from u 44.3 to 46.8 (clear width column edge u 40.72 -> vestibule 3.58 m -> 6.08 m) and its front from
# v 0 to v 2.4 (clear depth from the pier line 0 -> 2.4 m); the red-sign pier + LL doors sit in the pocket between the
# void right pier and the tower face. snell-32 check at the re-fitted pose: red-pier W edge to void-pier W edge
# subtends 12.1 deg (photo 13.7); the old layout gave 21.9 deg.
VF, VD = 2.4, 0.9
U0V = 46.8
P['vestFront'] = VF; P['vestDoorEnd'] = 48.95
P['vestibule'] = [[U0V, VF], [48.95, VF], [48.95, 0.0], [49.1, 0.0], [49.1, -0.4], [53.3, -0.45], [53.6, -0.45], [53.6, 3.3], [U0V, 3.3]]
P['vestDepth'] = VD - 0.05
P['lowerLevelDoor']['uv'] = [round((U0V + 0.85 + 48.95) / 2, 3), VF]
P['phone']['uv'] = [U0V + 0.42, VF]; P['redSign']['uv'] = [U0V + 0.42, VF]
WG = 6.0
for d in P['mainDoors']: d['v'] = WG
P['enclosure'] = [[31.2, 3.0], [31.2, WG], [38.85, WG]] + P['enclosure'][2:]
P['nwGlassV'] = WG
# rails (snell-32 at the re-fitted pose): three hand rails down the NW stair -- left of the green column (u ~39.8, with a
# loop at its top), right of it (u 41.8) and by the LL door (u 46.9); the steps run on between them (no bike strip seen)
P['ramps'] = [r for r in P['ramps'] if r['name'] != 'bikeNW']
P['rails'] = [r for r in P['rails'] if not (r['p'][0] in ([40.7, 0.0], [41.8, 0.0]) and r['p'][-1][0] in (40.7, 41.8))]
for s_ in P['stairs']:
    if s_['name'] == 'nwEast': s_['b'] = [41.8, 0.0]
P['rails'] += [{'p': [[39.8, 0.0], [39.8, -2.28]], 'y0': T, 'y1': 0.0, 'kind': 'pipe', 'loop': True, '_doc': 'r13f: left rail with a loop at its top (snell-32)'},
               {'p': [[41.8, 0.0], [41.8, -2.28]], 'y0': T, 'y1': 0.0, 'kind': 'pipe', 'sign': 'NO BICYCLE PARKING', '_doc': 'r13f: centre rail on the nwEast/nwWest joint (snell-32/34)'}]
# clipping (r13f check): the void right pier (47.25,-0.05, d 1.0) hung 0.55 m out over the top NW tread with its plinth
# floating above the step, and the LL-door rail (u 46.9) started inside it -> pier sits on the terrace (v 0..1.0),
# rail moves to u 46.45 just west of it
for c in P['columns']:
    if c.get('name') == 'voidRightPier': c['uv'] = [47.25, 0.5]
for r in P['rails']:
    if r['p'] == [[46.9, 0.0], [46.9, -2.28]]: r['p'] = [[46.45, 0.0], [46.45, -2.28]]
# Bigbelly pair at the tower plinth (snell-34)
P['bins'] = [{'uv': [48.55, -6.95], 'w': 0.66, 'd': 0.62, 'h': 1.27}, {'uv': [48.55, -7.65], 'w': 0.66, 'd': 0.62, 'h': 1.27}]

# ---------------------------------------------------------------- 10. r13h e3 upper flight (owner v4: "only one flight")
# The upper flight was buried: the e3 bay paving polygon (concave) was ear-clipped without face normals, giving a stray
# triangle (53.1,31)-(60.6,31)-(61.55,38) at T over the flight (fixed in build_undercroft). The flight already sits in a
# recess of the terrace across the stair width (u 60.6 -> foot, v 31.2-38), between the terrace and the shared landing,
# so the ADA landing (u 61.6-63.2, v 31.2-38) stays a full-width level rectangle. Treads 0.30 (coordinator), the flight
# runs on to v 38 (closes the open strip v 37.7-38 by the landing), granite cheek where the terrace edge meets it.
E3_UP_FOOT = round(60.6 + (E3_UP_N - 1) * 0.30, 2)            # 61.5
P['fanStairs'][0].update(top=[[60.6, 31.2], [60.6, 38.0]], footU=E3_UP_FOOT, _doc='r13h: terrace -> shared landing, 4 x 0.12 risers, 3 treads of 0.30')
P['landings'][0]['p'] = [[E3_UP_FOOT, V_LN], [RU1, V_LN], [RU1, V_LS], [E3_UP_FOOT, V_LS]]
for r in P['rails']:
    if r.get('_doc') == 'r13: e3 upper flight rail (Commons 04)': r['p'] = [[60.6, r['p'][0][1]], [E3_UP_FOOT, r['p'][0][1]]]
P['podium'].append([[60.6, 38.0], [61.55, 38.0]])              # r13h: cheek of the flight recess (faces the stair, -v)
# r13i: the lower flight ran only to v 37.7, leaving a 0.3 m strip of the landing edge (v 37.7-38) as a 0.6 m drop to the
# apron; run it to v 38 like the landing and the upper flight
P['fanStairs'][1].update(top=[[RU1, V_LN], [RU1, V_LS]], _doc='r13i: landing -> plaza, full landing width v 31.2-38 (5 x 0.124)')
# ---------------------------------------------------------------- 11. r13i NW / low-wing corner (owner v4 "Argo Tea" view)
# The low wing / entrance-block edge at u 31.2 is a party wall (snell-library.js drops shared mass edges: no wall, no
# collider) and the entrance block's ground storey is open, so between the low-wing arcade back glass (v ~2.35 at its
# west end, u 30.7) and the enclosure start (31.2, 3.0) a 0.6 m slot looked and led into the hollow low-wing ground
# floor. Close it with solid precast returns (T..F2, colliders via the enclosure polyline).
P['enclosure'] = [[30.7, 2.35], [31.2, 2.35]] + P['enclosure']
P['enclosureSolid'] = [[[30.7, 2.35], [31.2, 2.35]], [[31.2, 2.35], [31.2, 3.0]]]
# the low-wing ramp head (u 31.2-32.7, v -1.88..0, at T) had paving and a collider but no faces under it (floating slab
# over the low tread / plaza): granite podium faces on its plaza front and on its side to the nwEast flight
pass   # r14: ramp head removed (section 12), its podium faces with it
# ---------------------------------------------------------------- 12. r14 north face (snell-33 / snell-31, repair r5)
# Repair r5 levels: Snell north walk flat at Y0 = 0.07 from u 16.4 west (plaza), falling east of u 16.4 to the Curry ring.
# snell-33 (re-fit pose uv 28.5,-8.9: the four low-wing columns are equally spaced in the photo, cross-ratio 1.32 vs 4/3)
# and snell-31 show, along the low wing: a ~1 m grey granite wall with pipe guard rails on top and a second rail row
# behind it, the Bigbelly pair and a wave bike rack standing against that wall (ground-hit u ~12-16), and a wide granite
# stair (6 risers) up to the terrace west of it, its lower steps running further east than the upper ones.
# The r13k 25 m single-run ramp (u 6.3-31.2, no landings) is gone. In the strip in front of the terrace edge te(u):
#   u 18.4-31.2 (the court's SN_RAMP cut-out): 6-riser stair walk 0.07 -> T, treads 0.38, east ends staggered 0.4 m
#   u 0.5-17.9: ADA ramp behind the granite wall, descending west to the flat walk (two 1:12 runs + 1.5 m landing)
Y0W = 0.07
TE = lambda u: round(1.13 - (0.66 / 17.9) * (u - 0.5), 3)          # terrace edge (podium collider (0.5,1.13)-(18.4,0.47))
SW = 1.9                                                             # strip width (ramp 1.9 / stair 5 x 0.38)
RN = (T - Y0W) / 2                                                   # rise per run 0.515
R_TOP0, R1A, R1B, R2A, R2B, R_FOOT = 0.5, 2.2, 8.4, 9.9, 16.1, 20.4    # run 6.2 m each: 0.515 / 6.2 = 1:12.04
cen = lambda u: [u, round(TE(u) - SW / 2, 3)]
P['ramps'] = [r for r in P['ramps'] if r['name'] != 'lowWing']
P['ramps'] = [
    {'name': 'lwTop', 'a': cen(R_TOP0), 'b': cen(R1A), 'w': SW, 'y0': T, 'y1': T, '_doc': 'r14: ramp head, level with the terrace'},
    {'name': 'lwRun1', 'a': cen(R1A), 'b': cen(R1B), 'w': SW, 'y0': T, 'y1': round(T - RN, 3), '_doc': 'r14: ADA run 1, 1:12'},
    {'name': 'lwLanding', 'a': cen(R1B), 'b': cen(R2A), 'w': SW, 'y0': round(T - RN, 3), 'y1': round(T - RN, 3), '_doc': 'r14: ADA intermediate landing 1.5 m'},
    {'name': 'lwRun2', 'a': cen(R2A), 'b': cen(R2B), 'w': SW, 'y0': round(T - RN, 3), 'y1': Y0W, '_doc': 'r14: ADA run 2, 1:12'},
    {'name': 'lwFoot', 'a': cen(R2B), 'b': cen(R_FOOT), 'w': SW, 'y0': Y0W, 'y1': Y0W, '_doc': 'r14: ADA foot landing on the flat walk (0.07), runs on under the stair ends'},
] + P['ramps']
P['steps'] = []                                                      # nwLowTread: replaced by the 6-riser stair
NST = 6; SRISE = (T - Y0W) / NST; SRUN = SW / (NST - 1); ST_U1 = 32.7; ST_E0 = 18.4; ST_STAG = 0.4
for j in range(1, NST):                                              # tread j (1 = top): depth (j-1)*run .. j*run off te
    ue = round(ST_E0 + (NST - 1 - j) * ST_STAG, 2)
    d0, d1 = (j - 1) * SRUN, j * SRUN
    P['steps'].append({'name': 'lwStair%d' % j, 'p': [[ue, round(TE(ue) - d1, 3)], [ST_U1, round(TE(ST_U1) - d1, 3)], [ST_U1, round(TE(ST_U1) - d0, 3)], [ue, round(TE(ue) - d0, 3)]],
                       'y': round(T - j * SRISE, 3), 'base': Y0W, 'nosing': True})
ST_TOPE = round(ST_E0 + (NST - 1) * ST_STAG, 2)                      # 20.4: east end of the top riser
# granite wall (photo: ~1 m above the walk, grey granite panels) on the ramp's outer side + NE return
P['terraceExtra'].append({'name': 'r14StairTop', 'p': [[31.0, TE(31.0)], [32.9, TE(32.9)], [32.9, 0.05], [31.0, 0.05]], '_doc': 'r14: sliver between the stair top riser (te) and the arcade terrace edge (v 0) where the ramp head was'})
WO = lambda u: round(TE(u) - SW, 3)
P['parapets'] = [{'p': [[R_TOP0 - 0.25, WO(R_TOP0) - 0.25], [R2B, WO(R2B) - 0.25], [R2B, WO(R2B)], [R_TOP0, WO(R_TOP0)], [R_TOP0, TE(R_TOP0)], [R_TOP0 - 0.25, TE(R_TOP0)]],
                  'y0': -2.0, 'y1': T, '_doc': 'r14: ramp outer wall + NE return (snell-33 granite wall, ~1 m above the walk at the bins)'}]
# faces only (no collider): terrace edge over the ramp / stair ends, top riser of the stair, apron in the court's cut-out
P['podiumFaces'] = [{'a': [R_TOP0, TE(R_TOP0)], 'b': [ST_TOPE, TE(ST_TOPE)], 'y0': -0.3, 'y1': T},
                    {'a': [ST_TOPE, TE(ST_TOPE)], 'b': [ST_U1, TE(ST_U1)], 'y0': round(T - SRISE - 0.05, 3), 'y1': T}]
P['aprons'].append({'p': [[ST_E0, -1.97], [ST_U1, -1.97], [ST_U1, WO(ST_U1)], [ST_E0, WO(ST_E0)]], 'y': round(Y0W - 0.02, 3), '_doc': 'r14: granite apron at the stair foot (court SN_RAMP cut-out reaches v -1.95)'})
P['terraceEdgeU'] = [R1A, ST_TOPE]                                   # JS collider along te (ramp head open to the terrace)
# rails: terrace guard (pipe, 2 rails) from the ramp head to the stair top; pipe guard on the wall top; ADA handrails
P['rails'] = [q for q in P['rails'] if not (q.get('kind') == 'stainless' and len(q['p']) == 2 and q['p'][1][0] == 31.2) and q['p'] != [[0.5, 0.98], [18.4, 0.32]]]
YL = round(T - RN, 3)
P['rails'] += [{'p': [[R1A, round(TE(R1A) + 0.12, 3)], [ST_TOPE, round(TE(ST_TOPE) + 0.12, 3)]], 'y': 'T', 'kind': 'pipe', '_doc': 'r14: terrace guard'},
               {'p': [[R_TOP0, round(WO(R_TOP0) - 0.125, 3)], [R2B, round(WO(R2B) - 0.125, 3)]], 'y': 'T', 'kind': 'pipe', 'sign': 'NO BICYCLE PARKING', '_doc': 'r14: guard on the granite wall (snell-33)'}]
for dv in (0.12, SW - 0.12):
    for ua, ub, ya, yb in ((R1A, R1B, T, YL), (R1B, R2A, YL, YL), (R2A, R2B, YL, Y0W)):
        P['rails'].append({'p': [[ua, round(TE(ua) - dv, 3)], [ub, round(TE(ub) - dv, 3)]], 'y0': ya, 'y1': yb, 'kind': 'stainless', 'hand': True, '_doc': 'r14: ADA handrail'})
# Bigbelly pair + wave bike rack against the wall (snell-33 ground hit u ~12.3-16; snell-31 bins at the stair / ramp top)
def ywalk(u): return round(Y0W - max(0.0, 16.4 - u) * 0.6 / 16.4, 3)          # repair r5 walk ramp (0.6 m over 16.4 m)
P['bins'] += [{'uv': [u, round(WO(u) - 0.25 - 0.34, 3)], 'w': 0.66, 'd': 0.62, 'h': 1.27, 'y': ywalk(u), 'rot': True} for u in (14.75, 15.43)]
P['bikeRacks'].append({'a': [12.2, round(WO(12.2) - 0.6, 3)], 'b': [14.2, round(WO(14.2) - 0.6, 3)], 'y': ywalk(13.2), '_doc': 'r14: wave rack against the wall (snell-33)'})
json.dump(P, open(OUT, 'w'), indent=1)
print('wrote', OUT)
