"""Low-poly shrub / grass masses with a leafy alpha-cut atlas, shared by the rail-side builders
(build_service_road.py, build_footbridge.py, site-robinson-lane/build_blend.py). Procedural only (no photo pixels).

Atlas (UV space, v up), 1024 x 1024 RGBA:
  A [0.0,0.5]x[0.5,1.0]  dense opaque leaf mass (shrub cores)
  B [0.5,1.0]x[0.5,1.0]  ragged leaf cluster, alpha-cut (shrub shells / cards -> jagged leafy silhouette)
  C [0.0,0.5]x[0.0,0.5]  ornamental grass / lily tuft, alpha-cut blades
  D [0.5,1.0]x[0.0,0.5]  lighter, looser cluster (hydrangea / hosta / young shrub), alpha-cut
Geometry is returned as faces in GAME coordinates (x east, y up, z south): [(pts[(x,y,z)...], uvs[(u,v)...]), ...].
One merged mesh per material: every shrub of a module = 1 draw call (material must be alpha MASK, double sided)."""
import math, random

REG = {'A': (0.0, 0.5, 0.5, 1.0), 'B': (0.5, 1.0, 0.5, 1.0), 'C': (0.0, 0.5, 0.0, 0.5), 'D': (0.5, 1.0, 0.0, 0.5)}
PAD = 0.012


def ruv(reg, s, t):
    u0, u1, v0, v1 = REG[reg]
    return (u0 + PAD + (u1 - u0 - 2 * PAD) * s, v0 + PAD + (v1 - v0 - 2 * PAD) * t)


# ------------------------------------------------------------------ texture
def gen_atlas(path, seed=5):
    from PIL import Image, ImageDraw, ImageFilter
    R = random.Random(seed)
    S = 1024
    im = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    greens = [(46, 78, 34), (58, 96, 40), (72, 112, 48), (86, 128, 56), (40, 66, 30), (98, 140, 62), (64, 104, 52)]

    def leaf(cx, cy, r, ang, col):
        # pointed oval leaf with a darker midrib
        pts = []
        for k in range(10):
            t = 2 * math.pi * k / 10
            rr = r * (1.0 if math.cos(t) > 0 else 0.75) * (0.45 + 0.55 * abs(math.cos(t))) ** 0.3
            x, y = math.cos(t) * rr, math.sin(t) * rr * 0.48
            pts.append((cx + x * math.cos(ang) - y * math.sin(ang), cy + x * math.sin(ang) + y * math.cos(ang)))
        d.polygon(pts, fill=col + (255,))
        dk = tuple(max(0, c - 22) for c in col)
        d.line([(cx - math.cos(ang) * r * 0.7, cy - math.sin(ang) * r * 0.7), (cx + math.cos(ang) * r * 0.8, cy + math.sin(ang) * r * 0.8)], fill=dk + (255,), width=1)

    def box_of(reg):
        u0, u1, v0, v1 = REG[reg]
        return int(u0 * S), int((1 - v1) * S), int(u1 * S), int((1 - v0) * S)  # x0, y0, x1, y1 (image space)

    # A: opaque dense mass
    x0, y0, x1, y1 = box_of('A')
    d.rectangle([x0, y0, x1, y1], fill=(34, 56, 26, 255))
    for _ in range(5200):
        cx, cy = R.uniform(x0 - 6, x1 + 6), R.uniform(y0 - 6, y1 + 6)
        shade = (cy - y0) / (y1 - y0)   # darker towards the bottom of the region (= bottom of the shrub)
        g = R.choice(greens); g = tuple(int(c * (1.12 - 0.35 * shade)) for c in g)
        leaf(cx, cy, R.uniform(5, 11), R.uniform(0, math.pi), g)
    # B / D: ragged clusters, alpha cut by an irregular radial envelope
    for reg, cols, big in (('B', greens, 1.0), ('D', [(92, 140, 60), (112, 158, 70), (128, 170, 84), (80, 124, 54), (150, 184, 96)], 0.9)):
        x0, y0, x1, y1 = box_of(reg)
        cx0, cy0 = (x0 + x1) / 2, (y0 + y1) / 2
        W = (x1 - x0) / 2
        lobes = [(R.uniform(0, 2 * math.pi), R.uniform(0.12, 0.34)) for _ in range(13)]

        def env(ang):
            e = 0.6
            for a, h in lobes:
                e += h * max(0.0, math.cos(ang - a)) ** 6
            return min(0.97, e)
        for _ in range(3400):
            ang = R.uniform(0, 2 * math.pi)
            rr = W * env(ang) * math.sqrt(R.random())
            cx, cy = cx0 + math.cos(ang) * rr, cy0 + math.sin(ang) * rr * 0.95 + W * 0.04
            dy = (cy - y0) / (y1 - y0)
            g = R.choice(cols); g = tuple(min(255, int(c * (1.15 - 0.4 * dy))) for c in g)
            leaf(cx, cy, R.uniform(6, 13) * big, R.uniform(0, math.pi), g)
        # a few dark twigs showing through near the bottom
        for _ in range(14):
            a = R.uniform(-0.6, 0.6); L = R.uniform(0.3, 0.6) * W
            d.line([(cx0 + R.uniform(-20, 20), y1 - 6), (cx0 + math.sin(a) * L, y1 - 6 - math.cos(a) * L)], fill=(58, 46, 34, 255), width=2)
    # C: grass / lily tuft (blades from the bottom centre)
    x0, y0, x1, y1 = box_of('C')
    bx = (x0 + x1) / 2
    for _ in range(150):
        a = R.uniform(-0.9, 0.9); L = (y1 - y0) * R.uniform(0.45, 0.96); w = R.uniform(6.0, 11.0)
        col = R.choice([(88, 126, 52), (106, 142, 60), (124, 150, 70), (74, 110, 46), (140, 160, 84)])
        sx = bx + R.uniform(-40, 40)
        pts = []
        for k in range(9):
            t = k / 8.0
            bend = a * t * t * 1.4
            pts.append((sx + math.sin(bend) * L * t, y1 - 2 - math.cos(bend) * L * t))
        left = [(p[0] - w * (1 - k / 8.0) / 2, p[1]) for k, p in enumerate(pts)]
        right = [(p[0] + w * (1 - k / 8.0) / 2, p[1]) for k, p in enumerate(pts)]
        d.polygon(left + right[::-1], fill=col + (255,))
    im = im.filter(ImageFilter.SMOOTH)
    # hard alpha (mask) after the smoothing so the cut stays crisp
    r, g, b, a = im.split()
    a = a.point(lambda v: 255 if v > 110 else 0)
    im = Image.merge('RGBA', (r, g, b, a))
    # bleed colour into the transparent texels (avoids dark fringes when mip-mapped)
    base = im.copy()
    for _ in range(4):
        blur = base.filter(ImageFilter.MaxFilter(5))
        base = Image.composite(base, blur, base.split()[3])
    rr, gg, bb, _ = base.split()
    out = Image.merge('RGBA', (rr, gg, bb, a))
    # palette PNG (64 colours + binary alpha) keeps the GLB small
    out.quantize(64, method=Image.Quantize.FASTOCTREE).save(path, optimize=True)


