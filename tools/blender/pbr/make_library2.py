"""Shared PBR library, round 2 (materials realism pass, 2026-12-26): procedural, own code, no photos, no third-party
textures. Adds the sets the runtime binder (src/world/lib/matEnhance.js + pbr.js) maps materials onto by name:
two-tone brick with a mortar mask, brick pavers (running + herringbone), asphalt, broom-finished concrete, flamed
granite, speckled precast, mulch and lawn.

usage: python3 -I tools/blender/pbr/make_library2.py [outdir=.agent/mat/lib2]
then:  node tools/blender/pbr/encode.mjs --lib=.agent/mat/lib2 --out=.agent/mat/lib2/ktx && \
       node tools/blender/pbr/merge_library.mjs .agent/mat/lib2/ktx assets/pbr

Map conventions (see make_library.py for c / n / orm):
  <set>_d.png   LINEAR colour detail around 0.5 (runtime albedo = material colour x d / 0.5); two-tone sets put the
                face / mortar mask in ORM.B and the runtime mixes the face and the joint colour with it
  <set>_c.png   sRGB colour detail, runtime divides the material colour by the linear mean (library.json mean)
  <set>_orm.png R = cavity AO, G = roughness relative to 0.75, B = 1 or (two-tone sets) 1 on the face, 0 in joints
Every set tiles seamlessly; tile = metres per repeat (world-space box projection in the shader)."""
import numpy as np, cv2, json, os, sys
OUT = sys.argv[1] if len(sys.argv) > 1 else '.agent/mat/lib2'
os.makedirs(OUT, exist_ok=True)
RNG = np.random.default_rng(20261226)

def pnoise(n, lam_px, m=None, aniso=(1.0, 1.0)):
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
    big = np.pad(img, ((k, k), (k, k)) + ((0, 0),) * (img.ndim - 2), mode='wrap')
    return cv2.GaussianBlur(big, (k, k), s)[k:-k, k:-k]

def normal_from_height(h, px_m, depth_m):
    hm = h * depth_m
    dx = (np.roll(hm, -1, 1) - np.roll(hm, 1, 1)) / (2 * px_m)
    dy = (np.roll(hm, -1, 0) - np.roll(hm, 1, 0)) / (2 * px_m)
    n = np.dstack([-dx, -dy, np.ones_like(hm)])
    return n / np.linalg.norm(n, axis=2, keepdims=True)

def cavity(h, s):
    return np.clip(1.0 - np.maximum(wrapblur(h, s) - h, 0) * 3.0, 0, 1)

def srgb(l): return np.where(l <= 0.0031308, l * 12.92, 1.055 * np.power(np.clip(l, 0, 1), 1 / 2.4) - 0.055)
def lin(s): return np.where(s <= 0.04045, s / 12.92, ((s + 0.055) / 1.055) ** 2.4)
def L(*rgb): return lin(np.array(rgb, dtype=np.float64) / 255)

def wr(name, img):
    cv2.imwrite(f'{OUT}/{name}.png', (np.clip(img, 0, 1)[..., ::-1] * 255 + 0.5).astype(np.uint8))

def save(name, tile, n, rough, ao, d=None, c=None, mask=None, extra=None):
    """d: linear detail (mean ~0.5 per channel); c: linear colour (sRGB-encoded on disk, mean recorded)."""
    meta = {'tile': tile, 'maps': [], 'roughMean': 0.75}
    if d is not None:
        d = d / d.reshape(-1, 3).mean(0) * 0.5          # exact 0.5 mean: the material colour is the average
        wr(f'{name}_d', d); meta['maps'].append('d')
    if c is not None:
        c = np.clip(c, 0, 1); wr(f'{name}_c', srgb(c))
        q = lin(np.round(srgb(c) * 255) / 255); meta['mean'] = [round(float(x), 4) for x in q.reshape(-1, 3).mean(0)]
        meta['maps'].append('c')
    wr(f'{name}_n', n * 0.5 + 0.5); meta['maps'].append('n')
    r = np.clip(rough / rough.mean() * 0.75, 0.04, 1.0)
    b = np.ones_like(r) if mask is None else np.clip(mask, 0, 1)
    wr(f'{name}_orm', np.dstack([np.clip(ao, 0, 1), r, b])); meta['maps'].append('orm')
    if mask is not None: meta['twoTone'] = True
    if extra: meta.update(extra)
    print(name, {k: v for k, v in meta.items() if k != 'maps'}, meta['maps'])
    return meta

