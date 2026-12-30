"""Curry court-side canopy entrance, rebuild r8 (owner 2026-12-27: "做的非常的烂", remake the door only; stair and position
unchanged). Reference: owner photo court-26 (local only, never committed): precast surround piers, recessed clear-anodised
4-leaf sliding door set (2 sidelites + 2 sliders, mid rails) under an operator header and a 4-pane transom, a canopy
of a short glass + aluminium section with a silver fascia lettered "Curry" and a red painted-metal box fascia lettered
"Student Center" (full text, as on the photo), dark soffit with downlights, a wall washer left of the doors.

Same footprint, anchor and door axis as before: wall face u = 2.3 (outward -u), opening v 50.3..53.7 (axis v = 52.0, the
curved stair's middle flight is centred on it), canopy u 0.9..2.3 x v 49.0..54.6, piers 0.19 proud of the wall
(v 49.3..50.3 and 53.7..54.6). Threshold = the stair's landing (T, measured in the game, passed on the command line).
Removed: the old box canopy (red + silver boxes), its clipped / stray lettering, the old door glass, reveals, piers,
sconce, downlights, and the r4..r7 brick patches that bricked the doorway up to 1.6 m.

usage: blender -b assets/blender/core/curry-student-center.blend --python court_door_r8.py -- <T> [--save]
Guard: scene['repair_r8_door']."""
import bpy, bmesh, sys, math
from mathutils import Vector, Matrix

args = sys.argv[sys.argv.index('--') + 1:]
T = float(args[0]); SAVE = '--save' in args
sc = bpy.context.scene
if sc.get('repair_r8_door'): raise SystemExit('court_door_r8: already applied')

O = (127.4, 113.5); TU = (0.8813619, -0.47244174); NV = (-0.47244174, -0.8813619)
def uvz(w):  # blender world -> (u, v, z)
    X, Z = w.x - O[0], -w.y - O[1]; return X * TU[0] + Z * TU[1], X * NV[0] + Z * NV[1], w.z
def P(u, v, z):  # (u, v, z) -> blender world
    return Vector((O[0] + TU[0] * u + NV[0] * v, -(O[1] + TU[1] * u + NV[1] * v), z))

# ------------------------------------------------------------------ dimensions (local frame, metres)
WALL = 2.3                       # brick face
PF = 2.11                        # pier / surround face (0.19 proud, as before)
VO0, VO1, AX = 50.3, 53.7, 52.0  # opening, door axis
PR = (49.3, 50.3); PL = (53.7, 54.6)   # piers (right / left as seen from the court)
CU0, CU1, CV0, CV1 = 0.9, 2.3, 49.0, 54.6   # canopy footprint
VS = 53.45                       # silver / red split (court-26: red starts at the left door jamb)
FR = 2.55                        # door-set frame plane (recess 0.44 behind the pier face)
DH, HB, OT = 2.13, 0.20, 3.08    # door leaf height, operator header band, opening top (= canopy soffit) above T
S = T + OT                       # canopy soffit
RH = 1.05                        # red fascia height (court-26: ~1/3 of the soffit height)
SH = 0.48                        # silver fascia height
VB = 4.45                        # vestibule back wall (E1 is 2.5 m deep)

root = bpy.data.objects['b-core-curry-student-center']

# ------------------------------------------------------------------ 1. remove the old entrance
def in_box(pts, u0, u1, v0, v1, z0, z1):
    return all(u0 <= p[0] <= u1 and v0 <= p[1] <= v1 and z0 <= p[2] <= z1 for p in pts)
def kill(obj_name, pred):
    o = bpy.data.objects.get(obj_name)
    if not o: return 0
    mw = o.matrix_world; me = o.data
    bm = bmesh.new(); bm.from_mesh(me)
    dead = [f for f in bm.faces if pred([uvz(mw @ v.co) for v in f.verts], me.materials[f.material_index].name if me.materials else '')]
    bmesh.ops.delete(bm, geom=dead, context='FACES')
    bm.to_mesh(me); me.update(); bm.free()
    print('court_door_r8: removed', len(dead), 'faces from', obj_name)
    return len(dead)

