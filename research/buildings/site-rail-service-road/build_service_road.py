"""Builds assets/blender/core/site-rail-service-road.blend (headless):
   blender -b --python research/buildings/site-rail-service-road/build_service_road.py -- <out.blend> <texdir>
Rail-side service road from Ruggles (Forsyth St loop) NE behind Egan + Snell Library to the footbridge ramp:
 - Ruggles NE concourse wing (OSM r20296998 strip, glass-block clerestory) with the exterior stair at its NE end,
 - tall fluted concrete retaining wall with ivy along the corridor edge (lower + angled at the ISEC bridge abutment),
 - wall-side asphalt sidewalk + granite curb, pole lights, bollards, dry-stone planter at Egan,
 - construction fence + orange water barriers at the ISEC-bridge abutment, guard booth at the ramp foot.
Photos (owner's 360 refs rug1-rug10, reference only) + OSM + greenline/corridor.js wall line (data.json)."""
import bpy, sys, os, json, math, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from blib import G, Acc, reset, mat_vcol, mat_tex, mat_plain, save, hexcol, to_local, to_game, interp_n, frange
import foliage

argv = sys.argv[sys.argv.index('--') + 1:]
OUT, TEX = argv[0], argv[1]
HERE = os.path.dirname(os.path.abspath(__file__))
D = json.load(open(os.path.join(HERE, 'data.json')))
R = random.Random(11)
reset()

road = sorted(to_local(x, z) for x, z in D['road'])
wall = sorted(to_local(x, z) for x, z in D['wallNW'])
nR = lambda a: interp_n(road, a)
nW = lambda a: interp_n(wall, a)

C = {k: hexcol(v) for k, v in dict(
    concrete='#a9a7a1', cutwall='#77756f', concreteW='#d9d8d3', curb='#a5a39d', walk='#808079', alu='#a9adae', doorred='#5d2a2a', mulch='#4a3426', brick='#8a4a3e', mapboard='#d9d4c8', dark='#2a2c2d', steel='#5b5f60', roof='#77787a',
    coping='#c9c9c4', white='#ecebe6', shingle='#5a5c5e', orange='#e8641e', orangeW='#f2f2ee', screen='#22352b', soil='#3e2c20',
    bollard='#1d1f20', glassD='#1d2a30', louver='#7b7e7f', yellow='#e0b322', redsign='#b5262b').items()}

mats = {
    'props': mat_vcol('rsProps', 0.92),
    'precast': mat_tex('rsPrecast', f'{TEX}/precast.png', 0.85),
    'gblock': mat_tex('glassLitBlock', f'{TEX}/glassblock.png', 0.25, 0.05),
    'glass': mat_plain('glassStore', hexcol('#2b3a42'), 0.08, 0.3),
    'fluted': mat_tex('rsFluted', f'{TEX}/fluted.png', 0.92),
    'ivy': mat_tex('rsIvy', f'{TEX}/ivy.png', 0.8, alpha_mask=True),
    'stone': mat_tex('rsStone', f'{TEX}/stone.png', 0.9),
    'lamp': mat_plain('lampHead', hexcol('#fff3d8'), 0.4, emit=hexcol('#ffe2b0'), emit_strength=1.0),
    'foliage': mat_tex('rsFoliage', f'{TEX}/foliage.png', 0.9, alpha_mask=True),
}
A = Acc()


def add_foliage(F):
    """foliage.py faces (game x, y, z) -> local frame, one merged 'foliage' mesh (1 draw call)"""
    for pts, uvs in F:
        A.poly('foliage', [(to_local(x, z)[0], y, to_local(x, z)[1]) for x, y, z in pts], uvs)

# ======================================================================= Ruggles NE wing (r20296998 strip)
NUB2, NUB1 = to_local(10.1, 288.8), to_local(14.4, 302.0)       # ruggles-station "NE bridge block" NE face
W_A0, W_A1, W_R = NUB2[0], -120.0, 4.0                            # wing along-range, NE corner radius
HG, HB, HC = 5.2, 8.0, 8.25                                       # precast top, glass block top, coping top


def nF(a):  # road-side facade line: 2.2 m sidewalk past the 5 m road; meets the nub corner at its SW end
    base = nR(a) + 2.5 + 2.2
    w = min(1.0, max(0.0, (-185.0 - a) / (-185.0 - NUB2[0])))
    return base + w * (NUB2[1] - base)


def nB(a):
    return nW(a) - 0.45


