# Speare Hall W wing S end (facade 1, Huntington side), Mapillary 1463261602569611 (pano reprojection, hfov 102.4).
OUT = 'research/buildings/speare-hall/match/f1_0-lm.json'
IMAGE = [1280, 720]
GUESS = {'x': -32.6, 'z': -47.52, 'eye': 2.45, 'yaw': 34.0, 'pitch': 9.2, 'hfov': 102.4}
FIXED = {'hfov': 102.4, 'eye': 2.45}           # pano rig ~2.3 m over the 0.15 m sidewalk
FRAMES = {'S1': ((-51.2, -59.0), (-35.3, -67.6))}   # wSE -> wSE2, u from the W (left) corner
L = 18.08; ST = 14.0; H = 16.04
c = [L / 2 - 3.42, L / 2, L / 2 + 3.42]; hw = 2.23 / 2
LM = [
    ('W corner coping top', 'S1', 0, H, 0.05, 432, 161), ('E corner coping top', 'S1', L, H, 0.05, 834, 134),
    ('strip1 top-left', 'S1', c[0] - hw, ST, 0, 529, 207), ('strip1 top-right', 'S1', c[0] + hw, ST, 0, 576, 206),
    ('strip2 top-left', 'S1', c[1] - hw, ST, 0, 604, 202), ('strip2 top-right', 'S1', c[1] + hw, ST, 0, 652, 201),
    ('strip3 top-left', 'S1', c[2] - hw, ST, 0, 680, 197), ('strip3 top-right', 'S1', c[2] + hw, ST, 0, 730, 196),
    ('W corner at grade (u only)', 'S1', 0, 0.2, 0, 418, None), ('E corner at grade (u only)', 'S1', L, 0.2, 0, 866, None),
]
