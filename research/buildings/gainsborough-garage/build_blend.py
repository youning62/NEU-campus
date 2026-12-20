"""Builds assets/blender/east/gainsborough-garage.blend: Gainsborough Parking Garage (10 Gainsborough St, OSM w29719023).
A cream-stucco 2-3 storey block (BPDA roof 9.5 m, a ~12 m NE block at the d corner, a 12.2 m stair tower at the b corner)
with dark-blue framed ribbon windows; the NE frontage on the rail-side service road has the big garage door.
Sources: BPDA 3D massing BOS-5B85I-2701O-P02BT (heights), OSM footprint, user street photos of the service road
(reference only, not shipped), Mapillary refs listed in spec.md.
usage: python3 research/buildings/site-robinson-lane/textures.py   (writes stucco.jpg + gg_window.jpg)
       blender -b --python research/buildings/gainsborough-garage/build_blend.py -- assets/blender/east/gainsborough-garage.blend
One merged mesh per material (draw calls = materials)."""
import bpy, math, os, sys, json
HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.dirname(os.path.dirname(os.path.dirname(HERE)))
sys.path.insert(0, os.path.join(REPO, 'research/buildings/site-robinson-lane'))
from prims import *   # noqa
TEX = os.path.join(REPO, 'research/buildings/site-robinson-lane/tex')
OUT = os.path.abspath(sys.argv[sys.argv.index('--') + 1])

FOOT = [[269.2, -30.6], [268.6, -30.6], [267.9, -30.6], [267.2, -30.7], [266.6, -30.7], [266.0, -30.9], [265.3, -31.0], [264.7, -31.1], [264.1, -31.3], [263.4, -31.5], [262.8, -31.7], [262.2, -31.9], [261.6, -32.2], [261.0, -32.5], [260.4, -32.8], [259.9, -33.1], [259.3, -33.4], [258.8, -33.8], [258.2, -34.2], [257.7, -34.6], [257.2, -35.0], [256.7, -35.4], [256.2, -35.9], [255.8, -36.3], [255.4, -36.7], [232.4, -58.3], [233.0, -66.8], [268.1, -84.2], [292.2, -110.9], [342.5, -65.2], [316.4, -44.9], [279.7, -33.8], [279.1, -33.4], [278.6, -33.1], [278.0, -32.8], [277.4, -32.4], [276.8, -32.2], [276.2, -31.9], [275.6, -31.7], [275.0, -31.5], [274.4, -31.3], [273.7, -31.1], [273.1, -31.0], [272.5, -30.8], [271.8, -30.7], [271.2, -30.7], [270.5, -30.6], [269.9, -30.6]]
R0 = FOOT[::-1]
ib = R0.index([279.7, -33.8])
RING = [tuple(p) for p in R0[ib:] + R0[:ib]]          # b, c, d, e, f, g, h, arc..., (back to b)
N = len(RING)
AREA = sum(RING[i][0] * RING[(i + 1) % N][1] - RING[(i + 1) % N][0] * RING[i][1] for i in range(N))
S = [0.0]
for i in range(N):
    a, b = RING[i], RING[(i + 1) % N]; S.append(S[-1] + math.hypot(b[0] - a[0], b[1] - a[1]))
PER = S[-1]

WALL_TOP, ROOF_Y, PAR_IN = 10.1, 9.7, 0.3
REC = 0.18            # window recess

def outn(a, b):
    dx, dz = b[0] - a[0], b[1] - a[1]; L_ = math.hypot(dx, dz)
    return (dz / L_, -dx / L_) if AREA > 0 else (-dz / L_, dx / L_)

def at(s):
    """point on the ring at perimeter distance s, + edge index"""
    s %= PER
    for i in range(N):
        if S[i] <= s <= S[i + 1]:
            a, b = RING[i], RING[(i + 1) % N]; t = (s - S[i]) / (S[i + 1] - S[i])
            return (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t), i

