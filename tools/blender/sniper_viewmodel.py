"""Sniper Duel first-person knife rig (original low-poly art), built headless and deterministically.

    blender -b --factory-startup -P tools/blender/sniper_viewmodel.py -- [--clips=M9_deploy,BF_deploy] [--preview=DIR]
            [--no-export] [--frames=10]

Builds: one skinned low-poly arm + cartoon glove (sleeve / cuff / glove materials, rigid 1.0 weights), the three
knives (M9-type bayonet, butterfly knife, karambit; same shapes as the procedural Phase-1 models), the armature
VM_Rig and one action per clip, baked at 100 fps from the shared timing / pose table
assets/modes/sniper/knife-anim.json (the runtime imports the same file for foley timings, windows and tuning).
Exports assets/modes/sniper/sniper-viewmodel.glb + .blend. No randomness, fixed iteration order: re-runs give a
byte-identical GLB (the script prints its sha1).

Coordinates: everything is authored in three.js camera space (x right, y up, -z forward, metres) and converted to
Blender as (x, -z, y); the glTF exporter (+Y up) converts back, so the runtime sees camera space again.
Bone frames (three space): local -Z points along the bone (wrist -> knuckles for the hand), +Y = back of the hand /
nail side, +X = pinky side. Knife frames: -Z = toward the tip, +Y = spine, flats face +-X.

Bone tree:
  Shoulder > Forearm > Hand > {Thumb1 > Thumb2 > ThumbTip*, Index1 > Index2 > Index3 > IndexTip*, Middle1-3, Ring1-3,
  Pinky1-3, Weapon > {M9_Root > M9_BladeBase*, M9_Tip* | SafeHandle_Root > Blade > {BF_BladeBase*, BF_Tip*,
  BiteHandle} | Karambit_Root > KB_BladeBase*, KB_Mid*, KB_Tip*}}            (* = non-deforming socket bones)
"""
import bpy, bmesh, json, math, os, sys, hashlib
from mathutils import Matrix, Vector, Quaternion

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
ANIM = os.environ.get('KNIFE_ANIM') or os.path.join(ROOT, 'assets', 'modes', 'sniper', 'knife-anim.json')
OUT_GLB = os.path.join(ROOT, 'assets', 'modes', 'sniper', 'sniper-viewmodel.glb')
OUT_BLEND = os.path.join(ROOT, 'assets', 'modes', 'sniper', 'sniper-viewmodel.blend')

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
OPT = {}
for a in argv:
    if a.startswith('--'):
        k, _, v = a[2:].partition('=')
        OPT[k] = v if v else True

with open(ANIM, 'r', encoding='utf-8') as fh:
    A = json.load(fh)
FPS = int(A['fps'])
RIG = A['rig']

# ------------------------------------------------------------------------------------------------ math (three space)
D = math.radians
def rx(a): return Matrix.Rotation(a, 4, 'X')
def ry(a): return Matrix.Rotation(a, 4, 'Y')
def rz(a): return Matrix.Rotation(a, 4, 'Z')
def tr(v): return Matrix.Translation(Vector((v[0], v[1], v[2])))
def eul(r):  # [pitch, yaw, roll] degrees, three.js order 'YXZ'
    return ry(D(r[1])) @ rx(D(r[0])) @ rz(D(r[2]))
def axis_rot(axis, deg): return Matrix.Rotation(D(deg), 4, Vector(axis).normalized())
C = Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1)))
Ci = C.inverted()
def to_b(M): return C @ M @ Ci
def vb(v): return Vector((v[0], -v[2], v[1]))
def frame(origin, fwd, up):
    z = -Vector(fwd).normalized()
    y = Vector(up) - z * Vector(up).dot(z)
    if y.length < 1e-6:
        y = Vector((0, 1, 0)) - z * z.y
    y.normalize()
    x = y.cross(z)
    M = Matrix.Identity(4)
    for i in range(3):
        M[i][0], M[i][1], M[i][2], M[i][3] = x[i], y[i], z[i], origin[i]
    return M
def rot3(cols):  # columns -> 4x4
    M = Matrix.Identity(4)
    for c in range(3):
        for r in range(3):
            M[r][c] = cols[c][r]
    return M

S = RIG['knifeScale']
FINGERS = ['Index', 'Middle', 'Ring', 'Pinky']
FING = RIG['fingers']
THUMB = RIG['thumb']
GRIP_BASE = {  # knife frame in hand space before the per-knife grip adjustment
    'M9': rot3([(0, 1, 0), (0, 0, 1), (1, 0, 0)]),   # flats face the palm, tip -> thumb side, edge -> fingers
    'BF': ry(D(90)),                                 # pins along the fingers, handles stack palm -> back of hand
    'KB': Matrix.Identity(4),
}
KNIFE_BONES = {
    'M9': ['M9_Root', 'M9_BladeBase', 'M9_Tip'],
    'BF': ['SafeHandle_Root', 'Blade', 'BF_BladeBase', 'BF_Tip', 'BiteHandle'],
    'KB': ['Karambit_Root', 'KB_BladeBase', 'KB_Mid', 'KB_Tip'],
}
# knife-local points (three space, Phase-1 model coordinates x S, relative to each knife root's pivot)
M9_PIVOT_Z = -0.042                       # balance point, just behind the guard (Phase-1 grip-centre coordinates)
BF_PIN_A = (0.0, -0.0055, -0.05)          # safe-handle pin (Phase-1 knife coordinates)
BF_PIN_B = (0.0, 0.0055, -0.05)           # bite-handle pin
KB_RING = (0.0, 0.06, 0.0)                # ring centre
def sp(p, o=(0, 0, 0)): return (S * (p[0] - o[0]), S * (p[1] - o[1]), S * (p[2] - o[2]))
SOCKETS = {
    'M9_BladeBase': ('M9_Root', sp((0, 0.004, -0.06), (0, 0, M9_PIVOT_Z))),
    'M9_Tip': ('M9_Root', sp((0, 0.006, -0.238), (0, 0, M9_PIVOT_Z))),
    'BF_BladeBase': ('Blade', sp((0, 0, -0.06), BF_PIN_A)),
    'BF_Tip': ('Blade', sp((0, -0.001, -0.156), BF_PIN_A)),
    'KB_BladeBase': ('Karambit_Root', sp((0, -0.05, 0.0), KB_RING)),
    'KB_Mid': ('Karambit_Root', sp((0, -0.12, -0.034), KB_RING)),
    'KB_Tip': ('Karambit_Root', sp((0, -0.126, -0.092), KB_RING)),
}
BITE_IN_BLADE = sp(BF_PIN_B, BF_PIN_A)    # pin B relative to pin A (blade frame, open)

