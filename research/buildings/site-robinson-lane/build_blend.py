"""Builds assets/blender/core/site-robinson-lane.blend from plan.json (rail-side service road behind Robinson Hall,
Hurtig Hall and the Gainsborough Parking Garage, up to the Gainsborough St end).
usage: python3 research/buildings/site-robinson-lane/plan.py && python3 research/buildings/site-robinson-lane/textures.py
       blender -b --python research/buildings/site-robinson-lane/build_blend.py -- assets/blender/core/site-robinson-lane.blend
One merged mesh per material (draw calls = materials)."""
import bpy, math, os, sys, json, random
HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.dirname(os.path.dirname(os.path.dirname(HERE)))
sys.path.insert(0, HERE)
from prims import *          # noqa
import prims
from plan import P, UV, LEN

OUT = os.path.abspath(sys.argv[sys.argv.index('--') + 1])
MULCH_Y_ = 0.12
FOLIAGE_PNG = os.path.join(HERE, 'tex', 'foliage.png')   # shared leafy atlas (research/buildings/site-rail-service-road/foliage.py)
PL = json.load(open(os.path.join(REPO, 'src/world/b/core/_site-robinson-lane/plan.json')))
R = random.Random(11)
A = 'rl_atlas'

# --------------------------------------------------------------- helpers
def udir(x, z):
    u, _ = UV(x, z)
    a, b = P(u - 0.5, 0), P(u + 0.5, 0)
    L_ = math.hypot(b[0] - a[0], b[1] - a[1])
    return ((b[0] - a[0]) / L_, (b[1] - a[1]) / L_)

def vdir(x, z):
    dx, dz = udir(x, z)
    return (dz, -dx)

def yaw_of(dx, dz):
    """box() yaw so that local +x points along (dx, dz)"""
    return math.atan2(-dz, dx)

def rot_yaw(p):
    r = p.get('rot', 'u'); x, z = p['c']
    if isinstance(r, dict):
        a, b = r['along']; return yaw_of(b[0] - a[0], b[1] - a[1])
    if r in ('u', 'u+', 'face_v'): return yaw_of(*udir(x, z))
    if r in ('v', 'face_u'): return yaw_of(*vdir(x, z))
    return 0.0

def offset_ring(poly, d):
    """offset a closed polygon inward by d (miter)"""
    n = len(poly)
    area = sum(poly[i][0] * poly[(i + 1) % n][1] - poly[(i + 1) % n][0] * poly[i][1] for i in range(n))
    s = 1 if area > 0 else -1
    out = []
    for i in range(n):
        a, b, c = poly[i - 1], poly[i], poly[(i + 1) % n]
        def nrm(p, q):
            dx, dz = q[0] - p[0], q[1] - p[1]; L_ = math.hypot(dx, dz) or 1
            return (-dz / L_ * s, dx / L_ * s)     # inward normal
        n1, n2 = nrm(a, b), nrm(b, c)
        m = (n1[0] + n2[0], n1[1] + n2[1]); ml = math.hypot(*m) or 1
        m = (m[0] / ml, m[1] / ml)
        cosh = max(0.3, m[0] * n1[0] + m[1] * n1[1])
        out.append((b[0] + m[0] * d / cosh, b[1] + m[1] * d / cosh))
    return out

def quad_flat(mat, c, ex, ey, w, h, y, rect):
    """flat textured quad centred at c (x,z); ex = text baseline dir, ey = text 'up' dir (both xz unit)"""
    hw, hh = w / 2, h / 2
    pts = []
    for s_, t_ in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
        pts.append((c[0] + ex[0] * hw * s_ + ey[0] * hh * t_, y, c[1] + ex[1] * hw * s_ + ey[1] * hh * t_))
    uvs = [auv(rect, 0, 1), auv(rect, 1, 1), auv(rect, 1, 0), auv(rect, 0, 0)]
    mb(mat).add(pts, uvs, (0, 1, 0))

def plate(mat, c, y, n_dir, w, h, rect, both=False):
    """vertical sign plate centred at (c, y) facing n_dir (xz unit)"""
    tx, tz = -n_dir[1], n_dir[0]   # right vector seen from the front
    tx, tz = n_dir[1] * -1, n_dir[0]
    r = (-n_dir[1], n_dir[0])
    # seen from the front (looking along -n), right = (n_z?, ...): pick r such that r x up = n
    r = (n_dir[1], -n_dir[0]) if False else (-n_dir[1], n_dir[0])
    pts = [(c[0] - r[0] * w / 2 + n_dir[0] * 0.01, y - h / 2, c[1] - r[1] * w / 2 + n_dir[1] * 0.01),
           (c[0] + r[0] * w / 2 + n_dir[0] * 0.01, y - h / 2, c[1] + r[1] * w / 2 + n_dir[1] * 0.01),
           (c[0] + r[0] * w / 2 + n_dir[0] * 0.01, y + h / 2, c[1] + r[1] * w / 2 + n_dir[1] * 0.01),
           (c[0] - r[0] * w / 2 + n_dir[0] * 0.01, y + h / 2, c[1] - r[1] * w / 2 + n_dir[1] * 0.01)]
    mb(mat).add(pts, [auv(rect, 0, 1), auv(rect, 1, 1), auv(rect, 1, 0), auv(rect, 0, 0)], (n_dir[0], 0, n_dir[1]))
    # back + thin box
    box(A, (c[0] - n_dir[0] * 0.01, y - h / 2, c[1] - n_dir[1] * 0.01), (w, h, 0.02), yaw_of(*r), uvrect=sw(5))

