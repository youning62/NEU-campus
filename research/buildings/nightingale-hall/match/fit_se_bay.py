"""Fit the SE corner (awning) bay of the Forsyth arc to f4_0: corner pier p and window width ww (narrow bay = 2p + ww,
the other 12 bays share the rest). For each (p, ww) solve the f4_0 camera with pose_fit's projection and keep the
lowest rms. usage: python3 -I fit_se_bay.py"""
import json, math, sys, os
import numpy as np
from scipy.optimize import least_squares
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '../../../../.claude/skills/site-photo-match/scripts')); sys.path.insert(0, HERE)
from pose_fit import project
import lm
obs = {  # (bay, side, y): (u, v)   side 'S' = larger s
    (12, 'S', 5.9): (575, 320), (12, 'N', 5.9): (690, 318), (12, 'S', 9.4): (582, 143), (12, 'N', 9.4): (668, 143),
    (11, 'S', 9.4): (727, 143), (11, 'N', 9.4): (835, 141), (10, 'S', 9.4): (872, 145), (10, 'N', 9.4): (990, 145),
    ('C', 9.4): (497, None), ('C', 5.9): (475, None)}
def pts(p, ww):
    nar = 2 * p + ww; bw = (lm.L[-1] - 8.45 - nar) / 12
    out = []
    for k, uv in obs.items():
        if k[0] == 'C':
            q = lm.at(lm.L[-1]); out.append((q[0], k[1], q[1], uv)); continue
        b, side, y = k
        if b == 12:
            s = lm.L[-1] - p if side == 'S' else lm.L[-1] - p - ww
        else:
            s0 = 8.45 + b * bw; c = s0 + bw / 2; s = c + 1.1 if side == 'S' else c - 1.1
        q = lm.at(s); out.append((q[0], y, q[1], uv))
    return out
best = None
for p in np.arange(0.5, 2.0, 0.1):
    for ww in np.arange(1.2, 2.8, 0.1):
        P = pts(p, ww)
        def res(v):
            x, z, yaw, pitch = v; r = []
            for X, Y, Z, (u, vv) in P:
                pu, pv, ok = project([x, z, 2.3, yaw, pitch, 102.08], 1280, 720, X, Y, Z)
                if not ok: r += [500, 500 if vv is not None else 0][: (2 if vv is not None else 1)]; continue
                r.append(pu - u)
                if vv is not None: r.append(pv - vv)
            return r
        s = least_squares(res, [-53, 211.6, 86, 18])
        rms = math.sqrt(np.mean(np.square(s.fun)))
        if best is None or rms < best[0]:
            best = (rms, round(p, 2), round(ww, 2), [round(v, 2) for v in s.x])
print('best rms %.1f px (%.2f %%) corner pier %.2f window %.2f pose x,z,yaw,pitch %s' % (best[0], best[0] / 12.8, best[1], best[2], best[3]))
