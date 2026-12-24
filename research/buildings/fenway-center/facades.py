# Fenway Center facade pass (2026-12-23, facade campaign) - re-runnable headless bpy script.
#   blender -b assets/blender/north/fenway-center.blend --python research/buildings/fenway-center/facades.py
# Works on the source objects of the r3 model (collection 'src', Array/Boolean modifiers, cutters in 'cutters'),
# rewrites the window-unit meshes it owns from the parameters below, re-bakes 'export' (one object per material)
# with the blend's own 'rebake.py' text block, saves, and exports assets/glb/north/fenway-center.glb.
# Idempotent: every mesh it touches is rebuilt from the tables here, not from its previous state.
#
# Round 2 (lead review): the church is Gothic Revival - every lancet, aisle window and gable window is a two-centred
# POINTED arch (e = 0.6 r by default: springing clerestory 11.69, aisle 3.46-3.66, SE gable 10.44, matching the r1
# survey 11.6 / 3.6 / 10.6). The round-headed reading below from the blurred 2026 SW pano is superseded.
# Photo findings (Mapillary 1142769168297951 SW side 2026-11, 1607109350718071 NE/SE 2026-11, 2679279649034795 NE 2017):
#   * clerestory, aisle and gable windows are ROUND-arched (semicircular heads) with a projecting arch hood, not pointed;
#   * the SE gable window is round-headed too (5 lights, transoms); the NE transept window keeps its pointed head
#     (spring 12.6, apex 15.6, 4 lights; 2017 pano 228842205603632 shows the pointed lights);
#   * the NE aisle windows sit under drop-pointed hoods (2017 pano 2679279649034795);
#   * the SW transept gable has the rose window and only a small round-headed slit low on its SE half, no tall window;
#   * small dark square tablets sit on the pilaster strips at the top of the clerestory, between the windows;
#   * downpipes run down two of the SW clerestory pilasters and the aisle wall.
# Doors (narthex, NE bay 1, NE porch, NW arm) stay pointed, as photographed.
import bpy, bmesh, math, os, sys

REPO = os.path.abspath(os.path.join(os.path.dirname(bpy.data.filepath), '..', '..', '..'))
N_ARC = 12
POINT = 0.6      # centre offset / half-span of the pointed heads (lead review r2: Gothic lancets; gives the r1 survey springings)

# ---------------------------------------------------------------- profile helpers (local frame: x = s, y = m, z up)
def arch(h0, h1, z0, top, n=N_ARC, e=0.0):
    """closed CCW profile (h, z) of an opening: rectangle + semicircular head (e = 0) or a two-centred pointed head
    (centres e off the axis); top = crown / apex height."""
    r = (h1 - h0) / 2; c = (h0 + h1) / 2; zs = spring(r, top, e)
    if e > 0: head = pointed(c, zs, r, e, n)
    else: head = [(c + r * math.cos(math.pi * i / n), zs + r * math.sin(math.pi * i / n)) for i in range(n + 1)]
    pts = [(h0, z0), (h1, z0)] + head
    out = []
    for p in pts:
        if not out or abs(p[0] - out[-1][0]) + abs(p[1] - out[-1][1]) > 1e-6: out.append(p)
    if abs(out[0][0] - out[-1][0]) + abs(out[0][1] - out[-1][1]) < 1e-6: out.pop()
    return out

def spring(r, top, e=0.0):
    return top - (math.sqrt((r + e) ** 2 - e * e) if e > 0 else r)

def head_z(h, c, r, zs, e=0.0):
    if e <= 0: return zs + math.sqrt(max(0.0, r * r - (h - c) ** 2))
    R = r + e; cc = c - e if h >= c else c + e
    return zs + math.sqrt(max(0.0, R * R - (h - cc) ** 2))

def pointed(c, zs, rh, e, n=N_ARC):
    """two-centred arch from the right springing over the apex to the left springing (n + 1 points, like the
    semicircle it replaces): arcs of radius rh + e about (c -+ e, zs)."""
    R = rh + e; th = math.acos(e / R); half = n // 2
    right = [(c - e + R * math.cos(th * i / half), zs + R * math.sin(th * i / half)) for i in range(half + 1)]
    left = [(c + e - R * math.cos(th * (half - i) / half), zs + R * math.sin(th * (half - i) / half)) for i in range(1, half + 1)]
    return right + left