# openings (s0, s1, y0, y1, kind) in perimeter metres from b; kind: win | door | garage | slot
OPEN = [
    (6, 9, 1.2, 3.2, 'win'), (17.5, 37, 1.1, 3.4, 'win'), (11, 15.5, 0, 4.2, 'garage'),
    (6.5, 13, 5.6, 7.7, 'win'), (16, 21, 5.6, 7.7, 'win'), (24, 29.5, 5.6, 7.7, 'win'), (32, 37, 5.6, 7.7, 'win'),
    (41, 44, 1.2, 3.2, 'win'), (42, 46, 6.0, 8.0, 'win'), (49, 55.5, 6.0, 8.0, 'win'), (59.5, 66, 6.0, 8.0, 'win'),
    (63, 70, 9.2, 11.0, 'win'),
    (78, 84.5, 0, 3.4, 'door'), (72.5, 76.5, 1.2, 3.2, 'win'), (72, 88, 4.8, 6.6, 'win'), (72, 86, 8.6, 10.6, 'win'),
    (92, 104, 5.0, 6.8, 'win'), (110, 122, 5.0, 6.8, 'win'), (126, 136, 5.0, 6.8, 'win'),
    (95, 100, 1.3, 3.1, 'win'), (115, 120, 1.3, 3.1, 'win'),
    (143, 155, 5.0, 6.8, 'win'), (160, 172, 5.0, 6.8, 'win'), (150, 153, 0, 2.6, 'door'),
    (180, 192, 5.0, 6.8, 'win'), (198, 210, 5.0, 6.8, 'win'),
    (230, 250, 5.0, 6.8, 'win'),
    (258, 278, 5.2, 7.0, 'win'), (260, 276, 1.3, 3.1, 'win'),
]

# NE block at the d corner (3rd storey, BPDA ~12.4 m): walls of the ring between s 58 and 84 rise to TOP_NE
S_NE0, S_NE1, TOP_NE = 58.0, 84.0, 12.4
def top_at(s):
    return TOP_NE if S_NE0 - 1e-6 <= s <= S_NE1 + 1e-6 else WALL_TOP

def win_quad(p0, p1, y0, y1, n, kind):
    """recessed pane + reveals for an opening between plan points p0..p1 (on the wall line), outward normal n"""
    d = REC if kind != 'garage' else 1.6
    q0 = (p0[0] - n[0] * d, p0[1] - n[1] * d); q1 = (p1[0] - n[0] * d, p1[1] - n[1] * d)
    w = math.hypot(p1[0] - p0[0], p1[1] - p0[1])
    if kind == 'garage':
        m = mb('gg_dark'); m.add([(q0[0], y0, q0[1]), (q1[0], y0, q1[1]), (q1[0], y1, q1[1]), (q0[0], y1, q0[1])], [(0, 0)] * 4, (n[0], 0, n[1]))
        flat('gg_conc', [p0, p1, q1, q0], 0.03)
    else:
        mat = 'glassLit_gg' if kind != 'door' else 'glass_gg_door'
        panes = max(1, round(w / (1.6 if kind == 'win' else 1.1)))
        vt = 1.0 if kind != 'slot' else max(1, round((y1 - y0) / 1.8))
        u1 = panes if kind != 'slot' else 1
        mb(mat).add([(q0[0], y0, q0[1]), (q1[0], y0, q1[1]), (q1[0], y1, q1[1]), (q0[0], y1, q0[1])],
                    [(0, 0), (u1, 0), (u1, vt), (0, vt)], (n[0], 0, n[1]))
    # reveals (stucco) + sill (frame colour)
    t = (p1[0] - p0[0]) / w, (p1[1] - p0[1]) / w
    wall('gg_stucco', p0, q0, y0, y1, t)
    wall('gg_stucco', q1, p1, y0, y1, (-t[0], -t[1]))
    m = mb('gg_stucco'); m.add([(p0[0], y1, p0[1]), (p1[0], y1, p1[1]), (q1[0], y1, q1[1]), (q0[0], y1, q0[1])], [(0, 0)] * 4, (0, -1, 0))
    if y0 > 0.01:
        m = mb('gg_frame'); m.add([(p0[0], y0, p0[1]), (p1[0], y0, p1[1]), (q1[0], y0, q1[1]), (q0[0], y0, q0[1])], [(0, 0)] * 4, (0, 1, 0))

