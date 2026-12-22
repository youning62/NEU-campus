"""Builds assets/blender/columbus/isec-bridge.blend (headless), round 3 (2026-12-21, owner photos exp01-exp15):
  blender -b assets/blender/columbus/isec-bridge.blend --python research/buildings/isec-bridge/gen/build.py -- <texdir> <coll.json>
Rebuilds every mesh of the module except the accepted stair-head screen ('isec-bridge:stairScreen'):
 - weathering-steel bridge Snell Library -> (rail corridor) -> landing -> walkway along the cut to ISEC: box-girder fascia,
   parapets = laser-cut rectangle screen + outward-leaning solid upper plates + triangular outer fins (exp15), dense
   blades + polycarbonate over the NEC tracks (exp08/exp09), low plates along the cut, LED under the cap and in the curb;
 - Snell side: north grand stair (exp10), board-formed concrete piers (exp15), bike + motorbike parking under the deck,
   bollards (exp15);
 - Columbus side (EXP / ISEC): raised landing plaza with sand play area + sculpture and round Cor-Ten planters (exp09),
   planted mound, the long ramp along EXP down to Columbus Ave (exp01/exp13), the wide concrete stair down to the ISEC
   plaza (exp06), stair to EXP's NE door + cafe terrace, swirl-paved lower plaza with corten planters (exp05/exp14), lamps.
Writes the JS-side data (colliders, walkables, trees, keep-outs) to <coll.json>."""
import bpy, sys, os, json, math, random, base64
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
sys.path.insert(0, os.path.join(HERE, '..', '..', 'site-rail-service-road'))
sys.path.append("/usr/local/lib/python3.13/site-packages")
import plan as PL
from geo import Acc, pip, poly_dist, seg_dist, hexcol
import textures as TX
import foliage

argv = sys.argv[sys.argv.index('--') + 1:]
TEX, COLL = argv[0], argv[1]
os.makedirs(TEX, exist_ok=True)
R = random.Random(2026)

# ------------------------------------------------------------------ clean the file (keep the accepted stair-head screen)
KEEP = {'isec-bridge:stairScreen'}
for o in list(bpy.data.objects):
    if o.name not in KEEP:
        bpy.data.objects.remove(o, do_unlink=True)
for me in list(bpy.data.meshes):
    if me.users == 0:
        bpy.data.meshes.remove(me)
for m in list(bpy.data.materials):
    if m.users == 0:
        bpy.data.materials.remove(m)
for im in list(bpy.data.images):
    if im.users == 0:
        bpy.data.images.remove(im)

# ------------------------------------------------------------------ textures + materials
TX.rust(f'{TEX}/rust.png'); TX.concrete(f'{TEX}/concrete.png'); TX.deck(f'{TEX}/deck.png'); TX.perf_rect(f'{TEX}/perf.png')
TX.fin_glow(f'{TEX}/finglow.png'); TX.rail_mesh(f'{TEX}/railmesh.png')
foliage.gen_atlas(f'{TEX}/foliage.png')

PLAZA_BB = (145.0, 244.0, 225.0, 312.0)
BANDS = [
    ((214, 213, 208), 2.2, [(157, 259), (165, 265), (171, 274), (178, 282), (188, 286), (200, 285), (212, 278), (222, 272)]),
    ((182, 181, 176), 3.0, [(160, 256), (169, 261), (181, 268), (191, 275), (197, 285), (194, 296), (188, 304)]),
    ((222, 221, 216), 1.1, [(164, 255), (176, 264), (187, 274), (191, 288), (186, 300), (178, 308)]),
    ((92, 93, 92), 0.45, [(161, 263), (168, 271), (174, 281), (183, 287), (196, 290), (205, 288)]),
    ((214, 213, 208), 1.4, [(199, 268), (207, 275), (216, 279), (224, 276)]),
    ((92, 93, 92), 0.45, [(150, 258), (157, 262), (164, 270), (168, 282)]),
    ((222, 221, 216), 0.9, [(176, 300), (186, 296), (197, 300), (206, 296), (214, 288)]),
]
TX.plaza(f'{TEX}/plaza.png', PLAZA_BB, BANDS)


def img(path):
    im = bpy.data.images.load(os.path.abspath(path)); im.pack(); return im


def mat(name, tex=None, col=(0.8, 0.8, 0.8, 1), rough=0.8, metal=0.0, alpha='OPAQUE', vcol=False, emit_tex=None, emit_col=None,
        emit_strength=0.0, two_sided=False, night=None, alpha_val=None):
    m = bpy.data.materials.new(name); m.use_nodes = True
    nt = m.node_tree; b = nt.nodes['Principled BSDF']
    b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    if tex:
        tx = nt.nodes.new('ShaderNodeTexImage'); tx.image = img(tex)
        nt.links.new(tx.outputs['Color'], b.inputs['Base Color'])
        if alpha == 'CLIP':
            rnd = nt.nodes.new('ShaderNodeMath'); rnd.operation = 'ROUND'
            nt.links.new(tx.outputs['Alpha'], rnd.inputs[0]); nt.links.new(rnd.outputs[0], b.inputs['Alpha'])
            try:
                m.surface_render_method = 'DITHERED'
            except Exception:
                pass
    elif vcol:
        vc = nt.nodes.new('ShaderNodeVertexColor'); vc.layer_name = 'Col'
        nt.links.new(vc.outputs['Color'], b.inputs['Base Color'])
    else:
        b.inputs['Base Color'].default_value = col
    if alpha == 'BLEND':
        b.inputs['Alpha'].default_value = alpha_val if alpha_val is not None else 0.3
        try:
            m.surface_render_method = 'BLENDED'
        except Exception:
            pass
    if emit_tex:
        et = nt.nodes.new('ShaderNodeTexImage'); et.image = img(emit_tex)
        nt.links.new(et.outputs['Color'], b.inputs['Emission Color'])
        b.inputs['Emission Strength'].default_value = 1.0
    elif emit_col:
        b.inputs['Emission Color'].default_value = emit_col; b.inputs['Emission Strength'].default_value = emit_strength
    m.use_backface_culling = not two_sided
    if night:
        m['neuNight'] = json.dumps(night)
    return m


MATS = {
    'corten': mat('isecCorten', f'{TEX}/rust.png', rough=0.82, metal=0.15, two_sided=True),
    'fin': mat('isecCortenFin', f'{TEX}/rust.png', rough=0.8, metal=0.15, two_sided=True, emit_tex=f'{TEX}/finglow.png',
               night={'day': ['#000000', 0], 'night': ['#ffb866', 0.9], 't0': 0, 't1': 1}),
    'perf': mat('isecPerfRect', f'{TEX}/perf.png', rough=0.8, metal=0.15, alpha='CLIP', two_sided=True,
                emit_col=hexcol('#ffcf8a'), emit_strength=1.0, night={'day': ['#000000', 0], 'night': ['#ffc47a', 0.28], 't0': 0, 't1': 1}),
    'deck': mat('isecDeck', f'{TEX}/deck.png', rough=0.92),
    'concrete': mat('isecConcrete', f'{TEX}/concrete.png', rough=0.9),
    'steel': mat('isecSteel', None, hexcol('#b8bcbf'), rough=0.32, metal=0.85),
    'poly': mat('glassIsecPoly', None, hexcol('#c9d6da'), rough=0.08, alpha='BLEND', alpha_val=0.22, two_sided=True),
    'mesh': mat('isecRailMesh', f'{TEX}/railmesh.png', rough=0.4, metal=0.7, alpha='CLIP', two_sided=True),
    'plaza': mat('isecPlaza', f'{TEX}/plaza.png', rough=0.9),
    'land': mat('isecLand', vcol=True, rough=0.95),
    'props': mat('isecProps', vcol=True, rough=0.55, metal=0.25),
    'foliage': mat('isecFoliage', f'{TEX}/foliage.png', rough=0.9, alpha='CLIP', two_sided=True),
    'lamp': mat('lampIsecLED', None, hexcol('#fff1d6'), rough=0.4, emit_col=hexcol('#ffd9a0'), emit_strength=1.0),
}
A = Acc()
C = {k: hexcol(v) for k, v in dict(mulch='#4a3426', soil='#3d2b1f', sand='#d2b98c', grass='#5d7a3a', stones='#a39d93', darkpave='#55585a',
                                    galv='#9aa0a3', black='#1d1f21', rubber='#121314', red='#a8262b', bronze='#6b4a2a', wood='#8a6a4a',
                                    blue='#1f5fbf', bikeA='#2b2e33', bikeB='#5a6b7a', bikeC='#7d2a2a', bikeD='#d9d9d4', chrome='#c9ccce',
                                    seat='#2a2522').items()}
OUT_COLL = {'polys': [], 'lines': [], 'circles': [], 'walkChain': [], 'walkStair': [], 'walkFlat': [], 'grid': None, 'trees': [], 'keepOut': []}

# ------------------------------------------------------------------ bridge centreline
M = PL.main_path()
Q, N, S, sA, sCut, sLand, IN, OUT = M['Q'], M['N'], M['S'], M['sA'], M['sCut'], M['sLand'], M['IN'], M['OUT']
HW, W, GIRDER = PL.HW, PL.W, PL.GIRDER
off = PL.off


def qAt(s):
    s = max(0.0, min(S, s))
    i = max(0, min(N - 2, int(s / (S / (N - 1)))))
    while i < N - 2 and Q[i + 1]['s'] < s:
        i += 1
    while i > 0 and Q[i]['s'] > s:
        i -= 1
    q0, q1 = Q[i], Q[i + 1]
    t = (s - q0['s']) / ((q1['s'] - q0['s']) or 1)
    tx = q0['tx'] + (q1['tx'] - q0['tx']) * t; tz = q0['tz'] + (q1['tz'] - q0['tz']) * t; l = math.hypot(tx, tz) or 1
    return {'x': q0['x'] + (q1['x'] - q0['x']) * t, 'z': q0['z'] + (q1['z'] - q0['z']) * t, 'y': q0['y'] + (q1['y'] - q0['y']) * t,
            's': s, 'tx': tx / l, 'tz': tz / l, 'nx': -tz / l, 'nz': tx / l}


def P3(q, d, dy=0.0):
    x, z = off(q, d); return (x, q['y'] + dy, z)


def srange(s0, s1, step):
    n = max(1, int(math.ceil((s1 - s0) / step)))
    return [s0 + (s1 - s0) * k / n for k in range(n + 1)]


S_OPEN0, S_OPEN1 = 86.0, 123.5          # landing plaza abuts the deck's outer (south) side here: no parapet / fascia
sFin = sA
for q in Q:
    x, z = off(q, IN * HW)
    if x + z > PL.NEC_N:
        sFin = max(sA + 2, q['s']); break
S_TALL1 = sCut + 1.5                      # end of the tall parapets (south cut wall)