TEXRECT = {'access': cell(24, 1, 6), 'accsign': cell(25, 1, 4), 'detour': cell(26, 1, 2), 'noright': cell(27, 1, 2),
           'firelane_sign': cell(28, 1, 2), 'nopark': cell(29, 1, 2), 'bluebox': sw(1),
           'ymca': cell(40, 2, 0), 'firelane': cell(48, 4, 0), 'enter': cell(56, 3, 0)}

# --------------------------------------------------------------- slabs + curbs
SC = {'asphalt': 8.0, 'lawn': 4.0, 'mulch': 3.0, 'groundcover': 3.0, 'granite': 1.0}
MATNAME = {'asphalt': 'rl_asphalt', 'lawn': 'rl_lawn', 'mulch': 'rl_mulch', 'groundcover': 'rl_groundcover', 'granite': 'rl_granite',
           'concrete': 'rl_concrete'}
for s in PL['slabs']:
    m = MATNAME[s['mat']]
    if s['y1'] - s['y0'] > 0.06: prism(m, s['poly'], 0.0, s['y1'], sc=SC.get(s['mat'], 2.0))
    else: flat(m, s['poly'], s['y1'], sc=SC.get(s['mat'], 2.0))
for c in PL['curbs']:
    outer = c['pts']; inner = offset_ring(outer, c['w'])
    top = 0.16
    n = len(outer)
    for i in range(n):
        a, b = outer[i], outer[(i + 1) % n]; ai, bi = inner[i], inner[(i + 1) % n]
        mm = mb('rl_granite')
        L_ = math.hypot(b[0] - a[0], b[1] - a[1])
        mm.add([(a[0], top, a[1]), (b[0], top, b[1]), (bi[0], top, bi[1]), (ai[0], top, ai[1])], [(0, 0), (L_, 0), (L_, 0.15), (0, 0.15)], (0, 1, 0))
        dx, dz = b[0] - a[0], b[1] - a[1]
        wall('rl_granite', a, b, 0.0, top, (-(ai[0] - a[0]), -(ai[1] - a[1])), sc=1.0)
        wall('rl_granite', ai, bi, c.get('in0', 0.10), top, ((ai[0] - a[0]), (ai[1] - a[1])), sc=1.0)

# --------------------------------------------------------------- markings (yellow paint) and stencils
PY = 0.062
def paint_line(a, b, w, mat=A, rect=None):
    dx, dz = b[0] - a[0], b[1] - a[1]; L_ = math.hypot(dx, dz) or 1
    nx, nz = -dz / L_ * w / 2, dx / L_ * w / 2
    pts = [(a[0] + nx, PY, a[1] + nz), (b[0] + nx, PY, b[1] + nz), (b[0] - nx, PY, b[1] - nz), (a[0] - nx, PY, a[1] - nz)]
    r = rect or sw(0)
    mb(mat).add(pts, [auv(r, 0, 0), auv(r, 1, 0), auv(r, 1, 1), auv(r, 0, 1)], (0, 1, 0))
for l in PL['lines']:
    if l.get('skip'):
        ua, _ = UV(*l['a']); ub, _ = UV(*l['b']); _, va = UV(*l['a'])
        cuts = [ua] + [x for s_ in l['skip'] for x in s_] + [ub]
        for k in range(0, len(cuts) - 1, 2):
            paint_line(P(cuts[k], va), P(cuts[k + 1], va), l['w'])
    else:
        paint_line(l['a'], l['b'], l['w'])
for d in PL['decals']:
    x, z = d['c']; ux, uz = udir(x, z); vx, vz = vdir(x, z)
    r = d['rot']
    if r == 'u':  ex, ey = (-ux, -uz), (-vx, -vz)      # read from the road facing the wall
    elif r == 'u+': ex, ey = (ux, uz), (vx, vz)        # read from the road facing the NW curb
    else: ex, ey = (vx, vz), (-ux, -uz)
    mat = 'rl_decal' if d['tex'] in ('ymca', 'firelane', 'enter') else A
    y = PY - 0.004 if d.get('under') else PY + 0.004
    quad_flat(mat, (x, z), ex, ey, d['w'], d['h'], y, TEXRECT[d['tex']])

