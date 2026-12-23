"""treekit: shared headless-bpy kit for winter trees, conifers and shrubs.

Run inside Blender (headless: blender -b --python your_script.py). Everything one batch builds becomes ONE mesh
object with TWO materials for the whole kit:
  treekit_bark  opaque, vertex colour 'Col' (trunks, branches, shrub cores)
  treekit_twig  alpha-clipped (cutoff 0.5), double-sided cards on one shared 1024² atlas 'treekit_atlas' (packed into the .blend)
                tiles: bare twigs | conifer spray (dark green) | larch sprays (gold-tan, rusty brown) | evergreen leaves
So a whole site's planting costs two draw calls.

API
    import sys; sys.path.insert(0, '<repo>/tools/blender'); import treekit
    kb = treekit.Batch('site_trees')                     # accumulator; materials + atlas are created once per .blend
    kb.bare_tree(seed, height, dbh=0.15, form='oval', loc=(x, y, z), bark=None)
        form: 'oval'      young street tree / maple, single trunk, oval crown
              'vase'      elm / honey locust: low fork, upswept limbs, broad open crown
              'multistem' birch / serviceberry clump, 3-5 stems from the ground
              'columnar'  narrow upright (pear / hornbeam 'Fastigiata')
        dbh: trunk diameter at breast height in m (0.06-0.10 young, 0.3-0.6 mature); scales trunk and limbs.
        bark: optional sRGB hex ('#d8d4cc' for birch); default grey-brown.
        crown_base (alias clear_trunk): height in m where branching starts (clear trunk below), e.g. 8.0 for a
              mature street oak / elm with a 0.6 m trunk; default = the form's own fraction of the height.
    kb.conifer(seed, height, kind='spruce', loc=...)     kind: 'spruce' | 'fir' | 'larch_gold' | 'larch_winter' | 'yew'
        larch_gold: open, see-through whorls, muted gold-tan; larch_winter: same form, rusty brown (dawn redwood
        in winter). Aliases: 'larch' -> larch_gold, 'dawn_redwood' -> larch_winter.
        irregular whorls of drooping, crossed branch cards (no stacked cones).
    kb.shrub(seed, kind='boxwood', size=1.0, loc=...)    kind: 'rhodo' | 'boxwood' | 'winter_bare'; size = height in m
    leaf_tint (optional, shrub() and conifer()): sRGB (r, g, b) 0-1 = mean colour of the evergreen leaf cards, e.g.
        (0.24, 0.31, 0.16) for a mid-dark olive rhododendron; or a list of such tuples, one picked per card (a few
        yellowish ones for a sun-bleached shrub). Cards get a little brightness jitter (lighter on top) and the shrub
        core follows the tint. Omitted = the stock colours (unchanged). Works on the 'leaf' tile (rhodo, boxwood, yew)
        at any brightness; on the spray / larch tiles it can only darken.
    ob = kb.build(collection=None, name=None)            -> bpy object (one mesh, both materials); returns None if empty
    kb.tris                                              triangle count so far
Seasons (optional, all off by default; the defaults above are unchanged):
    kb = treekit.Batch('site_trees', leaves=True)        season-aware export: every twig card of a deciduous plant
        (bare_tree, shrub 'winter_bare') gets (LEAF_P = 60 %) a hexagonal leaf-clump card in its upper part, on a THIRD
        material 'leaf_treekit' (alpha-tested MASK, depth write; own 512^2 alpha image 'treekit_leaf_v2', summer green; vertex colour = brightness jitter, lighter on top;
        custom prop neuSeason='leaf'). glTF exports it as its own primitive, so the game can hide it in winter and
        swap its texture per season (src/world/lib/seasonal.js: any material named 'leaf_*'). Bark and twig geometry
        are identical to a leaves=False batch (the leaf cards use their own random stream). ~+25 % triangles, but
        ~1/3 of the v1 leaf-card area (tight hexagon over a dense clump), so cheap in fill rate.
        Per-plant colour key: the leaf cards of one plant (bare_tree / shrub call) share a key k = 0..LEAF_KEYS-1
        stored as a whole-number offset of U (card U spans k+0.01 .. k+0.99 of the image; the image repeats, so it renders the
        same); the game reads floor(U) for per-tree hue variation (key 0 = untinted; cards made outside a plant
        call, e.g. by site scripts that drive _limb directly, get key 0).
    kb.bare_tree(..., lod=1)                             cheaper far model: 2 branch levels instead of 3, thinner
        tubes, bigger twig cards (~50 % of the triangles); lod=0 (default) is the normal tree.
Coordinates are Blender's (Z up, metres); loc is the base of the trunk / shrub. Same seed = same plant.
Budgets: bare_tree ~1.2-3k tris (grows with height / form), conifer ~1-2.5k, shrub ~0.2-0.8k.
Self-test: blender -b --python tools/blender/treekit.py  (prints per-plant triangle counts).
"""
import math, random

try:
    import bpy
except ImportError:          # importable outside Blender for the geometry code
    bpy = None

ATLAS = 1024
ATLAS_NAME = 'treekit_atlas_v3'     # v2: leaf tile drawn brighter, untinted leaf cards carry LEAF_STOCK so they look as before;
                                    # v3: lighter grey-brown twigs, tile colour bled into transparent texels (no black mip fringe)
ALPHA_CUTOFF = 0.5                  # glTF alphaCutoff of treekit_twig (0.3 tested: crowns turn into solid grey clouds)
LEAF_BASE = (0.72, 0.72, 0.36)      # sRGB mean of the leaf tile (v1 drew 0.09, 0.19, 0.08): light and neutral so that
                                    # tints (vertex colour = multiplier, exported as 8-bit 0-1) reach yellow-green too
SPRAY_BASE = (0.10, 0.20, 0.10)
TILE = {'twig': (0.0, 0.5, 0.5, 1.0), 'spray': (0.5, 0.5, 1.0, 1.0), 'larch': (0.0, 0.0, 0.25, 0.5), 'larch_w': (0.25, 0.0, 0.5, 0.5),
        'leaf': (0.5, 0.0, 1.0, 0.5)}   # the two larch tiles are half-width (drawn x-compressed, cards stretch them back)


