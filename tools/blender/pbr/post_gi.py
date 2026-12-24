"""GI lightmaps: float irradiance (three.js units) -> 8-bit sRGB-encoded PNG of E / scale, denoised.
usage: python3 -I tools/blender/pbr/post_gi.py <work> [gain]   (reads gi.json + gi_<mode>_<h>.npy, writes gi_<mode>_<h>.png)
One scale for every key and mode of the file, so the runtime can blend keys linearly (giScale uniform)."""
import sys, os, json, glob
import numpy as np, cv2
W = sys.argv[1]; G = json.load(open(os.path.join(W, 'gi.json')))
files = sorted(glob.glob(os.path.join(W, 'gi_*_*.npy')))
arrs = {os.path.basename(f)[:-4]: np.load(f).astype(np.float32) for f in files}
scale = float(max(np.percentile(a[a > 0], 99.7) if (a > 0).any() else 1 for a in arrs.values()))
def srgb(x): return np.where(x <= 0.0031308, x * 12.92, 1.055 * np.power(np.clip(x, 0, 1), 1 / 2.4) - 0.055)
SIG = float(os.environ.get('GI_SIGMA', 2.0))   # px; 1024 px over ~3000 m2 of room surface ~ 5 cm/px
def denoise(a):
    # float, per lightmap: (1) fireflies: texels > 2.5x their 5x5 median luminance take the median; (2) a masked Gaussian (SIG px) and two passes of
    # a bilateral filter in log space (smooths the Monte-Carlo noise, keeps sun-patch and contact edges; the unbaked
    # background is far away in log space so it does not bleed in); (3) dilate the islands 4 px for bilinear seams
    m = a.sum(-1) > 1e-6
    L = a @ np.array([0.2126, 0.7152, 0.0722], np.float32)
    med = cv2.medianBlur(L.astype(np.float32), 5)
    ff = m & (L > 2.5 * med + 1e-3)
    a = a.copy(); a[ff] *= (med[ff] / np.maximum(L[ff], 1e-6))[:, None]
    mf = m.astype(np.float32); g = lambda x: cv2.GaussianBlur(x, (0, 0), SIG)   # masked (normalized) Gaussian
    a = np.where(m[..., None], g(a * mf[..., None]) / np.maximum(g(mf), 1e-4)[..., None], 0).astype(np.float32)
    lg = np.log(a + 1e-3).astype(np.float32)
    for _ in range(2): lg = cv2.bilateralFilter(lg, 9, 0.35, 4)
    out = np.where(m[..., None], np.exp(lg) - 1e-3, 0).clip(0)
    k3 = np.ones((3, 3), np.float32); mm = m.astype(np.float32)
    for _ in range(4):
        s = cv2.filter2D(out * mm[..., None], -1, k3); c = cv2.filter2D(mm, -1, k3)
        grow = (mm == 0) & (c > 0); out[grow] = s[grow] / c[grow][:, None]; mm[grow] = 1
    print(f'  fireflies {ff.sum()} texels')
    return out
for k, a in arrs.items():
    v = (srgb(np.clip(denoise(a) / scale, 0, 1)) * 255 + 0.5).astype(np.uint8)
    cv2.imwrite(os.path.join(W, k + '.png'), v[..., ::-1])
    lit = a[a.sum(-1) > 1e-4]; lum = lit @ np.array([0.2126, 0.7152, 0.0722])
    G.setdefault('means', {})[k] = round(float(np.mean(lum[lum < np.percentile(lum, 98)])), 4) if len(lum) else 0.1
    print(k, 'mean E (lit texels)', G['means'][k])
G['gain'] = float(sys.argv[2]) if len(sys.argv) > 2 else G.get('gain', 1.0)   # eye-adaptation stand-in
G['scale'] = round(scale, 4); G['maps'] = sorted(arrs)
json.dump(G, open(os.path.join(W, 'gi.json'), 'w'), indent=1)
print('scale', scale)
