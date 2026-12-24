"""Initial pose for a Mapillary crop from the sky line: projects the IV massing (ivdata.py prisms) with the
pose_fit.py camera model and maximises the overlap of the massing silhouette with the photo's non-sky mask
(blue/white sky by colour), over x, z, eye, yaw, pitch (hfov fixed: the crops are rendered at the game camera,
vfov 70 -> hfov 102.3 for 16:9). The result only SEEDS lm_helper.py / pose_fit.py (landmarks -> rms verdict).
usage: python3 -I silhouette_fit.py <ref.jpg> x,z,eye,yaw,pitch <overlay_out.jpg> [--fix eye=2.5]"""
import sys, os, math
import cv2, numpy as np
from scipy.optimize import minimize
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.dirname(HERE))
from ivdata import POLY, H, BASE

HFOV = 102.3
WHITE_SKY = '--white' in sys.argv   # overcast photos: white/grey sky
SKY_S = int(next((a.split('=')[1] for a in sys.argv if a.startswith('--sky-s=')), 140))
SKY_V = int(next((a.split('=')[1] for a in sys.argv if a.startswith('--sky-v=')), 195))
SC = 0.25


def proj(p, W, Hh, P):
    x, z, eye, yaw, pitch = p
    yr, pr = math.radians(yaw), math.radians(pitch)
    f = (W / 2) / math.tan(math.radians(HFOV) / 2)
    fwd = np.array([-math.sin(yr) * math.cos(pr), math.sin(pr), -math.cos(yr) * math.cos(pr)])
    right = np.array([math.cos(yr), 0.0, -math.sin(yr)])
    up = np.cross(right, fwd)
    d = P - np.array([x, eye, z])
    zc = d @ fwd
    return np.stack([W / 2 + f * (d @ right) / np.maximum(zc, 1e-3), Hh / 2 - f * (d @ up) / np.maximum(zc, 1e-3)], 1), zc


FACES = []
for k, poly in POLY.items():
    y0, y1 = BASE.get(k, 0), H[k]
    n = len(poly)
    for i in range(n):
        a, b = poly[i], poly[(i + 1) % n]
        FACES.append(np.array([[a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]]], float))
    FACES.append(np.array([[q[0], y1, q[1]] for q in poly], float))


def clip_near(P, fwd_d, near=0.5):
    """Sutherland-Hodgman clip of a polygon (3D) against the camera near plane (depths fwd_d)."""
    out = []
    n = len(P)
    for i in range(n):
        a, b, da, db = P[i], P[(i + 1) % n], fwd_d[i], fwd_d[(i + 1) % n]
        if da >= near: out.append(a)
        if (da >= near) != (db >= near):
            t = (near - da) / (db - da); out.append(a + (b - a) * t)
    return np.array(out)


def mask(p, W, Hh):
    m = np.zeros((Hh, W), np.uint8)
    x, z, eye, yaw, pitch = p
    yr, pr = math.radians(yaw), math.radians(pitch)
    fwd = np.array([-math.sin(yr) * math.cos(pr), math.sin(pr), -math.cos(yr) * math.cos(pr)])
    for F in FACES:
        dd = (F - np.array([x, eye, z])) @ fwd
        if (dd < 0.5).all(): continue
        Fc = clip_near(F, dd) if (dd < 0.5).any() else F
        if len(Fc) < 3: continue
        uv, _ = proj(p, W, Hh, Fc)
        cv2.fillPoly(m, [np.round(uv).astype(np.int32).clip(-30000, 30000)], 1)
    return m


def sky(im):
    hsv = cv2.cvtColor(im, cv2.COLOR_BGR2HSV)
    h, s, v = hsv[..., 0].astype(int), hsv[..., 1].astype(int), hsv[..., 2].astype(int)
    blue = (h > 90) & (h < 130) & (s > SKY_S) & (v > SKY_V)
    white = ((s < 30) & (v > 215)) if WHITE_SKY else np.zeros_like(blue)
    sk = (blue | white).astype(np.uint8)
    # sky is connected to the top border: keep components touching row 0
    n, lab = cv2.connectedComponents(sk)
    keep = set(np.unique(lab[0][sk[0] > 0]))
    return np.isin(lab, list(keep)).astype(np.uint8)


def main():
    a = sys.argv[1:]
    ref = cv2.imread(a[0]); p0 = [float(v) for v in a[1].split(',')]; outp = a[2]
    fixed = {}
    if '--fix' in a:
        for kv in a[a.index('--fix') + 1].split(';'):
            k, v = kv.split('='); fixed[['x', 'z', 'eye', 'yaw', 'pitch'].index(k)] = float(v)
    W, Hh = int(ref.shape[1] * SC), int(ref.shape[0] * SC)
    small = cv2.resize(ref, (W, Hh), interpolation=cv2.INTER_AREA)
    R = 1 - sky(small)
    # only score the upper part where the sky line is; the street level is cars/trees/neighbours
    rows = np.zeros_like(R); rows[: int(Hh * 0.75)] = 1

    def full(v):
        q = list(v)
        for i, val in fixed.items(): q[i] = val
        return q

    def cost(v):
        M = mask(full(v), W, Hh)
        inter = (M & R & rows).sum(); uni = ((M | R) & rows).sum()
        # building pixels predicted where the photo shows sky are the strongest evidence
        bad = (M & (1 - R) & rows).sum()
        q = full(v)
        prior = ((q[0] - p0[0]) / 6) ** 2 + ((q[1] - p0[1]) / 6) ** 2 + ((q[2] - 2.3) / 1.2) ** 2 + \
                ((q[3] - p0[3]) / 12) ** 2 + ((q[4] - p0[4]) / 8) ** 2           # GPS / SfM prior
        return -(inter / max(uni, 1)) + 1.5 * bad / rows.sum() + 0.01 * prior

    best = None
    for dyaw in (0, -6, 6):
        for dp in (0, -5, 5):
            v0 = list(p0); v0[3] += dyaw; v0[4] += dp
            r = minimize(cost, v0, method='Nelder-Mead', options={'xatol': 0.02, 'fatol': 1e-5, 'maxiter': 900,
                                                                   'initial_simplex': None})
            if best is None or r.fun < best.fun: best = r
    p = full(best.x)
    print('silhouette pose x %.2f z %.2f eye %.2f yaw %.2f pitch %.2f  cost %.4f' % (*p, best.fun))
    M = mask(p, ref.shape[1], ref.shape[0])
    ov = ref.copy()
    yr, pr = math.radians(p[3]), math.radians(p[4])
    fwd = np.array([-math.sin(yr) * math.cos(pr), math.sin(pr), -math.cos(yr) * math.cos(pr)])
    for F in FACES:                     # wireframe of every massing face
        dd = (F - np.array([p[0], p[2], p[1]])) @ fwd
        if (dd < 0.5).any(): continue
        uv, _ = proj(p, ref.shape[1], ref.shape[0], F)
        cv2.polylines(ov, [np.round(uv).astype(np.int32)], True, (0, 0, 255), 1)
    cv2.imwrite(outp, ov)
    print('POSE', ','.join('%.3f' % v for v in p))


if __name__ == '__main__':
    main()
