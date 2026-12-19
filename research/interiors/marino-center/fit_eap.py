"""Fit the OFFICIAL Marino floor diagrams (University Recreation "Emergency Action Plan", Oct 2024,
recreation.northeastern.edu/files/2024/10/Marino-EAP.pdf p.10, images p10_img8/6/7 = floors 1/2/3; raw only, never commit)
to the exterior footprint (plan frame of georef.py).

The diagrams are SCHEMATIC (hand-drawn, not to scale: e.g. the entrance gap is drawn 3x too wide, the F2 corridor 2x).
A single affine cannot fit them (global affine RMS reported below). We therefore use a piecewise-affine warp
(Delaunay triangulation of exterior control points: building corners, curve ends, slot step, gym corners), exact at the
control points; positions between control points are accurate only to a few metres and are cross-checked with the
panoramas (brief.md §2).
python3 -I research/interiors/marino-center/fit_eap.py   -> prints fits + warped images .agent/marino-center-lead/eap_f{1,2,3}.png
Usage from plan.py: import fit_eap; fit_eap.to_plan('f2', x, y) -> (u, v)
"""
import math, pathlib, sys
import numpy as np
ROOT = pathlib.Path(__file__).resolve().parents[3]
sys.path.insert(0, str(ROOT / 'assets/blender/interiors/marino-center'))
import georef as G
from scipy.spatial import Delaunay

RAW = ROOT / 'research/raw/interiors/marino-center/rec/eap24'
IMG = {'f1': 'p10_img8.png', 'f2': 'p10_img6.png', 'f3': 'p10_img7.png'}
# exterior inner-face control points (plan u, v) -- all 0.35 m inside the footprint lines
E0, E3, E4 = (42.2, 0.35), (41.6, 60.6), (-10.9, 59.0)
E6, E7, E8, A0 = (-10.05, 29.45), (-13.6, 29.0), (-20.6, 12.0), (0.0, 0.35)
GSW, GNW = (5.35, 6.95), (5.35, 59.4)          # gym inner corners (exterior vault walls u 5, v 6.6)
CTRL = {   # floor: [((x_px, y_px), (u, v)), ...]
    'f1': [((43, 550), E0), ((825, 550), E3), ((825, 105), E4), ((425, 105), E6), ((440, 67), E7), ((185, 66), E8),
           ((43, 222), (4.6, 0.35)), ((43, 300), (8.3, 0.35))],
    'f2': [((3, 550), E0), ((785, 550), E3), ((785, 107), E4), ((440, 69), E7), ((150, 67), E8), ((3, 210), A0),
           ((155, 281), GSW), ((785, 281), GNW)],
    'f3': [((25, 645), E0), ((805, 645), E3), ((805, 200), E4), ((440, 161), E7), ((180, 160), E8), ((25, 310), A0),
           ((178, 372), GSW), ((805, 372), GNW)],
}


class Warp:
    def __init__(self, ctrl):
        self.px = np.array([c[0] for c in ctrl], float); self.uv = np.array([c[1] for c in ctrl], float)
        self.tri_px = Delaunay(self.px); self.tri_uv = Delaunay(self.uv)

    @staticmethod
    def _apply(tri, src, dst, pts):
        pts = np.atleast_2d(np.asarray(pts, float))
        s = tri.find_simplex(pts)
        out = np.full((len(pts), 2), np.nan)
        for k, (p, si) in enumerate(zip(pts, s)):
            if si < 0:   # outside the hull: use the nearest simplex (extrapolate)
                si = int(np.argmin([np.linalg.norm(src[t].mean(0) - p) for t in tri.simplices]))
            t = tri.simplices[si]; A = src[t]; B = dst[t]
            M = np.c_[A, np.ones(3)]; w = np.linalg.solve(M.T, np.r_[p, 1])
            out[k] = w @ B
        return out

    def to_plan(self, pts): return self._apply(self.tri_px, self.px, self.uv, pts)
    def to_px(self, pts): return self._apply(self.tri_uv, self.uv, self.px, pts)


W = {k: Warp(v) for k, v in CTRL.items()}
def to_plan(floor, x, y):
    u, v = W[floor].to_plan([(x, y)])[0]; return (round(float(u), 2), round(float(v), 2))


def affine_rms(ctrl):
    P = np.array([c[0] for c in ctrl], float); Q = np.array([c[1] for c in ctrl], float)
    A = np.c_[P, np.ones(len(P))]; X, *_ = np.linalg.lstsq(A, Q, rcond=None)
    r = np.linalg.norm(A @ X - Q, axis=1); return float(np.sqrt((r ** 2).mean())), r


if __name__ == '__main__':
    from PIL import Image, ImageDraw
    PX = 10; U0, U1, V0, V1 = -24, 47, -5, 64
    for fl, ctrl in CTRL.items():
        rms, r = affine_rms(ctrl)
        print(f'{fl}: global affine RMS {rms:.2f} m (max {r.max():.2f}) -> schematic; piecewise warp exact at {len(ctrl)} control points')
        src = np.asarray(Image.open(RAW / IMG[fl]).convert('L')).astype(float)
        Wd, Hd = (U1 - U0) * PX, (V1 - V0) * PX
        us, vs = np.meshgrid(U0 + (np.arange(Wd) + .5) / PX, V1 - (np.arange(Hd) + .5) / PX)
        grid = np.c_[us.ravel(), vs.ravel()]
        tri = W[fl].tri_uv; s = tri.find_simplex(grid)
        img = np.full(len(grid), 255.0)
        for si in range(len(tri.simplices)):
            m = s == si
            if not m.any(): continue
            t = tri.simplices[si]; A = W[fl].uv[t]; B = W[fl].px[t]
            Mx = np.c_[A, np.ones(3)]; X = np.linalg.solve(Mx, B)
            q = np.c_[grid[m], np.ones(m.sum())] @ X
            xi = np.clip(q[:, 0].round().astype(int), 0, src.shape[1] - 1); yi = np.clip(q[:, 1].round().astype(int), 0, src.shape[0] - 1)
            img[m] = src[yi, xi]
        im = Image.fromarray(img.reshape(Hd, Wd).astype(np.uint8)).convert('RGB'); dr = ImageDraw.Draw(im)
        tp = lambda p: ((p[0] - U0) * PX, (V1 - p[1]) * PX)
        foot = G.FOOT; dr.line([tp(p) for p in foot + [foot[0]]], fill=(255, 0, 0), width=2)
        for (_, uv) in ctrl: x, y = tp(uv); dr.ellipse((x - 4, y - 4, x + 4, y + 4), outline=(0, 160, 0), width=2)
        for u in range(-20, 47, 10): dr.text(tp((u, V0 + 1)), f'u{u}', fill=(0, 0, 255))
        for v in range(0, 64, 10): dr.text(tp((U0 + .3, v)), f'v{v}', fill=(0, 0, 255))
        out = ROOT / f'.agent/marino-center-lead/eap_{fl}.png'; im.save(out); print('  ', out)
