"""Phase-2 materials: image post step between apply.py (Blender) and inject.mjs (GLB).
usage: python3 -I tools/blender/pbr/post.py <work dir>   (reads pbr.json, ao.png, own_*.npy)
 - AO: edge-preserving denoise of the low-sample Cycles bake, writes ao_dn.png (grey, 8 bit)
 - own maps: for materials with their own colour map, a height field from the map (light joints recessed for
   brick / block / stone, pebbles proud for aggregate, nearly flat for honed granite) -> normal (glTF convention:
   green = towards the image top) and ORM (R cavity, G roughness relative to mean 0.75, B 1), at <= 1024 px,
   scaled in metres with the material's measured UV density (m_per_uv from apply.py)."""
import sys, os, json
import numpy as np, cv2
W = sys.argv[1]
R = json.load(open(os.path.join(W, 'pbr.json')))

def wrapblur(a, s):
    k = int(s * 3) * 2 + 1; p = k
    return cv2.GaussianBlur(np.pad(a, ((p, p), (p, p)), mode='wrap'), (k, k), s)[p:-p, p:-p]

if os.path.exists(os.path.join(W, 'ao.png')):
    ao = cv2.imread(os.path.join(W, 'ao.png'), cv2.IMREAD_GRAYSCALE)
    dn = cv2.fastNlMeansDenoising(ao, None, h=9, templateWindowSize=5, searchWindowSize=15)
    dn = cv2.bilateralFilter(dn, 5, 18, 3)
    dn = (255 * (dn / 255.0) ** 0.8 + 0.5).astype(np.uint8)   # soften: the game adds hemisphere bounce + contact grime
    # enclosed faces (inside the massing: AO ~ 0 over their whole island) are never seen from outside, but an interior
    # model placed inside the building sees them; make them neutral instead of black
    enc = cv2.dilate(dn, np.ones((9, 9), np.uint8)) < 15
    dn[enc] = 255
    print('ao enclosed texels -> neutral', int(enc.sum()))
    cv2.imwrite(os.path.join(W, 'ao_dn.png'), dn)
    print('ao', ao.shape, 'mean', round(float(ao.mean()), 1), '->', round(float(dn.mean()), 1))

DEPTH = {'brick_red': 0.008, 'brick_buff': 0.008, 'precast': 0.004, 'concrete_agg': 0.004, 'granite': 0.0003}
for mn, info in R.get('own', {}).items():
    px = np.load(os.path.join(W, info['file'])).astype(np.float32)
    h0, w0 = px.shape[:2]
    sc = min(1.0, 1024.0 / max(h0, w0))
    if sc < 1: px = cv2.resize(px, (int(w0 * sc), int(h0 * sc)), interpolation=cv2.INTER_AREA)
    h, w = px.shape[:2]
    lum = px @ np.array([0.2126, 0.7152, 0.0722], np.float32)
    cls = info.get('class') or 'precast'
    pm = info['m_per_uv'] / np.sqrt(w * h)       # metres per pixel (square-ish average)
    blur_px = max(2.0, 0.03 / pm)                # local mean over ~3 cm
    d = lum - wrapblur(lum, blur_px); sd = d.std() + 1e-6
    if cls == 'concrete_agg': hgt = np.clip(0.5 + np.abs(d) / (2.5 * sd), 0, 1)
    elif cls == 'granite': hgt = np.clip(0.5 + d / (4 * sd), 0, 1)
    else:
        # joints: thin lines lighter than their surroundings -> white top-hat with a kernel ~2.5 joint widths (10 mm
        # joints); whole lighter bricks are wider than the kernel and stay proud. Faces keep a faint grain.
        jw = max(1.0, 0.010 / pm); k = int(round(jw * 2.5)) | 1
        ker = cv2.getStructuringElement(cv2.MORPH_RECT, (k, k))
        big = np.pad(lum, ((k, k), (k, k)), mode='wrap')
        th = (big - cv2.morphologyEx(big, cv2.MORPH_OPEN, ker))[k:-k, k:-k]
        j = np.clip(th / (np.percentile(th, 97) + 1e-6), 0, 1)
        hgt = np.clip(1.0 - 0.85 * j - 0.06 * np.clip(-d / (2 * sd), -1, 1), 0, 1)
    hgt = wrapblur(hgt, 0.7)
    hm = hgt * DEPTH.get(cls, 0.003)
    dx = (np.roll(hm, -1, 1) - np.roll(hm, 1, 1)) / (2 * pm)
    dy = (np.roll(hm, -1, 0) - np.roll(hm, 1, 0)) / (2 * pm)
    n = np.dstack([-dx, dy, np.ones_like(hm)])                # glTF: +Y towards the image top
    n /= np.linalg.norm(n, axis=2, keepdims=True)
    base = os.path.join(W, info['file'][:-4])
    cv2.imwrite(base + '_n.png', ((n * 0.5 + 0.5)[..., ::-1] * 255 + 0.5).astype(np.uint8))
    cav = np.clip(1 - np.maximum(wrapblur(hgt, 4) - hgt, 0) * 3, 0, 1)
    rough = 0.85 + 0.12 * (1 - hgt) if cls != 'granite' else 0.4 + 0.2 * np.clip(-d / (3 * sd), 0, 1)
    rough = np.clip(rough / rough.mean() * 0.75, 0.04, 1)
    orm = np.dstack([cav, rough, np.ones_like(cav)])          # R AO, G roughness, B metal (glTF ORM order)
    cv2.imwrite(base + '_orm.png', (orm[..., ::-1] * 255 + 0.5).astype(np.uint8))
    info['n'] = os.path.basename(base + '_n.png'); info['orm'] = os.path.basename(base + '_orm.png')
    print('own', mn, cls, f'{w}x{h}', f'{pm * 1000:.2f} mm/px')
json.dump(R, open(os.path.join(W, 'pbr.json'), 'w'), indent=1)
