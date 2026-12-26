"""Headless Blender: add the Snell Library ground level (open undercroft, set-back glazed enclosure, Lower Level
vestibule, columns, beams, soffits with downlights, #LIKEAHUSKY column, blue phone tower, steps, ramps, rails,
planters, cafe furniture, bike racks) to the shell imported from the JS module, and save the building .blend.

  python3 -I research/buildings/snell-library/undercroft/make_textures.py
  blender -b <shell.blend> --python research/buildings/snell-library/undercroft/build_undercroft.py -- <out.blend>

<shell.blend> = the JS shell (tools/export-glb.mjs + tools/blender/glb2blend.py) whose ground storey is already open.
Plan: src/world/b/core/_site/snell-undercroft-plan.json (same file the JS colliders use). Coordinates there are
(u, v) metres in the NW-facade frame; Blender X = east, Y = north (= -game z), Z = up.

Draw calls: generated parts join the shell's existing material objects (precast, dark granite, stair granite, dark
metal, glass, lamp); new materials are uc-paving, uc-copper, uc-stainless, uc-decal, uc-redbrown, uc-clearglass, uc-soffit (one object each). Repeated parts
(chairs, tables, wave racks, bikes, downlights, column flowers) are instances (Geometry Nodes Instance on Points from
hidden prototype objects + point clouds), realised at export, so each material is still one mesh."""
import bpy, bmesh, json, math, os, sys
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '..', '..', '..', '..'))
PLAN = json.load(open(os.path.join(ROOT, 'src/world/b/core/_site/snell-undercroft-plan.json')))
OUT = os.path.abspath(sys.argv[sys.argv.index('--') + 1]) if '--' in sys.argv else bpy.data.filepath
SLUG = 'snell-library'
LV = PLAN['levels']; T = LV['T']; F2 = LV['F2']; SOF = LV['soffit']; SILL2 = LV['sill2']; HEAD2 = LV['head2']
FRM = PLAN['frame']
UX, UZ = FRM['u']; VX, VZ = FRM['v']; OX, OZ = FRM['o']


def B(u, v, y):
    """plan (u, v) + height -> Blender coords"""
    x = OX + u * UX + v * VX; z = OZ + u * UZ + v * VZ
    return (x, -z, y)


# ------------------------------------------------------------------ materials
MAT = {
    'pre': 'stone:#aaa9a8:3:2.05:4:#8e8d8c', 'plinth': 'stone:#5c5551:1.2:0.55:0:null', 'stair': 'stone:#a7a5a1:1.6:0.16:0:null',
    'granite': 'stone:#9a958f:1.3:0.95:0:null',   # r14: grey granite base / wall (snell-33: ~0.62 x the precast)
    'dark': 'metal:#2c2d2f:0.5:0.6', 'glass': 'core-glass', 'lamp': 'snell-lamp',
}
OBJ = {k: bpy.data.objects[f'{SLUG}:{v}'] for k, v in MAT.items() if f'{SLUG}:{v}' in bpy.data.objects}   # r14: the shell may no longer use the dark plinth stone


def img(path, name):
    old = bpy.data.images.get(name)          # the shell .blend carries the last export's packed copy: replace it
    if old: old.name = name + '.old'
    im = bpy.data.images.load(path)
    if old: old.user_remap(im); bpy.data.images.remove(old)
    im.name = name; im.pack(); return im


def new_mat(name, color, rough, metal, image=None, alpha_clip=False):
    m = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree; nt.nodes.clear()
    out = nt.nodes.new('ShaderNodeOutputMaterial'); bs = nt.nodes.new('ShaderNodeBsdfPrincipled')
    nt.links.new(bs.outputs['BSDF'], out.inputs['Surface'])
    bs.inputs['Base Color'].default_value = (*color, 1); bs.inputs['Roughness'].default_value = rough; bs.inputs['Metallic'].default_value = metal
    if image:
        tx = nt.nodes.new('ShaderNodeTexImage'); tx.image = image; tx.interpolation = 'Linear'
        nt.links.new(tx.outputs['Color'], bs.inputs['Base Color'])
        if alpha_clip:
            tx.extension = 'EXTEND'
            gt = nt.nodes.new('ShaderNodeMath'); gt.operation = 'GREATER_THAN'; gt.inputs[1].default_value = 0.5
            nt.links.new(tx.outputs['Alpha'], gt.inputs[0]); nt.links.new(gt.outputs[0], bs.inputs['Alpha'])
        else: tx.extension = 'REPEAT'
    m['neuUndercroft'] = 1
    return m


TEX = os.path.join(HERE, 'tex')


def blend_alpha(m, a):
    bs = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    bs.inputs['Alpha'].default_value = a
    try: m.surface_render_method = 'BLENDED'
    except AttributeError: pass
    if hasattr(m, 'blend_method'): m.blend_method = 'BLEND'
    return m
NEW = {
    'paving': new_mat('uc-paving', (1.0, 1.0, 1.0), 0.78, 0.0,   # colour from the texture (round 9: warmer granite baked into paving.png; snell-40 read blue-grey)
                       img(os.path.join(TEX, 'paving.png'), 'uc-paving.png')),
    'copper': new_mat('uc-copper', (0.22, 0.09, 0.04), 0.6, 0.0),      # brown-orange wood panels / low band (snell-30/40/47; round 9: desaturated)
    'steel': new_mat('uc-stainless', (0.485, 0.468, 0.423), 0.45, 0.3),  # brushed stainless furniture, racks, rails: #b9b6ae, slightly warm (round 10, snell-40 table tops)
    'soffit': new_mat('uc-soffit', (1.0, 1.0, 1.0), 0.85, 0.0, img(os.path.join(TEX, 'soffit.png'), 'uc-soffit.png')),   # board-formed concrete, colour from soffit.png (round 9; snell-30/40)
    'clear': new_mat('uc-clearglass', (0.78, 0.82, 0.84), 0.05, 0.0),  # clear door glass, interior visible (snell-30)
    'rust': new_mat('uc-redbrown', (0.40, 0.13, 0.06), 0.5, 0.1),     # red-brown metal band over the v 9.5 storefront (snell-30)
    'decal': new_mat('uc-decal', (1, 1, 1), 0.55, 0.0, img(os.path.join(TEX, 'decal.png'), 'uc-decal.png'), alpha_clip=True),
}
if 'plinth' not in OBJ: NEW['plinth'] = new_mat('uc-darkgranite', (0.107, 0.091, 0.083), 0.6, 0.0)   # r14: dark granite (#5c5551) for column bases / nosings
blend_alpha(NEW['clear'], 0.22)
col = bpy.data.collections.get(SLUG)
for k, m in NEW.items():
    name = f'{SLUG}:{m.name}'
    o = bpy.data.objects.get(name)
    if not o:
        me = bpy.data.meshes.new(name); me.uv_layers.new(name='UVMap'); me.materials.append(m)
        o = bpy.data.objects.new(name, me); col.objects.link(o)
    ROOT = bpy.data.objects.get('b-core-snell-library')
    if ROOT and o.parent is None: o.parent = ROOT  # root empty is identity, so no inverse needed
    OBJ[k] = o

# decal atlas regions (pixels, top-left origin) -> UV rect (Blender: v up)
AW, AH = 2048, 1024
REG = {
    'green': (0, 0, 256, 1024), 'flower0': (256, 0, 512, 256), 'flower1': (512, 0, 768, 256), 'flower2': (768, 0, 1024, 256),
    'flower3': (1024, 0, 1280, 256), 'boxwood': (1280, 0, 1792, 256), 'soil': (1792, 0, 2048, 256), 'phone': (256, 256, 512, 768),
    'blue': (272, 272, 288, 288), 'redsign': (512, 256, 832, 768), 'label': (832, 256, 2048, 320), 'transom': (832, 320, 2048, 400),
    'welcome': (832, 400, 1600, 464), 'nobike': (1600, 400, 1856, 784), 'black': (1900, 420, 1916, 436),
    'mesh': (1536, 790, 2048, 1024), 'spruce': (256, 784, 496, 1024),
}


def ruv(name, s=0.0, t=0.0):
    """point (s, t) in [0,1]^2 of region (s right, t up) -> Blender UV"""
    x0, y0, x1, y1 = REG[name]
    return ((x0 + (x1 - x0) * s) / AW, 1 - (y1 - (y1 - y0) * t) / AH)


# glass atlas (src/world/b/core/_kit/mat.js WIN order), Blender v = 1 - three v
WIN_KEYS = ['steel3x5', 'steel3x4', 'steel2x4', 'steel4x5', 'steel3x3', 'steel2x3', 'alu1x2', 'alu2x2', 'alu1x1', 'alu2x1', 'alu3x2', 'white1x2', 'white2x2', 'silver1x1', 'silver2x2', 'silver1x3', 'green1x1', 'green2x2', 'dark1x1', 'black2x2', 'door2', 'door1', 'doorBronze2', 'doorWood2', 'storeAlu', 'louver', 'spandrelDark', 'spandrelGrey', 'steel4x3', 'bronze1x3', 'bronze2x1', 'bronze1x1', 'steelL2x5', 'steelL3x5', 'steelL3x6', 'steelL2x4', 'steelL3x4', 'steelL3x3', 'steelL2x3', 'steelL4x5', 'steelL2x2', 'steelL3x2', 'white3x2', 'white2x3', 'black1x1', 'black1x2', 'black3x1', 'whiteB2x2', 'whiteB1x2', 'whiteB2x3', 'whiteB3x2', 'whiteB1x1', 'steelB3x5', 'steelB2x5', 'panelPale', 'navy1x1', 'navy1x2', 'navy3x2', 'navyDoor2']  # == Object.keys(WIN) in _kit/mat.js


def win_uv(t, lit=True):
    i = WIN_KEYS.index(t); c = i % 16; r = i // 16 + (0 if lit else 4)
    u0, v0, u1, v1 = c / 16 + 0.002, 1 - (r + 1) / 8 + 0.0015, (c + 1) / 16 - 0.002, 1 - r / 8 - 0.0015
    return (u0, 1 - v1, u1, 1 - v0)


# ------------------------------------------------------------------ mesh accumulation
class Acc:
    def __init__(self): self.v = []; self.f = []; self.uv = []
    def face(self, pts, uvs):
        b = len(self.v); self.v += [tuple(p) for p in pts]; self.f.append(tuple(range(b, b + len(pts)))); self.uv.append(list(uvs))


ACC = {k: Acc() for k in OBJ}