def ptype(sd, s):
    if sd == OUT and S_OPEN0 <= s <= S_OPEN1:
        return None
    if s <= S_TALL1:
        if sd == IN and sFin <= s:
            return 'blade'
        return 'span'
    return 'low'


def yBot(q):
    return 0.0 if q['y'] - GIRDER < 0.9 else q['y'] - GIRDER


# ---- deck slab (pavers, u across the full width)
for s0, s1 in zip(srange(0, S, 1.0)[:-1], srange(0, S, 1.0)[1:]):
    a, b = qAt(s0), qAt(s1)
    pts = [P3(a, -HW), P3(b, -HW), P3(b, HW), P3(a, HW)]
    A.poly('deck', pts, [(0, s0 / 5), (0, s1 / 5), (1, s1 / 5), (1, s0 / 5)], hint=(0, 1, 0))
    # soffit
    ya, yb = yBot(a) + 0.001, yBot(b) + 0.001
    pts = [(*off(a, -HW)[:1], ya, off(a, -HW)[1]), (off(b, -HW)[0], yb, off(b, -HW)[1]), (off(b, HW)[0], yb, off(b, HW)[1]), (off(a, HW)[0], ya, off(a, HW)[1])]
    A.poly('corten', pts, [(p[0] / 2.5, p[2] / 2.5) for p in pts], hint=(0, -1, 0))
    for sd in (-1, 1):
        sm = (s0 + s1) / 2
        opened = sd == OUT and S_OPEN0 <= sm <= S_OPEN1
        # girder fascia (outer face), down to the soffit; along the open landing only a 0.15 m lip
        top = 0.22 if not opened else 0.0
        lo_a, lo_b = (yBot(a), yBot(b)) if not opened else (a['y'] - 0.15, b['y'] - 0.15)
        pa, pb = off(a, sd * HW), off(b, sd * HW)
        A.quad('corten', (pa[0], lo_a, pa[1]), (pb[0], lo_b, pb[1]), (pb[0], b['y'] + top, pb[1]), (pa[0], a['y'] + top, pa[1]),
               [(s0 / 2.5, lo_a / 2.5), (s1 / 2.5, lo_b / 2.5), (s1 / 2.5, (b['y'] + top) / 2.5), (s0 / 2.5, (a['y'] + top) / 2.5)],
               hint=(a['nx'] * sd, 0, a['nz'] * sd))
        if opened:
            continue
        # inner curb channel (0.5 m wide, 0.22 high) + LED strip under its lip
        ia, ib = off(a, sd * (HW - 0.5)), off(b, sd * (HW - 0.5))
        A.quad('corten', (ia[0], a['y'], ia[1]), (ib[0], b['y'], ib[1]), (ib[0], b['y'] + 0.22, ib[1]), (ia[0], a['y'] + 0.22, ia[1]),
               [(s0 / 2.5, 0), (s1 / 2.5, 0), (s1 / 2.5, 0.09), (s0 / 2.5, 0.09)], hint=(-a['nx'] * sd, 0, -a['nz'] * sd))
        A.quad('corten', (ia[0], a['y'] + 0.22, ia[1]), (ib[0], b['y'] + 0.22, ib[1]), (pb[0], b['y'] + 0.22, pb[1]), (pa[0], a['y'] + 0.22, pa[1]),
               [(s0 / 2.5, 0), (s1 / 2.5, 0), (s1 / 2.5, 0.2), (s0 / 2.5, 0.2)], hint=(0, 1, 0))
        la, lb = off(a, sd * (HW - 0.505)), off(b, sd * (HW - 0.505))
        A.quad('lamp', (la[0], a['y'] + 0.14, la[1]), (lb[0], b['y'] + 0.14, lb[1]), (lb[0], b['y'] + 0.18, lb[1]), (la[0], a['y'] + 0.18, la[1]),
               hint=(-a['nx'] * sd, 0, -a['nz'] * sd))
# end faces
for qq, sgn in ((Q[0], -1), (Q[-1], 1)):
    l, r = off(qq, -HW), off(qq, HW)
    A.quad('corten', (l[0], qq['y'] - GIRDER, l[1]), (r[0], qq['y'] - GIRDER, r[1]), (r[0], qq['y'] - 0.01, r[1]), (l[0], qq['y'] - 0.01, l[1]),
           hint=(qq['tx'] * sgn, 0, qq['tz'] * sgn))

# ---- parapets
LEAN = math.tan(math.radians(12))
SCREEN_D = HW - 0.12          # screen / plate base line (lateral offset)
STAIR_SCREEN_S = 9.6          # the accepted stair-head screen object covers both screens of the north landing


def run_ranges(sd, typ, step=0.25):
    out, cur = [], None
    s = 0.3
    while s <= S - 0.3:
        t = ptype(sd, s)
        if t == typ:
            if cur is None:
                cur = [s, s]
            cur[1] = s
        elif cur:
            out.append(cur); cur = None
        s += step
    if cur:
        out.append(cur)
    return out


def ribbon(key, sd, s0, s1, d0, h0, d1, h1, step=0.7, uvt=(1.6, 1.0), v0=0.0, hint_out=True, hf=None):
    """surface between line (d0 lateral, h0 above deck) and (d1, h1), along s0..s1 (d = |offset|, side sd).
    hf(s) optional extra height on the top line. uv: u = s / uvt[0], v = v0 + slant length / uvt[1]."""
    ss = srange(s0, s1, step)
    for sa, sb in zip(ss[:-1], ss[1:]):
        a, b = qAt(sa), qAt(sb)
        ea, eb = (hf(sa) if hf else 0.0), (hf(sb) if hf else 0.0)
        A0, B0 = P3(a, sd * d0, h0), P3(b, sd * d0, h0)
        A1, B1 = P3(a, sd * d1, h1 + ea), P3(b, sd * d1, h1 + eb)
        la, lb = math.hypot(d1 - d0, h1 + ea - h0), math.hypot(d1 - d0, h1 + eb - h0)
        A.quad(key, A0, B0, B1, A1, [(sa / uvt[0], v0), (sb / uvt[0], v0), (sb / uvt[0], v0 + lb / uvt[1]), (sa / uvt[0], v0 + la / uvt[1])],
               hint=(a['nx'] * sd, 0, a['nz'] * sd) if hint_out else (-a['nx'] * sd, 0, -a['nz'] * sd))


def cap(sd, s0, s1, d, h, w=0.12, t=0.08):
    """box-channel cap rail along the parapet (top + both sides)"""
    ribbon('corten', sd, s0, s1, d - w / 2, h + t, d + w / 2, h + t, uvt=(2.5, 2.5))
    ribbon('corten', sd, s0, s1, d + w / 2, h, d + w / 2, h + t, uvt=(2.5, 2.5))
    ribbon('corten', sd, s0, s1, d - w / 2, h, d - w / 2, h + t, uvt=(2.5, 2.5), hint_out=False)
    ribbon('corten', sd, s0, s1, d - w / 2, h, d + w / 2, h, uvt=(2.5, 2.5))


def tri_fin(sd, s, h_top, base=0.22, depth=0.34, pair=0.16):
    """triangular stiffener plates on the OUTER face (exp15): wide at the base, tapering up to the leaning plate top; in pairs"""
    top_out = (h_top - 1.28) * LEAN
    prof = [(0.0, base), (depth, base), (top_out + 0.05, h_top), (top_out, h_top), (0.0, 1.28)]
    for ds in (-pair / 2, pair / 2):
        q = qAt(s + ds)
        pts = [P3(q, sd * (SCREEN_D + o), hh) for o, hh in prof]
        A.poly('corten', pts, [(o / 1.0, hh / 2.5) for o, hh in prof], hint=(q['tx'], 0, q['tz']), both=True)


def plate_h(s):
    return 0.80 + 0.08 * math.sin(s * 0.27 + 0.7) + 0.05 * math.sin(s * 0.71)


for sd in (-1, 1):
    # --- 'span': laser-cut screen band (0.22-1.22) + cap + leaning solid upper plates + outer triangular fins
    for s0, s1 in run_ranges(sd, 'span'):
        s0 = max(0.0, s0 - 0.15); s1 = min(S, s1 + 0.15)
        a0 = max(s0, STAIR_SCREEN_S) if s0 < STAIR_SCREEN_S else s0
        if a0 < s1:
            ribbon('perf', sd, a0, s1, SCREEN_D, 0.22, SCREEN_D, 1.22, uvt=(1.6, 1.0))
        cap(sd, s0, s1, SCREEN_D, 1.22, w=0.14, t=0.06)
        # LED strip under the cap, inner side (exp09/exp11 night)
        ribbon('lamp', sd, s0, s1, SCREEN_D - 0.08, 1.17, SCREEN_D - 0.08, 1.21, hint_out=False)
        # solid upper plates, leaning out 12 deg, slightly staggered (vertical seams every 1.6 m)
        ss = srange(s0, s1, 1.6)
        for k, (pa, pb) in enumerate(zip(ss[:-1], ss[1:])):
            o = 0.03 if k % 2 else 0.0
            ribbon('fin', sd, pa - 0.03, pb + 0.03, SCREEN_D + o, 1.28, SCREEN_D + o + LEAN * 1.0, 1.28 + 1.0, step=0.8, uvt=(1.6, 1.1),
                   hf=lambda s: plate_h(s) - 1.0)
            # top lip
            ribbon('corten', sd, pa - 0.03, pb + 0.03, SCREEN_D + o + LEAN * 1.0 - 0.03, 2.28, SCREEN_D + o + LEAN * 1.0 + 0.03, 2.28, step=0.8,
                   uvt=(2.5, 2.5), hf=lambda s: plate_h(s) - 1.0)
        for s in srange(s0 + 0.8, s1 - 0.8, 1.6):
            tri_fin(sd, s, 1.28 + plate_h(s))
    # --- 'blade' (east side over the NEC tracks): dense canted blades + clear polycarbonate + screen base band
    for s0, s1 in run_ranges(sd, 'blade'):
        ribbon('perf', sd, s0, s1, HW - 0.1, 0.22, HW - 0.1, 1.0, uvt=(1.6, 1.0))
        ribbon('poly', sd, s0, s1, HW - 0.1, 1.0, HW - 0.1, 2.85)
        cap(sd, s0, s1, HW - 0.08, 2.85, w=0.1, t=0.08)
        ribbon('lamp', sd, s0, s1, HW - 0.2, 0.96, HW - 0.2, 1.0, hint_out=False)
        s = s0 + 0.3
        while s < s1 - 0.3:
            q = qAt(s); ang = math.atan2(q['tz'], q['tx']) - 0.45 * sd
            h = 2.75 + math.sin(s * 0.21) * 0.12
            x, z = off(q, sd * (HW - 0.45))
            ux, uz = math.cos(ang) * 0.575, math.sin(ang) * 0.575
            lean = 0.1
            pts = [(x - ux, q['y'] + 0.2, z - uz), (x + ux, q['y'] + 0.2, z + uz),
                   (x + ux + q['nx'] * sd * lean * h, q['y'] + 0.2 + h, z + uz + q['nz'] * sd * lean * h),
                   (x - ux + q['nx'] * sd * lean * h, q['y'] + 0.2 + h, z - uz + q['nz'] * sd * lean * h)]
            A.poly('fin', pts, [(0, 0), (1, 0), (1, 1), (0, 1)], hint=(-math.sin(ang), 0, math.cos(ang)), both=True)
            s += 0.62
    # --- 'low': canted solid plates (1.25 m) along the cut / landing / walkway
    for s0, s1 in run_ranges(sd, 'low'):
        ss = srange(s0, s1, 1.5)
        for k, (pa, pb) in enumerate(zip(ss[:-1], ss[1:])):
            o = 0.03 if k % 2 else 0.0
            ribbon('fin', sd, pa - 0.03, pb + 0.03, HW - 0.3 + o, 0.2, HW - 0.3 + o + LEAN * 1.22, 1.42, step=0.75, uvt=(1.5, 1.25),
                   hf=lambda s: 0.1 * math.sin(s * 0.45))
            ribbon('corten', sd, pa - 0.03, pb + 0.03, HW - 0.3 + o + LEAN * 1.22 - 0.03, 1.42, HW - 0.3 + o + LEAN * 1.22 + 0.03, 1.42, step=0.75,
                   uvt=(2.5, 2.5), hf=lambda s: 0.1 * math.sin(s * 0.45))