LIB = {}

# ---------- two-tone brick: US modular 194 x 57 mm units, 10 mm concave joints (5 x 15 per metre), running bond ----
def brick_kit(n=1024, tile=1.0):
    px = tile / n
    nb, nc = 5, 15
    bw, ch = n / nb, n / nc
    jt = 0.0095 / px
    yy, xx = np.mgrid[0:n, 0:n].astype(np.float64)
    row = np.floor(yy / ch).astype(int)
    off = (row % 2) * bw * 0.5 + (row % 3 == 2) * 0.0                 # half-bond, slight wander below
    wander = np.random.default_rng(3).normal(0, 0.012 * bw, nc)[row % nc]
    xs = xx + off + wander
    col = np.floor(xs / bw).astype(int) % nb
    fx = xs % bw; fy = yy % ch
    dj = np.minimum(np.minimum(fx, bw - fx), np.minimum(fy, ch - fy))
    edge = fbm(n, 2.5, 3) * 1.1 + np.clip(pnoise(n, 1.5) - 1.8, 0, 2) * 2.5   # irregular arrises + chips
    t = np.clip((dj - jt * 0.5 + edge) / 1.4, 0, 1)
    face = t * t * (3 - 2 * t)
    bid = (row % nc) * nb + col
    rr = np.random.default_rng(11)
    tone = rr.normal(0, 1, (nc * nb, 4))[bid]
    surf = fbm(n, 5.0, 4); grain = pnoise(n, 0.8)
    spots = np.clip(pnoise(n, 1.1) - 1.5, 0, 3)
    # face detail: per-brick value (+-9 %), warm/cool shift, sand-struck surface, dark specks, occasional dark burnt brick
    v = 1 + 0.09 * tone[..., 0] + 0.05 * surf + 0.025 * grain - 0.10 * spots - 0.18 * (tone[..., 3] > 1.85)
    hue = 0.022 * tone[..., 1]
    fd = np.dstack([v * (1 + hue), v * (1 + 0.1 * hue), v * (1 - hue)])
    # burnt ends (darker towards the brick ends on a few units)
    fd *= (1 - 0.12 * (tone[..., 2] > 1.2) * np.clip(np.abs(fx / bw - 0.5) * 2 - 0.6, 0, 1))[..., None]
    md = (1 + 0.07 * fbm(n, 1.5, 2) + 0.04 * pnoise(n, 0.7))[..., None] * np.ones(3)
    d = fd * face[..., None] + md * (1 - face[..., None])
    # height: concave joint 6 mm deep, slightly domed weathered faces, pores
    jprof = np.clip(dj / (jt * 0.5), 0, 1)
    h = np.where(face > 0.5, 0.75 + 0.25 * face + 0.03 * surf - 0.05 * spots, 0.15 + 0.35 * jprof ** 2 + 0.03 * grain)
    h = np.clip(h, 0, 1)
    nm = normal_from_height(wrapblur(h, 0.7), px, 0.006)
    rough = 0.80 + 0.05 * surf + 0.06 * (1 - face) + 0.04 * spots
    ao = cavity(h, 5) * (0.75 + 0.25 * face)
    return save('brick_kit', tile, nm, rough, ao, d=d, mask=face, extra={'kind': 'brick', 'module_m': [0.2, 0.2 / 3]})
LIB['brick_kit'] = brick_kit()