def facade_edge(i):
    a, b = RING[i], RING[(i + 1) % N]; n = outn(a, b)
    s0e, s1e = S[i], S[i + 1]
    ops = [(max(o[0], s0e), min(o[1], s1e)) + tuple(o[2:]) for o in OPEN if o[1] > s0e + 0.05 and o[0] < s1e - 0.05]
    cuts = sorted(set([s0e, s1e] + [o[0] for o in ops] + [o[1] for o in ops]
                      + ([S_NE0] if s0e < S_NE0 < s1e else []) + ([S_NE1] if s0e < S_NE1 < s1e else [])))
    for k in range(len(cuts) - 1):
        c0, c1 = cuts[k], cuts[k + 1]
        if c1 - c0 < 1e-4: continue
        mid = (c0 + c1) / 2; top = top_at(mid)
        holes = sorted([(o[2], min(o[3], top - 0.2)) for o in ops if o[0] <= mid <= o[1]])
        p0, _ = at(c0); p1, _ = at(c1)
        if c1 >= PER - 1e-6: p1 = RING[0]
        y = 0.0
        for (h0, h1) in holes:
            if h0 > y + 1e-4: wall('gg_stucco', p0, p1, y, h0, n, sc=4.0)
            y = max(y, h1)
        if top > y + 1e-4: wall('gg_stucco', p0, p1, y, top, n, sc=4.0)
    for o in ops:
        p0, _ = at(o[0]); p1, _ = at(o[1])
        win_quad(p0, p1, o[2], min(o[3], top_at((o[0] + o[1]) / 2) - 0.2), n, o[4])
    # plinth band (concrete, 0.5 m, 4 cm proud) except across doors
    segs = [(s0e, s1e)]
    for o in ops:
        if o[4] in ('door', 'garage'):
            segs = [x for sg in segs for x in ((sg[0], min(sg[1], o[0])), (max(sg[0], o[1]), sg[1])) if x[1] - x[0] > 0.05]
    for (c0, c1) in segs:
        p0, _ = at(c0); p1, _ = at(c1)
        if c1 >= PER - 1e-6: p1 = RING[0]
        q0 = (p0[0] + n[0] * 0.04, p0[1] + n[1] * 0.04); q1 = (p1[0] + n[0] * 0.04, p1[1] + n[1] * 0.04)
        wall('gg_conc', q0, q1, 0, 0.5, n)
        flat('gg_conc', [p0, p1, q1, q0], 0.5)

for i in range(N): facade_edge(i)

# canopy over the d→e entrance + garage-door header band
def canopy(sa, sb, y, depth, th=0.25):
    p0, i = at(sa); p1, _ = at(sb); n = outn(RING[i], RING[(i + 1) % N])
    q0 = (p0[0] + n[0] * depth, p0[1] + n[1] * depth); q1 = (p1[0] + n[0] * depth, p1[1] + n[1] * depth)
    prism('gg_frame', [p0, p1, q1, q0], y, y + th)
canopy(77.5, 85.0, 3.5, 1.6)
canopy(10.6, 15.9, 4.25, 0.35, 0.35)

# roof + parapet
def offset_ring(pts, d):
    """inward offset (d>0) of the closed ring, miter joins"""
    out = []
    n_ = len(pts)
    for i in range(n_):
        a, b, c = pts[i - 1], pts[i], pts[(i + 1) % n_]
        n1, n2 = outn(a, b), outn(b, c)
        mx, mz = n1[0] + n2[0], n1[1] + n2[1]; L_ = math.hypot(mx, mz) or 1
        mx, mz = mx / L_, mz / L_
        cs = mx * n1[0] + mz * n1[1]
        k = d / max(cs, 0.3)
        out.append((b[0] - mx * k, b[1] - mz * k))
    return out
