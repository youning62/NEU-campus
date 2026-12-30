"""Mother Church night floodlighting bake (run after tools/blender/pbr/apply.py --save on mother-church.blend).

  blender -b assets/blender/skyline/mother-church.blend --python tools/blender/mother_church_night.py -- \
      --out .agent/church/work/night.png [--res 2048] [--samples 32]

Places the 2018 Lam Partners exterior fixtures (BLC presentation, .agent/church/SOURCES.md) as Cycles lights and bakes
their irradiance (lighting only, no albedo) into the shared lightmap atlas (UV 'lm' = glTF TEXCOORD_2):
  S10  roof at the drum base, 16 spots up the drum colonnade      S9  drum cornice, 16 spots up the dome
  S8   dome attic, 24 grazing spots up the dome                   S14 inside the lantern
  S11/S22 apse cornices, up the half-domes                        S16 main cornice, up the attic / pediments
  S12  portico: uplights at the column bases + roof washes        S15 belfry, S17 spire base
  S23  linear sill uplights under every window                    S18 inside the lower (arcade) windows
  1894 church (granite): weaker sill lights and a low wash only (it reads darker than the limestone, as in the renders).
Fixture positions come from the generator (scene['mc_fix'], local frame) plus the ring heights below. The result is
stored tone-mapped (E / Eref, clipped, sRGB-encoded grey); csplaza.js uses it as the emissive map at night
(emission = warm colour x albedo x map)."""
import bpy, math, sys, json, os
import numpy as np
from mathutils import Vector, Matrix

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
def opt(k, d=None):
    return argv[argv.index(k) + 1] if k in argv else d
OUT = opt('--out'); RES = int(opt('--res', 2048)); SPP = int(opt('--samples', 32))

sc = bpy.context.scene
FIX = json.loads(sc['mc_fix']); FR = json.loads(sc['mc_frame'])
RZ = Matrix.Rotation(FR['rot'], 3, 'Z'); LOC = Vector((FR['loc'][0], FR['loc'][1], 0))
W = lambda p: LOC + RZ @ Vector(p)                       # local -> blender world
WD = lambda d: RZ @ Vector(d)
coll = bpy.data.collections.new('night'); sc.collection.children.link(coll)
NL = [0]

def aim(ob, target):
    d = (target - ob.location).normalized()
    ob.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()

def spot(p, target, power, size=60, blend=0.6, radius=0.08):
    L = bpy.data.lights.new(f'spot{NL[0]}', 'SPOT'); L.energy = power; L.spot_size = math.radians(size); L.spot_blend = blend
    L.shadow_soft_size = radius
    ob = bpy.data.objects.new(L.name, L); coll.objects.link(ob); ob.location = W(p); aim(ob, W(target)); NL[0] += 1

def point(p, power, radius=0.1):
    L = bpy.data.lights.new(f'pt{NL[0]}', 'POINT'); L.energy = power; L.shadow_soft_size = radius
    ob = bpy.data.objects.new(L.name, L); coll.objects.link(ob); ob.location = W(p); NL[0] += 1

def bar(p, n, t, w, power):
    """linear uplight: a thin area light at the sill, emitting up and slightly onto the wall"""
    L = bpy.data.lights.new(f'bar{NL[0]}', 'AREA'); L.shape = 'RECTANGLE'; L.size = max(0.3, w); L.size_y = 0.08; L.energy = power
    ob = bpy.data.objects.new(L.name, L); coll.objects.link(ob)
    pw = W(p); nw = WD(n).normalized(); tw = WD(t).normalized()
    ez = -(Vector((0, 0, 1)) * 0.93 - nw * 0.36).normalized()      # light -Z = emission direction (up, onto the wall)
    ex = tw; ey = ez.cross(ex).normalized(); ex = ey.cross(ez)
    ob.matrix_world = Matrix.Translation(pw) @ Matrix((ex, ey, ez)).transposed().to_4x4()
    NL[0] += 1