# ---------- brick pavers 200 x 100 mm, sand-swept 3 mm joints: running bond and 90-degree herringbone --------------
def pavers(name, pattern, n=1024, tile=1.0):
    px = tile / n
    u = 0.1 / px                                   # 100 mm in px
    yy, xx = np.mgrid[0:n, 0:n].astype(np.float64)
    if pattern == 'running':
        row = np.floor(yy / u).astype(int)
        xs = xx + (row % 2) * u
        cid = row * 1000 + np.floor(xs / (2 * u)).astype(int) % int(n / (2 * u))
        fx = xs % (2 * u); fy = yy % u
        dj = np.minimum(np.minimum(fx, 2 * u - fx), np.minimum(fy, u - fy))
    else:  # herringbone: 2:1 units on a 45-degree-free (axis-aligned 90-degree) herringbone, period 4u x 4u
        gx = xx / u; gy = yy / u
        k = np.floor(gx).astype(int); j = np.floor(gy).astype(int)
        s = (k - j) % 4                             # diagonal staircase index
        horiz = s < 2
        # horizontal units: cells s = 0 (left) + 1 (right); vertical units: s = 3 (top) + 2 (bottom, the cell below)
        x0 = np.where(horiz, k - s, k); y0 = np.where(horiz, j, j - (3 - s))
        lx = gx - x0; ly = gy - y0
        w = np.where(horiz, 2.0, 1.0); hgt = np.where(horiz, 1.0, 2.0)
        dj = np.minimum(np.minimum(lx, w - lx), np.minimum(ly, hgt - ly)) * u
        cid = (x0 % 64) * 64 + (y0 % 64) + horiz * 5000
    jt = 0.003 / px
    edge = fbm(n, 2.0, 2) * 0.8
    t = np.clip((dj - jt * 0.5 + edge) / 1.5, 0, 1)
    face = t * t * (3 - 2 * t)
    rr = np.random.default_rng(23)
    lut = rr.normal(0, 1, (int(cid.max()) + 1, 3))
    tone = lut[cid]
    surf = fbm(n, 6, 4); wear = fbm(n, n / 5, 3)
    v = 1 + 0.10 * tone[..., 0] + 0.05 * surf - 0.06 * np.clip(pnoise(n, 1.2) - 1.4, 0, 3) + 0.05 * wear
    hue = 0.025 * tone[..., 1]
    fd = np.dstack([v * (1 + hue), v * (1 - 0.2 * hue), v * (1 - hue)])
    md = np.ones((n, n, 3)) * (1 + 0.05 * pnoise(n, 0.8))[..., None]
    d = fd * face[..., None] + md * (1 - face[..., None])
    h = np.clip(0.3 + 0.65 * face + 0.03 * surf - 0.04 * (tone[..., 2] > 1.5) * face, 0, 1)   # some units sit lower
    nm = normal_from_height(wrapblur(h, 0.8), px, 0.004)
    rough = 0.80 + 0.05 * surf - 0.08 * wear + 0.1 * (1 - face)
    return save(name, tile, nm, rough, cavity(h, 4), d=d, mask=face, extra={'kind': 'paver'})
LIB['paver_running'] = pavers('paver_running', 'running')
LIB['paver_herring'] = pavers('paver_herring', 'herring')

# ---------- asphalt: dense-graded, light and dark aggregate in a black binder, worn lanes, faint seams -------------
def asphalt(n=1024, tile=2.0):
    px = tile / n
    base = 1 + 0.10 * fbm(n, n / 6, 3) + 0.05 * fbm(n, 12, 3)
    a1 = np.clip(pnoise(n, 0.9) - 1.0, 0, 3); a2 = np.clip(pnoise(n, 1.3) - 1.5, 0, 3); pits = np.clip(pnoise(n, 0.8) - 2.0, 0, 3)
    v = base * (1 + 0.55 * a1 - 0.3 * pits) * (1 + 0.9 * a2)
    hue = 0.02 * fbm(n, n / 8, 2)
    d = np.dstack([v * (1 + hue), v, v * (1 - hue)])
    h = np.clip(0.5 + 0.25 * a1 + 0.3 * a2 - 0.5 * pits + 0.05 * fbm(n, 3, 2), 0, 1)
    nm = normal_from_height(wrapblur(h, 0.6), px, 0.003)
    rough = 0.88 - 0.10 * a2 + 0.04 * fbm(n, 30, 2)
    return save('asphalt', tile, nm, rough, cavity(h, 3), d=d, extra={'kind': 'ground'})