INNER = offset_ring(RING, PAR_IN)
flat('gg_roof', INNER, ROOF_Y, sc=4.0)
for i in range(N):
    a, b = RING[i], RING[(i + 1) % N]; ia, ib_ = INNER[i], INNER[(i + 1) % N]
    sm = (S[i] + S[i + 1]) / 2; top = top_at(sm)
    n = outn(a, b)
    wall('gg_stucco', ia, ib_, ROOF_Y, top, (-n[0], -n[1]))
    m = mb('gg_cap'); m.add([(a[0], top, a[1]), (b[0], top, b[1]), (ib_[0], top, ib_[1]), (ia[0], top, ia[1])], [(0, 0)] * 4, (0, 1, 0))
# NE block: its own roof at TOP_NE - 0.4 + inner walls toward the main roof
pA, _ = at(S_NE0); pD = RING[2]; pB, _ = at(S_NE1)
pC = (pA[0] + pB[0] - pD[0], pA[1] + pB[1] - pD[1])
blk = [pA, pD, pB, pC]
flat('gg_roof', blk, TOP_NE - 0.4, sc=4.0)
for (u, v) in ((pB, pC), (pC, pA)):
    dx, dz = v[0] - u[0], v[1] - u[1]; L_ = math.hypot(dx, dz)
    nn = (dz / L_, -dx / L_)
    cen = ((pA[0] + pB[0] + pD[0]) / 3, (pA[1] + pB[1] + pD[1]) / 3)
    if (u[0] - cen[0]) * nn[0] + (u[1] - cen[1]) * nn[1] < 0: nn = (-nn[0], -nn[1])
    wall('gg_stucco', u, v, ROOF_Y, TOP_NE, nn, sc=4.0)
    m = mb('gg_cap'); m.add([(u[0], TOP_NE, u[1]), (v[0], TOP_NE, v[1]), (v[0] - nn[0] * 0.3, TOP_NE, v[1] - nn[1] * 0.3), (u[0] - nn[0] * 0.3, TOP_NE, u[1] - nn[1] * 0.3)], [(0, 0)] * 4, (0, 1, 0))
    # 3rd-floor ribbon on the outward (SW, roof-facing) side of the block
    L2 = L_
    if L2 > 8:
        m0 = (u[0] + dx * 0.2, u[1] + dz * 0.2); m1 = (u[0] + dx * 0.8, u[1] + dz * 0.8)
        mb('glassLit_gg').add([(m0[0] + nn[0] * 0.02, 10.3, m0[1] + nn[1] * 0.02), (m1[0] + nn[0] * 0.02, 10.3, m1[1] + nn[1] * 0.02),
                               (m1[0] + nn[0] * 0.02, 11.7, m1[1] + nn[1] * 0.02), (m0[0] + nn[0] * 0.02, 11.7, m0[1] + nn[1] * 0.02)],
                              [(0, 0), (round(L2 * 0.6 / 1.6), 0), (round(L2 * 0.6 / 1.6), 1), (0, 1)], (nn[0], 0, nn[1]))

# stair tower at b (4.5 x 4.5 m, 12.2 m), on the b→c face, projecting 0.3 m
(b0, _), (b1, _) = at(0.0), at(4.5)
n0 = outn(RING[0], RING[1])
t0 = ((b1[0] - b0[0]) / 4.5, (b1[1] - b0[1]) / 4.5)
tw = [(b0[0] + n0[0] * 0.3, b0[1] + n0[1] * 0.3), (b1[0] + n0[0] * 0.3, b1[1] + n0[1] * 0.3),
      (b1[0] - n0[0] * 4.2, b1[1] - n0[1] * 4.2), (b0[0] - n0[0] * 4.2, b0[1] - n0[1] * 4.2)]
