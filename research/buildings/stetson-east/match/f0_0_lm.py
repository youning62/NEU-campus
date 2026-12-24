# Stetson East W wing Hemenway end (facade 0), Mapillary 2008689136469144 (pano reprojection, hfov 102.4).
OUT = 'research/buildings/stetson-east/match/f0_0-lm.json'
IMAGE = [1280, 720]
GUESS = {'x': -118.6, 'z': -204.49, 'eye': 2.3, 'yaw': 202.9, 'pitch': 11.8, 'hfov': 102.4}
FIXED = {'hfov': 102.4, 'eye': 2.3}
FRAMES = {'E0': ((-105.0, -195.1), (-120.7, -186.6))}   # w0 = Frame(W_NE, W_NW): u from the NE (left) corner
L = 17.85
LM = [
    ('NE corner coping top', 'E0', 0, 16.0, 0.05, 357, 95), ('NW corner coping top', 'E0', L, 16.0, 0.05, 828, 123),
    ('sconce u3.4', 'E0', 3.4, 2.8, 0.1, 437, 447), ('sconce u10.3', 'E0', 10.3, 2.8, 0.1, 637, 450),
    ('sconce u13.7', 'E0', 13.7, 2.8, 0.1, 730, 451),
    ('NE corner low (u only)', 'E0', 0, 1.0, 0, 322, None), ('NW corner low (u only)', 'E0', L, 1.0, 0, 832, None),
    ('strip1 left low (u only)', 'E0', 4.2, 1.0, 0, 460, None), ('strip1 right low (u only)', 'E0', 6.3, 1.0, 0, 520, None),
    ('strip3 left low (u only)', 'E0', 11.0, 1.0, 0, 655, None), ('strip3 right low (u only)', 'E0', 13.1, 1.0, 0, 715, None),
]
