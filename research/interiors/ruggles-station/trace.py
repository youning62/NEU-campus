#!/usr/bin/env python3
"""Ruggles Station interior research: build plan.json (research phase, no modelling).

Sources (no network at run time):
  - gtfs_nodes.json (MBTA GTFS stops/pathways for place-rugg, made by gtfs_extract.py)
  - src/data/osm.json (OSM rails/platforms/footways/steps/POIs, game frame)
  - lane A frame of src/world/b/columbus/ruggles-station.js (U along tracks NE, V across SE), copied in uv.py
  - photo-derived estimates (structure.md section 2/3), tagged est:true

Usage: python3 -I research/interiors/ruggles-station/trace.py
Writes research/interiors/ruggles-station/plan.json and prints the georeference check (RMS).
World frame: x east, z south, metres; origin 42.3398N 71.0892W.
"""
import json, math, os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '..', '..', '..'))
sys.path.insert(0, HERE)
from uv import P, toUV  # noqa: E402
_KX = math.cos(math.radians(42.3398)) * 6378137.0 * math.pi / 180
_KZ = 6378137.0 * math.pi / 180
ll_game = lambda lat, lon: ((lon + 71.0892) * _KX, -(lat - 42.3398) * _KZ)

osm = json.load(open(os.path.join(ROOT, 'src', 'data', 'osm.json')))
R2 = lambda p: [round(p[0], 2), round(p[1], 2)]
W = lambda U, V: R2(P(U, V))
rect = lambda U0, U1, V0, V1: [W(U0, V0), W(U1, V0), W(U1, V1), W(U0, V1)]

# ---------------------------------------------------------------- levels (see structure.md section 1)
# Absolute heights (NAVD88 m) from the BPDA 3D model (tile G_5, 2026-06-24 build) and the BPDA 2011 terrain recovered
# under the station, cross-checked with MBTA GTFS stair counts (riser ~0.17 m). Game y = NAVD88 - 3.0
# (Forsyth St / lower busway grade = lane A's flat ground y = 0).
GRADE_NAVD = 3.0
LEVELS = {
    'C':  {'name': 'Upper level (GTFS level_1_ground): concourse/lobby, OL fare gates, shops, AND the upper busway (drop-off) along the NW side',
           'navd88': 7.6, 'tol': 0.3, 'y_game': 4.6,
           'src': 'BPDA terrain 7.57-7.64 on the deck at V 0-6; = Forsyth 3.0 + 27 risers; = lower busway 2.7 + 29 risers; = Columbus plaza 4.7 + 17 risers'},
    'F':  {'name': 'Forsyth St entrance lobby (street level, under the upper busway deck)', 'navd88': 3.0, 'tol': 0.3, 'y_game': 0.0,
           'src': 'grounds of Ryder 2.9 / ISEC 2.85 / LLS4J 3.4 (BPDA catalog Z_max - game height)'},
    'B':  {'name': 'Lower busway (berths A1-A4, B1-B5; GTFS level_ground)', 'navd88': 2.7, 'tol': 0.3, 'y_game': -0.3, 'y_game_rec': 0.0,
           'src': 'BPDA terrain 2.9-3.45 at the SE edge; concourse 7.6 - 29 risers'},
    'P':  {'name': 'Track platforms (OL island; CR island tracks 1/3; CR side platform track 2), high-level', 'navd88': 1.6, 'tol': 0.4, 'y_game': -1.4,
           'y_game_current_greenline': -4.45, 'src': 'concourse 7.6 - 36 risers (OL N/S, CR stairs); BPDA platform objects 2.2-2.7; OSM platform height 4 ft'},
    'T':  {'name': 'Top of rail', 'navd88': 0.5, 'tol': 0.4, 'y_game': -2.5, 'y_game_current_greenline': -5.6,
           'src': 'BPDA terrain 0.4-0.9 in the cut (ballast); platform - ~1.1 m'},
    'R':  {'name': 'Ruggles St at the OL exit-only gates (GTFS level_1_in_street)', 'navd88': 6.3, 'tol': 0.4, 'y_game': 3.3,
           'src': 'OL platform 1.6 + 28 risers (4.8 m)'},
    'S':  {'name': 'SE (Columbus Ave / Melnea Cass) plaza at the foot of the 17-riser stair', 'navd88': 4.8, 'tol': 0.4, 'y_game': 1.8,
           'src': 'BPDA terrain 4.9-5.35 at V~111; concourse 7.6 - 17 risers'},
    'roof': {'name': 'main flat roof top / vault springing / vault crest (BPDA)', 'navd88': [12.53, 14.05, 20.5],
             'y_game': [9.5, 11.05, 17.5], 'laneA_current': [9.0, 9.0, 15.6]},
}