# --------------------------------------------------------------------------------------------------------- pose solve
def solve(p, knife):
    """p: dict of channel values (degrees for angles). Returns {bone: 4x4 world (three space)}."""
    W = {}
    Hm = tr(p['hand']) @ eul(p['rot'])
    W['Hand'] = Hm
    # arm: the forearm continues the hand axis (neutral wrist), pulled a little toward the shoulder anchor; the
    # upper arm reaches back toward the anchor (it slides: the shoulder is off screen)
    Pw = Vector(p['hand'])
    Ps = Vector(RIG['shoulder']) + Vector(p['sh'])
    hb = (Hm.to_3x3() @ Vector((0, 0, 1))).normalized()
    toS = (Ps - Pw).normalized()
    ff = p['ff']
    fdir = (hb * ff + toS * (1 - ff)).normalized()
    E = Pw + fdir * RIG['forearm']
    hy = Hm.to_3x3() @ Vector((0, 1, 0))
    W['Forearm'] = frame(E, -fdir, hy)
    sdir = (Ps - E).normalized()
    Sh = E + sdir * RIG['upperArm']
    W['Shoulder'] = frame(Sh, (E - Sh), W['Forearm'].to_3x3() @ Vector((0, 1, 0)))
    # fingers
    f = p['f']
    spread = p['spread']
    for i, n in enumerate(FINGERS):
        F = FING[n]
        c = f[i + 1]
        B = Hm @ tr(F['base']) @ ry(D(F['yaw'] + spread * F['spread'])) @ rx(D(F['pitch']))
        k = F['curl']
        hook = p['hook'] if n == 'Index' else 0.0
        a1 = c * k[0] - hook * 28
        a2 = c * k[1] + hook * 34
        a3 = c * k[2] + hook * 24
        M1 = B @ rx(D(-a1))
        M2 = M1 @ tr((0, 0, -F['len'][0])) @ rx(D(-a2))
        M3 = M2 @ tr((0, 0, -F['len'][1])) @ rx(D(-a3))
        W[n + '1'], W[n + '2'], W[n + '3'] = M1, M2, M3
    W['IndexTip'] = W['Index3'] @ tr((0, 0, -FING['Index']['len'][2] * RIG['indexTipAt']))
    ct = f[0]
    T = THUMB
    tq = eul(T['rot']).to_quaternion()
    if p['tu'] > 0:  # thumb lifted off the handle, out of the butterfly blade's swing plane
        tq = tq.slerp(eul(T['liftRot']).to_quaternion(), min(1.0, p['tu']))
    TB = Hm @ tr(T['base']) @ tq.to_matrix().to_4x4()
    T1 = TB @ ry(D(-ct * T['curl'][0])) @ rx(D(-ct * T['curl'][1]))
    T2 = T1 @ tr((0, 0, -T['len'][0])) @ rx(D(-ct * T['curl'][2]))
    W['Thumb1'], W['Thumb2'] = T1, T2
    W['ThumbTip'] = T2 @ tr((0, 0, -T['len'][1]))
    # weapon (grip) and the knives
    g = A['grips'][knife]
    Wp = Hm @ tr(g['pos']) @ GRIP_BASE[knife] @ eul(g['rot']) @ tr(p['wg']) @ eul(p['wgr'])
    W['Weapon'] = Wp
    for k in ('M9', 'BF', 'KB'):
        if k == knife:
            solve_knife(W, k, p, Hm, Wp)
        else:
            kp = dict(CHANNELS); kp.update(A['restKnife'][k])
            solve_knife(W, k, kp, Hm, Hm @ tr(A['grips'][k]['pos']) @ GRIP_BASE[k] @ eul(A['grips'][k]['rot']))
    return W

def knife_float(W, Wp, Hm, pivot_local, p, flip_axis):
    """pivot moved by p.wp and turned by p.wf about flip_axis, then p.wr. Default: wp in hand space, flip axis in
    weapon space. Clip option flipSpace 'cam': wp and the flip axis are camera space (an airborne toss whose spin
    plane does not swing with the wrist)."""
    piv = Wp @ Vector(pivot_local)
    if p.get('flipSpace') == 'cam':
        piv = piv + Vector(p['wp'])
        R = axis_rot(flip_axis, p['wf']) @ Wp.to_3x3().to_4x4() @ eul(p['wr'])
    else:
        piv = piv + Hm.to_3x3() @ Vector(p['wp'])
        R = Wp.to_3x3().to_4x4() @ axis_rot(flip_axis, p['wf']) @ eul(p['wr'])
    return tr(piv) @ R

def solve_knife(W, k, p, Hm, Wp):
    if k == 'M9':
        W['M9_Root'] = knife_float(W, Wp, Hm, (0, 0, S * M9_PIVOT_Z), p, p.get('flipAxis', A['flipAxis']['M9']))
    elif k == 'BF':
        root = knife_float(W, Wp, Hm, sp(BF_PIN_A), p, p.get('flipAxis', A['flipAxis']['BF']))
        W['SafeHandle_Root'] = root
        W['Blade'] = root @ rx(D(p['blade']))
        W['BiteHandle'] = W['Blade'] @ tr(BITE_IN_BLADE) @ rx(D(p['bite'] - p['blade']))
    else:
        # karambit: the ring centre IS the index tip socket; the knife turns about the ring axis (its local X),
        # which lies along the distal phalanx
        tip = W['IndexTip']
        R = tip.to_3x3().to_4x4() @ ry(D(90)) @ rx(D(p['spin'])) @ eul(p['wr'])
        W['Karambit_Root'] = tr(tip.to_translation()) @ R
    for s, (par, off) in SOCKETS.items():
        if par in W and s not in W and s in KNIFE_BONES[k]:
            W[s] = W[par] @ tr(off)

# ----------------------------------------------------------------------------------------------- channels / easing
CHANNELS = {  # name: default (overridden by the clip base pose)
    'hand': [0.16, -0.17, -0.38], 'rot': [0, 0, 0], 'sh': [0, 0, 0], 'f': [0, 0, 0, 0, 0], 'spread': 0, 'hook': 0,
    'wg': [0, 0, 0], 'wgr': [0, 0, 0], 'wp': [0, 0, 0], 'wf': 0, 'wr': [0, 0, 0], 'blade': 0, 'bite': 0, 'spin': 0,
    'ff': RIG['forearmFollow'], 'tu': 0,
}
def E(kind, s):
    if kind == 'lin': return s
    if kind == 'in': return s * s * s
    if kind == 'in2': return s * s
    if kind == 'out': return 1 - (1 - s) ** 3
    if kind == 'out2': return 1 - (1 - s) ** 2
    if kind == 'inout': return 4 * s * s * s if s < 0.5 else 1 - (-2 * s + 2) ** 3 / 2
    if kind == 'hard': return s ** 1.7          # arrives fast and stops dead (the lock spring adds the follow-through)
    if kind == 'sout':                          # 'out' from rest: a short s^2 lead-in (first quarter, C1), then the
        return 16 / 3 * s * s if s < 0.25 else 1 - 128 / 81 * (1 - s) ** 3   # cubic settle (peak speed 2.67x mean)
    if kind == 'back':
        c1 = 1.4; c3 = c1 + 1
        return 1 + c3 * (s - 1) ** 3 + c1 * (s - 1) ** 2
    if kind == 'step': return 0.0 if s < 1 else 1.0
    return s