def P(axis, h, d, z):
    return (h, d, z) if axis == 'x' else (d, h, z)

class MB:
    def __init__(self): self.bm = bmesh.new()
    def v(self, co): return self.bm.verts.new(co)
    def face(self, cos):
        try: self.bm.faces.new([self.v(c) for c in cos])
        except ValueError: pass
    def prism(self, axis, prof, d0, d1):
        a = [P(axis, h, d0, z) for h, z in prof]; b = [P(axis, h, d1, z) for h, z in prof]
        self.face(a); self.face(b[::-1])
        n = len(prof)
        for i in range(n):
            j = (i + 1) % n
            self.face([a[i], a[j], b[j], b[i]])
    def box(self, axis, h0, h1, d0, d1, z0, z1):
        self.prism(axis, [(h0, z0), (h1, z0), (h1, z1), (h0, z1)], d0, d1)
    def band(self, axis, outer, inner, d0, d1, closed):
        """extruded strip between two matching polylines (frame ring / hood)."""
        n = len(outer); rng = range(n if closed else n - 1)
        for i in rng:
            j = (i + 1) % n
            q = [outer[i], outer[j], inner[j], inner[i]]
            self.face([P(axis, h, d0, z) for h, z in q])
            self.face([P(axis, h, d1, z) for h, z in q[::-1]])
            self.face([P(axis, *outer[i][:1], d0, outer[i][1]) if False else P(axis, outer[i][0], d0, outer[i][1]),
                       P(axis, outer[i][0], d1, outer[i][1]), P(axis, outer[j][0], d1, outer[j][1]), P(axis, outer[j][0], d0, outer[j][1])])
            self.face([P(axis, inner[i][0], d0, inner[i][1]), P(axis, inner[j][0], d0, inner[j][1]),
                       P(axis, inner[j][0], d1, inner[j][1]), P(axis, inner[i][0], d1, inner[i][1])])
        if not closed:
            for k in (0, n - 1):
                self.face([P(axis, outer[k][0], d0, outer[k][1]), P(axis, inner[k][0], d0, inner[k][1]),
                           P(axis, inner[k][0], d1, inner[k][1]), P(axis, outer[k][0], d1, outer[k][1])])
    def mesh(self, name):
        bmesh.ops.remove_doubles(self.bm, verts=self.bm.verts, dist=1e-5)
        bmesh.ops.recalc_face_normals(self.bm, faces=self.bm.faces)
        me = bpy.data.meshes.new(name); self.bm.to_mesh(me); self.bm.free()
        me.uv_layers.new(name='UVMap')
        return me

def set_mesh(name, mb, mat=None):
    o = bpy.data.objects[name]
    old = o.data
    me = mb.mesh(name)
    mats = list(old.materials)
    for m in ([mat] if mat else mats): me.materials.append(m)
    o.data = me
    if old.users == 0: bpy.data.meshes.remove(old)
    return o

