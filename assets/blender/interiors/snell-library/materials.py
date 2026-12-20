"""Snell Library interior palette. Owner: materials/lighting specialist (initial values by the Snell lead).
Other zones get materials ONLY through M.get(key) and request new keys from the lead.
Colours sampled from NEU Library photos (reference only, see research/interiors/snell-library/brief.md §3), rounded.
Budget: whole building <= ~20 materials. Flat colours, no textures.
"""
import bkit as bk

PALETTE = {
    # key           hex        rough metal emissive  alpha
    'floor_carpet': ('#8a857b', 0.95, 0, None, 1.0),   # grey loop carpet (F1 Hub photo); F4 uses the same key
    'floor_carpet_blue': ('#6f7a86', 0.95, 0, None, 1.0),  # blue-grey carpet of the renovated upper floors (F2-F4; 4th-floor photos)
    'floor_stone':  ('#b9b3a8', 0.55, 0, None, 1.0),   # entrance vestibule / lobby terrazzo-like stone
    'wall':         ('#e4e2dc', 0.85, 0, None, 1.0),   # painted gypsum, warm white
    'wall_accent':  ('#d99a3a', 0.8, 0, None, 1.0),    # mustard/amber accent walls (Hub, 4th floor renovation)
    'ceiling':      ('#2e3034', 0.9, 0, None, 1.0),    # exposed, dark-painted deck + services (renovated floors)
    'ceiling_lt':   ('#d9d8d3', 0.9, 0, None, 1.0),    # acoustic tile ceiling (classrooms, staff)
    'wood':         ('#b98a57', 0.6, 0, None, 1.0),    # wood slat baffles, shelving ends, desk tops
    'wood_lt':      ('#d8b78a', 0.6, 0, None, 1.0),    # light maple panelling + shelving (The Hub, F1), conical table bases
    'frame':        ('#3b3e42', 0.5, 0.4, None, 1.0),  # dark mullions, door frames, gate posts
    'glass':        ('#9fb8c4', 0.1, 0, None, 0.35),   # interior glazing (study rooms, vestibule)
    'window':       ('#cfe0ea', 0.2, 0, '#a9c3d6', 1.0),  # exterior window panes seen from inside (bright daylight)
    'light':        ('#ffffff', 0.5, 0, '#fff4e0', 1.0),  # light fixtures (emissive)
    'core':         ('#5f636b', 0.7, 0, None, 1.0),    # slate-grey columns / cores (Hub + 4th-floor photos)
    'desk_white':   ('#efefec', 0.5, 0, None, 1.0),    # service desks, counters
    'fab_yellow':   ('#e3a92e', 0.9, 0, None, 1.0),    # upholstery
    'fab_orange':   ('#de7a3c', 0.9, 0, None, 1.0),
    'fab_grey':     ('#aeb0b2', 0.9, 0, None, 1.0),   # light-grey upholstery (Hub tub chairs; grey high-back pods)
    'fab_teal':     ('#3f8d9b', 0.9, 0, None, 1.0),
    'sign':         ('#0e6b7f', 0.6, 0, '#0e6b7f', 1.0),  # NU Library teal wayfinding (same teal as the official maps)
    'steel':        ('#a9abae', 0.35, 0.6, None, 1.0),  # brushed steel: elevator doors, rails (VC request)
    'felt_mauve':   ('#9a5a72', 0.95, 0, None, 1.0),  # pink/mauve felt back walls of the F4 group-study pods (photo Group-Study-Room-1)
    'plant':        ('#4d7a3c', 0.9, 0, None, 1.0),   # planter foliage (every 4th-floor photo); FU request
    'black':        ('#1d1e20', 0.6, 0.2, None, 1.0),  # screens, steel
    'led_green':    ('#36d460', 0.5, 0, '#2fd65c', 1.0),  # r3: green arrow lights of the entrance speed gates (photo 4 of today's entrance)
    'cafe_blue':    ('#2f6bd0', 0.6, 0, None, 1.0),    # Equator Coffees at Snell Library: counter, canopy, cabinet (NEU News 2024-10-16 photo, sampled #2c6acd-#4e84e8); F1-fix
}

# Keys kept for compatibility but merged into a near-identical colour, so the building stays at <= 20 materials.
ALIAS = {
    'wall_accent': 'fab_yellow',   # #d99a3a vs #e3a92e: indistinguishable in game light
    'black': 'frame',              # #1d1e20 vs #3b3e42: screens/steel read the same as dark frames
    'ceiling_lt': 'wall',          # #d9d8d3 vs #e4e2dc: F1 acoustic ceiling reads the same as white walls
    'steel': 'fab_grey',           # #a9abae vs #aeb0b2: brushed steel reads as the same light grey under flat shading
}

def get(key):
    key = ALIAS.get(key, key)
    hx, rough, metal, em, alpha = PALETTE[key]
    return bk.mat('snell_' + key, hx, rough=rough, metal=metal, emissive=em, alpha=alpha)
