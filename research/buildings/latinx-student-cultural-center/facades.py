# Latinx Student Cultural Center (104 Forsyth St, NEU) — headless Blender generator (facade campaign 2026-12-23).
# usage (from the repo root):
#   python3 -I research/buildings/latinx-student-cultural-center/mural.py .agent/latinx-student-cultural-center/mural.jpg
#   blender -b assets/blender/core/latinx-student-cultural-center.blend --python research/buildings/latinx-student-cultural-center/facades.py
#   blender -b assets/blender/core/latinx-student-cultural-center.blend --python tools/blender/blend2glb.py -- assets/glb/core/latinx-student-cultural-center.glb
# The mural atlas is painted procedurally by mural.py (a stylised impression of the painted wall, no photo pixels).
# Spec: research/buildings/latinx-student-cultural-center/spec.md.  Axes: X = east, Y = north (= -game z), Z = up, metres.
# Collections: latinx_src (editable parts: mass prisms with Boolean window recesses, sashes, steps, rails ...,
#              excluded from the view layer), latinx_export (one baked mesh per material = what blend2glb exports).
import bpy, bmesh, math, random, os, sys
from mathutils import Vector, Matrix

random.seed(104)
HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.dirname(os.path.dirname(os.path.dirname(HERE)))
OUT = os.path.join(REPO, 'assets/blender/core/latinx-student-cultural-center.blend')
MURAL = os.path.join(REPO, '.agent/latinx-student-cultural-center/mural.jpg')
assert os.path.exists(MURAL), 'run mural.py first (see usage)'
SLUG = 'latinx-student-cultural-center'

for o in list(bpy.data.objects): bpy.data.objects.remove(o, do_unlink=True)
for c in list(bpy.data.collections): bpy.data.collections.remove(c)
for blk in (bpy.data.meshes, bpy.data.curves, bpy.data.materials, bpy.data.images):
    for x in list(blk): blk.remove(x)
scene = bpy.context.scene
scene['neu_slug'] = SLUG
scene['neu_axes'] = 'X=east Y=north Z=up, metres, origin 42.3398N 71.0892W'
SRC = bpy.data.collections.new('latinx_src'); scene.collection.children.link(SRC)
EXP = bpy.data.collections.new('latinx_export'); scene.collection.children.link(EXP)

# ------------------------------------------------------------------ materials
def lin(hexcol):
    h = hexcol.lstrip('#'); col = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return [((c + 0.055) / 1.055) ** 2.4 if c > 0.04045 else c / 12.92 for c in col]

def mat(name, hexcol, rough=0.85, metal=0.0, image=None, emit=None):
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes.get('Principled BSDF')
    c = lin(hexcol)
    b.inputs['Base Color'].default_value = (*c, 1)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    if image is not None:
        t = m.node_tree.nodes.new('ShaderNodeTexImage'); t.image = image
        m.node_tree.links.new(t.outputs['Color'], b.inputs['Base Color'])
        m['neuMapSRGB'] = 1          # our own sRGB colour map (not a kit map)
    if emit:
        b.inputs['Emission Color'].default_value = (*emit, 1)
        b.inputs['Emission Strength'].default_value = 0.0
    m.diffuse_color = (*c, 1)
    return m

IMG = bpy.data.images.load(MURAL); IMG.name = 'latinx_mural'; IMG.pack()
M = {
    'mural': mat('latinx_mural', '#ffffff', 0.9, image=IMG),      # painted brick mural (procedural impression) + sign face
    'brick': mat('latinx_brick', '#8e5440', 0.9),                 # unpainted red-brown brick (E wall, assumed)
    'frame': mat('latinx_darkframe', '#33373a', 0.5, 0.3),        # window frames, coping, door, rails, HVAC
    'glass': mat('glassLatinx', '#2c3238', 0.2, 0.2),           # dims at night
    'glassLit': mat('glassLitLatinx', '#32383d', 0.2, 0.2),     # warm glow at night
    'blind': mat('glassBlindLatinx', '#9da1a1', 0.4, 0.05),      # sashes with drawn white blinds (photos)
    'conc': mat('latinx_concrete', '#a9a59d', 0.9),               # sills, landing, steps, ramp
    'roof': mat('latinx_roof', '#6f706d', 0.95),                  # mid/dark grey membrane (BPDA 2023 ortho)
    'lamp': mat('lampLatinx', '#fff1d0', 0.4, emit=(1.0, 0.82, 0.55)),
}

