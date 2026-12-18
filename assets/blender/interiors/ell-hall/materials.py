"""Ell Hall interior palette (owner: materials/lighting/signage specialist).

All zones take their materials from here: M = materials.palette(bk) -> dict name -> bpy material. Keep the total at
<= 16 materials (the runtime merges geometry per material, one draw call each).
Colours sampled from NGN photo 040122_MM_Ell_Hall_Husky_003 (reference only, research/raw/interiors/ell-hall/photos/),
corrected for that photo's strong warm grade (steps that read #bb9b84 are a light grey-beige marble in person).
r0 values by the lead -- the specialist re-samples and documents each hex in research/interiors/ell-hall/zone-materials.md.
"""

PALETTE = {
    # name            hex        rough metal  emissive    alpha   source
    'floor_marble':  ('#d8c49c', 0.25, 0.0, None,      1.0),   # photo003 floor (#cb9d3b..#ebbc61 warm-graded), large rectangular beige marble tiles
    'step_marble':   ('#c9bdb0', 0.35, 0.0, None,      1.0),   # photo003 treads/risers (#bb9b84 graded)
    'dark_marble':   ('#151b1e', 0.20, 0.0, None,      1.0),   # photo003 base band under the steps, statue plinth (#0c1018, green-black veined)
    'mahogany':      ('#8e3f26', 0.45, 0.0, None,      1.0),   # photo003 piers/panelling (#c5582e lit), = exterior rust #8c4a2c
    'mahogany_dark': ('#4e1a10', 0.45, 0.0, None,      1.0),   # photo003 door stiles (#5e160a)
    'brass':         ('#c8a159', 0.25, 0.9, None,      1.0),   # photo003 kick plates, pulls, rails (#dbb88b rail highlight)
    'glass':         ('#1f272c', 0.05, 0.3, None,      0.45),  # photo003 door glazing (#232d34)
    'bronze':        ('#4a3524', 0.40, 0.8, None,      1.0),   # King Husky (#332318, nose polished)
    'plaster':       ('#e6dfd2', 0.85, 0.0, None,      1.0),   # walls above panelling (inferred: light plaster, ext lobby #e6e0d2)
    'ceiling':       ('#efebe3', 0.90, 0.0, None,      1.0),   # ceilings (inferred)
    'downlight':     ('#fff4de', 0.30, 0.0, '#fff1d6', 1.0),   # recessed downlights / light panels (photo003 through the doors)
    'corridor_floor':('#bfb6a6', 0.40, 0.0, None,      1.0),   # corridor terrazzo/VCT (inferred, to verify)
    'door_wood':     ('#9a6a42', 0.55, 0.0, None,      1.0),   # classroom/office doors (inferred)
    'carpet':        ('#5a2228', 0.95, 0.0, None,      1.0),   # Blackman foyer carpet (inferred; auditorium seats are red, Commons DethWench photo)
    'sign_red':      ('#c8102e', 0.50, 0.0, '#ff2a2a', 1.0),   # EXIT signs (Commons DethWench photo shows green EXIT signs inside the hall -> specialist to verify)
}

def palette(bk):
    return {k: bk.mat('ell_' + k, h, rough=r, metal=m, emissive=e, alpha=a) for k, (h, r, m, e, a) in PALETTE.items()}
