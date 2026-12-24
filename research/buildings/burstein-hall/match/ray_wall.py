"""ray-wall intersection: python3 ray.py cam_x cam_z eye yaw pitch hfov W H ax az bx bz px1[,py1] px2 ...
prints u (m from a along a->b) and height y for each pixel on the vertical wall plane through a-b"""
import sys, math
import numpy as np
a = sys.argv[1:]
cx, cz, eye, yaw, pitch, hfov, W, H, ax, az, bx, bz = map(float, a[:12])
f = (W / 2) / math.tan(math.radians(hfov) / 2)
yr, pr = math.radians(yaw), math.radians(pitch)
fwd = np.array([-math.sin(yr) * math.cos(pr), math.sin(pr), -math.cos(yr) * math.cos(pr)])
right = np.array([math.cos(yr), 0.0, -math.sin(yr)])
up = np.cross(right, fwd)
A = np.array([ax, 0, az]); B = np.array([bx, 0, bz]); t = (B - A) / np.linalg.norm(B - A)
n = np.array([-t[2], 0, t[0]])
C = np.array([cx, eye, cz])
for p in a[12:]:
    s = p.split(','); u = float(s[0]); v = float(s[1]) if len(s) > 1 else H / 2
    d = fwd * f + right * (u - W / 2) - up * (v - H / 2)
    k = ((A - C) @ n) / (d @ n)
    P = C + k * d
    print(p, 'u %.2f  y %.2f  dist %.1f' % ((P - A) @ t, P[1], k * np.linalg.norm(d)))