# ------------------------------------------------------------------ footprint (game x,z) and facade frames
def B(p): return (p[0], -p[1])
NE, NW = (-42.6, 170.1), (-51.7, 171.4)                 # OSM w29945725
WT = ((-49.2 - NW[0]) / 20.35, (191.6 - NW[1]) / 20.35)  # W edge direction
def wpt(s): return (NW[0] + WT[0] * s, NW[1] + WT[1] * s)
S2 = 17.0                                                 # 2-storey block length along the W edge
SW2 = wpt(S2); ZS = SW2[1]                                # S wall of the 2-storey block, z = 188.27
def ex(z): return -42.6 + 0.3 * (z - 170.1) / 21.4      # OSM E edge x at z
SE2 = (ex(ZS), ZS)
ZL = 192.8                                                # S face of the low entrance wing (BPDA 193.3, ortho ~193)
SL = (ZL - NW[1]) / WT[1]                                 # 21.56
LSW, LSE = wpt(SL), (ex(ZL), ZL)
H2, R2 = 8.06, 7.6     # 2-storey parapet top (BPDA max 8.06) / roof membrane
HL, RL = 4.8, 4.4      # low wing parapet top (BPDA 4.5-5.0) / roof
PT = 0.3               # parapet thickness

class Fr:
    """edge a->b (game coords); seen from outside a is LEFT. local (u along, -d, y up); outward = -local Y."""
    def __init__(s, key, ag, bg, s0=0.0):
        a, b = Vector((*B(ag), 0)), Vector((*B(bg), 0))
        d = b - a; s.L = d.length; s.t = d / s.L; s.a = a; s.key = key; s.s0 = s0
        s.n = Vector((s.t.y, -s.t.x, 0)); s.rot = math.atan2(s.t.y, s.t.x)
        s.M = Matrix.Translation(a) @ Matrix.Rotation(s.rot, 4, 'Z')
    def su(s, p):  # world point -> (s along incl. s0, y, outward d)
        q = Vector(p) - s.a
        return s.s0 + q.dot(s.t), q.z, q.dot(s.n)

FW = Fr('W', NW, LSW)                  # Forsyth St: s 0 = NW corner .. 21.56 (2-storey to 17.0, low wing beyond)
FN = Fr('N', NE, NW)                   # parking side: s 0 = NE corner .. 9.19 = NW corner
FS = Fr('S', LSW, LSE)                 # low wing entrance face
FU = Fr('SU', SW2, SE2)                # upper S wall of the 2-storey block (above the low roof)
FE = Fr('E', LSE, NE)                  # east wall (unpainted brick, assumed)
FACADES = [FW, FN, FS, FU, FE]

# atlas regions (must match mural.py): key -> (x0, y0, ppm, ylo, yhi), atlas 2048 x 1024
AT_W, AT_H = 2048.0, 1024.0
REG = {'W': (0, 0, 64, 0.0, 8.1), 'N': (1390, 0, 64, 0.0, 8.1), 'S': (0, 540, 64, 0.0, 4.85), 'SU': (450, 540, 64, 4.0, 8.1)}
PLAIN = (980 / AT_W, 1 - 590 / AT_H)
SIGN = (1060, 540, 380, 268)

# ------------------------------------------------------------------ mesh helpers
class MB:
    def __init__(s): s.v = []; s.f = []
    def _v(s, u, y, d): s.v.append((u, -d, y)); return len(s.v) - 1
    def quad(s, pts): s.f.append(tuple(s._v(*p) for p in pts)); return s

def mbox(mb, u0, u1, y0, y1, d0, d1):
    P = [(u0, y0, d0), (u1, y0, d0), (u1, y0, d1), (u0, y0, d1), (u0, y1, d0), (u1, y1, d0), (u1, y1, d1), (u0, y1, d1)]
    i = [mb._v(*p) for p in P]
    for f in [(0, 1, 2, 3), (4, 7, 6, 5), (3, 2, 6, 7), (1, 0, 4, 5), (0, 3, 7, 4), (2, 1, 5, 6)]:
        mb.f.append(tuple(i[k] for k in f))
    return mb

