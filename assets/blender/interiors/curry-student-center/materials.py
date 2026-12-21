"""Curry Student Center interior palette (r5, L1 rebuild). Single source of truth for the GLB's materials (budget <= 22).

r5 colours: read off the user's photos 2026-12-21 (research/raw/interiors/curry-student-center/user-2026-12-21/, reference
only, never committed) and the r4 palette (NEU News photos, exterior module). Each entry notes its evidence.
"""

PALETTE = {
    # key: (hex, rough, metal, emissive, alpha, evidence)
    'floor_tile':   ('#bdb7ac', 0.55, 0.0, None, 1.0, 'light porcelain tile, food court + green stair foot (photos 03, 06); also grey-wood mezzanine soffit'),
    'floor_dark':   ('#4a4846', 0.8, 0.0, None, 1.0, 'dark tile bands (photo 06), corridor carpet (08/09), lounge armchairs (11), grey circle wall'),
    'carpet':       ('#6c6b69', 0.95, 0.0, None, 1.0, 'grey patterned dining carpet (photos 02-05, render 13)'),
    'wood_light':   ('#d2b48c', 0.6, 0.0, None, 1.0, 'tan stucco round counter + beige lounge carpet (10, 11), maple counters (09)'),
    'wall_paint':   ('#e6e2da', 0.85, 0.0, None, 1.0, 'off-white walls; light stone ramp + Starbucks bar tile (10, 12)'),
    'ceiling':      ('#eceae4', 0.9, 0.0, None, 1.0, 'white acoustic tile ceiling (02, 03, 06)'),
    'accent_mint':  ('#a6efc8', 0.2, 0.0, '#58c98f', 1.0, 'green-lit glass stair treads (photo 03)'),
    'neu_red':      ('#c8242b', 0.5, 0.0, None, 1.0, 'red column cladding + shop counters + corridor ceiling band (02-06, 08/09); red curtain (11); red round tables'),
    'trim_white':   ('#f2f2ef', 0.4, 0.0, None, 1.0, 'white reveal strips, info desk (08), bins (render 13), Starbucks high tables (10)'),
    'steel':        ('#b4b8bc', 0.3, 0.8, None, 1.0, 'stainless handrails, stringers, counters, sneeze guards'),
    'dark_metal':   ('#2a2c2f', 0.55, 0.4, None, 1.0, 'black rails (10), chairs, open black ceiling (10-12), frames'),
    'wood':         ('#9c7148', 0.7, 0.0, None, 1.0, 'wood floor + plank bar (10, 12), counters (09), bronze poufs'),
    'glass':        ('#bcd3dc', 0.05, 0.0, None, 0.25, 'glazing, balustrades, pastry case'),
    'light':        ('#ffffff', 0.3, 0.0, '#fff1d6', 1.0, 'downlights, pendant discs, cove lights'),
    'sign_bg':      ('#1c1d20', 0.5, 0.0, None, 1.0, 'menu boards, TVs, map disc'),
    'sign_text':    ('#ffffff', 0.4, 0.0, '#ffffff', 1.0, 'lettering (readable names only)'),
    'accent_green': ('#a9c23c', 0.6, 0.0, None, 1.0, 'lime-green long tables (02, 05, render 13)'),
    'teal':         ('#25a8ab', 0.6, 0.0, None, 1.0, 'teal info pillar + map wall (08, 09)'),
    'purple':       ('#5a3a5d', 0.8, 0.0, None, 1.0, 'Starbucks booths, ottomans, lounge wall (10, 11)'),
    'sb_green':     ('#00704a', 0.5, 0.0, None, 1.0, 'Starbucks siren discs (10, 12)'),
    'navy':         ('#1f3a68', 0.5, 0.0, None, 1.0, 'STARBUCKS pillar + blue mesh stools (10, 11)'),
}

def build_materials(bk):
    return {k: bk.mat(f'csc_{k}', h, rough=r, metal=m, emissive=e, alpha=a) for k, (h, r, m, e, a, _) in PALETTE.items()}