# ---------------------------------------------------------------- georeference check
# (a) lane-A footprint points vs OSM w29803203 vertices (lane A traced the same OSM way: expect ~0)
bld = next(b for b in osm['buildings'] if b['id'] == 'w29803203')
laneA = {'f12a': (-21.6, 321.8), 'f12b': (-67.2, 372.8), 'f13b': (-61.6, 390.5), 'f11a': (-5.1, 310.4), 'f11b': (-20.0, 326.3),
         'nub1': (14.4, 302.0), 'nub2': (10.1, 288.8), 'nub3': (-6.6, 305.3), 'wsw': (-37.8, 378.1)}
resA = []
for k, p in laneA.items():
    d = min(math.hypot(p[0] - q[0], p[1] - q[1]) for q in bld['p'])
    resA.append(d)
rmsA = math.sqrt(sum(d * d for d in resA) / len(resA))
# (b) OSM concourse walkway (independent mapping) vs lane A's vault crest line Uc(V) = 59.6 - 0.5533 (V - 5.7)
walk = [(57.6, 13.3), (53.3, 20.7), (42.6, 39.4), (35.0, 52.7), (24.3, 72.2)]  # UV of the OSM footway nodes (see structure.md)
resB = [abs(U - (59.6 - 0.5533 * (V - 5.7))) * math.cos(math.atan(0.5533)) for U, V in walk]
rmsB = math.sqrt(sum(d * d for d in resB) / len(resB))
# (c) straightness of OSM track centrelines under the station vs the U axis (frame rotation check)
resC = []
for r in osm['rails']:
    if r.get('tunnel') == 'building_passage' and r['t'] in ('subway', 'rail'):
        vs = [toUV(*q)[1] for q in r['p']]
        m = sum(vs) / len(vs); resC += [v - m for v in vs]
rmsC = math.sqrt(sum(d * d for d in resC) / len(resC))

# (d) MBTA GTFS elevator nodes vs OSM highway=elevator nodes (two independent surveys)
_osm_elev = {'E851': (42.3368831, -71.0893058), 'E850': (42.3366514, -71.0894496), 'E848': (42.336509, -71.0890911),
             'E728': (42.3362319, -71.0891084), 'E849': (42.3364953, -71.0893264)}
_gt = json.load(open(os.path.join(HERE, 'gtfs_nodes.json')))['nodes']
resD = {}
for k, ll in _osm_elev.items():
    a = ll_game(*ll); n = _gt['node-%s-lobby' % k[1:]] if 'node-%s-lobby' % k[1:] in _gt else _gt['node-%s-top' % k[1:]]
    resD[k] = round(math.hypot(a[0] - n['xz'][0], a[1] - n['xz'][1]), 1)
rmsD = math.sqrt(sum(d * d for d in resD.values()) / len(resD))

# ---------------------------------------------------------------- OSM features in the station area
def near(p):
    return any(-140 < x < 110 and 250 < z < 480 for x, z in p)
platforms, tracks, ways = [], [], []
for r in osm['rails']:
    if not near(r['p']):
        continue
    if r['t'] == 'platform':
        platforms.append({'name': r.get('name'), 'passage': r.get('tunnel', ''), 'poly': [R2(q) for q in r['p']]})
    elif r['t'] in ('subway', 'rail'):
        tracks.append({'name': r.get('name'), 'type': r['t'], 'tunnel': r.get('tunnel', ''), 'line': [R2(q) for q in r['p']]})
for r in osm['roads']:
    if near(r['p']) and r['t'] in ('steps', 'footway'):
        uv = [toUV(*q) for q in r['p']]
        if all(-10 < U < 100 and -10 < V < 115 for U, V in uv):
            ways.append({'type': r['t'], 'tunnel': r.get('tunnel', ''), 'layer': r.get('layer', ''), 'line': [R2(q) for q in r['p']],
                         'uv': [[round(U, 1), round(V, 1)] for U, V in uv]})
pois = [dict(name=p['name'], kind=p.get('kind', p.get('t')), xz=[p['x'], p['z']], uv=[round(c, 1) for c in toUV(p['x'], p['z'])])
        for p in osm['pois'] + osm['stops']
        if -60 < toUV(p['x'], p['z'])[0] < 100 and -10 < toUV(p['x'], p['z'])[1] < 115 and p.get('kind') != 'tourism=artwork']