# --------------------------------------------------------------- walls
for w in PL['walls']:
    pts = w['pts']
    if w['kind'] == 'ivy':
        T, H = w['t'], w['h']
        inn = []
        for i, p in enumerate(pts):
            a = pts[max(0, i - 1)]; b = pts[min(len(pts) - 1, i + 1)]
            dx, dz = b[0] - a[0], b[1] - a[1]; L_ = math.hypot(dx, dz)
            inn.append((p[0] + dz / L_ * T, p[1] - dx / L_ * T))
        acc = 0.0
        m = mb('rl_ivy')
        for i in range(len(pts) - 1):
            a, b, ai, bi = pts[i], pts[i + 1], inn[i], inn[i + 1]
            L_ = math.hypot(b[0] - a[0], b[1] - a[1])
            h0 = H + 0.25 * math.sin(acc * 0.7) ; h1 = H + 0.25 * math.sin((acc + L_) * 0.7)
            u0, u1 = acc / 8.0, (acc + L_) / 8.0
            # NW face (campus side), SE face (track side), top
            m.add([(ai[0], 0, ai[1]), (bi[0], 0, bi[1]), (bi[0], h1, bi[1]), (ai[0], h0, ai[1])], [(u0, 0), (u1, 0), (u1, 1), (u0, 1)], (ai[0] - a[0], 0, ai[1] - a[1]))
            m.add([(a[0], -0.9, a[1]), (b[0], -0.9, b[1]), (b[0], h1, b[1]), (a[0], h0, a[1])], [(u0, -0.2), (u1, -0.2), (u1, 1), (u0, 1)], (a[0] - ai[0], 0, a[1] - ai[1]))
            m.add([(a[0], h0, a[1]), (b[0], h1, b[1]), (bi[0], h1, bi[1]), (ai[0], h0, ai[1])], [(u0, 0.95), (u1, 0.95), (u1, 1), (u0, 1)], (0, 1, 0))
            acc += L_
        for (p, q) in ((pts[0], inn[0]), (pts[-1], inn[-1])):
            wall('rl_concrete', p, q, -0.9, H, (0, 0), sc=4.0)
    elif w['kind'] == 'chain':
        y0, y1 = w['y0'], w['y1']
        acc = 0.0
        for i in range(len(pts) - 1):
            a, b = pts[i], pts[i + 1]; L_ = math.hypot(b[0] - a[0], b[1] - a[1])
            m = mb('rl_chain')
            q = [(a[0], y0, a[1]), (b[0], y0, b[1]), (b[0], y1, b[1]), (a[0], y1, a[1])]
            uvq = [(acc, y0), (acc + L_, y0), (acc + L_, y1), (acc, y1)]
            dx, dz = b[0] - a[0], b[1] - a[1]
            m.add(q, uvq, (dz, 0, -dx)); m.add(q, uvq, (-dz, 0, dx))
            acc += L_
        # posts + top/bottom rails (galvanised)
        tot = 0.0; nxt = 0.0
        for i in range(len(pts) - 1):
            a, b = pts[i], pts[i + 1]; L_ = math.hypot(b[0] - a[0], b[1] - a[1])
            beam('rl_galv', (a[0], y1, a[1]), (b[0], y1, b[1]), 0.05)
            beam('rl_galv', (a[0], y0 + 0.08, a[1]), (b[0], y0 + 0.08, b[1]), 0.035)
            while nxt <= tot + L_:
                t = (nxt - tot) / L_; x, z = a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t
                cyl('rl_galv', x, z, 0.04, y0 - 0.05, y1 + 0.05, n=6)
                nxt += w['post']
            tot += L_

# --------------------------------------------------------------- props
def lamp(x, z, y0=0.15):
    cyl(A, x, z, 0.17, y0, y0 + 0.55, n=10, uvrect=sw(4))
    cyl(A, x, z, 0.12, y0 + 0.55, y0 + 0.75, n=10, uvrect=sw(4), r1=0.07)
    cyl(A, x, z, 0.065, y0 + 0.75, y0 + 3.55, n=8, uvrect=sw(4))
    cyl(A, x, z, 0.16, y0 + 3.5, y0 + 3.62, n=8, uvrect=sw(4))
    cyl('lamp_rl', x, z, 0.15, y0 + 3.62, y0 + 4.05, n=8, r1=0.2)
    cyl(A, x, z, 0.21, y0 + 4.05, y0 + 4.3, n=8, uvrect=sw(4), r1=0.05)
    cyl(A, x, z, 0.03, y0 + 4.3, y0 + 4.45, n=6, uvrect=sw(4))

