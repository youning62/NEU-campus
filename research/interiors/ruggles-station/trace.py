#!/usr/bin/env python3
"""Ruggles Station interior research: build plan.json (research phase, no modelling).

Sources (all already in the repo, no network):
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

osm = json.load(open(os.path.join(ROOT, 'src', 'data', 'osm.json')))
R2 = lambda p: [round(p[0], 2), round(p[1], 2)]
W = lambda U, V: R2(P(U, V))
rect = lambda U0, U1, V0, V1: [W(U0, V0), W(U1, V0), W(U1, V1), W(U0, V1)]

# ---------------------------------------------------------------- levels (game y, see structure.md section 1)
# y = 0 is lane A's flat ground = Forsyth St / Ruggles St / busway grade in the game.
LEVELS = {
    'C':  {'name': 'Concourse (upper level): passage, fare gates, shops, upper busway', 'y_game_optionA': 4.0, 'y_real_est': 3.0, 'range': [2.5, 4.5]},
    'B':  {'name': 'Lower busway (bus platforms A/B)', 'y_game': 0.0, 'y_real_est': -1.5, 'range': [-2.5, 0.0]},
    'P':  {'name': 'Track platforms (Orange Line island, CR island tracks 1/3, CR side platform track 2)', 'y_game': -4.45, 'y_real_est': -4.45, 'range': [-5.0, -3.5]},
    'T':  {'name': 'Rails (top of rail)', 'y_game': -5.6},
    'F':  {'name': 'Forsyth St entrance lobby (street level, NW)', 'y_game': 0.0},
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
    'main_deck': {'poly': rect(1.5, 68.1, 13.0, 48.0), 'level': 'C', 'src': 'lane-A enclosure + main-level photos; deck over OL + CR tracks', 'est': True},
    'nw_strip': {'poly': rect(1.5, 71.5, 4.5, 13.0), 'level': 'C', 'src': 'clerestory at concourse level inside the NW wing (photo Forsyth exit); extent unknown', 'est': True},
    'bridge_over_busway': {'poly': vault_band(48.0, 89.8), 'level': 'C', 'src': 'OSM concourse footway under the vault + 1979 section SAI-SK-A-025; bridge over bus platforms A/B', 'est': True},
    'se_extension': {'poly': vault_band(89.8, 110.3), 'level': 'C', 'src': 'lane-A SE extension; photo View under concourse (Sep 2025), South entrance (Jul 2021)', 'est': True},
    'forsyth_lobby': {'poly': rect(58.0, 71.5, -4.3, 13.0), 'level': 'F', 'src': 'OSM subway_entrance (67.2,-4.2) + tunnel footway + 2 steps ways; photo Forsyth exit', 'est': True},
}
vertical = [
    {'id': 'V1', 'what': 'Forsyth stair', 'from': 'F', 'to': 'C', 'uv_bottom': [60.6, 6.6], 'uv_top': [57.6, 13.3], 'width': 2.5, 'src': 'OSM steps (60.6,6.6)-(61.0,8.1)-(59.3,12.1)-(57.6,13.3); photo Forsyth exit (right)'},
    {'id': 'V2', 'what': 'Forsyth escalator (up and/or down; photo shows one down)', 'from': 'F', 'to': 'C', 'uv_bottom': [60.6, 6.6], 'uv_top': [57.2, 11.3], 'width': 1.2, 'src': 'OSM steps (60.6,6.6)-(59.1,7.4)-(57.2,11.3); photo Forsyth exit (left)'},
    {'id': 'E851', 'what': 'elevator 851 Forsyth St <-> upper lobby', 'from': 'F', 'to': 'C', 'uv': [59.0, 9.5], 'src': 'MBTA elevator list; photo Forsyth exit (centre, between escalator and stair)', 'est': True},
    {'id': 'V3', 'what': 'Orange Line stair + escalator 136 (platform -> upper lobby)', 'from': 'P', 'to': 'C', 'uv_top': [31.5, 20.2], 'uv_bottom': [31.4, 15.1], 'width': 5.0, 'src': 'OSM footway (53.3,20.7)-(31.5,20.2), tunnel (31.5,20.2)-(31.4,15.1); photo OL platform 2018 (1); exact run direction NOT FOUND', 'est': True},
    {'id': 'E850', 'what': 'elevator 850 Orange Line', 'from': 'P', 'to': 'C', 'uv': [45.0, 21.0], 'src': 'MBTA list; photos OL elevator on concourse / at platform (Jul 2021); position NOT FOUND', 'est': True},
    {'id': 'V4', 'what': 'Commuter rail tracks 1&3 stair', 'from': 'P', 'to': 'C', 'uv_top': [34.0, 38.3], 'uv_bottom': [24.0, 38.3], 'width': 3.0, 'src': 'OSM footway (42.6,39.4)-(25.5,39.3), tunnel (25.5,39.3)-(25.1,41.3); photo Track 1 and 3 Jul 2025 (from the top, looking SW)', 'est': True},
    {'id': 'E849', 'what': 'elevator 849 commuter rail', 'from': 'P', 'to': 'C', 'uv': [40.0, 38.3], 'src': 'MBTA list; photo CR platform elevator at lobby (Nov 2020); position NOT FOUND', 'est': True},
    {'id': 'V5', 'what': 'stair to bus platform A', 'from': 'B', 'to': 'C', 'uv_top': [35.0, 52.7], 'uv_bottom': [26.4, 53.3], 'width': 2.5, 'src': 'OSM steps (35.0,52.7)-(26.4,53.3)-(26.3,55.7)'},
    {'id': 'V6', 'what': 'stair to bus platform B', 'from': 'B', 'to': 'C', 'uv_top': [24.3, 72.2], 'uv_bottom': [31.5, 72.3], 'width': 2.5, 'src': 'OSM steps (24.3,72.2)-(31.5,72.3)'},
    {'id': 'E728', 'what': 'elevator 728 busway (photo: from the concourse, sign ELEVATOR BUSWAY)', 'from': 'B', 'to': 'C', 'uv': [36.0, 57.0], 'src': 'MBTA list; photo Elevator 728 Jun 2025; position NOT FOUND', 'est': True},
    {'id': 'E848', 'what': 'elevator 848 busway', 'from': 'B', 'to': 'C', 'uv': [22.0, 70.0], 'src': 'MBTA list; photos busway elevator Dec 2019 / Jul 2021; position NOT FOUND', 'est': True},
    {'id': 'V7', 'what': 'SE (Columbus Ave) entrance steps, two flights ~2.5 m', 'from': 'street SE', 'to': 'C', 'uv_top': [Uc(110.7), 110.7], 'uv_bottom': [Uc(118.0), 118.0], 'width': 12.0, 'src': 'photo South entrance Jul 2021; closed/rebuilt 2025-2026', 'est': True},
    {'id': 'V8', 'what': 'Orange Line exit-only stair to Ruggles St (south end, high turnstile)', 'from': 'P', 'to': 'Ruggles St', 'uv': [-57.0, 21.0], 'src': 'photos Ruggles Orange Line exit 2012, Ruggles St exit Apr 2025; OSM platform SW end U -56.9', 'est': True},
    {'id': 'V9', 'what': 'ramp busway -> Track 2 side platform (SW end of Track 2 platform)', 'from': 'B', 'to': 'P', 'uv': [70.5, 53.7], 'src': 'OSM footway (93.0,53.6)-(70.5,53.7)-(68.1,54.8); photo Ramp to Track 2 (Jul 2021)'},
]
fare = [
    {'id': 'G_CR', 'what': 'commuter rail fare gates (installed Jun 2026, 4-5 gates) beside Dunkin\', toward Tracks 1&3 / Track 2', 'uv': [36.0, 44.0], 'src': 'Commons CR fare gates (1)(2) Jun 2026; Dunkin POI (32.7,44.5)', 'est': True},
    {'id': 'G_OL', 'what': 'Orange Line fare gate array (7 gates, 2 wide), position NOT FOUND', 'uv': None, 'src': 'MBTA notice via search snippet; photos main level 2012 / interior Mar 2025 show ORANGE LINE signs over openings at U~30-55, V~20-28'},
]
openings = [
    {'what': 'Forsyth St doors (NW)', 'uv': [68.3, 4.45], 'faces': 'NW, Forsyth St circle / Centennial Common', 'laneA': 'glazed bay at U 68.3 (bay(68.3,4.45,6.0,3.45)), collider closed'},
    {'what': 'upper busway opening (NE face of the concourse)', 'uv': [68.1, 30.0], 'faces': 'NE, upper busway on the busway bridge', 'laneA': 'glazed wall 0-7.8 + closed collider'},
    {'what': 'SE entrance (Columbus Ave / Melnea Cass)', 'uv': [Uc(110.7), 110.7], 'faces': 'SE', 'laneA': 'glazed end wall 0-9 + closed collider'},
    {'what': 'concourse SW face (Orange Line canopy side)', 'uv': [1.5, 30.0], 'faces': 'SW', 'laneA': 'glazed wall 0-7.8; probably glazed in reality too (no door known)'},
]

plan = {
    'slug': 'ruggles-station', 'frame': 'world x east, z south, m; origin 42.3398N 71.0892W; uv = lane-A local frame (uv.py)',
    'status': 'research phase; geometry marked est:true is an estimate from photos/OSM, not a traced official plan (none found)',
    'georef': {'laneA_vs_osm_footprint_rms_m': round(rmsA, 3), 'osm_walkway_vs_laneA_vault_axis_rms_m': round(rmsB, 3),
               'osm_tracks_vs_U_axis_rms_m': round(rmsC, 3), 'n': [len(resA), len(resB), len(resC)]},
    'levels': LEVELS, 'concourse': concourse, 'vertical': vertical, 'fare_gates': fare, 'openings': openings,
    'platforms': platforms, 'tracks': tracks, 'ways': ways, 'pois': pois,
}
for v in vertical:
    for k in ('uv', 'uv_top', 'uv_bottom'):
        if v.get(k):
            v[k.replace('uv', 'xz')] = W(*v[k])
for g in fare:
    if g.get('uv'):
        g['xz'] = W(*g['uv'])
for o in openings:
    o['xz'] = W(*o['uv'])
json.dump(plan, open(os.path.join(HERE, 'plan.json'), 'w'), indent=1)
print('plan.json written; georef RMS: laneA-vs-OSM footprint %.3f m (n=%d), OSM walkway vs vault axis %.2f m (n=%d), track V-straightness %.2f m (n=%d)'
      % (rmsA, len(resA), rmsB, len(resB), rmsC, len(resC)))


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
    for g in fare:
        if g.get('uv'):
            ax.plot(*g['uv'], 'P', color='#d50000', ms=10); ax.text(g['uv'][0] + 1, g['uv'][1] + 1.5, g['id'], color='#d50000', fontsize=8)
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