def quad(mat, p0, p1, p2, p3, uvs=None, both=False):
    """p* = Blender coords, CCW seen from the front side. Default UV: metres, planar."""
    if uvs is None:
        e1 = Vector(p1) - Vector(p0); e2 = Vector(p3) - Vector(p0); n = e1.cross(e2)
        if abs(n.z) > 0.7 * n.length: uvs = [(p[0], p[1]) for p in (p0, p1, p2, p3)]
        else:
            h = Vector((e1.x, e1.y, 0)); h = h.normalized() if h.length > 1e-6 else Vector((1, 0, 0))
            uvs = [((Vector(p) - Vector(p0)).dot(h) + p0[0] * h.x + p0[1] * h.y, p[2]) for p in (p0, p1, p2, p3)]
    ACC[mat].face([p0, p1, p2, p3], uvs)
    if both: ACC[mat].face([p3, p2, p1, p0], list(reversed(uvs)))


def poly_face(mat, pts, uvs=None, down=False):
    if uvs is None: uvs = [(p[0], p[1]) for p in pts]
    if down: pts = list(reversed(pts)); uvs = list(reversed(uvs))
    ACC[mat].face(pts, uvs)


def wall_uv(a, b, y0, y1, d=0.0, mat='pre', uvs=None, flip=False):
    """vertical quad along plan segment a->b (u,v), from y0 to y1, offset d along the segment's right normal;
    front = right side of a->b (flip: left)"""
    du, dv = b[0] - a[0], b[1] - a[1]; L = math.hypot(du, dv); n = (dv / L, -du / L)
    A = (a[0] + n[0] * d, a[1] + n[1] * d); Bp = (b[0] + n[0] * d, b[1] + n[1] * d)
    # right side of a->b in (u,v) is right-handed -> seen from the right, a is on the LEFT? (u,v) is CCW in Blender XY,
    # so the right normal points away; the face winding a(y0) -> b(y0) -> b(y1) -> a(y1) faces right.
    p = [B(*A, y0), B(*Bp, y0), B(*Bp, y1), B(*A, y1)]
    if uvs is None: uvs = [(0, y0), (L, y0), (L, y1), (0, y1)]
    if flip: p = [p[1], p[0], p[3], p[2]]; uvs = [uvs[1], uvs[0], uvs[3], uvs[2]]
    ACC[mat].face(p, uvs)


def box(mat, u0, u1, v0, v1, y0, y1, top=True, bottom=False, sides=True):
    c = [(u0, v0), (u1, v0), (u1, v1), (u0, v1)]
    if sides:
        for i in range(4):
            a, b = c[i], c[(i + 1) % 4]
            wall_uv(a, b, y0, y1, mat=mat)
    if top: poly_face(mat, [B(*p, y1) for p in c], [(p[0], p[1]) for p in c])
    if bottom: poly_face(mat, [B(*p, y0) for p in c], [(p[0], p[1]) for p in c], down=True)


def obox(mat, a, b, w, y0, y1, top=True, bottom=False, uvs_fn=None):
    """box along plan segment a->b of width w (centred), y0..y1"""
    du, dv = b[0] - a[0], b[1] - a[1]; L = math.hypot(du, dv)
    if L < 1e-6: return
    n = (-dv / L * w / 2, du / L * w / 2)
    c = [(a[0] - n[0], a[1] - n[1]), (b[0] - n[0], b[1] - n[1]), (b[0] + n[0], b[1] + n[1]), (a[0] + n[0], a[1] + n[1])]
    if signed_area(c) < 0: c.reverse()
    for i in range(4): wall_uv(c[i], c[(i + 1) % 4], y0, y1, mat=mat)
    if top: poly_face(mat, [B(*p, y1) for p in c])
    if bottom: poly_face(mat, [B(*p, y0) for p in c], down=True)


def signed_area(p):
    return sum(p[i][0] * p[(i + 1) % len(p)][1] - p[(i + 1) % len(p)][0] * p[i][1] for i in range(len(p))) / 2


def prism(mat, poly, y0, y1, top=True, bottom=False, topmat=None):
    p = list(poly)
    if signed_area(p) < 0: p.reverse()
    for i in range(len(p)): wall_uv(p[i], p[(i + 1) % len(p)], y0, y1, mat=mat)
    if top: poly_face(topmat or mat, [B(*q, y1) for q in p])
    if bottom: poly_face(mat, [B(*q, y0) for q in p], down=True)


def pipe(mat, a3, b3, r=0.022, seg=6):
    """a3, b3 = (u, v, y)"""
    A = Vector(B(*a3)); Bb = Vector(B(*b3)); d = (Bb - A)
    if d.length < 1e-6: return
    dn = d.normalized(); up = Vector((0, 0, 1)) if abs(dn.z) < 0.9 else Vector((1, 0, 0))
    x = dn.cross(up).normalized(); y = dn.cross(x).normalized()
    ring = [(x * math.cos(2 * math.pi * k / seg) + y * math.sin(2 * math.pi * k / seg)) * r for k in range(seg)]
    for k in range(seg):
        k2 = (k + 1) % seg
        ACC[mat].face([tuple(A + ring[k]), tuple(Bb + ring[k]), tuple(Bb + ring[k2]), tuple(A + ring[k2])],
                      [(0, k / seg), (d.length, k / seg), (d.length, (k + 1) / seg), (0, (k + 1) / seg)])


def pip(u, v, poly):
    c = False
    for i in range(len(poly)):
        a, b = poly[i], poly[i - 1]
        if (a[1] > v) != (b[1] > v) and u < (b[0] - a[0]) * (v - a[1]) / (b[1] - a[1]) + a[0]: c = not c
    return c


# ------------------------------------------------------------------ 1. terrace paving + podium faces
FLOOR = PLAN['floor']


def paving_poly(poly, y):
    p = list(poly)
    if signed_area(p) < 0: p.reverse()
    poly_face('paving', [B(*q, y) for q in p], [(q[0] / 4.8, q[1] / 4.8) for q in p])


paving_poly(FLOOR, T)
for t in PLAN['terraceExtra']: paving_poly(t['p'], T + 0.004)
# r14: low-wing ramp head paving (u 31.2-32.7) removed: the 6-riser stair runs on to the nwEast flight
# podium edge faces (dark granite) where the terrace meets plaza level without a stair
NWPU = PLAN.get('nwPodiumU', 47.8)
wall_uv((NWPU, 0.0), (49.1, 0.0), 0, T, mat='plinth')

# ------------------------------------------------------------------ 2. soffits (floor-2 underside, double-height soffits)
# the double-height void behind the NW entrance runs in to the column at (47.6, 7) and the library glass at u 38.85
# (owner photo snell-30: void edges meet above that column, floor-2 glazing seen above); the vestibule keeps a low roof
NV0, NV1 = PLAN.get('nwVoid', {}).get('u0', 35.5), PLAN.get('nwVoid', {}).get('u1', 45.3)   # r13f: void over the whole NW front
SOFF2W = [[31.2, 0.0], [NV0, 0.0], [NV0, 3.0], [38.85, 3.0], [38.85, 6.8], [31.2, 6.8]]
ARM0 = PLAN.get('nwVoid', {}).get('arm0', NV1)
SOFF2 = [[38.85, 7.0], [NV1, 7.0], [NV1, 3.0], [ARM0, 3.0], [ARM0, 0.0], [49.1, 0.0], [49.1, -0.4], [53.0, -0.45],
         [53.0, 23.0], [58.2, 23.0],   # r13: u 53-56 is the double-height strip in front of the recessed floor-2 layer
         [58.8, 30.95],
         [53.1, 30.93], [53.1, 28.5], [45.7, 28.5], [45.7, 21.3], [49.3, 14.3], [48.0, 9.5], [38.85, 9.5]]   # round 7: e2/e3 corner glass at u 53.1; round 8: v 28.5; round 10: angled cafe storefront (snell-40)
SUV = 2.0    # UV density of precast faces next to the soffits
SOFT = 3.0   # uc-soffit texture tile (m): 2 x 3 smooth precast panels with fine joints (snell-30)
for sp in (SOFF2W, SOFF2):
    p = sp[:] if signed_area(sp) > 0 else sp[::-1]
    poly_face('soffit', [B(*q, F2) for q in p], [(q[0] / SOFT, q[1] / SOFT) for q in p], down=True)
VOIDH = [[NV0, 0.0], [ARM0, 0.0], [ARM0, 3.0], [NV1, 3.0], [NV1, 7.0], [38.85, 7.0], [38.85, 3.0], [NV0, 3.0]]
HIGH = [h['p'] for h in PLAN['high'] if h['name'] != 'void']     # west arcade + e2 colonnade (double height)
for h in [VOIDH] + HIGH:
    p = h[:] if signed_area(h) > 0 else h[::-1]
    poly_face('soffit', [B(*q, SOF) for q in p], [(q[0] / SOFT, q[1] / SOFT) for q in p], down=True)

# ------------------------------------------------------------------ 3. floor-2 faces around the double-height zones


def f2face(a, b, solid=False):
    """faces right of a->b. precast upstand F2..sill2, glass sill2..head2 in 1.5 m modules + mullions, precast head."""
    L = math.hypot(b[0] - a[0], b[1] - a[1])
    if solid:
        wall_uv(a, b, F2, SOF, mat='pre'); return
    wall_uv(a, b, F2 - 0.02, SILL2, mat='pre'); wall_uv(a, b, HEAD2, SOF, mat='pre')
    n = max(1, round(L / 1.5)); t = ((b[0] - a[0]) / L, (b[1] - a[1]) / L)
    u0, v0, u1, v1 = win_uv('black2x2', True)
    for k in range(n):
        pa = (a[0] + t[0] * L * k / n, a[1] + t[1] * L * k / n); pb = (a[0] + t[0] * L * (k + 1) / n, a[1] + t[1] * L * (k + 1) / n)
        wall_uv(pa, pb, SILL2, HEAD2, d=-0.08, mat='glass', uvs=[(u0, v0), (u1, v0), (u1, v1), (u0, v1)])
    # sill / head returns into the glass plane
    nrm = (t[1], -t[0])
    for y in (SILL2, HEAD2):
        q = [(a[0], a[1]), (b[0], b[1]), (b[0] - nrm[0] * 0.08, b[1] - nrm[1] * 0.08), (a[0] - nrm[0] * 0.08, a[1] - nrm[1] * 0.08)]
        pts = [B(*x, y) for x in q]
        poly_face('pre', pts if y == SILL2 else pts[::-1])