# ---------------------------------------------------------------- one round-headed window unit
def unit_meshes(u, cut, frame, glass, trim):
    ax = u['axis']; h0, h1, z0, top = u['h0'], u['h1'], u['z0'], u['top']
    e = u.get('e', POINT * (u['h1'] - u['h0']) / 2)     # two-centred pointed head on every light
    r = (h1 - h0) / 2; c = (h0 + h1) / 2; zs = spring(r, top, e)
    prof = arch(h0, h1, z0, top, e=e)
    cut.prism(ax, prof, *u['dcut'])
    glass.prism(ax, prof, *u['dglass'])
    # frame: perimeter ring 0.07 m, mullions, transom at the springing + extra transoms
    fw = 0.07
    outer = arch(h0, h1, z0, top, e=e); inner = arch(h0 + fw, h1 - fw, z0 + fw, top - fw, e=e)
    frame.band(ax, outer, inner, *u['dframe'], closed=True)
    nm = u.get('mull', 1)
    for k in range(1, nm + 1):
        h = h0 + (h1 - h0) * k / (nm + 1)
        frame.box(ax, h - 0.035, h + 0.035, *u['dframe'], z0 + fw, head_z(h, c, r, zs, e) - fw * 0.5)
    for zt in [zs] + u.get('transoms', []):
        frame.box(ax, h0 + fw, h1 - fw, *u['dframe'], zt - 0.035, zt + 0.035)
    # hood: projecting arch ring over the head with short label stops, and a stone sill
    hw = u.get('hood_w', 0.16)
    if e > 0 or u.get('hood') == 'pointed':      # two-centred hood (pointed opening, or drop-pointed over a round light)
        ee = e if e > 0 else 0.35 * r
        ho, hi = pointed(c, zs, r + 0.04 + hw, ee), pointed(c, zs, r + 0.04, ee)
    else:
        ho = [(c + (r + 0.04 + hw) * math.cos(math.pi * i / N_ARC), zs + (r + 0.04 + hw) * math.sin(math.pi * i / N_ARC)) for i in range(N_ARC + 1)]
        hi = [(c + (r + 0.04) * math.cos(math.pi * i / N_ARC), zs + (r + 0.04) * math.sin(math.pi * i / N_ARC)) for i in range(N_ARC + 1)]
    trim.band(ax, ho, hi, *u['dtrim'], closed=False)
    for s in (-1, 1):
        hx = c + s * (r + 0.04 + hw / 2)
        trim.box(ax, hx - hw / 2 - 0.04, hx + hw / 2 + 0.04, *u['dtrim'], zs - 0.16, zs)
    trim.box(ax, h0 - 0.12, h1 + 0.12, *u['dtrim'], z0 - 0.14, z0)

def build_set(prefix, units):
    cut, frame, glass, trim = MB(), MB(), MB(), MB()
    for u in units: unit_meshes(u, cut, frame, glass, trim)
    for suf, mb in (('cut', cut), ('frame', frame), ('glass', glass), ('trim', trim)):
        if prefix + '_' + suf in bpy.data.objects: set_mesh(prefix + '_' + suf, mb)
        else: mb.bm.free()

# depth ranges (thickness axis) are the r3 values of each set: cutter through the wall, glass/frame recessed, trim proud
SW_CL = dict(dcut=(9.5, 10.8), dframe=(10.2, 10.28), dglass=(10.18, 10.2), dtrim=(10.35, 10.51))
NE_CL = dict(dcut=(0.5, 1.8), dframe=(1.02, 1.1), dglass=(1.1, 1.12), dtrim=(0.79, 0.95))
SW_AW = dict(dcut=(13.5, 14.8), dframe=(14.2, 14.28), dglass=(14.18, 14.2), dtrim=(14.35, 14.51))
NE_AW = dict(dcut=(-0.4, 0.9), dframe=(0.12, 0.2), dglass=(0.2, 0.22), dtrim=(-0.11, 0.05))
SETS = {
    # clerestory (first bay unit; Array 'bays' x5 at 4.02 m stays on the objects): 1.5 wide, sill 8.4, crown 12.8
    'cl_sw': [dict(axis='x', h0=3.16, h1=4.66, z0=8.4, top=12.8, mull=1, **SW_CL)],
    'cl_ne': [dict(axis='x', h0=3.16, h1=4.66, z0=8.4, top=12.8, mull=1, **NE_CL)],
    'cl_sw_nw': [dict(axis='x', h0=a, h1=a + 1.5, z0=8.4, top=12.8, mull=1, **SW_CL) for a in (35.65, 39.85)],
    'cl_ne_nw': [dict(axis='x', h0=a, h1=a + 1.5, z0=8.4, top=12.8, mull=1, **NE_CL) for a in (35.65, 39.85)],
    # aisle windows: short round-headed lights with a single mullion-free sash (photo: 2 lights, arched hood)
    'aw_sw': [dict(axis='x', h0=3.21, h1=4.61, z0=2.1, top=4.3, mull=1, **SW_AW)],
    'aw_ne': [dict(axis='x', h0=7.23, h1=8.63, z0=2.2, top=4.5, mull=1, hood='pointed', **NE_AW)],   # 2017 photo: pointed hood
    # SE gable window (5 lights, transoms ~1.1 m), the SE aisle-end window, NE transept window (4 lights), NW gable
    'win_se_big': [dict(axis='y', h0=3.25, h1=8.05, z0=7.0, top=14.0, mull=4, transoms=[8.1, 9.2, 10.3], hood_w=0.2,
                        dcut=(1.5, 2.9), dframe=(2.02, 2.1), dglass=(2.1, 2.12), dtrim=(1.79, 1.95))],
    'win_se_aisle': [dict(axis='y', h0=11.6, h1=12.8, z0=2.2, top=4.3, mull=1,
                          dcut=(1.5, 2.9), dframe=(2.02, 2.1), dglass=(2.1, 2.12), dtrim=(1.79, 1.95))],
    'win_tr_ne': [dict(axis='x', h0=25.5, h1=29.9, z0=7.2, top=15.6, e=0.945, mull=3, transoms=[8.4, 9.6, 10.8, 12.0], hood_w=0.2,   # pointed: spring 12.6, apex 15.6 (2017 photo)
                       dcut=(-6.2, -4.9), dframe=(-5.68, -5.6), dglass=(-5.6, -5.58), dtrim=(-5.91, -5.75))],
    'win_nw': [dict(axis='y', h0=4.65, h1=6.65, z0=8.5, top=13.0, mull=1,
                    dcut=(42.7, 44.0), dframe=(43.4, 43.48), dglass=(43.38, 43.4), dtrim=(43.55, 43.71))],
    # SW transept: the tall window under the rose is not there; a small round-headed slit low on the SE half is
    'win_tr_sw': [dict(axis='x', h0=24.25, h1=24.75, z0=3.4, top=4.6, mull=0, hood_w=0.1,
                       dcut=(15.8, 17.1), dframe=(16.5, 16.58), dglass=(16.48, 16.5), dtrim=(16.65, 16.81))],
}