fac = [(a, nF(a)) for a in frange(W_A0, W_A1 - W_R, 2.0)]
# rounded NE corner (facade -> NE end wall), then the NE end wall straight to the back
ac, nc = W_A1 - W_R, nF(W_A1 - W_R) + W_R
arc = [(ac + W_R * math.sin(t), nc - W_R * math.cos(t)) for t in [k * math.pi / 2 / 6 for k in range(1, 7)]]
endw = [(W_A1, nc), (W_A1, nB(W_A1))]
back = [(a, nB(a)) for a in frange(W_A1, NUB1[0], 2.0)]
front = fac + arc + endw  # walking NE along the facade then SE along the end: outside on the LEFT -> out_sign -1
foot = front + back[1:] + [NUB1, NUB2]
foot = [p for i, p in enumerate(foot) if i == 0 or math.hypot(p[0] - foot[i - 1][0], p[1] - foot[i - 1][1]) > 0.05]

# walls: precast band, glass-block clerestory, coping; back wall plain precast down to the cut floor
A.wall_strip('precast', front, 0.0, HG, -1, tile=(6, 6))
A.wall_strip('gblock', front, HG, HB, -1, tile=(1.6, 1.6))
A.wall_strip('precast', back, -6.0, HB, -1, tile=(6, 6))    # back walks SW, outside (SE) on the left
A.wall_strip('precast', [NUB1, NUB2], 0.0, HB, -1, tile=(6, 6))
# roof + coping lip + ledge at the clerestory sill
A.flat('props', foot[::-1] if False else foot, HB, C['roof'])
for pl, sgn in [(front, -1)]:
    for i in range(len(pl) - 1):
        (a0, n0), (a1, n1) = pl[i], pl[i + 1]
        L = math.hypot(a1 - a0, n1 - n0)
        if L < 1e-6:
            continue
        ox, oz = (n1 - n0) / L * 0.12, -(a1 - a0) / L * 0.12   # outward (left) offset
        q = [(a0, n0), (a1, n1), (a1 + ox, n1 + oz), (a0 + ox, n0 + oz)]
        A.hexa('props', [(p[0], HB, p[1]) for p in q] + [(p[0], HC, p[1]) for p in q], C['coping'])
        A.hexa('props', [(p[0], HG - 0.12, p[1]) for p in q] + [(p[0], HG, p[1]) for p in q], C['dark'])

# storefront bays (dark glazing in dark frames) + louvre panels along the straight facade
L_f = 0.0
segs = []
for i in range(len(fac) - 1):
    (a0, n0), (a1, n1) = fac[i], fac[i + 1]
    segs.append((L_f, a0, n0, a1, n1)); L_f += math.hypot(a1 - a0, n1 - n0)


def fac_at(s):
    for (s0, a0, n0, a1, n1) in segs:
        L = math.hypot(a1 - a0, n1 - n0)
        if s0 <= s <= s0 + L:
            t = (s - s0) / L
            return a0 + (a1 - a0) * t, n0 + (n1 - n0) * t, (a1 - a0) / L, (n1 - n0) / L
    s0, a0, n0, a1, n1 = segs[-1]
    L = math.hypot(a1 - a0, n1 - n0)
    return a1, n1, (a1 - a0) / L, (n1 - n0) / L


def panel(key, s, w, y0, y1, off, col=(1, 1, 1, 1), depth=0.04):
    a, n, ta, tn = fac_at(s)
    oa, on = tn * off, -ta * off  # outward = left of travel
    p0 = (a - ta * w / 2 + oa, n - tn * w / 2 + on); p1 = (a + ta * w / 2 + oa, n + tn * w / 2 + on)
    da, dn = tn * depth, -ta * depth
    q = [p0, p1, (p1[0] + da, p1[1] + dn), (p0[0] + da, p0[1] + dn)]
    A.hexa(key, [(p[0], y0, p[1]) for p in q] + [(p[0], y1, p[1]) for p in q], col)


DOORS = []
k = 0
s = 6.0
while s < L_f - 8.5:
    if k % 4 == 3:  # louvre + solid bay
        panel('props', s, 2.6, 3.4, 4.6, 0.02, C['louver'], 0.05)
        for yy in frange(3.5, 4.5, 0.2):
            panel('props', s, 2.5, yy, yy + 0.04, 0.07, C['dark'], 0.03)
    else:
        # storefront (rug1/rug2): 4 x 3 lights in silver aluminium, louvre transom on every other bay, door in some
        w = 4.4
        top = 3.4 if k % 2 else 2.75
        panel('glass', s, w, 0.3, top, 0.02, depth=0.03)
        for j in range(5):
            panel('props', s - w / 2 + j * w / 4, 0.09, 0.25, top + 0.05, 0.05, C['alu'], 0.08)
        for yy in (0.25, 1.05, 1.95, top):
            panel('props', s, w + 0.09, yy, yy + 0.07, 0.05, C['alu'], 0.08)
        if k % 2 == 0:  # louvre transom above the glass
            panel('props', s, w, 2.85, 3.45, 0.03, C['louver'], 0.04)
            for yy in frange(2.9, 3.4, 0.12):
                panel('props', s, w - 0.1, yy, yy + 0.035, 0.06, C['dark'], 0.03)
            panel('props', s, w + 0.09, 3.45, 3.52, 0.05, C['alu'], 0.08)
        if k % 3 == 1:  # door in the second light
            panel('props', s - w / 8, 0.95, 0.0, 2.2, 0.06, C['doorred'], 0.02)
            DOORS.append(fac_at(s - w / 8)[0])
    k += 1
    s += 7.4