for f in PLAN['floor2Faces']: f2face(f['a'], f['b'], f.get('solid', False))
# precast faces where the floor-2 side wings and the arcade's south end meet the high zones
if NV0 > 33.75: wall_uv((33.7, 0.0), (NV0, 0.0), F2 - 0.02, SOF, mat='pre')   # r13f: no solid panels in the void front (snell-34)
if NV1 < 46.65: wall_uv((NV1, 0.0), (46.7, 0.0), F2 - 0.02, SOF, mat='pre')
if PLAN.get('f2Bridge'):
    fb = PLAN['f2Bridge']; obox('pre', fb['a'], fb['b'], fb['w'], fb['y0'], fb['y1'], top=True, bottom=True)
wall_uv((60.5, 23.0), (58.2, 23.0), F2 - 0.02, SOF, mat='pre')          # e2 colonnade: inner face of the jog wall
# podium faces (dark granite) where the e2 colonnade terrace meets grade
for a, b in PLAN['podium']: wall_uv(tuple(a), tuple(b), 0, T, mat='plinth')
# slab edge band at F2 along the open fronts (void front, porch, arcade)
for a, b in [((35.5, 0.0), (44.9, 0.0)), ((50.9, 4.4), (50.9, 23.0))]:
    pass

# ------------------------------------------------------------------ 4. library enclosure (storefront, copper panels, doors)
DOORS = [(d['u'], d['v'], d['w']) for d in PLAN['mainDoors']]
GW = 'black1x1'      # tall dark glazing with sky/tree reflections (owner photos snell-30/40)
gu0, gv0, gu1, gv1 = win_uv(GW, True)
du0, dv0, du1, dv1 = win_uv('silver1x1', True)
G0, G1 = T + 0.4, T + 2.85            # glass band; copper below and above (owner photos snell-30/41/47)


