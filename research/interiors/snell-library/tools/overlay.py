"""Overlay an official plan (warped with georef's affine) on a top-down game shot.
usage: python3 -I overlay.py <floor> <shot.png> <out.png> <cx> <cz> <camH> <floorY> <vfovDeg>
Shot must be taken with yaw 0, pitch -89.9 at (cx, camH, cz). The plan image itself is reference-only: keep outputs in research/raw/."""
import sys, os, math, numpy as np
from PIL import Image
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '../../../../assets/blender/interiors/snell-library'))
import georef as G
fl, shot, out = sys.argv[1:4]; cx, cz, camH, fy, fov = map(float, sys.argv[4:9])
S = Image.open(shot).convert('RGB'); W, H = S.size
s = math.tan(math.radians(fov / 2)) * (camH - fy) / (H / 2)     # metres per screen px
M = G.AFF[fl]                                                   # world = [px,py,1] @ M
# screen = A @ [px,py,1]
A = np.array([[M[0, 0] / s, M[1, 0] / s, (M[2, 0] - cx) / s + W / 2],
              [M[0, 1] / s, M[1, 1] / s, (M[2, 1] - cz) / s + H / 2], [0, 0, 1]])
Ai = np.linalg.inv(A)
P = Image.open(os.path.join(G.ROOT, G.PLAN['floors'][fl]['image'])).convert('RGB')
warp = P.transform((W, H), Image.AFFINE, tuple(Ai[:2].flatten()), resample=Image.BILINEAR, fillcolor=(255, 255, 255))
a = np.asarray(warp).astype(float); b = np.asarray(S).astype(float)
dark = (a.mean(axis=2) < 150)[..., None]           # plan lines in red, plan fills faint
o = np.where(dark, [230, 20, 40], b * 0.75 + a * 0.25)
Image.fromarray(o.astype(np.uint8)).save(out); print(out)