def obj(name, mb, F, mkey, coll=SRC, closed=True, uv='auto', array=None):
    me = bpy.data.meshes.new(name)
    me.from_pydata(mb.v, [], mb.f); me.validate(clean_customdata=False); me.update()
    if closed:
        bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me); coll.objects.link(o)
    if F is not None: o.matrix_world = F.M
    if mkey: me.materials.append(M[mkey])
    o['uvmode'] = uv
    if array:
        count, pitch = array
        a = o.modifiers.new('bays', 'ARRAY'); a.count = count
        a.use_relative_offset = False; a.use_constant_offset = True; a.constant_offset_displace = (pitch, 0, 0)
    return o

def prism_obj(name, poly_g, y0, y1, mkey, uv='mass'):
    """vertical prism from a game-coords polygon"""
    pts = [B(p) for p in poly_g]
    area = sum(pts[i][0] * pts[(i + 1) % len(pts)][1] - pts[(i + 1) % len(pts)][0] * pts[i][1] for i in range(len(pts)))
    if area < 0: pts = pts[::-1]
    bm = bmesh.new()
    bot = [bm.verts.new((x, y, y0)) for x, y in pts]; top = [bm.verts.new((x, y, y1)) for x, y in pts]
    bm.faces.new(bot[::-1]); bm.faces.new(top)
    n = len(pts)
    for k in range(n): bm.faces.new((bot[k], bot[(k + 1) % n], top[(k + 1) % n], top[k]))
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me); SRC.objects.link(o)
    if mkey: me.materials.append(M[mkey])
    o['uvmode'] = uv
    return o

def offset_poly(pts, d):
    """inset convex polygon (blender XY, CCW) by d"""
    n = len(pts); lines = []
    for i in range(n):
        a, b = Vector(pts[i]), Vector(pts[(i + 1) % n]); t = (b - a).normalized(); nin = Vector((-t.y, t.x))
        lines.append((a + nin * d, t))
    out = []
    for i in range(n):
        (p1, t1), (p2, t2) = lines[i - 1], lines[i]
        den = t1.x * t2.y - t1.y * t2.x
        s_ = ((p2 - p1).x * t2.y - (p2 - p1).y * t2.x) / den
        out.append(tuple(p1 + t1 * s_))
    return out

def ccw(poly_g):
    pts = [B(p) for p in poly_g]
    area = sum(pts[i][0] * pts[(i + 1) % len(pts)][1] - pts[(i + 1) % len(pts)][0] * pts[i][1] for i in range(len(pts)))
    return pts if area > 0 else pts[::-1]

def boolean(o, cutter, op='DIFFERENCE'):
    b = o.modifiers.new('b_' + cutter.name, 'BOOLEAN'); b.operation = op; b.solver = 'EXACT'; b.object = cutter

# ================================================================== MASS
P2 = [NE, NW, SW2, SE2]
PL = [SW2, LSW, LSE, SE2]
mass2 = prism_obj('mass_2storey', P2, 0.0, H2, 'mural')
massL = prism_obj('mass_lowwing', PL, 0.0, HL, 'mural')
# hollow the tops -> parapets
def well(name, poly_g, y0, y1):
    pts = offset_poly(ccw(poly_g), PT)
    o = prism_obj('cut_' + name, [(x, -y) for x, y in pts], y0, y1, None, uv='none')
    o.display_type = 'WIRE'; o.hide_render = True
    return o
boolean(mass2, well('roof2', P2, R2, H2 + 1))
boolean(massL, well('roofL', PL, RL, HL + 1))

