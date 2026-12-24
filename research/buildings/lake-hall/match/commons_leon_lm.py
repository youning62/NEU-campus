# Commons "Leon Street in Boston, March 2020.jpg" (Edward Orde, CC BY-SA 4.0), 1920x2880 thumb, perspective-corrected
# (verticals vertical) -> shift-lens solver research/buildings/snell-library/match/pose_shift.py.
F = {'M': ((-143.6, 221.4), (-145.7, 258.8)), 'LW': ((-139.60, 154.14), (-142.4, 202.0))}
IMAGE = [1920, 2880]
FIXED = {}
GUESS = {'x': -152, 'z': 290, 'eye': 1.7, 'yaw': 350, 'hfov': 30, 'cy': 1600}
LM = [
 ('Meserve SW corner, foot', 'M', 37.46, 0.0, 1810, 2280),
 ('Meserve NW end of coping (Holmes junction)', 'M', 0.0, 16.5, 964, 730),
 ('Meserve bay 14 basement crown', 'M', 35.21, 1.50, 1736, 2060),
 ('Meserve bay 14 F1 crown', 'M', 35.21, 5.28, 1740, 1490),
 ('Meserve bay 14 F2 crown', 'M', 35.21, 9.01, 1746, 910),
 ('Meserve bay 14 F3 crown', 'M', 35.21, 12.74, 1750, 310),
 ('Lake NW chamfer, west edge, coping', 'LW', 0.0, 20.9, 524, 1040),
 ('Lake NW chamfer, west edge, foot', 'LW', 0.0, 0.0, 524, 2010),
]
