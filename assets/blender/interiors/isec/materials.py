"""ISEC interior palette (OWNED BY THE ISEC LEAD). Zones use M['<key>']; do not create materials in zones
(budget: <= 20 materials; 19 defined, one spare - ask the lead). Flat colours only (no textures).

Colours: sampled (median of 5x5 px) from NEU photos, REFERENCE ONLY (research/raw/interiors/isec/, not redistributable):
  img/ISEC_Atrium.jpg (eventvenues 2024/11), img/neu_4f18wb24c (eventvenues 2024/03), news/080924_AS_campus_feature001.jpg,
  news/neu_m041w475j.jpg, news/neu_m0413673f.jpg; corrected for exposure (the atrium photos are warm/under-exposed),
  and kept consistent with the exterior module (wood soffit 0xa8784a, board-formed stone #8f8e8a, aluminium #c6cacc).
"""

PALETTE = {
    # key: (hex, rough, metal, emissive, alpha, evidence)
    'floor':        ('#d6d5d8', 0.25, 0.0, None, 1.0, 'polished light terrazzo (ISEC_Atrium #c7c6cf, neu_m041w475j #cacaca)'),
    'floor_band':   ('#6a6b70', 0.3, 0.0, None, 1.0, 'dark grey curved terrazzo bands (ISEC_Atrium lower left #505157)'),
    'wood':         ('#a8784a', 0.7, 0.0, None, 1.0, 'wood slat soffits / atrium ceiling (exterior isecWood 0xa8784a; ISEC_Atrium lab soffit #73592c in shade)'),
    'concrete':     ('#9c968a', 0.9, 0.0, None, 1.0, 'board-formed concrete wall at the west stair (ISEC_Atrium #7c766d, neu_4f18 #737060, exterior stone #8f8e8a; lifted to #9c968a in review: read too dark under the flat game light)'),
    'white':        ('#f2f1ee', 0.45, 0.0, None, 1.0, 'helix stair, balcony fascias + slabs, lab spandrel band (080924 #f7f7f7)'),
    'glass':        ('#bcd3dc', 0.05, 0.0, None, 0.22, 'clear interior glazing, balustrades, drum inner glass'),
    'glass_lab':    ('#3a4954', 0.12, 0.5, None, 1.0, 'lab block curtain wall facing the atrium: dark reflective (ISEC_Atrium #4e595f); OPAQUE on purpose (nothing behind it)'),
    'steel':        ('#b4b8bc', 0.35, 0.8, None, 1.0, 'handrails, mullions, top rails (exterior aluminium #c6cacc)'),
    'dark_metal':   ('#2d3033', 0.5, 0.5, None, 1.0, 'black frames, door frames, chair bases'),
    'wall_paint':   ('#e7e4de', 0.85, 0.0, None, 1.0, 'off-white walls / classroom fronts'),
    'wall_dark':    ('#5b4b3a', 0.8, 0.0, None, 1.0, 'dark brown wall at the west end (ISEC_Atrium left #5b4b2a)'),
    'wood_door':    ('#b5782f', 0.6, 0.0, None, 1.0, 'orange-wood classroom doors + wood counters (ISEC_Atrium #a26918 / #cf9c42)'),
    'red_chair':    ('#a51a2f', 0.7, 0.0, None, 1.0, 'red Bloom lounge chairs in the atrium (ISEC_Atrium, neu_m041w475j, neu_m0413673f)'),
    'magenta':      ('#8e1f63', 0.7, 0.0, None, 1.0, 'magenta / purple upholstery on the balconies (080924 #440531 shaded, neu_m041r602r)'),
    'accent_lime':  ('#b6c43f', 0.6, 0.0, None, 1.0, 'lime-green vertical accent panels at balcony ends / doors (ISEC_Atrium #87a58c, neu_4f18), lime sofa'),
    'chair_dark':   ('#3a3d42', 0.6, 0.1, None, 1.0, 'dark lounge chairs, cafe chair shells, sofa fabric'),
    'light':        ('#ffffff', 0.3, 0.0, '#fff4e0', 1.0, 'round downlights, cove lights, skylight glow'),
    'sign_bg':      ('#1c1d20', 0.5, 0.0, None, 1.0, 'sign backing, screens'),
    'sign_text':    ('#ffffff', 0.4, 0.0, '#ffffff', 1.0, 'illuminated lettering'),
}

def build_materials(bk):
    return {k: bk.mat(f'isec_{k}', h, rough=r, metal=m, emissive=e, alpha=a) for k, (h, r, m, e, a, _) in PALETTE.items()}