def ring(n, R, z, tR, tz, power, size, phase=0.0, c=(0.0, 0.0), a0=0.0, a1=2 * math.pi, full=True):
    for i in range(n):
        t = a0 + (a1 - a0) * (i + 0.5) / n + phase if not full else 2 * math.pi * i / n + phase
        cx, cy = c
        spot((cx + R * math.cos(t), cy + R * math.sin(t), z), (cx + tR * math.cos(t), cy + tR * math.sin(t), tz), power, size)

# ---- dome: S10 drum base, S9 drum cornice, S8 dome attic, S14 lantern
ring(16, 15.4, 32.5, 12.6, 39.5, 4200, 62, phase=math.pi / 16)
ring(16, 14.9, 43.75, 10.0, 52.0, 3000, 70)
ring(24, 13.25, 45.95, 3.0, 60.0, 3400, 46, phase=math.pi / 24)
point((0, 0, 57.6), 420, 0.4)
ring(8, 2.4, 61.4, 0.8, 65.0, 120, 70)                      # cupola above the lantern arcade
# ---- apse half-domes (S11 / S22): cornice ring round each apse, aimed up the half-dome
for sgn in (-1, 1):
    a0 = 0.0 if sgn > 0 else math.pi
    ring(7, 11.4, 19.6, 7.0, 26.0, 650, 60, c=(0.0, sgn * 16.4), a0=a0, a1=a0 + math.pi, full=False)
# ---- S16: main cornice, up the attic and the pediments (attic square +-16.4, cornice top 27)
for (ox, oy) in ((1, 0), (-1, 0), (0, 1), (0, -1)):
    for k in (-9.5, -3.2, 3.2, 9.5):
        px, py = (17.3 * ox + k * oy, 17.3 * oy + k * ox)
        spot((px, py, 27.15), (16.2 * ox + k * oy, 16.2 * oy + k * ox, 31.5), 380, 70)
# ---- portico (S12): uplights at the column bases + washes from the portico roof onto the facade behind
for f in FIX:
    if f['k'] != 'col': continue
    x, y, z = f['p']; cx, cy = f['c']
    d = Vector((x - cx, y - cy, 0)); d = d.normalized() if d.length > 1e-3 else Vector((-1, 0, 0))
    b = Vector((x, y, z)) + d * 1.25 + Vector((0, 0, 0.15))
    spot(tuple(b), (x, y, z + 7.5), 1000, 24, 0.4, 0.05)
for t in (-0.6, 0.0, 0.6):
    spot((-27.2 + 11.2 * math.cos(math.pi + t) * 0.5, 11.2 * math.sin(math.pi + t) * 0.5, 15.5), (-18.6, 7.0 * math.sin(t) * 2, 24.0), 1500, 60)
# soffit / back wall glow inside the colonnade
for t in (-1.2, -0.4, 0.4, 1.2):
    point((-27.2 + 7.5 * math.cos(math.pi + t), 7.5 * math.sin(math.pi + t), 1.4), 160, 0.3)
# ---- bell tower: S15 below the belfry arches, S17 at the spire base (tower centre local (40.15, -0.55), half 3.55)
tc = (40.15, -0.55)
for (ox, oy) in ((1, 0), (-1, 0), (0, 1), (0, -1)):
    spot((tc[0] + 4.3 * ox, tc[1] + 4.3 * oy, 19.7), (tc[0] + 3.4 * ox, tc[1] + 3.4 * oy, 24.5), 2600, 75)
for (ox, oy) in ((1, 1), (1, -1), (-1, 1), (-1, -1)):
    spot((tc[0] + 3.3 * ox, tc[1] + 3.3 * oy, 26.5), (tc[0], tc[1], 36.0), 1800, 40)