# ================================================================== WINDOWS
GF, UF = (1.5, 3.45), (4.85, 6.8)   # sill/head heights: metric front views rectified with the solved Commons pose (round 2)
REC = 0.22                            # recess depth of the glazing plane
# (frame, s0, s1, sashes, floors)
WINS = [
    (FW, 2.0, 5.1, 3, (GF, UF)),          # 3-light group next to the NW corner
    (FW, 9.45, 15.75, 6, (GF, UF)),       # 6-light group (inside the painted "school house")
    (FW, 18.6, 19.3, 1, ((1.5, 3.3),)),   # low wing, 2 single sashes (rectified W view)
    (FW, 20.3, 21.0, 1, ((1.5, 3.3),)),
    (FN, 0.9, 1.6, 1, (GF, UF)),          # narrow window near the NE corner (rectified N view)
    (FN, 4.1, 7.0, 3, (GF, UF)),          # 3-light group
    # E wall: no reference photo exists (not visible from public ways) -> plain wall, no invented openings (spec.md)
]
cut_by_mass = {'mass_2storey': [], 'mass_lowwing': []}
for k, (F, s0, s1, n, fl) in enumerate(WINS):
    mbc = MB()
    for (y0, y1) in fl: mbox(mbc, s0 - F.s0, s1 - F.s0, y0, y1, -REC, 0.4)
    c = obj(f'cut_win{k}', mbc, F, None, uv='none'); c.display_type = 'WIRE'; c.hide_render = True
    low = (F is FW and s0 > S2) or (F is FE and s1 < (ZL - ZS) + 0.01)
    cut_by_mass['mass_lowwing' if low else 'mass_2storey'].append(c)
    # sash frames, mullions, meeting rails, glass, sill
    fr = MB(); sl = MB()
    for (y0, y1) in fl:
        u0, u1 = s0 - F.s0, s1 - F.s0
        d0, d1 = -REC - 0.02, -REC + 0.05
        fw, mw = 0.07, 0.1
        mbox(fr, u0, u1, y0, y0 + fw, d0, d1); mbox(fr, u0, u1, y1 - fw, y1, d0, d1)
        mbox(fr, u0, u0 + fw, y0, y1, d0, d1); mbox(fr, u1 - fw, u1, y0, y1, d0, d1)
        sw = (u1 - u0) / n
        for j in range(1, n):
            u = u0 + sw * j; mbox(fr, u - mw / 2, u + mw / 2, y0, y1, d0, d1)
        ym = (y0 + y1) / 2 + 0.05
        mbox(fr, u0, u1, ym - 0.04, ym + 0.04, d0, d1 + 0.03)        # meeting rails of the double-hung sashes
        for j in range(n):                                            # glazing per sash (upper / lower)
            a, b = u0 + sw * j, u0 + sw * (j + 1)
            for (ya, yb) in ((y0, ym), (ym, y1)):
                r = random.random()
                key = 'blind' if r < 0.28 else ('glassLit' if r < 0.62 else 'glass')
                g = MB(); g.quad([(a, ya, -REC), (b, ya, -REC), (b, yb, -REC), (a, yb, -REC)])
                obj(f'glass{k}_{y0}_{j}_{ya}', g, F, key, closed=False, uv='planar')
        mbox(sl, u0 - 0.05, u1 + 0.05, y0 - 0.1, y0, -REC, 0.05)     # sloped-looking sill (painted concrete)
    obj(f'frames{k}', fr, F, 'frame', uv='planar'); obj(f'sill{k}', sl, F, 'conc', uv='planar')
for mname, cs in cut_by_mass.items():
    if not cs: continue
    # join all cutters of a mass into one object (one Boolean)
    me = bpy.data.meshes.new('cut_all_' + mname); bm = bmesh.new()
    for c in cs:
        t = c.data.copy(); t.transform(c.matrix_world); bm.from_mesh(t); bpy.data.meshes.remove(t)
    bm.to_mesh(me); bm.free()
    co = bpy.data.objects.new('cut_all_' + mname, me); SRC.objects.link(co); co.display_type = 'WIRE'; co.hide_render = True
    co['uvmode'] = 'none'
    boolean(bpy.data.objects[mname], co)

