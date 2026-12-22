"""Ell Hall interior palette (owner: materials/lighting/signage specialist).

All zones take their materials from here: M = materials.palette(bk) -> dict name -> bpy material. Keep the total at
<= 20 materials (r3; the runtime merges geometry per material, one draw call each). Names are STABLE (zones use M['name']):
never rename or remove a key, only change values or add keys.

r1 calibration (materials specialist; table with sample boxes in research/interiors/ell-hall/zone-materials.md and
materials-notes.md; script .agent/ell-hall-materials/calib.py). Source photo: NGN 040122_MM_Ell_Hall_Husky_003
(reference only, research/raw/interiors/ell-hall/photos/, 1280x852 copy; boxes are x0,y0,x1,y1 px, inter-quartile mean).
The photo is warm-graded with boosted saturation and cool shadows. Two neutral references bracket the correction: the
grey-veined step marble (raw #af917f -> full gains R 0.880 G 1.032 B 1.127 make it neutral) and the light panels seen
through the door glass (raw #fbf7f2, already ~neutral, turns cyan under the full gains). Used: HALF-strength gains
(R 0.938 G 1.016 B 1.062) + saturation x 0.7 about the luminance = "corrected" below; game value = corrected, nudged
where the game's ambient-only interior lighting needs it (noted per line). Dark stones and the shadowed bronze sit in the
photo's cool-toned shadows and are set from the crops (noted). Emissive hex is used by bkit as a LINEAR colour
(no sRGB decode), so an emissive hex here = sRGB target decoded to linear.
"""