# wall-mounted flood lights (rug1)
for s in frange(10, L_f - 8, 14.8):
    panel('props', s + 3.7, 0.35, 4.6, 4.85, 0.1, C['dark'], 0.25)

# NE exterior stair (rug3): rises along the NE end wall from the sidewalk SE-ward to a door landing at 4.2 m
ST_A0, ST_A1 = W_A1 + 0.05, W_A1 + 1.55
n_land1 = nB(W_A1) - 0.1
n_land0 = n_land1 - 1.7
NR = 24
rise, tread = 4.2 / NR, 0.28
n_start = n_land0 - (NR - 1) * tread
for i in range(NR - 1):
    y = rise * (i + 1)
    A.box('props', ST_A0, ST_A1, 0.0 if i < 2 else y - 0.35, y, n_start + i * tread, n_start + (i + 1) * tread, C['concrete'])
    A.box('props', ST_A0, ST_A1, y - 0.36, y - 0.35, n_start + i * tread, n_start + (i + 1) * tread, C['concrete'])
A.box('props', ST_A0, ST_A1 + 0.6, 4.0, 4.2, n_land0, n_land1, C['concrete'])  # landing slab
A.box('props', ST_A0 + 0.2, ST_A1 + 0.4, 0.0, 4.0, n_land1 - 0.5, n_land1, C['concrete'])  # landing pier
# stringer (sloped beam under the flight)
A.beam('props', (ST_A1 - 0.1, 0.2, n_start), (ST_A1 - 0.1, 4.0, n_land0), 0.2, 0.4, C['concrete'])
# rails (outer side + wall side handrail), posts
for ar in (ST_A1 + 0.02, ST_A0 + 0.1):
    A.beam('props', (ar, rise + 0.95, n_start), (ar, 4.2 + 0.95, n_land0), 0.05, 0.05, C['steel'])
    A.beam('props', (ar, rise + 0.5, n_start), (ar, 4.2 + 0.5, n_land0), 0.03, 0.03, C['steel'])
for i in range(0, NR - 1, 4):
    y = rise * (i + 1); A.box('props', ST_A1 - 0.02, ST_A1 + 0.04, y, y + 0.95, n_start + i * tread + 0.1, n_start + i * tread + 0.16, C['steel'])
A.beam('props', (ST_A1 + 0.62, 5.15, n_land0), (ST_A1 + 0.62, 5.15, n_land1), 0.05, 0.05, C['steel'])
A.box('props', ST_A1 + 0.6, ST_A1 + 0.66, 4.2, 5.15, n_land0, n_land0 + 0.06, C['steel'])
# door at the landing (into the wing end wall) + a "map" display case at the foot (rug3 left: wayfinding board)
A.box('glass', W_A1 - 0.03, W_A1 + 0.02, 4.2, 6.4, n_land0 + 0.2, n_land1 - 0.3)
# NE end at grade (rug3): the end wall is taken by the stair, so the storefront + door + wayfinding map case sit on the
# last straight facade bay before the rounded corner; red-brick pad in front of the stair foot
sx, w = L_f - 2.0, 3.0
panel('glass', sx, w, 0.3, 3.0, 0.02, depth=0.03)
for j in range(4):
    panel('props', sx - w / 2 + j * w / 3, 0.09, 0.25, 3.05, 0.05, C['alu'], 0.08)
for yy in (0.25, 1.1, 2.2, 3.0):
    panel('props', sx, w + 0.09, yy, yy + 0.07, 0.05, C['alu'], 0.08)
panel('props', sx, 0.95, 0.0, 2.2, 0.06, C['alu'], 0.02)
DOORS.append(fac_at(sx)[0])
panel('props', sx - w / 2 - 1.3, 1.1, 0.9, 2.3, 0.02, C['dark'], 0.1)
panel('props', sx - w / 2 - 1.3, 0.94, 1.0, 2.2, 0.12, C['mapboard'], 0.01)
panel('props', sx - w / 2 - 2.4, 0.4, 1.3, 1.9, 0.02, C['yellow'], 0.03)
A.flat('props', [(W_A1 + 0.02, nc - 1.0), (W_A1 + 6.5, nc - 1.0), (W_A1 + 6.5, n_land1), (W_A1 + 0.02, n_land1)], 0.165, C['brick'])

