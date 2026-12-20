"""Marino Center interior palette (OWNED BY THE MARINO LEAD). Zones use M['<key>']; never create materials in a zone
(budget <= 20 materials for the whole GLB: these 20 keys ARE the budget). Ask the lead for a change.
Colours sampled from the YouVisit panoramas px1 (track), px2 (atrium), px4 (weight room) (512 px, reference only,
research/raw/interiors/marino-center/yv360/) and NEU News marino_1400 (Modoono 2025), corrected for shade/white balance.
"""

PALETTE = {
    # key: (hex, rough, metal, emissive, alpha, evidence)
    'ashlar':        ('#c2b9a8', 0.85, 0.0, None, 1.0, 'buff ashlar block walls of the atrium + stair (px2 #9b9a99 in shade; exterior stone #d6c8ad)'),
    'wall_white':    ('#e8e7e2', 0.85, 0.0, None, 1.0, 'white painted walls, column casings, slab fascias (px2, marino_1400)'),
    'cmu_white':     ('#d9dcdc', 0.9, 0.0, None, 1.0, 'painted CMU walls of the gym / track (px1 #adb5c0 cool)'),
    'soffit':        ('#5a5550', 0.9, 0.0, None, 1.0, 'dark taupe atrium ceilings / soffits (px2 #56514e)'),
    'ceiling_white': ('#ece7de', 0.9, 0.0, None, 1.0, 'white vault bays of the weight room, lobby ceilings (px4 #eae3d8)'),
    'floor_grey':    ('#6e6a6c', 0.8, 0.0, None, 1.0, 'grey speckled stair treads / bridge floor (px2 #6d696f, #817c82)'),
    'rubber_dark':   ('#3c3b3a', 0.95, 0.0, None, 1.0, 'dark rubber fitness floor (marino_1400, px4 #565145 lit)'),
    'rubber_red':    ('#a3302a', 0.9, 0.0, None, 1.0, 'red rubber floor bands of the weight room (px4) + red floor accents (Puntieri photo)'),
    'carpet':        ('#2a2420', 0.95, 0.0, None, 1.0, 'atrium F1 dark carpet (px2 #282119) with gold round motifs (use wood_light discs)'),
    'track':         ('#8a3e2a', 0.85, 0.0, None, 1.0, 'red-brown running track (px1 #663020 shade / #ab7460 lit)'),
    'court_wood':    ('#c39457', 0.5, 0.0, None, 1.0, 'maple court floor (px1 #bb8c51)'),
    'court_red':     ('#8c3a30', 0.6, 0.0, None, 1.0, 'painted court key / centre logo (px1 #784237)'),
    'wood_light':    ('#cfa96f', 0.55, 0.0, None, 1.0, 'wood handrails (px2, px1, marino_1400), lifting platforms, carpet motifs'),
    'steel_dark':    ('#2f3338', 0.5, 0.6, None, 1.0, 'dark steel stair stringers, posts, cable infill, mullions, racks (px2 #32353c)'),
    'steel_light':   ('#b9bcbd', 0.4, 0.7, None, 1.0, 'light steel roof trusses + deck (px1), chrome machine parts'),
    'glass':         ('#bcd3dc', 0.05, 0.0, None, 0.22, 'curtain wall / slot glazing inner skins, glazed doors'),
    'net':           ('#e2e0da', 0.9, 0.0, None, 0.55, 'translucent court divider curtains (px1)'),
    'machine_black': ('#1c1d20', 0.6, 0.2, None, 1.0, 'cardio / strength machines, benches, bumper plates'),
    'banner_red':    ('#c8102e', 0.8, 0.0, None, 1.0, 'NEU red banners (px2 vertical banner), red racks (marino_1400), equipment accents'),
    'light':         ('#ffffff', 0.3, 0.0, '#fff6e6', 1.0, 'downlights, linear fixtures, high-bay lamps, exit signs'),
}


def build_materials(bk):
    return {k: bk.mat(f'marino_{k}', h, rough=r, metal=m, emissive=e, alpha=a) for k, (h, r, m, e, a, _) in PALETTE.items()}
