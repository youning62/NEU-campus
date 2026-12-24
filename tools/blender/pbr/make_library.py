"""Generate the shared tileable PBR library (procedural, own code, no photos) as PNGs.
usage: python3 tools/blender/pbr/make_library.py [outdir=.agent/mat/lib]
then:  node tools/blender/pbr/encode.mjs   (PNG -> KTX2 in assets/pbr/ + assets/pbr/library.json)

Every set tiles seamlessly (all noise is periodic: FFT-filtered white noise, bricks on a periodic grid).
Per set:  <set>_c.png  colour DETAIL (sRGB). The runtime divides the material colour by the map's linear mean,
                       so the building agent's sampled colour stays the average colour; the map adds variation only.
          <set>_n.png  tangent-space normal (OpenGL / glTF: +X right, +Y = +v = down the image rows)
          <set>_orm.png R = cavity AO, G = roughness RELATIVE (mean 0.75; runtime roughness = agent roughness / 0.75),
                       B = 1 (metalness multiplier)
Sizes: tile = metres covered by one repeat of the texture (the UV1 box projection is in tiles)."""
import numpy as np, cv2, json, os, sys
OUT = sys.argv[1] if len(sys.argv) > 1 else '.agent/mat/lib'
os.makedirs(OUT, exist_ok=True)
RNG = np.random.default_rng(20261224)

def pnoise(n, lam_px, m=None, aniso=(1.0, 1.0)):
    """periodic band-limited noise, zero mean, unit std; lam_px = feature size in px"""
    m = m or n
    w = RNG.standard_normal((m, n))
    fy = np.fft.fftfreq(m)[:, None] * aniso[1]; fx = np.fft.fftfreq(n)[None, :] * aniso[0]
    f = np.sqrt(fx * fx + fy * fy)
    g = np.exp(-(f * lam_px) ** 2 * 2.0)
    r = np.real(np.fft.ifft2(np.fft.fft2(w) * g))
    return (r - r.mean()) / (r.std() + 1e-9)

def fbm(n, lam_px, oct=4, m=None, aniso=(1.0, 1.0)):
    r = 0; a = 1; t = 0
    for i in range(oct):
        r = r + a * pnoise(n, max(lam_px / 2 ** i, 0.6), m, aniso); t += a; a *= 0.5
    return r / t

def wrapblur(img, s):
    k = int(s * 3) * 2 + 1
    p = k
    big = np.pad(img, ((p, p), (p, p)) + ((0, 0),) * (img.ndim - 2), mode='wrap')
    return cv2.GaussianBlur(big, (k, k), s)[p:-p, p:-p]

def normal_from_height(h, px_m, depth_m):
    """h in 0..1 (1 = proud). depth_m = metres of relief for h 0->1; px_m = metres per pixel. Wraps."""
    hm = h * depth_m
    dx = (np.roll(hm, -1, 1) - np.roll(hm, 1, 1)) / (2 * px_m)
    dy = (np.roll(hm, -1, 0) - np.roll(hm, 1, 0)) / (2 * px_m)  # +row = +v
    n = np.dstack([-dx, -dy, np.ones_like(hm)])
    n /= np.linalg.norm(n, axis=2, keepdims=True)
    return n

def cavity(h, s):
    return np.clip(1.0 - np.maximum(wrapblur(h, s) - h, 0) * 3.0, 0, 1)

def srgb(lin): return np.where(lin <= 0.0031308, lin * 12.92, 1.055 * np.power(np.clip(lin, 0, 1), 1 / 2.4) - 0.055)
def lin(s): return np.where(s <= 0.04045, s / 12.92, ((s + 0.055) / 1.055) ** 2.4)

def save(name, c_lin, n, rough, ao, tile, extra=None):
    meta = {'tile': tile, 'maps': []}
    if c_lin is not None:
        c_lin = np.clip(c_lin, 0, 1)
        cv2.imwrite(f'{OUT}/{name}_c.png', (srgb(c_lin)[..., ::-1] * 255 + 0.5).astype(np.uint8))
        q = lin(np.round(srgb(c_lin) * 255) / 255)
        meta['mean'] = [round(float(x), 4) for x in q.reshape(-1, 3).mean(0)]
        meta['maps'].append('c')
    nn = (n * 0.5 + 0.5)
    cv2.imwrite(f'{OUT}/{name}_n.png', (nn[..., ::-1] * 255 + 0.5).astype(np.uint8)); meta['maps'].append('n')
    r = np.clip(rough / rough.mean() * 0.75, 0.04, 1.0)
    orm = np.dstack([np.clip(ao, 0, 1), r, np.ones_like(r)])
    cv2.imwrite(f'{OUT}/{name}_orm.png', (orm[..., ::-1] * 255 + 0.5).astype(np.uint8)); meta['maps'].append('orm')
    meta['roughMean'] = 0.75
    if extra: meta.update(extra)
    print(name, meta)
    return meta