def _lin(hexs):
    h = hexs.lstrip('#'); c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return _lin3(c)


def _lin3(c):
    return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c)


def _ratio(target, base): return tuple(a / b for a, b in zip(_lin3(target), _lin3(base)))
LEAF_STOCK = _ratio((0.09, 0.19, 0.08), LEAF_BASE)     # vertex colour that reproduces the v1 leaf colour


def _n(v):
    l = math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]) or 1.0
    return (v[0] / l, v[1] / l, v[2] / l)


def _cross(a, b): return (a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0])
def _add(a, b, s=1.0): return (a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s)


def _perp(d):
    ref = (0.0, 0.0, 1.0) if abs(d[2]) < 0.9 else (1.0, 0.0, 0.0)
    a = _n(_cross(d, ref)); return a, _cross(d, a)


# ------------------------------------------------------------------ atlas (procedural, numpy, drawn once)
def _atlas_pixels():
    import numpy as np
    img = np.zeros((ATLAS, ATLAS, 4), np.float32)
    T = ATLAS // 2

    TW = [T]                                                # current tile width (half for the larch tiles)

    def stamp(ox, oy, x, y, r, col):
        x0, x1, y0, y1 = int(x - r - 1), int(x + r + 2), int(y - r - 1), int(y + r + 2)
        x0, y0 = max(x0, 0), max(y0, 0); x1, y1 = min(x1, TW[0]), min(y1, T)
        if x1 <= x0 or y1 <= y0: return
        yy, xx = np.mgrid[y0:y1, x0:x1]
        m = (xx - x) ** 2 + (yy - y) ** 2 <= r * r
        sub = img[oy + y0:oy + y1, ox + x0:ox + x1]
        sub[m] = col

    def line(ox, oy, a, b, r0, r1, col):
        L = math.hypot(b[0] - a[0], b[1] - a[1]); n = max(2, int(L / 0.8))
        for k in range(n + 1):
            t = k / n; stamp(ox, oy, a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, r0 + (r1 - r0) * t, col)

    rr = random.Random(7)
    # tile 'twig' (top-left; image rows go top->bottom, v=1 is row 0): fan of fine branching twigs from bottom centre
    ox, oy = 0, 0
    def twig(p, ang, L, r, lv):
        e = (p[0] + math.cos(ang) * L, p[1] - math.sin(ang) * L)
        c = 0.34 + rr.uniform(-0.04, 0.04)                 # light grey-brown winter twigs (dark ones read as black speckle at range)
        line(ox, oy, p, e, r, max(0.9, r * 0.6), (c * 1.05, c * 0.93, c * 0.85, 1.0))
        if lv > 0:
            for k in range(rr.choice((2, 3))):
                twig(_lerp2(p, e, rr.uniform(0.45, 1.0)), ang + rr.uniform(-0.75, 0.75), L * rr.uniform(0.45, 0.7), max(0.9, r * 0.62), lv - 1)
        else:
            for k in range(rr.randint(2, 4)):   # buds / short spurs
                q = _lerp2(p, e, rr.uniform(0.3, 1.0)); a2 = ang + rr.uniform(-1.0, 1.0)
                line(ox, oy, q, (q[0] + math.cos(a2) * 9, q[1] - math.sin(a2) * 9), 0.9, 0.9, (0.36, 0.32, 0.29, 1.0))
    for k in range(5):
        twig((T / 2 + rr.uniform(-20, 20), T - 4), math.pi / 2 + rr.uniform(-0.55, 0.55), T * rr.uniform(0.42, 0.55), 3.2, 4)

    # sprays (conifers): branchlets from the bottom centre fanning up the tile (card 'up' = along the branch),
    # dense short needles either side; tiles 'spray' (dark blue-green) and 'larch' (gold-tan, sparser)
    _line0 = line

    def spray(ox, oy, base, var, density, nl, nb=5, sx=1.0, rn=(1.7, 1.1), fan=0.28):
        TW[0] = int(T * sx)
        X = lambda q: (TW[0] / 2 + (q[0] - T / 2) * sx, q[1])          # x-compress about the tile centre
        def line(ox_, oy_, a, b, r0, r1, col): _line0(ox_, oy_, X(a), X(b), r0, r1, col)
        for s in range(nb):
            ang = math.pi / 2 + (s - (nb - 1) / 2) * fan + rr.uniform(-0.08, 0.08); p = (T / 2 + rr.uniform(-6, 6), T - 6)
            L = T * (0.92 if s == 2 else rr.uniform(0.6, 0.8)); pts = [p]; bend = rr.uniform(-0.25, 0.25)
            for k in range(1, 9):
                a = ang + bend * k / 8; q = pts[-1]; pts.append((q[0] + math.cos(a) * L / 8, q[1] - math.sin(a) * L / 8))
            for i, (a, b) in enumerate(zip(pts, pts[1:])):
                line(ox, oy, a, b, 2.6 - i * 0.2, 2.2 - i * 0.2, tuple(c * 0.7 for c in base) + (1.0,))
                d = (b[0] - a[0], b[1] - a[1]); dl = math.hypot(*d) or 1; d = (d[0] / dl, d[1] / dl)
                for k in range(density):
                    q = _lerp2(a, b, rr.random()); side = rr.choice((-1, 1)); tl = rr.uniform(0.5, 1.0) * nl * (1 - i / 12)
                    nx, ny = -d[1] * side, d[0] * side
                    e = (q[0] + (nx * 0.85 + d[0] * 0.5) * tl, q[1] + (ny * 0.85 + d[1] * 0.5) * tl)
                    c = tuple(max(0, min(1, x + rr.uniform(-var, var))) for x in base)
                    line(ox, oy, q, e, rn[0], rn[1], c + (1.0,))
        TW[0] = T
    spray(T, 0, (0.10, 0.20, 0.10), 0.04, 44, 30)          # spruce / fir: dark blue-green
    # larch / dawn redwood: open, see-through sprays (few short needles); muted gold-tan (late autumn) and
    # rusty brown (winter: dawn redwood's russet branchlets)
    spray(0, T, (0.47, 0.40, 0.27), 0.06, 20, 26, nb=5, sx=0.5, rn=(1.6, 1.0), fan=0.36)
    spray(T // 2, T, (0.36, 0.24, 0.17), 0.05, 18, 24, nb=5, sx=0.5, rn=(1.6, 1.0), fan=0.36)

    # tile 'leaf' (bottom-right): overlapping elliptic evergreen leaves (rhodo / boxwood / yew)
    ox, oy = T, T
    for k in range(1400):
        x, y = rr.uniform(12, T - 12), rr.uniform(12, T - 12)
        if math.hypot(x - T / 2, y - T / 2) > T * 0.44: continue          # keeps every leaf inside the tile
        a = rr.uniform(0, math.pi); L, W = rr.uniform(9, 17), rr.uniform(3.5, 6)
        g = rr.uniform(0.75, 1.15); col = (LEAF_BASE[0] * g, LEAF_BASE[1] * g, LEAF_BASE[2] * g, 1.0)
        ca, sa = math.cos(a), math.sin(a)
        x0, x1, y0, y1 = int(x - L), int(x + L + 1), int(y - L), int(y + L + 1)
        yy, xx = np.mgrid[y0:y1, x0:x1]
        u = ((xx - x) * ca + (yy - y) * sa) / L; v = (-(xx - x) * sa + (yy - y) * ca) / W
        m = u * u + v * v <= 1.0
        img[oy + y0:oy + y1, ox + x0:ox + x1][m] = col
    # bleed each tile's mean colour into its transparent texels: mipmaps then average toward the twig colour, not black
    for (x0, y0, x1, y1) in ((0, 0, T, T), (T, 0, 2 * T, T), (0, T, T // 2, 2 * T), (T // 2, T, T, 2 * T), (T, T, 2 * T, 2 * T)):
        sub = img[y0:y1, x0:x1]; m = sub[..., 3] > 0.5
        if m.any(): sub[~m, :3] = sub[m, :3].mean(axis=0)
    return np.flipud(img)                                   # Blender pixels start at the bottom row


def _lerp2(a, b, t): return (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)


_MATS = {}


def materials():
    """(bark, twig) materials, created once per .blend (the atlas image is generated and packed)."""
    if 'bark' in _MATS and _MATS['bark'].name in bpy.data.materials:
        return _MATS['bark'], _MATS['twig']
    bark = bpy.data.materials.get('treekit_bark') or bpy.data.materials.new('treekit_bark')
    bark.use_nodes = True; nt = bark.node_tree; bs = nt.nodes['Principled BSDF']
    bs.inputs['Roughness'].default_value = 0.92; bs.inputs['Metallic'].default_value = 0.0
    ca = nt.nodes.new('ShaderNodeVertexColor'); ca.layer_name = 'Col'; nt.links.new(ca.outputs['Color'], bs.inputs['Base Color'])
    twig = bpy.data.materials.get('treekit_twig') or bpy.data.materials.new('treekit_twig')
    twig.use_nodes = True; nt = twig.node_tree; bs = nt.nodes['Principled BSDF']
    bs.inputs['Roughness'].default_value = 0.85; bs.inputs['Metallic'].default_value = 0.0
    im = bpy.data.images.get(ATLAS_NAME)
    if im is None:
        im = bpy.data.images.new(ATLAS_NAME, ATLAS, ATLAS, alpha=True)
        im.pixels.foreach_set(_atlas_pixels().ravel())
        im.file_format = 'PNG'; im.pack()
    tx = nt.nodes.new('ShaderNodeTexImage'); tx.image = im
    # atlas x vertex colour 'Col' (white on twig / spray / larch cards; LEAF_STOCK or the leaf_tint on leaf cards)
    cv = nt.nodes.new('ShaderNodeVertexColor'); cv.layer_name = 'Col'
    mx = nt.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; mx.inputs['Factor'].default_value = 1.0
    nt.links.new(tx.outputs['Color'], mx.inputs['A']); nt.links.new(cv.outputs['Color'], mx.inputs['B'])
    nt.links.new(mx.outputs['Result'], bs.inputs['Base Color'])
    # alpha clip (glTF MASK, alphaCutoff = ALPHA_CUTOFF) as 1 - (alpha < cutoff)
    lt = nt.nodes.new('ShaderNodeMath'); lt.operation = 'LESS_THAN'; lt.inputs[1].default_value = ALPHA_CUTOFF
    iv = nt.nodes.new('ShaderNodeMath'); iv.operation = 'SUBTRACT'; iv.inputs[0].default_value = 1.0
    nt.links.new(tx.outputs['Alpha'], lt.inputs[0]); nt.links.new(lt.outputs[0], iv.inputs[1]); nt.links.new(iv.outputs[0], bs.inputs['Alpha'])
    twig.use_backface_culling = False
    _MATS['bark'], _MATS['twig'] = bark, twig
    return bark, twig


LEAF_IMG = 512
LEAF_NAME = 'treekit_leaf_v2'      # v2: dense clump on a hexagonal card (v1: sparse fan on a big quad)
LEAF_P = 0.6                         # share of twig cards that carry a leaf card
LEAF_K = (1.0, 1.18)                 # leaf card size / twig card size
# card outline (uv): hexagon around the clump circle (r 0.45 touches its slanted edges): 75 % of the quad in 4 tris
LEAF_OCT = [(0.25, 0.0), (0.75, 0.0), (1.0, 0.5), (0.75, 1.0), (0.25, 1.0), (0.0, 0.5)]
LEAF_KEYS = 8                        # per-plant colour keys on leaf cards (U offset, see Seasons)


def _leaf_pixels():
    """leaf-clump card image (season export, v2): a dense lobed clump of small elliptic leaves inside a circle of
    radius 0.45 (it fits the hexagonal leaf card, ~62 % of the card opaque against ~22 % of the v1 quad), a few twigs
    under it; summer mid green, leaves lit toward their tips; transparent texels carry the mean colour (no dark mip
    fringe). The game repaints it per season (src/world/lib/seasonal.js), Blender shows summer."""
    import numpy as np
    S = LEAF_IMG; img = np.zeros((S, S, 4), np.float32); rr = random.Random(23); c = S / 2; R = 0.45 * S
    yy, xx = np.mgrid[0:S, 0:S]

    def ell(x, y, L, W, a, col):
        ca, sa = math.cos(a), math.sin(a); Rb = int(L) + 2
        x0, x1, y0, y1 = max(0, int(x) - Rb), min(S, int(x) + Rb + 1), max(0, int(y) - Rb), min(S, int(y) + Rb + 1)
        if x1 <= x0 or y1 <= y0: return
        u = ((xx[y0:y1, x0:x1] - x) * ca + (yy[y0:y1, x0:x1] - y) * sa) / L; v = (-(xx[y0:y1, x0:x1] - x) * sa + (yy[y0:y1, x0:x1] - y) * ca) / W
        m = u * u + v * v <= 1.0
        sh = (0.85 + 0.25 * np.clip(u, -1, 1))[m]
        img[y0:y1, x0:x1][m] = np.stack([col[0] * sh, col[1] * sh, col[2] * sh, np.ones_like(sh)], -1)
    for k in range(6):                                   # twigs from the bottom centre (rows top-down here)
        a = math.pi / 2 + rr.uniform(-0.9, 0.9); L = R * rr.uniform(0.7, 1.0); n = 60
        for i in range(n + 1):
            t = i / n; x = c + math.cos(a) * L * t; y = c + R * 0.95 - math.sin(a) * L * t * 1.1
            ell(x, y, 3.2 * (1 - 0.6 * t) + 1, 3.2 * (1 - 0.6 * t) + 1, 0, (0.30, 0.26, 0.22))
    lobes = [(c + math.cos(t) * R * 0.45, c + math.sin(t) * R * 0.42, rr.uniform(0.2, 0.27) * S) for t in [rr.uniform(0, 6.28) for _ in range(5)]] + [(c, c - R * 0.1, 0.24 * S)]
    for k in range(1300):                                # leaves around the lobe centres, clipped to the circle
        lx, ly, sg = lobes[k % len(lobes)]; x, y = rr.gauss(lx, sg * 0.55), rr.gauss(ly, sg * 0.55)
        r = math.hypot(x - c, y - c); th = math.atan2(y - c, x - c)
        if r > R: continue
        g = rr.uniform(0.7, 1.15) * (0.9 + 0.2 * (1 - y / S)); L = rr.uniform(10, 17)
        ell(x, y, L, L * rr.uniform(0.42, 0.55), th + rr.uniform(-0.9, 0.9), (0.20 * g, 0.36 * g, 0.12 * g))
    m = img[..., 3] > 0.5
    if m.any(): img[~m, :3] = img[m, :3].mean(axis=0)
    return np.flipud(img)


def leaf_material():
    """'leaf_treekit': alpha-clipped leaf-cluster cards (season export), image x vertex colour 'Col'"""
    if 'leaf' in _MATS and _MATS['leaf'].name in bpy.data.materials: return _MATS['leaf']
    leaf = bpy.data.materials.get('leaf_treekit') or bpy.data.materials.new('leaf_treekit')
    leaf.use_nodes = True; nt = leaf.node_tree; bs = nt.nodes['Principled BSDF']
    bs.inputs['Roughness'].default_value = 0.8; bs.inputs['Metallic'].default_value = 0.0
    im = bpy.data.images.get(LEAF_NAME)
    if im is None:
        im = bpy.data.images.new(LEAF_NAME, LEAF_IMG, LEAF_IMG, alpha=True)
        im.pixels.foreach_set(_leaf_pixels().ravel()); im.file_format = 'PNG'; im.pack()
    tx = nt.nodes.new('ShaderNodeTexImage'); tx.image = im
    cv = nt.nodes.new('ShaderNodeVertexColor'); cv.layer_name = 'Col'
    mx = nt.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; mx.inputs['Factor'].default_value = 1.0
    nt.links.new(tx.outputs['Color'], mx.inputs['A']); nt.links.new(cv.outputs['Color'], mx.inputs['B'])
    nt.links.new(mx.outputs['Result'], bs.inputs['Base Color'])
    lt = nt.nodes.new('ShaderNodeMath'); lt.operation = 'LESS_THAN'; lt.inputs[1].default_value = ALPHA_CUTOFF
    iv = nt.nodes.new('ShaderNodeMath'); iv.operation = 'SUBTRACT'; iv.inputs[0].default_value = 1.0
    nt.links.new(tx.outputs['Alpha'], lt.inputs[0]); nt.links.new(lt.outputs[0], iv.inputs[1]); nt.links.new(iv.outputs[0], bs.inputs['Alpha'])
    leaf.use_backface_culling = False; leaf['neuSeason'] = 'leaf'
    _MATS['leaf'] = leaf
    return leaf


# ------------------------------------------------------------------ geometry accumulator
FORMS = {
    #            trunk  limbs spread(deg) crown_w  rise  stems  L2  card
    'oval':      (0.33, 7, 50, 0.70, 0.35, 1, 3, 1.0),
    'vase':      (0.22, 6, 34, 0.75, 0.55, 1, 3, 1.1),
    'multistem': (0.10, 4, 22, 0.50, 0.45, 4, 3, 0.9),
    'columnar':  (0.25, 9, 20, 0.25, 0.60, 1, 2, 0.8),
}
CONIFER_ALIAS = {'larch': 'larch_gold', 'dawn_redwood': 'larch_winter'}
CONIFERS = {   # crown base, radius/h, whorl spacing, branches/whorl, droop(deg), tile, profile exponent
    'spruce':     (0.06, 0.22, 0.30, 6, 22, 'spray', 0.95),
    'fir':        (0.08, 0.20, 0.30, 6, 14, 'spray', 1.0),
    'larch_gold':   (0.10, 0.22, 0.42, 5, 30, 'larch', 0.9),     # thin, open whorls (larch / dawn redwood, late autumn)
    'larch_winter': (0.10, 0.22, 0.42, 5, 30, 'larch_w', 0.9),   # same form, muted rusty brown (winter)
    'yew':        (0.04, 0.30, 0.24, 7, 10, 'leaf', None),
}


class Batch:
    def __init__(self, name='treekit', leaves=False):
        self.name = name; self.V = []; self.F = []; self.UV = []; self.C = []; self.M = []
        self.tris = 0; self._tint = None           # (list of tints, Random) while a tinted plant is being built
        self.leaves = bool(leaves); self._lr = random.Random(4049); self._lod = 0
        self._z = (0.0, 1.0)                       # base z and height of the plant being built (leaf-card shading)
        self._key = 0                              # per-plant leaf colour key (U offset of the leaf cards)

    # -- primitives
    def _tube(self, pts, radii, sides, col):
        base = len(self.V); prev = None
        for i, p in enumerate(pts):
            d = _n(tuple(pts[min(i + 1, len(pts) - 1)][k] - pts[max(i - 1, 0)][k] for k in range(3)))
            a, b = _perp(d) if prev is None else prev
            # keep the ring frame continuous (parallel transport)
            a = _n(_cross(b, d)) if prev is not None else a; b = _cross(d, a); prev = (a, b)
            for s in range(sides):
                t = 2 * math.pi * s / sides; r = radii[i]
                self.V.append(_add(p, (a[0] * math.cos(t) + b[0] * math.sin(t), a[1] * math.cos(t) + b[1] * math.sin(t),
                                       a[2] * math.cos(t) + b[2] * math.sin(t)), r))
                self.UV.append((0.0, 0.0)); self.C.append(col)
        for i in range(len(pts) - 1):
            for s in range(sides):
                s2 = (s + 1) % sides
                self.F.append((base + i * sides + s, base + i * sides + s2, base + (i + 1) * sides + s2, base + (i + 1) * sides + s))
                self.M.append(0); self.tris += 2

    def _card(self, p, up, side, w, h, tile, centered=True):
        """quad: bottom edge centred on p (or centred at p), 'up' along the card, 'side' across"""
        u0, v0, u1, v1 = TILE[tile]
        b = p if not centered else _add(p, up, -h / 2)
        q = [_add(b, side, -w / 2), _add(b, side, w / 2), _add(_add(b, side, w / 2), up, h), _add(_add(b, side, -w / 2), up, h)]
        base = len(self.V); cc = self._card_col(tile, up, p)
        for v, uv in zip(q, [(u0, v0), (u1, v0), (u1, v1), (u0, v1)]):
            self.V.append(v); self.UV.append(uv); self.C.append(cc)
        self.F.append((base, base + 1, base + 2, base + 3)); self.M.append(1); self.tris += 2
        if tile == 'twig' and self.leaves: self._leaf_card(b, up, side, w, h)

    def _leaf_card(self, b, up, side, w, h):
        """season export: a hexagonal leaf-clump card in the upper part of a twig card (same plane, turned a little);
        LEAF_P of the twig cards get one, LEAF_K = its size relative to the twig card. Tight outline: the hexagon
        (LEAF_OCT) drops the empty image corners, so few transparent texels are rasterised (fill-rate / overdraw)."""
        lr = self._lr
        if lr.random() > LEAF_P: return
        k = lr.uniform(*LEAF_K); t = lr.uniform(-0.35, 0.35)
        n = _cross(up, side); s2 = _n(_add(side, n, t))
        ctr = _add(b, up, h * lr.uniform(0.5, 0.66)); hw, hh = w * k / 2, h * k / 2
        z0, zh = self._z; f = 0.82 + 0.3 * max(0.0, min(1.0, (ctr[2] - z0) / max(zh, 0.1))) + lr.uniform(-0.06, 0.06)
        base = len(self.V); kk = self._key
        for (u, v) in LEAF_OCT:
            self.V.append(_add(_add(ctr, s2, (u - 0.5) * 2 * hw), up, (v - 0.5) * 2 * hh))
            self.UV.append((kk + 0.01 + 0.98 * u, v)); self.C.append((f, f, f))
        self.F.append(tuple(range(base, base + len(LEAF_OCT)))); self.M.append(2); self.tris += len(LEAF_OCT) - 2

    def _card_col(self, tile, up, p):
        if tile not in ('leaf', 'spray', 'larch', 'larch_w'): return (1.0, 1.0, 1.0)
        if self._tint is None: return LEAF_STOCK if tile == 'leaf' else (1.0, 1.0, 1.0)
        tints, tr, z0, h = self._tint
        t = tr.choice(tints); k = tr.uniform(0.85, 1.12) * (1.0 + 0.18 * max(0.0, min(1.0, (p[2] - z0) / max(h, 0.1))))
        base = LEAF_BASE if tile == 'leaf' else SPRAY_BASE
        c = tuple(x * k for x in _ratio(t, base))
        return c if tile == 'leaf' else tuple(min(1.0, x) for x in c)

    def _set_tint(self, leaf_tint, seed, z0, h):
        if leaf_tint is None: self._tint = None; return
        tints = [tuple(leaf_tint)] if isinstance(leaf_tint[0], (int, float)) else [tuple(t) for t in leaf_tint]
        self._tint = (tints, random.Random(seed * 7919 + 13), z0, h)

    def _cross_cards(self, p, d, size, tile, rr, w=None):
        a, b = _perp(d); r = rr.uniform(0, math.pi)
        s1 = _n(_add(_add((0, 0, 0), a, math.cos(r)), b, math.sin(r))); s2 = _n(_cross(d, s1))
        for s in (s1, s2):
            self._card(p, d, s, w or size, size, tile, centered=False)

    def _blob(self, c, rx, rz, col, seg=8, rings=4, rr=None):
        base = len(self.V)
        for i in range(rings + 1):
            ph = -0.2 + (math.pi / 2 + 0.2) * i / rings
            for j in range(seg):
                th = 2 * math.pi * j / seg + i * 0.3; k = 1 + (rr.uniform(-0.1, 0.1) if rr and i < rings else 0)
                self.V.append((c[0] + rx * math.cos(ph) * math.cos(th) * k, c[1] + rx * math.cos(ph) * math.sin(th) * k, c[2] + rz * (math.sin(ph) + 0.2) * k))
                self.UV.append((0.0, 0.0)); self.C.append(col)
        top = len(self.V); self.V.append((c[0], c[1], c[2] + rz * 1.2)); self.UV.append((0.0, 0.0)); self.C.append(col)
        for i in range(rings):
            for j in range(seg):
                j2 = (j + 1) % seg
                self.F.append((base + i * seg + j, base + i * seg + j2, base + (i + 1) * seg + j2, base + (i + 1) * seg + j)); self.M.append(0); self.tris += 2
        for j in range(seg):
            self.F.append((base + rings * seg + j, base + rings * seg + (j + 1) % seg, top)); self.M.append(0); self.tris += 1

    # -- plants
    def bare_tree(self, seed, height, dbh=0.15, form='oval', loc=(0.0, 0.0, 0.0), bark=None, crown_base=None, clear_trunk=None, lod=0):
        self._lod = lod; self._z = (loc[2], height)
        if self.leaves: self._key = self._lr.randrange(LEAF_KEYS)
        try: self._bare_tree(seed, height, dbh, form, loc, bark, crown_base, clear_trunk)
        finally: self._lod = 0; self._key = 0

    def _bare_tree(self, seed, height, dbh, form, loc, bark, crown_base, clear_trunk):
        rr = random.Random(seed)
        tf, n1, spread, cw, rise, stems, n2, cardk = FORMS[form]
        cbase = crown_base if crown_base is not None else clear_trunk
        if cbase is not None: tf = max(0.04, min(0.8, cbase / height))      # height (m) where branching starts
        bcol = _lin(bark or '#6e655d'); bcol = tuple(c * rr.uniform(0.9, 1.1) for c in bcol)
        r0 = dbh / 2 * 1.15
        crown_r = height * cw * 0.5 * rr.uniform(0.9, 1.1)
        for st in range(stems if form != 'multistem' else rr.randint(3, 5)):
            if stems > 1 or form == 'multistem':
                a = 2 * math.pi * st / 4 + rr.uniform(-0.5, 0.5); lean = rr.uniform(0.12, 0.3)
                sd = _n((math.cos(a) * lean, math.sin(a) * lean, 1.0)); sr = r0 * rr.uniform(0.55, 0.75); sh = height * rr.uniform(0.85, 1.0)
            else:
                sd = _n((rr.uniform(-0.04, 0.04), rr.uniform(-0.04, 0.04), 1.0)); sr = r0; sh = height
            nl = n1 + int(max(0, height - 8) / 3)          # mature trees carry more limbs
            self._stem(rr, loc, sd, sh, sr, tf, nl if stems == 1 else max(3, n1 - 2), spread, crown_r / (1.4 if stems > 1 else 1.0), rise, n2, cardk, bcol, form)

    def _stem(self, rr, loc, sd, h, r0, tf, n1, spread, crown_r, rise, n2, cardk, bcol, form):
        # trunk + leader (tapered, slightly wandering)
        pts = [(loc[0], loc[1], loc[2] - 0.12)]; rad = [r0 * 1.25]; nseg = 6
        for k in range(1, nseg + 1):
            t = k / nseg; z = h * 0.93 * t
            pts.append((loc[0] + sd[0] * z + rr.uniform(-0.03, 0.03) * h * t, loc[1] + sd[1] * z + rr.uniform(-0.03, 0.03) * h * t, loc[2] + sd[2] * z))
            rad.append(max(0.012, r0 * (1 - t) ** 0.9 + 0.01))
        self._tube(pts, rad, (7 if r0 > 0.08 else 6) - (2 if self._lod else 0), bcol)

        def trunk_at(t):
            x = t * nseg; i = min(nseg - 1, int(x)); f = x - i
            return (tuple(pts[i][k] + (pts[i + 1][k] - pts[i][k]) * f for k in range(3)), rad[i] + (rad[i + 1] - rad[i]) * f)
        ga = rr.uniform(0, 2 * math.pi)
        for k in range(n1):
            t = tf + (0.9 - tf) * (k + rr.uniform(0.1, 0.9)) / n1
            p, rt = trunk_at(t / 0.93 if t < 0.93 else 1.0)
            ga += 2.39996 + rr.uniform(-0.3, 0.3)
            el = math.radians(spread + rr.uniform(-8, 8)) * (1.0 - 0.45 * (t - tf) / (1 - tf))   # upper limbs steeper
            d = _n((math.cos(ga) * math.sin(el), math.sin(ga) * math.sin(el), math.cos(el)))
            remain = h * (1 - t)
            L = min(remain * 1.1, crown_r / max(0.25, math.sin(el))) * rr.uniform(0.75, 1.0)
            if form == 'oval': L *= 0.6 + 0.8 * math.sin(math.pi * min(1, (t - tf) / (1 - tf) * 0.9 + 0.15))
            self._limb(rr, p, d, L, max(0.012, rt * 0.55), 1, rise, n2, cardk, bcol)
        top, _ = trunk_at(1.0)
        self._cross_cards(top, (0, 0, 1), min(1.4, h * 0.14) * cardk, 'twig', rr)

    def _limb(self, rr, p, d, L, r, lv, rise, n2, cardk, bcol):
        segs = 3 if lv == 1 else 2
        pts = [p]; cur = p; dd = d
        for k in range(segs):
            dd = _n((dd[0] + rr.uniform(-0.15, 0.15), dd[1] + rr.uniform(-0.15, 0.15), dd[2] + rise * 0.35))
            cur = _add(cur, dd, L / segs); pts.append(cur)
        rads = [r * (1 - 0.7 * k / segs) for k in range(segs + 1)]
        self._tube(pts, rads, (5 if lv == 1 else (4 if lv == 2 else 3)) - (1 if self._lod and lv < 3 else 0), bcol)
        if self._lod: cardk *= 1.35 if lv == 1 else 1.0
        if lv < (2 if self._lod else 3):
            kids = n2 if lv == 1 else 2
            for k in range(kids):
                f = rr.uniform(0.35, 0.95); i = min(segs - 1, int(f * segs)); q = pts[i + 1] if f > 0.9 else _add(pts[i], _n(tuple(pts[i + 1][j] - pts[i][j] for j in range(3))), (f * segs - i) * L / segs)
                a, b = _perp(dd); t = rr.uniform(0, 2 * math.pi); off = rr.uniform(0.5, 0.85)
                nd = _n(_add(_add(dd, a, math.cos(t) * off), b, math.sin(t) * off))
                self._limb(rr, q, nd, L * rr.uniform(0.42, 0.58), max(0.008, r * 0.55), lv + 1, rise, n2, cardk, bcol)
        # twig cards: fine silhouette at the outer branches (and a few along the limbs to fill the crown)
        if lv == 1:
            for k in range(2):
                f = rr.uniform(0.5, 0.9); q = _add(p, _n(tuple(pts[-1][j] - p[j] for j in range(3))), f * L)
                self._cross_cards(q, _n(_add(dd, (0, 0, 0.5))), max(0.6, min(1.8, L * 0.45)) * cardk, 'twig', rr)
        if lv >= 2:
            ncard = (3 if self._lod else 2) if lv == 2 else 1
            if self._lod: cardk *= 1.5
            for k in range(ncard):
                f = rr.uniform(0.3, 1.0); q = _add(p, _n(tuple(pts[-1][j] - p[j] for j in range(3))), f * L)
                size = max(0.45, min(1.5, L * 1.2)) * cardk * rr.uniform(0.85, 1.15)
                cd = _n(_add(dd, (0, 0, 0.6)))
                self._cross_cards(q, cd, size, 'twig', rr)

    def conifer(self, seed, height, kind='spruce', loc=(0.0, 0.0, 0.0), leaf_tint=None):
        self._set_tint(leaf_tint, seed, loc[2], height)
        try: self._conifer(seed, height, kind, loc)
        finally: self._tint = None

    def _conifer(self, seed, height, kind, loc):
        rr = random.Random(seed)
        kind = CONIFER_ALIAS.get(kind, kind); larch = kind.startswith('larch')
        cb, rk, sp, nb, droop, tile, ex = CONIFERS[kind]
        R = height * rk * rr.uniform(0.9, 1.1); trunk_r = max(0.05, height * 0.018)
        self._tube([(loc[0], loc[1], loc[2] - 0.1), (loc[0], loc[1], loc[2] + height * 0.5), (loc[0], loc[1], loc[2] + height * 0.97)],
                   [trunk_r, trunk_r * 0.6, 0.015], 6, _lin('#4e4036'))
        z = height * cb; az = rr.uniform(0, 2 * math.pi)
        while z < height * 0.95:
            t = (z - height * cb) / (height * (1 - cb))
            rz = R * ((1 - t) ** ex if ex else math.sin(math.pi * min(0.98, 0.15 + t * 0.85)) ** 0.7)
            rz *= rr.uniform(0.8, 1.15)
            n = max(3, int(nb * (0.6 + 0.4 * (1 - t))) + rr.randint(-1, 1))
            for k in range(n):
                a = az + 2 * math.pi * k / n + rr.uniform(-0.35, 0.35)
                dr = math.radians(droop + rr.uniform(-8, 8))
                d = _n((math.cos(a) * math.cos(dr), math.sin(a) * math.cos(dr), -math.sin(dr) * 0.6 + 0.1))
                L = max(0.35, rz * rr.uniform(0.85, 1.1))
                p = (loc[0], loc[1], loc[2] + z + rr.uniform(-0.05, 0.05))
                side = _n((-math.sin(a), math.cos(a), 0.0))
                tilt = _n(_add(side, (0, 0, 1), rr.uniform(0.5, 1.1)))         # spray tilted ~30-50 deg: reads from the side and above
                w = L * (1.1 if kind == 'yew' else 0.85 if larch else 1.0)
                self._card(p, d, tilt, w, L * 1.08, tile, centered=False)
                if not larch or rr.random() < 0.7:                                # larches: twin on most branches only
                    up = _n(_cross(d, side)); self._card(p, d, up, w * 0.85, L, tile, centered=False)   # vertical twin for side views
                if kind in ('yew', 'spruce') and L > 0.8:
                    self._card(_add(p, d, L * 0.45), d, _n(_add(side, (0, 0, 1), 0.9)), w * 0.7, L * 0.6, tile, centered=False)
            az += rr.uniform(0.4, 1.1); z += sp * rr.uniform(0.8, 1.25)
        self._cross_cards((loc[0], loc[1], loc[2] + height * 0.88), (0, 0, 1), height * 0.14, tile, rr, w=height * 0.08)

    def shrub(self, seed, kind='boxwood', size=1.0, loc=(0.0, 0.0, 0.0), leaf_tint=None):
        self._set_tint(leaf_tint, seed, loc[2], size); self._z = (loc[2], size)
        if self.leaves and kind == 'winter_bare': self._key = self._lr.randrange(LEAF_KEYS)
        try: self._shrub(seed, kind, size, loc)
        finally: self._tint = None; self._key = 0

    def _shrub(self, seed, kind, size, loc):
        rr = random.Random(seed); h = size; rx = size * rr.uniform(0.55, 0.75) * (1.3 if kind == 'rhodo' else 1.0)
        if kind == 'winter_bare':
            bcol = _lin('#6a5e54')
            for k in range(rr.randint(6, 9)):
                a = rr.uniform(0, 2 * math.pi); lean = rr.uniform(0.2, 0.55)
                d = _n((math.cos(a) * lean, math.sin(a) * lean, 1.0)); L = h * rr.uniform(0.7, 1.0)
                tip = _add(loc, d, L); mid = _add(loc, d, L * 0.5)
                self._tube([loc, mid, tip], [0.014, 0.01, 0.005], 3, bcol)
                self._cross_cards(_add(loc, d, L * 0.45), d, L * 0.7, 'twig', rr)
            return
        core = _lin('#22331c' if kind == 'boxwood' else '#26381f')
        if self._tint is not None:                                   # core follows the (first) tint, in shade
            core = tuple(x * 0.7 for x in _lin3(self._tint[0][0]))
        self._blob((loc[0], loc[1], loc[2] - 0.05), rx * 0.82, h * 0.62, core, seg=8, rings=3, rr=rr)
        n = 18 if kind == 'boxwood' else 14
        for k in range(n):
            th = rr.uniform(0, 2 * math.pi); ph = rr.uniform(0.0, 1.25)
            nrm = _n((math.cos(ph) * math.cos(th), math.cos(ph) * math.sin(th), math.sin(ph) * 1.2))
            p = (loc[0] + nrm[0] * rx * 0.85, loc[1] + nrm[1] * rx * 0.85, loc[2] + h * 0.15 + nrm[2] * h * 0.6)
            s = (0.55 if kind == 'boxwood' else 0.8) * size * rr.uniform(0.8, 1.2)
            a, b = _perp(nrm)
            self._card(p, b, a, s, s, 'leaf', centered=True)
        if kind == 'rhodo':
            for k in range(4):
                a = rr.uniform(0, 2 * math.pi)
                self._tube([loc, _add(loc, _n((math.cos(a) * 0.4, math.sin(a) * 0.4, 1)), h * 0.5)], [0.02, 0.012], 3, _lin('#4b3d33'))

    # -- output
    def build(self, collection=None, name=None):
        if not self.F: return None
        bark, twig = materials()
        me = bpy.data.meshes.new(name or self.name)
        me.from_pydata(self.V, [], self.F)
        me.materials.append(bark); me.materials.append(twig)
        if 2 in self.M: me.materials.append(leaf_material())
        me.polygons.foreach_set('material_index', self.M)
        col = me.color_attributes.new('Col', 'FLOAT_COLOR', 'CORNER'); uvl = me.uv_layers.new(name='UVMap')
        lv = [0] * len(me.loops); me.loops.foreach_get('vertex_index', lv)
        cflat = []; uflat = []
        for vi in lv:
            c = self.C[vi]; cflat += (c[0], c[1], c[2], 1.0); uflat += self.UV[vi]
        col.data.foreach_set('color', cflat); uvl.data.foreach_set('uv', uflat)
        for p in me.polygons: p.use_smooth = p.material_index == 0
        ob = bpy.data.objects.new(name or self.name, me)
        (collection or bpy.context.scene.collection).objects.link(ob)
        return ob


def bare_tree(seed, height, dbh=0.15, form='oval', loc=(0, 0, 0), bark=None, collection=None, crown_base=None, clear_trunk=None, leaves=False, lod=0):
    """one tree as its own object (for many plants use a Batch: one object, two draw calls)"""
    kb = Batch('tree_%d' % seed, leaves=leaves); kb.bare_tree(seed, height, dbh, form, loc, bark, crown_base, clear_trunk, lod=lod); return kb.build(collection)


def conifer(seed, height, kind='spruce', loc=(0, 0, 0), collection=None, leaf_tint=None):
    kb = Batch('conifer_%d' % seed); kb.conifer(seed, height, kind, loc, leaf_tint=leaf_tint); return kb.build(collection)


def shrub(seed, kind='boxwood', size=1.0, loc=(0, 0, 0), collection=None, leaf_tint=None):
    kb = Batch('shrub_%d' % seed); kb.shrub(seed, kind, size, loc, leaf_tint=leaf_tint); return kb.build(collection)


if __name__ == '__main__':      # self-test: triangle counts per plant type
    kb = Batch(); kb.bare_tree(1, 18, 0.6, 'oval', crown_base=8.0); print('bare_tree 18 m crown_base 8', kb.tris)
    for args in [('bare', 5, 0.08, 'oval'), ('bare', 14, 0.45, 'oval'), ('bare', 12, 0.4, 'vase'), ('bare', 6, 0.1, 'multistem'), ('bare', 8, 0.2, 'columnar')]:
        kb = Batch(); kb.bare_tree(1, args[1], args[2], args[3]); print('bare_tree', args[1:], kb.tris)
    for k in CONIFERS:
        kb = Batch(); kb.conifer(1, 7, k); print('conifer', k, kb.tris)
    for k in ('rhodo', 'boxwood', 'winter_bare'):
        kb = Batch(); kb.shrub(1, k, 1.0); print('shrub', k, kb.tris)
    # leaf_tint: same geometry as untinted, only the leaf-card colours change; untinted leaf cards reproduce v1
    a = Batch(); a.shrub(3, 'rhodo', 1.5); b = Batch(); b.shrub(3, 'rhodo', 1.5, leaf_tint=[(0.24, 0.31, 0.16)] * 5 + [(0.55, 0.5, 0.2)])
    assert a.V == b.V and a.F == b.F and a.tris == b.tris and a.C != b.C
    v1 = tuple(x * y for x, y in zip(_lin3(LEAF_BASE), LEAF_STOCK)); assert all(abs(x - y) < 1e-9 for x, y in zip(v1, _lin3((0.09, 0.19, 0.08))))
    c = Batch(); c.conifer(2, 5, 'yew', leaf_tint=(0.2, 0.3, 0.15)); print('shrub rhodo leaf_tint', b.tris, 'yew leaf_tint', c.tris, 'ok')
    # season export: bark / twig geometry identical with and without leaves; leaf cards only on material 2
    a = Batch(); a.bare_tree(5, 12, 0.35, 'vase'); a.shrub(6, 'winter_bare', 1.0); a.conifer(7, 6, 'spruce')
    b = Batch(leaves=True); b.bare_tree(5, 12, 0.35, 'vase'); b.shrub(6, 'winter_bare', 1.0); b.conifer(7, 6, 'spruce')
    keep = [i for i, m in enumerate(b.M) if m != 2]
    assert [b.M[i] for i in keep] == a.M and 2 in b.M
    vb = [b.V[j] for i in keep for j in b.F[i]]; va = [a.V[j] for f in a.F for j in f]; assert vb == va
    ku = {int(b.UV[b.F[i][0]][0]) for i, m in enumerate(b.M) if m == 2}; assert ku <= set(range(LEAF_KEYS)), ku
    l1 = Batch(); l1.bare_tree(5, 12, 0.35, 'vase', lod=1)
    print('season leaves: tris', a.tris, '->', b.tris, 'keys', sorted(ku), '; lod1', l1.tris, 'ok')