N = 'curry-student-center:'
# old canopy boxes (red is its own object: only the canopy; silver: the box in the canopy footprint)
kill(N + 'flat:#cf3b2c:0.7:0', lambda p, m: in_box(p, 0.85, 2.35, 48.9, 54.7, -3, 2.6))
kill(N + 'metal:#b5b9bc:0.45:0.5', lambda p, m: in_box(p, 0.85, 2.35, 48.9, 54.7, -3, 2.6))
# old sconce housing right of the doors
kill(N + 'metal:#2d3033:0.5:0.5', lambda p, m: in_box(p, 2.1, 2.35, 48.8, 49.2, 0.5, 1.5))
# old soffit downlights + sconce lamp
kill(N + 'curry-student-center-lamp', lambda p, m: in_box(p, 1.4, 2.35, 48.8, 54.7, 0.5, 2.6))
# old lettering on the canopy front (incl. the stray "ter" above it and the clipped "Curry")
kill('curry_court', lambda p, m: m == 'curry-student-center-lamp' and in_box(p, 0.8, 0.9, 49.0, 54.7, 0.5, 3.5))
# old door glass (u 2.65) and the precast piers / reveals
kill(N + 'core-glass', lambda p, m: in_box(p, 2.6, 2.7, 50.2, 53.8, -3, 1.0))
kill(N + 'stone:#c3bfb7:1.6:0.8:0.7:null', lambda p, m: in_box(p, 2.1, 2.7, 49.25, 54.65, -3, 2.45))
# brick patches across the doorway (the face reaches into the opening)
def brick_in_opening(p, m):
    if not all(abs(q[0] - WALL) < 0.02 for q in p): return False
    v0 = min(q[1] for q in p); v1 = max(q[1] for q in p); z0 = min(q[2] for q in p); z1 = max(q[2] for q in p)
    return v0 < VO1 - 0.05 and v1 > VO0 + 0.05 and z1 < 2.6
kill(N + 'brick:#cccbc6:#d8d7d2:0.1:running', brick_in_opening)

# ------------------------------------------------------------------ 2. materials
def mat(name, color, rough, metal=0.0, alpha=1.0, emit=None, es=0.0, extras=None, cull=True):
    m = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes.get('Principled BSDF')
    c = tuple(int(color[i:i + 2], 16) / 255 for i in (1, 3, 5))
    lin = lambda x: x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4
    b.inputs['Base Color'].default_value = (*[lin(x) for x in c], 1)
    b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    b.inputs['Alpha'].default_value = alpha
    if emit:
        e = tuple(lin(int(emit[i:i + 2], 16) / 255) for i in (1, 3, 5))
        b.inputs['Emission Color'].default_value = (*e, 1); b.inputs['Emission Strength'].default_value = es
    if alpha < 1:
        m.surface_render_method = 'BLENDED' if hasattr(m, 'surface_render_method') else None
        try: m.blend_method = 'BLEND'
        except Exception: pass
    m.use_backface_culling = cull
    for k, v in (extras or {}).items(): m[k] = v
    return m