# ================================================================== ENTRANCE (S face of the low wing)
DOOR = (2.6, 3.55)                    # s along FS
LAND_Y = 0.6
DH = 2.55                             # door frame incl. the black transom panel: top 3.15 (Mapillary 4277297075654235, solved pose)
mbc = MB(); mbox(mbc, DOOR[0], DOOR[1], LAND_Y, LAND_Y + DH, -0.15, 0.4)
c = obj('cut_door', mbc, FS, None, uv='none'); c.display_type = 'WIRE'; c.hide_render = True
boolean(massL, c)
mb = MB()
mbox(mb, DOOR[0], DOOR[1], LAND_Y, LAND_Y + DH, -0.15, -0.1)                        # black steel door leaf + transom panel
mbox(mb, DOOR[0] - 0.06, DOOR[0], LAND_Y, LAND_Y + DH + 0.06, -0.15, 0.02); mbox(mb, DOOR[1], DOOR[1] + 0.06, LAND_Y, LAND_Y + DH + 0.06, -0.15, 0.02)
mbox(mb, DOOR[0] - 0.06, DOOR[1] + 0.06, LAND_Y + DH, LAND_Y + DH + 0.06, -0.15, 0.02)
mbox(mb, DOOR[0], DOOR[1], LAND_Y + 2.15, LAND_Y + 2.2, -0.1, -0.05)                 # transom rail
mbox(mb, DOOR[1] - 0.2, DOOR[1] - 0.16, LAND_Y + 0.9, LAND_Y + 1.1, -0.1, -0.04)   # pull handle
obj('door', mb, FS, 'frame', uv='planar')
g = MB(); g.quad([(DOOR[0] + 0.25, LAND_Y + 1.35, -0.095), (DOOR[1] - 0.25, LAND_Y + 1.35, -0.095), (DOOR[1] - 0.25, LAND_Y + 1.95, -0.095), (DOOR[0] + 0.25, LAND_Y + 1.95, -0.095)])
obj('door_vision', g, FS, 'glassLit', closed=False, uv='planar')
# landing (s 1.6 .. 6.76, 1.5 m deep), 3 steps down to the west, ramp east along the wall (1:12)
LD = 1.5
mb = MB(); mbox(mb, 1.6, FS.L, 0.0, LAND_Y, 0.0, LD)
for i in range(3):                                                                    # risers 0.15 from sidewalk 0.15
    mbox(mb, 1.6 - 0.3 * (i + 1), 1.6 - 0.3 * i, 0.0, LAND_Y - 0.15 * (i + 1) + 0.0 + 0.0, 0.0, LD)
RAMP_L = 5.4
me_r = MB()
u0, u1 = FS.L, FS.L + RAMP_L
P = [(u0, 0.0, 0.0), (u1, 0.0, 0.0), (u1, 0.0, LD), (u0, 0.0, LD), (u0, LAND_Y, 0.0), (u1, 0.15, 0.0), (u1, 0.15, LD), (u0, LAND_Y, LD)]
ii = [mb._v(*p) for p in P]
for f in [(0, 1, 2, 3), (4, 7, 6, 5), (3, 2, 6, 7), (1, 0, 4, 5), (0, 3, 7, 4), (2, 1, 5, 6)]: mb.f.append(tuple(ii[k] for k in f))
obj('landing_steps_ramp', mb, FS, 'conc', uv='planar')
# black pipe railings: outer edge of landing + ramp, both sides of the steps
rl = MB()
def rail_run(pts, top=0.95, post=1.4):
    for (ua, ya, da), (ub, yb, db) in zip(pts[:-1], pts[1:]):
        L = math.hypot(ub - ua, db - da); n = max(1, int(L / post))
        for j in range(n + 1):
            t = j / n; u = ua + (ub - ua) * t; d = da + (db - da) * t; y = ya + (yb - ya) * t
            mbox(rl, u - 0.025, u + 0.025, y, y + top, d - 0.025, d + 0.025)
        # top rail and mid rail as a stepped run of short boxes (follows the slope)
        m = max(1, int(L / 0.5))
        for j in range(m):
            t0, t1 = j / m, (j + 1) / m
            for hh in (top, top * 0.5):
                ua_, ub_ = ua + (ub - ua) * t0, ua + (ub - ua) * t1
                da_, db_ = da + (db - da) * t0, da + (db - da) * t1
                y_ = ya + (yb - ya) * (t0 + t1) / 2 + hh
                mbox(rl, min(ua_, ub_) - 0.02, max(ua_, ub_) + 0.02, y_ - 0.02, y_ + 0.02, min(da_, db_) - 0.02, max(da_, db_) + 0.02)
rail_run([(1.6, LAND_Y, LD - 0.05), (u1, 0.15, LD - 0.05)])
rail_run([(u0, LAND_Y, 0.08), (u1, 0.15, 0.08)])
rail_run([(1.6, LAND_Y, 0.08), (0.7, 0.15, 0.08)])
rail_run([(1.6, LAND_Y, LD - 0.05), (0.7, 0.15, LD - 0.05)])
obj('entrance_rails', rl, FS, 'frame', uv='planar')
# wall lanterns either side of the door
lm = MB(); lp = MB()
for s in (1.9, 4.1):
    mbox(lm, s - 0.11, s + 0.11, 2.75, 3.05, 0.0, 0.2)
    mbox(lp, s - 0.09, s + 0.09, 2.73, 2.75, 0.02, 0.18)