def dE(kind, end):  # derivative of E at s=0 (end=False) / s=1 (end=True), for C1 joins with smooth segments
    h = 1e-4
    if end: return (E(kind, 1) - E(kind, 1 - h)) / h
    return (E(kind, h) - E(kind, 0)) / h

def expand_keys(clip):
    base = dict(CHANNELS)
    for k, v in A['poses'].get(clip.get('base', ''), {}).items():
        base[k] = v
    keys = []
    for key in clip['keys']:
        ch = {}
        tip = None
        if 'pose' in key:
            for name in (key['pose'] if isinstance(key['pose'], list) else [key['pose']]):
                for k, v in A['poses'][name].items():
                    ch[k] = v
                tip = A['poses'][name].get('tip', tip)
        for k, v in key.items():
            if k in CHANNELS:
                ch[k] = v
        if 'krot' in key:
            ch['rot'] = ('krot', key['krot'])
        tip = key.get('tip', tip)
        if tip:  # index-tip IK: {at: ring centre, axis: finger direction (= karambit spin axis), up: back of hand}
            tv = ('tip', tip)
            ch['hand'] = tv; ch['rot'] = tv
        keys.append((float(key['t']), ch, key.get('e', 'smooth'), key.get('stop', False)))
    tracks = {}
    for name in CHANNELS:
        pts = [(t, ch[name], e, stop) for (t, ch, e, stop) in keys if name in ch]
        pts.sort(key=lambda q: q[0])  # stable: authoring order breaks ties
        tracks[name] = pts
    resolve_tip(tracks, base, clip['knife'])
    tracks['rot'] = resolve_krot(tracks['rot'], clip['knife'], base['rot'])
    return base, tracks

def resolve_tip(tracks, base, knife):
    """tip keys -> hand position + ('mat', R): the distal index phalanx points along axis, its tip sits at 'at'"""
    for j, (t, v, e, st) in enumerate(tracks['rot']):
        if not (isinstance(v, tuple) and v[0] == 'tip'):
            continue
        spec = v[1]
        p0 = {n: eval_track(tracks[n], t, base[n]) for n in CHANNELS if n not in ('hand', 'rot')}
        p0['hand'] = [0, 0, 0]; p0['rot'] = [0, 0, 0]
        T0 = solve(p0, knife)['IndexTip']
        a = T0.to_3x3() @ Vector((0, 0, -1)); b = Vector((0, 1, 0))
        d = Vector(spec['axis']); u = Vector(spec.get('up', (0, 0, 1)))
        def fr(x, y):
            x = x.normalized(); y = (y - x * y.dot(x)).normalized()
            return Matrix((x, y, x.cross(y))).transposed()
        R = (fr(d, u) @ fr(a, b).transposed()).to_4x4()
        pos = Vector(spec['at']) - R.to_3x3() @ T0.to_translation()
        tracks['rot'][j] = (t, ('mat', R), e, st)
        for i, (t2, v2, e2, st2) in enumerate(tracks['hand']):
            if v2 is v:
                tracks['hand'][i] = (t2, [round(c, 5) for c in pos], e2, st2)

def yxz(R):
    m = R.to_3x3()
    x = math.asin(-max(-1.0, min(1.0, m[1][2])))
    if abs(m[1][2]) < 0.9999999:
        y = math.atan2(m[0][2], m[2][2]); z = math.atan2(m[1][0], m[1][1])
    else:
        y = math.atan2(-m[2][0], m[0][0]); z = 0.0
    return [math.degrees(x), math.degrees(y), math.degrees(z)]

def resolve_krot(pts, knife, base_rot):
    """keys given as knife orientation (krot: [pitch, yaw, roll] of the knife frame in camera space) -> hand rot.
    Of the two equivalent YXZ solutions, take the one nearest (after unwrapping) to the previous key."""
    g = A['grips'][knife]
    Ginv = (GRIP_BASE[knife] @ eul(g['rot'])).to_3x3().to_4x4().inverted()
    out = []
    prev = list(base_rot)
    for (t, v, e, st) in pts:
        if isinstance(v, tuple) and v and v[0] in ('krot', 'mat'):
            r = yxz(eul(v[1]) @ Ginv if v[0] == 'krot' else v[1])
            alt = [180 - r[0], r[1] + 180, r[2] + 180]
            best = None
            for c in (r, alt):
                c = [a + 360 * round((pv - a) / 360) for a, pv in zip(c, prev)]
                d = sum((a - pv) ** 2 for a, pv in zip(c, prev))
                if best is None or d < best[0]: best = (d, c)
            v = [round(a, 3) for a in best[1]]
        out.append((t, v, e, st))
        prev = v
    return out

def as_list(v): return list(v) if isinstance(v, (list, tuple)) else [v]

def eval_track(pts, t, default):
    if not pts:
        return default
    if t <= pts[0][0]: return pts[0][1]
    if t >= pts[-1][0]: return pts[-1][1]
    i = 0
    while pts[i + 1][0] < t: i += 1
    t0, v0, _, st0 = pts[i]
    t1, v1, e, st1 = pts[i + 1]
    s = (t - t0) / (t1 - t0)
    V0, V1 = as_list(v0), as_list(v1)
    if e != 'smooth':
        u = E(e, s)
        out = [a + (b - a) * u for a, b in zip(V0, V1)]
        return out if isinstance(v0, list) else out[0]
    dt = t1 - t0
    def tangent(j):  # tangent (per second) at key j for a smooth segment
        tj, vj, ej, stj = pts[j]
        if stj: return [0.0] * len(as_list(vj))
        prev = pts[j - 1] if j > 0 else None
        nxt = pts[j + 1] if j + 1 < len(pts) else None
        # join with a non-smooth neighbour segment: take its end velocity
        if j == i and prev is not None and e == 'smooth' and pts[j][2] != 'smooth':
            k = dE(pts[j][2], True); return [(b - a) * k / (tj - prev[0]) for a, b in zip(as_list(prev[1]), as_list(vj))]
        if j == i + 1 and nxt is not None and nxt[2] != 'smooth':
            k = dE(nxt[2], False); return [(b - a) * k / (nxt[0] - tj) for a, b in zip(as_list(vj), as_list(nxt[1]))]
        if prev is None or nxt is None:
            return [0.0] * len(as_list(vj))
        return [(b - a) / (nxt[0] - prev[0]) for a, b in zip(as_list(prev[1]), as_list(nxt[1]))]
    m0, m1 = tangent(i), tangent(i + 1)
    # no overshoot inside a segment (Fritsch-Carlson limiter per component): flat -> flat tangents, wrong-signed
    # tangents dropped, |alpha, beta| kept inside the radius-3 circle. Keeps a long smooth segment next to a short
    # eased one from bulging, and every key is a true extreme of its neighbourhood.
    for c in range(len(V0)):
        d = V1[c] - V0[c]
        if abs(d) < 1e-9:
            m0[c] = m1[c] = 0.0; continue
        al, be = m0[c] * dt / d, m1[c] * dt / d
        al, be = max(0.0, al), max(0.0, be)
        r = math.hypot(al, be)
        if r > 3: al, be = al * 3 / r, be * 3 / r
        m0[c], m1[c] = al * d / dt, be * d / dt
    h00 = 2 * s ** 3 - 3 * s ** 2 + 1; h10 = s ** 3 - 2 * s ** 2 + s; h01 = -2 * s ** 3 + 3 * s ** 2; h11 = s ** 3 - s ** 2
    out = [h00 * a + h10 * dt * ma + h01 * b + h11 * dt * mb for a, b, ma, mb in zip(V0, V1, m0, m1)]
    return out if isinstance(v0, list) else out[0]