# ---------------------------------------------------------------- concourse level (estimates on the lane-A frame)
Uc = lambda V: 59.6 - 0.5533 * (V - 5.7)
VH = 7.35
def vault_band(V0, V1, inset=0.4):
    return [W(Uc(V0) - VH + inset, V0), W(Uc(V1) - VH + inset, V1), W(Uc(V1) + VH - inset, V1), W(Uc(V0) + VH - inset, V0)]

concourse = {
    'main_deck': {'poly': rect(1.5, 68.1, 13.0, 48.0), 'level': 'C', 'src': 'lane-A enclosure; GTFS lobby nodes at V 17-42; deck over OL + CR tracks', 'est': True},
    'upper_busway': {'poly': rect(-25.8, 71.5, 0.0, 13.0), 'level': 'C', 'use': 'road (drop-off, stop 17861 at (48.2,4.9)), door-rugg-upper at (42.6,4.3); NOT walkable concourse',
                     'src': 'GTFS level_1_ground + Wikipedia ("north (upper) part of the busway is level with the concourse"); lane-A NW wing = its screen wall + canopy', 'est': True},
    'upper_busway_turn': {'poly': rect(71.5, 97.7, 0.0, 13.2), 'level': 'C', 'use': 'busway continues NE, then (likely) turns SE over the tracks on the busway bridge and ramps down to the lower busway',
                          'src': 'clockwise busway (Wikipedia); Track 2 platform passes under the "busway bridge"; NOT verified', 'est': True},
    'busway_landing': {'poly': rect(12.0, 50.0, 48.0, 56.0), 'level': 'C', 'src': 'GTFS tops of escalator 135 (24.5,51.3), elevator 848 (38.3,54.9), bus A stairs (44.2,50.8)', 'est': True},
    'bridge_over_busway': {'poly': vault_band(48.0, 89.8), 'level': 'C', 'src': 'OSM concourse footway under the vault + 1979 section SAI-SK-A-025; GTFS bus B stair top (30.1,71.7), elevator 728 (14.5,71.5)', 'est': True},
    'se_extension': {'poly': vault_band(89.8, 110.3), 'level': 'C', 'src': 'lane-A SE extension; GTFS Columbus stairs top (-0.7,113.5) on the vault axis (Uc(113.5) = 0.0)', 'est': True},
    'forsyth_lobby': {'poly': rect(52.0, 71.5, -5.0, 13.0), 'level': 'F', 'src': 'GTFS door-rugg-forsyth (62.5,-5.0), stair/escalator/elevator bottoms at V 5-10; under the upper busway deck', 'est': True},
    'nu_studio': {'poly': rect(20.0, 52.0, 0.0, 13.0), 'level': 'F', 'use': 'Northeastern architecture studio under the upper busway, next to the Forsyth entrance: closed, no interior',
                  'src': 'Wikipedia (Dezeen 2016); extent NOT FOUND', 'est': True},
}
# GTFS Columbus Ave door/stair nodes lie within 1.5 m of the vault axis: the stair continues the concourse axis to the SE.

