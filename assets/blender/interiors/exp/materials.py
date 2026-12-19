"""EXP interior palette (OWNED BY THE EXP LEAD). Zones use M['<key>']; never create materials in a zone
(budget <= 20 materials for the whole GLB: 20 keys are defined, the budget is full). Ask the lead for a change.

Colours sampled from NEU News / PREF photos (REFERENCE ONLY, research/raw/interiors/exp/img/), corrected for the warm
white balance of the indoor shots (the sampled value is in the evidence column).
"""

PALETTE = {
    # key: (hex, rough, metal, emissive, alpha, evidence)
    'terrazzo':      ('#ebe8e2', 0.25, 0.0, None, 1.0, 'white terrazzo floor of the Ideation/cafe level (x760 #f6ede2 warm); lobby assumed the same'),
    'terrazzo_band': ('#b3b1aa', 0.3, 0.0, None, 1.0, 'grey curved terrazzo bands / dark terrazzo field (x760 #b6ae9b)'),
    'concrete':      ('#8f8b84', 0.45, 0.0, None, 1.0, 'polished concrete: robotics bay + makerspace (042 #796d54 warm, 003 under paper)'),
    'wall_white':    ('#ecebe7', 0.85, 0.0, None, 1.0, 'white gypsum walls / spiral-stair core walls (stock, x760)'),
    'wall_dark':     ('#45474a', 0.8, 0.0, None, 1.0, 'charcoal walls of the robotics bay + corridor accent walls (003 #464440, 040)'),
    'ceiling_dark':  ('#24262a', 0.9, 0.0, None, 1.0, 'exposed black-painted deck + ducts (003 #2b271e, 042, 040)'),
    'ceiling_white': ('#e6e5e1', 0.9, 0.0, None, 1.0, 'white gypsum soffits / slab edges / bulkheads (x760, stock)'),
    'slat_gold':     ('#b99545', 0.6, 0.1, None, 1.0, 'gold/brass linear slat ceiling of the Ideation level (x760 #c09c42 / #a3945f)'),
    'concrete_col':  ('#b8b2a5', 0.7, 0.0, None, 1.0, 'round board-formed concrete columns (x760 #c1ac7d warm)'),
    'stair_white':   ('#f3f2ef', 0.35, 0.0, None, 1.0, 'white sculptural spiral stair + solid balustrades (stock, 008, Class_009)'),
    'steel':         ('#b4b8bb', 0.3, 0.85, None, 1.0, 'stainless handrails, mesh guards, elevator doors (stock, x760)'),
    'dark_metal':    ('#2b2e31', 0.5, 0.5, None, 1.0, 'curtain-wall mullions, door frames (003 mullions dark grey)'),
    'glass':         ('#bcd3dc', 0.05, 0.0, None, 0.22, 'interior glazing, glass guards, partitions'),
    'crane_yellow':  ('#f0b400', 0.45, 0.2, None, 1.0, 'Konecranes 12-ton bridge crane (003/004 #cb9103 in shade)'),
    'fabric_blue':   ('#163e66', 0.9, 0.0, None, 1.0, 'navy-blue sofas / booths (x760 #062d46, stock chairs #405e7a)'),
    'fabric_light':  ('#2f7fb0', 0.9, 0.0, None, 1.0, 'light-blue poufs + mesh-backed sofas (x760 #1f76a1)'),
    'accent_yellow': ('#f2d313', 0.5, 0.0, None, 1.0, 'yellow side tables / stools (stock #f6db0a), garage-door safety trim'),
    'wood':          ('#b48a5c', 0.6, 0.0, None, 1.0, 'round table tops, cafe counter front (x760 table edge)'),
    'light':         ('#ffffff', 0.3, 0.0, '#fff6e6', 1.0, 'linear LED strips, downlights, globe pendants, illuminated sign letters'),
    'sign_dark':     ('#151719', 0.4, 0.2, None, 1.0, 'dark metal sign panels / "EXP" letters (Class_003), wall TVs'),
}


def build_materials(bk):
    return {k: bk.mat(f'exp_{k}', h, rough=r, metal=m, emissive=e, alpha=a) for k, (h, r, m, e, a, _) in PALETTE.items()}