# lamp pole by the stair top (rug3)
A.cyl('props', ST_A1 + 1.2, n_land1 - 2.5, 0.0, 7.5, 0.09, C['dark'])
A.box('props', ST_A1 + 1.0, ST_A1 + 1.6, 7.3, 7.55, n_land1 - 3.1, n_land1 - 2.4, C['dark'])
A.box('lamp', ST_A1 + 1.05, ST_A1 + 1.55, 7.27, 7.3, n_land1 - 3.05, n_land1 - 2.45)

# ======================================================================= retaining wall + sidewalk along the corridor
A_WALL0, A_BR0, A_BR1, A_TALL, A_WALL1 = W_A1, -104.0, -92.0, -80.0, 49.6
TH = 0.94   # road face at nW-0.47 (covers the corridor's 0.45 m parapet step); back face at nW+TB
TB = 0.35


def wall_h(a):
    if a <= A_BR0 + 1e-6:
        return 2.2
    if a < A_BR1:
        return None
    if a < A_TALL:
        return 2.2 + (4.6 - 2.2) * (a - A_BR1) / (A_TALL - A_BR1)
    return 4.6


def wall_run(a0, a1):
    pts = [(a, nW(a)) for a in frange(a0, a1, 1.5)]
    face = [(a, n - TH / 2) for a, n in pts]
    backf = [(a, n + TB) for a, n in pts]
    hf = lambda a, n, s: wall_h(a)
    A.wall_strip('fluted', face, 0.0, hf, -1, tile=(3.0, 4.6))      # road side (outside = NW = left walking NE)
    A.wall_strip('props', backf, -6.05, hf, +1, C['cutwall'])       # cut side, down to the trench floor
    for i in range(len(pts) - 1):                                    # top
        (a0_, n0), (a1_, n1) = pts[i], pts[i + 1]
        A.poly('props', [(a0_, wall_h(a0_), n0 - TH / 2), (a1_, wall_h(a1_), n1 - TH / 2), (a1_, wall_h(a1_), n1 + TB), (a0_, wall_h(a0_), n0 + TB)], None, C['concrete'], (0, 1, 0))
    for a in (a0, a1):                                               # end caps
        n = nW(a)
        A.poly('props', [(a, -6.05, n - TH / 2), (a, wall_h(a), n - TH / 2), (a, wall_h(a), n + TB), (a, -6.05, n + TB)], None, C['concrete'], (1 if a == a1 else -1, 0, 0))
    return pts


wall_run(A_WALL0, A_BR0)
tall_pts = wall_run(A_BR1, A_WALL1)

# ivy (QA rail pass): continuous alpha-cut sheet 5 cm proud of the road face of the tall wall, mapped onto a 3-band atlas
# (gen_textures.py ivy.png: v 2/3..1 dense curtain, 1/3..2/3 moderate, 0..1/3 sparse strands). Photo density: moderate by
# the ISEC bridge (rug5), sparse strands mid-run (rug6), near-total towards the ramp (rug7/rug8). Overlapping bands are
# cross-faded over a few metres (second sheet 2 cm further out) so the change of density has no hard seam.
IVY_BANDS = {'dense': 2, 'moderate': 1, 'sparse': 0}
IVY_ZONES = [(A_BR1 + 0.5, -52.0, 'moderate'), (-56.0, -12.0, 'sparse'), (-16.0, 12.0, 'moderate'), (8.0, A_WALL1 - 0.3, 'dense')]


def ivy_sheet(a0, a1, band, off):
    b0 = IVY_BANDS[band] / 3.0
    pts = frange(a0, a1, 1.5)
    for i in range(len(pts) - 1):
        a, b = pts[i], pts[i + 1]
        na, nb = nW(a) - TH / 2 - off, nW(b) - TH / 2 - off
        ha, hb = min(4.6, wall_h(a) or 0.0), min(4.6, wall_h(b) or 0.0)
        va, vb = b0 + (ha / 4.6) / 3.0 - 0.002, b0 + (hb / 4.6) / 3.0 - 0.002
        A.poly('ivy', [(a, 0.0, na), (b, 0.0, nb), (b, hb, nb), (a, ha, na)],
               [(a / 8.0, b0 + 0.002), (b / 8.0, b0 + 0.002), (b / 8.0, vb), (a / 8.0, va)], (1, 1, 1, 1), (0, 0, -1))