obj('lantern_housings', lm, FS, 'frame', uv='planar'); obj('lantern_lamps', lp, FS, 'lamp', uv='planar')
# red NEU sign at the SW corner (faces south, overhangs the W wall line slightly)
sg = MB(); mbox(sg, 0.02, 0.97, 1.95, 2.62, 0.03, 0.08)          # S face from the SW corner (rectified S view)
o = obj('sign_latinx', sg, FS, 'mural', uv='sign')
sb = MB(); mbox(sb, 0.04, 0.1, 1.9, 2.67, 0.0, 0.03); mbox(sb, 0.89, 0.95, 1.9, 2.67, 0.0, 0.03)
obj('sign_brackets', sb, FS, 'frame', uv='planar')
# CCTV dome at the NW corner (photos) and floodlight on the W parapet
cm = MB(); mbox(cm, 8.9, 9.05, 4.2, 4.45, 0.0, 0.35); obj('cctv', cm, FN, 'frame', uv='planar')

# ================================================================== PARAPET COPINGS, ROOFS, ROOFTOP
def ring(name, poly_g, y, w_out=0.03, w_in=PT + 0.03, h=0.06, mkey='frame'):
    po = offset_poly(ccw(poly_g), -w_out); pi = offset_poly(ccw(poly_g), w_in - 0.0)
    bm = bmesh.new(); n = len(po)
    vo0 = [bm.verts.new((x, yy, y)) for x, yy in po]; vo1 = [bm.verts.new((x, yy, y + h)) for x, yy in po]
    vi0 = [bm.verts.new((x, yy, y)) for x, yy in pi]; vi1 = [bm.verts.new((x, yy, y + h)) for x, yy in pi]
    for k in range(n):
        j = (k + 1) % n
        bm.faces.new((vo1[k], vo1[j], vi1[j], vi1[k])[::-1]); bm.faces.new((vo0[k], vo0[j], vo1[j], vo1[k]))
        bm.faces.new((vi0[j], vi0[k], vi1[k], vi1[j])); bm.faces.new((vo0[j], vo0[k], vi0[k], vi0[j]))
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me); SRC.objects.link(o); me.materials.append(M[mkey]); o['uvmode'] = 'planar'
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
    return o
# thin dark metal coping cap (Commons photo: dark line along every parapet top), 5 cm overhang with a drip edge
ring('coping_2storey', P2, H2, w_out=0.05, h=0.07, mkey='frame')
ring('coping_lowwing', PL, HL, w_out=0.05, h=0.07, mkey='frame')
ring('drip_2storey', P2, H2 - 0.12, w_out=0.05, w_in=0.0, h=0.12, mkey='frame')
ring('drip_lowwing', PL, HL - 0.12, w_out=0.05, w_in=0.0, h=0.12, mkey='frame')
def slab(name, poly_g, y, mkey='roof'):
    pts = offset_poly(ccw(poly_g), PT - 0.01)
    me = bpy.data.meshes.new(name); me.from_pydata([(x, yy, y + 0.06) for x, yy in pts], [], [tuple(range(len(pts)))]); me.update()
    o = bpy.data.objects.new(name, me); SRC.objects.link(o); me.materials.append(M[mkey]); o['uvmode'] = 'planar'
roof2 = slab('roof_2storey', P2, R2); slab('roof_lowwing', PL, RL)
# world-space helpers (game x,z)
def wbox(mb, x, z, w, d, y0, y1, rot=0.0):
    c, s_ = math.cos(rot), math.sin(rot)
    P = [(x + dx * c - dy * s_, -z + dx * s_ + dy * c) for dx, dy in [(-w / 2, -d / 2), (w / 2, -d / 2), (w / 2, d / 2), (-w / 2, d / 2)]]
    i0 = [mb.v.append((px, py, y0)) or len(mb.v) - 1 for px, py in P]
    i1 = [mb.v.append((px, py, y1)) or len(mb.v) - 1 for px, py in P]
    mb.f += [tuple(i0[::-1]), tuple(i1)] + [(i0[k], i0[(k + 1) % 4], i1[(k + 1) % 4], i1[k]) for k in range(4)]