M = {
    # precast surround: light warm precast (court-26, sunlit ~ #d3c8b6, shade ~ #9d978c); library precast_speck by name
    'pc': mat('curry-door-precast', '#bdb4a5', 0.78),
    # clear-anodised aluminium frames (library metal_paint detail by name 'alu')
    'alu': mat('curry-door-alu-frame', '#a7abae', 0.38, 0.85),
    'aluD': mat('curry-door-alu-dark', '#55595c', 0.45, 0.7),
    # clear door glass, uncoated (glassF0 0.08: a little more than bare 0.04 for the double glazing)
    'gl': mat('glass-curry-door', '#2a3234', 0.04, 0.0, alpha=0.32, cull=False,
              extras={'glassF0': 0.08, 'neuNight': '{"day":["#000000",0],"night":["#ffd49a",0.12],"t0":0,"t1":1}'}),
    # canopy glass roof (laminated, slightly milky)
    'glc': mat('glass-curry-canopy', '#7f8a8e', 0.12, 0.0, alpha=0.45, cull=False, extras={'glassF0': 0.06}),
    # red painted-metal sign box (Northeastern red, court-26 sunlit ~ #d21f2b)
    'red': mat('curry-canopy-red-painted-metal', '#990e18', 0.5, 0.0),
    # silver perforated fascia + canopy frame (painted metal, metallic silver)
    'sil': mat('curry-canopy-silver-metal', '#b4b8ba', 0.42, 0.75),
    # dark painted-metal soffit
    'sof': mat('curry-canopy-soffit-painted-metal', '#3b3d3f', 0.6, 0.2),
    # white lettering (lit at night)
    'let': mat('curry-sign-letters', '#f4f4f2', 0.5, 0.0, emit='#ffffff', es=0.25, cull=False,
               extras={'neuNight': '{"day":["#ffffff",0.25],"night":["#ffffff",1.3],"t0":0,"t1":1}'}),
    # vestibule interior (seen through the glass): warm light walls, red accent wall, dark floor, lit ceiling panels
    'iw': mat('curry-vestibule-wall-interior', '#b9b1a4', 0.7, emit='#fff0dc', es=0.06,
              extras={'neuNight': '{"day":["#fff0dc",0.06],"night":["#ffe2b0",0.4],"t0":0,"t1":1}'}),
    'ig': mat('curry-vestibule-innerglass-interior', '#202427', 0.12, 0.0, emit='#ffe9c8', es=0.04,
              extras={'neuNight': '{"day":["#ffe9c8",0.04],"night":["#ffe2b0",0.5],"t0":0,"t1":1}'}),
    'ir': mat('curry-vestibule-red-interior', '#9e1f26', 0.6, emit='#ff5a4a', es=0.06,
              extras={'neuNight': '{"day":["#ff5a4a",0.06],"night":["#ff8060",0.3],"t0":0,"t1":1}'}),
    'if': mat('curry-vestibule-floor-interior', '#4b4845', 0.35),
    'ic': mat('curry-vestibule-ceiling-interior', '#e2ded6', 0.8, emit='#fff4e6', es=0.1,
              extras={'neuNight': '{"day":["#fff4e6",0.1],"night":["#ffe7c4",0.4],"t0":0,"t1":1}'}),
    'il': mat('curry-vestibule-light-interior', '#fffaf0', 0.5, emit='#fff6e8', es=0.7,
              extras={'neuNight': '{"day":["#fff6e8",0.7],"night":["#ffe7c4",1.6],"t0":0,"t1":1}'}),
    # existing lamp material (downlights, wall washer: on at night)
    'lamp': bpy.data.materials['curry-student-center-lamp'],
}