def storefront(a, b):
    orange = min(a[1], b[1]) >= 9.4 and max(a[1], b[1]) <= 28.6 and abs(b[1] - a[1]) > 0.5 and 45.6 <= min(a[0], b[0]) and max(a[0], b[0]) <= 49.4   # west cafe arcade (round 10: angled line)
    L = math.hypot(b[0] - a[0], b[1] - a[1]); t = ((b[0] - a[0]) / L, (b[1] - a[1]) / L); nrm = (t[1], -t[0])
    P = lambda s: (a[0] + t[0] * s, a[1] + t[1] * s)
    # cafe (u 48, snell-40): tall dark glass on a low dark base, a narrow orange band above, a few full-height orange
    # panels; elsewhere (snell-30): dark base, glass band, red-brown band above
    # round 9 (snell-40): bronze mullions, wood band below and fascia above; the wood panels stand behind the glass
    # round 10: with the storefront on its back-projected (angled) line the far end is 12.5 m from the camera, not
    # 18.4 m, so the round-9 '3.0 m' glass was a distance artefact: measured at (48.9,15.3) and (47.3,19.4) the glass
    # runs about T+0.5..T+2.35 over a light granite curb (T..T+0.3) and a wood band, with a wood fascia above to F2
    g0, g1 = (T + 0.5, T + 2.35) if orange else (G0, G1)
    if orange:
        obox('stair', a, b, 0.2, T, T + 0.3)                                                    # granite curb
        wall_uv(a, b, T + 0.3, g0, d=0.02, mat='copper')
    else: wall_uv(a, b, T, g0, d=0.02, mat='dark')
    wall_uv(a, b, g1, F2, d=0.02, mat='copper' if orange else 'rust')
    # doors on this segment
    ds = []
    for (du, dv, w) in DOORS:
        s = (du - a[0]) * t[0] + (dv - a[1]) * t[1]; off = (du - a[0]) * nrm[0] + (dv - a[1]) * nrm[1]
        if abs(off) < 0.05 and 0 < s < L: ds.append((s - w / 2, s + w / 2))
    cuts = [0.0]
    for s0, s1 in sorted(ds): cuts += [s0, s1]
    cuts.append(L)
    for k in range(0, len(cuts), 2):
        s0, s1 = cuts[k], cuts[k + 1]
        if s1 - s0 < 0.02: continue          # doors side by side
        n = max(1, round((s1 - s0) / 1.5))
        for j in range(n):
            pa, pb = P(s0 + (s1 - s0) * j / n), P(s0 + (s1 - s0) * (j + 1) / n)
            if orange and n >= 6 and j in (n // 2, n - 2):   # two wood panels behind the cafe glass (snell-40)
                wall_uv(pa, pb, g0, g1, d=-0.45, mat='copper'); wall_uv(pa, pb, g0, g1, mat='clear')   # seen through clearer glass
            else:
                wall_uv(pa, pb, g0, g1, mat='glass', uvs=[(gu0, gv0), (gu1, gv0), (gu1, gv1), (gu0, gv1)])
            obox('dark', pa, pa, 0.0, 0, 0)
        for j in range(n + 1):
            m = P(s0 + (s1 - s0) * j / n)
            obox('copper' if orange else 'dark', (m[0] - t[0] * 0.03, m[1] - t[1] * 0.03), (m[0] + t[0] * 0.03, m[1] + t[1] * 0.03), 0.08, g0, g1, top=False)   # cafe: bronze-tone mullions
    for (s0, s1) in ds:
        door(P(s0), P(s1), welcome=True)


def door(pa, pb, h=2.4, welcome=False, label=None, top=F2, clear=False):
    """stainless double glass door between plan points pa..pb (front = right side), transom glass up to `top`"""
    L = math.hypot(pb[0] - pa[0], pb[1] - pa[1]); t = ((pb[0] - pa[0]) / L, (pb[1] - pa[1]) / L)
    P = lambda s: (pa[0] + t[0] * s, pa[1] + t[1] * s)
    for k in range(2):
        a, b = P(L * k / 2 + 0.06), P(L * (k + 1) / 2 - 0.06)
        if clear: wall_uv(a, b, T + 0.12, T + h - 0.08, d=-0.03, mat='clear')
        else: wall_uv(a, b, T + 0.12, T + h - 0.08, d=-0.03, mat='glass', uvs=[(du0, dv0), (du1, dv0), (du1, dv1), (du0, dv1)])
        # push bar
        m = P(L * (k + 0.5) / 2)
        obox('steel', P(L * k / 2 + 0.15), P(L * (k + 1) / 2 - 0.15), 0.05, T + 1.0, T + 1.06)
        if welcome:
            a2, b2 = P(L * k / 2 + 0.12), P(L * (k + 1) / 2 - 0.12)
            wall_uv(a2, b2, T + 1.45, T + 1.53, d=0.005, mat='decal', uvs=[ruv('welcome', 0, 0), ruv('welcome', 1, 0), ruv('welcome', 1, 1), ruv('welcome', 0, 1)])
    # stainless frame: jambs, meeting stile, head, threshold
    for s in (0.0, L / 2, L):
        m = P(s); obox('steel', (m[0] - t[0] * 0.05, m[1] - t[1] * 0.05), (m[0] + t[0] * 0.05, m[1] + t[1] * 0.05), 0.1, T, T + h)
    obox('steel', pa, pb, 0.1, T + h - 0.08, T + h + 0.06)
    obox('steel', pa, pb, 0.12, T, T + 0.12)
    # transom
    if top > T + h + 0.1:
        wall_uv(pa, pb, T + h + 0.06, top, d=-0.03, mat='glass', uvs=[(gu0, gv0), (gu1, gv0), (gu1, gv1), (gu0, gv1)])


enc = PLAN['enclosure']
solid = PLAN['enclosureSolid']
solid = (solid if isinstance(solid[0][0], list) else [solid]) if solid else []   # r13i: one segment or a list
for i in range(len(enc) - 1):
    a, b = enc[i], enc[i + 1]
    if [a, b] in solid: wall_uv(a, b, T, F2 + 0.01, mat='pre'); continue
    storefront(a, b)

# ------------------------------------------------------------------ 5. Lower Level vestibule
VE = PLAN['vestibule']
va = VE if signed_area(VE) > 0 else VE[::-1]
LLD = PLAN['lowerLevelDoor']; LLW = PLAN['lowerLevelDoorWest']
# round 8 (snell-32 / snell-30): the Lower Level doors face NW (-v) on the vestibule's north face, between the NE corner pier
# (red sign + blue phone) and the void right pier; the NE face (u = VE[0][0]) is plain precast
U0 = VE[0][0]; PE = U0 + 0.85                  # corner pier u U0..PE (photo: pier then a narrow sidelight, then the doors)
dc = LLD['uv'][0]; w = LLD['w']; DE = PLAN.get('vestDoorEnd', 46.68)     # door centre, door-bay east end (r13f: tower face)
VF = PLAN.get('vestFront', 0.0)
for i in range(len(va)):
    a, b = va[i], va[(i + 1) % len(va)]
    L = math.hypot(b[0] - a[0], b[1] - a[1])
    if L < 0.05: continue
    if abs(a[1] - b[1]) < 0.2 and a[1] < 0 and b[1] < 0: continue          # against the tower (party wall)
    if abs(a[1] - VF) < 0.01 and abs(b[1] - VF) < 0.01 and min(a[0], b[0]) < dc < max(a[0], b[0]):   # north face (v VF, faces -v): pier + sidelight + doors
        ulo, uhi = min(a[0], b[0]), max(a[0], b[0])
        Q = lambda u: (u, VF)                                                   # built from low u to high u -> front = -v
        wall_uv(Q(ulo), Q(PE), T, F2, mat='pre')                                 # corner pier
        if uhi - DE > 0.02: wall_uv(Q(DE), Q(uhi), T, F2, mat='pre')             # behind the void pier and beyond
        for s0, s1 in [(PE, dc - w / 2), (dc + w / 2, DE)]:
            if s1 - s0 < 0.02: continue
            wall_uv(Q(s0), Q(s1), T + 0.1, T + 2.45, d=-0.03, mat='clear')
            obox('steel', Q(s0), Q(s1), 0.1, T, T + 0.1)
        for u in (PE, DE):
            obox('steel', (u - 0.05, 0.0), (u + 0.05, 0.0), 0.12, T, F2)
        door(Q(dc - w / 2), Q(dc + w / 2), h=2.4, top=T + 2.45, clear=True)
        # shallow vestibule interior seen through the clear doors (the lower-level interior beyond is lane B's)
        DI = VF + PLAN.get('vestDepth', 2.4); uin0, uin1 = PE, DE
        wall_uv((uin0, DI), (uin1, DI), T, T + 2.75, mat='pre')
        wall_uv((dc - w / 2, DI - 0.02), (dc + w / 2, DI - 0.02), T + 0.05, T + 2.35, mat='glass', uvs=[(du0, dv0), (du1, dv0), (du1, dv1), (du0, dv1)])
        wall_uv((uin1, DI), (uin1, VF), T, T + 2.75, mat='pre')
        wall_uv((uin0, VF), (uin0, DI), T, T + 2.75, mat='pre')
        cq = [(uin0, VF), (uin1, VF), (uin1, DI), (uin0, DI)]
        cq = cq if signed_area(cq) > 0 else cq[::-1]
        poly_face('lamp', [B(*q, T + 2.75) for q in cq], down=True)
        # slim label band "Snell Library Classrooms | Lower Level" over the doors + small letters on the transom glass
        wall_uv(Q(PE), Q(DE), T + 2.45, T + 2.61, d=0.02, mat='decal', uvs=[ruv('label', 0, 0), ruv('label', 1, 0), ruv('label', 1, 1), ruv('label', 0, 1)])
        wall_uv(Q(PE), Q(DE), T + 2.61, F2, d=-0.03, mat='clear')
        wall_uv(Q(PE + 0.1), Q(DE - 0.1), T + 2.85, T + 3.03, d=-0.01, mat='decal', uvs=[ruv('transom', 0, 0), ruv('transom', 1, 0), ruv('transom', 1, 1), ruv('transom', 0, 1)])
        continue
    if abs(a[0] - 53.6) < 0.01 and abs(b[0] - 53.6) < 0.01:                 # west face with the second classroom door
        vc = LLW['uv'][1]; w = LLW['w']
        lo, hi = min(a[1], b[1]), max(a[1], b[1])
        wall_uv((53.6, lo), (53.6, vc - w / 2 - 0.3), T, F2, mat='pre')
        wall_uv((53.6, vc + w / 2 + 0.3), (53.6, hi), T, F2, mat='pre')
        for s0, s1 in [(vc - w / 2 - 0.3, vc - w / 2), (vc + w / 2, vc + w / 2 + 0.3)]:
            wall_uv((53.6, s0), (53.6, s1), T, T + 2.45, d=-0.03, mat='glass', uvs=[(du0, dv0), (du1, dv0), (du1, dv1), (du0, dv1)])
        door((53.6, vc - w / 2), (53.6, vc + w / 2), h=2.4, top=T + 2.45, clear=True)
        wall_uv((53.6, vc - w / 2 - 0.3), (53.6, vc + w / 2 + 0.3), T + 2.45, T + 2.75, d=0.02, mat='decal', uvs=[ruv('label', 0, 0), ruv('label', 1, 0), ruv('label', 1, 1), ruv('label', 0, 1)])
        wall_uv((53.6, vc - w / 2 - 0.3), (53.6, vc + w / 2 + 0.3), T + 2.75, F2, mat='pre')
        continue
    wall_uv(a, b, T, F2, mat='pre')

# red sign + blue phone tower on the corner pier's north face (owner photos snell-30, snell-32), facing -v
pu = PLAN['phone']['uv'][0]
pv = PLAN['phone']['uv'][1]
wall_uv((pu - 0.24, pv), (pu + 0.24, pv), T + 1.75, T + 2.5, d=0.025, mat='decal', uvs=[ruv('redsign', 0, 0), ruv('redsign', 1, 0), ruv('redsign', 1, 1), ruv('redsign', 0, 1)])
u0p, u1p, v0p, v1p = pu - 0.16, pu + 0.16, pv - 0.17, pv - 0.01
y0p, y1p = T + 0.35, T + 1.65
wall_uv((u0p, v0p), (u1p, v0p), y0p, y1p, mat='decal', uvs=[ruv('phone', 0, 0), ruv('phone', 1, 0), ruv('phone', 1, 1), ruv('phone', 0, 1)])
bl = [ruv('blue', 0.5, 0.5)] * 4
wall_uv((u0p, v1p), (u0p, v0p), y0p, y1p, mat='decal', uvs=bl)
wall_uv((u1p, v0p), (u1p, v1p), y0p, y1p, mat='decal', uvs=bl)
poly_face('decal', [B(u0p, v0p, y1p), B(u1p, v0p, y1p), B(u1p, v1p, y1p), B(u0p, v1p, y1p)], bl)
box('steel', u0p, u1p, v0p + 0.04, v1p, T, y0p)
# roof of the vestibule part that stands inside the double-height void (u 44.3-45.3)
if ARM0 > U0 + 0.05:   # r13f: under the right floor-2 arm the vestibule needs no roof of its own
    rq = [(U0, 0.0), (ARM0, 0.0), (ARM0, 2.65), (U0, 2.65)]
    rq = rq if signed_area(rq) > 0 else rq[::-1]
    poly_face('pre', [B(*q, F2) for q in rq])
    poly_face('soffit', [B(*q, F2 - 0.001) for q in rq], down=True)

# ------------------------------------------------------------------ 6. columns (chamfered precast on dark granite bases)


def chamfer_col(u, v, w, d, y0, y1, c=0.08, mat='pre'):
    hw, hd = w / 2, d / 2
    pts = [(u - hw + c, v - hd), (u + hw - c, v - hd), (u + hw, v - hd + c), (u + hw, v + hd - c), (u + hw - c, v + hd), (u - hw + c, v + hd), (u - hw, v + hd - c), (u - hw, v - hd + c)]
    prism(mat, pts, y0, y1, top=False)


for cdef in PLAN['columns']:
    u, v = cdef['uv']; w, d = cdef['w'], cdef['d']; top = SOF if cdef['top'] == 'soffit' else F2; y0 = cdef.get('y0', T)
    box('plinth', u - w / 2 - 0.05, u + w / 2 + 0.05, v - d / 2 - 0.05, v + d / 2 + 0.05, y0, y0 + 0.42)
    chamfer_col(u, v, w, d, y0 + 0.42, top)
    if cdef['top'] == 'soffit':   # capital block where the double-height column meets the soffit beam
        box('pre', u - w / 2 - 0.08, u + w / 2 + 0.08, v - d / 2 - 0.08, v + d / 2 + 0.08, SOF - 0.5, SOF, top=False)

# #LIKEAHUSKY column: green cylinder with the text, dark base ring; flowers = instances (below)
hu, hv = PLAN['likeAHusky']['uv']; hr = PLAN['likeAHusky']['r']
NS = 20
for k in range(NS):
    a0, a1 = 2 * math.pi * k / NS, 2 * math.pi * (k + 1) / NS
    # angle 0 faces outward to the plaza (-v): put the text there
    def P(a, r): return (hu + math.sin(a) * r, hv - math.cos(a) * r)
    pa, pb = P(a0, hr), P(a1, hr)
    a0p = a0 if a0 < math.pi - 1e-6 else a0 - 2 * math.pi
    s0 = 0.5 + a0p / (2 * math.pi); s1 = s0 + 1 / NS
    wall_uv(pa, pb, T + 0.35, SOF, mat='decal', uvs=[ruv('green', s0, 0.35 / (SOF - T)), ruv('green', s1, 0.35 / (SOF - T)), ruv('green', s1, 1), ruv('green', s0, 1)])
    pa2, pb2 = P(a0, hr + 0.03), P(a1, hr + 0.03)
    wall_uv(pa2, pb2, T, T + 0.35, mat='dark')

# ------------------------------------------------------------------ 7. beams under the floor-2 soffit
for bm in PLAN['beams']: obox('pre', bm['a'], bm['b'], 0.5, F2 - 0.55, F2 + 0.005, top=False, bottom=True)

# ------------------------------------------------------------------ 8. stairs (granite), corner fan, cheeks


def stair(a, b, out, n, run, cheeks=False, foot=0.0):
    rise = (T - foot) / n; FB = min(0.0, foot) - 0.3   # r13: real plaza foot height (DEM); prisms reach below grade
    t = (b[0] - a[0], b[1] - a[1]); L = math.hypot(*t); t = (t[0] / L, t[1] / L)
    q = lambda s, d: (a[0] + t[0] * s + out[0] * d, a[1] + t[1] * s + out[1] * d)
    for k in range(n - 1):
        y = T - (k + 1) * rise; d0, d1 = k * run, (k + 1) * run
        c = [q(0, d0), q(L, d0), q(L, d1), q(0, d1)]
        prism('stair', c, FB, y)
    # top riser (podium edge) at d = 0
    wall_uv(q(0, 0), q(L, 0), T - rise, T, mat='stair', flip=(t[1] * out[0] - t[0] * out[1]) < 0)
    if cheeks:
        Lr = (n - 1) * run
        prism('plinth', [q(L, 0), q(L + 0.0, Lr), q(L + 1.3, Lr), q(L + 1.3, 0)], FB, T + 0.1)


for st in PLAN['stairs']: stair(st['a'], st['b'], st['out'], st['n'], st['run'], st.get('cheeks', False), st.get('foot', 0.0))


def fan_top(top, v):
    """u of a piecewise-linear top edge [(u, v)...] (sorted by v) at v"""
    for (ua, va), (ub, vb) in zip(top, top[1:]):
        if va - 1e-6 <= v <= vb + 1e-6: return ua + (ub - ua) * (v - va) / (vb - va)
    return top[0][0] if v < top[0][1] else top[-1][0]


def fan_stair(top, foot_u, n, foot=0.0, top_y=None):
    """n risers T -> 0 between a slanted top edge and a straight foot line u = foot_u (tread depth varies along v);
    dark granite nosing band along the top edge (snell-42)"""
    TY = T if top_y is None else top_y                 # r13: a flight may start from a landing below the terrace
    rise = (TY - foot) / n; vs = [q[1] for q in top]; FB = min(0.0, foot) - 0.3
    line = lambda k, v: fan_top(top, v) + (foot_u - fan_top(top, v)) * k / (n - 1)
    # round 10 (snell-42: treads barely read): tread tops in the terrace granite (paving), risers in the darker
    # 'stair' granite, and a dark 'plinth' nosing strip along every step edge
    for k in range(n - 1):
        y = TY - (k + 1) * rise
        for va, vb in zip(vs, vs[1:]):
            q = [(line(k, va), va), (line(k + 1, va), va), (line(k + 1, vb), vb), (line(k, vb), vb)]
            prism('stair', q, FB, y, top=False)
            if signed_area(q) < 0: q.reverse()
            poly_face('paving', [B(*c, y) for c in q], [(c[0] / 4.8, c[1] / 4.8) for c in q])
            na, nb = line(k + 1, va), line(k + 1, vb)                              # nosing strip on this tread's front edge
            poly_face('plinth', [B(na - 0.09, va, y + 0.006), B(na, va, y + 0.006), B(nb, vb, y + 0.006), B(nb - 0.09, vb, y + 0.006)])
    for va, vb in zip(vs, vs[1:]):                                       # top riser + nosing band
        wall_uv((fan_top(top, va), va), (fan_top(top, vb), vb), TY - rise, TY, mat='stair')   # faces +u (down the flight)
        poly_face('plinth', [B(fan_top(top, va) - 0.55, va, TY + 0.014), B(fan_top(top, va), va, TY + 0.014), B(fan_top(top, vb), vb, TY + 0.014), B(fan_top(top, vb) - 0.55, vb, TY + 0.014)])


for fs in PLAN.get('fanStairs', []): fan_stair(fs['top'], fs['footU'], fs['n'], fs.get('foot', 0.0), fs.get('topY'))
for ld in PLAN.get('landings', []):                     # r13: stair landings below the terrace (granite block, paved top)
    prism('stair', ld['p'], -0.4, ld['y'], top=False)
    paving_poly(ld['p'], ld['y'] + 0.004)
for ap in PLAN.get('aprons', []):                       # r13e: granite apron at plaza level in front of the e3 lower flight
    prism('stair', ap['p'], ap['y'] - 0.3, ap['y'] + 0.02, top=False)
    paving_poly(ap['p'], ap['y'] + 0.024)
for sp in PLAN.get('steps', []):                         # r13f: single granite treads (NW low tread, snell-34)
    prism('stair', sp['p'], sp['base'] - 0.3, sp['y'])
# r13i: the low wing / entrance block facades meet at (31.21,-0.22) with a sky slit at the seam (~3.5-4.6 m, seen from
# the plaza): precast seam cover over the corner from the terrace up to the low-wing parapet band
box('pre', 31.05, 31.37, -0.32, -0.2, 0.9, 8.0, top=True)   # r14: from the stair's top tread
for bn in PLAN.get('bins', []):                          # r13f: Bigbelly solar compactor pair at the tower plinth (snell-34)
    bu, bv = bn['uv']; hu_, hv_ = bn['d'] / 2, bn['w'] / 2; by = bn.get('y', 0.0)   # r14: base on the walk, door to -v (rot)
    box('dark', bu - hu_, bu + hu_, bv - hv_, bv + hv_, by - 0.1, by + bn['h'])
    box('steel', bu - hu_ - 0.01, bu + hu_ + 0.01, bv - hv_ - 0.01, bv + hv_ + 0.01, by + bn['h'] - 0.06, by + bn['h'] + 0.02)
    if bn.get('rot'):
        f0 = bv - hv_ - 0.012
        wall_uv((bu - hu_ + 0.08, f0), (bu + hu_ - 0.08, f0), by + 0.35, by + 1.12, mat='steel')
        wall_uv((bu - 0.16, f0 - 0.004), (bu + 0.16, f0 - 0.004), by + 0.98, by + 1.08, mat='decal', uvs=[ruv('blue', 0.5, 0.5)] * 4)
        continue
    f0 = bu - hu_ - 0.012
    wall_uv((f0, bv + hv_ - 0.08), (f0, bv - hv_ + 0.08), by + 0.35, by + 1.12, mat='steel')                      # hopper door
    wall_uv((f0 - 0.004, bv + 0.16), (f0 - 0.004, bv - 0.16), by + 0.98, by + 1.08, mat='decal', uvs=[ruv('blue', 0.5, 0.5)] * 4)   # display
for pp in PLAN.get('parapets', []):                     # r14: granite wall on the low-wing ramp's outer side (snell-33)
    prism('granite', pp['p'], pp['y0'], pp['y1'])
for pf in PLAN.get('podiumFaces', []):                  # r14: terrace edge / stair top riser faces (no collider)
    wall_uv(pf['a'], pf['b'], pf['y0'], pf['y1'], mat='granite')
for c in PLAN['stairCorners']:
    n, run = c['n'], c['run']; FT = c.get('foot', 0.0); rise = (T - FT) / n; FB = min(0.0, FT) - 0.3; cu, cv = c['c']; su, sv = c['du'], c['dv']
    for k in range(n - 1):
        y = T - (k + 1) * rise; d0, d1 = k * run, (k + 1) * run
        # L-shaped band: max(du, dv) in [d0, d1]
        prism('stair', [(cu + su * d0, cv), (cu + su * d1, cv), (cu + su * d1, cv + sv * d1), (cu + su * d0, cv + sv * d1)], FB, y)
        if d0 > 0: prism('stair', [(cu, cv + sv * d0), (cu + su * d0, cv + sv * d0), (cu + su * d0, cv + sv * d1), (cu, cv + sv * d1)], FB, y)

# ------------------------------------------------------------------ 9. ramps (paved top, granite sides)
for r in PLAN['ramps']:
    a, b, w, y0, y1 = r['a'], r['b'], r['w'], r['y0'], r['y1']
    t = (b[0] - a[0], b[1] - a[1]); L = math.hypot(*t); t = (t[0] / L, t[1] / L); n = (-t[1] * w / 2, t[0] * w / 2)
    c = [(a[0] - n[0], a[1] - n[1]), (b[0] - n[0], b[1] - n[1]), (b[0] + n[0], b[1] + n[1]), (a[0] + n[0], a[1] + n[1])]
    ys = [y0, y1, y1, y0]
    pts = [B(*c[i], ys[i] + 0.01) for i in range(4)]
    uvs = [(c[i][0] / 4.8, c[i][1] / 4.8) for i in range(4)]
    if signed_area(c) < 0: pts.reverse(); uvs.reverse()
    poly_face('stair' if r.get('kind') == 'bike' else 'paving', pts, uvs)   # r13: bike ramps = smooth granite strips in the flights
    for i, j in ((0, 1), (2, 3)):
        p0, p1 = c[i], c[j]
        quad('stair', B(*p0, min(0.0, y0, y1) - 0.3), B(*p1, min(0.0, y0, y1) - 0.3), B(*p1, ys[j] + 0.01), B(*p0, ys[i] + 0.01), both=True)
    # curb on the outer side (low-wing ramp: toward the plaza)
    if r['name'] == 'lowWing':
        obox('stair', (a[0], a[1] - w / 2 - 0.06), (b[0], b[1] - w / 2 - 0.06), 0.12, 0, 0.15, top=True)


def blob(cu, cv, y0, rx, ry, rh, tone=0.5, nseg=9, nring=5):
    """low-poly ellipsoid shrub mass sitting on y0 (flattened bottom), UV = boxwood atlas region"""
    import random as _r
    rings = []
    for k in range(nring + 1):
        t = k / nring; ph = -0.25 * math.pi + t * 0.75 * math.pi          # from below the equator to the top
        rr = math.cos(ph); yy = y0 + rh * (0.35 + 0.65 * math.sin(ph)) if k else y0
        ring = []
        for j in range(nseg):
            a = 2 * math.pi * j / nseg
            jit = 1.0 + 0.12 * math.sin(3 * a + cu * 7.1 + k)          # lumpy outline
            ring.append((cu + math.cos(a) * rx * rr * jit, cv + math.sin(a) * ry * rr * jit, yy if k else y0))
        rings.append(ring)
    top = (cu, cv, y0 + rh)
    s0 = 0.05 + 0.9 * tone
    for k in range(nring):
        for j in range(nseg):
            j2 = (j + 1) % nseg
            p = [rings[k][j], rings[k][j2], rings[k + 1][j2], rings[k + 1][j]]
            uvs = [ruv('boxwood', (s0 + 0.08 * j / nseg) % 1, 0.1 + 0.8 * k / nring), ruv('boxwood', (s0 + 0.08 * (j + 1) / nseg) % 1, 0.1 + 0.8 * k / nring),
                   ruv('boxwood', (s0 + 0.08 * (j + 1) / nseg) % 1, 0.1 + 0.8 * (k + 1) / nring), ruv('boxwood', (s0 + 0.08 * j / nseg) % 1, 0.1 + 0.8 * (k + 1) / nring)]
            poly_face('decal', [B(*q) for q in p], uvs)
    for j in range(nseg):
        j2 = (j + 1) % nseg
        poly_face('decal', [B(*rings[nring][j]), B(*rings[nring][j2]), B(*top)], [ruv('boxwood', 0.3, 0.9), ruv('boxwood', 0.4, 0.9), ruv('boxwood', 0.35, 1.0)])


def spruce(cu, cv, y0, h, seed=7):
    """treekit spruce (tools/blender/treekit.py: irregular whorls of drooping crossed spray cards) folded into this
    building's own materials so it costs no draw call: cards -> 'decal' (the spray tile is copied into decal.png,
    region 'spruce'), trunk -> 'dark'"""
    sys.path.insert(0, os.path.join(HERE, '..', '..', '..', '..', 'tools', 'blender')); import treekit
    kb = treekit.Batch('snell-spruce'); kb.conifer(seed, h, kind='spruce', loc=B(cu, cv, y0))
    u0, v0, u1, v1 = treekit.TILE['spray']
    for fi, f in enumerate(kb.F):
        pts = [kb.V[i] for i in f]
        if kb.M[fi] == 1: ACC['decal'].face(pts, [ruv('spruce', (kb.UV[i][0] - u0) / (u1 - u0), (kb.UV[i][1] - v0) / (v1 - v0)) for i in f])
        else: ACC['dark'].face(pts, [(0.0, 0.0)] * len(f))
    print('spruce tris', kb.tris)


def shrubs(u0, u1, v0, v1, y0, big=False, seed=1):
    import random as _r
    R = _r.Random(seed)
    step = 0.95 if big else 0.7
    nu = max(1, round((u1 - u0) / step)); nv = max(1, round((v1 - v0) / step))
    for i in range(nu):
        for j in range(nv):
            cu = u0 + (i + 0.5) * (u1 - u0) / nu + R.uniform(-0.12, 0.12)
            cv = v0 + (j + 0.5) * (v1 - v0) / nv + R.uniform(-0.12, 0.12)
            r = (0.62 if big else 0.45) * R.uniform(0.85, 1.2)
            h = (0.85 if big else 0.5) * R.uniform(0.8, 1.25)
            blob(cu, cv, y0, r, r * R.uniform(0.85, 1.15), h, tone=R.random())


# ------------------------------------------------------------------ 9b. SW covered ground floor (e3 south jog + e4, next to the
# elevator tower; owner photos snell-42 / isec-exp-22). Depth and grade floor are estimated.
SWC = PLAN['swCovered']; sy0 = SWC['y']
paving_poly(SWC['p'], sy0 + 0.01)
swp = SWC['p'] if signed_area(SWC['p']) > 0 else SWC['p'][::-1]
poly_face('soffit', [B(*q, F2) for q in swp], [(q[0] / SOFT, q[1] / SOFT) for q in swp], down=True)
bu0, bv0, bu1, bv1 = win_uv('black2x2', True)


def glass_run(pa, pb, y0, mod=1.6, h=2.9):
    """dark glazing y0..y0+h in ~mod-wide lites from pa to pb, precast above to F2"""
    L_ = math.hypot(pb[0] - pa[0], pb[1] - pa[1]); n = max(1, round(L_ / mod))
    for k in range(n):
        qa = (pa[0] + (pb[0] - pa[0]) * k / n, pa[1] + (pb[1] - pa[1]) * k / n); qb = (pa[0] + (pb[0] - pa[0]) * (k + 1) / n, pa[1] + (pb[1] - pa[1]) * (k + 1) / n)
        wall_uv(qa, qb, y0, y0 + h, mat='glass', uvs=[(bu0, bv0), (bu1, bv0), (bu1, bv1), (bu0, bv1)])
    if y0 + h < F2 - 0.01: wall_uv(tuple(pa), tuple(pb), y0 + h, F2, mat='pre')


# round 8 (snell-42): raised to T and joined to the e3 covered terrace (no wall at u 61); back glazing at v 54.3
glass_run(tuple(SWC['p'][3]), tuple(SWC['p'][2]), sy0, h=F2 - sy0)      # back (south) glazing, full height to the soffit (snell-42), faces north


# ------------------------------------------------------------------ 9c. e3 door bay paving + covered terrace behind the jog pier
E3G = PLAN['e3']['glassU']
E3B, E3D = PLAN['e3']['backU'], PLAN['e3']['doorBayV']
paving_poly([[E3B, 31.0], [60.6, 31.0], [60.6, 38.0], [61.55, 38.0], [61.35, 45.67], [E3B, 45.67]], T + 0.006)   # r13 ruling: thin vestibule, open covered terrace behind it   # r13: door bay at u 58.4, deep covered terrace south of it   # r13: clipped at the e3 flight (v 31.2-37.7)   # round 9: clipped at the fan stair top edge   # granite paving, whole e3 bay (back line u 53.1, round 7)
E3S = PLAN['e3SouthCovered']['p']                          # (53.1,45.67) (61,45.67) (61,54.3) (53.1,54.3)
paving_poly(E3S, T + 0.004)
e3p = E3S if signed_area(E3S) > 0 else E3S[::-1]
poly_face('soffit', [B(*q, F2) for q in e3p], [(q[0] / SOFT, q[1] / SOFT) for q in e3p], down=True)
glass_run(tuple(E3S[0]), tuple(E3S[3]), T)                 # west back (u 53.1), faces +u
glass_run(tuple(E3S[3]), tuple(E3S[2]), T, h=F2 - T)        # south back, full height (snell-42 glass head ~4.5 abs) (v 54.3), faces north; east side open to swCovered
f2face((PLAN['e3']['floor2U'], E3S[0][1]), tuple(E3S[1]))                       # floor-2 face above the canopy, facing the high e3 bay (r13: from the e3 glass line)
obox('pre', (PLAN['e3']['floor2U'], E3S[0][1]), tuple(E3S[1]), 0.5, F2 - 0.08, F2 + 0.005, top=False, bottom=True)   # canopy edge: flush with the soffit (snell-42 round 8: beam bottom at ~4.5 abs, the 0.55 m drop read 0.6 m too low)


# ------------------------------------------------------------------ 9d. light well between the ISEC bridge deck and the SW wing
# (owner photo isec-exp-24): south of the elevator landing the deck's east edge stands 1.5-2.7 m off the wing's west wall
# (BPDA line); the slot drops to basement windows (depth not measured: -2.4 assumed). The photo's mesh guard on the deck is
# the ISEC landing's own south guard (isec-bridge.js); at grade, under the deck edge, the well gets the same stainless frame
# with woven wire mesh along its open west edge and both ends. Tower SW corner = s -1.18 on the wall line (ISEC tower rotated parallel to the wing, 58adaf3).
def XZ2UV(x, z):
    dx, dz = x - 110.7, z - 112.0
    return (-0.8681 * dx + 0.4963 * dz, 0.4963 * dx + 0.8681 * dz)


LW_A, LW_T = (74.08, 195.67), (0.47067, 0.88231)               # wing NW corner, along the west wall to the SW corner
LW_N = (-0.88231, 0.47067)                                     # out of the wing (west, toward the bridge deck)
LW_D = -2.4
# deck east edge offset from the wall (isec-bridge.js centreline + 2.5 m), minus 0.15 m clearance under the fascia
LW_EDGE = [(-1.18, 1.58), (0.0, 1.71), (2.0, 1.92), (4.0, 2.13), (6.0, 2.31), (8.0, 2.46), (10.0, 2.56), (12.0, 2.62), (14.5, 2.67), (17.04, 2.66)]
LW_IN = 0.15
def lw(s_, o_): return XZ2UV(LW_A[0] + LW_T[0] * s_ + LW_N[0] * o_, LW_A[1] + LW_T[1] * s_ + LW_N[1] * o_)
def wall2(a, b, y0, y1, **k):
    wall_uv(a, b, y0, y1, **k); wall_uv(b, a, y0, y1, **k)


lwWall = [lw(s_, 0.02) for (s_, _) in LW_EDGE]                 # wing face (s >= 0) + short return wall north of the corner
lwOut = [lw(s_, d_ - LW_IN) for (s_, d_) in LW_EDGE]
fl = lwWall + lwOut[::-1]; fl = fl if signed_area(fl) > 0 else fl[::-1]
poly_face('plinth', [B(*q, LW_D) for q in fl]); poly_face('plinth', [B(*q, LW_D) for q in fl], down=True)
for i in range(len(lwOut) - 1):                                # outer retaining wall + coping-free top at grade
    wall2(lwOut[i], lwOut[i + 1], LW_D, 0.0, mat='pre')
wall2(lwWall[0], lwOut[0], LW_D, 0.0, mat='pre'); wall2(lwWall[-1], lwOut[-1], LW_D, 0.0, mat='pre')
wall2(lw(-1.18, 0.02), lw(0.0, 0.02), LW_D, 0.0, mat='pre')    # return under the tower / wing gap
WS0, WS1 = 0.0, 17.04
nb_ = max(1, round((WS1 - WS0) / 1.6))
for k in range(nb_):                                           # basement windows in the wing wall
    qa, qb = lw(WS0 + (WS1 - WS0) * k / nb_ + 0.12, 0.03), lw(WS0 + (WS1 - WS0) * (k + 1) / nb_ - 0.12, 0.03)
    wall2(qa, qb, LW_D + 0.25, -0.45, mat='glass', uvs=[(bu0, bv0), (bu1, bv0), (bu1, bv1), (bu0, bv1)])
wall2(lw(WS0, 0.02), lw(WS1, 0.02), -0.45, 0.0, mat='pre'); wall2(lw(WS0, 0.02), lw(WS1, 0.02), LW_D, LW_D + 0.25, mat='pre')
# guard: posts, top + bottom rail, mesh panels along the open west edge and the two ends
mesh_uv = [ruv('mesh', 0, 0), ruv('mesh', 1, 0), ruv('mesh', 1, 1), ruv('mesh', 0, 1)]
gl = [(lwWall[0], lwOut[0])] + [(lwOut[i], lwOut[i + 1]) for i in range(len(lwOut) - 1)] + [(lwOut[-1], lwWall[-1])]
for (pa, pb) in gl:
    L_ = math.hypot(pb[0] - pa[0], pb[1] - pa[1]); n_ = max(1, round(L_ / 1.25))
    for k in range(n_ + 1):
        m_ = (pa[0] + (pb[0] - pa[0]) * k / n_, pa[1] + (pb[1] - pa[1]) * k / n_)
        box('steel', m_[0] - 0.025, m_[0] + 0.025, m_[1] - 0.025, m_[1] + 0.025, 0.0, 1.07)
    obox('steel', pa, pb, 0.05, 1.03, 1.08); obox('steel', pa, pb, 0.03, 0.08, 0.11)
    wall2(pa, pb, 0.11, 1.03, mat='decal', uvs=mesh_uv)


# ------------------------------------------------------------------ 10. planters
for pl in PLAN['planters']:
    base = pl['base'] if isinstance(pl['base'], (int, float)) else (0.0 if pl['base'] == 'ground' else T)
    top = (T if pl['base'] == 'ground' else T) + pl['h']
    mat = 'stair' if pl['kind'] in ('granite', 'conifer', 'grasses') else 'pre'
    p = pl['p']; u0 = min(q[0] for q in p); u1 = max(q[0] for q in p); v0 = min(q[1] for q in p); v1 = max(q[1] for q in p)
    if pl['kind'] == 'wall': prism(mat, p, base, top, top=True); continue     # plain low wall, no soil / shrubs
    prism(mat, p, base, top, top=False)
    th = 0.18
    for (a0, a1, b0, b1) in [(u0, u1, v0, v0 + th), (u0, u1, v1 - th, v1), (u0, u0 + th, v0, v1), (u1 - th, u1, v0, v1)]:
        poly_face(mat, [B(a0, b0, top), B(a1, b0, top), B(a1, b1, top), B(a0, b1, top)])
    sy = top - 0.12
    sl = [ruv('soil', 0, 0), ruv('soil', 1, 0), ruv('soil', 1, 1), ruv('soil', 0, 1)]
    poly_face('decal', [B(u0 + th, v0 + th, sy), B(u1 - th, v0 + th, sy), B(u1 - th, v1 - th, sy), B(u0 + th, v1 - th, sy)], sl)
    for (a0, a1, b0, b1) in [(u0 + th, u1 - th, v0 + th, v0 + th), (u0 + th, u1 - th, v1 - th, v1 - th)]:
        pass
    # rounded shrub masses (boxwood / rhododendron clumps, owner photos snell-37/40/42): jittered ellipsoids
    if pl['kind'] == 'conifer':   # one narrow conifer (stacked tapering masses) + a few bare shrub stems (snell-42)
        cu, cv = pl.get('tree', ((u0 + u1) / 2 - 0.25, (v0 + v1) / 2 - 0.2))
        spruce(cu, cv, sy, pl.get('treeH', 3.3), seed=7)   # round 10: loose treekit spruce, not stacked masses;
        spruce(cu + 0.03, cv - 0.04, sy, pl.get('treeH', 3.3) * 0.94, seed=11)   # second whorl set: a fuller crown (one card set reads sparse)
        continue
    if pl['kind'] == 'grasses':   # r13 (Commons 04): low grass tufts, sparse, plus a few small shrubs
        import random as _r
        R = _r.Random(int(u0 * 10) + 3)
        nu = max(1, round((u1 - u0 - 2 * th) / 0.75)); nv = max(1, round((v1 - v0 - 2 * th) / 0.75))
        for i in range(nu):
            for j in range(nv):
                if R.random() < 0.3: continue
                cu = u0 + th + (i + 0.5) * (u1 - u0 - 2 * th) / nu + R.uniform(-0.15, 0.15)
                cv = v0 + th + (j + 0.5) * (v1 - v0 - 2 * th) / nv + R.uniform(-0.15, 0.15)
                big_ = R.random() < 0.12
                r_ = (0.4 if big_ else 0.28) * R.uniform(0.85, 1.15)
                blob(cu, cv, sy, r_, r_ * R.uniform(0.8, 1.2), (0.55 if big_ else 0.32) * R.uniform(0.8, 1.2), tone=0.15 + 0.3 * R.random())
        continue
    shrubs(u0 + th, u1 - th, v0 + th, v1 - th, sy, big=(pl['kind'] == 'granite'), seed=len(pl['p']) * 7 + int(u0 * 10))


# dark granite block at the right end of the NW stair (against the tower base, ref 02)
prism('plinth', [(47.8, -2.28), (49.1, -2.28), (49.1, 0.0), (47.8, 0.0)], 0, T + 0.12)

# ------------------------------------------------------------------ 11. rails (steel pipe, mid rail, posts) + signs


def rail(pts, ya, yb, h=0.95):
    tot = sum(math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]) for i in range(len(pts) - 1))
    acc = 0.0
    for i in range(len(pts) - 1):
        a, b = pts[i], pts[i + 1]; L = math.hypot(b[0] - a[0], b[1] - a[1])
        y0 = ya + (yb - ya) * acc / tot; y1 = ya + (yb - ya) * (acc + L) / tot
        for hh in (h, 0.5):
            pipe('steel', (a[0], a[1], y0 + hh), (b[0], b[1], y1 + hh), r=0.022 if hh == h else 0.016)
        n = max(1, round(L / 1.6))
        for k in range(n + 1):
            s = k / n; p = (a[0] + (b[0] - a[0]) * s, a[1] + (b[1] - a[1]) * s); y = y0 + (y1 - y0) * s
            pipe('steel', (p[0], p[1], y), (p[0], p[1], y + h + 0.02), r=0.022)
        acc += L