LIB = {}

# ---------- brick (US modular: 0.2 m long incl. 10 mm joint, 3 courses = 0.2 m, running bond) ----------
def brick(name, base, mortar, var=0.10, hue=0.04, n=1024, tile=1.0, flash=0.0):
    px = tile / n
    nb, nc = 5, 15                          # 5 bricks x 15 courses per metre
    bw, ch = n / nb, n / nc
    jt = 0.010 / px                         # joint width px
    yy, xx = np.mgrid[0:n, 0:n].astype(np.float32)
    row = np.floor(yy / ch).astype(int)
    xs = xx + (row % 2) * bw * 0.5
    col = np.floor(xs / bw).astype(int) % nb
    fx = (xs % bw); fy = (yy % ch)
    # distance to joint centre lines (joint straddles the cell edge)
    dj = np.minimum(np.minimum(fx, bw - fx), np.minimum(fy, ch - fy))
    edge_n = fbm(n, 3.0, 3) * 0.9                                   # chipped / irregular arrises
    t = np.clip((dj - jt * 0.5 + edge_n) / 1.6, 0, 1)                # 0 in joint .. 1 on face
    face = t * t * (3 - 2 * t)
    bid = (row % nc) * nb + col
    rr = np.random.default_rng(7 + len(name))
    tone = rr.normal(0, 1, (nc * nb, 3))
    btone = tone[bid]
    surf = fbm(n, 6.0, 4)
    spots = np.clip(pnoise(n, 1.2) - 1.6, 0, 3)                     # dark specks / pores
    b = np.array(base)[None, None, :] * (1 + var * btone[..., :1] + hue * btone * np.array([1, -0.5, -1]))
    b = b * (1 + 0.06 * surf[..., None] - 0.12 * spots[..., None])
    if flash:                                                     # darker headers / burnt ends
        b = b * (1 - flash * np.clip(np.abs(fx / bw - 0.5) * 2 - 0.7, 0, 1)[..., None])
    mt = np.array(mortar)[None, None, :] * (1 + 0.05 * fbm(n, 2.0, 2)[..., None])
    c = b * face[..., None] + mt * (1 - face[..., None])
    h = 0.25 + 0.75 * face + 0.05 * surf * face - 0.06 * spots * face + 0.04 * fbm(n, 1.5, 2) * (1 - face)
    h = np.clip(h, 0, 1)
    nm = normal_from_height(wrapblur(h, 0.8), px, 0.008)           # 8 mm recessed (struck) joints
    rough = 0.82 + 0.06 * surf - 0.02 * face + 0.10 * (1 - face)
    ao = cavity(h, 6) * (0.72 + 0.28 * face)
    return save(name, c, nm, rough, ao, tile, {'kind': 'brick', 'module_m': [0.2, 0.2 / 3]})

LIB['brick_red'] = brick('brick_red', lin(np.array([150, 66, 50]) / 255), lin(np.array([178, 172, 160]) / 255), var=0.13, hue=0.05, flash=0.25)
LIB['brick_buff'] = brick('brick_buff', lin(np.array([186, 170, 140]) / 255), lin(np.array([196, 190, 178]) / 255), var=0.07, hue=0.025)

# ---------- precast / cast stone (also limestone): fine pores, soft mottling, 1.5 m tile ----------
def stone(name, tile, n, base, mott=0.05, pores=0.18, depth=0.0015, rough0=0.78, extra=None):
    px = tile / n
    m1 = fbm(n, n / 6, 4); m2 = fbm(n, 4, 3)
    pr = np.clip(pnoise(n, 0.9) - 1.9, 0, 3)
    c = np.array(base)[None, None, :] * (1 + mott * m1[..., None] + 0.025 * m2[..., None] - pores * pr[..., None])
    h = np.clip(0.6 + 0.2 * m2 - 0.6 * pr, 0, 1)
    nm = normal_from_height(h, px, depth)
    rough = rough0 + 0.05 * m1 + 0.06 * pr
    return save(name, c, nm, rough, cavity(h, 3), tile, extra)

LIB['precast'] = stone('precast', 1.5, 512, lin(np.array([200, 192, 176]) / 255), extra={'kind': 'stone'})

