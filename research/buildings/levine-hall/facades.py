# Levine Hall (106-122 St. Stephen St) - facade campaign, round 2 (2026-12-23). Re-runnable headless bpy script:
#   blender -b assets/blender/north/levine-hall.blend --python research/buildings/levine-hall/facades.py
#
# The r1 exterior (2026-12-18) is baked as one mesh per material (levine_brick, levine_stone, ...); its scratch
# generator is not in the repo, so this script edits that mesh in place, idempotently:
#   1. PORTALS: deletes every face of the four limestone entrance surrounds (and their doors, fanlights, lanterns)
#      inside each portal zone - keeping the stoops and their iron rails - and rebuilds them in detail from the
#      St Stephen panos (2369724743802338, 2229612107912556, 1607216994046625, 2026-11-22): panelled piers on plinth
#      blocks, necking + moulded capitals, scroll consoles at the impost, an elliptical arch with a stepped archivolt
#      and an outer roll moulding, tapered keystone with a cartouche, spandrels, architrave / panelled frieze /
#      two-step cornice with scroll volutes at both ends, the recessed glazed double door with sidelight panels,
#      transom and a muntined elliptical fanlight, recess floor, and two iron lanterns on the pier fronts.
#      3.4 m wide, projecting 0.5 m, arch span 2.2; springing 3.2 / rise 1.2 (crown unchanged) from the round-2 pose fits
#      (r1's springing 3.8 left the capitals ~0.6 m high in both solved views),
#      cornice top 5.25 (directly under the 2nd-floor sills at 5.30), door 0.4 m back from the wall face.
#   2. COLOUR: the buff brick read too warm. Shaded brick in the 2026 overcast panos samples #6c635a-#8e806e
#      (R:G:B ~ 1 : 0.91 : 0.80); the brick map is re-tinted from a kept copy of the original (lv_brick_src) to
#      that chroma at the original luminance. Limestone is cooled to #d0c9b9 (portals read grey-white).
#   3. Materials keep their honest names (brick_buff, limestone, frame_bronze_dark, interior_dark,
#      roof_membrane_white, glassLitLevine, lampLevine), every mesh keeps a UV map; saves; exports the GLB.
import bpy, bmesh, math, os, sys
import numpy as np

REPO = os.path.abspath(os.path.join(os.path.dirname(bpy.data.filepath), '..', '..', '..'))
RENAME = {'lvBrick': 'brick_buff', 'lvStone': 'limestone', 'lvFrameDark': 'frame_bronze_dark',
          'lvInterior': 'interior_dark', 'lvRoof': 'roof_membrane_white'}
ENTRIES = [((1.4, -140.4), (7.2, -143.6)), ((15.9, -148.4), (21.9, -151.6)),
           ((32.0, -156.9), (37.9, -160.1)), ((46.4, -164.6), (52.4, -167.7))]   # OSM edges 13-14, 21-22, 29-30, 37-38
OBJ = {'brick': 'levine_brick', 'stone': 'levine_stone', 'frame': 'levine_frame', 'glass': 'levine_glass',
       'interior': 'levine_interior', 'lamp': 'levine_lamp'}
STONE = '#d0c9b9'
BRICK_CHROMA = (1.0, 0.91, 0.80)

# portal section (m above grade)
G, FL = 0.15, 1.35                          # sidewalk, first floor (stoop top / door sill)
HW, PJ = 1.7, 0.5                           # half width, projection
AO, SPR, RISE = 1.1, 3.2, 1.2               # arch half span, springing, rise (stilted ellipse; pose-fit residuals r2)
DOOR_D = -0.4

def hex2lin(h):
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return [x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c]

class Frame:
    """entry frame: origin = mid-point of the entry wall run, u along the wall, d outward, y up (game coords)."""
    def __init__(self, a, b):
        L = math.dist(a, b); t0 = ((b[0] - a[0]) / L, (b[1] - a[1]) / L)
        self.c = ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)
        self.n = (t0[1], -t0[0])                           # this ring winds so that (tz, -tx) points to the street
        self.t = (-t0[0], -t0[1])                          # u reversed so (t, up, n) is right-handed (CCW = facing n)
    def p(self, u, y, d):                                  # -> blender (x, -z, y)
        gx = self.c[0] + self.t[0] * u + self.n[0] * d; gz = self.c[1] + self.t[1] * u + self.n[1] * d
        return (gx, -gz, y)
    def local(self, co):                                   # blender co -> (u, y, d)
        gx, gz = co[0], -co[1]; dx, dz = gx - self.c[0], gz - self.c[1]
        return dx * self.t[0] + dz * self.t[1], co[2], dx * self.n[0] + dz * self.n[1]