COLL = []   # extra colliders for the JS module: {'box': [x,z,w,d,yaw]} / {'circle': [x,z,r]} with y-range
for p in PL['props']:
    k = p['kind']
    if k in ('scaffold', 'mesh_fence', 'facesign', 'shuttle'): continue
    x, z = p['c']; yw = rot_yaw(p) if 'rot' in p else 0.0
    if k == 'lamp':
        u, v = UV(x, z); lamp(x, z, 0.15); COLL.append({'circle': [x, z, 0.2], 'y': [0, 3]})
    elif k == 'box':
        box('rl_concrete', (x, 0, z), (p['w'], p['h'], p['d']), yw)
    elif k == 'cabinet':
        box('rl_concrete', (x, 0.1, z), (p['w'] + 0.3, 0.2, p['d'] + 0.3), yw)
        box(A, (x, 0.3, z), (p['w'], 0.35, p['d']), yw, uvrect=sw(17))
        box(A, (x, 0.65, z), (p['w'], p['h'] - 0.65, p['d']), yw, uvrect=sw(6))
        for s_ in (-0.5, 0.5):
            box(A, (x + math.cos(yw) * s_ * p['w'] / 2, p['h'], z - math.sin(yw) * s_ * p['w'] / 2), (p['w'] / 2 - 0.05, 0.15, p['d'] + 0.12), yw, uvrect=sw(6))
        COLL.append({'box': [x, z, p['w'], p['d'], yw], 'y': [0, 2]})
    elif k == 'bollard':
        cyl(A, x, z, 0.1, 0.1, 1.05, n=8, uvrect=sw(4)); COLL.append({'circle': [x, z, 0.12], 'y': [0, 1]})
    elif k == 'genset':
        box(A, (x, 0.1, z), (p['w'], p['h'], p['d']), yw, uvrect=sw(7))
        box(A, (x, p['h'] + 0.1, z), (p['w'] - 0.4, 0.25, p['d'] - 0.4), yw, uvrect=sw(15))
        box(A, (x + 2.5 * math.cos(yw), 0.1, z - 2.5 * math.sin(yw)), (1.2, 0.5, 1.0), yw + 0.3, uvrect=sw(13))   # blue tarp bundle
        COLL.append({'box': [x, z, p['w'], p['d'], yw], 'y': [0, 2.5]})
    elif k == 'tank':
        cyl(A, x, z, p['r'], 0.15, p['h'], n=16, uvrect=cell(35, 1, 10))
        sphere(A, (x, p['h'], z), p['r'], nu=12, nv=4, vmin=0.5, vmax=1.0, sy=0.4, uvrect=sw(2))
        for i in range(4):     # pen (black chain-link fence) around the tank
            a0 = math.radians(45 + 90 * i); a1 = math.radians(135 + 90 * i); r = 1.75
            pa = (x + r * math.cos(a0), z + r * math.sin(a0)); pb = (x + r * math.cos(a1), z + r * math.sin(a1))
            L_ = math.hypot(pb[0] - pa[0], pb[1] - pa[1]); q = [(pa[0], 0.15, pa[1]), (pb[0], 0.15, pb[1]), (pb[0], 2.0, pb[1]), (pa[0], 2.0, pa[1])]
            mb('rl_chain').add(q, [(0, 0), (L_, 0), (L_, 1.9), (0, 1.9)], (math.cos(a0 + 0.785), 0, math.sin(a0 + 0.785)))
            mb('rl_chain').add(q, [(0, 0), (L_, 0), (L_, 1.9), (0, 1.9)], (-math.cos(a0 + 0.785), 0, -math.sin(a0 + 0.785)))
            cyl(A, pa[0], pa[1], 0.04, 0.15, 2.05, n=6, uvrect=sw(4))
        COLL.append({'circle': [x, z, 1.8], 'y': [0, 2]})
    elif k == 'kiosk':
        w_, d_, h_ = p['w'], p['d'], p['h']
        box(A, (x, 0.12, z), (w_, h_, d_), yw, uvrect=cell(31, 1, 2))
        # gable roof along local x
        cs, sn = math.cos(yw), math.sin(yw)
        def T(lx, ly, lz): return (x + lx * cs + lz * sn, ly, z - lx * sn + lz * cs)
        hy = 0.12 + h_; ov = 0.18
        for sgn in (-1, 1):
            q = [T(-w_ / 2 - ov, hy - 0.1, sgn * (d_ / 2 + ov)), T(w_ / 2 + ov, hy - 0.1, sgn * (d_ / 2 + ov)), T(w_ / 2 + ov, hy + 0.85, 0), T(-w_ / 2 - ov, hy + 0.85, 0)]
            mb(A).add(q, [auv(sw(17), 0, 0), auv(sw(17), 1, 0), auv(sw(17), 1, 1), auv(sw(17), 0, 1)], (sgn * sn * 0 + T(0, 0, sgn)[0] - x, 0.6, T(0, 0, sgn)[2] - z))
        for sgn in (-1, 1):
            q = [T(sgn * w_ / 2, hy, -d_ / 2), T(sgn * w_ / 2, hy, d_ / 2), T(sgn * w_ / 2, hy + 0.85, 0)]
            mb(A).add(q, [auv(cell(31, 1, 2), 0, 1), auv(cell(31, 1, 2), 1, 1), auv(cell(31, 1, 2), 0.5, 0)], (T(sgn, 0, 0)[0] - x, 0, T(sgn, 0, 0)[2] - z))
        # windows on the 4 faces + door
        for (lx, lz, nx, nz) in ((0, d_ / 2 + 0.012, 0, 1), (0, -d_ / 2 - 0.012, 0, -1), (w_ / 2 + 0.012, 0, 1, 0), (-w_ / 2 - 0.012, 0, -1, 0)):
            c = T(lx, 0, lz); nd = (T(nx, 0, nz)[0] - x, T(nx, 0, nz)[2] - z)
            plate(A, (c[0], c[2]), 1.55, nd, 0.7, 0.8, cell(30, 1, 4))
        COLL.append({'box': [x, z, w_, d_, yw], 'y': [0, 3]})
    elif k == 'boulder':
        s_ = p['s']; sphere(A, (x, 0.1, z), s_, nu=7, nv=4, vmin=0.5, vmax=1.0, sy=0.55, uvrect=sw(11))
    elif k == 'container':
        box(A, (x, 0.1, z), (p['w'], p['h'], p['d']), yw, uvrect=sw(14)); COLL.append({'box': [x, z, p['w'], p['d'], yw], 'y': [0, 2.3]})
    elif k == 'delineator':
        cyl(A, x, z, 0.14, 0.05, 0.1, n=8, uvrect=sw(4))
        for (y0, y1, c_) in ((0.1, 0.75, 3), (0.75, 0.85, 2), (0.85, 0.95, 3), (0.95, 1.05, 2), (1.05, 1.15, 3)):
            cyl(A, x, z, 0.04, y0, y1, n=8, uvrect=sw(c_))
    elif k == 'cone':
        box(A, (x, 0.05, z), (0.36, 0.03, 0.36), 0.0, uvrect=sw(3))
        cyl(A, x, z, 0.14, 0.08, 0.72, n=10, r1=0.03, uvrect=sw(3))
    elif k == 'hydrant':
        cyl(A, x, z, 0.14, 0.15, 0.75, n=10, uvrect=sw(4))
        cyl(A, x, z, 0.17, 0.75, 0.82, n=10, uvrect=sw(4))
        sphere(A, (x, 0.82, z), 0.15, nu=10, nv=4, vmin=0.5, vmax=1.0, sy=0.8, uvrect=sw(18))
        COLL.append({'circle': [x, z, 0.2], 'y': [0, 0.8]})
    elif k == 'wallsign':
        nd = vdir(x, z); plate(A, (x, z), p['y'], nd, p['w'], p['h'], TEXRECT[p['tex']])
    elif k == 'signpost':
        cyl(A, x, z, 0.035, 0.1, p['y'] + p['h'] / 2, n=6, uvrect=sw(5))
        if p['rot'] == 'face_u': nd = tuple(-q for q in udir(x, z))
        else: nd = vdir(x, z)
        plate(A, (x + nd[0] * 0.04, z + nd[1] * 0.04), p['y'], nd, p['w'], p['h'], TEXRECT[p['tex']])
    elif k == 'jersey':
        prof = [(-0.3, 0.0), (0.3, 0.0), (0.3, 0.08), (0.12, 0.33), (0.08, 0.81), (-0.08, 0.81), (-0.12, 0.33), (-0.3, 0.08)]
        ux, uz = udir(x, z); vx, vz = -uz, ux
        for e in (-1.5, 1.5):
            pass
        m = mb(A)
        for i in range(len(prof)):
            a_, b_ = prof[i], prof[(i + 1) % len(prof)]
            q = [(x + ux * -1.5 + vx * a_[0], a_[1], z + uz * -1.5 + vz * a_[0]), (x + ux * 1.5 + vx * a_[0], a_[1], z + uz * 1.5 + vz * a_[0]),
                 (x + ux * 1.5 + vx * b_[0], b_[1], z + uz * 1.5 + vz * b_[0]), (x + ux * -1.5 + vx * b_[0], b_[1], z + uz * -1.5 + vz * b_[0])]
            mid = ((a_[0] + b_[0]) / 2, (a_[1] + b_[1]) / 2 - 0.3)
            m.add(q, [auv(sw(12), 0, 0)] * 4, (vx * mid[0], mid[1], vz * mid[0]))
        for e in (-1.5, 1.5):
            pts = [(x + ux * e + vx * q[0], q[1], z + uz * e + vz * q[0]) for q in prof]
            m.add(pts[:4], [auv(sw(12), 0, 0)] * 4, (ux * e, 0, uz * e)); m.add([pts[0], pts[3], pts[4], pts[7]], [auv(sw(12), 0, 0)] * 4, (ux * e, 0, uz * e))
            m.add(pts[4:8], [auv(sw(12), 0, 0)] * 4, (ux * e, 0, uz * e))
        COLL.append({'box': [x, z, 3.0, 0.6, yaw_of(ux, uz)], 'y': [0, 0.8]})
