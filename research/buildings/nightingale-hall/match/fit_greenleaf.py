"""Fit the Greenleaf pavilion layout to f8_3 (2017, 2048x1536, hfov 69.3) jointly with the camera:
quoin centres q1, q2, q3 (m from the NE corner) and the wide window width ww (centred between the corner quoin edge
0.45 and q1 - 0.35). Observations are pixel positions read off a gridded copy of the photo.
usage: python3 -I fit_greenleaf.py"""
import math, os, sys
import numpy as np
from scipy.optimize import least_squares
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '../../../../.claude/skills/site-photo-match/scripts'))
from pose_fit import project
NE = (-72.0, 158.9); T = (-0.9455, 0.3258)
G = lambda d: (NE[0] + T[0] * d, NE[1] + T[1] * d)
# (what, y, u, v)
OBS = [('corner', 2.0, 230, 1095), ('wjL', 2.05, 265, 1105), ('wjR', 2.05, 470, 1100), ('q1', 2.0, 585, 1097),
       ('q2', 2.0, 1075, 1100), ('q3', 2.0, 1255, 1100), ('wjL', 5.9, 305, 595), ('wjR', 5.9, 490, 590)]
def dist(what, L):
    q1, q2, q3, ww = L
    c = (0.45 + q1 - 0.35) / 2
    return {'corner': 0.0, 'wjL': c - ww / 2, 'wjR': c + ww / 2, 'q1': q1, 'q2': q2, 'q3': q3}[what]
def res(v):
    x, z, eye, yaw, pitch = v[:5]; L = v[5:]
    r = []
    for what, y, u, vv in OBS:
        X, Z = G(dist(what, L))
        pu, pv, ok = project([x, z, eye, yaw, pitch, 69.3], 2048, 1536, X, y, Z)
        r += [pu - u, pv - vv] if ok else [999, 999]
    return r
s = least_squares(res, [-70.6, 145.4, 1.6, 159.5, 12, 4.8, 10.7, 14.0, 2.8],
                  bounds=([-80, 135, 1.0, 120, -10, 3, 7, 11, 1.4], [-60, 155, 2.5, 200, 30, 7, 13, 17, 3.2]))
rms = math.sqrt(np.mean(np.square(s.fun)))
print('rms %.1f px (%.2f %%)' % (rms, rms / 20.48))
print('pose x z eye yaw pitch', [round(a, 2) for a in s.x[:5]])
print('q1 q2 q3 ww', [round(a, 2) for a in s.x[5:]])
for (what, y, u, v), i in zip(OBS, range(0, 99, 2)):
    print(f'  {what:6s} y{y}: du {s.fun[i]:+.0f} dv {s.fun[i+1]:+.0f}')
