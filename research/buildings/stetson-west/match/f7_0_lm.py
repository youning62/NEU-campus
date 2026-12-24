# Stetson West W (main) face, Mapillary 1686376946328793 (pano reprojection, hfov 102.4). Pixels read on a grid overlay.
OUT = 'research/buildings/stetson-west/match/f7_0-lm.json'
IMAGE = [1280, 720]
GUESS = {'x': -151.32, 'z': -106.26, 'eye': 2.3, 'yaw': 299.1, 'pitch': 13.0, 'hfov': 102.4}
FIXED = {'hfov': 102.4, 'eye': 2.3}
FRAMES = {'W': ((-143.6, -136.1), (-122.4, -96.8))}     # FW = Frame(NW, SW); u from the N (left) corner
ST = 13.1                                               # strip top
LM = [
    ('SW corner coping top', 'W', 44.65, 15.52, 0.06, 1062, 188),
    ('strip12 top-left', 'W', 41.41, ST, 0, 1000, 236), ('strip12 top-right', 'W', 43.81, ST, 0, 1040, 234),
    ('strip11 top-left', 'W', 37.75, ST, 0, 927, 239), ('strip11 top-right', 'W', 40.15, ST, 0, 969, 238),
    ('strip10 top-left', 'W', 34.09, ST, 0, 857, 241), ('strip10 top-right', 'W', 36.49, ST, 0, 900, 240),
    # left half (strips 1-2 hidden behind the street lamp; constant ~70 px spacing -> strip 3 is the first visible)
    ('strip3 top-left', 'W', 8.47, ST, 0, 371, 262), ('strip3 top-right', 'W', 10.87, ST, 0, 415, 262),
    ('strip4 top-left', 'W', 12.13, ST, 0, 442, 261),
    ('strip6 top-left', 'W', 19.45, ST, 0, 580, 253), ('strip6 top-right', 'W', 21.85, ST, 0, 621, 253),
    ('strip7 top-left', 'W', 23.11, ST, 0, 648, 250), ('strip7 top-right', 'W', 25.51, ST, 0, 692, 250),
    ('strip8 top-left', 'W', 26.77, ST, 0, 719, 246), ('strip8 top-right', 'W', 29.17, ST, 0, 761, 246),
    ('strip9 top-left', 'W', 30.43, ST, 0, 788, 243), ('strip9 top-right', 'W', 32.83, ST, 0, 834, 243),
]
PROJECT = [(f'strip{k + 1} left top', 'W', 1.15 + 3.66 * k, ST, 0) for k in range(12)] + [('NW corner coping', 'W', 0, 15.52, 0.06)]