# --------------------------------------------------------------- QA rail pass: static wall-side shuttle bus (rob3 / rob4)
def wheel(c, ax, r, w, mat=A, rect=None):
    """octagonal wheel centred at c (x, y, z), axle direction ax (xz unit), radius r, width w"""
    rect = rect or sw(4); ux, uz = ax; n = 8
    tx, tz = -uz, ux        # horizontal direction perpendicular to the axle (= vehicle heading)
    def P_(k, off): t = 2 * math.pi * k / n; return (c[0] + ux * off + tx * math.cos(t) * r, c[1] + math.sin(t) * r, c[2] + uz * off + tz * math.cos(t) * r)
    m = mb(mat)
    for k in range(n):
        q = [P_(k, -w / 2), P_(k + 1, -w / 2), P_(k + 1, w / 2), P_(k, w / 2)]
        t = 2 * math.pi * (k + 0.5) / n
        m.add(q, [auv(rect, 0, 0)] * 4, (tx * math.cos(t), math.sin(t), tz * math.cos(t)))
    for sgn in (-1, 1):
        q = [P_(k, sgn * w / 2) for k in range(n)]
        hub = sw(14) if rect is sw(4) else rect
        for k in range(1, n - 1):
            m.add([q[0], q[k], q[k + 1]], [auv(hub, 0, 0)] * 3, (ux * sgn, 0, uz * sgn))


def shuttle(p):
    (x, z), (hx_, hz_) = p['c'], p['head']
    L_, W_, H_ = p['L'], p['W'], p['H']
    dx, dz = hx_ - x, hz_ - z; dl = math.hypot(dx, dz); dx, dz = dx / dl, dz / dl
    yw = yaw_of(dx, dz); sx_, sz_ = -dz, dx               # local x = heading, local z = (-dz, dx)
    def C(lx, lz): return (x + dx * lx + sx_ * lz, z + dz * lx + sz_ * lz)
    def B(lx0, lx1, y0, y1, w, rect, lz=0.0):
        cx_, cz_ = C((lx0 + lx1) / 2, lz); box(A, (cx_, y0, cz_), (lx1 - lx0, y1 - y0, w), yw, uvrect=rect)
    F = L_ / 2
    B(-F, F - 1.9, 0.62, H_, W_, sw(2))                       # passenger box body
    B(-F + 0.1, F - 1.95, 0.38, 0.62, W_ - 0.2, sw(17))       # skirt / chassis
    B(F - 1.9, F - 0.85, 0.62, 2.45, W_ - 0.08, sw(2))        # cab
    B(F - 0.85, F, 0.55, 1.42, W_ - 0.26, sw(2))              # hood
    B(F - 0.86, F - 0.82, 1.42, 2.38, W_ - 0.2, sw(17))       # windshield (slightly proud of the cab face)
    B(F - 0.02, F + 0.03, 0.75, 1.25, W_ - 0.6, sw(15))       # grille
    B(F - 0.05, F + 0.08, 0.42, 0.66, W_ - 0.1, sw(4))        # front bumper
    B(-F - 0.08, -F + 0.02, 0.42, 0.66, W_ - 0.05, sw(4))     # rear bumper
    for sgn in (-1, 1):
        B(-F + 0.45, F - 2.15, 1.58, 2.32, 0.04, sw(17), lz=sgn * (W_ / 2 + 0.005))   # side window band
        B(-F + 0.2, F - 1.95, 1.22, 1.36, 0.04, sw(10), lz=sgn * (W_ / 2 + 0.008))    # red stripe
        B(F - 1.8, F - 0.95, 1.5, 2.3, 0.04, sw(17), lz=sgn * (W_ / 2 - 0.03))       # cab door glass
        B(F - 0.05, F + 0.02, 1.0, 1.18, 0.3, sw(18), lz=sgn * (W_ / 2 - 0.35))      # headlights
        B(-F - 0.06, -F + 0.01, 0.9, 1.3, 0.2, sw(10), lz=sgn * (W_ / 2 - 0.2))      # tail lights
        B(-F - 0.04, -F + 0.01, 1.45, 2.45, 0.8, sw(17), lz=sgn * 0.5)                # rear windows
        B(F - 0.95, F - 0.85, 1.9, 2.15, 0.12, sw(4), lz=sgn * (W_ / 2 + 0.15))      # mirrors
        for lx in (F - 0.7, -F + 1.65):
            cx_, cz_ = C(lx, sgn * (W_ / 2 - 0.16)); wheel((cx_, 0.42, cz_), (sx_, sz_), 0.42, 0.28)
    COLL.append({'box': [x, z, L_, W_, yw], 'y': [0, H_]})


