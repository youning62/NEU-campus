"""Curry Student Center interior palette (OWNED BY THE CURRY LEAD). Zones use M['<key>']; do not create materials in zones
(budget: <= 20 materials, 20 defined now for the whole GLB). Ask the lead for a new key if you really need one.

Colours: sampled from NEU News photos 2026-01-30 "Switching to reusable containers at Curry Student Center"
(Alyssa Stone / Northeastern University; REFERENCE ONLY, not redistributable) and the exterior module, corrected for the
warm photo white balance. Each entry notes its evidence. Update hexes here only (single source of truth).
"""

PALETTE = {
    # key: (hex, rough, metal, emissive, alpha, evidence)
    'floor_tile':   ('#9a9893', 0.55, 0.0, None, 1.0, 'grey porcelain tile ~0.6x0.3 m, photos 011/015'),
    'floor_dark':   ('#4f4c4a', 0.8, 0.0, None, 1.0, 'dark carpet bands / tile band (curry-sabo #4a4745; photo 015 lower tiles)'),
    'carpet':       ('#7b7976', 0.95, 0.0, None, 1.0, 'Quad / pit / West Addition carpet tile, mid grey (venue photos curry-sabo #666564 shaded, neu_m041 #998e7c warm); stripes use floor_dark + neu_red'),
    'wood_light':   ('#d6b896', 0.6, 0.0, None, 1.0, 'pale maple of the pit bleachers + TV kiosk console (venue photos curry-sabo #e2cab4, neu_m041 #cfac8a)'),
    'wall_paint':   ('#e6e2da', 0.85, 0.0, None, 1.0, 'off-white walls (photo 011 right, kitchens)'),
    'ceiling':      ('#dcd6cb', 0.9, 0.0, None, 1.0, 'warm white ceiling / soffits (photo 011 top right)'),
    'accent_mint':  ('#9fe3c0', 0.3, 0.0, '#5fbf95', 1.0, 'lit glass-stair tread edges, WA glass stair (photo West_Addition_Curry); replaces the unused brick key'),
    'neu_red':      ('#b5121b', 0.5, 0.0, None, 1.0, 'red column / pier cladding (photo 011, 015); NEU red #c8102e under warm light'),
    'trim_white':   ('#f2f2ef', 0.4, 0.0, None, 1.0, 'white reveal strips on the red cladding (photo 011); white atrium columns + balcony fascias (curry-sabo, neu_m041 #d8d6d2)'),
    'counter_top':  ('#c9c7c2', 0.35, 0.0, None, 1.0, 'light grey stone counter (photo 005)'),
    'steel':        ('#a9adb1', 0.35, 0.8, None, 1.0, 'stainless steel sneeze guards / equipment (photos 002, 016)'),
    'dark_metal':   ('#2d3033', 0.5, 0.5, None, 1.0, 'black frames, railings, bins (exterior dark metal)'),
    'wood':         ('#a77b52', 0.7, 0.0, None, 1.0, 'wood table tops / counter fronts (photo 014 sign stand edge)'),
    'chair':        ('#33363b', 0.6, 0.2, None, 1.0, 'dark seating (photo 015 background)'),
    'glass':        ('#bcd3dc', 0.05, 0.0, None, 0.25, 'interior glazing / sneeze guards'),
    'light':        ('#ffffff', 0.3, 0.0, '#fff1d6', 1.0, 'recessed downlights / cove lights (warm, photo 011)'),
    'sign_bg':      ('#1c1d20', 0.5, 0.0, None, 1.0, 'dark menu-board / sign backing'),
    'sign_text':    ('#ffffff', 0.4, 0.0, '#ffffff', 1.0, 'illuminated white lettering'),
    'accent_green': ('#8dc63f', 0.6, 0.0, None, 1.0, 'compost / Re:Dish bin graphics (photo 015)'),
    'screen':       ('#0e1116', 0.2, 0.0, '#26313d', 1.0, 'wall TVs (pit has 3, venue text)'),
}

def build_materials(bk):
    return {k: bk.mat(f'csc_{k}', h, rough=r, metal=m, emissive=e, alpha=a) for k, (h, r, m, e, a, _) in PALETTE.items()}