G = json.load(open(os.path.join(HERE, 'gtfs_nodes.json')))['nodes']
g = lambda k: G[k]['uv']
RISER = 0.17
vertical = [
    {'id': 'S_FORSYTH', 'kind': 'stair', 'risers': 27, 'from': 'F', 'to': 'C', 'uv_bottom': g('node-rugg-forsythstairs-bottom'), 'uv_top': g('node-rugg-forsythstairs-top'), 'width': 2.5, 'src': 'GTFS pathways; OSM steps'},
    {'id': 'ESC138', 'kind': 'escalator', 'dir': 'up (F -> C), 21 s', 'from': 'F', 'to': 'C', 'uv_bottom': g('node-138-bottom'), 'uv_top': g('node-138-top'), 'width': 1.2, 'src': 'GTFS; OSM conveying=forward incline=up'},
    {'id': 'E851', 'kind': 'elevator', 'from': 'F', 'to': 'C', 'uv': g('node-851-top'), 'src': 'GTFS (Forsyth St <-> upper lobby, 50 s)'},
    {'id': 'S_OLN', 'kind': 'stair', 'risers': 36, 'from': 'P', 'to': 'C', 'uv_bottom': g('node-rugg-olnstairs-platform'), 'uv_top': g('node-rugg-olnstairs-lobby'), 'width': 2.5, 'src': 'GTFS; descends NE from the paid lobby'},
    {'id': 'ESC137', 'kind': 'escalator', 'dir': 'up (P -> C), 28 s', 'from': 'P', 'to': 'C', 'uv_bottom': g('node-137-platform'), 'uv_top': g('node-137-lobby'), 'width': 1.2, 'src': 'GTFS; beside S_OLN'},
    {'id': 'S_OLS', 'kind': 'stair', 'risers': 36, 'from': 'P', 'to': 'C', 'uv_bottom': g('node-rugg-olsstairs-platform'), 'uv_top': g('node-rugg-olsstairs-lobby'), 'width': 2.5, 'src': 'GTFS; descends SW from the paid lobby'},
    {'id': 'ESC136', 'kind': 'escalator', 'dir': 'up (P -> C), 28 s', 'from': 'P', 'to': 'C', 'uv_bottom': g('node-136-platform'), 'uv_top': g('node-136-lobby'), 'width': 1.2, 'src': 'GTFS; beside S_OLS'},
    {'id': 'E850', 'kind': 'elevator', 'from': 'P', 'to': 'C', 'uv': g('node-850-lobby'), 'src': 'GTFS (OL platform <-> lobby, 76 s); inside the paid area'},
    {'id': 'S_CR', 'kind': 'stair', 'risers': 36, 'from': 'P', 'to': 'C', 'uv_bottom': g('node-rugg-crstairs-platform'), 'uv_top': g('node-rugg-crstairs-lobby'), 'width': 3.0, 'src': 'GTFS; descends SW to the CR island platform (tracks 1/3)'},
    {'id': 'E849', 'kind': 'elevator', 'from': 'P', 'to': 'C', 'uv': g('node-849-lobby'), 'src': 'GTFS (CR tracks 1&3, 50 s)'},
    {'id': 'S_BUSA', 'kind': 'stair', 'risers': 29, 'from': 'B', 'to': 'C', 'uv_bottom': g('node-rugg-bus2stairs-busway'), 'uv_top': g('node-rugg-bus2stairs-lobby'), 'width': 2.5,
     'src': 'GTFS (bus2stairs = A berths); top-bottom only 5 m apart for 29 risers -> probably a dog-leg with a landing', 'est': True},
    {'id': 'ESC135', 'kind': 'escalator', 'dir': 'up (B -> C), 24 s', 'from': 'B', 'to': 'C', 'uv_bottom': g('node-135-busway'), 'uv_top': g('node-135-lobby'), 'width': 1.2, 'src': 'GTFS (A berths escalator); descends SW'},
    {'id': 'E848', 'kind': 'elevator', 'from': 'B', 'to': 'C', 'uv': g('node-848-lobby'), 'src': 'GTFS (A berths, 60 s; new 2021)'},
    {'id': 'S_BUSB', 'kind': 'stair', 'risers': 29, 'from': 'B', 'to': 'C', 'uv_bottom': g('node-rugg-bus1stairs-busway'), 'uv_top': g('node-rugg-bus1stairs-lobby'), 'width': 2.5, 'src': 'GTFS (bus1stairs = B berths); descends NE'},
    {'id': 'E728', 'kind': 'elevator', 'from': 'B', 'to': 'C', 'uv': g('node-728-lobby'), 'src': 'GTFS (B berths, 54 s)'},
    {'id': 'S_COLUMBUS', 'kind': 'stair', 'risers': 17, 'from': 'S', 'to': 'C', 'uv_bottom': g('door-rugg-columbus'), 'uv_top': g('node-rugg-columbusstairs-top'), 'width': 12.0,
     'src': 'GTFS (17 risers, 2 flights in photos); pre-2025 state (rebuilt from Feb 2026)', 'est': True},
    {'id': 'S_OLEXIT', 'kind': 'stair', 'risers': 28, 'from': 'P', 'to': 'R', 'uv_bottom': g('node-rugg-olexit-platform'), 'uv_top': g('node-rugg-olexit-farepaid'), 'width': 3.0,
     'src': 'GTFS; exit-only high turnstiles at the top (Ruggles St)'},
    {'id': 'RAMP_T2', 'kind': 'ramp', 'from': 'B', 'to': 'P', 'uv_top': g('node-rugg-track2ramp-top'), 'uv_bottom': g('node-rugg-track2ramp-bottom'), 'width': 2.5,
     'src': 'GTFS + OSM; 2021 Track 2 side platform (part of the pre-2025 state)'},
]
for v in vertical:
    if v.get('risers'):
        v['rise_m'] = round(v['risers'] * RISER, 2)