for p in PL['props']:
    if p['kind'] == 'shuttle':
        shuttle(p)

# --------------------------------------------------------------- QA rail pass: shrub / grass masses in the beds
sys.path.insert(0, os.path.join(REPO, 'research/buildings/site-rail-service-road'))
import foliage
if not os.path.exists(FOLIAGE_PNG): foliage.gen_atlas(FOLIAGE_PNG)
FR = random.Random(17)
tree_avoid = [(t['x'], t['z'], 1.0) for t in PL['trees']] + [(p['c'][0], p['c'][1], 0.6) for p in PL['props'] if p['kind'] in ('lamp', 'signpost', 'hydrant', 'kiosk', 'boulder')]
for bed in PL.get('beds', []):
    for pts, uvs in foliage.fill_bed(bed['poly'], MULCH_Y_ + 0.0, FR, density=bed['density'], rmin=bed['rmin'], rmax=bed['rmax'],
                                     grass=bed['grass'], light=bed['light'], avoid=tree_avoid):
        mb('rl_foliage').add([tuple(q) for q in pts], list(uvs))

for p in PL['props']:
    if p['kind'] == 'facesign':
        a, b = p['face']; dx, dz = b[0] - a[0], b[1] - a[1]; L_ = math.hypot(dx, dz)
        nd = (dz / L_, -dx / L_)       # left of a->b (toward the road for the garage c->d face)
        plate(A, p['c'], p['y'], nd, p['w'], p['h'], TEXRECT[p['tex']])
    elif p['kind'] == 'mesh_fence':
        a, b = p['pts']; L_ = math.hypot(b[0] - a[0], b[1] - a[1])
        q = [(a[0], 0, a[1]), (b[0], 0, b[1]), (b[0], p['y1'], b[1]), (a[0], p['y1'], a[1])]
        mb('rl_chain').add(q, [(0, 0), (L_, 0), (L_, p['y1']), (0, p['y1'])], (1, 0, 0)); mb('rl_chain').add(q, [(0, 0), (L_, 0), (L_, p['y1']), (0, p['y1'])], (-1, 0, 0))

# --------------------------------------------------------------- stair + footbridge + scaffold (NE end, rob5)
st, br = PL['stair'], PL['bridge']
(ax, az), (bx, bz) = st['a'], st['b']
L_ = math.hypot(bx - ax, bz - az); tx, tz = (bx - ax) / L_, (bz - az) / L_; nx, nz = -tz, tx
nst = int(round((st['y1'] - st['y0']) / 0.17)); run = L_ / nst; hw = st['w'] / 2
for i in range(nst):
    y = st['y0'] + (i + 1) * (st['y1'] - st['y0']) / nst
    c0 = (ax + tx * run * i, az + tz * run * i); c1 = (ax + tx * run * (i + 1), az + tz * run * (i + 1))
    poly = [(c0[0] + nx * hw, c0[1] + nz * hw), (c1[0] + nx * hw, c1[1] + nz * hw), (c1[0] - nx * hw, c1[1] - nz * hw), (c0[0] - nx * hw, c0[1] - nz * hw)]
    prism('rl_concrete', poly, max(0.0, y - 0.6), y, sc=2.0)
for sgn in (-1, 1):    # stair cheek walls + handrails
    pa = (ax + nx * (hw + 0.1) * sgn, az + nz * (hw + 0.1) * sgn); pb = (bx + nx * (hw + 0.1) * sgn, bz + nz * (hw + 0.1) * sgn)
    beam('rl_galv', (pa[0], st['y0'] + 1.0, pa[1]), (pb[0], st['y1'] + 1.0, pb[1]), 0.05)
    for t in (0.0, 0.33, 0.66, 1.0):
        x, z = pa[0] + (pb[0] - pa[0]) * t, pa[1] + (pb[1] - pa[1]) * t; y = st['y0'] + (st['y1'] - st['y0']) * t
        beam('rl_galv', (x, y, z), (x, y + 1.0, z), 0.045)