def main():
    for pre, units in SETS.items(): build_set(pre, units)
    src = bpy.data.collections['src']
    brown = bpy.data.materials['fc-brownstone']; metal = bpy.data.materials['fc-metal-dark']
    # square tablets on the clerestory pilasters (both sides, SE arm 4 + NW arm 1), just under the corbel table
    for side, d0, d1 in (('sw', 10.52, 10.56), ('ne', 0.74, 0.78)):
        mb = MB()
        for s in [5.92 + 4.02 * k for k in range(4)] + [38.5]:
            mb.box('x', s - 0.24, s + 0.24, d0, d1, 12.25, 12.73)
        name = 'tablet_' + side
        if name not in bpy.data.objects:
            o = bpy.data.objects.new(name, bpy.data.meshes.new(name)); src.objects.link(o)
            ref = bpy.data.objects['pil_sw']; o.matrix_world = ref.matrix_world.copy()
        set_mesh(name, mb, brown)
    # SW downpipes (photo: on the 2nd and 4th pilaster lines, clerestory eave down to the pent roof, and aisle wall)
    mb = MB()
    for s in (5.92 + 4.02, 5.92 + 4.02 * 3):
        mb.box('x', s - 0.05, s + 0.05, 10.56, 10.66, 7.1, 13.2)
        mb.box('x', s - 0.05, s + 0.05, 14.4, 14.5, 0.0, 6.2)
    name = 'downpipes_sw'
    if name not in bpy.data.objects:
        o = bpy.data.objects.new(name, bpy.data.meshes.new(name)); src.objects.link(o)
        o.matrix_world = bpy.data.objects['pil_sw'].matrix_world.copy()
    set_mesh(name, mb, metal)
    # re-bake export objects with the blend's own text block, save, export
    exec(compile(bpy.data.texts['rebake.py'].as_string(), 'rebake.py', 'exec'), {'__name__': 'rebake'})
    bpy.ops.wm.save_mainfile()
    sys.argv = [sys.argv[0], '--', os.path.join(REPO, 'assets/glb/north/fenway-center.glb')]
    exec(compile(open(os.path.join(REPO, 'tools/blender/blend2glb.py')).read(), 'blend2glb.py', 'exec'), {'__name__': '__main__', '__file__': os.path.join(REPO, 'tools/blender/blend2glb.py')})

main()