LIB['asphalt'] = asphalt()

# ---------- broom-finished concrete (sidewalks, plaza slabs): broom striations along u, pinholes, soft mottling ----
def concrete_broom(n=512, tile=1.5):
    px = tile / n
    stri = pnoise(n, 0.7, aniso=(0.03, 1.0))
    mott = fbm(n, n / 5, 3); pin = np.clip(pnoise(n, 0.7) - 2.0, 0, 3)
    v = 1 + 0.06 * mott + 0.03 * stri - 0.15 * pin + 0.02 * pnoise(n, 0.6)
    d = np.dstack([v * 1.005, v, v * 0.99])
    h = np.clip(0.5 + 0.2 * stri - 0.5 * pin, 0, 1)
    nm = normal_from_height(h, px, 0.0006)
    rough = 0.86 + 0.04 * mott + 0.04 * stri
    return save('concrete_broom', tile, nm, rough, cavity(h, 2), d=d, extra={'kind': 'stone'})
LIB['concrete_broom'] = concrete_broom()

# ---------- flamed grey granite (steps, curbs, setts, caps): light grey with black mica and white quartz, rough ----
def granite_flamed(n=512, tile=0.6):
    px = tile / n
    a = pnoise(n, 1.3); b = pnoise(n, 1.9); f = pnoise(n, 1.0); m = fbm(n, n / 4, 3)
    v = np.ones((n, n)) * (1 + 0.05 * m)
    col = np.dstack([v, v * 0.995, v * 0.985])
    col = np.where((a > 1.0)[..., None], np.array([0.22, 0.21, 0.21]), col)
    col = np.where((b > 1.2)[..., None], np.array([1.35, 1.34, 1.32]), col)
    col = np.where((f > 1.8)[..., None], np.array([1.15, 1.02, 0.95]), col)
    col = col * (1 + 0.05 * pnoise(n, 0.6))[..., None]
    h = np.clip(0.5 + 0.25 * pnoise(n, 0.9) + 0.1 * (b > 1.2) - 0.1 * (a > 1.0), 0, 1)
    nm = normal_from_height(wrapblur(h, 0.5), px, 0.0007)
    rough = 0.72 + 0.05 * pnoise(n, 1.0) - 0.1 * (b > 1.2)
    return save('granite_flamed', tile, nm, rough, cavity(h, 2), d=col, extra={'kind': 'stone'})
LIB['granite_flamed'] = granite_flamed()

# ---------- speckled precast / cast stone (Snell, Curry, Egan): fine dark and light aggregate, sand-blasted ---------
def precast_speck(n=512, tile=1.0):
    px = tile / n
    m1 = fbm(n, n / 5, 4); m2 = fbm(n, 3, 3)
    dk = np.clip(pnoise(n, 0.8) - 1.4, 0, 3); lt = np.clip(pnoise(n, 0.9) - 1.6, 0, 3); pr = np.clip(pnoise(n, 0.7) - 2.2, 0, 3)
    v = 1 + 0.035 * m1 + 0.02 * m2 - 0.22 * dk + 0.10 * lt - 0.2 * pr
    d = np.dstack([v * 1.004, v, v * 0.99])
    h = np.clip(0.55 + 0.15 * m2 + 0.12 * dk + 0.08 * lt - 0.6 * pr, 0, 1)
    nm = normal_from_height(wrapblur(h, 0.5), px, 0.0009)
    rough = 0.82 + 0.04 * m1 + 0.05 * pr
    return save('precast_speck', tile, nm, rough, cavity(h, 2), d=d, extra={'kind': 'stone'})