for r in PLAN['rails']:
    if r.get('y') == 'T': ya = yb = T
    else: ya, yb = r['y0'], r['y1']
    rail(r['p'], ya, yb)
    if r.get('loop'):            # r13f: goose-neck loop at the top end, returning to the terrace (snell-32)
        (ax, av), (bx, bv) = r['p'][0], r['p'][1]; Lr = math.hypot(ax - bx, av - bv); tx, tv = (ax - bx) / Lr, (av - bv) / Lr
        pts3 = [(ax, av, ya + 0.95)] + [(ax + tx * 0.18 * math.sin(k * math.pi / 6), av + tv * 0.18 * math.sin(k * math.pi / 6), ya + 0.95 - 0.18 * (1 - math.cos(k * math.pi / 6))) for k in range(1, 7)]
        pts3.append((pts3[-1][0] - tx * 0.02, pts3[-1][1] - tv * 0.02, ya + 0.05))
        for p0, p1 in zip(pts3, pts3[1:]): pipe('steel', p0, p1, r=0.022)
    if r.get('sign'):
        a, b = r['p'][0], r['p'][-1]; s = 0.55
        pm = (a[0] + (b[0] - a[0]) * s, a[1] + (b[1] - a[1]) * s); ym = ya + (yb - ya) * s
        t = (b[0] - a[0], b[1] - a[1]); L = math.hypot(*t); t = (t[0] / L * 0.15, t[1] / L * 0.15)
        nb = [ruv('nobike', 0, 0), ruv('nobike', 1, 0), ruv('nobike', 1, 1), ruv('nobike', 0, 1)]
        for sg in (1, -1):
            off = (t[1] / 0.15 * 0.03 * sg, -t[0] / 0.15 * 0.03 * sg)
            pa = (pm[0] - t[0] * sg + off[0], pm[1] - t[1] * sg + off[1]); pb = (pm[0] + t[0] * sg + off[0], pm[1] + t[1] * sg + off[1])
            wall_uv(pa, pb, ym + 0.3, ym + 0.75, mat='decal', uvs=nb)