def pose_at(clip, base, tracks, t):
    p = {}
    for name, d in CHANNELS.items():
        p[name] = eval_track(tracks[name], t, base[name])
    if 'flipAxis' in clip: p['flipAxis'] = clip['flipAxis']
    if 'flipSpace' in clip: p['flipSpace'] = clip['flipSpace']
    return p

# ------------------------------------------------------------------------------------------------------- mesh kit
def hull(points):
    bm = bmesh.new()
    for q in points:
        bm.verts.new(q)
    res = bmesh.ops.convex_hull(bm, input=list(bm.verts))
    kill = []
    for g in res['geom_interior'] + res['geom_unused']:
        if isinstance(g, bmesh.types.BMVert) and g not in kill:
            kill.append(g)
    if kill:
        bmesh.ops.delete(bm, geom=kill, context='VERTS')
    bm.verts.index_update()
    V = [tuple(v.co) for v in bm.verts]
    F = [tuple(v.index for v in f.verts) for f in bm.faces]
    bm.free()
    return V, F

def ring(c, axis, r, n, phase=0.0, sx=1.0, sy=1.0):
    axis = Vector(axis).normalized()
    ref = Vector((0, 1, 0)) if abs(axis.y) < 0.9 else Vector((1, 0, 0))
    u = axis.cross(ref).normalized(); w = axis.cross(u).normalized()
    return [tuple(Vector(c) + (u * math.cos(phase + 2 * math.pi * i / n) * sx + w * math.sin(phase + 2 * math.pi * i / n) * sy) * r) for i in range(n)]

def capsule(p0, p1, r0, r1, n=6, cap=0.55):
    p0, p1 = Vector(p0), Vector(p1); ax = (p1 - p0).normalized()
    pts = ring(p0, ax, r0, n) + ring(p1, ax, r1, n)
    pts += ring(p0 - ax * r0 * 0.45, ax, r0 * 0.72, n, math.pi / n) + ring(p1 + ax * r1 * 0.45, ax, r1 * 0.72, n, math.pi / n)
    pts += [tuple(p0 - ax * r0 * cap * 1.25), tuple(p1 + ax * r1 * cap * 1.25)]
    return hull(pts)

def cylinder(p0, p1, r0, r1, n=7, phase=0.0):
    p0, p1 = Vector(p0), Vector(p1); ax = (p1 - p0).normalized()
    return hull(ring(p0, ax, r0, n, phase) + ring(p1, ax, r1, n, phase))

def rbox(c, size, bevel):
    cx, cy, cz = c; hx, hy, hz = size[0] / 2, size[1] / 2, size[2] / 2
    pts = []
    for sx in (-1, 1):
        for sy in (-1, 1):
            for sz in (-1, 1):
                pts += [(cx + sx * hx, cy + sy * (hy - bevel), cz + sz * (hz - bevel)),
                        (cx + sx * (hx - bevel), cy + sy * hy, cz + sz * (hz - bevel)),
                        (cx + sx * (hx - bevel), cy + sy * (hy - bevel), cz + sz * hz)]
    return hull(pts)

def box(c, size):
    cx, cy, cz = c; hx, hy, hz = size[0] / 2, size[1] / 2, size[2] / 2
    return hull([(cx + sx * hx, cy + sy * hy, cz + sz * hz) for sx in (-1, 1) for sy in (-1, 1) for sz in (-1, 1)])

def tri_poly(poly):
    """ear clipping (polygon in 2D, any winding) -> triangles as index triples"""
    n = len(poly)
    area = sum(poly[i][0] * poly[(i + 1) % n][1] - poly[(i + 1) % n][0] * poly[i][1] for i in range(n))
    idx = list(range(n)) if area > 0 else list(range(n))[::-1]
    tris = []
    def inside(p, a, b, c):
        def cr(o, u, v): return (u[0] - o[0]) * (v[1] - o[1]) - (u[1] - o[1]) * (v[0] - o[0])
        return cr(a, b, p) >= 0 and cr(b, c, p) >= 0 and cr(c, a, p) >= 0
    guard = 0
    while len(idx) > 3 and guard < 5000:
        guard += 1
        for k in range(len(idx)):
            i0, i1, i2 = idx[k - 1], idx[k], idx[(k + 1) % len(idx)]
            a, b, c = poly[i0], poly[i1], poly[i2]
            if (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) <= 1e-12:
                continue
            if any(inside(poly[j], a, b, c) for j in idx if j not in (i0, i1, i2)):
                continue
            tris.append((i0, i1, i2)); idx.pop(k); break
    if len(idx) == 3: tris.append(tuple(idx))
    return tris

def blade(pts, thick, edge=(), u0=0.0, v0=0.0, edge_k=0.18):
    """extruded 2D outline: pts (u forward, v up) -> x = +-thick/2, y = v + v0, z = -(u + u0). Vertices whose index is
    in `edge` are thinned to edge_k (a sharpened bevel that reads under flat shading)."""
    n = len(pts)
    V = []
    for side in (-1, 1):
        for i, (u, v) in enumerate(pts):
            t = thick / 2 * (edge_k if i in edge else 1.0)
            V.append((side * t, v + v0, -(u + u0)))
    tris = tri_poly(pts)
    F = []
    for a, b, c in tris:
        F.append((a, c, b)); F.append((n + a, n + b, n + c))
    for i in range(n):
        j = (i + 1) % n
        F.append((i, j, n + j, n + i))
    return V, F

def torus(c, axis, R, r, n=10, m=5):
    axis = Vector(axis).normalized()
    ref = Vector((0, 1, 0)) if abs(axis.y) < 0.9 else Vector((1, 0, 0))
    u = axis.cross(ref).normalized(); w = axis.cross(u).normalized()
    V, F = [], []
    for i in range(n):
        a = 2 * math.pi * i / n
        d = u * math.cos(a) + w * math.sin(a)
        for j in range(m):
            b = 2 * math.pi * j / m
            V.append(tuple(Vector(c) + d * (R + r * math.cos(b)) + axis * r * math.sin(b)))
    for i in range(n):
        for j in range(m):
            a0 = i * m + j; a1 = ((i + 1) % n) * m + j; a2 = ((i + 1) % n) * m + (j + 1) % m; a3 = i * m + (j + 1) % m
            F.append((a0, a1, a2, a3))
    return V, F

class MeshAcc:
    def __init__(self): self.V, self.F, self.M, self.G = [], [], [], []
    def add(self, vf, mat, M=None, group=None):
        V, F = vf
        o = len(self.V)
        for v in V:
            q = Vector(v)
            if M is not None: q = M @ q
            self.V.append(vb(q))
            self.G.append(group)
        for f in F:
            self.F.append(tuple(i + o for i in f)); self.M.append(mat)

