"""Landmark helper for pose_fit.py: projects IV corner points (ivdata.py) into a reference image at a guessed pose and
draws them with labels + a 50 px grid, so the true pixel positions can be read off next to the guesses.
usage: python3 -I lm_helper.py <ref.jpg> x,z,eye,yaw,pitch[,hfov] <out.jpg> [blocks...]"""
import sys, os, math, json
import cv2, numpy as np
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.dirname(HERE))
from ivdata import POLY, H, BASE
sys.path.insert(0, os.path.join(HERE, '..', '..', '..', '..', '.claude', 'skills', 'site-photo-match', 'scripts'))
from pose_fit import project

def points(blocks=None):
    out = {}
    for k, p in POLY.items():
        if blocks and k not in blocks: continue
        for i, (x, z) in enumerate(p):
            for y in sorted({BASE.get(k, 0), 5.5, H[k]}):
                out[f'{k}{i}@{y:g}'] = (x, y, z)
    return out

if __name__ == '__main__':
    ref, pose, outp = sys.argv[1], [float(v) for v in sys.argv[2].split(',')], sys.argv[3]
    if len(pose) == 5: pose.append(102.3)
    im = cv2.imread(ref); Hh, W = im.shape[:2]
    for x in range(0, W, 50): cv2.line(im, (x, 0), (x, Hh), (255, 255, 0) if x % 100 == 0 else (120, 120, 0), 1)
    for y in range(0, Hh, 50): cv2.line(im, (0, y), (W, y), (255, 255, 0) if y % 100 == 0 else (120, 120, 0), 1)
    for x in range(0, W, 100): cv2.putText(im, str(x), (x + 2, 12), 0, 0.35, (255, 255, 0), 1)
    for y in range(0, Hh, 100): cv2.putText(im, str(y), (2, y + 12), 0, 0.35, (255, 255, 0), 1)
    for n, (x, y, z) in points(sys.argv[4:] or None).items():
        u, v, ok = project(pose, W, Hh, x, y, z)
        if ok and -50 < u < W + 50 and -50 < v < Hh + 50:
            cv2.circle(im, (int(u), int(v)), 3, (0, 0, 255), -1)
            cv2.putText(im, n, (int(u) + 4, int(v) - 3), 0, 0.33, (0, 0, 255), 1)
    cv2.imwrite(outp, im)