# ------------------------------------------------------------------ 12. instanced props (Geometry Nodes)
PROTO = bpy.data.collections.get('uc-prototypes') or bpy.data.collections.new('uc-prototypes')
if PROTO.name not in [c.name for c in bpy.context.scene.collection.children]: bpy.context.scene.collection.children.link(PROTO)


def proto_mesh(name, build, mats):
    """build(acc) fills an Acc in LOCAL metres (x right, y forward, z up); mats = list of material keys used"""
    for o in list(PROTO.objects):
        if o.name == name: bpy.data.objects.remove(o)
    me = bpy.data.meshes.new(name)
    parts = {k: Acc() for k in mats}
    build(parts)
    verts = []; faces = []; uvs = []; mi = []
    for idx, k in enumerate(mats):
        A = parts[k]; b = len(verts); verts += A.v
        for f, uv in zip(A.f, A.uv): faces.append(tuple(i + b for i in f)); uvs.append(uv); mi.append(idx)
    me.from_pydata(verts, [], faces)
    uvl = me.uv_layers.new(name='UVMap')
    li = 0
    for pi, poly in enumerate(me.polygons):
        for j, l in enumerate(poly.loop_indices): uvl.data[l].uv = uvs[pi][j]
        poly.material_index = mi[pi]
    for k in mats: me.materials.append(mat_of(k))
    me.validate(); me.update()
    o = bpy.data.objects.new(name, me); PROTO.objects.link(o); o.hide_set(True); o.hide_render = True; o.hide_viewport = True
    return o