PALETTE = {
    # name            hex        rough metal  emissive    alpha   source (raw -> corrected -> game)
    'floor_marble':  ('#d8b98a', 0.30, 0.0, None,      1.0),   # r3 (lobby specialist): user photos U15/U16/U10 beige limestone tiles (median boxes p15 700,700,1300,800 raw #b4a082, p16 #af9875, p10 #bdac91, warm 3000 K light). Game test (h14, U15 pose): albedo #c2b294 rendered #9c968d (R .80 G .85 B .95 of albedo, cool sky fill) -> albedo set so it renders ~#b4a082; was r1 #bba66c from NGN photo003 (warm-graded, too yellow vs U15)
    'step_marble':   ('#bdb4aa', 0.30, 0.0, None,      1.0),   # photo003 treads 50,395,1240,410 raw #c7aa98 -> #b7aea6, risers 50,420,1240,440 raw #b89d8c -> #a9a099; game = tread +3% (light grey-veined marble)
    'dark_marble':   ('#12191a', 0.15, 0.0, None,      1.0),   # photo003 base band 150,505,480,522 raw #060c18 -> #080c15; plinth face raw #193d62 is the blue entrance reflection on polished stone; crop: black with green veins -> near-black, slight green, polished
    'mahogany':      ('#a65c38', 0.40, 0.0, None,      1.0),   # photo003 piers 350,90,430,300 raw #ce5b29 -> #a8623f and 860,90,940,300 raw #d16d49 -> #af735c (both spot-lit); game = the darker (left) pier
    'mahogany_dark': ('#5e2f20', 0.40, 0.0, None,      1.0),   # photo003 door stile 490,40,505,280 raw #883720 -> #6e3c2d (partly lit); game x0.85
    'brass':         ('#ffbc62', 0.45, 0.2, None,      1.0),   # photo003 kick plate 1120,295,1250,330 raw #bd9245 -> #a99460, rail 352,320,362,480 raw #e0b787 -> #ccbb9d. r2: low metal (0.2) + bright warm base so the kick plates render #9c7538 at h14 (photo view, current fill); metal 0.9 rendered olive #674e1f
    'glass':         ('#1c2428', 0.05, 0.3, None,      0.40),  # photo003 door glazing 40,40,150,140 raw #000000 (clipped black: dark foyer behind); kept dark, alpha 0.40 so the foyer downlights read through
    'bronze':        ('#9a7440', 0.42, 0.35, None,     1.0),   # r3 (lobby specialist, brief 3.4 'warm golden bronze'): user photos U11-U14: body midtone p11 420,700,620,1300 raw #574012, highlight (q.85) #9a7a3c, crown/back golden; r2 #6a4528 metal 0.5 rendered #25150a (too dark brown). Lighter golden base, lower metal so the fill light shows the colour
    'plaster':       ('#e6dfd2', 0.85, 0.0, None,      1.0),   # inferred: no photo of the lobby walls above the panelling (photo003 cuts off at the door heads); light warm plaster
    'ceiling':       ('#efebe3', 0.90, 0.0, None,      1.0),   # inferred (ceilings out of frame); photo003 foyer ceiling through the glass reads light
    'downlight':     ('#fff6e8', 0.30, 0.0, '#ffe2bc', 1.0),   # photo003 light panel through the door glass 690,175,715,200 raw #fbf7f2 (clipped); warm-white 3000-3500 K: emissive linear #ffe2bc = sRGB #fff3e0
    'corridor_floor':('#bfb6a6', 0.40, 0.0, None,      1.0),   # inferred (no corridor photo): light terrazzo/VCT
    'door_wood':     ('#9a6a42', 0.55, 0.0, None,      1.0),   # inferred (classroom/office doors); DethWench light-wood seat arms read #a77e5a under tungsten
    'carpet':        ('#7a3038', 0.95, 0.0, None,      1.0),   # inferred (no foyer photo); seat red in DethWench 430,610,520,650 raw #a62236 -> darker carpet tone; r2: lightened to the lead's #7a3038 (rendered #2a0f12 read as a hole)
    'sign_exit':     ('#0a4a26', 0.50, 0.0, '#046a20', 1.0),   # DethWench (CC BY-SA 3.0) EXIT signs 948,162,960,176 raw #2fbf81, 342,202,354,212 raw #2bdf8c. r2: emissive linear #046a20 renders #40bb74 (h14) / #2ab268 (h22); #08b848 washed out to pale mint
    # ---- r3 keys (lobby specialist; r3-brief.md section 9 list; blue_paint / teal_steel left to the lead / tunnel zone)
    'cherry_slat':   ('#b0592c', 0.50, 0.0, None,      1.0),   # r3: U10 slat column lit faces (p10 60,200,330,250 upper half of the pixels raw #924320; p15 slats #763311 in shade) -> lit cherry, more orange than 'mahogany'
    'red_paint':     ('#b8322a', 0.60, 0.0, None,      1.0),   # r3: U29 red wall panel (saturated red pixels, middle half raw #da4332; U28 #d53c26) -> x0.85 (LED-lit panel reads brighter than the paint); also the lobby office's red chairs (U15 raw #7b2620 in shade)
    'tunnel_carpet': ('#4a433c', 0.95, 0.0, None,      1.0),   # r3: U29 floor centre-bottom (40-60 % x, bottom 15 %) raw #534a42, U28 #48413a -> dark grey plank carpet; also the lobby entrance mats (U15 raw #383d43)
}

# Game-light compensation (r1). The runtime lights interiors only with the sky hemisphere light + sky environment (cool,
# no interior lamps): a neutral marble albedo #bdb4aa renders #6d7376 in the lobby at hours 14 (R .58 G .64 B .69 of
# albedo, shot .agent/ell-hall-materials/lob_d.png). Real lobby light is warm (3000-3500 K downlights). That tint (normalised
# to G: R x0.91, B x1.08) is countered on the base colour of the non-metal, non-emissive materials. Set to (1, 1, 1) once the runtime adds a
# warm interior light (request R1 in research/interiors/ell-hall/materials-notes.md).
LIGHT_COMP = (1.0, 1.0, 1.0)   # r2: OFF -- the lead's warm interior fill in src/world/interiors/ell-hall.js replaces it (review-materials fix 1)

def _comp(h, m, e):
    if m > 0.5 or e: return h
    c = [int(h[i:i + 2], 16) * LIGHT_COMP[j] for j, i in enumerate((1, 3, 5))]
    return '#%02x%02x%02x' % tuple(min(255, round(v)) for v in c)

def palette(bk):
    return {k: bk.mat('ell_' + k, _comp(h, m, e), rough=r, metal=m, emissive=e, alpha=a) for k, (h, r, m, e, a) in PALETTE.items()}