# ---------------------------------------------------------------- deletion of the old portal faces
def in_zone(kind, u, y, d):
    au = abs(u)
    if kind == 'stone':
        if not (au < 1.78 and -0.45 < d < 0.8 and y > 0.1): return False
        if y <= FL + 0.02 and au <= 1.02: return False      # stoop (landing + treads) stays
        return y < 5.2 or (y < 5.3 and d > 0.12)            # keep the 2nd-floor window sills above
    if kind == 'frame':
        if not (au < 1.78 and d < 0.8 and 0.1 < y < 5.2): return False
        return d < 0.05 or y > 2.6 or (1.2 < au < 1.6 and d > 0.45 and y > 2.1)   # door/fanlight frames, lanterns; rails stay
    if kind in ('glass', 'interior'):
        return au < 1.2 and d < 0.05 and 1.3 < y < 5.0
    if kind == 'lamp':
        return au < 1.8 and 2.0 < y < 4.0 and d < 0.9
    return False

def strip_portals():
    n = 0
    for kind in ('stone', 'frame', 'glass', 'interior', 'lamp'):
        me = bpy.data.objects[OBJ[kind]].data
        bm = bmesh.new(); bm.from_mesh(me)
        dead = []
        for f in bm.faces:
            c = f.calc_center_median()
            for F in FR:
                u, y, d = F.local(c)
                if in_zone(kind, u, y, d): dead.append(f); break
        bmesh.ops.delete(bm, geom=dead, context='FACES'); n += len(dead)
        bm.to_mesh(me); bm.free()
    print('portal faces removed', n)

# ---------------------------------------------------------------- new geometry accumulation
NEW = {k: [] for k in OBJ}
def face(kind, pts): NEW[kind].append(pts)

def box(kind, F, u0, u1, y0, y1, d0, d1, skip=''):
    p = F.p
    if 'f' not in skip: face(kind, [p(u0, y0, d1), p(u1, y0, d1), p(u1, y1, d1), p(u0, y1, d1)])
    if 'b' not in skip: face(kind, [p(u1, y0, d0), p(u0, y0, d0), p(u0, y1, d0), p(u1, y1, d0)])
    if 't' not in skip: face(kind, [p(u0, y1, d1), p(u1, y1, d1), p(u1, y1, d0), p(u0, y1, d0)])
    if 'd' not in skip: face(kind, [p(u0, y0, d0), p(u1, y0, d0), p(u1, y0, d1), p(u0, y0, d1)])
    if 'r' not in skip: face(kind, [p(u1, y0, d1), p(u1, y0, d0), p(u1, y1, d0), p(u1, y1, d1)])
    if 'l' not in skip: face(kind, [p(u0, y0, d0), p(u0, y0, d1), p(u0, y1, d1), p(u0, y1, d0)])

def ell(a, b, n=16, y0=SPR):
    return [(a * math.cos(math.pi * i / n), y0 + b * math.sin(math.pi * i / n)) for i in range(n + 1)]   # right -> left

def ring(kind, F, a0, b0, a1, b1, d0, d1, n=16, sides=True):
    """elliptical band between (a0,b0) inner and (a1,b1) outer ellipses, front at d1, optional inner/outer faces."""
    I, O = ell(a0, b0, n), ell(a1, b1, n)
    for i in range(n):
        face(kind, [F.p(*I[i], d1), F.p(*O[i], d1), F.p(*O[i + 1], d1), F.p(*I[i + 1], d1)])
        if sides:
            face(kind, [F.p(*O[i], d0), F.p(*O[i + 1], d0), F.p(*O[i + 1], d1), F.p(*O[i], d1)])
            face(kind, [F.p(*I[i + 1], d0), F.p(*I[i], d0), F.p(*I[i], d1), F.p(*I[i + 1], d1)])

