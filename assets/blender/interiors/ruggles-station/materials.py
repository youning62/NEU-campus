"""Ruggles Station interior palette (OWNED BY THE RUGGLES LEAD; single source of truth, budget <= 20 materials).

Colours: box-averaged samples (800 px thumbnails) of the Commons photos in research/raw/interiors/ruggles-station/commons/img
(reference only, never committed); shadowed samples were lifted to the lit tone visible in the same photo. Evidence per entry.
Zones must use only these keys (M['paver'] ...). Ask the lead (top of <zone>-notes.md) for a new one.
"""

PALETTE = {
    # key: (hex, rough, metal, emissive, alpha, evidence)
    'paver':       ('#8a8485', 0.85, 0.0, None, 1.0, 'grey brick-paver floor, main deck (Ruggles main level.JPG, sampled #8a8485)'),
    'paver_warm':  ('#938374', 0.85, 0.0, None, 1.0, 'warmer brick pavers in the vault passage (interior March 2025, #938374); tan patches'),
    'platform':    ('#6c6a69', 0.85, 0.0, None, 1.0, 'OL platform pavers (OL platform (1) Aug 2018, #6c6a69)'),
    'tactile':     ('#e2b33b', 0.7, 0.0, None, 1.0, 'yellow tactile edge strip (OL platform photos)'),
    'concrete':    ('#a7a39c', 0.9, 0.0, None, 1.0, 'board-formed / precast concrete walls and arches over the OL platform (lit tone)'),
    'stainless':   ('#bac1c8', 0.3, 0.85, None, 1.0, 'stainless column cladding, elevator shafts, FVM wall, bins (main level, #bac1d1)'),
    'fascia':      ('#a09ba0', 0.5, 0.4, None, 1.0, 'shop-front fascia / sign beam (main level, #9f9a9f)'),
    'steel_green': ('#55759b', 0.6, 0.3, None, 1.0, 'r2: BLUE painted steel trusses / clerestory frames (user photos upper-01/03/05; key name kept for code compatibility; was #6f7564 grey-green)'),
    'steel_white': ('#e8e8e4', 0.5, 0.2, None, 1.0, 'white arched vault ribs, white tube members'),
    'vault_panel': ('#c2c2bd', 0.7, 0.4, None, 1.0, 'metal ceiling panels between the vault ribs: lit mid grey in arches July 2025 / interior March 2025 (~#8a8a86 lit; #261d18 in shade); r1 #3a332e rendered black (shell Q4); r2 #c2c2bd light corrugated metal skin (user photos upper-01/03)'),
    'grille':      ('#2c2a2b', 0.7, 0.4, None, 1.0, 'black metal grille ceiling over the OL platform, black fences, rail posts (#2c2a2b)'),
    'dd_pink':     ('#e0207c', 0.5, 0.0, None, 1.0, "r2: Dunkin' Donuts pink lettering / band (user photo upper-01, 2026-12-21)"),
    'mbta_orange': ('#ed8b00', 0.5, 0.0, None, 1.0, 'MBTA Orange Line colour: sign panels, shelter panels'),
    'cr_purple':   ('#80276c', 0.5, 0.0, None, 1.0, 'MBTA Commuter Rail colour: sign panels'),
    'sign_white':  ('#f4f4f0', 0.4, 0.0, '#ffffff', 1.0, 'white sign faces + lettering'),
    'sign_dark':   ('#1c1d20', 0.5, 0.0, None, 1.0, 'dark sign / screen backs, FVM screens, Dunkin and shop fronts trim'),
    'glass':       ('#bcd3dc', 0.05, 0.0, None, 0.25, 'glazing: elevator cabs, shelter, police booth, SE end window'),
    'light':       ('#ffffff', 0.3, 0.0, '#f4f8ff', 1.0, 'fluorescent strip lights, light-well discs (OL platform (1): green-yellow tinted well)'),
    'cs_green':    ('#1f9a52', 0.5, 0.0, None, 1.0, 'r2: green band of the round CUSTOMER SERVICE booth (user photo upper-04)'),
    'wood':        ('#9c7148', 0.7, 0.0, None, 1.0, 'benches (wood slats), shop counters'),
}

# r2 (2026-12-21): two keys retired to make room for dd_pink / cs_green; old names alias to the nearest survivor
ALIASES = {'shutter': 'fascia', 'shop_orange': 'mbta_orange'}

def build_materials(bk):
    M = {k: bk.mat(f'rg_{k}', h, rough=r, metal=m, emissive=e, alpha=a) for k, (h, r, m, e, a, _) in PALETTE.items()}
    for old, new in ALIASES.items(): M[old] = M[new]
    return M