# parapet colliders (6 m chunks) + deck walkables (chains)
for sd in (-1, 1):
    run = []

    def flush_run():
        if len(run) > 1:
            for k in range(0, len(run) - 1, 5):
                seg = run[k:k + 6]
                ys = [q['y'] for q in seg]
                tall = any(q['s'] <= S_TALL1 for q in seg)
                OUT_COLL['lines'].append([[list(map(lambda v: round(v, 3), off(q, sd * (HW - 0.15)))) for q in seg],
                                          round(max(0.0, min(ys) - GIRDER), 2), round(max(ys) + (2.5 if tall else 1.4), 2)])
        run.clear()
    for q in Q:
        if ptype(sd, q['s']) is None:
            flush_run(); continue
        run.append(q)
    flush_run()
for k in range(0, N - 1, 5):
    seg = Q[k:k + 6]
    poly = [off(q, -HW) for q in seg] + [off(q, HW) for q in reversed(seg)]
    OUT_COLL['walkChain'].append({'poly': [[round(x, 3), round(z, 3)] for x, z in poly], 'pts': [[round(q['x'], 3), round(q['z'], 3), round(q['y'], 3)] for q in seg]})

# ---- piers: board-formed concrete, tapered (exp15) under the north part; slim blades under the walkway along the cut
def pier(s, wide=4.4, thick=1.3, flare=2.2):
    q = qAt(s); h = q['y'] - GIRDER
    if h < 0.9:
        return
    ang = math.atan2(q['tz'], q['tx'])
    ux, uz = math.cos(ang), math.sin(ang); nx, nz = -uz, ux
    # shaft: thick x (wide-flare) at the base, flaring on one side to `wide` under the deck (exp15: sloped left edge)
    w0, w1 = wide - flare, wide
    yb, yt = 0.0, h
    bot = [(-thick / 2, -w0 / 2), (thick / 2, -w0 / 2), (thick / 2, w0 / 2), (-thick / 2, w0 / 2)]
    top = [(-thick / 2, -w1 / 2), (thick / 2, -w1 / 2), (thick / 2, w0 / 2 + 0.2), (-thick / 2, w0 / 2 + 0.2)]
    c = [(q['x'] + ux * a + nx * b, yb, q['z'] + uz * a + nz * b) for a, b in bot] + [(q['x'] + ux * a + nx * b, yt, q['z'] + uz * a + nz * b) for a, b in top]
    A.hexa('concrete', c, tile=(2.0, 2.0))
    # hammerhead cap under the girder, full deck width, chamfered underside (exp15)
    hw = PL.W / 2 - 0.1 if hasattr(PL, 'W') else 2.4
    cap = [(-thick / 2 - 0.15, -hw), (thick / 2 + 0.15, -hw), (thick / 2 + 0.15, hw), (-thick / 2 - 0.15, hw)]
    cb_ = [(q['x'] + ux * a + nx * b * 0.82, h - 0.75, q['z'] + uz * a + nz * b * 0.82) for a, b in cap]
    ct_ = [(q['x'] + ux * a + nx * b, h, q['z'] + uz * a + nz * b) for a, b in cap]
    A.hexa('concrete', cb_ + ct_, tile=(2.0, 2.0))
    OUT_COLL['polys'].append([[[round(p[0], 3), round(p[2], 3)] for p in c[:4]], 0, round(h, 2)])


for s in (21.0, 46.5):
    pier(s)
for s in srange(sCut + 4.0, S - 4, 11.0):
    q = qAt(s)
    if q['y'] - GIRDER > 0.9:
        ang = math.atan2(q['tz'], q['tx'])
        A.obox('corten', q['x'], q['z'], 0, q['y'] - GIRDER, 0.6, 3.0, ang, tile=(2.5, 2.5))
        OUT_COLL['polys'].append([[[round(v, 3) for v in p] for p in [(q['x'] - 0.3, q['z'] - 0.3), (q['x'] + 0.3, q['z'] - 0.3), (q['x'] + 0.3, q['z'] + 0.3), (q['x'] - 0.3, q['z'] + 0.3)]], 0, round(q['y'] - GIRDER, 2)])

# ------------------------------------------------------------------ north grand stair to the Snell Library courtyard (exp10)
FOOT, TOP = PL.STAIR_FOOT, (Q[0]['x'], Q[0]['z'])
dx, dz = TOP[0] - FOOT[0], TOP[1] - FOOT[1]; Ls = math.hypot(dx, dz); ux, uz = dx / Ls, dz / Ls; nx, nz = -uz, ux
NR, NF, LL = 22, 11, 1.6
rise = PL.Y_NORTH / NR; tread = (Ls - LL) / NR; SW = 6.2; CW = 0.4; ang = math.atan2(uz, ux)


def along(k):
    return k * tread if k < NF else LL + k * tread


for k in range(NR):
    c0 = along(k)
    cx, cz = FOOT[0] + ux * (c0 + tread / 2), FOOT[1] + uz * (c0 + tread / 2)
    A.obox('concrete', cx, cz, 0, (k + 1) * rise, tread + 0.02, SW, ang, tile=(1.5, 1.5), skip=('bottom',))
    # light nosing strip
    nx0, nz0 = FOOT[0] + ux * (c0 + 0.03), FOOT[1] + uz * (c0 + 0.03)
lc = NF * tread + LL / 2
A.obox('concrete', FOOT[0] + ux * lc, FOOT[1] + uz * lc, 0, NF * rise, LL + 0.02, SW, ang, tile=(1.5, 1.5), skip=('bottom',))


def pitch(t):
    if t < NF * tread:
        return t / (NF * tread) * NF * rise
    if t < NF * tread + LL:
        return NF * rise
    return NF * rise + (t - NF * tread - LL) / (NF * tread) * NF * rise


for sd in (-1, 1):
    oc = sd * (SW / 2 + CW / 2)
    ts = srange(0, Ls, 0.4)
    for ta, tb in zip(ts[:-1], ts[1:]):
        ya, yb = max(rise, pitch(ta)) + 0.2, max(rise, pitch(tb)) + 0.2
        for side in (-1, 1):
            o = oc + side * CW / 2
            pa = (FOOT[0] + ux * ta + nx * o, FOOT[1] + uz * ta + nz * o); pb = (FOOT[0] + ux * tb + nx * o, FOOT[1] + uz * tb + nz * o)
            A.quad('concrete', (pa[0], 0, pa[1]), (pb[0], 0, pb[1]), (pb[0], yb, pb[1]), (pa[0], ya, pa[1]),
                   [(ta / 2, 0), (tb / 2, 0), (tb / 2, yb / 2), (ta / 2, ya / 2)], hint=(nx * side, 0, nz * side))
        pa0 = (FOOT[0] + ux * ta + nx * (oc - CW / 2), FOOT[1] + uz * ta + nz * (oc - CW / 2)); pa1 = (FOOT[0] + ux * ta + nx * (oc + CW / 2), FOOT[1] + uz * ta + nz * (oc + CW / 2))
        pb0 = (FOOT[0] + ux * tb + nx * (oc - CW / 2), FOOT[1] + uz * tb + nz * (oc - CW / 2)); pb1 = (FOOT[0] + ux * tb + nx * (oc + CW / 2), FOOT[1] + uz * tb + nz * (oc + CW / 2))
        A.quad('concrete', (pa0[0], ya, pa0[1]), (pb0[0], yb, pb0[1]), (pb1[0], yb, pb1[1]), (pa1[0], ya, pa1[1]), hint=(0, 1, 0))
    a = (FOOT[0] + nx * oc, FOOT[1] + nz * oc)
    A.obox('concrete', a[0], a[1], 0, rise + 0.2, 0.04, CW, ang)
    OUT_COLL['lines'].append([[[round(FOOT[0] + nx * sd * SW / 2, 3), round(FOOT[1] + nz * sd * SW / 2, 3)], [round(TOP[0] + nx * sd * SW / 2, 3), round(TOP[1] + nz * sd * SW / 2, 3)]], 0, round(PL.Y_NORTH + 1.3, 2)])
    # east side (Snell Library side): stainless posts + woven mesh infill (exp10 left); west side: accepted screen object
    if nx * sd < 0:
        for ta, tb in zip(srange(0.2, Ls - 0.1, 1.5)[:-1], srange(0.2, Ls - 0.1, 1.5)[1:]):
            o = sd * (SW / 2 + 0.05)
            pa = (FOOT[0] + ux * ta + nx * o, FOOT[1] + uz * ta + nz * o); pb = (FOOT[0] + ux * tb + nx * o, FOOT[1] + uz * tb + nz * o)
            ya, yb = pitch(ta) + 0.25, pitch(tb) + 0.25
            A.bar('steel', (pa[0], ya - 0.05, pa[1]), (pa[0], ya + 0.85, pa[1]), 0.05)
            A.quad('mesh', (pa[0], ya, pa[1]), (pb[0], yb, pb[1]), (pb[0], yb + 0.8, pb[1]), (pa[0], ya + 0.8, pa[1]),
                   [(0, 0), (1.5 / 0.25, 0), (1.5 / 0.25, 0.8 / 0.25), (0, 0.8 / 0.25)], hint=(nx * sd, 0, nz * sd), both=False)