def prism_d(kind, F, cu, cy, r, d0, d1, n=8):
    """n-sided prism along d (scroll volute seen end-on)."""
    pts = [(cu + r * math.cos(2 * math.pi * i / n), cy + r * math.sin(2 * math.pi * i / n)) for i in range(n)]
    face(kind, [F.p(u, y, d1) for u, y in pts])
    for i in range(n):
        (u0, y0), (u1, y1) = pts[i], pts[(i + 1) % n]
        face(kind, [F.p(u0, y0, d0), F.p(u1, y1, d0), F.p(u1, y1, d1), F.p(u0, y0, d1)])

def portal(F):
    for s in (-1, 1):
        lo, hi = sorted((s * AO, s * HW))
        box('stone', F, lo - 0.04, hi + 0.04, G, 0.75, 0, PJ + 0.04)                     # plinth block
        box('stone', F, lo, hi, 0.75, SPR - 0.3, 0, PJ - 0.03, 'dt')                     # shaft
        pl, ph = lo + 0.1, hi - 0.1                                                      # raised panel border
        for a, b, c, e in ((lo, hi, 0.75, 0.9), (lo, hi, SPR - 0.45, SPR - 0.3), (lo, pl, 0.9, SPR - 0.45), (ph, hi, 0.9, SPR - 0.45)):
            box('stone', F, a, b, c, e, PJ - 0.03, PJ, 'b')
        box('stone', F, lo - 0.02, hi + 0.02, SPR - 0.3, SPR - 0.22, 0, PJ + 0.02, 'b')   # necking
        box('stone', F, lo - 0.05, hi + 0.05, SPR - 0.22, SPR - 0.1, 0, PJ + 0.05, 'b')   # echinus
        box('stone', F, lo - 0.08, hi + 0.08, SPR - 0.1, SPR, 0, PJ + 0.08, 'b')          # abacus
        iu = s * AO                                                                      # scroll console at the impost
        c0, c1 = sorted((iu, iu + s * 0.3))
        box('stone', F, c0, c1, SPR, SPR + 0.34, 0, PJ + 0.06, 'b')
        prism_d('stone', F, iu + s * 0.15, SPR + 0.08, 0.1, PJ, PJ + 0.1)
    # arch: soffit (through to the door plane), stepped archivolt, roll moulding
    A = ell(AO, RISE, 20)
    for i in range(20):
        (u0, y0), (u1, y1) = A[i], A[i + 1]
        face('stone', [F.p(u0, y0, PJ), F.p(u1, y1, PJ), F.p(u1, y1, DOOR_D), F.p(u0, y0, DOOR_D)])
    ring('stone', F, AO, RISE, AO + 0.12, RISE + 0.12, PJ, PJ + 0.03, 20)
    ring('stone', F, AO + 0.12, RISE + 0.12, AO + 0.24, RISE + 0.24, PJ, PJ + 0.06, 20)
    ring('stone', F, AO + 0.24, RISE + 0.24, AO + 0.34, RISE + 0.34, PJ, PJ + 0.1, 20)
    # spandrels (front at d PJ) up to the architrave
    top = SPR + RISE + 0.36
    O = ell(AO + 0.34, RISE + 0.34, 20)
    R, Lc = (HW, top), (-HW, top)
    face('stone', [F.p(HW, SPR, PJ), F.p(*R, PJ), F.p(*O[0], PJ)])
    face('stone', [F.p(-HW, SPR, PJ), F.p(*O[20], PJ), F.p(*Lc, PJ)])
    for i in range(0, 10): face('stone', [F.p(*R, PJ), F.p(*O[i + 1], PJ), F.p(*O[i], PJ)])
    for i in range(10, 20): face('stone', [F.p(*Lc, PJ), F.p(*O[i + 1], PJ), F.p(*O[i], PJ)])
    face('stone', [F.p(*O[10], PJ), F.p(HW, top, PJ), F.p(-HW, top, PJ)])               # crown sliver
    box('stone', F, -HW, HW, SPR, top, 0, PJ, 'fbtd')                                    # porch side faces above piers
    # keystone (tapered) + cartouche
    ky0, ky1 = SPR + RISE - 0.12, top + 0.32
    face('stone', [F.p(-0.15, ky0, PJ + 0.14), F.p(0.15, ky0, PJ + 0.14), F.p(0.21, ky1, PJ + 0.14), F.p(-0.21, ky1, PJ + 0.14)])
    kd = PJ + 0.14
    face('stone', [F.p(0.15, ky0, kd), F.p(0.15, ky0, 0), F.p(0.21, ky1, 0), F.p(0.21, ky1, kd)])
    face('stone', [F.p(-0.15, ky0, 0), F.p(-0.15, ky0, kd), F.p(-0.21, ky1, kd), F.p(-0.21, ky1, 0)])
    face('stone', [F.p(-0.15, ky0, 0), F.p(0.15, ky0, 0), F.p(0.15, ky0, PJ + 0.14), F.p(-0.15, ky0, PJ + 0.14)])
    cart = [(0.13 * math.cos(2 * math.pi * i / 10), (ky0 + ky1) / 2 + 0.2 * math.sin(2 * math.pi * i / 10)) for i in range(10)]
    face('stone', [F.p(u, y, PJ + 0.18) for u, y in cart])
    for i in range(10):
        (u0, y0), (u1, y1) = cart[i], cart[(i + 1) % 10]
        face('stone', [F.p(u0, y0, PJ + 0.14), F.p(u1, y1, PJ + 0.14), F.p(u1, y1, PJ + 0.18), F.p(u0, y0, PJ + 0.18)])
    # entablature: architrave, panelled frieze, two-step cornice, end volutes
    box('stone', F, -HW, HW, top, top + 0.1, 0, PJ + 0.06, 'b')
    fz0, fz1 = top + 0.1, 5.03
    box('stone', F, -HW, HW, fz0, fz1, 0, PJ - 0.02, 'bd')
    for a, b, c, e in ((-HW, HW, fz0, fz0 + 0.05), (-HW, HW, fz1 - 0.05, fz1), (-HW, -HW + 0.12, fz0, fz1), (HW - 0.12, HW, fz0, fz1)):
        box('stone', F, a, b, c, e, PJ - 0.02, PJ + 0.02, 'b')
    box('stone', F, -HW - 0.06, HW + 0.06, 5.03, 5.13, 0, PJ + 0.12, 'b')
    box('stone', F, -HW - 0.12, HW + 0.12, 5.13, 5.25, 0, PJ + 0.2, 'b')
    for s in (-1, 1):
        prism_d('stone', F, s * (HW - 0.02), 5.0, 0.15, 0, PJ + 0.16)
    # recess: floor slab, door plane (glazed double door, sidelight panels, transom, fanlight + muntins)
    box('stone', F, -AO, AO, FL - 0.05, FL, DOOR_D, 0.0, 'bd')
    dy1 = SPR - 0.25
    face('frame', [F.p(-AO, FL, DOOR_D), F.p(AO, FL, DOOR_D), F.p(AO, dy1 + 0.1, DOOR_D), F.p(-AO, dy1 + 0.1, DOOR_D)])
    for s in (-1, 1):
        for y0, y1 in ((FL + 0.95, FL + 2.05),):
            u0, u1 = sorted((s * 0.12, s * 0.68))
            face('glass', [F.p(u0, y0, DOOR_D + 0.02), F.p(u1, y0, DOOR_D + 0.02), F.p(u1, y1, DOOR_D + 0.02), F.p(u0, y1, DOOR_D + 0.02)])
        box('frame', F, *sorted((s * 0.04, s * 0.8)), FL, dy1, DOOR_D, DOOR_D + 0.05, 'b')   # leaf rails (proud)
        u0, u1 = sorted((s * 0.84, s * 1.06))
        box('frame', F, u0, u1, FL + 0.3, dy1 - 0.2, DOOR_D, DOOR_D + 0.03, 'b')               # sidelight panel
    box('frame', F, -AO, AO, dy1, dy1 + 0.1, DOOR_D, DOOR_D + 0.06, 'b')                      # transom bar
    fan = [(AO, dy1 + 0.1)] + [q for q in ell(AO, RISE, 20) if q[1] > dy1 + 0.1] + [(-AO, dy1 + 0.1)]
    face('glass', [F.p(u, y, DOOR_D + 0.01) for u, y in fan])
    for k in (-0.55, 0.0, 0.55):
        yt = SPR + RISE * math.sqrt(max(0.0, 1 - (k / AO) ** 2))
        box('frame', F, k - 0.025, k + 0.025, dy1 + 0.1, yt, DOOR_D + 0.01, DOOR_D + 0.04, 'b')
    # lanterns on the pier fronts
    for s in (-1, 1):
        u = s * 1.4
        box('frame', F, u - 0.03, u + 0.03, 2.6, 2.67, PJ, PJ + 0.22, 'b')
        box('frame', F, u - 0.13, u + 0.13, 2.23, 2.27, PJ + 0.1, PJ + 0.36)
        box('lamp', F, u - 0.11, u + 0.11, 2.27, 2.6, PJ + 0.12, PJ + 0.34)
        box('frame', F, u - 0.14, u + 0.14, 2.6, 2.65, PJ + 0.09, PJ + 0.37)