ROT = math.atan2(-WT[0], WT[1])        # align with the W wall
mb = MB()
wbox(mb, -49.0, 179.0, 1.9, 4.2, R2, R2 + 1.55, ROT)          # black packaged HVAC unit (Commons, Esri position)
wbox(mb, -49.0, 179.0, 2.0, 4.3, R2 + 1.55, R2 + 1.62, ROT)
wbox(mb, -46.0, 183.6, 1.2, 1.4, R2, R2 + 0.9, ROT)            # small condenser
wbox(mb, -48.9, 181.9, 0.08, 0.08, R2, R2 + 1.9, ROT)          # floodlight post near the W parapet
wbox(mb, -49.05, 181.9, 0.35, 0.25, R2 + 1.75, R2 + 2.0, ROT)
obj('rooftop_units', mb, None, 'frame', uv='planar')
mb = MB(); wbox(mb, -49.0, 179.0, 1.5, 3.0, R2 + 1.62, R2 + 1.68, ROT); obj('hvac_grille', mb, None, 'roof', uv='planar')
# black pipe railing on the low roof, along its W and S edges (f3_2, f3_1)
rr = MB()
pl = offset_poly(ccw(PL), 0.15)
def wseg(mb, p, q, y0, y1, w=0.04):
    x0, yA = p; x1, yB = q; L = math.hypot(x1 - x0, yB - yA)
    c, s_ = (x1 - x0) / L, (yB - yA) / L
    P = [(x0 - s_ * w / 2, yA + c * w / 2), (x1 - s_ * w / 2, yB + c * w / 2), (x1 + s_ * w / 2, yB - c * w / 2), (x0 + s_ * w / 2, yA - c * w / 2)]
    i0 = [mb.v.append((px, py, y0)) or len(mb.v) - 1 for px, py in P]
    i1 = [mb.v.append((px, py, y1)) or len(mb.v) - 1 for px, py in P]
    mb.f += [tuple(i0[::-1]), tuple(i1)] + [(i0[k], i0[(k + 1) % 4], i1[(k + 1) % 4], i1[k]) for k in range(4)]
# polygon PL in ccw blender order; find the W and S edges by direction
for k in range(4):
    p, q = Vector(pl[k]), Vector(pl[(k + 1) % 4]); d = q - p
    mid_game = ((p.x + q.x) / 2, -(p.y + q.y) / 2)
    is_w = abs(d.y) > abs(d.x) and mid_game[0] < -45.5
    is_s = abs(d.x) > abs(d.y) and mid_game[1] > 190
    if not (is_w or is_s): continue
    L = d.length; n = max(1, int(L / 1.5))
    for j in range(n + 1):
        t = p + d * (j / n); wseg(rr, (t.x - 0.02, t.y), (t.x + 0.02, t.y), HL, HL + 1.0)
    wseg(rr, tuple(p), tuple(q), HL + 0.96, HL + 1.02); wseg(rr, tuple(p), tuple(q), HL + 0.5, HL + 0.54)
obj('lowroof_railing', rr, None, 'frame', uv='planar')

# ================================================================== bake: one mesh per material -> latinx_export
def atlas_uv(F, s, y):
    x0, y0, ppm, ylo, yhi = REG[F.key]
    return ((x0 + s * ppm) / AT_W, 1 - (y0 + (yhi - y) * ppm) / AT_H)