# ------------------------------------------------------------------ geometry
def shrub(cx, cz, y0, r, h, R, kind='B'):
    """A merged low-poly shrub: a slightly jittered opaque leafy core (region A, continuous lat/long mapping) wrapped in
    5 crossed / tilted alpha-cut leaf-cluster cards (region B or D) that give it a ragged, leafy outline.
    kind: 'B' dark leafy shrub, 'D' lighter / looser. Returns faces (game coords)."""
    F = []
    nu, nv = 8, 4
    rot = R.uniform(0, 2 * math.pi)
    jit = [[R.uniform(0.9, 1.1) for _ in range(nu)] for _ in range(nv)]
    k = 0.82                                                # core sits inside the cards' envelope

    def P(i, j):
        if j >= nv:
            return (cx, y0 + h * k, cz)
        lat = (j / nv) * (math.pi / 2) - 0.12
        lon = rot + 2 * math.pi * (i % nu) / nu
        jj = jit[j][i % nu]
        rr = r * k * math.cos(lat) * jj
        return (cx + rr * math.cos(lon), y0 + max(0.0, h * k * math.sin(lat) * jj), cz + rr * math.sin(lon))
    for j in range(nv):
        for i in range(nu):
            if j == nv - 1:
                pts = [P(i, j), P(i + 1, j), P(0, nv)]
                uv = [ruv('A', i / nu, j / nv), ruv('A', (i + 1) / nu, j / nv), ruv('A', (i + 0.5) / nu, 1.0)]
            else:
                pts = [P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)]
                uv = [ruv('A', i / nu, j / nv), ruv('A', (i + 1) / nu, j / nv), ruv('A', (i + 1) / nu, (j + 1) / nv), ruv('A', i / nu, (j + 1) / nv)]
            F.append((pts, uv))
    for c in range(5):                                       # crossed cards (3 upright, 2 leaning) -> leafy silhouette
        a = rot + c * math.pi / 3 + R.uniform(-0.2, 0.2)
        lean = 0.0 if c < 3 else R.uniform(0.35, 0.6) * (1 if c == 3 else -1)
        w = r * R.uniform(1.1, 1.3); hh = h * R.uniform(1.05, 1.2)
        dx, dz = math.cos(a) * w, math.sin(a) * w
        ox, oz = -math.sin(a) * lean * hh, math.cos(a) * lean * hh      # top edge pushed sideways for leaning cards
        b0 = y0 - 0.05
        pts = [(cx - dx, b0, cz - dz), (cx + dx, b0, cz + dz), (cx + dx + ox, b0 + hh, cz + dz + oz), (cx - dx + ox, b0 + hh, cz - dz + oz)]
        F.append((pts, [ruv(kind, 0, 0), ruv(kind, 1, 0), ruv(kind, 1, 1), ruv(kind, 0, 1)]))
    return F