def append_new():
    for kind, faces in NEW.items():
        if not faces: continue
        me = bpy.data.objects[OBJ[kind]].data
        bm = bmesh.new(); bm.from_mesh(me)
        uv = bm.loops.layers.uv.verify()
        for pts in faces:
            try: f = bm.faces.new([bm.verts.new(p) for p in pts])
            except ValueError: continue
            n = f.normal
            for l in f.loops:
                co = l.vert.co
                l[uv].uv = (co.x, co.y) if abs(n.z) > 0.8 else ((co.x if abs(n.y) >= abs(n.x) else co.y), co.z)
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
        bm.to_mesh(me); bm.free()

# ---------------------------------------------------------------- colour
def recolour():
    m = bpy.data.materials['brick_buff']
    tex = next(n for n in m.node_tree.nodes if n.type == 'TEX_IMAGE')
    img = tex.image
    src = bpy.data.images.get('lv_brick_src')
    if src is None:
        src = img.copy(); src.name = 'lv_brick_src'; src.pack(); src.use_fake_user = True
    px = np.array(src.pixels[:], dtype=np.float32).reshape(-1, 4)
    rgb = px[:, :3]
    lum = rgb @ np.array([0.2126, 0.7152, 0.0722], np.float32)
    ch = np.array(BRICK_CHROMA, np.float32); ch = ch / (ch @ np.array([0.2126, 0.7152, 0.0722], np.float32))
    mean = rgb.mean(0); mean_l = mean @ np.array([0.2126, 0.7152, 0.0722], np.float32)
    dev = rgb - mean                                     # keep the per-pixel pattern (mortar / brick variation)
    new = np.clip(lum[:, None] * ch[None, :] * 0.7 + (mean_l * ch[None, :] + dev) * 0.3, 0, 1)
    out = px.copy(); out[:, :3] = new
    img.pixels[:] = out.ravel().tolist(); img.update(); img.pack()
    st = bpy.data.materials['limestone']
    bs = next(n for n in st.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    bs.inputs['Base Color'].default_value = hex2lin(STONE) + [1.0]
    st.diffuse_color = hex2lin(STONE) + [1.0]

def main():
    global FR
    for old, new in RENAME.items():
        mm = bpy.data.materials.get(old)
        if mm: mm.name = new
    FR = [Frame(a, b) for a, b in ENTRIES]
    strip_portals()
    for F in FR: portal(F)
    append_new()
    recolour()
    tris = 0
    for o in bpy.data.objects:
        if o.type != 'MESH': continue
        if not o.data.uv_layers: o.data.uv_layers.new(name='UVMap')
        tris += sum(len(p.vertices) - 2 for p in o.data.polygons)
    print('LEVINE', len([o for o in bpy.data.objects if o.type == 'MESH']), 'objects', tris, 'tris')
    bpy.ops.wm.save_mainfile()
    sys.argv = [sys.argv[0], '--', os.path.join(REPO, 'assets/glb/north/levine-hall.glb')]
    bp = os.path.join(REPO, 'tools/blender/blend2glb.py')
    exec(compile(open(bp).read(), bp, 'exec'), {'__name__': '__main__', '__file__': bp})

main()