# ------------------------------------------------------------------ 3. geometry builder
# Objects are named pit_*: the landing is a stencil pit (ctx.pits) and parts of the entrance below grade (vestibule floor,
# lower door panes) would otherwise be cut as 'ground layer' meshes where the pit mask covers them on screen.
class Builder:
    def __init__(self, name):
        self.bm = bmesh.new(); self.name = name; self.mats = []
    def mi(self, m):
        if m not in self.mats: self.mats.append(m)
        return self.mats.index(m)
    def quad(self, pts, m):
        vs = [self.bm.verts.new(p) for p in pts]
        f = self.bm.faces.new(vs); f.material_index = self.mi(m); return f
    def box(self, u0, u1, v0, v1, z0, z1, m, skip=()):
        """axis-aligned box in (u, v, z); faces outward. skip: subset of 'u0 u1 v0 v1 z0 z1' faces to omit"""
        c = lambda a, b, h: P((u0, u1)[a], (v0, v1)[b], (z0, z1)[h])
        F = {'z0': [(0, 0, 0), (0, 1, 0), (1, 1, 0), (1, 0, 0)], 'z1': [(0, 0, 1), (1, 0, 1), (1, 1, 1), (0, 1, 1)],
             'u0': [(0, 0, 0), (0, 0, 1), (0, 1, 1), (0, 1, 0)], 'u1': [(1, 0, 0), (1, 1, 0), (1, 1, 1), (1, 0, 1)],
             'v0': [(0, 0, 0), (1, 0, 0), (1, 0, 1), (0, 0, 1)], 'v1': [(0, 1, 0), (0, 1, 1), (1, 1, 1), (1, 1, 0)]}
        for k, idx in F.items():
            if k in skip: continue
            self.quad([c(*i) for i in idx], m)
    def prism(self, prof, v0, v1, m, caps=True, mcap=None):
        """closed (u, z) profile (counter-clockwise seen from +v ... orientation fixed by normals pass) extruded v0..v1"""
        n = len(prof)
        for i in range(n):
            a, b = prof[i], prof[(i + 1) % n]
            self.quad([P(a[0], v0, a[1]), P(b[0], v0, b[1]), P(b[0], v1, b[1]), P(a[0], v1, a[1])], m)
        if caps:
            self.quad([P(u, v0, z) for u, z in prof], mcap or m)
            self.quad([P(u, v1, z) for u, z in reversed(prof)], mcap or m)
    def panel(self, u, v0, v1, z0, z1, m):
        """single vertical quad at u (double-sided materials only: glass)"""
        self.quad([P(u, v0, z0), P(u, v1, z0), P(u, v1, z1), P(u, v0, z1)], m)
    def finish(self, fix_normals=True):
        bmesh.ops.remove_doubles(self.bm, verts=self.bm.verts, dist=1e-5)
        if fix_normals: bmesh.ops.recalc_face_normals(self.bm, faces=[f for f in self.bm.faces])
        me = bpy.data.meshes.new(self.name); self.bm.to_mesh(me); self.bm.free()
        for m in self.mats: me.materials.append(m)
        # box-projected uv (1 m tiles) so every primitive has TEXCOORD_0
        uvl = me.uv_layers.new(name='UVMap')
        for p in me.polygons:
            n = p.normal
            for li in p.loop_indices:
                w = me.vertices[me.loops[li].vertex_index].co
                a = (abs(n.x), abs(n.y), abs(n.z))
                uvl.data[li].uv = (w.x, w.y) if a[2] >= max(a[0], a[1]) else ((w.y, w.z) if a[0] >= a[1] else (w.x, w.z))
        for p in me.polygons: p.use_smooth = False
        o = bpy.data.objects.new(self.name, me)
        sc.collection.objects.link(o)
        for c in root.users_collection:
            if o.name not in c.objects: c.objects.link(o)
        if sc.collection in o.users_collection and any(c != sc.collection for c in root.users_collection):
            sc.collection.objects.unlink(o)
        o.parent = root; o.matrix_parent_inverse = root.matrix_world.inverted()
        return o

# ---- 3a. precast surround (piers + jamb reveals), stacked blocks with fine joints like the photo
B = Builder('pit_curry_door_r8_surround')
Z0 = T - 0.09                     # below the landing (hidden): -2.45, the old piers' foot
for (a, b) in (PR, PL):
    # two stacked blocks, joint 10 mm (dark aluminium backing shows through)
    zj = T + 1.32
    B.box(PF, WALL, a, b, Z0, zj - 0.005, M['pc'], skip=('u1',))
    B.box(PF, WALL, a, b, zj + 0.005, S, M['pc'], skip=('u1', 'z1'))
    B.box(PF + 0.012, WALL, a + 0.004, b - 0.004, zj - 0.006, zj + 0.006, M['aluD'], skip=('u1',))