def tuft(cx, cz, y0, w, h, R):
    """ornamental grass / day-lily tuft: 3 crossed alpha cards (region C)"""
    F = []
    rot = R.uniform(0, math.pi)
    for k in range(3):
        a = rot + k * math.pi / 3
        dx, dz = math.cos(a) * w / 2, math.sin(a) * w / 2
        pts = [(cx - dx, y0, cz - dz), (cx + dx, y0, cz + dz), (cx + dx, y0 + h, cz + dz), (cx - dx, y0 + h, cz - dz)]
        F.append((pts, [ruv('C', 0, 0), ruv('C', 1, 0), ruv('C', 1, 1), ruv('C', 0, 1)]))
    return F


def inside(poly, x, z):
    c = False
    n = len(poly)
    for i in range(n):
        (x1, z1), (x2, z2) = poly[i], poly[(i + 1) % n]
        if (z1 > z) != (z2 > z) and x < (x2 - x1) * (z - z1) / ((z2 - z1) or 1e-9) + x1:
            c = not c
    return c


def dist_edge(poly, x, z):
    best = 1e9
    n = len(poly)
    for i in range(n):
        (x1, z1), (x2, z2) = poly[i], poly[(i + 1) % n]
        dx, dz = x2 - x1, z2 - z1; L2 = dx * dx + dz * dz or 1e-9
        t = max(0, min(1, ((x - x1) * dx + (z - z1) * dz) / L2))
        best = min(best, math.hypot(x - x1 - dx * t, z - z1 - dz * t))
    return best


def fill_bed(poly, y0, R, density=0.55, rmin=0.45, rmax=0.9, hmul=(0.8, 1.25), grass=0.25, light=0.25, margin=0.25, avoid=()):
    """scatter shrubs / tufts inside a 2D polygon [(x, z)...] (game coords); density = shrubs per m^2 of 1 m radius"""
    xs = [p[0] for p in poly]; zs = [p[1] for p in poly]
    area = 0.0
    for i in range(len(poly)):
        area += poly[i][0] * poly[(i + 1) % len(poly)][1] - poly[(i + 1) % len(poly)][0] * poly[i][1]
    area = abs(area) / 2
    n = int(area * density / (3.14 * ((rmin + rmax) / 2) ** 2) * 2.2) + 1
    placed, F = [], []
    tries = 0
    while len(placed) < n and tries < n * 30:
        tries += 1
        x, z = R.uniform(min(xs), max(xs)), R.uniform(min(zs), max(zs))
        if not inside(poly, x, z):
            continue
        r = R.uniform(rmin, rmax)
        if dist_edge(poly, x, z) < min(r * 0.6, 0.6) + margin * 0.2:
            continue
        if any(math.hypot(x - ax, z - az) < ar for ax, az, ar in avoid):
            continue
        if any(math.hypot(x - px, z - pz) < (r + pr) * 0.72 for px, pz, pr in placed):
            continue
        placed.append((x, z, r))
        q = R.random()
        if q < grass:
            F += tuft(x, z, y0, r * 2.0, R.uniform(0.6, 1.1) * r * 1.6, R)
        else:
            F += shrub(x, z, y0, r, r * R.uniform(*hmul), R, 'D' if q > 1 - light else 'B')
    return F