for k, (z0, z1, band) in enumerate(IVY_ZONES):
    ivy_sheet(z0, z1, band, 0.05 + 0.02 * (k % 2))

# sidewalk (y 0.15) between the road edge and the wall face, granite curb at the road edge
SW_A0, SW_A1 = W_A1 + 1.6, 38.5
inner, outer = [], []
for a in frange(SW_A0, SW_A1, 1.5):
    n_face = nW(a) - TH / 2
    n_edge = min(nR(a) + 2.5, n_face - 0.9)
    inner.append((a, n_edge)); outer.append((a, n_face))
for i in range(len(inner) - 1):
    q = [inner[i], inner[i + 1], outer[i + 1], outer[i]]
    A.poly('props', [(p[0], 0.15, p[1]) for p in q], None, C['walk'], (0, 1, 0))
    c = [inner[i], inner[i + 1], (inner[i + 1][0], inner[i + 1][1] + 0.16), (inner[i][0], inner[i][1] + 0.16)]
    A.hexa('props', [(p[0], 0.0, p[1]) for p in c] + [(p[0], 0.155, p[1]) for p in c], C['curb'], skip=('bottom',))
# sidewalk along the wing facade (road side), asphalt with granite curb
fw_in = [(a, nR(a) + 2.5) for a in frange(-184.0, W_A1 - 1.0, 1.5)]
for i in range(len(fw_in) - 1):
    a0, a1 = fw_in[i][0], fw_in[i + 1][0]
    q = [(a0, fw_in[i][1]), (a1, fw_in[i + 1][1]), (a1, nF(a1) - 0.02), (a0, nF(a0) - 0.02)]
    if q[3][1] - q[0][1] < 0.3:
        continue
    A.poly('props', [(p[0], 0.15, p[1]) for p in q], None, C['walk'], (0, 1, 0))
    c = [q[0], q[1], (a1, fw_in[i + 1][1] + 0.16), (a0, fw_in[i][1] + 0.16)]
    A.hexa('props', [(p[0], 0.0, p[1]) for p in c] + [(p[0], 0.155, p[1]) for p in c], C['curb'], skip=('bottom',))

# mulch beds against the wing facade (rug1/rug2), 1.0 m wide, broken at the storefront doors' approach
for i in range(len(fw_in) - 1):
    a0, a1 = fw_in[i][0], fw_in[i + 1][0]
    if a0 < -182.0 or any(a0 - 1.2 < d < a1 + 1.2 for d in DOORS):
        continue
    q = [(a0, nF(a0) - 1.05), (a1, nF(a1) - 1.05), (a1, nF(a1) - 0.03), (a0, nF(a0) - 0.03)]
    A.hexa('props', [(p[0], 0.15, p[1]) for p in q] + [(p[0], 0.19, p[1]) for p in q], C['mulch'], skip=('bottom',))

# ---------------------------------------------------------------- planting (QA rail pass)
# rug2 (right): a dense planted bank between the Egan-side curb and Egan's SE face, a -171..-131: curbed mulch bed
# (0.5 m brick strip kept at the curb, bollards stand in the bed edge) with merged low-poly shrub masses; its trees go
# through ctx.siteTrees (EGAN_TREES -> coll.json -> JS). Facade beds of the wing (rug1/rug2 left): hostas / small shrubs.
FR = random.Random(41)
EGAN_FACE = lambda a: 196.1 + (196.8 - 196.1) * (a + 180.7) / (180.7 - 127.6)   # OSM Egan SE face, local n
EB_A0, EB_A1 = -171.0, -131.0
eb_front = [(a, nR(a) - 3.0) for a in frange(EB_A0, EB_A1, 2.0)]
eb_back = [(a, EGAN_FACE(a) + 0.35) for a in frange(EB_A1, EB_A0, 2.0)]
EBED = eb_front + eb_back
A.prism('props', EBED, 0.0, 0.17, C['curb'])                       # granite curb ring (a 15 cm lip around the bed)
A.flat('props', [(a, n + (0.15 if n < 199 else -0.15)) for a, n in EBED], 0.19, C['mulch'])
egan_bed_xz = [to_game(a, n) for a, n in EBED]
EGAN_TREES = [(-167.0, 'zelkova', 7.5, 6.0), (-155.0, 'honeylocust', 9.0, 7.0), (-143.0, 'cherry', 6.0, 5.0), (-134.5, 'zelkova', 7.0, 5.5)]
tree_xz = [(*to_game(a, (EGAN_FACE(a) + nR(a) - 3.0) / 2 - 0.3), 1.2) for a, _, _, _ in EGAN_TREES]
add_foliage(foliage.fill_bed(egan_bed_xz, 0.19, FR, density=0.95, rmin=0.55, rmax=1.15, hmul=(1.0, 1.6), grass=0.08, light=0.3,
                             avoid=[(to_game(a, nR(a) - 3.2)[0], to_game(a, nR(a) - 3.2)[1], 0.45) for a in (-165.0, -156.0, -147.0, -138.0, -129.0)] + tree_xz))