# jamb reveals (wall face -> door frame), inner faces of the opening
B.box(PF, FR, VO0 - 0.05, VO0, Z0, S, M['pc'], skip=('u0', 'v0', 'z1'))
B.box(PF, FR, VO1, VO1 + 0.05, Z0, S, M['pc'], skip=('u0', 'v1', 'z1'))
# precast sill / threshold strip (top 10 mm above the landing, flush with the door frame foot)
B.box(PF, FR + 0.06, VO0, VO1, Z0, T + 0.01, M['pc'], skip=('z0',))
B.finish()

# ---- 3b. door set
D = Builder('pit_curry_door_r8_doors')
FD = 0.12                          # frame depth
f0, f1 = FR - FD / 2, FR + FD / 2
fw = 0.075                         # perimeter frame width
# perimeter frame (jambs, head)
D.box(f0, f1, VO0, VO0 + fw, T, S, M['alu'])
D.box(f0, f1, VO1 - fw, VO1, T, S, M['alu'])
D.box(f0, f1, VO0, VO1, S - fw, S, M['alu'])
# operator header band (proud), with sensor + operator cover joints
zh0, zh1 = T + DH, T + DH + HB
D.box(f0 - 0.04, f1, VO0 + fw, VO1 - fw, zh0, zh1, M['alu'])
D.box(f0 - 0.075, f0 - 0.04, AX - 0.16, AX + 0.16, zh0 + 0.02, zh0 + 0.09, M['aluD'])   # motion sensor
# transom: glass + 3 mullions on the leaf lines
lv = [VO0 + fw, 51.17, AX, 52.83, VO1 - fw]
for v in lv[1:-1]:
    w = 0.03 if v != AX else 0.045
    D.box(f0, f1, v - w, v + w, zh1, S - fw, M['alu'])
D.panel(FR, VO0 + fw, VO1 - fw, zh1, S - fw, M['gl'])
# leaves: sidelites (fixed, in the frame plane) and sliders (just inside, overlapping at the axis)
st, rb, rt, rm = 0.06, 0.13, 0.07, 0.07          # stile, bottom rail, top rail, mid rail heights
zm = T + 0.98
def leaf(v0, v1, uc, slider):
    a0, a1 = uc - 0.03, uc + 0.03
    D.box(a0, a1, v0, v0 + st, T + 0.005, zh0, M['alu']); D.box(a0, a1, v1 - st, v1, T + 0.005, zh0, M['alu'])
    D.box(a0, a1, v0 + st, v1 - st, T + 0.005, T + rb, M['alu'])
    D.box(a0, a1, v0 + st, v1 - st, zh0 - rt, zh0, M['alu'])
    D.box(a0, a1, v0 + st, v1 - st, zm - rm / 2, zm + rm / 2, M['alu'])
    D.panel(uc, v0 + st, v1 - st, T + rb, zm - rm / 2, M['gl'])
    D.panel(uc, v0 + st, v1 - st, zm + rm / 2, zh0 - rt, M['gl'])
    if slider:   # vertical pull / edge guard on the meeting stile
        e = v1 - st / 2 if v1 <= AX + 0.01 else v0 + st / 2
        D.box(a0 - 0.035, a0, e - 0.012, e + 0.012, T + 0.85, T + 1.25, M['alu'])
leaf(lv[0], lv[1], FR, False)                 # right sidelite (low v)
leaf(lv[1] - 0.03, AX + 0.02, FR - 0.075, True)   # right slider
leaf(AX - 0.02, lv[3] + 0.03, FR - 0.075, True)   # left slider
leaf(lv[3], lv[4], FR, False)                 # left sidelite
# floor guide / threshold plate
D.box(FR - 0.13, f1, VO0 + fw, VO1 - fw, T + 0.01, T + 0.018, M['alu'])
D.finish()

