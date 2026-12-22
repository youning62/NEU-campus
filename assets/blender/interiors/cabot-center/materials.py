"""Cabot Center interior palette (OWNED BY THE CABOT LEAD). Zones use M['<key>']; never create materials in a zone
(budget <= 20 materials for the whole GLB: these 20 keys ARE the budget). Ask the lead for a change in <zone>-notes.md.
Colours: sampled (PIL box average) from the reference photos in brief.md §3 (research/raw/interiors/cabot-center/photos/,
reference only), then corrected by eye for shade / white balance. `r1` = first estimate, to be re-checked in the compares.
"""

PALETTE = {
    # key: (hex, rough, metal, emissive, alpha, evidence)
    'track':        ('#8c3f2c', 0.85, 0.0, None, 1.0, 'red-brown rubber track (CabotTrack 2026: #572b1e in shade, lit lanes brighter) r1'),
    'track_line':   ('#e8e4dc', 0.8, 0.0, None, 1.0, 'white lane lines / marks on the track (CabotTrack 2026)'),
    'turf':         ('#5f7a3c', 0.95, 0.0, None, 1.0, 'green artificial turf infield (CabotTrack 2026: #74724f washed out by the window light) r1'),
    'floor_sport':  ('#5a5d63', 0.85, 0.0, None, 1.0, 'grey sport floor seen in 2022 when the track/turf were covered (NGN 041122_Testing_07/08: #51545b..#5c5e65); use for hallway rubber'),
    'wall_cream':   ('#cdbb9c', 0.9, 0.0, None, 1.0, 'tall painted block wall on the Cage SE side (NGN Testing_07 upper #a69275 in shade)'),
    'wall_dark':    ('#3a3536', 0.9, 0.0, None, 1.0, 'dark grey/black lower wall + wall pads along the Cage SE side (CabotTrack 2026 right: #2d2828)'),
    'wall_white':   ('#e6e4df', 0.85, 0.0, None, 1.0, 'white painted walls / ceilings in the lobby, office, hallway (r1 estimate: no interior lobby photo yet)'),
    'brick_buff':   ('#c9c4b6', 0.9, 0.0, None, 1.0, 'inside face of the buff brick base under the glazing (exterior BRICK #ddd7c9, interior in shade)'),
    'granite':      ('#a9adb0', 0.7, 0.0, None, 1.0, 'grey granite cladding / entrance steps material (huntnews Cabot.jpeg #99a3ae)'),
    'steel_white':  ('#d6d6d8', 0.5, 0.4, None, 1.0, 'white-painted lattice columns, roof trusses, purlins (CabotTrack 2026 column #cfced1, Testing_08)'),
    'deck':         ('#8a8478', 0.8, 0.3, None, 1.0, 'roof deck underside between the trusses (CabotTrack 2026 #655746 in shade)'),
    'steel_dark':   ('#2f3236', 0.5, 0.6, None, 1.0, 'dark steel: mullions (kit.glazing), door frames, rails, batting-cage frames'),
    'bronze':       ('#7d6c58', 0.5, 0.5, None, 1.0, 'bronze curtain-wall frames seen from inside (= exterior BRONZE)'),
    'glass':        ('#bcd3dc', 0.05, 0.0, None, 0.22, 'inner skin of the hall curtain wall, glazed entrance doors'),
    'net':          ('#202224', 0.9, 0.0, None, 0.45, 'black nylon netting: batting cages, hanging divider nets, window nets (CabotTrack 2026)'),
    'pad_red':      ('#b3202c', 0.8, 0.0, None, 1.0, 'NEU red: wall pads, banners, red accents (CabotTrack 2026, Solomon refs)'),
    'door_grey':    ('#8e949a', 0.6, 0.3, None, 1.0, 'grey steel door pairs in the hall NE wall (sv_2024-09_X1Jb_h230) + inner doors'),
    'wood':         ('#c39457', 0.5, 0.0, None, 1.0, 'front-desk top / wood trim (shared with a later Solomon Court maple floor)'),
    'black':        ('#18191b', 0.6, 0.1, None, 1.0, 'equipment: pitching machines, L-screens bases, scoreboards, signs backgrounds'),
    'light':        ('#ffffff', 0.3, 0.0, '#fff6e6', 1.0, 'high-bay lamps, linear fixtures, exit signs (emissive)'),
}


def build_materials(bk):
    return {k: bk.mat(f'cabot_{k}', h, rough=r, metal=m, emissive=e, alpha=a) for k, (h, r, m, e, a, _) in PALETTE.items()}