# pre-2025 state: Orange Line gates only. The CR gates (GTFS node-rugg-cr*gate*, activated 3 Aug 2026) are excluded.
fare = [
    {'id': 'G_OL', 'what': 'Orange Line fare gate array (7 gates incl. 2 wide) + MBTA fare vending machines on the unpaid side; paid side = OL lobby with ESC136/137, S_OLN/S_OLS, E850',
     'uv': g('node-rugg-farepaid'), 'faces': 'unpaid side to the SE / the main concourse; paid lobby to the NW over the OL platform',
     'src': 'GTFS paid/unpaid node; OSM vending_machine n6234252722; gate count from an MBTA notice (search snippet)', 'est': True},
    {'id': 'G_OLEXIT', 'what': 'OL exit-only high turnstiles at Ruggles St', 'uv': g('node-rugg-olexit-farepaid'), 'src': 'GTFS'},
]
excluded_post2025 = ['CR fare gates N (34.6,34.8) and S (32.3,41.9), Aug 2026', 'Columbus Ave entrance reconstruction (Feb 2026-)',
                     'CR island platform NE half rebuild (2026-27)', 'new OL ramp + NE fare gates (phase 2, not built)', 'footbridge lower busway -> CR island (phase 2)']
shops = [
    {'name': "Dunkin'", 'uv': [round(c, 1) for c in toUV(*ll_game(42.3365119, -71.0892211))], 'src': 'OSM n7176068705'},
    {'name': 'Ruggles Pizza & Cafe (convenience)', 'uv': [round(c, 1) for c in toUV(*ll_game(42.3367453, -71.0890378))], 'src': 'OSM n2295057139'},
    {'name': 'Bank of America ATM', 'uv': [round(c, 1) for c in toUV(*ll_game(42.336727, -71.0894162))], 'src': 'OSM n2296954633'},
    {'name': 'Bank of America ATM', 'uv': [round(c, 1) for c in toUV(*ll_game(42.3368212, -71.0892623))], 'src': 'OSM n2296954639'},
    {'name': 'MBTA fare vending machines', 'uv': [round(c, 1) for c in toUV(*ll_game(42.3366991, -71.0894024))], 'src': 'OSM n6234252722'},
    {'name': 'Transit Police booth (glazed kiosk)', 'uv': [50.0, 22.0], 'src': 'photo only (vault, Forsyth end); position NOT FOUND', 'est': True},
]
openings = [
    {'what': 'Forsyth St doors (NW, street level F)', 'uv': g('door-rugg-forsyth'), 'faces': 'NW, Forsyth St / Centennial Common', 'laneA': 'glazed bay at U 68.3, collider closed'},
    {'what': 'concourse <-> upper busway doors (NW face of the main deck, level C)', 'uv': g('door-rugg-upper'), 'faces': 'NW, onto the upper busway kerb', 'laneA': 'inside the NW wing; no opening'},
    {'what': 'SE entrance (Columbus Ave / Melnea Cass), open end of the vault', 'uv': g('node-rugg-columbusstairs-top'), 'faces': 'SE', 'laneA': 'glazed end wall 0-9 + closed collider'},
    {'what': 'Ruggles St OL exit', 'uv': g('door-rugg-ruggles'), 'faces': 'SW', 'laneA': 'outside the station footprint'},
    {'what': 'lower busway "Columbus Ave, Buses" pedestrian access', 'uv': g('door-rugg-buses'), 'faces': 'SW', 'laneA': 'open'},
]

plan = {
    'slug': 'ruggles-station', 'frame': 'world x east, z south, m; origin 42.3398N 71.0892W; uv = lane-A local frame (uv.py)',
    'status': 'research phase 2 (pre-2025 state); positions of circulation from MBTA GTFS (+-3 m); est:true = estimate from photos/OSM, no official plan found',
    'georef': {'laneA_vs_osm_footprint_rms_m': round(rmsA, 3), 'osm_walkway_vs_laneA_vault_axis_rms_m': round(rmsB, 3),
               'osm_tracks_vs_U_axis_rms_m': round(rmsC, 3), 'gtfs_vs_osm_elevators_m': resD, 'gtfs_vs_osm_elevators_rms_m': round(rmsD, 2), 'n': [len(resA), len(resB), len(resC), len(resD)]},
    'levels': LEVELS, 'concourse': concourse, 'vertical': vertical, 'fare_gates': fare, 'shops': shops, 'excluded_post2025': excluded_post2025, 'openings': openings,
    'platforms': platforms, 'tracks': tracks, 'ways': ways, 'pois': pois,
}
for v in vertical:
    for k in ('uv', 'uv_top', 'uv_bottom'):
        if v.get(k):
            v[k.replace('uv', 'xz')] = W(*v[k])
