# Mapillary 320000429522241 (2017-10-03, 2048x1152) UNDISTORTED with its camera_parameters (undistort.py ->
# refs/f1_1_undist.jpg, pinhole hfov 93.13). Rolled camera -> pose_roll.py. Holmes entrance + Meserve W face.
F = {'M': ((-143.6, 221.4), (-145.7, 258.8)), 'H': ((-142.4, 202.0), (-143.6, 221.4))}
IMAGE = [2048, 1152]
FIXED = {'hfov': 93.13, 'eye': 1.6}
FREE = ['cy']
GUESS = {'x': -149.2, 'z': 211.5, 'eye': 1.7, 'yaw': 181, 'pitch': 10, 'hfov': 93.13, 'roll': 0}
LM = [
 ('Meserve SW corner, coping', 'M', 37.46, 16.5, 995, 500),
 ('Meserve bay 1 basement crown', 'M', 2.45, 1.50, 545, 752),
 ('Meserve bay 1 F1 crown', 'M', 2.45, 5.28, 585, 465),
 ('Meserve bay 2 basement crown', 'M', 4.97, 1.50, 652, 762),
 ('Meserve bay 2 F1 crown', 'M', 4.97, 5.28, 680, 530),
 ('Meserve bay 2 F2 crown', 'M', 4.97, 9.01, 725, 310),
 ('Holmes frieze letters centre', 'H', 17.32, 4.0, 180, 210),
]
