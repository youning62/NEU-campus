"""Shared helpers for the photo-to-model toolkit (NEU campus explorer).

Game coords: meters, origin 42.3398 N, 71.0892 W, x = east, z = south, y = up.
Projection MUST match tools/osm2json.py (equirectangular, spherical R) so BPDA meshes line up with OSM footprints.
"""
import json, math, os, sys

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..', '..'))  # repo root
RESEARCH = os.path.join(ROOT, 'research')
BPDA_RAW = os.path.join(RESEARCH, 'raw', 'bpda')
BPDA_INDEX = os.path.join(BPDA_RAW, 'index.pkl')
OSM_JSON = os.path.join(ROOT, 'src', 'data', 'osm.json')
UA = 'NEU-campus-explorer-research/0.1 (educational 3D model; contact via project maintainer)'

ORIGIN_LAT, ORIGIN_LON = 42.3398, -71.0892
R = 6378137.0
KX = math.cos(math.radians(ORIGIN_LAT)) * R * math.pi / 180
KZ = R * math.pi / 180
FT = 0.3048006096012192  # US survey foot
BPDA_ORIGIN = (731100.0, 2902900.0)  # Metro Boston 3D origin in MA State Plane ftUS (EPSG:2249)


def ll2game(lat, lon):
    return ((lon - ORIGIN_LON) * KX, -(lat - ORIGIN_LAT) * KZ)


def game2ll(x, z):
    return (ORIGIN_LAT - z / KZ, ORIGIN_LON + x / KX)


_tr = {}


def _t(a, b):
    if (a, b) not in _tr:
        from pyproj import Transformer
        _tr[(a, b)] = Transformer.from_crs(a, b, always_xy=True)
    return _tr[(a, b)]


def bpda_local_to_game(xs, ys):
    """BPDA OBJ local feet (shifted state plane) -> game x,z arrays (numpy)."""
    import numpy as np
    lon, lat = _t(2249, 4326).transform(np.asarray(xs) + BPDA_ORIGIN[0], np.asarray(ys) + BPDA_ORIGIN[1])
    return (lon - ORIGIN_LON) * KX, -(lat - ORIGIN_LAT) * KZ


def game_to_stateplane(x, z):
    lat, lon = game2ll(x, z)
    return _t(4326, 2249).transform(lon, lat)


def load_osm():
    return json.load(open(OSM_JSON))


def find_osm_building(osm, key):
    """key: 'w123' id or (part of) a name (case-insensitive)."""
    bs = osm['buildings']
    for b in bs:
        if b['id'] == key:
            return b
    k = key.lower()
    exact = [b for b in bs if (b.get('name') or '').lower() == k]
    if exact:
        return exact[0]
    part = [b for b in bs if k in (b.get('name') or '').lower()]
    return part[0] if part else None


def load_index():
    import pickle
    return pickle.load(open(BPDA_INDEX, 'rb'))


def slugify(s):
    import re
    return re.sub(r'[^a-z0-9]+', '-', s.lower()).strip('-')