# wing facade beds: hostas, low shrubs, a few grasses
for i in range(len(fw_in) - 1):
    a0, a1 = fw_in[i][0], fw_in[i + 1][0]
    if a0 < -182.0 or any(a0 - 1.2 < d < a1 + 1.2 for d in DOORS) or FR.random() < 0.35:
        continue
    q = [(a0, nF(a0) - 1.05), (a1, nF(a1) - 1.05), (a1, nF(a1) - 0.03), (a0, nF(a0) - 0.03)]
    add_foliage(foliage.fill_bed([to_game(a, n) for a, n in q], 0.19, FR, density=0.5, rmin=0.25, rmax=0.45, hmul=(0.6, 1.0), grass=0.3, light=0.6))

# cur5 (looking SE at the ramp mural): rounded curbed mulch bed on the brick plaza wedge NW of the mural drive, along its
# SE curb, holding the LiDAR tree at (198.7, 90). Stadium shape in a curb frame (s along the curb NE, d inward NW).
CB_P0, CB_U, CB_N = (197.66, 96.12), (0.766, -0.642), (-0.642, -0.766)
def _cb(s, d):
    return (CB_P0[0] + CB_U[0] * s + CB_N[0] * d, CB_P0[1] + CB_U[1] * s + CB_N[1] * d)
CB_S0, CB_S1, CB_D0, CB_D1 = 0.4, 8.8, 0.35, 6.6
_r = (CB_D1 - CB_D0) / 2
_dc = (CB_D0 + CB_D1) / 2
cbed = [(CB_S1 - _r + _r * math.cos(t), _dc + _r * math.sin(t)) for t in [-math.pi / 2 + k * math.pi / 10 for k in range(11)]] + \
       [(CB_S0 + _r * 0.8 - _r * 0.8 * math.cos(t), _dc + _r * math.sin(t)) for t in [math.pi / 2 - k * math.pi / 10 for k in range(11)]]
cbed_xz = [_cb(s, d) for s, d in cbed]
cbed_in = [_cb(s, d) for s, d in [(CB_S1 - _r + (_r - 0.15) * math.cos(t), _dc + (_r - 0.15) * math.sin(t)) for t in [-math.pi / 2 + k * math.pi / 10 for k in range(11)]] +
           [(CB_S0 + _r * 0.8 - (_r * 0.8 - 0.15) * math.cos(t), _dc + (_r - 0.15) * math.sin(t)) for t in [math.pi / 2 - k * math.pi / 10 for k in range(11)]]]
A.prism('props', [to_local(x, z) for x, z in cbed_xz], 0.0, 0.15, C['curb'])
A.flat('props', [to_local(x, z) for x, z in cbed_in], 0.16, C['mulch'])
add_foliage(foliage.fill_bed(cbed_in, 0.16, FR, density=0.6, rmin=0.4, rmax=0.95, hmul=(0.8, 1.4), grass=0.25, light=0.5,
                             avoid=[(198.7, 90.0, 0.9)]))

# ======================================================================= street furniture
def pole_light(a, n, h=7.6):
    A.cyl('props', a, n, 0.15, h, 0.09, C['dark'])
    A.box('props', a - 0.3, a + 0.3, h - 0.2, h + 0.05, n - 0.75, n + 0.05, C['dark'])
    A.box('lamp', a - 0.25, a + 0.25, h - 0.23, h - 0.2, n - 0.7, n)


LIGHTS = [-76.0, -44.0, -12.0, 20.0]
for a in LIGHTS:
    pole_light(a, nW(a) - TH / 2 - 0.35)
BOLLARDS = []
for a in (-165.0, -156.0, -147.0, -138.0, -129.0):                    # Egan side bed edge (rug2/rug3)
    n = nR(a) - 3.2
    A.cyl('props', a, n, 0.0, 0.95, 0.11, C['bollard'], seg=8)
    BOLLARDS.append((a, n))
for a in (-176.0, -168.0):                                            # wing side planting bed (rug2 left)
    n = nR(a) + 3.3
    A.cyl('props', a, n, 0.15, 1.05, 0.11, C['bollard'], seg=8)
    BOLLARDS.append((a, n))