# stainless handrails: both sides (0.9 m above the pitch line) + centre rail on posts
for o in (-(SW / 2 - 0.08), 0.0, SW / 2 - 0.08):
    def P0(t):
        return (FOOT[0] + ux * t + nx * o, pitch(max(0, t)) + 0.9, FOOT[1] + uz * t + nz * o)
    tsr = [-0.3, NF * tread, NF * tread + LL, Ls]
    for k in range(len(tsr) - 1):
        a3, b3 = list(P0(max(0, tsr[k]))), P0(tsr[k + 1])
        if tsr[k] < 0:
            a3 = [a3[0] + ux * tsr[k], 0.9, a3[2] + uz * tsr[k]]
        A.bar('steel', tuple(a3), b3, 0.05)
    if o == 0.0:
        t = 0.2
        while t <= Ls:
            p = P0(t); A.bar('steel', (p[0], pitch(t), p[2]), p, 0.045); t += 1.5
OUT_COLL['walkStair'].append({'poly': [[round(FOOT[0] + nx * SW / 2, 3), round(FOOT[1] + nz * SW / 2, 3)], [round(TOP[0] + nx * SW / 2, 3), round(TOP[1] + nz * SW / 2, 3)],
                                        [round(TOP[0] - nx * SW / 2, 3), round(TOP[1] - nz * SW / 2, 3)], [round(FOOT[0] - nx * SW / 2, 3), round(FOOT[1] - nz * SW / 2, 3)]],
                              'o': [FOOT[0], FOOT[1]], 'u': [ux, uz], 'flights': [[0, NF * tread, 0, NF * rise, NF], [NF * tread + LL, Ls, NF * rise, PL.Y_NORTH, NR - NF]]})

# ------------------------------------------------------------------ Snell side: bike + motorbike parking under the deck, bollards (exp15)
def bike(x, z, ang, col, y0=0.0):
    ux_, uz_ = math.cos(ang), math.sin(ang)
    def p(a, h):
        return (x + ux_ * a, y0 + h, z + uz_ * a)
    r = 0.34
    for wc in (-0.52, 0.52):          # wheels: 8-gon rims
        for k in range(8):
            t0, t1 = 2 * math.pi * k / 8, 2 * math.pi * (k + 1) / 8
            A.bar('props', p(wc + r * math.cos(t0), r + r * math.sin(t0)), p(wc + r * math.cos(t1), r + r * math.sin(t1)), 0.045, col=C['rubber'])
    A.bar('props', p(-0.52, r), p(-0.05, 0.38), 0.035, col=col)        # chain stay
    A.bar('props', p(-0.05, 0.38), p(-0.15, 0.85), 0.04, col=col)      # seat tube
    A.bar('props', p(-0.15, 0.85), p(0.42, 0.88), 0.04, col=col)       # top tube
    A.bar('props', p(-0.05, 0.38), p(0.42, 0.85), 0.045, col=col)      # down tube
    A.bar('props', p(0.42, 0.88), p(0.52, r), 0.035, col=col)          # fork
    A.bar('props', p(-0.52, r), p(-0.15, 0.85), 0.03, col=col)         # seat stay
    A.bar('props', p(-0.2, 0.95), p(-0.05, 0.95), 0.08, 0.05, col=C['seat'])
    hx, hz = -uz_ * 0.28, ux_ * 0.28
    hb = p(0.4, 1.0)
    A.bar('props', (hb[0] - hx, hb[1], hb[2] - hz), (hb[0] + hx, hb[1], hb[2] + hz), 0.03, col=C['black'])
    A.bar('props', p(0.42, 0.88), hb, 0.035, col=col)


def motorbike(x, z, ang, col):
    ux_, uz_ = math.cos(ang), math.sin(ang)
    A.obox('props', x, z, 0.3, 0.75, 1.3, 0.35, ang, col=col)
    A.obox('props', x - ux_ * 0.25, z - uz_ * 0.25, 0.75, 0.88, 0.7, 0.3, ang, col=C['seat'])
    A.obox('props', x + ux_ * 0.55, z + uz_ * 0.55, 0.7, 1.05, 0.25, 0.55, ang, col=C['black'])
    for wc in (-0.68, 0.68):
        cx_, cz_ = x + ux_ * wc, z + uz_ * wc
        for k in range(8):
            t0, t1 = 2 * math.pi * k / 8, 2 * math.pi * (k + 1) / 8
            A.bar('props', (cx_ + ux_ * 0.3 * math.cos(t0), 0.3 + 0.3 * math.sin(t0), cz_ + uz_ * 0.3 * math.cos(t0)),
                  (cx_ + ux_ * 0.3 * math.cos(t1), 0.3 + 0.3 * math.sin(t1), cz_ + uz_ * 0.3 * math.cos(t1)), 0.11, col=C['rubber'])


BIKES = []
bike_cols = [C['bikeA'], C['bikeB'], C['bikeC'], C['bikeD'], C['bikeA'], C['blue'], C['black']]
for s in srange(22.5, 38.0, 0.95):
    q = qAt(s)
    rx, rz = off(q, -0.6 * OUT)                     # rack line under the deck, west half
    ang = math.atan2(q['nz'], q['nx'])              # racks perpendicular to the deck axis
    tx_, tz_ = q['tx'], q['tz']
    # inverted-U rack (galvanised)
    ux_, uz_ = math.cos(ang), math.sin(ang)
    for e in (-0.4, 0.4):
        A.bar('props', (rx + ux_ * e, 0, rz + uz_ * e), (rx + ux_ * e, 0.8, rz + uz_ * e), 0.05, col=C['galv'])
    A.bar('props', (rx - ux_ * 0.42, 0.8, rz - uz_ * 0.42), (rx + ux_ * 0.42, 0.8, rz + uz_ * 0.42), 0.05, col=C['galv'])
    OUT_COLL['circles'].append([[round(rx, 3), round(rz, 3)], 0.5, 0, 1.0])
    for side in (-1, 1):
        if R.random() < 0.82:
            bx, bz = rx + tx_ * side * 0.25 + ux_ * R.uniform(-0.1, 0.1), rz + tz_ * side * 0.25 + uz_ * R.uniform(-0.1, 0.1)
            bike(bx, bz, ang + R.uniform(-0.08, 0.08) + (math.pi if R.random() < 0.5 else 0), R.choice(bike_cols))
for k, s in enumerate((40.2, 41.6, 43.0)):
    q = qAt(s); mx, mz = off(q, -0.9 * OUT)
    motorbike(mx, mz, math.atan2(q['nz'], q['nx']) + 0.15, [C['red'], C['black'], C['bikeB']][k])
    OUT_COLL['circles'].append([[round(mx, 3), round(mz, 3)], 0.7, 0, 1.2])
# bollards along the edge of the brick bike area (exp15)
for s in srange(20.0, 44.0, 1.6):
    q = qAt(s); bx, bz = off(q, -3.6 * OUT)
    A.cyl('props', bx, bz, 0, 0.95, 0.09, seg=8, col=C['galv'])
    OUT_COLL['circles'].append([[round(bx, 3), round(bz, 3)], 0.12, 0, 1.0])

# ------------------------------------------------------------------ Columbus side landscape
def lin(pl):
    cum = [0.0]
    for i in range(1, len(pl)):
        cum.append(cum[-1] + math.hypot(pl[i][0] - pl[i - 1][0], pl[i][1] - pl[i - 1][1]))
    return cum


def pl_at(pl, cum, t):
    t = max(0, min(cum[-1], t))
    for i in range(len(pl) - 1):
        if cum[i + 1] >= t:
            u = (t - cum[i]) / ((cum[i + 1] - cum[i]) or 1)
            dx_, dz_ = pl[i + 1][0] - pl[i][0], pl[i + 1][1] - pl[i][1]; l = math.hypot(dx_, dz_) or 1
            return (pl[i][0] + dx_ * u, pl[i][1] + dz_ * u, dx_ / l, dz_ / l)
    dx_, dz_ = pl[-1][0] - pl[-2][0], pl[-1][1] - pl[-2][1]; l = math.hypot(dx_, dz_) or 1
    return (pl[-1][0], pl[-1][1], dx_ / l, dz_ / l)


def proj(pl, cum, x, z):
    best = (1e9, 0, 0)
    for i in range(len(pl) - 1):
        d, u = seg_dist(x, z, pl[i], pl[i + 1])
        if d < best[0]:
            a, b = pl[i], pl[i + 1]
            side = (b[0] - a[0]) * (z - a[1]) - (b[1] - a[1]) * (x - a[0])
            best = (d, cum[i] + u * (cum[i + 1] - cum[i]), 1 if side > 0 else -1)
    return best   # dist, t, side (+1 = right of travel)


def smooth(pl, it=3):
    return PL.chaikin([tuple(p) for p in pl], it)


# ---- landing plaza (upper level): follows the walkway height (nearest deck sample) along the open outer side
OPEN_Q = [q for q in Q if S_OPEN0 - 1 <= q['s'] <= S_OPEN1 + 1]
ISEC_DOOR = (149.0, 231.0)   # ISEC west entrance (isec.js, ground floor y = 0): the plaza ramps down to it


def hDeck(x, z):
    best, y = 1e9, 0
    for q in OPEN_Q:
        d = (q['x'] - x) ** 2 + (q['z'] - z) ** 2
        if d < best:
            best, y = d, q['y']
    dd = math.hypot(x - ISEC_DOOR[0], z - ISEC_DOOR[1])
    return min(y, max(0.0, dd - 1.2) * 0.24)


edge = [off(q, OUT * HW) for q in Q if S_OPEN0 <= q['s'] <= S_OPEN1]
UP = edge + [(146.6, 227.8), (148.9, 233.2), (152.2, 238.6), (154.0, 243.4), (151.0, 248.6), (145.5, 252.0), (140.0, 253.6),
             (135.5, 254.6), (131.6, 257.2), (127.6, 256.0), (122.0, 253.6)]
UP = [tuple(p) for p in UP]
NODE = (130.8, 255.3)
Y_NODE = round(hDeck(*NODE), 2)

# ---- R1: the long ramp along EXP down to Columbus Ave (OSM footway), 4 m, flat for 9 m then ~3.6 %
R1 = PL.osm_line((130.8, 255.3), (175.3, 317.5))
R1 = smooth(R1, 2)
R1c = lin(R1); R1L = R1c[-1]
R1W = 4.0; R1_FLAT = 9.0; R1_Y1 = 0.04


def r1y(t):
    return Y_NODE if t <= R1_FLAT else Y_NODE + (R1_Y1 - Y_NODE) * (t - R1_FLAT) / (R1L - R1_FLAT)


