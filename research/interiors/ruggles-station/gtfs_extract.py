#!/usr/bin/env python3
"""Extract the Ruggles station nodes and pathways from the MBTA GTFS feed into gtfs_nodes.json.

Input (git-ignored, downloaded from https://cdn.mbta.com/MBTA_GTFS.zip, feed "Winter 2027", 2026-12-17):
  research/raw/interiors/ruggles-station/mbta/{stops,pathways}.txt
Output (committed, small derived table): research/interiors/ruggles-station/gtfs_nodes.json

Usage: python3 -I research/interiors/ruggles-station/gtfs_extract.py
GTFS pathway_mode: 1 walkway, 2 stairs, 3 moving sidewalk, 4 escalator, 5 elevator, 6 fare gate, 7 exit gate.
GTFS lat/lon are MBTA survey points (accuracy about +-3 m judging by the berth spacing).
"""
import csv, json, math, os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '..', '..', '..'))
RAW = os.path.join(ROOT, 'research', 'raw', 'interiors', 'ruggles-station', 'mbta')
sys.path.insert(0, HERE)
from uv import toUV  # noqa: E402

LAT0, LON0, R = 42.3398, -71.0892, 6378137.0  # same as .claude/skills/photo-to-model/scripts/common.py
KX = math.cos(math.radians(LAT0)) * R * math.pi / 180
KZ = R * math.pi / 180

def ll2game(lat, lon):
    return ((lon - LON0) * KX, -(lat - LAT0) * KZ)

nodes = {}
with open(os.path.join(RAW, 'stops.txt'), newline='', encoding='utf-8') as f:
    for r in csv.DictReader(f):
        if r['parent_station'] == 'place-rugg' or r['stop_id'] == 'place-rugg':
            x, z = ll2game(float(r['stop_lat']), float(r['stop_lon']))
            U, V = toUV(x, z)
            nodes[r['stop_id']] = {'name': r['stop_desc'] or r['stop_name'], 'level_id': r['level_id'], 'type': int(r['location_type'] or 0),
                                   'lat': float(r['stop_lat']), 'lon': float(r['stop_lon']),
                                   'xz': [round(x, 1), round(z, 1)], 'uv': [round(U, 1), round(V, 1)]}
MODES = {1: 'walkway', 2: 'stairs', 3: 'moving_sidewalk', 4: 'escalator', 5: 'elevator', 6: 'fare_gate', 7: 'exit_gate'}
paths = []
with open(os.path.join(RAW, 'pathways.txt'), newline='', encoding='utf-8') as f:
    for r in csv.DictReader(f):
        if r['from_stop_id'] in nodes and r['to_stop_id'] in nodes and r['pathway_mode'] != '1':
            p = {'id': r['pathway_id'], 'from': r['from_stop_id'], 'to': r['to_stop_id'], 'mode': MODES.get(int(r['pathway_mode']), r['pathway_mode']),
                 'bidirectional': r['is_bidirectional'] == '1'}
            for k in ('stair_count', 'traversal_time', 'length', 'facility_id', 'signposted_as'):
                if r.get(k):
                    p[k] = r[k]
            paths.append(p)
out = {'source': 'MBTA GTFS (https://cdn.mbta.com/MBTA_GTFS.zip), feed_version Winter 2027 2026-12-17; MBTA developer license, attribution required',
       'note': 'positions are MBTA survey points, +-3 m; uv = lane-A frame (uv.py). The CR fare gates (node-rugg-cr*gate*) date from Aug 2026 and are NOT part of the pre-2025 model.',
       'nodes': nodes, 'pathways': paths}
json.dump(out, open(os.path.join(HERE, 'gtfs_nodes.json'), 'w'), indent=1)
print('%d nodes, %d non-walkway pathways' % (len(nodes), len(paths)))
for p in paths:
    print(p['mode'], p['from'], '->', p['to'], p.get('stair_count', ''), p.get('traversal_time', ''))