# dry-stone planter at Egan's east end (rug3): 10 x 3.8 m, 0.8 m high, granite slab apron towards Egan
fe = lambda a: 196.8 + 0.372 * (a + 127.6) + 0.6
PL = [(-125.0, fe(-125.0)), (-114.5, fe(-114.5)), (-114.5, fe(-114.5) + 3.0), (-125.0, fe(-125.0) + 3.0)]
A.prism('stone', PL, 0.0, 0.8, tile=(2.0, 1.0), top=False)
A.flat('props', PL, 0.72, C['soil'])

# construction zone at the ISEC-bridge abutment (rug4/rug5): screened fence along the sidewalk + orange barriers
FENCE = []
for (fa0, fa1) in [(-117.8, A_BR0 + 0.5), (A_BR1 + 0.5, -83.0)]:
    for a in frange(fa0, fa1, 2.5):
        n = nW(a) - TH / 2 - 1.1
        A.box('props', a - 0.04, a + 0.04, 0.15, 2.15, n - 0.04, n + 0.04, C['steel'])
    pts = [(a, nW(a) - TH / 2 - 1.08) for a in frange(fa0, fa1, 2.5)]
    A.wall_strip('props', pts, 0.25, 2.05, -1, C['screen'])
    A.wall_strip('props', pts[::-1], 0.25, 2.05, -1, C['screen'])
    FENCE.append(pts)
BARR = []
a = -108.0
while a < -86.0:
    n = min(nR(a) + 2.5, nW(a) - TH / 2 - 0.9) - 0.45
    A.box('props', a, a + 1.75, 0.0, 0.82, n - 0.25, n + 0.25, C['orange'])
    A.box('props', a + 0.2, a + 1.55, 0.82, 0.86, n - 0.2, n + 0.2, C['orange'])
    BARR.append((a, a + 1.75, n))
    a += 1.85

# guard booth at the ramp foot (rug8): white clapboard cab on a raised white base, hip roof, black rail, 3 steps
BA, BN = 41.2, 216.4
A.box('props', BA - 1.4, BA + 1.4, 0.0, 0.6, BN - 1.4, BN + 1.4, C['concreteW'])
A.box('props', BA - 1.1, BA + 1.1, 0.6, 1.45, BN - 1.1, BN + 1.1, C['white'])
for (a0, a1, n0, n1) in [(BA - 1.1, BA + 1.1, BN - 1.1, BN - 1.05), (BA - 1.1, BA + 1.1, BN + 1.05, BN + 1.1), (BA - 1.1, BA - 1.05, BN - 1.1, BN + 1.1), (BA + 1.05, BA + 1.1, BN - 1.1, BN + 1.1)]:
    A.box('glass', a0, a1, 1.45, 2.45, n0, n1)
for d in (-1.1, -0.37, 0.37, 1.1):
    for (a0, a1, n0, n1) in [(BA + d - 0.05, BA + d + 0.05, BN - 1.13, BN - 1.03), (BA + d - 0.05, BA + d + 0.05, BN + 1.03, BN + 1.13), (BA - 1.13, BA - 1.03, BN + d - 0.05, BN + d + 0.05), (BA + 1.03, BA + 1.13, BN + d - 0.05, BN + d + 0.05)]:
        A.box('props', a0, a1, 1.45, 2.45, n0, n1, C['white'])
A.box('props', BA - 1.12, BA + 1.12, 2.45, 2.85, BN - 1.12, BN + 1.12, C['white'])
# hip roof
e = 1.45
A.hexa('props', [(BA - e, 2.85, BN - e), (BA + e, 2.85, BN - e), (BA + e, 2.85, BN + e), (BA - e, 2.85, BN + e),
                 (BA - 0.15, 3.65, BN - 0.15), (BA + 0.15, 3.65, BN - 0.15), (BA + 0.15, 3.65, BN + 0.15), (BA - 0.15, 3.65, BN + 0.15)], C['shingle'])
A.box('props', BA - e, BA + e, 2.78, 2.85, BN - e, BN + e, C['white'])
for i in range(3):
    A.box('props', BA - 0.6, BA + 0.6, 0.0, 0.2 * (i + 1), BN - 1.4 - 0.3 * (3 - i), BN - 1.4 - 0.3 * (2 - i), C['concreteW'])
for (p, q) in [((BA - 1.35, BN - 1.35), (BA + 1.35, BN - 1.35)), ((BA + 1.35, BN - 1.35), (BA + 1.35, BN + 1.35)), ((BA - 1.35, BN + 1.35), (BA - 1.35, BN - 1.35))]:
    A.beam('props', (p[0], 1.55, p[1]), (q[0], 1.55, q[1]), 0.05, 0.05, C['dark'])
    for t in (0.0, 0.5, 1.0):
        A.box('props', p[0] + (q[0] - p[0]) * t - 0.03, p[0] + (q[0] - p[0]) * t + 0.03, 0.6, 1.55, p[1] + (q[1] - p[1]) * t - 0.03, p[1] + (q[1] - p[1]) * t + 0.03, C['dark'])