prism('gg_stucco', tw, 0.0, 12.2, top=True, sc=4.0, topmat='gg_roof')
# slot window on its face
s0 = (tw[0][0] + t0[0] * 1.9, tw[0][1] + t0[1] * 1.9); s1 = (tw[0][0] + t0[0] * 2.6, tw[0][1] + t0[1] * 2.6)
mb('glassLit_gg').add([(s0[0] + n0[0] * 0.02, 1.5, s0[1] + n0[1] * 0.02), (s1[0] + n0[0] * 0.02, 1.5, s1[1] + n0[1] * 0.02),
                       (s1[0] + n0[0] * 0.02, 11.4, s1[1] + n0[1] * 0.02), (s0[0] + n0[0] * 0.02, 11.4, s0[1] + n0[1] * 0.02)],
                      [(0, 0), (1, 0), (1, 5), (0, 5)], (n0[0], 0, n0[1]))
# a vertical reveal line (expansion joint) as in the photos, every ~17 m on the b→c and c→d faces
for sj in (16.0, 47.5):
    p, i = at(sj); n = outn(RING[i], RING[(i + 1) % N]); t = (RING[(i + 1) % N][0] - RING[i][0], RING[(i + 1) % N][1] - RING[i][1])
    L_ = math.hypot(*t); t = (t[0] / L_ * 0.06, t[1] / L_ * 0.06)
    box('gg_cap', (p[0] + n[0] * 0.02, 0.5, p[1] + n[1] * 0.02), (0.12, top_at(sj) - 0.6, 0.04), yaw=math.atan2(t[0], t[1]) - math.pi / 2)

# roof equipment (a few AHU boxes + a penthouse)
for (sx, sz, w, d, h, y) in ((300, -60, 6, 3, 1.6, ROOF_Y), (285, -80, 4, 4, 1.2, ROOF_Y), (262, -55, 3, 2, 1.0, ROOF_Y), (322, -70, 3, 3, 1.4, TOP_NE - 0.4)):
    box('gg_conc', (sx, y, sz), (w, h, d), yaw=math.radians(42))

MATS = {
    'gg_stucco': material(bpy, TEX, 'gg_stucco', '#e4ded2', 0.9, image='stucco.jpg'),
    'gg_conc': material(bpy, TEX, 'gg_conc', '#ffffff', 0.9, image='concrete.jpg'),
    'gg_roof': material(bpy, TEX, 'gg_roof', '#8d8c88', 0.95),
    'gg_cap': material(bpy, TEX, 'gg_cap', '#c9c2b2', 0.8),
    'gg_frame': material(bpy, TEX, 'gg_frame', '#2c3a4e', 0.5, 0.3),
    'gg_dark': material(bpy, TEX, 'gg_dark', '#1c1c1d', 1.0),
    'glassLit_gg': material(bpy, TEX, 'glassLit_gg', '#5d6c82', 0.15, image='gg_window.jpg'),
    'glass_gg_door': material(bpy, TEX, 'glass_gg_door', '#4a5566', 0.15, image='gg_window.jpg'),
}
for ob in list(bpy.data.objects): bpy.data.objects.remove(ob)
write_blend(bpy, 'gainsborough_garage', 'gg_', MATS, OUT)
# colliders for the JS module: footprint ring (walls), the stair tower is inside the ring + 0.3 m
json.dump({'ring': [[round(x, 2), round(z, 2)] for (x, z) in RING], 'tower': [[round(x, 2), round(z, 2)] for (x, z) in tw],
           'door': [round(v, 2) for v in at(81.25)[0]], 'garage': [round(v, 2) for v in at(13.25)[0]]},
          open(os.path.join(REPO, 'src/world/b/east/_gainsborough-garage/geo.json'), 'w'))
print('PER', round(PER, 1), 'N', N)