# ---- windows: S23 sill bars (limestone), S18 inside the arcade arches, weaker on granite
nwin = 0
for f in FIX:
    if f['k'] != 'win' or f['kind'] == 'round' or f['w'] < 0.5 or f['h'] < 0.9: continue
    p = Vector(f['p']); n = Vector(f['n']); t = Vector(f['t']); w = f['w']; z = p.z
    granite = 'granite' in f['rmat']
    if f['back'] == 'mc-belfry':
        point(tuple(p + n * (-0.5 * f['d']) + Vector((0, 0, 0.4))), 45, 0.2); nwin += 1; continue
    if z < 3.5 and f['h'] > 2.5 and not granite:       # ground-storey arcade: S18 inside the arch + bar at the foot
        point(tuple(p + n * (-0.55 * f['d']) + Vector((0, 0, 0.5))), 45 * w, 0.25)
        bar(tuple(p + n * 0.35 + Vector((0, 0, 0.1))), n, t, w + 0.4, 14 * w)
    elif z < 1.2:
        continue                                        # doors / low openings: no fixture
    else:
        bar(tuple(p + n * 0.3 + Vector((0, 0, 0.12))), n, t, w + 0.3, (7 if granite else 22) * w)
    nwin += 1
# ---- 1894 church: low wash only (granite reads darker)
for (u, v, tu, tv) in ((26.0, -14.0, 30.0, -9.0), (34.0, -14.0, 36.0, -8.0), (26.0, 13.5, 30.0, 8.0), (52.0, -4.0, 47.0, -2.0)):
    spot((u, v, 0.3), (tu, tv, 8.0), 900, 55)
print(f'[night] {NL[0]} lights ({nwin} window fixtures)')

# ---- bake: irradiance only, black world, into the 'lm' atlas
sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = SPP
sc.render.threads_mode = 'FIXED'; sc.render.threads = 2
sc.cycles.max_bounces = 2; sc.cycles.diffuse_bounces = 1; sc.cycles.glossy_bounces = 0; sc.cycles.transmission_bounces = 0
if sc.world is None: sc.world = bpy.data.worlds.new('w')
sc.world.use_nodes = True
bg = sc.world.node_tree.nodes.get('Background')
if bg: bg.inputs['Strength'].default_value = 0.0
meshes = [o for o in sc.objects if o.type == 'MESH' and 'lm' in o.data.uv_layers]
img = bpy.data.images.new('mc_night', RES, RES, alpha=False, float_buffer=True)
img.colorspace_settings.name = 'Non-Color'
added = []
for m in {s.material for o in meshes for s in o.material_slots if s.material}:
    m.use_nodes = True; nt = m.node_tree
    tn = nt.nodes.new('ShaderNodeTexImage'); tn.image = img
    for nn in nt.nodes: nn.select = False
    tn.select = True; nt.nodes.active = tn; added.append((nt, tn))
bpy.ops.object.select_all(action='DESELECT')
for o in meshes:
    o.select_set(True); lm = o.data.uv_layers['lm']; o.data.uv_layers.active = lm; lm.active_render = True
bpy.context.view_layer.objects.active = meshes[0]
sc.render.bake.use_pass_direct = True; sc.render.bake.use_pass_indirect = True; sc.render.bake.use_pass_color = False
sc.render.bake.margin = 6; sc.render.bake.margin_type = 'EXTEND'
bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'}, use_clear=True, margin=6)
px = np.array(img.pixels[:], dtype=np.float32).reshape(RES, RES, 4)[..., :3].mean(axis=2)
nz = px[px > 1e-5]
eref = float(opt('--eref', 6.0))   # fixed: relative fixture powers stay meaningful between bakes
v = np.clip(px / eref, 0, 1)
srgb = np.where(v <= 0.0031308, 12.92 * v, 1.055 * np.power(v, 1 / 2.4) - 0.055)
out = bpy.data.images.new('mc_night_out', RES, RES, alpha=False, float_buffer=False)
out.colorspace_settings.name = 'Non-Color'
rgba = np.ones((RES, RES, 4), np.float32); rgba[..., 0] = rgba[..., 1] = rgba[..., 2] = srgb
out.pixels[:] = rgba.ravel()
out.filepath_raw = os.path.abspath(OUT); out.file_format = 'PNG'; out.save()
print(f'[night] baked {RES}px {SPP} spp, Eref {eref:.3f}, p99.6 {float(np.percentile(nz, 99.6)):.3f}, clipped {100 * (px > eref).mean():.2f} %, lit texels {100 * (px > 0.02 * eref).mean():.1f} % -> {OUT}')