LIB['precast_speck'] = precast_speck()

# ---------- shredded bark mulch: elongated chips, dark gaps ----------
def mulch(n=512, tile=1.0):
    px = tile / n
    yy, xx = np.mgrid[0:n, 0:n]
    h = np.zeros((n, n)); d = np.ones((n, n, 3)) * np.array([0.35, 0.3, 0.27])
    rr = np.random.default_rng(31)
    for i in range(5000):
        cx, cy = rr.uniform(0, n, 2); L_ = rr.uniform(6, 22) * n / 512; W_ = rr.uniform(1.5, 4.5) * n / 512
        ang = rr.uniform(0, np.pi); ca, sa = np.cos(ang), np.sin(ang)
        x0, x1 = int(cx - L_), int(cx + L_) + 1; y0, y1 = int(cy - L_), int(cy + L_) + 1
        ys, xs = np.mgrid[y0:y1, x0:x1]
        dx = xs - cx; dy = ys - cy
        u = dx * ca + dy * sa; v_ = -dx * sa + dy * ca
        e = 1 - (u / L_) ** 2 - (v_ / W_) ** 2
        msk = e > 0
        hh = 0.2 + 0.8 * np.sqrt(np.clip(e, 0, 1)) * rr.uniform(0.5, 1.0) + 0.0005 * i / 5000
        yi = ys[msk] % n; xi = xs[msk] % n
        upd = hh[msk] > h[yi, xi]
        tone = rr.uniform(0.75, 1.5) * np.array([1.0, rr.uniform(0.78, 0.9), rr.uniform(0.6, 0.78)])
        h[yi[upd], xi[upd]] = hh[msk][upd]; d[yi[upd], xi[upd]] = tone
    d = d * (0.35 + 0.65 * np.clip(h, 0, 1))[..., None] * (1 + 0.15 * pnoise(n, 0.7, aniso=(0.3, 1.0)))[..., None]
    nm = normal_from_height(wrapblur(h, 0.7), px, 0.01)
    rough = 0.9 + 0.05 * pnoise(n, 3)
    return save('mulch', tile, nm, rough, cavity(h, 3) * (0.5 + 0.5 * h), d=d, extra={'kind': 'ground'})
LIB['mulch'] = mulch()

# ---------- mown lawn (winter-ish mix of green and straw blades) ----------
def lawn(n=512, tile=1.0):
    px = tile / n
    b1 = pnoise(n, 0.7, aniso=(1.0, 0.35)); b2 = pnoise(n, 0.7, aniso=(0.35, 1.0)); clump = fbm(n, n / 10, 3); bare = fbm(n, n / 4, 2)
    blade = np.maximum(b1, b2)
    v = 0.75 + 0.25 * np.clip(blade, -1.5, 2) + 0.12 * clump
    straw = np.clip(pnoise(n, 0.8) - 1.2, 0, 2) * 0.6 + np.clip(bare - 0.8, 0, 1) * 0.5
    g = np.dstack([v * 0.9, v * 1.05, v * 0.75])
    s = np.dstack([v * 1.25, v * 1.1, v * 0.75])
    d = g * (1 - straw[..., None]) + s * straw[..., None]
    h = np.clip(0.5 + 0.3 * blade + 0.1 * clump, 0, 1)
    nm = normal_from_height(h, px, 0.004)
    rough = 0.9 + 0.04 * blade
    return save('lawn', tile, nm, rough, cavity(h, 2) * (0.8 + 0.2 * h), d=d, extra={'kind': 'ground'})
LIB['lawn'] = lawn()

json.dump(LIB, open(f'{OUT}/library.json', 'w'), indent=1)
print('wrote', OUT)