# ---- 3c. vestibule behind the glass (reads as a lit entry, not a void)
V = Builder('pit_curry_door_r8_vestibule')
iv0, iv1, ih = VO0 + 0.02, VO1 - 0.02, T + 2.85
# floor, ceiling, side walls, back wall: inward-facing (explicit winding, checked: floor up, walls inward; no recalculation)
def iq(pts, m): V.quad(pts, m)
iq([P(f1, iv0, T), P(VB, iv0, T), P(VB, iv1, T), P(f1, iv1, T)], M['if'])                 # floor (up)
iq([P(f1, iv0, ih), P(f1, iv1, ih), P(VB, iv1, ih), P(VB, iv0, ih)], M['ic'])             # ceiling (down)
iq([P(f1, iv0, T), P(f1, iv0, ih), P(VB, iv0, ih), P(VB, iv0, T)], M['iw'])               # side wall (faces +v)
iq([P(f1, iv1, T), P(VB, iv1, T), P(VB, iv1, ih), P(f1, iv1, ih)], M['iw'])               # side wall (faces -v)
iq([P(VB, iv0, T), P(VB, iv0, ih), P(VB, iv1, ih), P(VB, iv1, T)], M['ir'])               # back wall (faces -u)
# header above the vestibule ceiling up to the opening top (seen through the transom)
iq([P(f1, iv0, ih), P(f1, iv0, S), P(f1, iv1, S), P(f1, iv1, ih)], M['iw'])
# inner door set on the back wall: dark glass panels in alu frames
for (a, b) in ((50.65, 51.95), (52.05, 53.35)):
    V.box(VB - 0.06, VB - 0.01, a, b, T, T + 2.2, M['alu'], skip=('u1',))
    iq([P(VB - 0.065, a + 0.06, T + 0.1), P(VB - 0.065, a + 0.06, T + 2.14), P(VB - 0.065, b - 0.06, T + 2.14), P(VB - 0.065, b - 0.06, T + 0.1)], M['ig'])
# ceiling light panels
for (a, b) in ((50.9, 51.5), (52.5, 53.1)):
    iq([P(3.2, a, ih - 0.01), P(3.2, b, ih - 0.01), P(3.8, b, ih - 0.01), P(3.8, a, ih - 0.01)], M['il'])
V.finish(fix_normals=False)

# ---- 3d. canopy
C = Builder('pit_curry_door_r8_canopy')
# red box fascia, v CV0..VS: vertical front at CU0, top rising slightly to the wall, chamfered top front edge, flat soffit
ch = 0.07
red_prof = [(CU0, S), (CU1, S), (CU1, S + RH + 0.10), (CU0 + ch, S + RH), (CU0, S + RH - ch)]
C.prism(red_prof, CV0, VS, M['red'])
# soffit: dark painted metal panel just below the red box, with recessed downlights
C.box(CU0 + 0.04, CU1, CV0 + 0.04, VS, S - 0.02, S, M['sof'], skip=('z1', 'u1'))
for v in (50.25, 51.45, 52.65):
    C.box(1.55, 1.71, v - 0.08, v + 0.08, S - 0.024, S - 0.02, M['lamp'], skip=('z1',))
# thin aluminium edge trims along the red front (top and bottom), as the photo's light edge lines
C.box(CU0 - 0.012, CU0, CV0, VS, S - 0.02, S + 0.03, M['sil'], skip=('u1',))
C.box(CU0 - 0.012, CU0 + ch, CV0, VS, S + RH - ch - 0.03, S + RH - ch, M['sil'], skip=('u1',))
# silver section v VS..CV1: aluminium-framed glass canopy, silver fascia panel at the front, sloped glass to the wall
sv0, sv1 = VS + 0.005, CV1
C.box(CU0, CU0 + 0.06, sv0, sv1, S, S + SH, M['sil'])                                  # fascia panel
zg0, zg1 = S + SH, S + SH + 0.45                                                        # glass slope front -> wall
for v in (sv0, (sv0 + sv1) / 2, sv1 - 0.05):                                            # rafters
    C.prism([(CU0 + 0.06, zg0 - 0.09), (CU1, zg1 - 0.09), (CU1, zg1), (CU0 + 0.06, zg0)], v, min(v + 0.05, sv1), M['sil'])