# landing + bridge deck over the cut
(px, pz), (qx, qz) = br['a'], br['b']
BL = math.hypot(qx - px, qz - pz); dx, dz = (qx - px) / BL, (qz - pz) / BL; mx, mz = -dz, dx; bw = br['w'] / 2; Y = br['y']
deck = [(px + mx * bw - dx * 1.5, pz + mz * bw - dz * 1.5), (qx + mx * bw, qz + mz * bw), (qx - mx * bw, qz - mz * bw), (px - mx * bw - dx * 1.5, pz - mz * bw - dz * 1.5)]
prism('rl_concrete', deck, Y - 0.7, Y, sc=3.0)
flat('rl_concrete', deck, Y - 0.7, sc=3.0, down=True)
for sgn in (-1, 1):   # concrete curb + chain-link sides (rob5 +90)
    a = (px + mx * (bw - 0.1) * sgn - dx * 1.5, pz + mz * (bw - 0.1) * sgn - dz * 1.5); b = (qx + mx * (bw - 0.1) * sgn, qz + mz * (bw - 0.1) * sgn)
    beam('rl_concrete', (a[0], Y + 0.25, a[1]), (b[0], Y + 0.25, b[1]), 0.25)
    LL = math.hypot(b[0] - a[0], b[1] - a[1])
    q = [(a[0], Y + 0.4, a[1]), (b[0], Y + 0.4, b[1]), (b[0], Y + 2.4, b[1]), (a[0], Y + 2.4, a[1])]
    mb('rl_chain').add(q, [(0, 0), (LL, 0), (LL, 2), (0, 2)], (mx, 0, mz)); mb('rl_chain').add(q, [(0, 0), (LL, 0), (LL, 2), (0, 2)], (-mx, 0, -mz))
    beam('rl_galv', (a[0], Y + 2.4, a[1]), (b[0], Y + 2.4, b[1]), 0.05)
    nposts = int(LL / 3)
    for i in range(nposts + 1):
        t = i / nposts; beam('rl_galv', (a[0] + (b[0] - a[0]) * t, Y + 0.4, a[1] + (b[1] - a[1]) * t), (a[0] + (b[0] - a[0]) * t, Y + 2.45, a[1] + (b[1] - a[1]) * t), 0.05)
for t in (0.3, 0.7):  # piers down into the cut floor (-6)
    cx, cz = px + (qx - px) * t, pz + (qz - pz) * t
    box('rl_concrete', (cx, -6.0, cz), (0.8, Y - 0.7 + 6.0, br['w'] - 0.6), yaw_of(mx, mz))
# far-side stair down to grade (SE side, toward the SW Corridor path)
fa = (qx + dx * 0.0, qz + dz * 0.0)
for i in range(int(Y / 0.17)):
    y = Y - (i + 1) * 0.17
    c0 = (fa[0] + mx * 0.0 + dx * 0.28 * i, fa[1] + dz * 0.28 * i)
    poly = [(c0[0] + mx * bw, c0[1] + mz * bw), (c0[0] + dx * 0.28 + mx * bw, c0[1] + dz * 0.28 + mz * bw),
            (c0[0] + dx * 0.28 - mx * bw, c0[1] + dz * 0.28 - mz * bw), (c0[0] - mx * bw, c0[1] - mz * bw)]
    prism('rl_concrete', poly, max(0.0, y - 0.5), y, sc=2.0)
PL['far_stair'] = {'a': [fa[0], fa[1]], 'dir': [dx, dz], 'run': 0.28, 'rise': 0.17, 'n': int(Y / 0.17), 'w': br['w'], 'y0': Y}