for f_ in fare + shops:
    if f_.get('uv'):
        f_['xz'] = W(*f_['uv'])
for o in openings:
    o['xz'] = W(*o['uv'])
json.dump(plan, open(os.path.join(HERE, 'plan.json'), 'w'), indent=1)
print('plan.json written; georef RMS: laneA-vs-OSM footprint %.3f m (n=%d), OSM walkway vs vault axis %.2f m (n=%d), track V-straightness %.2f m (n=%d), GTFS vs OSM elevators %.2f m %s'
      % (rmsA, len(resA), rmsB, len(resB), rmsC, len(resC), rmsD, resD))


def draw(out):
    """Plan sketch in the lane-A UV frame (U right = NE, V down = SE)."""
    import matplotlib; matplotlib.use('Agg')
    import matplotlib.pyplot as plt
    fig, ax = plt.subplots(figsize=(13, 11))
    uvp = lambda poly: [toUV(*q) for q in poly]
    def pg(poly, **kw):
        q = uvp(poly); ax.fill([a for a, b in q], [b for a, b in q], **kw)
    for p in platforms:
        col = '#f2a65a' if 'Orange' in p['name'] else '#b39ddb' if 'Commuter' in p['name'] else '#9ccc65'
        pg(p['poly'], fc=col, ec='k', lw=0.6, alpha=0.8)
    for t in tracks:
        q = uvp(t['line']); ax.plot([a for a, b in q], [b for a, b in q], color='#e65100' if t['type'] == 'subway' else '#4527a0', lw=1.2)
    for k, c in concourse.items():
        pg(c['poly'], fc='none', ec='#1565c0' if c['level'] == 'C' else '#00897b', lw=2, ls='--')
        q = uvp(c['poly']); ax.text(sum(a for a, b in q) / len(q), sum(b for a, b in q) / len(q), k, color='#1565c0', fontsize=8, ha='center')
    for w in ways:
        ax.plot([a for a, b in w['uv']], [b for a, b in w['uv']], color='r' if w['type'] == 'steps' else ('#777' if not w['tunnel'] else '#c2185b'), lw=2 if w['type'] == 'steps' else 0.8)
    for v in vertical:
        if v.get('uv_top'):
            (a, b), (c, d) = v['uv_bottom'], v['uv_top']
            ax.annotate('', xy=(c, d), xytext=(a, b), arrowprops=dict(arrowstyle='->', color='k', lw=1.5))
            ax.text(c, d - 1, v['id'], fontsize=8)
        elif v.get('uv'):
            ax.plot(*v['uv'], 's', color='k', ms=6); ax.text(v['uv'][0] + 1, v['uv'][1], v['id'], fontsize=8)
    for f_ in fare:
        ax.plot(*f_['uv'], 'P', color='#d50000', ms=10); ax.text(f_['uv'][0] + 1, f_['uv'][1] + 1.5, f_['id'], color='#d50000', fontsize=8)
    for f_ in shops:
        ax.plot(*f_['uv'], 'D', color='#2e7d32', ms=5); ax.text(f_['uv'][0] + 0.8, f_['uv'][1] + 1.2, f_['name'][:18], fontsize=7, color='#2e7d32')
    for p in pois:
        ax.plot(*p['uv'], 'o', color='#555', ms=4); ax.text(p['uv'][0] + 0.8, p['uv'][1] - 0.8, p['name'] or p['kind'], fontsize=7, color='#555')
    U = [Uc(v) for v in (5.5, 110.7)]
    for s in (-VH, 0, VH):
        ax.plot([U[0] + s, U[1] + s], [5.5, 110.7], color='#90caf9', lw=0.8 if s else 1.5)
    ax.set_xlim(-60, 100); ax.set_ylim(120, -12); ax.set_aspect('equal'); ax.grid(alpha=0.3)
    ax.set_xlabel('U (m, along tracks, NE ->)'); ax.set_ylabel('V (m, across, SE down)')
    ax.set_title('Ruggles Station research plan (lane-A UV frame). OSM (ODbL) + estimates. Blue dashed = concourse level C, teal = Forsyth lobby F')
    fig.savefig(out, dpi=80, bbox_inches='tight')


if '--draw' in sys.argv:
    draw(os.path.join(HERE, 'plan.png'))