C.box(CU1 - 0.05, CU1, sv0, sv1, zg1 - 0.18, zg1 + 0.02, M['sil'], skip=('u1',))       # wall plate
C.box(CU0 + 0.06, CU1 - 0.05, sv0, sv1, S - 0.0, S + 0.04, M['sil'], skip=('z1',))     # soffit edge beam (front-back)
C.quad([P(CU0 + 0.06, sv0, zg0), P(CU0 + 0.06, sv1, zg0), P(CU1 - 0.05, sv1, zg1), P(CU1 - 0.05, sv0, zg1)], M['glc'])
# two tie rods from the wall to the fascia top (court-26: diagonal rods above the glass section)
def rod(v, a, b, r=0.012):
    d = (b - a); L = d.length; n = d.normalized()
    up = Vector((0, 0, 1)); s = n.cross(up).normalized() * r; t = n.cross(s).normalized() * r
    ring0 = [a + s, a + t, a - s, a - t]; ring1 = [b + s, b + t, b - s, b - t]
    for i in range(4):
        C.quad([ring0[i], ring0[(i + 1) % 4], ring1[(i + 1) % 4], ring1[i]], M['sil'])
for v in (sv0 + 0.12, sv1 - 0.12):
    rod(v, P(CU0 + 0.08, v, zg0 + 0.02), P(CU1 - 0.01, v, zg1 + 0.75))
C.finish()