# ---- S1: wide concrete stair down to the ISEC plaza (OSM steps 135.9,254.3 -> 158.1,260.1), exp06
S1a, S1b = (135.9, 254.3), (158.1, 260.1)
S1L = math.hypot(S1b[0] - S1a[0], S1b[1] - S1a[1]); S1u = ((S1b[0] - S1a[0]) / S1L, (S1b[1] - S1a[1]) / S1L)
S1W = 5.2; S1_T0 = 5.6; S1_TREAD = 0.4; S1_LAND = 2.4
S1_Y0 = round(hDeck(S1a[0] + S1u[0] * S1_T0, S1a[1] + S1u[1] * S1_T0), 2)
S1_N = max(4, round(S1_Y0 / 0.165)); S1_RISE = S1_Y0 / S1_N; S1_N1 = (S1_N + 1) // 2
S1_FL = [(S1_T0, S1_T0 + S1_N1 * S1_TREAD, S1_Y0, S1_Y0 - S1_N1 * S1_RISE, S1_N1),
         (S1_T0 + S1_N1 * S1_TREAD + S1_LAND, S1_T0 + S1_N1 * S1_TREAD + S1_LAND + (S1_N - S1_N1) * S1_TREAD, S1_Y0 - S1_N1 * S1_RISE, 0.0, S1_N - S1_N1)]
S1_FOOT = S1_FL[1][1]


def s1y(t):
    if t <= S1_FL[0][0]:
        return S1_Y0
    for (t0, t1, y0, y1, n) in S1_FL:
        if t0 <= t <= t1:
            k = min(n, int((t - t0) / ((t1 - t0) / n)) + 1)
            return y0 - k * (y0 - y1) / n
    if t < S1_FL[1][0]:
        return S1_FL[0][3]
    return 0.0


def s1y_smooth(t):
    if t <= S1_FL[0][0]:
        return S1_Y0
    for (t0, t1, y0, y1, n) in S1_FL:
        if t0 <= t <= t1:
            return y0 + (y1 - y0) * (t - t0) / (t1 - t0)
    if t < S1_FL[1][0]:
        return S1_FL[0][3]
    return 0.0


# ---- S2: stair from the ramp's south edge down to EXP's NE door (OSM footway 130.8,255.3 -> 138.7,268.8; door 141.5,271.5)
x9, z9, tx9, tz9 = pl_at(R1, R1c, 8.0)
# right-hand normal of travel = (-tz, tx); EXP lies on the right (south-west) of R1
rnx, rnz = -tz9, tx9
S2a = (x9 + rnx * (R1W / 2), z9 + rnz * (R1W / 2))
DOOR = (141.5, 271.5)
S2L0 = math.hypot(DOOR[0] - S2a[0], DOOR[1] - S2a[1]); S2u = ((DOOR[0] - S2a[0]) / S2L0, (DOOR[1] - S2a[1]) / S2L0)
S2W = 3.6; S2_TREAD = 0.38
S2_Y0 = r1y(8.0); S2_N = max(4, round(S2_Y0 / 0.165)); S2_RISE = S2_Y0 / S2_N; S2_RUN = S2_N * S2_TREAD


def s2y(t):
    if t <= 0:
        return S2_Y0
    if t >= S2_RUN:
        return 0.0
    k = min(S2_N, int(t / S2_TREAD) + 1)
    return S2_Y0 - k * S2_RISE


# ---- feature positions on the landing plaza
SAND_C, SAND_R, SAND_ANG = (141.2, 240.2), (4.6, 3.1), math.atan2(-8.6, 5.0)
PLANTERS_UP = [((134.6, 248.4), 2.7), ((147.6, 245.6), 2.1)]
BENCHES_UP = [((129.0, 250.6), 0.75), ((146.6, 236.0), 2.15), ((138.6, 249.9), 0.2)]

# ---- heightfield (landing plaza + mound + ramp + stairs) on a 0.5 m grid
GX0, GZ0, GX1, GZ1, GD = 112.0, 214.0, 182.0, 322.0, 0.5
NXg, NZg = int((GX1 - GX0) / GD) + 1, int((GZ1 - GZ0) / GD) + 1
EXP_POLY = PL.EXP_F; ISEC_POLY = PL.ISEC_F
DECK_POLY = [off(q, -HW - 0.05) for q in Q if q['s'] > 70] + [off(q, HW + 0.05) for q in reversed(Q) if q['s'] > 70]
FALL = 0.36            # mound slope (rise per metre) away from the plaza edge
EMB = 0.5              # ramp embankment slope on its north-east side


def H(x, z):
    if pip(x, z, EXP_POLY) or pip(x, z, ISEC_POLY):
        return 0.0
    h = 0.0
    inUP = pip(x, z, UP)
    if inUP:
        h = hDeck(x, z)
    else:
        d = poly_dist(x, z, UP)
        if d < 9:
            h = max(h, hDeck(x, z) - d * FALL)
    # ramp R1: surface inside; embankment on its NE (left) side; vertical wall on the EXP side
    d, t, side = proj(R1, R1c, x, z)
    if 0 <= t <= R1L:
        if d <= R1W / 2:
            return r1y(t)
        if side < 0:
            h = max(h, r1y(t) - (d - R1W / 2) * EMB)
    # stairs: inside their corridors the surface is the stair (smoothed for walking)
    rx, rz = x - S1a[0], z - S1a[1]
    ta, tn = rx * S1u[0] + rz * S1u[1], -rx * S1u[1] + rz * S1u[0]
    if -0.3 <= ta <= S1_FOOT + 0.3 and abs(tn) <= S1W / 2 + 0.35:
        return s1y_smooth(ta)
    rx, rz = x - S2a[0], z - S2a[1]
    ta, tn = rx * S2u[0] + rz * S2u[1], -rx * S2u[1] + rz * S2u[0]
    if -0.2 <= ta <= S2_RUN + 0.3 and abs(tn) <= S2W / 2 + 0.3:
        return S2_Y0 - min(1, max(0, ta / S2_RUN)) * S2_Y0
    if pip(x, z, DECK_POLY) and not inUP:
        return hDeck(x, z) if poly_dist(x, z, UP) < 1.0 else 0.0
    return max(0.0, h)


GRID = [[H(GX0 + i * GD, GZ0 + j * GD) for i in range(NXg)] for j in range(NZg)]


def Hg(x, z):
    fi, fj = (x - GX0) / GD, (z - GZ0) / GD
    i, j = int(math.floor(fi)), int(math.floor(fj))
    if i < 0 or j < 0 or i >= NXg - 1 or j >= NZg - 1:
        return 0.0
    u, v = fi - i, fj - j
    return (GRID[j][i] * (1 - u) * (1 - v) + GRID[j][i + 1] * u * (1 - v) + GRID[j + 1][i] * (1 - u) * v + GRID[j + 1][i + 1] * u * v)


# ---- terrain mesh: mound soil / mulch (vertex colours) where H > 4 cm, excluding the deck, ramp, stairs, plaza paving
def in_r1(x, z, pad=0.0):
    d, t, side = proj(R1, R1c, x, z)
    return 0 <= t <= R1L and d <= R1W / 2 + pad


def in_s1(x, z, pad=0.0):
    rx, rz = x - S1a[0], z - S1a[1]
    ta, tn = rx * S1u[0] + rz * S1u[1], -rx * S1u[1] + rz * S1u[0]
    return -0.3 <= ta <= S1_FOOT + 6 and abs(tn) <= S1W / 2 + pad


def in_s2(x, z, pad=0.0):
    rx, rz = x - S2a[0], z - S2a[1]
    ta, tn = rx * S2u[0] + rz * S2u[1], -rx * S2u[1] + rz * S2u[0]
    return -0.1 <= ta <= S2_RUN + 4 and abs(tn) <= S2W / 2 + pad


for j in range(NZg - 1):
    for i in range(NXg - 1):
        xs = [GX0 + i * GD, GX0 + (i + 1) * GD]; zs = [GZ0 + j * GD, GZ0 + (j + 1) * GD]
        hs = [GRID[j][i], GRID[j][i + 1], GRID[j + 1][i + 1], GRID[j + 1][i]]
        if max(hs) < 0.06:
            continue
        cx, cz = (xs[0] + xs[1]) / 2, (zs[0] + zs[1]) / 2
        if pip(cx, cz, UP) or in_r1(cx, cz) or in_s1(cx, cz) or in_s2(cx, cz) or pip(cx, cz, DECK_POLY) or pip(cx, cz, EXP_POLY) or pip(cx, cz, ISEC_POLY):
            continue
        pts = [(xs[0], hs[0] - 0.02, zs[0]), (xs[1], hs[1] - 0.02, zs[0]), (xs[1], hs[2] - 0.02, zs[1]), (xs[0], hs[3] - 0.02, zs[1])]
        n = 0.5 + 0.25 * math.sin(cx * 0.53 + cz * 0.21) + 0.25 * math.sin(cz * 0.71 - cx * 0.37)
        ca, cb = (C['mulch'], C['soil']) if n < 0.7 else (C['soil'], C['grass'])
        f = min(1.0, max(0.0, (n - 0.35) / 0.35)) if n < 0.7 else min(1.0, (n - 0.7) / 0.3)
        col = tuple(ca[k] + (cb[k] - ca[k]) * f for k in range(len(ca)))
        A.poly('land', pts, col=col, hint=(0, 1, 0))

# ---- landing plaza paving (concrete + a lighter band ring), follows hDeck
def fan_poly(key, poly, yf, tile=(3, 3), col=(1, 1, 1, 1), step=1.0):
    """triangulated flat-ish surface over a (convex-ish) polygon via a grid clip; y = yf(x,z)"""
    xs = [p[0] for p in poly]; zs = [p[1] for p in poly]
    x0, x1, z0, z1 = min(xs), max(xs), min(zs), max(zs)
    nx_, nz_ = int((x1 - x0) / step) + 1, int((z1 - z0) / step) + 1
    for j in range(nz_):
        for i in range(nx_):
            cx0, cz0 = x0 + i * step, z0 + j * step
            cell = [(cx0, cz0), (cx0 + step, cz0), (cx0 + step, cz0 + step), (cx0, cz0 + step)]
            ins = [pip(x, z, poly) for x, z in cell]
            if not any(ins):
                if not pip(cx0 + step / 2, cz0 + step / 2, poly):
                    continue
            if all(ins):
                pts = cell
            else:
                pts = clip(cell, poly)
                if len(pts) < 3:
                    continue
            A.poly(key, [(x, yf(x, z), z) for x, z in pts], [(x / tile[0], z / tile[1]) for x, z in pts], col, hint=(0, 1, 0))