# orange delineator post + small red sign in the gravel bed (rug8)
A.cyl('props', BA - 1.9, BN - 0.2, 0.0, 1.1, 0.05, C['orange'], seg=6)
A.box('props', BA - 4.0, BA - 3.94, 0.0, 1.2, BN + 0.4, BN + 0.46, C['dark'])
A.box('props', BA - 4.02, BA - 3.92, 0.85, 1.25, BN + 0.15, BN + 0.71, C['redsign'])
A.flat('props', [(BA - 6.5, 214.3), (BA + 2.6, 214.3), (BA + 2.6, 219.9), (BA - 6.5, 219.9)], 0.03, hexcol('#b9b4a8'))

objs = A.flush(mats, 'rsr')
save(OUT)
json.dump({'foot': foot, 'stair': [ST_A0, ST_A1, n_start, n_land0, n_land1, NR], 'wall': [A_WALL0, A_BR0, A_BR1, A_TALL, A_WALL1],
           'lights': [[a, nW(a) - TH / 2 - 0.35] for a in LIGHTS], 'bollards': BOLLARDS, 'planter': PL, 'fence': FENCE, 'barriers': BARR,
           'booth': [BA, BN], 'sidewalk': [SW_A0, SW_A1]},
          open(os.path.join(HERE, 'built_service_road.json'), 'w'))
print('OBJECTS', [(o.name, len(o.data.polygons)) for o in objs])

# ---------------------------------------------------------------- colliders / walkables for the JS module (game x,z)
def rect(a0, a1, n0, n1):
    return [G((a0, n0)), G((a1, n0)), G((a1, n1)), G((a0, n1))]


coll = {'polys': [], 'lines': [], 'circles': [], 'walkFn': [], 'walkFlat': [],
        'trees': [{'x': round(x, 2), 'z': round(z, 2), 'a': sp, 'h': h, 'd': d} for (x, z, _), (_, sp, h, d) in zip(tree_xz, EGAN_TREES)]}
coll['polys'].append([[G(p) for p in foot], 0, HC])
coll['lines'].append([[G((a, nW(a) - TH / 2)) for a in frange(A_WALL0, A_BR0, 3.0)], -6.5, 2.2])
coll['lines'].append([[G((a, nW(a) - TH / 2)) for a in frange(A_BR1, A_TALL, 2.0)], -6.5, 3.6])
coll['lines'].append([[G((a, nW(a) - TH / 2)) for a in frange(A_TALL, A_WALL1, 3.0)], -6.5, 4.6])
# NE stair: walkable ramp-fn (stepped) + landing, outer rail
coll['walkFn'].append({'poly': rect(ST_A0, ST_A1, n_start, n_land0), 'kind': 'stair', 'a': [ST_A0, ST_A1], 'n0': n_start, 'n1': n_land0, 'y0': 0.0, 'y1': 4.2, 'risers': NR - 1})
coll['walkFlat'].append([rect(ST_A0, ST_A1 + 0.6, n_land0, n_land1), 4.2])
coll['lines'].append([[G((ST_A1 + 0.03, n_start + 2.0)), G((ST_A1 + 0.03, n_land0)), G((ST_A1 + 0.63, n_land0)), G((ST_A1 + 0.63, n_land1))], 1.0, 5.2])
for a, n in [[a, nW(a) - TH / 2 - 0.35] for a in LIGHTS] + [[ST_A1 + 1.2, n_land1 - 2.5]]:
    coll['circles'].append([G((a, n)), 0.15, 0, 7.6])
for a, n in BOLLARDS:
    coll['circles'].append([G((a, n)), 0.14, 0, 1.0])
coll['polys'].append([[G(p) for p in PL], 0, 0.8])
for pts in FENCE:
    coll['lines'].append([[G(p) for p in pts], 0, 2.1])
for a0, a1, n in BARR:
    coll['polys'].append([rect(a0, a1, n - 0.25, n + 0.25), 0, 0.86])
coll['polys'].append([rect(BA - 1.4, BA + 1.4, BN - 1.4, BN + 1.4), 0, 3.7])
os.makedirs(os.path.join(HERE, '../../../src/world/b/core/_site-rail-service-road'), exist_ok=True)
json.dump(coll, open(os.path.join(HERE, '../../../src/world/b/core/_site-rail-service-road/coll.json'), 'w'), separators=(',', ':'))
print('COLL written')