# ---- 3e. lettering (from the photo: "Curry" white bold on the silver fascia, "Student Center" white on the red box)
def letters(text, font, cap, u, vc, zc, name):
    fnt = bpy.data.fonts.load(font, check_existing=True)
    cu = bpy.data.curves.new(name, 'FONT'); cu.body = text; cu.font = fnt; cu.size = 1.0
    cu.extrude = 0.012; cu.align_x = 'CENTER'; cu.align_y = 'CENTER'; cu.resolution_u = 6
    tmp = bpy.data.objects.new(name + '_tmp', cu); sc.collection.objects.link(tmp)
    dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(tmp.evaluated_get(dg))
    sc.collection.objects.remove(tmp) if False else bpy.data.objects.remove(tmp)
    # cap height: measure 'H' at size 1
    cu2 = bpy.data.curves.new('capH', 'FONT'); cu2.body = 'H'; cu2.font = fnt; cu2.size = 1.0
    t2 = bpy.data.objects.new('capH', cu2); sc.collection.objects.link(t2)
    m2 = bpy.data.meshes.new_from_object(t2.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    capH = max(v.co.y for v in m2.vertices) - min(v.co.y for v in m2.vertices)
    bpy.data.objects.remove(t2); bpy.data.meshes.remove(m2)
    k = cap / capH
    xs = [v.co.x for v in me.vertices]; ys = [v.co.y for v in me.vertices]
    cx, cy = (min(xs) + max(xs)) / 2, (min(ys) + max(ys)) / 2
    width = (max(xs) - min(xs)) * k
    # text x -> -v (reads left to right seen from the court, facing +u), text y -> z, text z (extrude) -> -u
    bm = bmesh.new(); bm.from_mesh(me)
    for v in bm.verts:
        x, y, z = v.co
        v.co = P(u - (z + 0.012) * 1.0, vc - (x - cx) * k, zc + (y - cy) * k)
    bm.normal_update()
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me2 = bpy.data.meshes.new(name); bm.to_mesh(me2); bm.free(); bpy.data.meshes.remove(me)
    me2.materials.append(M['let'])
    uvl = me2.uv_layers.new(name='UVMap')
    o = bpy.data.objects.new(name, me2)
    for c in root.users_collection: c.objects.link(o)
    o.parent = root; o.matrix_parent_inverse = root.matrix_world.inverted()
    print('court_door_r8: lettering', repr(text), 'width %.2f m, cap %.2f m' % (width, cap))
    return width
FB = '/usr/share/fonts/opentype/inter/Inter-Bold.otf'; FRG = '/usr/share/fonts/opentype/inter/Inter-Regular.otf'
# red: text centred a little left of the box centre (court-26), cap 0.33 m, mid-height of the front face
w = letters('Student Center', FRG, 0.33, CU0 - 0.001, (CV0 + VS) / 2 + 0.12, S + (RH - ch) / 2, 'pit_curry_door_r8_sign_red')
assert w < (VS - CV0) - 0.4, 'Student Center does not fit'
w = letters('Curry', FB, 0.24, CU0 - 0.001, (sv0 + sv1) / 2, S + SH / 2, 'pit_curry_door_r8_sign_curry')
assert w < (sv1 - sv0) - 0.12, 'Curry does not fit'

# ---- 3f. lights: wall washer left of the left pier, card-reader / light box on the right pier
L = Builder('pit_curry_door_r8_lights')
L.box(WALL - 0.09, WALL, 54.72, 54.98, T + 1.86, T + 2.16, M['alu'], skip=('u1',))
L.box(WALL - 0.085, WALL - 0.005, 54.74, 54.96, T + 1.855, T + 1.86, M['lamp'], skip=('z1',))
L.box(PF - 0.07, PF, 49.62, 49.9, T + 1.72, T + 2.06, M['alu'], skip=('u1',))
L.box(PF - 0.072, PF - 0.07, 49.66, 49.86, T + 1.76, T + 2.02, M['aluD'], skip=('u1',))
L.finish()

# ---- 3g. brick infill: the wall above the opening behind the canopy (the old patches it replaces are gone)
bo = bpy.data.objects[N + 'brick:#cccbc6:#d8d7d2:0.1:running']
me = bo.data; mw = bo.matrix_world; mwi = mw.inverted()
# fit the brick uv map (v, z) -> uv from an existing face on this wall plane
ref = None
for p in me.polygons:
    pts = [uvz(mw @ me.vertices[i].co) for i in p.vertices]
    if all(abs(q[0] - WALL) < 0.02 for q in pts) and (mw.to_3x3() @ p.normal).dot(P(-1, 0, 0) - P(0, 0, 0)) > 0.9 and len(pts) >= 3:
        ref = p; break
uvl = me.uv_layers.active
import numpy as np
A = []; Bu = []
for li in ref.loop_indices:
    q = uvz(mw @ me.vertices[me.loops[li].vertex_index].co); A.append([q[1], q[2], 1]); Bu.append(list(uvl.data[li].uv))
coef = np.linalg.lstsq(np.array(A), np.array(Bu), rcond=None)[0]
bm = bmesh.new(); bm.from_mesh(me)
uvb = bm.loops.layers.uv.active
zi0, zi1 = S - 0.05, 2.6
pts = [P(WALL, VO0, zi0), P(WALL, VO0, zi1), P(WALL, VO1, zi1), P(WALL, VO1, zi0)]
f = bm.faces.new([bm.verts.new(mwi @ p) for p in pts])
f.normal_update()
if (mw.to_3x3() @ f.normal).dot(P(-1, 0, 0) - P(0, 0, 0)) < 0: f.normal_flip()
for l in f.loops:
    q = uvz(mw @ l.vert.co); l[uvb].uv = tuple(np.array([q[1], q[2], 1]) @ coef)
bm.to_mesh(me); me.update(); bm.free()

sc['repair_r8_door'] = T
print('court_door_r8: built, threshold T = %.3f, soffit %.3f, red top %.3f' % (T, S, S + RH))
if SAVE: bpy.ops.wm.save_mainfile()