def mat_of(k):
    return OBJ[k].data.materials[0]


def lbox(A, x0, x1, y0, y1, z0, z1, uv=None):
    c = [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]
    for i in range(4):
        a, b = c[i], c[(i + 1) % 4]
        A.face([(a[0], a[1], z0), (b[0], b[1], z0), (b[0], b[1], z1), (a[0], a[1], z1)], uv or [(0, 0), (1, 0), (1, 1), (0, 1)])
    A.face([(x, y, z1) for x, y in c], uv or [(0, 0), (1, 0), (1, 1), (0, 1)])


def ltube(A, p0, p1, r=0.012, seg=5):
    a = Vector(p0); b = Vector(p1); d = b - a
    if d.length < 1e-6: return
    dn = d.normalized(); up = Vector((0, 0, 1)) if abs(dn.z) < 0.9 else Vector((1, 0, 0))
    x = dn.cross(up).normalized(); y = dn.cross(x).normalized()
    ring = [(x * math.cos(2 * math.pi * k / seg) + y * math.sin(2 * math.pi * k / seg)) * r for k in range(seg)]
    for k in range(seg):
        k2 = (k + 1) % seg
        A.face([tuple(a + ring[k]), tuple(b + ring[k]), tuple(b + ring[k2]), tuple(a + ring[k2])], [(0, 0), (1, 0), (1, 1), (0, 1)])


def ldisc(A, cx, cy, z, r, seg=14, down=False):
    pts = [(cx + r * math.cos(2 * math.pi * k / seg), cy + r * math.sin(2 * math.pi * k / seg), z) for k in range(seg)]
    uv = [(0.5 + 0.5 * math.cos(2 * math.pi * k / seg), 0.5 + 0.5 * math.sin(2 * math.pi * k / seg)) for k in range(seg)]
    A.face(pts[::-1] if down else pts, uv[::-1] if down else uv)


def b_table(P):
    A = P['steel']
    ldisc(A, 0, 0, 0.74, 0.38); ldisc(A, 0, 0, 0.72, 0.38, down=True)
    ltube(A, (0, 0, 0.02), (0, 0, 0.72), r=0.03, seg=6)
    for k in range(4):
        a = math.pi / 4 + k * math.pi / 2; ltube(A, (0, 0, 0.03), (0.3 * math.cos(a), 0.3 * math.sin(a), 0.01), r=0.015)


def b_chair(P):
    A = P['steel']
    # wire chair: slatted seat, back, legs (snell-37/40)
    for k in range(6):
        y = -0.2 + k * 0.08; ltube(A, (-0.21, y, 0.45), (0.21, y, 0.45), r=0.008, seg=4)
    ltube(A, (-0.22, -0.22, 0.45), (-0.22, 0.2, 0.45), r=0.01); ltube(A, (0.22, -0.22, 0.45), (0.22, 0.2, 0.45), r=0.01)
    for k in range(5):
        z = 0.55 + k * 0.08; ltube(A, (-0.21, 0.24, z), (0.21, 0.24, z), r=0.008, seg=4)
    for x in (-0.22, 0.22):
        ltube(A, (x, -0.22, 0.0), (x, 0.2, 0.45), r=0.011); ltube(A, (x, 0.2, 0.0), (x, -0.22, 0.45), r=0.011)
        ltube(A, (x, 0.2, 0.45), (x, 0.26, 0.9), r=0.011)


def b_rack(P):
    A = P['steel']
    # one 0.45 m wave of a steel wave bike rack (x along the rack)
    pts = []
    for k in range(13):
        s = k / 12; x = -0.225 + 0.45 * s
        z = 0.06 + 0.8 * math.sin(math.pi * s) ** 0.6
        pts.append((x, 0, z))
    for i in range(len(pts) - 1): ltube(A, pts[i], pts[i + 1], r=0.024, seg=5)
    ltube(A, (-0.225, 0, 0.0), (-0.225, 0, 0.07), r=0.024, seg=5)


def b_bike(P):
    A = P['dark']
    for cx in (-0.52, 0.52):   # wheels
        seg = 14; r = 0.33
        for k in range(seg):
            a0, a1 = 2 * math.pi * k / seg, 2 * math.pi * (k + 1) / seg
            ltube(A, (cx + r * math.cos(a0), 0, 0.34 + r * math.sin(a0)), (cx + r * math.cos(a1), 0, 0.34 + r * math.sin(a1)), r=0.02, seg=4)
    for p0, p1 in [((-0.52, 0, 0.34), (-0.05, 0, 0.36)), ((-0.05, 0, 0.36), (-0.15, 0, 0.82)), ((-0.15, 0, 0.82), (0.38, 0, 0.84)),
                   ((0.38, 0, 0.84), (-0.05, 0, 0.36)), ((-0.52, 0, 0.34), (-0.15, 0, 0.82)), ((0.52, 0, 0.34), (0.42, 0, 0.95)),
                   ((0.42, -0.25, 1.0), (0.42, 0.25, 1.0)), ((-0.2, 0, 0.9), (-0.15, 0, 0.82))]:
        ltube(A, p0, p1, r=0.017, seg=4)
    lbox(A, -0.3, -0.1, -0.05, 0.05, 0.9, 0.94)