# ---------- granite (honed): multi-colour crystals, very low relief, roughness speckle ----------
def granite(n=512, tile=0.8):
    px = tile / n
    a = pnoise(n, 1.4); b = pnoise(n, 2.2); d = pnoise(n, 1.0)
    c = np.ones((n, n, 3)) * lin(np.array([150, 146, 142]) / 255)
    c = np.where((a > 0.9)[..., None], lin(np.array([40, 38, 38]) / 255), c)          # biotite / hornblende
    c = np.where((b > 1.1)[..., None], lin(np.array([214, 210, 204]) / 255), c)       # quartz / white feldspar
    c = np.where((d > 1.6)[..., None], lin(np.array([176, 150, 140]) / 255), c)       # pink feldspar
    c = c * (1 + 0.04 * fbm(n, 40, 3)[..., None])
    h = 0.5 + 0.1 * (a > 0.9) - 0.05 * (b > 1.1)
    nm = normal_from_height(wrapblur(h.astype(np.float64), 0.6), px, 0.0002)
    rough = 0.32 + 0.12 * (a > 0.9) + 0.05 * fbm(n, 30, 2)
    return save('granite', c, nm, rough, np.ones((n, n)), tile, {'kind': 'stone'})
LIB['granite'] = granite()

# ---------- exposed-aggregate concrete: pebbles proud of a cement matrix ----------
def aggregate(n=512, tile=1.0):
    px = tile / n
    yy, xx = np.mgrid[0:n, 0:n]
    h = np.zeros((n, n)); c = np.zeros((n, n, 3)) + lin(np.array([168, 162, 150]) / 255)
    pal = lin(np.array([[120, 112, 104], [190, 182, 170], [92, 88, 86], [160, 140, 120], [210, 205, 196], [140, 136, 130]]) / 255)
    rr = np.random.default_rng(5)
    for i in range(2600):
        cx, cy = rr.uniform(0, n, 2); r = rr.choice([2, 2.5, 3, 4, 5, 6.5]) * (n / 512)
        dxp = (xx - cx + n / 2) % n - n / 2; dyp = (yy - cy + n / 2) % n - n / 2
        e = rr.uniform(0.7, 1.3)
        d2 = (dxp * e) ** 2 + (dyp / e) ** 2
        msk = d2 < r * r
        hh = np.sqrt(np.clip(1 - d2 / (r * r), 0, 1))
        upd = msk & (hh > h)
        h[upd] = hh[upd]; c[upd] = pal[rr.integers(len(pal))] * rr.uniform(0.85, 1.15)
    c = c * (1 + 0.03 * fbm(n, 60, 3)[..., None])
    h = np.clip(h * 0.8 + 0.1 + 0.05 * fbm(n, 2, 2), 0, 1)
    nm = normal_from_height(h, px, 0.004)
    rough = 0.9 - 0.12 * (h > 0.4)
    return save('concrete_agg', c, nm, rough, cavity(h, 4), tile, {'kind': 'stone'})
LIB['concrete_agg'] = aggregate()

# ---------- painted metal: orange-peel, faint roll marks ----------
def painted(n=256, tile=0.5):
    px = tile / n
    h = 0.5 + 0.5 * pnoise(n, 2.5) * 0.5 + 0.2 * pnoise(n, n / 2, aniso=(0.2, 1.0))
    nm = normal_from_height(h, px, 0.00008)
    rough = 0.5 + 0.06 * fbm(n, 40, 3) + 0.03 * pnoise(n, 3)
    return save('metal_paint', None, nm, rough, np.ones((n, n)), tile, {'kind': 'metal'})
LIB['metal_paint'] = painted()

# ---------- aluminium mullion / steel sash: brushed along u ----------
def brushed(n=256, tile=0.5):
    px = tile / n
    s = pnoise(n, 1.0, aniso=(0.02, 1.0))               # long streaks along x (u)
    h = 0.5 + 0.15 * s
    nm = normal_from_height(h, px, 0.00005)
    rough = 0.45 + 0.07 * s + 0.05 * fbm(n, 50, 2)
    return save('alu_mullion', None, nm, rough, np.ones((n, n)), tile, {'kind': 'metal'})
LIB['alu_mullion'] = brushed()

# ---------- glass: float-glass waviness (very low), grime / water spots in roughness ----------
def glass(n=256, tile=2.0):
    px = tile / n
    h = fbm(n, n / 3, 3) * 0.5 + 0.5
    nm = normal_from_height(h, px, 0.0004)
    spots = np.clip(pnoise(n, 3) - 1.2, 0, 2)
    rough = 0.05 + 0.10 * spots + 0.03 * np.clip(fbm(n, 40, 2), 0, 2)
    return save('glass', None, nm, rough, np.ones((n, n)), tile, {'kind': 'glass'})
LIB['glass'] = glass()

json.dump(LIB, open(f'{OUT}/library.json', 'w'), indent=1)
print('wrote', OUT)