bpy.context.view_layer.update()
dg = bpy.context.evaluated_depsgraph_get()
acc = {}
for o in list(SRC.objects):
    if o.name.startswith('cut_') or o.type != 'MESH': continue
    mode = o.get('uvmode', 'planar')
    ev = o.evaluated_get(dg)
    me = bpy.data.meshes.new_from_object(ev, preserve_all_data_layers=False, depsgraph=dg)
    me.transform(o.matrix_world)
    mats = [s.material for s in ev.material_slots] or [None]
    bm = bmesh.new(); bm.from_mesh(me)
    uv = bm.loops.layers.uv.new('UVMap')
    for f in bm.faces:
        n = f.normal; m = mats[f.material_index] if f.material_index < len(mats) else None
        mn = m.name if m else ''
        done = False
        if mn == 'latinx_mural' and mode == 'sign':
            if n.dot(FS.n) > 0.9:
                xs = [FS.su(l.vert.co)[0] for l in f.loops]; ys = [l.vert.co.z for l in f.loops]
                for l in f.loops:
                    s, y, _ = FS.su(l.vert.co)
                    u = (s - min(xs)) / (max(xs) - min(xs)); v = (y - min(ys)) / (max(ys) - min(ys))
                    l[uv].uv = ((SIGN[0] + u * SIGN[2]) / AT_W, 1 - (SIGN[1] + (1 - v) * SIGN[3]) / AT_H)
                done = True
        elif mn == 'latinx_mural':
            c = f.calc_center_median()
            for F in (FW, FN, FS, FU):
                if n.dot(F.n) > 0.95 and abs(F.su(c)[2]) < 0.03:
                    if F is FW and F.su(c)[0] > S2 + 0.01 and c.z > HL: break
                    for l in f.loops:
                        s, y, _ = F.su(l.vert.co); l[uv].uv = atlas_uv(F, s, y)
                    done = True; break
            if not done and abs(n.z) < 0.5:
                # reveals and parapet backs: continue the nearest facade's paint (projected), else plain patch
                for F in (FW, FN, FS, FU):
                    s, y, d = F.su(c)
                    if -0.5 < d < 0.05 and -0.05 < s < (F.s0 + F.L + 0.05) and abs(n.dot(F.n)) < 0.2:
                        for l in f.loops:
                            s, y, _ = F.su(l.vert.co); l[uv].uv = atlas_uv(F, s, y)
                        done = True; break
        if not done:
            ax = max(range(3), key=lambda k: abs(n[k]))
            for l in f.loops:
                p = l.vert.co
                if mn == 'latinx_mural': l[uv].uv = PLAIN
                elif ax == 2: l[uv].uv = (p.x / 2.4, p.y / 2.4)
                elif ax == 0: l[uv].uv = (p.y / 2.4, p.z / 2.4)
                else: l[uv].uv = (p.x / 2.4, p.z / 2.4)
    for mi, m in enumerate(mats):
        if m is None: continue
        sub = bm.copy()
        rm = [f for f in sub.faces if f.material_index != mi]
        bmesh.ops.delete(sub, geom=rm, context='FACES')
        if not sub.faces: sub.free(); continue
        tgt = acc.setdefault(m.name, bmesh.new())
        tmp = bpy.data.meshes.new('tmp'); sub.to_mesh(tmp); tgt.from_mesh(tmp); bpy.data.meshes.remove(tmp); sub.free()
    bm.free(); bpy.data.meshes.remove(me)

# E wall: the mass is mural material; faces on the E plane (and the E faces of reveals there) become plain brick
tris = 0
for mname in list(acc):
    pass
mur = acc.get('latinx_mural')
if mur is not None:
    brk = acc.setdefault('latinx_brick', bmesh.new())
    uvm = mur.loops.layers.uv.get('UVMap')
    efaces = []
    for f in mur.faces:
        c = f.calc_center_median(); s, y, d = FE.su(c)
        if d > -0.45 and abs(f.normal.z) < 0.5 and (f.normal.dot(FE.n) > 0.95 or (d > -0.3 and abs(f.normal.dot(FE.n)) < 0.2)):
            efaces.append(f)
    sub = mur.copy()
    keep = set(f.index for f in efaces)
    sub.faces.ensure_lookup_table()
    bmesh.ops.delete(sub, geom=[f for f in sub.faces if f.index not in keep], context='FACES')
    tmp = bpy.data.meshes.new('tmp'); sub.to_mesh(tmp); brk.from_mesh(tmp); bpy.data.meshes.remove(tmp); sub.free()
    bmesh.ops.delete(mur, geom=efaces, context='FACES')
    uvb = brk.loops.layers.uv.get('UVMap')
    for f in brk.faces:
        for l in f.loops:
            p = l.vert.co; l[uvb].uv = (p.y / 2.4, p.z / 2.4)

for mname, bm in acc.items():
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=0.0005)
    tris += sum(len(f.verts) - 2 for f in bm.faces)
    me = bpy.data.meshes.new(f'{SLUG}:' + mname); bm.to_mesh(me); bm.free()
    me.materials.append(bpy.data.materials[mname])
    o = bpy.data.objects.new(f'{SLUG}:' + mname, me); EXP.objects.link(o)
print('EXPORT meshes', len(acc), 'tris', tris)
lc = bpy.context.view_layer.layer_collection.children['latinx_src']; lc.exclude = True
os.makedirs(os.path.dirname(OUT), exist_ok=True)
bpy.ops.wm.save_as_mainfile(filepath=OUT, compress=True)
print('SAVED', OUT)