MATS = {}
def material(name, rgb, metal=0.0, rough=0.6):
    if name in MATS: return MATS[name]
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    bsdf = m.node_tree.nodes.get('Principled BSDF')
    c = tuple(int(rgb[i:i + 2], 16) / 255 for i in (1, 3, 5))
    lin = tuple((x / 12.92) if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c)
    bsdf.inputs['Base Color'].default_value = (*lin, 1.0)
    bsdf.inputs['Metallic'].default_value = metal
    bsdf.inputs['Roughness'].default_value = rough
    m.diffuse_color = (*lin, 1.0)
    MATS[name] = m
    return m

def make_object(name, acc, mat_names, parent=None, skin=False, bone=None):
    me = bpy.data.meshes.new(name)
    me.from_pydata([tuple(v) for v in acc.V], [], acc.F)
    me.update()
    order = []
    for mn in acc.M:
        if mn not in order: order.append(mn)
    order.sort(key=lambda x: mat_names.index(x) if x in mat_names else 99)
    for mn in order: me.materials.append(MATS[mn])
    for poly, mn in zip(me.polygons, acc.M):
        poly.material_index = order.index(mn)
        poly.use_smooth = False
    ob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(ob)
    return ob

# ------------------------------------------------------------------------------------------------------- build
def build():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.fps = FPS; sc.render.fps_base = 1
    for n, (rgb, metal, rough) in A['materials'].items():
        material(n, rgb, metal, rough)
    # rest pose = the "rest" pose of the table (open hand, M9 gripped, BF open, KB on the ring)
    rp = dict(CHANNELS); rp.update(A['poses']['rest'])
    REST = solve(rp, 'M9')
    for k in ('BF', 'KB'):
        Rk = solve(dict(rp, **A['restKnife'][k]), k)
        for b in KNIFE_BONES[k]: REST[b] = Rk[b]
    # armature
    ad = bpy.data.armatures.new('VM_Rig')
    arm = bpy.data.objects.new('VM_Rig', ad)
    sc.collection.objects.link(arm)
    bpy.context.view_layer.objects.active = arm
    arm.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT')
    PARENT = {'Shoulder': None, 'Forearm': 'Shoulder', 'Hand': 'Forearm', 'Weapon': 'Hand',
              'Thumb1': 'Hand', 'Thumb2': 'Thumb1', 'ThumbTip': 'Thumb2', 'IndexTip': 'Index3',
              'M9_Root': 'Weapon', 'M9_BladeBase': 'M9_Root', 'M9_Tip': 'M9_Root',
              'SafeHandle_Root': 'Weapon', 'Blade': 'SafeHandle_Root', 'BF_BladeBase': 'Blade', 'BF_Tip': 'Blade',
              'BiteHandle': 'Blade', 'Karambit_Root': 'Weapon', 'KB_BladeBase': 'Karambit_Root',
              'KB_Mid': 'Karambit_Root', 'KB_Tip': 'Karambit_Root'}
    for n in FINGERS:
        PARENT[n + '1'] = 'Hand'; PARENT[n + '2'] = n + '1'; PARENT[n + '3'] = n + '2'
    order = ['Shoulder', 'Forearm', 'Hand', 'Thumb1', 'Thumb2', 'ThumbTip']
    for n in FINGERS: order += [n + '1', n + '2', n + '3'] + (['IndexTip'] if n == 'Index' else [])
    order += ['Weapon', 'M9_Root', 'M9_BladeBase', 'M9_Tip', 'SafeHandle_Root', 'Blade', 'BF_BladeBase', 'BF_Tip',
              'BiteHandle', 'Karambit_Root', 'KB_BladeBase', 'KB_Mid', 'KB_Tip']
    SOCK = {'ThumbTip', 'IndexTip', 'M9_BladeBase', 'M9_Tip', 'BF_BladeBase', 'BF_Tip', 'KB_BladeBase', 'KB_Mid', 'KB_Tip'}
    LEN = {'Shoulder': RIG['upperArm'], 'Forearm': RIG['forearm'], 'Hand': 0.08, 'Weapon': 0.05}
    for n in order:
        eb = ad.edit_bones.new(n)
        eb.head = (0, 0, 0); eb.tail = (0, LEN.get(n, 0.012 if n in SOCK else 0.025), 0)
        eb.matrix = to_b(REST[n])
        eb.use_deform = n not in SOCK and n not in ('Weapon',) and not any(n in KNIFE_BONES[k] for k in KNIFE_BONES)
        if PARENT[n]: eb.parent = ad.edit_bones[PARENT[n]]
        eb.use_connect = False
    bpy.ops.object.mode_set(mode='OBJECT')
    # ---- arm mesh (skinned, rigid weights): sleeve / cuff / glove
    acc = MeshAcc()
    up, fo = RIG['upperArm'], RIG['forearm']
    acc.add(cylinder((0, 0, 0.02), (0, 0, -up - 0.01), 0.05, 0.046, 7), 'sleeve', REST['Shoulder'], 'Shoulder')
    acc.add(cylinder((0, 0, 0.03), (0, 0, -fo + 0.035), 0.046, 0.036, 7, 0.2), 'sleeve', REST['Forearm'], 'Forearm')
    acc.add(cylinder((0, 0, -fo + 0.045), (0, 0, -fo + 0.012), 0.044, 0.044, 7, 0.2), 'cuff', REST['Forearm'], 'Forearm')
    # glove: palm, wrist band, fingers, thumb
    P = RIG['palm']
    acc.add(rbox(P['c'], P['size'], P['bevel']), 'glove', REST['Hand'], 'Hand')
    acc.add(cylinder((0, -0.002, 0.016), (0, -0.002, -0.012), 0.036, 0.034, 8), 'glove', REST['Hand'], 'Hand')
    for n in FINGERS:
        F = FING[n]
        r = F['r']
        L = F['len']
        acc.add(capsule((0, 0, 0.004), (0, 0, -L[0]), r * 1.04, r, 6), 'glove', REST[n + '1'], n + '1')
        acc.add(capsule((0, 0, 0.0), (0, 0, -L[1]), r * 0.98, r * 0.95, 6), 'glove', REST[n + '2'], n + '2')
        acc.add(capsule((0, 0, 0.0), (0, 0, -L[2] + r * 0.35), r * 0.94, r * 0.86, 6), 'glove', REST[n + '3'], n + '3')
    T = THUMB
    acc.add(capsule((0, 0, 0.006), (0, 0, -T['len'][0]), T['r'] * 1.12, T['r'], 6), 'glove', REST['Thumb1'], 'Thumb1')
    acc.add(capsule((0, 0, 0.0), (0, 0, -T['len'][1] + T['r'] * 0.4), T['r'] * 0.98, T['r'] * 0.88, 6), 'glove', REST['Thumb2'], 'Thumb2')
    armob = make_object('Arm', acc, ['sleeve', 'cuff', 'glove'])
    for b in order:
        armob.vertex_groups.new(name=b)
    groups = {}
    for i, g in enumerate(acc.G): groups.setdefault(g, []).append(i)
    for g, idx in groups.items():
        armob.vertex_groups[g].add(idx, 1.0, 'REPLACE')
    armob.parent = arm
    mod = armob.modifiers.new('Armature', 'ARMATURE'); mod.object = arm
    # ---- knives (rigid, parented to their bones; built in knife-local coordinates)
    def knife_obj(name, acc, bone, mats):
        ob = make_object(name, acc, mats)
        ob.parent = arm; ob.parent_type = 'BONE'; ob.parent_bone = bone
        bpy.context.view_layer.update()
        ob.matrix_world = to_b(REST[bone]) @ Matrix.Identity(4)   # mesh verts are bone-local (already in Blender axes)
        return ob
    def kacc(): return MeshAcc()
    # M9 (pivot at the balance point)
    a = kacc(); o = (0, 0, M9_PIVOT_Z)
    def K(vf):  # Phase-1 knife coordinates -> scaled, relative to the current knife root pivot `o`
        V, F = vf
        return [sp(v, o) for v in V], F
    saw = []
    for i in range(6):
        x = 0.105 - i * 0.013
        saw += [(x, 0.0165), (x - 0.0065, 0.021)]
    pts = [(0, -0.014), (0.115, -0.0165), (0.158, -0.006), (0.182, 0.006), (0.14, 0.0165)] + saw + [(0.025, 0.0165), (0, 0.015)]
    a.add(K(blade(pts, 0.005, edge={1, 2, 3}, u0=0.058, v0=0.004)), 'steel')
    a.add(K(box((0, -0.004, -0.13), (0.0085, 0.006, 0.13))), 'steelDark')
    a.add(K(rbox((0, 0.004, -0.052), (0.02, 0.07, 0.014), 0.003)), 'black')
    a.add(K(cylinder((-0.011, 0.045, -0.052), (0.011, 0.045, -0.052), 0.0075, 0.0075, 6)), 'black')
    gr = RIG['m9GripR']
    a.add(K(cylinder((0, 0, -0.047), (0, 0, 0.043), gr * 1.03, gr * 0.97, 6)), 'olive')
    for i in range(4):
        z = -0.03 + i * 0.02
        a.add(K(cylinder((0, 0, z - 0.003), (0, 0, z + 0.003), gr * 1.1, gr * 1.1, 6)), 'black')
    a.add(K(rbox((0, 0.002, 0.051), (0.024, 0.029, 0.018), 0.004)), 'steelDark')
    knife_obj('Knife_M9', a, 'M9_Root', ['steel', 'steelDark', 'black', 'olive'])
    # butterfly: three parts about the pins
    o = BF_PIN_A
    a = kacc()
    a.add(K(blade([(0, -0.0105), (0.075, -0.0105), (0.108, -0.001), (0.088, 0.0105), (0.012, 0.0105), (0, 0.008)], 0.004, edge={1, 2}, u0=0.054)), 'steel')
    a.add(K(rbox((0, 0, -0.048), (0.006, 0.024, 0.014), 0.002)), 'steelDark')
    knife_obj('Knife_BF_Blade', a, 'Blade', ['steel', 'steelDark'])
    def handle(ypin, mat, latch):
        h = kacc()
        def H(vf):  # handle meshes are authored relative to their own pin
            V, F = vf
            return [sp(v) for v in V], F
        L = RIG['bfHandle']
        h.add(H(box((0, 0.0036 if ypin > 0 else -0.0036, L / 2), (0.012, 0.0026, L))), mat)
        h.add(H(rbox((0, 0, L - 0.004), (0.013, 0.0095, 0.012), 0.003)), mat)
        h.add(H(box((0.005, 0, L / 2 + 0.002), (0.004, 0.0078, L - 0.008))), mat)
        h.add(H(box((-0.005, 0, L / 2 + 0.002), (0.004, 0.0078, L - 0.008))), mat)
        h.add(H(cylinder((-0.008, 0, 0), (0.008, 0, 0), 0.004, 0.004, 6)), 'gold')
        if latch: h.add(H(box((0, 0.009, L - 0.006), (0.008, 0.005, 0.026))), 'gold')
        return h
    knife_obj('Knife_BF_Safe', handle(BF_PIN_A[1], 'teal', False), 'SafeHandle_Root', ['teal', 'gold'])
    knife_obj('Knife_BF_Bite', handle(BF_PIN_B[1], 'purple', True), 'BiteHandle', ['purple', 'gold'])
    # karambit (pivot = ring centre)
    o = KB_RING
    a = kacc()
    kp = [(-0.012, -0.044), (-0.015, -0.072), (-0.006, -0.1), (0.018, -0.124), (0.055, -0.136), (0.094, -0.126), (0.062, -0.114), (0.036, -0.099), (0.02, -0.08), (0.013, -0.06), (0.013, -0.044)]
    a.add(K(blade(kp, 0.0045, edge={5, 6, 7, 8, 9}, u0=0.0)), 'steel')
    a.add(K(rbox((0, -0.002, 0.0), (0.015, 0.082, 0.022), 0.003)), 'red')
    a.add(K(rbox((0, -0.042, 0.0), (0.017, 0.012, 0.026), 0.002)), 'black')
    a.add(K(torus((0, 0.06, 0.0), (1, 0, 0), 0.022, 0.0065, 10, 5)), 'black')
    for i in range(3):
        a.add(K(box((0, -0.025 + i * 0.022, 0), (0.016, 0.004, 0.023))), 'black')
    knife_obj('Knife_KB', a, 'Karambit_Root', ['steel', 'red', 'black'])
    return arm, REST, order, PARENT