def b_scooter(P):
    A = P['dark']
    lbox(A, -0.45, 0.4, -0.08, 0.08, 0.06, 0.11)
    ltube(A, (0.4, 0, 0.1), (0.48, 0, 1.0), r=0.02); ltube(A, (0.48, -0.22, 1.0), (0.48, 0.22, 1.0), r=0.015)
    for cx in (-0.45, 0.45): ldisc(A, cx, 0, 0.1, 0.1, seg=10)


def b_downlight(P):
    A = P['lamp']
    ldisc(A, 0, 0, 0, 0.075, seg=12, down=True)    # small round recessed downlight (snell-40)


def b_flower(i):
    def f(P):
        A = P['decal']; r = 0.5 if i % 2 == 0 else 0.42   # r13f: ~1 m discs (snell-34)
        uv = [ruv(f'flower{i}', 0, 0), ruv(f'flower{i}', 1, 0), ruv(f'flower{i}', 1, 1), ruv(f'flower{i}', 0, 1)]
        A.face([(-r, 0, -r), (r, 0, -r), (r, 0, r), (-r, 0, r)], uv)
        A.face([(r, 0.01, -r), (-r, 0.01, -r), (-r, 0.01, r), (r, 0.01, r)], [uv[1], uv[0], uv[3], uv[2]])
    return f


protos = {
    'table': proto_mesh('uc-proto-table', b_table, ['steel']), 'chair': proto_mesh('uc-proto-chair', b_chair, ['steel']),
    'rack': proto_mesh('uc-proto-rack', b_rack, ['steel']), 'bike': proto_mesh('uc-proto-bike', b_bike, ['dark']),
    'scooter': proto_mesh('uc-proto-scooter', b_scooter, ['dark']), 'downlight': proto_mesh('uc-proto-downlight', b_downlight, ['lamp']),
}
for i in range(4): protos[f'flower{i}'] = proto_mesh(f'uc-proto-flower{i}', b_flower(i), ['decal'])

# placements: (proto, (u, v), y, yaw in plan (radians, 0 = local +x along plan +u))
PL = []
YAW0 = math.atan2(-UZ, UX)    # plan +u direction as a Blender rotation about Z (Blender y = -game z)


def put(k, u, v, y, a=0.0, s=1.0): PL.append((k, B(u, v, y), YAW0 + a, s))


for (tu, tv) in PLAN['cafe']['tables']:
    put('table', tu, tv, T, 0.3)
    for j in range(PLAN['cafe']['chairsPerTable']):
        a = 2 * math.pi * j / PLAN['cafe']['chairsPerTable'] + tu * 0.7
        cu, cv = tu + math.cos(a) * 0.68, tv + math.sin(a) * 0.68
        put('chair', cu, cv, T, a - math.pi / 2)     # chair faces the table (its +y back points away)
for rk in PLAN['bikeRacks']:
    a, b = rk['a'], rk['b']; L = math.hypot(b[0] - a[0], b[1] - a[1]); n = max(1, int(L / 0.45)); ang = math.atan2(b[1] - a[1], b[0] - a[0])
    for k in range(n):
        s = (k + 0.5) / n; put('rack', a[0] + (b[0] - a[0]) * s, a[1] + (b[1] - a[1]) * s, rk.get('y', T), ang, rk.get('scale', 1.0))
# bikes across the racks (owner photos: many bikes at the back of the void and the west arcade) + one scooter
for (u, v, a) in [(45.3, 8.9, 1.57), (46.2, 8.9, 1.57), (47.0, 8.9, 1.57), (50.2, 5.0, 1.57), (51.6, 5.0, 1.57), (52.7, 5.0, 1.57)]:
    put('bike', u, v, T, a)
put('scooter', 44.3, 8.75, T, 0.2)
# downlights: 3 m grid under the floor-2 soffit and the double-height soffits
for gu in [x * 3.0 + 1.5 for x in range(10, 20)]:
    for gv in [y * 3.0 + 1.5 for y in range(-1, 11)]:
        if (pip(gu, gv, SOFF2) or pip(gu, gv, SOFF2W)) and not pip(gu, gv, VE): put('downlight', gu, gv, F2 - 0.012)
for zone in [VOIDH] + HIGH:
    u0 = min(q[0] for q in zone); u1 = max(q[0] for q in zone); v0 = min(q[1] for q in zone); v1 = max(q[1] for q in zone)
    nu = max(1, round((u1 - u0) / 3)); nv = max(1, round((v1 - v0) / 3))
    for i in range(nu):
        for j in range(nv):
            pu, pv = u0 + (i + 0.5) * (u1 - u0) / nu, v0 + (j + 0.5) * (v1 - v0) / nv
            if pip(pu, pv, zone): put('downlight', pu, pv, SOF - 0.012)
for zone in [E3S, SWC['p']]:                                  # one-storey covered parts (ceiling at F2)
    u0 = min(q[0] for q in zone); u1 = max(q[0] for q in zone); v0 = min(q[1] for q in zone); v1 = max(q[1] for q in zone)
    nu = max(1, round((u1 - u0) / 2.4)); nv = max(1, round((v1 - v0) / 2.4))
    for i in range(nu):
        for j in range(nv):
            pu, pv = u0 + (i + 0.5) * (u1 - u0) / nu, v0 + (j + 0.5) * (v1 - v0) / nv
            if pip(pu, pv, zone): put('downlight', pu, pv, F2 - 0.012)
# flowers on top of the #LIKEAHUSKY column (stylised discs, facing the plaza)
for i, (da, y, rr) in enumerate([(-0.5, 6.25, 0.5), (0.35, 6.75, 0.52), (-0.15, 7.25, 0.48), (0.6, 5.85, 0.5), (-0.75, 7.0, 0.46)]):
    put(f'flower{i % 4}', hu + math.sin(da) * rr, hv - math.cos(da) * rr, y, da)


def instancer(target_key, kinds):
    """GN modifier on OBJ[target_key]: join its own mesh with realised instances of the given prototypes"""
    o = OBJ[target_key]
    for m in list(o.modifiers):
        if m.name.startswith('uc-'): o.modifiers.remove(m)
    pts_kinds = [k for k in kinds if any(p[0] == k for p in PL)]
    if not pts_kinds: return
    ng = bpy.data.node_groups.new(f'uc-inst-{target_key}', 'GeometryNodeTree')
    ng.interface.new_socket('Geometry', in_out='INPUT', socket_type='NodeSocketGeometry')
    ng.interface.new_socket('Geometry', in_out='OUTPUT', socket_type='NodeSocketGeometry')
    N = ng.nodes; Lk = ng.links
    gi = N.new('NodeGroupInput'); go = N.new('NodeGroupOutput')
    join = N.new('GeometryNodeJoinGeometry')
    Lk.new(gi.outputs[0], join.inputs[0])
    for k in pts_kinds:
        # point cloud object for this prototype
        name = f'uc-points-{k}'
        old = bpy.data.objects.get(name)
        if old: bpy.data.objects.remove(old)
        me = bpy.data.meshes.new(name)
        P = [p for p in PL if p[0] == k]
        me.from_pydata([p[1] for p in P], [], [])
        at = me.attributes.new('yaw', 'FLOAT', 'POINT'); at.data.foreach_set('value', [p[2] for p in P])
        sc = me.attributes.new('scl', 'FLOAT', 'POINT'); sc.data.foreach_set('value', [p[3] for p in P])
        po = bpy.data.objects.new(name, me); PROTO.objects.link(po); po.hide_set(True); po.hide_render = True; po.hide_viewport = True
        oi = N.new('GeometryNodeObjectInfo'); oi.inputs['Object'].default_value = po; oi.transform_space = 'RELATIVE'
        pi_ = N.new('GeometryNodeObjectInfo'); pi_.inputs['Object'].default_value = protos[k]; pi_.transform_space = 'ORIGINAL'
        iop = N.new('GeometryNodeInstanceOnPoints')
        Lk.new(oi.outputs['Geometry'], iop.inputs['Points']); Lk.new(pi_.outputs['Geometry'], iop.inputs['Instance'])
        na = N.new('GeometryNodeInputNamedAttribute'); na.data_type = 'FLOAT'; na.inputs['Name'].default_value = 'yaw'
        cx = N.new('ShaderNodeCombineXYZ'); Lk.new(na.outputs['Attribute'], cx.inputs['Z'])
        e2r = N.new('FunctionNodeEulerToRotation'); Lk.new(cx.outputs[0], e2r.inputs[0]); Lk.new(e2r.outputs[0], iop.inputs['Rotation'])
        rz = N.new('GeometryNodeRealizeInstances'); Lk.new(iop.outputs[0], rz.inputs[0]); Lk.new(rz.outputs[0], join.inputs[0])
    Lk.new(join.outputs[0], go.inputs[0])
    md = o.modifiers.new('uc-instances', 'NODES'); md.node_group = ng


instancer('steel', ['table', 'chair', 'rack'])
instancer('dark', ['bike', 'scooter'])
instancer('lamp', ['downlight'])
instancer('decal', ['flower0', 'flower1', 'flower2', 'flower3'])

# ------------------------------------------------------------------ write accumulated geometry into the material objects
for k, A in ACC.items():
    if not A.f: continue
    o = OBJ[k]; me = o.data
    bm = bmesh.new(); bm.from_mesh(me)
    uvl = bm.loops.layers.uv.get('UVMap') or bm.loops.layers.uv.verify()
    mi = list(me.materials).index(mat_of(k)) if mat_of(k) in list(me.materials) else 0
    for f, uv in zip(A.f, A.uv):
        vs = [bm.verts.new(A.v[i]) for i in f]
        try: face = bm.faces.new(vs)
        except ValueError: continue
        face.material_index = mi
        for l, t in zip(face.loops, uv): l[uvl].uv = t
    # triangulate the new n-gons (concave plan polygons)
    ng = [f for f in bm.faces if len(f.verts) > 4]
    bm.normal_update()   # r13h: new faces have no normal yet; ear clipping without one cut a stray triangle over the e3 upper flight
    if ng: bmesh.ops.triangulate(bm, faces=ng, quad_method='BEAUTY', ngon_method='EAR_CLIP')
    bmesh.ops.remove_doubles(bm, verts=[v for v in bm.verts], dist=0.0005) if False else None
    bm.to_mesh(me); bm.free(); me.update()
    print('[uc]', k, o.name, 'faces', len(me.polygons))

bpy.context.scene['neu_undercroft'] = 'research/buildings/snell-library/undercroft/build_undercroft.py'
bpy.ops.wm.save_as_mainfile(filepath=OUT, compress=True)
print('WROTE', OUT)