def clip(subject, poly):
    """Sutherland-Hodgman clip of a convex cell against a (possibly concave) polygon: approximate by sampling
    -> use the cell-polygon intersection via clipping the polygon by the cell instead (cell is convex)."""
    out = list(poly)
    cell = subject
    for i in range(len(cell)):
        a, b = cell[i], cell[(i + 1) % len(cell)]
        inp = out; out = []
        if not inp:
            break
        def inside(p):
            return (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) >= 0
        s = inp[-1]
        for e in inp:
            if inside(e):
                if not inside(s):
                    out.append(isect(s, e, a, b))
                out.append(e)
            elif inside(s):
                out.append(isect(s, e, a, b))
            s = e
    return out


def isect(p1, p2, a, b):
    x1, y1 = p1; x2, y2 = p2; x3, y3 = a; x4, y4 = b
    den = (x1 - x2) * (y3 - y4) - (y1 - y2) * (x3 - x4) or 1e-12
    t = ((x1 - x3) * (y3 - y4) - (y1 - y3) * (x3 - x4)) / den
    return (x1 + t * (x2 - x1), y1 + t * (y2 - y1))


def sand_in(x, z, pad=0.0):
    rx, rz = x - SAND_C[0], z - SAND_C[1]
    ca, sa = math.cos(SAND_ANG), math.sin(SAND_ANG)
    u, v = rx * ca + rz * sa, -rx * sa + rz * ca
    return (u / (SAND_R[0] + pad)) ** 2 + (v / (SAND_R[1] + pad)) ** 2 <= 1


fan_poly('concrete', UP, lambda x, z: hDeck(x, z) + 0.005, tile=(3, 3))
# edge kerb of the landing plaza (where the mound falls away)
for i in range(len(edge) - 1, len(UP)):
    a, b = UP[i % len(UP)], UP[(i + 1) % len(UP)]
    ya, yb = hDeck(*a), hDeck(*b)
    A.quad('concrete', (a[0], ya - 0.5, a[1]), (b[0], yb - 0.5, b[1]), (b[0], yb + 0.01, b[1]), (a[0], ya + 0.01, a[1]), hint=None, both=True)

# sand play area: recessed sand + Cor-Ten edge + abstract sculpture (exp09/exp01)
ca, sa = math.cos(SAND_ANG), math.sin(SAND_ANG)
ring_pts = []
for k in range(32):
    t = 2 * math.pi * k / 32
    u, v = SAND_R[0] * math.cos(t), SAND_R[1] * math.sin(t)
    ring_pts.append((SAND_C[0] + u * ca - v * sa, SAND_C[1] + u * sa + v * ca))
ys = hDeck(*SAND_C)
A.poly('land', [(x, hDeck(x, z) + 0.02, z) for x, z in ring_pts], col=C['sand'], hint=(0, 1, 0))
for k in range(32):
    a, b = ring_pts[k], ring_pts[(k + 1) % 32]
    ya, yb = hDeck(*a), hDeck(*b)
    A.quad('corten', (a[0], ya - 0.05, a[1]), (b[0], yb - 0.05, b[1]), (b[0], yb + 0.12, b[1]), (a[0], ya + 0.12, a[1]), both=True)
# sculpture: bronze "log" figure, 3 tilted blocks
for (du, dv, h0, h1, L_, w_, rot) in ((-0.6, 0.2, 0.0, 0.55, 1.6, 0.5, 0.3), (0.5, -0.1, 0.25, 0.95, 1.1, 0.42, -0.5), (0.9, 0.4, 0.0, 0.5, 0.7, 0.35, 1.2)):
    cx, cz = SAND_C[0] + du * ca - dv * sa, SAND_C[1] + du * sa + dv * ca
    A.obox('props', cx, cz, ys + h0, ys + h1, L_, w_, SAND_ANG + rot, col=C['bronze'])
OUT_COLL['circles'].append([[round(SAND_C[0], 3), round(SAND_C[1], 3)], 1.2, round(ys, 2), round(ys + 1.0, 2)])

# round Cor-Ten planters on the landing (conifers + boxwood, exp09)
def planter(cx, cz, r, y0, hgt=0.55, trees=(), shrubs=True):
    seg = max(16, int(r * 8))
    A.cyl('corten', cx, cz, y0 - 0.3, y0 + hgt, r, seg=seg, top=False, tile=(2.5, 2.5))
    A.cyl('corten', cx, cz, y0 + hgt - 0.35, y0 + hgt, r - 0.04, seg=seg, top=False, tile=(2.5, 2.5), inner=True)
    A.ring('corten', cx, cz, y0 + hgt, r - 0.04, r, seg=seg)
    A.poly('land', [(cx + (r - 0.04) * math.cos(2 * math.pi * k / seg), y0 + hgt - 0.08, cz + (r - 0.04) * math.sin(2 * math.pi * k / seg)) for k in range(seg)],
           col=C['mulch'], hint=(0, 1, 0))
    if shrubs:
        poly = [(cx + (r - 0.3) * math.cos(2 * math.pi * k / 16), cz + (r - 0.3) * math.sin(2 * math.pi * k / 16)) for k in range(16)]
        F = foliage.fill_bed(poly, y0 + hgt - 0.08, R, density=0.9, rmin=0.35, rmax=0.6, grass=0.1, light=0.15,
                             avoid=[(t[0], t[1], 0.9) for t in trees])
        for pts, uv in F:
            A.poly('foliage', pts, uv)
    OUT_COLL['circles'].append([[round(cx, 3), round(cz, 3)], round(r, 2), round(y0 - 0.3, 2), round(y0 + hgt, 2)])
    for t in trees:
        OUT_COLL['trees'].append({'x': round(t[0], 2), 'z': round(t[1], 2), 'y': round(y0 + hgt - 0.08, 2), 'a': t[2], 'h': t[3], 'd': t[4]})


for (c, r) in PLANTERS_UP:
    y0 = hDeck(*c)
    tr = [(c[0] - 0.6, c[1] + 0.3, 'spruce', 7.5, 3.2), (c[0] + 0.9, c[1] - 0.5, 'spruce', 5.5, 2.6)] if r > 2.5 else [(c[0], c[1], 'spruce', 6.0, 2.8)]
    planter(c[0], c[1], r, y0, trees=tr)

# benches on the landing plaza (wood slats on Cor-Ten blocks)
def bench(cx, cz, ang, y0, L_=2.2):
    ux_, uz_ = math.cos(ang), math.sin(ang)
    for e in (-L_ / 2 + 0.25, L_ / 2 - 0.25):
        A.obox('corten', cx + ux_ * e, cz + uz_ * e, y0, y0 + 0.42, 0.12, 0.5, ang)
    A.obox('props', cx, cz, y0 + 0.42, y0 + 0.47, L_, 0.55, ang, col=C['wood'])
    OUT_COLL['polys'].append([[[round(cx + ux_ * a - uz_ * b, 3), round(cz + uz_ * a + ux_ * b, 3)] for a, b in ((-L_ / 2, -0.28), (L_ / 2, -0.28), (L_ / 2, 0.28), (-L_ / 2, 0.28))], round(y0, 2), round(y0 + 0.47, 2)])


for (c, a) in BENCHES_UP:
    bench(c[0], c[1], a, hDeck(*c))

# ---- R1 surface, retaining wall (EXP side), mesh railings both sides
R1s = []
t = 0.0
while t <= R1L + 1e-6:
    R1s.append(t); t += 0.8
if R1s[-1] < R1L:
    R1s.append(R1L)
for ta, tb in zip(R1s[:-1], R1s[1:]):
    xa, za, txa, tza = pl_at(R1, R1c, ta); xb, zb, txb, tzb = pl_at(R1, R1c, tb)
    ya, yb = r1y(ta), r1y(tb)
    na, nb = (-tza, txa), (-tzb, txb)
    L1 = [(xa - na[0] * R1W / 2, za - na[1] * R1W / 2), (xb - nb[0] * R1W / 2, zb - nb[1] * R1W / 2)]
    R1_ = [(xa + na[0] * R1W / 2, za + na[1] * R1W / 2), (xb + nb[0] * R1W / 2, zb + nb[1] * R1W / 2)]
    A.poly('concrete', [(L1[0][0], ya, L1[0][1]), (L1[1][0], yb, L1[1][1]), (R1_[1][0], yb, R1_[1][1]), (R1_[0][0], ya, R1_[0][1])],
           [(0, ta / 3), (0, tb / 3), (R1W / 3, tb / 3), (R1W / 3, ta / 3)], hint=(0, 1, 0))
    # concrete curbs both sides (0.2 x 0.15 above the walk), outer faces down to grade on the EXP side
    for side, P_ in ((-1, L1), (1, R1_)):
        n_ = (na[0] * side, na[1] * side)
        o0 = [(P_[0][0], P_[0][1]), (P_[1][0], P_[1][1])]
        o1 = [(P_[0][0] + n_[0] * 0.22, P_[0][1] + n_[1] * 0.22), (P_[1][0] + n_[0] * 0.22, P_[1][1] + n_[1] * 0.22)]
        A.quad('concrete', (o0[0][0], ya, o0[0][1]), (o0[1][0], yb, o0[1][1]), (o0[1][0], yb + 0.15, o0[1][1]), (o0[0][0], ya + 0.15, o0[0][1]), hint=(-n_[0], 0, -n_[1]))
        A.quad('concrete', (o0[0][0], ya + 0.15, o0[0][1]), (o0[1][0], yb + 0.15, o0[1][1]), (o1[1][0], yb + 0.15, o1[1][1]), (o1[0][0], ya + 0.15, o1[0][1]), hint=(0, 1, 0))
        bot_a = 0.0 if side == 1 else max(0.0, Hg(o1[0][0] + n_[0] * 0.3, o1[0][1] + n_[1] * 0.3) - 0.1)
        bot_b = 0.0 if side == 1 else max(0.0, Hg(o1[1][0] + n_[0] * 0.3, o1[1][1] + n_[1] * 0.3) - 0.1)
        A.quad('concrete', (o1[0][0], bot_a, o1[0][1]), (o1[1][0], bot_b, o1[1][1]), (o1[1][0], yb + 0.15, o1[1][1]), (o1[0][0], ya + 0.15, o1[0][1]),
               [(ta / 2, bot_a / 2), (tb / 2, bot_b / 2), (tb / 2, (yb + 0.15) / 2), (ta / 2, (ya + 0.15) / 2)], hint=(n_[0], 0, n_[1]))
