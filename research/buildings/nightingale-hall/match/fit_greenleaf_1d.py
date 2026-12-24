"""Greenleaf pavilion layout from f8_2 (2017, oblique but nearly level): a 1-D projective map u = (a d + b)/(c d + 1)
along the F1 window line plus the layout (quoin centres q1 q2 q3, wide window ww; 1.7 m windows centred in their
bays as in facades.py). Pixel columns in the 1400-px-wide copy. usage: python3 -I fit_greenleaf_1d.py"""
import numpy as np
from scipy.optimize import least_squares
OBS = {'wL': 80, 'wR': 290, 'q1': 398, 'b1L': 465, 'b1R': 605, 'b2L': 680, 'b2R': 775, 'q2': 825, 'cL': 870, 'cR': 935, 'q3': 965}
def d_of(L):
    q1, q2, q3, ww = L
    c = (0.45 + q1 - 0.35) / 2; b0, b1 = q1 + 0.35, q2 - 0.35; h = (b1 - b0) / 2; cc = (q2 + 0.35 + q3 - 0.35) / 2
    return {'wL': c - ww / 2, 'wR': c + ww / 2, 'q1': q1, 'b1L': b0 + h / 2 - 0.85, 'b1R': b0 + h / 2 + 0.85,
            'b2L': b0 + 1.5 * h - 0.85, 'b2R': b0 + 1.5 * h + 0.85, 'q2': q2, 'cL': cc - 0.85, 'cR': cc + 0.85, 'q3': q3}
def res(v):
    a, b, c = v[:3]; D = d_of(v[3:])
    return [(a * D[k] + b) / (c * D[k] + 1) - u for k, u in OBS.items()]
s = least_squares(res, [100, 0, 0.0, 4.8, 10.7, 14.0, 2.8], bounds=([1, -500, -0.07, 2.5, 6, 9, 1.4], [500, 500, 0.2, 7, 14, 18, 3.4]))
print('rms px', round(float(np.sqrt(np.mean(np.square(s.fun)))), 1), 'of 1400')
print('q1 q2 q3 ww', [round(x, 2) for x in s.x[3:]], ' map', [round(x, 4) for x in s.x[:3]])
for (k, u), r in zip(OBS.items(), s.fun): print(f'  {k:4s} {u:4d} {r:+.1f}')