# ------------------------------------------------------------------------------------------------------- bake
def bake(arm, clips, order, PARENT):
    pb = arm.pose.bones
    rest = {b.name: b.matrix_local.copy() for b in arm.data.bones}
    for b in pb:
        b.rotation_mode = 'QUATERNION'
    arm.animation_data_create()
    stats = {}
    for cname in clips:
        clip = A['clips'][cname]
        knife = clip['knife']
        base, tracks = expand_keys(clip)
        N = int(round(clip['dur'] * FPS))
        frames = []
        for fi in range(N + 1):
            t = fi / FPS
            p = pose_at(clip, base, tracks, t)
            W = solve(p, knife)
            frames.append((p, W))
        stats[cname] = analyse(cname, clip, frames)
        act = bpy.data.actions.new(cname)
        arm.animation_data.action = act
        prevq = {}
        for b in order:
            loc_k = [[], [], []]; rot_k = [[], [], [], []]
            for fi, (p, W) in enumerate(frames):
                Pb = to_b(W[b])
                par = PARENT[b]
                if par:
                    Pp = to_b(W[par])
                    basis = (rest[par].inverted() @ rest[b]).inverted() @ (Pp.inverted() @ Pb)
                else:
                    basis = rest[b].inverted() @ Pb
                loc, q, _ = basis.decompose()
                if b in prevq and prevq[b].dot(q) < 0: q.negate()
                prevq[b] = q.copy()
                for i in range(3): loc_k[i] += [fi, loc[i]]
                for i in range(4): rot_k[i] += [fi, q[i]]
            prevq.pop(b, None)
            for path, data in (('location', loc_k), ('rotation_quaternion', rot_k)):
                for i, co in enumerate(data):
                    fc = act.fcurve_ensure_for_datablock(arm, f'pose.bones["{b}"].{path}', index=i, group_name=b)
                    fc.keyframe_points.add(len(co) // 2)
                    fc.keyframe_points.foreach_set('co', co)
                    fc.keyframe_points.foreach_set('interpolation', [1] * (len(co) // 2))  # LINEAR
                    fc.update()
        tr_ = arm.animation_data.nla_tracks.new(); tr_.name = cname
        tr_.strips.new(cname, 0, act); tr_.mute = True
        arm.animation_data.action = None
    return stats

CLEAR_HZ = 600  # blade / finger clearance is checked on a finer grid than the bake: a spinning blade moves fast

def analyse(cname, clip, frames):
    """bake-time sanity numbers: blade/finger clearance (CLEAR_HZ grid), karambit ring error, event metric frames"""
    knife = clip['knife']
    base_, tracks_ = expand_keys(clip)
    fine = [solve(pose_at(clip, base_, tracks_, i / CLEAR_HZ), knife) for i in range(int(round(clip['dur'] * CLEAR_HZ)) + 1)]
    blade_pts = {'M9': ['M9_BladeBase', 'M9_Tip'], 'BF': ['BF_BladeBase', 'BF_Tip'], 'KB': ['KB_BladeBase', 'KB_Mid', 'KB_Tip']}[knife]
    caps = []
    for n in FINGERS:
        r = FING[n]['r']
        caps += [(n + '1', n + '2', r), (n + '2', n + '3', r)]
    caps += [('Thumb1', 'Thumb2', THUMB['r']), ('Thumb2', 'ThumbTip', THUMB['r'])]
    def seg_d(p, a, b):
        ab = b - a; t = max(0.0, min(1.0, (p - a).dot(ab) / max(1e-12, ab.dot(ab))))
        return (a + ab * t - p).length
    minc = (9.0, -1, '')
    ringerr = 0.0
    th = math.tan(math.radians(28))
    def scr(q):  # normalised screen coords (|x|,|y| <= 1 on screen) or None behind the camera
        return None if q.z > -0.02 else (q.x / -q.z / (th * 16 / 9), q.y / -q.z / th)
    near = (9.0, -1)
    armbad = []
    for fi, (p, W) in enumerate(frames):
        # framing: the shoulder joint stays off screen; the elbow may show only below / right of the wrist
        sh, el, hd = scr(W['Shoulder'].to_translation()), scr(W['Forearm'].to_translation()), scr(W['Hand'].to_translation())
        bad = sh is not None and abs(sh[0]) < 1 and abs(sh[1]) < 1
        if el is not None and hd is not None and abs(el[0]) < 1 and abs(el[1]) < 1:
            bad = bad or el[0] < hd[0] - 0.08 or el[1] > hd[1] + 0.08
        if bad: armbad.append(fi / FPS)
        for s_ in blade_pts:
            q = W[s_].to_translation()
            if q.length < near[0]: near = (q.length, fi)
        if knife == 'KB':
            ringerr = max(ringerr, (W['Karambit_Root'].to_translation() - W['IndexTip'].to_translation()).length)
    for fi, W in enumerate(fine):
        # sample the blade line (8 points between consecutive sockets)
        pts = [W[s_].to_translation() for s_ in blade_pts]
        samples = []
        for i in range(len(pts) - 1):
            for k in range(8): samples.append(pts[i].lerp(pts[i + 1], k / 7))
        for a, b, r in caps:
            A_, B_ = W[a].to_translation(), W[b].to_translation()
            for q in samples:
                d = seg_d(q, A_, B_) - r
                if d < minc[0]: minc = (d, fi / CLEAR_HZ * FPS, a)
    ev = []
    for e in clip.get('events', []):
        tv = metric_time(e.get('metric'), clip, frames)
        ev.append([e['snd'], e['t'], None if tv is None else round(tv, 4), None if tv is None else round((tv - e['t']) * 60, 2)])
    return {'frames': len(frames), 'minClearance_mm': round(minc[0] * 1000, 2), 'at': [round(minc[1] / FPS, 4), minc[2]],
            'ringErr_mm': round(ringerr * 1000, 4), 'bladeNearCam_mm': [round(near[0] * 1000), near[1] / FPS],
            'armBad': [len(armbad)] + ([armbad[0], armbad[-1]] if armbad else []), 'events': ev}

def rel_angle(Wa, Wb):
    q = (Wa.to_3x3().inverted() @ Wb.to_3x3()).to_quaternion()
    return math.degrees(2 * math.acos(min(1.0, abs(q.w))))

def metric_time(m, clip, frames):
    """first 60 Hz frame (from the 100 fps solver frames, linearly picked) at which the metric holds"""
    if not m: return None
    n60 = int(clip['dur'] * 60 + 1e-6)
    def W_at(t):
        f = min(len(frames) - 1, int(round(t * FPS)))
        return frames[f][1]
    if m['type'] == 'rel':
        ref = W_at(clip['dur'])
        r0 = ref[m['a']].inverted() @ ref[m['b']]
    prev = None
    for i in range(n60 + 1):
        t = i / 60
        W = W_at(t)
        ok = False
        if t + 1e-9 < m.get('after', 0):
            prev = W; continue
        if m['type'] == 'angle':
            a = rel_angle(W[m['a']], W[m['b']])
            ok = (a <= m['le']) if 'le' in m else (a >= m['ge'])
        elif m['type'] == 'rel':
            r = W[m['a']].inverted() @ W[m['b']]
            ok = (r.to_translation() - r0.to_translation()).length < 0.0015 and rel_angle(r, r0) < 2
        elif m['type'] == 'speed' and prev is not None:
            a1 = (prev[m['a']].to_3x3().inverted() @ prev[m['b']].to_3x3()).to_quaternion()
            a2 = (W[m['a']].to_3x3().inverted() @ W[m['b']].to_3x3()).to_quaternion()
            ok = math.degrees(a1.rotation_difference(a2).angle) * 60 >= m['ge']
            if ok: return t - 1 / 120   # a finite-difference speed belongs to the middle of its frame interval
        elif m['type'] == 'onscreen':
            p = W[m['bone']].to_translation()
            th = math.tan(math.radians(28))
            ok = p.z < 0 and abs(p.y / -p.z) <= th and abs(p.x / -p.z) <= th * 16 / 9
        prev = W
        if ok: return t
    return None

# ------------------------------------------------------------------------------------------------------- preview
def apply_pose(arm, W, PARENT):
    rest = {b.name: b.matrix_local for b in arm.data.bones}
    for pbn in arm.pose.bones:
        b = pbn.name
        Pb = to_b(W[b]); par = PARENT[b]
        if par:
            basis = (rest[par].inverted() @ rest[b]).inverted() @ (to_b(W[par]).inverted() @ Pb)
        else:
            basis = rest[b].inverted() @ Pb
        pbn.matrix_basis = basis
    bpy.context.view_layer.update()

def look_at_b(cam, eye3, tgt3):
    eye, tgt = vb(eye3), vb(tgt3)
    d = (tgt - eye).normalized()
    cam.location = eye
    cam.rotation_mode = 'QUATERNION'
    cam.rotation_quaternion = d.to_track_quat('-Z', 'Y')

def preview_setup():
    sc = bpy.context.scene
    cams = {}
    for name in ('Game', 'Over'):
        cam = bpy.data.objects.new('Cam' + name, bpy.data.cameras.new('Cam' + name))
        sc.collection.objects.link(cam)
        cam.data.sensor_fit = 'VERTICAL'; cam.data.clip_start = 0.01
        cams[name] = cam
    cams['Game'].data.angle_y = D(56); cams['Game'].rotation_euler = (D(90), 0, 0)
    cams['Over'].data.angle_y = D(50); look_at_b(cams['Over'], (0.62, 0.22, -0.05), (0.08, -0.14, -0.36))
    sc.render.engine = 'BLENDER_WORKBENCH'
    sc.display.shading.light = 'STUDIO'; sc.display.shading.color_type = 'MATERIAL'
    sc.display.shading.show_object_outline = True
    sc.render.resolution_x = 448; sc.render.resolution_y = 252
    sc.world = bpy.data.worlds.new('w'); sc.world.color = (0.55, 0.7, 0.85)
    return cams

def preview_frame(cams, knife, fn, W=None):
    sc = bpy.context.scene
    if OPT.get('close') and W is not None:  # close-ups around the fist: palm side, thumb side, knuckle side
        H = W['Hand']; c = H @ Vector((0.0, -0.02, -0.06))
        for name, d in (('C1', (0, -1, 0.15)), ('C2', (-1, 0.25, 0.1)), ('C3', (0.1, 0.35, -1))):
            if name not in cams:
                cam = bpy.data.objects.new('Cam' + name, bpy.data.cameras.new('Cam' + name))
                sc.collection.objects.link(cam); cam.data.sensor_fit = 'VERTICAL'; cam.data.clip_start = 0.005
                cam.data.angle_y = D(44); cams[name] = cam
            e = c + (H.to_3x3() @ Vector(d)).normalized() * 0.3
            look_at_b(cams[name], e, c)
    vis = {'M9': ['Knife_M9'], 'BF': ['Knife_BF_Blade', 'Knife_BF_Safe', 'Knife_BF_Bite'], 'KB': ['Knife_KB']}
    for k, names in vis.items():
        for n in names:
            bpy.data.objects[n].hide_render = k != knife
    out = []
    for name in (('Game', 'Over', 'C1', 'C2', 'C3') if OPT.get('close') else ('Game', 'Over')):
        sc.camera = cams[name]
        sc.render.filepath = fn + '_' + name + '.png'
        bpy.ops.render.render(write_still=True)
        out.append(sc.render.filepath)
    return out

def preview(arm, PARENT, clips, outdir, nframes):
    os.makedirs(outdir, exist_ok=True)
    cams = preview_setup()
    jobs = []
    for name in (OPT['poses'].split(',') if OPT.get('poses') else []):
        pose = A['poses'][name]
        knife = pose.get('knife', name.split('_')[0] if name.split('_')[0] in ('M9', 'BF', 'KB') else 'M9')
        p = dict(CHANNELS); p.update(pose)
        jobs.append((name, knife, [(0.0, p)]))
    for cname in clips:
        clip = A['clips'][cname]
        base, tracks = expand_keys(clip)
        times = OPT.get('times')
        tl = [float(x) for x in times.split(',')] if times else [round(clip['dur'] * i / (nframes - 1), 4) for i in range(nframes)]
        jobs.append((cname, clip['knife'], [(t, pose_at(clip, base, tracks, t)) for t in tl]))
    for name, knife, frames in jobs:
        rows = []
        for i, (t, p) in enumerate(frames):
            W = solve(p, knife)
            apply_pose(arm, W, PARENT)
            rows.append(preview_frame(cams, knife, os.path.join(outdir, f'{name}_{i:02d}'), W) + [t])
        with open(os.path.join(outdir, f'{name}.txt'), 'w') as fh:
            fh.write('\n'.join(' '.join(r[:-1]) + f' {r[-1]:.3f}' for r in rows))

# ------------------------------------------------------------------------------------------------------- main
def main():
    arm, REST, order, PARENT = build()
    clips = list(A['clips'].keys())
    if OPT.get('clips'):
        clips = [c for c in OPT['clips'].split(',') if c in A['clips']]
    if OPT.get('dump'):  # --dump=CLIP@T[,CLIP@T..]: hand-space bone positions + channel values (debug)
        for spec in OPT['dump'].split(','):
            cn, _, tt = spec.partition('@')
            clip = A['clips'][cn]; base, tracks = expand_keys(clip)
            p = pose_at(clip, base, tracks, float(tt)); W = solve(p, clip['knife'])
            Hi = W['Hand'].inverted()
            print('DUMP', spec, json.dumps({k: (v if not isinstance(v, float) else round(v, 3)) for k, v in p.items()}))
            for b_, M in W.items():
                q = Hi @ M.to_translation()
                print('DUMP', spec, b_, [round(c, 4) for c in q], 'cam', [round(c, 4) for c in M.to_translation()])
        return
    if OPT.get('preview'):  # stills straight from the solver (no bake): fast pose iteration
        for c in clips:
            clip = A['clips'][c]; base, tracks = expand_keys(clip)
            fr = [(None, solve(pose_at(clip, base, tracks, i / FPS), clip['knife'])) for i in range(int(round(clip['dur'] * FPS)) + 1)]
            print('CLIP', c, json.dumps(analyse(c, clip, fr)))
        if not OPT.get('analyse'):
            preview(arm, PARENT, clips if OPT.get('clips') else [], OPT['preview'], int(OPT.get('frames', 10)))
        return
    stats = bake(arm, clips, order, PARENT)
    for c in clips:
        print('CLIP', c, json.dumps(stats[c]))
    if OPT.get('no-export'):
        return
    sc = bpy.context.scene
    sc.frame_set(0)
    for ob in sc.objects: ob.hide_render = False
    bpy.ops.export_scene.gltf(
        filepath=OUT_GLB, export_format='GLB', export_yup=True, export_apply=False, export_extras=False,
        export_cameras=False, export_lights=False, export_texcoords=False, export_normals=True, export_materials='EXPORT',
        export_skins=True, export_def_bones=False, export_animations=True, export_animation_mode='ACTIONS',
        export_force_sampling=True, export_frame_step=1, export_optimize_animation_size=True,
        export_anim_single_armature=True, export_reset_pose_bones=True)
    bpy.context.preferences.filepaths.save_version = 0  # no .blend1 backup next to the asset
    bpy.ops.wm.save_as_mainfile(filepath=OUT_BLEND, compress=True)
    with open(OUT_GLB, 'rb') as fh:
        print('GLB', OUT_GLB, os.path.getsize(OUT_GLB), 'sha1', hashlib.sha1(fh.read()).hexdigest())

main()