# sidewalk-shed scaffold over the stair: tube frame, plywood deck, orange-painted fascia, chain-link sides, caution banner
for p in PL['props']:
    if p['kind'] != 'scaffold': continue
    (sa, sb) = p['a'], p['b']; SLn = math.hypot(sb[0] - sa[0], sb[1] - sa[1]); ex, ez = (sb[0] - sa[0]) / SLn, (sb[1] - sa[1]) / SLn
    fx, fz = -ez, ex; Wd = p['w']; Hh = p['h']
    def S(s_, t_): return (sa[0] + ex * s_ + fx * t_, sa[1] + ez * s_ + fz * t_)
    ns, nt = int(SLn / 2.0), 3
    for i in range(ns + 1):
        for j in range(nt + 1):
            x, z = S(SLn * i / ns, -Wd / 2 + Wd * j / nt)
            yb = 0.15
            beam('rl_galv', (x, yb, z), (x, Hh + 1.2 + (Hh * 0.0), z), 0.05)
    for lev in (2.0, Hh):
        for j in range(nt + 1):
            a = S(0, -Wd / 2 + Wd * j / nt); b = S(SLn, -Wd / 2 + Wd * j / nt)
            beam('rl_galv', (a[0], lev, a[1]), (b[0], lev, b[1]), 0.05)
        for i in range(ns + 1):
            a = S(SLn * i / ns, -Wd / 2); b = S(SLn * i / ns, Wd / 2)
            beam('rl_galv', (a[0], lev, a[1]), (b[0], lev, b[1]), 0.05)
    for i in range(ns):    # diagonal bracing on both long sides
        for t_ in (-Wd / 2, Wd / 2):
            a = S(SLn * i / ns, t_); b = S(SLn * (i + 1) / ns, t_)
            beam('rl_galv', (a[0], 0.2, a[1]), (b[0], 2.0, b[1]), 0.04)
    top = [S(-0.4, -Wd / 2 - 0.4), S(SLn + 0.4, -Wd / 2 - 0.4), S(SLn + 0.4, Wd / 2 + 0.4), S(-0.4, Wd / 2 + 0.4)]
    prism('rl_plywood', top, Hh + 0.05, Hh + 0.3, sc=1.0)
    # re-skin: plywood top + orange fascia
    flat('rl_plywood', top, Hh + 0.31, sc=2.0)
    for i in range(4):
        a, b = top[i], top[(i + 1) % 4]
        q = [(a[0], Hh, a[1]), (b[0], Hh, b[1]), (b[0], Hh + 0.6, b[1]), (a[0], Hh + 0.6, a[1])]
        cxm, czm = (a[0] + b[0]) / 2 - (top[0][0] + top[2][0]) / 2, (a[1] + b[1]) / 2 - (top[0][1] + top[2][1]) / 2
        mb(A).add(q, [auv(sw(9), 0, 0), auv(sw(9), 1, 0), auv(sw(9), 1, 1), auv(sw(9), 0, 1)], (cxm, 0, czm))
    for i in range(4):   # guard rail on the deck
        a, b = top[i], top[(i + 1) % 4]
        beam('rl_galv', (a[0], Hh + 1.3, a[1]), (b[0], Hh + 1.3, b[1]), 0.05)
    for t_ in (-Wd / 2, Wd / 2):    # chain-link on the long sides up to 2.4 m
        a = S(0, t_); b = S(SLn, t_)
        q = [(a[0], 0.15, a[1]), (b[0], 0.15, b[1]), (b[0], 2.4, b[1]), (a[0], 2.4, a[1])]
        mb('rl_chain').add(q, [(0, 0), (SLn, 0), (SLn, 2.25), (0, 2.25)], (fx, 0, fz)); mb('rl_chain').add(q, [(0, 0), (SLn, 0), (SLn, 2.25), (0, 2.25)], (-fx, 0, -fz))
    c = S(SLn * 0.45, -Wd / 2 - 0.03)
    plate(A, c, 1.5, (-fx, -fz), 1.3, 0.7, cell(32, 1, 2))
    PL['scaffold_posts'] = [S(SLn * i / ns, -Wd / 2 + Wd * j / nt) for i in range(ns + 1) for j in (0, nt)]

json.dump({'colliders': COLL, 'far_stair': PL['far_stair'], 'scaffold_posts': PL.get('scaffold_posts', [])},
          open(os.path.join(REPO, 'src/world/b/core/_site-robinson-lane/props.json'), 'w'), separators=(',', ':'))

# ================================================================== write the .blend
def foliage_material():
    """alpha-MASK (clip), double-sided leafy atlas (shared with the ruggles builders: foliage.py)"""
    m = bpy.data.materials.new('rl_foliage'); m.use_nodes = True
    nt = m.node_tree; b = nt.nodes.get('Principled BSDF')
    img = bpy.data.images.load(FOLIAGE_PNG); img.pack()
    t = nt.nodes.new('ShaderNodeTexImage'); t.image = img
    nt.links.new(t.outputs['Color'], b.inputs['Base Color'])
    rnd = nt.nodes.new('ShaderNodeMath'); rnd.operation = 'ROUND'
    nt.links.new(t.outputs['Alpha'], rnd.inputs[0]); nt.links.new(rnd.outputs[0], b.inputs['Alpha'])
    try: m.surface_render_method = 'DITHERED'
    except Exception: pass
    m.use_backface_culling = False
    b.inputs['Roughness'].default_value = 0.9
    return m


bpy.ops.wm.read_factory_settings(use_empty=True)
TEX = os.path.join(HERE, 'tex')
MATS = {
    'rl_asphalt': material(bpy, TEX, 'rl_asphalt', '#ffffff', 0.95, image='asphalt.jpg'),
    'rl_lawn': material(bpy, TEX, 'rl_lawn', '#ffffff', 0.95, image='lawn.jpg'),
    'rl_mulch': material(bpy, TEX, 'rl_mulch', '#ffffff', 1.0, image='mulch.jpg'),
    'rl_groundcover': material(bpy, TEX, 'rl_groundcover', '#ffffff', 0.95, image='groundcover.jpg'),
    'rl_granite': material(bpy, TEX, 'rl_granite', '#a8a49b', 0.75),
    'rl_concrete': material(bpy, TEX, 'rl_concrete', '#ffffff', 0.9, image='concrete.jpg'),
    'rl_ivy': material(bpy, TEX, 'rl_ivy', '#ffffff', 0.85, image='ivy.jpg'),
    'rl_chain': material(bpy, TEX, 'rl_chain', '#ffffff', 0.5, 0.6, image='chain.png', alpha_tex=True),
    'rl_galv': material(bpy, TEX, 'rl_galv', '#9a9ea0', 0.45, 0.7),
    'rl_black': material(bpy, TEX, 'rl_black', '#1d1f1f', 0.5, 0.5),
    'rl_plywood': material(bpy, TEX, 'rl_plywood', '#b08c60', 0.9),
    'rl_atlas': material(bpy, TEX, 'rl_atlas', '#ffffff', 0.7, image='atlas.png'),
    'rl_decal': material(bpy, TEX, 'rl_decal', '#ffffff', 0.8, image='atlas.png', alpha_tex=True),
    'lamp_rl': material(bpy, TEX, 'lamp_rl', '#e8e4d8', 0.3, emissive='#ffd9a0'),
    'rl_foliage': foliage_material(),
}
os.makedirs(os.path.dirname(OUT), exist_ok=True)
write_blend(bpy, 'site-robinson-lane', 'rl_', MATS, OUT)