# railings: posts every 1.6 m, top rail 1.07, mesh infill; gaps: S2 branch on the EXP side, both ends
S2_GAP = (8.0 - S2W / 2 - 0.2, 8.0 + S2W / 2 + 0.2)
for side in (-1, 1):
    pts_run = []

    def flush_rail():
        if len(pts_run) > 1:
            ys_ = [p[1] for p in pts_run]
            for k in range(0, len(pts_run) - 1, 8):
                seg = pts_run[k:k + 9]
                OUT_COLL['lines'].append([[[round(p[0], 3), round(p[2], 3)] for p in seg], 0.0 if side == 1 else round(max(0, min(p[1] for p in seg) - 0.6), 2),
                                          round(max(p[1] for p in seg) + 1.1, 2)])
        pts_run.clear()
    t = 0.6
    prev = None
    while t <= R1L - 0.3:
        if side == 1 and S2_GAP[0] <= t <= S2_GAP[1]:
            flush_rail(); prev = None; t += 0.4; continue
        x_, z_, tx_, tz_ = pl_at(R1, R1c, t)
        p = (x_ + (-tz_) * side * (R1W / 2 + 0.1), r1y(t) + 0.15, z_ + tx_ * side * (R1W / 2 + 0.1))
        A.bar('steel', p, (p[0], p[1] + 0.95, p[2]), 0.05)
        if prev:
            A.bar('steel', (prev[0], prev[1] + 0.95, prev[2]), (p[0], p[1] + 0.95, p[2]), 0.055)
            A.quad('mesh', (prev[0], prev[1] + 0.08, prev[2]), (p[0], p[1] + 0.08, p[2]), (p[0], p[1] + 0.9, p[2]), (prev[0], prev[1] + 0.9, prev[2]),
                   [(0, 0), (1.6 / 0.25, 0), (1.6 / 0.25, 0.82 / 0.25), (0, 0.82 / 0.25)])
        pts_run.append(p); prev = p
        t += 1.6
    flush_rail()

# ---- S1 (exp06): concrete treads, cheek walls, stainless rails (both sides + centre), river-stone strips
def stair_geo(a0, u, W_, flights, ytop, tread, tag):
    ux_, uz_ = u; nx_, nz_ = -uz_, ux_; angs = math.atan2(uz_, ux_)
    def at(t, o):
        return (a0[0] + ux_ * t + nx_ * o, a0[1] + uz_ * t + nz_ * o)
    for (t0, t1, y0, y1, n) in flights:
        rr = (y0 - y1) / n; tr = (t1 - t0) / n
        for k in range(n):
            hk = y0 - (k + 1) * rr
            if hk < 0.02:
                continue
            c = at(t0 + (k + 0.5) * tr, 0)
            A.obox('concrete', c[0], c[1], 0.0, hk, tr + 0.01, W_, angs, tile=(1.5, 1.5), skip=('bottom',))
    return at


# S1 treads: top platform (between the plaza edge and the first riser) + 2 flights + landing
at1 = stair_geo(S1a, S1u, S1W, S1_FL, S1_Y0, S1_TREAD, 'S1')
ang1 = math.atan2(S1u[1], S1u[0])
cl = at1(S1_T0 / 2 - 0.25, 0)
A.obox('concrete', cl[0], cl[1], 0.0, S1_Y0, S1_T0 + 0.5, S1W, ang1, tile=(1.5, 1.5), skip=('bottom',))
lmid = (S1_FL[0][1] + S1_FL[1][0]) / 2
cl = at1(lmid, 0)
A.obox('concrete', cl[0], cl[1], 0.0, S1_FL[0][3], S1_LAND + 0.01, S1W, ang1, tile=(1.5, 1.5), skip=('bottom',))
for sd in (-1, 1):
    o = sd * (S1W / 2 + 0.15)
    ts = srange(-0.5, S1_FOOT + 0.4, 0.4)
    for ta, tb in zip(ts[:-1], ts[1:]):
        ya, yb = s1y_smooth(ta) + 0.25, s1y_smooth(tb) + 0.25
        pa0, pb0 = at1(ta, o - 0.15), at1(tb, o - 0.15); pa1, pb1 = at1(ta, o + 0.15), at1(tb, o + 0.15)
        A.quad('concrete', (pa1[0], 0, pa1[1]), (pb1[0], 0, pb1[1]), (pb1[0], yb, pb1[1]), (pa1[0], ya, pa1[1]), [(ta / 2, 0), (tb / 2, 0), (tb / 2, yb / 2), (ta / 2, ya / 2)], hint=(-S1u[1] * sd, 0, S1u[0] * sd))
        A.quad('concrete', (pa0[0], 0, pa0[1]), (pb0[0], 0, pb0[1]), (pb0[0], yb, pb0[1]), (pa0[0], ya, pa0[1]), [(ta / 2, 0), (tb / 2, 0), (tb / 2, yb / 2), (ta / 2, ya / 2)], hint=(S1u[1] * sd, 0, -S1u[0] * sd))
        A.quad('concrete', (pa0[0], ya, pa0[1]), (pb0[0], yb, pb0[1]), (pb1[0], yb, pb1[1]), (pa1[0], ya, pa1[1]), hint=(0, 1, 0))
        # river-stone strip outside the cheek wall (exp06)
        g0, g1, g2, g3 = at1(ta, o + sd * 0.15), at1(tb, o + sd * 0.15), at1(tb, o + sd * 1.0), at1(ta, o + sd * 1.0)
        A.poly('land', [(g0[0], max(Hg(*g0), 0.04) + 0.02, g0[1]), (g1[0], max(Hg(*g1), 0.04) + 0.02, g1[1]), (g2[0], max(Hg(*g2), 0.04) + 0.02, g2[1]),
                        (g3[0], max(Hg(*g3), 0.04) + 0.02, g3[1])], col=C['stones'], hint=(0, 1, 0))
    cw = [at1(t, o) for t in (0.3, S1_FOOT + 0.4)]
    OUT_COLL['lines'].append([[[round(p[0], 3), round(p[1], 3)] for p in cw], 0.0, round(S1_Y0 + 1.1, 2)])
for o in (-(S1W / 2 - 0.1), 0.0, S1W / 2 - 0.1):
    ts = [S1_T0 - 0.3, S1_FL[0][1] + 0.3, S1_FL[1][0] - 0.3, S1_FOOT + 0.3]
    pts3 = [(at1(t, o)[0], s1y_smooth(t) + 0.9, at1(t, o)[1]) for t in ts]
    for a3, b3 in zip(pts3[:-1], pts3[1:]):
        A.bar('steel', a3, b3, 0.05)
    for t in srange(S1_T0, S1_FOOT, 1.6):
        p = at1(t, o); A.bar('steel', (p[0], s1y(t), p[1]), (p[0], s1y_smooth(t) + 0.9, p[1]), 0.045)

# ---- S2 to the EXP NE door
at2 = stair_geo(S2a, S2u, S2W, [(0.0, S2_RUN, S2_Y0, 0.0, S2_N)], S2_Y0, S2_TREAD, 'S2')
ang2 = math.atan2(S2u[1], S2u[0])
for sd in (-1, 1):
    o = sd * (S2W / 2 + 0.12)
    ts = srange(0.0, S2_RUN + 0.3, 0.4)
    for ta, tb in zip(ts[:-1], ts[1:]):
        ya, yb = S2_Y0 * (1 - min(1, ta / S2_RUN)) + 0.25, S2_Y0 * (1 - min(1, tb / S2_RUN)) + 0.25
        pa, pb = at2(ta, o), at2(tb, o)
        A.obox('concrete', (pa[0] + pb[0]) / 2, (pa[1] + pb[1]) / 2, 0.0, (ya + yb) / 2, 0.42, 0.24, ang2)
    p0, p1 = at2(0, sd * (S2W / 2 - 0.1)), at2(S2_RUN + 0.3, sd * (S2W / 2 - 0.1))
    A.bar('steel', (p0[0], S2_Y0 + 0.9, p0[1]), (p1[0], 0.9, p1[1]), 0.05)
    for t in srange(0.2, S2_RUN, 1.4):
        p = at2(t, sd * (S2W / 2 - 0.1)); A.bar('steel', (p[0], s2y(t), p[1]), (p[0], S2_Y0 * (1 - t / S2_RUN) + 0.9, p[1]), 0.045)
    cw = [at2(t, o) for t in (0.0, S2_RUN + 0.3)]
    OUT_COLL['lines'].append([[[round(p[0], 3), round(p[1], 3)] for p in cw], 0.0, round(S2_Y0 + 1.1, 2)])

# ---- lower plaza: swirl paving (ISEC plaza + S1 run-out + EXP cafe terrace), Cor-Ten edged beds
PED = PL.osm_area('highway=pedestrian', (165.7, 254.8))
GARDEN_ISEC = PL.osm_area('leisure=garden', (174.2, 263.5))
GARDEN_BIG = PL.osm_area('leisure=garden', (174.1, 289.0))
GARDEN_COL = PL.osm_area('leisure=garden', (196.5, 293.6))
# S1 run-out: from the stair foot to the plaza
ro = [at1(S1_FOOT - 0.05, -S1W / 2 - 0.4), at1(S1_FOOT - 0.05, S1W / 2 + 0.4), at1(S1L + 1.5, S1W / 2 + 1.2), at1(S1L + 1.5, -S1W / 2 - 1.2)]
PB = PLAZA_BB


def plaza_uv(x, z):
    return ((x - PB[0]) / (PB[2] - PB[0]), 1 - (z - PB[1]) / (PB[3] - PB[1]))


def plaza_poly(poly, y=0.035):
    xs = [p[0] for p in poly]; zs = [p[1] for p in poly]
    step = 2.0
    x0, x1, z0, z1 = min(xs), max(xs), min(zs), max(zs)
    for j in range(int((z1 - z0) / step) + 1):
        for i in range(int((x1 - x0) / step) + 1):
            cx0, cz0 = x0 + i * step, z0 + j * step
            cell = [(cx0, cz0), (cx0 + step, cz0), (cx0 + step, cz0 + step), (cx0, cz0 + step)]
            pts = clip(cell, poly)
            if len(pts) < 3:
                continue
            A.poly('plaza', [(x, y, z) for x, z in pts], [plaza_uv(x, z) for x, z in pts], hint=(0, 1, 0))


plaza_poly(PED)
plaza_poly(ro)
# plaza between the pedestrian area and the Columbus Ave sidewalk / the ramp foot (exp14)
SOUTH = [(168.5, 273.9), (174.1, 289.0), (165.4, 295.3), (167.8, 299.5), (168.9, 302.6), (169.1, 305.5), (167.4, 308.0), (159.3, 314.4),
         (163.3, 314.2), (166.6, 312.6), (171.0, 316.8), (176.6, 314.2), (183.8, 304.3), (182.3, 302.6), (178.8, 306.0), (166.6, 312.6)]
# cafe terrace in the bay between EXP's NE facade and the ramp wall (exp01: dark round paving with tables)
CAFE_C, CAFE_R = (147.4, 276.6), 5.2
cafe = [(CAFE_C[0] + CAFE_R * math.cos(2 * math.pi * k / 28), CAFE_C[1] + CAFE_R * math.sin(2 * math.pi * k / 28)) for k in range(28)]
cafe = [p for p in cafe]
A.poly('land', [(x, 0.03, z) for x, z in cafe], col=C['darkpave'], hint=(0, 1, 0))
apron = [at2(S2_RUN - 0.05, -S2W / 2), at2(S2_RUN - 0.05, S2W / 2), (DOOR[0] + 2.4, DOOR[1] - 1.2), (DOOR[0] - 1.8, DOOR[1] + 1.6)]
A.poly('land', [(x, 0.032, z) for x, z in apron], col=C['darkpave'], hint=(0, 1, 0))
for k, (dx_, dz_) in enumerate(((-2.2, -1.0), (0.6, -2.4), (2.6, 0.4), (-0.4, 1.8), (-2.8, 2.2))):
    tx_, tz_ = CAFE_C[0] + dx_, CAFE_C[1] + dz_
    A.cyl('props', tx_, tz_, 0.03, 0.74, 0.04, seg=6, col=C['black'], top=False)
    A.cyl('props', tx_, tz_, 0.72, 0.76, 0.42, seg=12, col=C['black'])
    for c4 in range(3):
        a4 = c4 * 2.1 + k
        cx4, cz4 = tx_ + math.cos(a4) * 0.75, tz_ + math.sin(a4) * 0.75
        A.obox('props', cx4, cz4, 0.03, 0.46, 0.42, 0.42, a4, col=C['black'])
        A.obox('props', cx4 + math.cos(a4) * 0.2, cz4 + math.sin(a4) * 0.2, 0.46, 0.85, 0.04, 0.42, a4 + math.pi / 2, col=C['black'])
    OUT_COLL['circles'].append([[round(tx_, 3), round(tz_, 3)], 0.6, 0, 0.8])

# beds: crescent along ISEC's south face (at grade), Columbus-side bed, big round Cor-Ten planter (exp05)
def bed(poly, y=0.06, edge_h=0.12, density=0.75, trees=(), raised=False):
    fan_poly('land', poly, lambda x, z: y, col=C['mulch'], step=2.0)
    n = len(poly)
    for i in range(n):
        a, b = poly[i], poly[(i + 1) % n]
        A.quad('corten', (a[0], 0.0, a[1]), (b[0], 0.0, b[1]), (b[0], y + edge_h, b[1]), (a[0], y + edge_h, a[1]), both=True)
    F = foliage.fill_bed(poly, y, R, density=density, rmin=0.4, rmax=0.85, grass=0.3, light=0.3, avoid=[(t[0], t[1], 1.0) for t in trees])
    for pts, uv in F:
        A.poly('foliage', pts, uv)
    for t in trees:
        OUT_COLL['trees'].append({'x': round(t[0], 2), 'z': round(t[1], 2), 'y': round(y, 2), 'a': t[2], 'h': t[3], 'd': t[4]})
    if raised:
        OUT_COLL['lines'].append([[[round(p[0], 3), round(p[1], 3)] for p in list(poly) + [poly[0]]], 0.0, round(y + edge_h, 2)])


bed(GARDEN_ISEC, trees=[(186.0, 270.5, 'honeylocust', 9.0, 7.0), (196.0, 268.5, 'spruce', 7.0, 3.2)])
bed(GARDEN_COL, trees=[(204.0, 284.0, 'honeylocust', 9.5, 7.0)])
bed(GARDEN_BIG, y=0.55, edge_h=0.08, density=0.9, raised=True,
    trees=[(176.5, 296.0, 'spruce', 10.0, 4.2), (179.6, 299.2, 'spruce', 7.5, 3.4), (172.6, 301.8, 'spruce', 6.5, 3.0), (167.0, 309.5, 'honeylocust', 8.0, 6.0)])
plaza_poly(SOUTH[:12])
# planted bed in the bay between the ramp wall and EXP (both sides of the cafe; exp01 left)
EXPBED = [(149.0, 268.5), (156.8, 273.2), (162.0, 279.5), (165.2, 286.0), (166.8, 292.5), (164.0, 293.0), (160.5, 288.6), (156.0, 283.6), (152.6, 281.0)]
bed(EXPBED, y=0.06, density=0.8, trees=[(158.8, 282.2, 'honeylocust', 8.5, 6.0), (163.3, 289.6, 'zelkova', 7.0, 5.0)])

# planting on the mound: shrubs + grasses on the slopes, a few small trees (exp01 / exp13 green slopes)
placed = []
for _ in range(1400):
    x = R.uniform(GX0, GX1); z = R.uniform(GZ0, GZ1)
    h = Hg(x, z)
    if h < 0.25 or pip(x, z, UP) or in_r1(x, z, 0.5) or in_s1(x, z, 1.0) or in_s2(x, z, 0.8) or pip(x, z, DECK_POLY) or pip(x, z, EXP_POLY) or pip(x, z, ISEC_POLY):
        continue
    r = R.uniform(0.45, 0.85)
    if any(math.hypot(x - px, z - pz) < (r + pr) * 0.75 for px, pz, pr in placed):
        continue
    placed.append((x, z, r))
    if R.random() < 0.3:
        F = foliage.tuft(x, z, h - 0.03, r * 2, r * 1.5, R)
    else:
        F = foliage.shrub(x, z, h - 0.03, r, r * R.uniform(0.8, 1.2), R, 'D' if R.random() < 0.3 else 'B')
    for pts, uv in F:
        A.poly('foliage', pts, uv)
    if len(placed) > 260:
        break
for (x, z, a_, h_, d_) in ((150.6, 252.3, 'honeylocust', 8.0, 6.0), (155.2, 262.8, 'zelkova', 7.5, 5.5), (161.4, 270.0, 'honeylocust', 8.5, 6.0),
                           (126.8, 260.2, 'cherry', 5.5, 4.0), (145.2, 257.8, 'cherry', 5.0, 4.0)):
    OUT_COLL['trees'].append({'x': x, 'z': z, 'y': round(Hg(x, z), 2), 'a': a_, 'h': h_, 'd': d_})

# ---- lamps: tall silver poles with twin heads (exp05), LED heads lit at night
def lamp(x, z, y0, h=7.5, twin=True, ang=0.0):
    A.cyl('steel', x, z, y0, y0 + h, 0.1, seg=8, r1=0.07, top=True)
    for s_ in ((-1, 1) if twin else (1,)):
        hx, hz = x + math.cos(ang) * 0.35 * s_, z + math.sin(ang) * 0.35 * s_
        A.bar('steel', (x, y0 + h - 0.2, z), (hx, y0 + h, hz), 0.05)
        A.obox('steel', hx, hz, y0 + h - 0.05, y0 + h + 0.12, 0.55, 0.22, ang)
        A.obox('lamp', hx, hz, y0 + h - 0.07, y0 + h - 0.05, 0.45, 0.16, ang)
    OUT_COLL['circles'].append([[round(x, 3), round(z, 3)], 0.15, round(y0, 2), round(y0 + h, 2)])


for t in (14.0, 30.0, 46.0, 62.0):
    x_, z_, tx_, tz_ = pl_at(R1, R1c, t)
    lamp(x_ + tz_ * (R1W / 2 + 0.6), z_ - tx_ * (R1W / 2 + 0.6), Hg(x_ + tz_ * (R1W / 2 + 0.6), z_ - tx_ * (R1W / 2 + 0.6)), ang=math.atan2(tz_, tx_))
for (x, z) in ((137.5, 243.8), (150.2, 241.2), (162.0, 262.0), (178.0, 276.0), (192.0, 282.0), (206.0, 272.0), (183.5, 300.5)):
    lamp(x, z, Hg(x, z) if Hg(x, z) > 0.05 else 0.03, ang=0.6)
# blue emergency call box (exp05)
A.cyl('props', 170.4, 293.0, 0.03, 2.6, 0.13, seg=8, col=C['blue'])
OUT_COLL['circles'].append([[170.4, 293.0], 0.2, 0, 2.6])

# ------------------------------------------------------------------ flush + save
objs = A.flush(MATS, 'isec-bridge', smooth=('foliage',))
for o in objs:
    if o.name.endswith('_land') or o.name.endswith('_plaza'):
        pass
bpy.ops.wm.save_mainfile(compress=True)

# ------------------------------------------------------------------ JS data: grid walkable, keep-outs
raw = bytearray()
for j in range(NZg):
    for i in range(NXg):
        raw.append(max(0, min(255, int(round(GRID[j][i] * 50)))))
OUT_COLL['grid'] = {'x0': GX0, 'z0': GZ0, 'd': GD, 'nx': NXg, 'nz': NZg, 'scale': 0.02, 'b64': base64.b64encode(bytes(raw)).decode()}
KO_PLAZA = [(118.0, 251.0), (124.0, 247.0), (134.0, 240.0), (140.0, 230.0), (146.0, 224.0), (150.0, 232.0), (158.0, 246.0), (162.0, 251.0),
            (170.0, 258.5), (183.2, 264.8), (199.1, 262.6), (203.8, 252.8), (221.4, 272.5), (213.3, 279.3), (196.5, 293.6), (183.8, 304.3),
            (176.6, 314.2), (171.0, 316.8), (159.3, 314.4), (169.1, 305.5), (160.0, 285.1), (158.0, 286.8), (126.53, 257.41)]
KO_BIKES = [off(qAt(18), -4.2 * OUT), off(qAt(46), -4.2 * OUT), off(qAt(46), 3.0 * OUT), off(qAt(18), 3.0 * OUT)]
OUT_COLL['keepOut'] = [[[round(x, 2), round(z, 2)] for x, z in KO_PLAZA], [[round(x, 2), round(z, 2)] for x, z in KO_BIKES]]
OUT_COLL['info'] = {'S': round(S, 2), 'sA': round(sA, 2), 'sCut': round(sCut, 2), 'sLand': round(sLand, 2), 'Y_NODE': Y_NODE,
                    'S1': {'y0': S1_Y0, 'n': S1_N, 'foot': S1_FOOT}, 'S2': {'y0': round(S2_Y0, 2), 'n': S2_N}, 'R1L': round(R1L, 1),
                    'teleport': [round(qAt(sA + 6)['x'], 2), round(qAt(sA + 6)['z'], 2), round(math.atan2(-qAt(sA + 6)['tx'], -qAt(sA + 6)['tz']), 3)],
                    'labelPoly': [[round(v, 2) for v in off(q, -HW)] for q in Q if q['s'] <= sLand + 4] + [[round(v, 2) for v in off(q, HW)] for q in reversed(Q) if q['s'] <= sLand + 4]}
os.makedirs(os.path.dirname(os.path.abspath(COLL)), exist_ok=True)
json.dump(OUT_COLL, open(COLL, 'w'), separators=(',', ':'))
print('BUILT', {k: len(v['f']) for k, v in A.m.items()}, 'Y_NODE', Y_NODE, 'S1', S1_Y0, S1_N, 'S2', round(S2_Y0, 2), S2_N, 'R1L', round(R1L, 1))
