"""Butterfly knife (balisong) viewmodel: original low-poly art and a hinge-correct rig, owned by the butterfly module.

    blender -b --factory-startup -P tools/blender/knives/butterfly.py -- [--clips=BF_deploy] [--preview=DIR] ...
            [--bfprobe=BF_idle@0,BF_inspect@1.2]   composition of single frames (same rules as composition.js)
            [--bftl=BF_deploy,BF_inspect]          blade-tip / box timeline per clip (like the harness timelines)
            [--bfclear]                            blade / handles vs fingers, thumb, palm, wrist per clip

Arm, glove, pose solver, bake and export come from vm_common.py (shared, read-only). This script defines the knife:
its bones under 'Weapon', its sockets, how its bones follow the channels (solve_knife) and its mesh (build_knife).
Data: assets/modes/sniper/knives/butterfly/anim.json (merged over arm-base.json).
Output: assets/modes/sniper/knives/butterfly/butterfly.glb (+ butterfly.blend).

Hinges, as on a real balisong: the blade's tang carries two pivot pins side by side across the blade, the safe pin
near the spine and the bite pin near the edge. Each handle turns about its own pin, in the blade's plane, through its
own side only (the safe handle around the spine, the bite handle around the edge), between 0 degrees (open: pointing
at the butt) and 180 degrees (closed: lying along the blade, the blade nested in the slot between its liners). The two
handles therefore never cross each other or the blade, whatever the keys say (the angles are clamped to 0..180).
Bones (knife frame: x = pin axis = blade flat normal, +y = spine, -z = toward the tip):
    Weapon > Butterfly_Root   the tang (origin midway between the pins): the pins are fixed in this frame, so every
                              child's local transform is a pure turn about its own pin and a cross-fade can never
                              pull a hinge apart
             > Pivot_Blade    the blade (static on the tang) > BF_BladeBase*, BF_Tip* (sockets)
             > Pivot_Safe     on the safe pin, turns about x by -safeClose
             > Pivot_Bite     on the bite pin, turns about x by +biteClose > Latch (on the bite handle's butt, turns about x)
Channels (degrees, besides vm_common's): safeClose / biteClose = safe / bite handle closure (0 open .. 180 closed), hold = the
handle the hand holds (0 safe, 1 bite; switch it only while both handles are open, where both give the same pose),
latch = latch swing (0 folded into the bite handle's slot). The hand holds the held handle GRIP_Z from its pin, on
the seam between the two handles (open); Butterfly_Root follows from the hinge chain.
"""
import os, sys, math, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
import vm_common as vc
from vm_common import tr, rx, ry, rz, eul, D, sp, knife_float, Matrix, Vector

KEY, ID = 'BF', 'butterfly'
ANIM = os.path.join(vc.ROOT, 'assets', 'modes', 'sniper', 'knives', 'butterfly', 'anim.json')
OUT_GLB = os.path.join('assets', 'modes', 'sniper', 'knives', 'butterfly', 'butterfly.glb')
vc.init(ANIM, KEY)

# ---------------------------------------------------------------------------------------------- model (metres, x S)
PIN_Y = 0.0066                 # pins at (0, +-PIN_Y, 0) of the tang frame: safe (spine side) / bite (edge side)
HW = 0.0124                    # handle width (y), centred on its own pin, so a 180-degree turn keeps its footprint
HR = HW / 2                    # rounded head radius (the head turns in place about the pin)
HL = 0.114                     # pin -> butt
LIN = (0.0019, 0.0039)         # liner |x| range; the slot |x| < 0.0019 takes the 0.0032 blade when closed
SCL = (0.0039, 0.0057)         # scale (outer plate) |x| range
BT = 0.0032                    # blade thickness
GRIP_Z = 0.047                 # the fist holds the handles this far from the pins (toward the butt)
LATCH = (0.0, 0.0, HL - 0.0045)  # latch pivot on the bite handle (handle frame)
LATCH_L = 0.0205
TIP = (0.0, 0.0012, -0.0985)
BASE = (0.0, 0.0, -0.016)
# blade outline (u toward the tip, v toward the spine), tang frame
BLADE_OUTLINE = [(-0.0072, -0.0094), (-0.0045, -0.0116), (0.004, -0.0123), (0.0105, -0.0119), (0.0132, -0.0099),
                 (0.0165, -0.0101), (0.034, -0.0103), (0.062, -0.0094), (0.083, -0.0062), (-TIP[2], TIP[1]),
                 (0.084, 0.0068), (0.062, 0.0098), (0.016, 0.0108), (0.006, 0.0123), (-0.0045, 0.0116),
                 (-0.0072, 0.0094)]
BLADE_EDGE = {6, 7, 8, 9, 10}  # cutting edge, tip and swedge: thinned (reads as a grind under flat shading)

# knife frame in hand space: tip -> thumb / index side (-X), butt -> pinky side (+X), pin axis -> back of the hand
# (+Y: the flats lie against the palm, so the blade and handles turn in a plane parallel to the palm), spine -> wrist
# (+Z: the safe handle sits on the wrist side, the bite handle and the edge face the knuckles). With the fingers
# straightened and the knife pinched a little off the palm, every handle / blade swing passes in front of the palm.
GRIP_BASE = vc.rot3([(0, 1, 0), (0, 0, 1), (1, 0, 0)])
BONES = [('Butterfly_Root', 'Weapon', 0, False),
         ('Pivot_Blade', 'Butterfly_Root', 0.03, False),
         ('BF_BladeBase', 'Pivot_Blade', 0, True), ('BF_Tip', 'Pivot_Blade', 0, True),
         ('Pivot_Safe', 'Butterfly_Root', 0.03, False),
         ('Pivot_Bite', 'Butterfly_Root', 0.03, False),
         ('Latch', 'Pivot_Bite', 0.015, False)]
SOCKETS = [('BF_BladeBase', 'Pivot_Blade', sp(BASE)), ('BF_Tip', 'Pivot_Blade', sp(TIP))]
BLADE_PTS = ['BF_BladeBase', 'BF_Tip']
CHANNELS = {'safeClose': 0.0, 'biteClose': 0.0, 'hold': 0.0, 'latch': 0.0}


def _clamp(v, a, b): return max(a, min(b, v))


def handle_frames(a_s, a_b):
    """safe / bite handle frames in the tang frame (pin at the origin, the open handle runs along +z)"""
    return tr(sp((0, PIN_Y, 0))) @ rx(D(-a_s)), tr(sp((0, -PIN_Y, 0))) @ rx(D(a_b))


def _mix(A, B, h):
    la, ra, _ = A.decompose(); lb, rb, _ = B.decompose()
    return Matrix.LocRotScale(la.lerp(lb, h), ra.slerp(rb, h), None)


GRIP_S = tr(sp((0, -PIN_Y, GRIP_Z)))   # grip point in the safe handle's frame (the seam side when open)
GRIP_B = tr(sp((0, PIN_Y, GRIP_Z)))    # grip point in the bite handle's frame


def solve_knife(W, p, Hm, Wp):
    Ms, Mb = handle_frames(_clamp(p['safeClose'], 0.0, 180.0), _clamp(p['biteClose'], 0.0, 180.0))
    G = knife_float(W, Wp, Hm, (0, 0, 0), p, p.get('flipAxis', vc.A['flipAxis'][KEY]))  # grip frame (+ floats)
    h = _clamp(p['hold'], 0.0, 1.0)
    Rs = G @ (Ms @ GRIP_S).inverted()
    Rb = G @ (Mb @ GRIP_B).inverted()
    root = Rs if h <= 1e-6 else Rb if h >= 1 - 1e-6 else _mix(Rs, Rb, h)
    W['Butterfly_Root'] = root
    W['Pivot_Blade'] = root.copy()
    W['Pivot_Safe'] = root @ Ms
    W['Pivot_Bite'] = root @ Mb
    W['Latch'] = W['Pivot_Bite'] @ tr(sp(LATCH)) @ rx(D(-p['latch']))  # + swings toward the safe handle when closed


# --------------------------------------------------------------------------------------------------------- meshes
def _arc(cz, cy, r, a0, a1, n):
    return [(cz + r * math.cos(math.radians(a0 + (a1 - a0) * i / n)), cy + r * math.sin(math.radians(a0 + (a1 - a0) * i / n))) for i in range(n + 1)]


def _handle_outline():  # (z, y): round head about the pin, square butt with small chamfers
    c = 0.0022
    return _arc(0.0, 0.0, HR, 90, 270, 6) + [(HL - c, -HR), (HL, -HR + c), (HL, HR - c), (HL - c, HR)]


def _stadium(z0, z1, r, n=4):  # (z, y) rounded bar from z0 to z1, half width r
    return _arc(z0 + r, 0.0, r, 90, 270, n) + _arc(z1 - r, 0.0, r, -90, 90, n)


def build_knife(kit):
    def Sc(vf, off=(0.0, 0.0, 0.0)):  # model coordinates (+ offset) -> scaled
        Vs, Fs = vf
        return [sp((v[0] + off[0], v[1] + off[1], v[2] + off[2])) for v in Vs], Fs

    def plate(zy, x0, x1):  # (z, y) outline extruded along x from x0 to x1
        V, F = kit.blade([(-z, y) for (z, y) in zy], abs(x1 - x0))
        xc = (x0 + x1) / 2
        return [(v[0] + xc, v[1], v[2]) for v in V], F

    def bevel_plate(inner, outer, x0, x1):  # convex outlines: `inner` at x0 (against the liner), `outer` at x1
        return kit.hull([(x0, y, z) for (z, y) in inner] + [(x1, y, z) for (z, y) in outer])

    # ---- blade (Pivot_Blade = tang frame)
    a = kit.MeshAcc()
    a.add(Sc(kit.blade(BLADE_OUTLINE, BT, edge=BLADE_EDGE)), 'steel')
    kit.knife_obj('Knife_BF_Blade', a, 'Pivot_Blade', ['steel', 'steelDark'])
    # ---- handles (authored open, in their own pin frames)
    hz = _handle_outline()
    sc_in, sc_out = _stadium(0.0088, HL - 0.006, HR - 0.0006), _stadium(0.0098, HL - 0.007, HR - 0.0016)
    for name, bone, mat, bite in (('Knife_BF_Safe', 'Pivot_Safe', 'teal', False), ('Knife_BF_Bite', 'Pivot_Bite', 'purple', True)):
        h = kit.MeshAcc()
        for sg in (-1, 1):
            h.add(Sc(plate(hz, sg * LIN[0], sg * LIN[1])), 'steelDark')
            h.add(Sc(bevel_plate(sc_in, sc_out, sg * SCL[0], sg * SCL[1])), mat)
            h.add(Sc(kit.cylinder((sg * (SCL[0] + 0.0004), 0, 0), (sg * (SCL[1] + 0.0007), 0, 0), 0.0026, 0.0023, 6)), 'gold')
            h.add(Sc(kit.cylinder((sg * (SCL[0] + 0.0004), 0, HL - 0.0045), (sg * (SCL[1] + 0.0003), 0, HL - 0.0045), 0.0017, 0.0015, 6)), 'gold')
        h.add(Sc(kit.cylinder((-LIN[1], 0, 0), (LIN[1], 0, 0), 0.0013, 0.0013, 6)), 'steelDark')          # pivot pin
        h.add(Sc(kit.cylinder((-LIN[1], 0, HL - 0.0045), (LIN[1], 0, HL - 0.0045), 0.0011, 0.0011, 6)), 'steelDark')  # latch / latch-pin
        if not bite:  # the safe handle's butt spacer sits beside the latch pin (the latch hooks in from the bite side)
            h.add(Sc(kit.box((0, HR * 0.45, HL - 0.0045), (2 * LIN[0], HR * 0.9, 0.006))), 'steelDark')
        kit.knife_obj(name, h, bone, ['steelDark', mat, 'gold'])
    # ---- latch (folded: lies in the bite handle's slot, pointing back toward the pin; hook at its free end, on the
    # side that faces away from the blade when the knife is closed)
    l = kit.MeshAcc()
    l.add(Sc(kit.box((0, 0, -LATCH_L / 2 + 0.0015), (0.0026, 0.0034, LATCH_L + 0.003))), 'gold')
    l.add(Sc(kit.box((0, 0.0018, -LATCH_L + 0.0022), (0.0026, 0.0034, 0.0042))), 'gold')
    kit.knife_obj('Knife_BF_Latch', l, 'Latch', ['gold'])


# ------------------------------------------------------------------------------------------- analysis tools (scratch)
def _three(q): return Vector((q.x, q.z, -q.y))


def _clip_near(poly, zn):
    out = []
    for i in range(len(poly)):
        A_, B_ = poly[i], poly[(i + 1) % len(poly)]
        ia, ib = A_.z <= zn, B_.z <= zn
        if ia: out.append(A_)
        if ia != ib: out.append(A_.lerp(B_, (zn - A_.z) / (B_.z - A_.z)))
    return out


def _clip_rect(pts):
    for ax, lo in ((0, True), (0, False), (1, True), (1, False)):
        if not pts: return pts
        out = []
        for i in range(len(pts)):
            A_, B_ = pts[i], pts[(i + 1) % len(pts)]
            fa = A_[ax] >= 0 if lo else A_[ax] <= 1
            fb = B_[ax] >= 0 if lo else B_[ax] <= 1
            if fa: out.append(A_)
            if fa != fb:
                e = 0.0 if lo else 1.0
                t = (e - A_[ax]) / (B_[ax] - A_[ax])
                out.append((A_[0] + (B_[0] - A_[0]) * t, A_[1] + (B_[1] - A_[1]) * t))
        pts = out
    return pts


class Shot:
    """screen-space measurement of the posed rig, the same rules as src/modes/sniper/knives/composition.js"""
    def __init__(self):
        self.th = math.tan(math.radians(vc.VM_FOV / 2)); self.asp = 16 / 9

    def proj(self, q):
        if q.z > -1e-4: return None
        return ((q.x / (-q.z * self.th * self.asp) + 1) / 2, (1 - q.y / (-q.z * self.th)) / 2)

    def bbox(self, obs):
        dg = bpy.context.evaluated_depsgraph_get()
        x0 = y0 = 9.0; x1 = y1 = -9.0
        for ob in obs:
            ev = ob.evaluated_get(dg); me = ev.to_mesh(); me.calc_loop_triangles()
            M = ev.matrix_world
            V = [_three(M @ v.co) for v in me.vertices]
            for t in me.loop_triangles:
                poly = _clip_near([V[i] for i in t.vertices], -0.015)
                if len(poly) < 3: continue
                pts = _clip_rect([self.proj(q) for q in poly])
                for (x, y) in pts:
                    x0, x1, y0, y1 = min(x0, x), max(x1, x), min(y0, y), max(y1, y)
            ev.to_mesh_clear()
        if x1 < 0: return None
        return {'x0': round(x0, 4), 'x1': round(x1, 4), 'y0': round(y0, 4), 'y1': round(y1, 4), 'area': round((x1 - x0) * (y1 - y0), 4)}


def check(all_, tip, fist):
    fails = []
    if not all_: return ['nothing on screen']
    if all_['x0'] < 0.58 - 1e-3: fails.append('left %.3f' % all_['x0'])
    if all_['x1'] > 0.9 + 1e-3 and all_['x1'] < 0.999: fails.append('right %.3f' % all_['x1'])
    if all_['y0'] < 0.36 - 1e-3: fails.append('top %.3f' % all_['y0'])
    if not (0.12 - 1e-3 <= all_['area'] <= 0.18 + 1e-3): fails.append('area %.3f' % all_['area'])
    if tip is None or not (0 <= tip[0] <= 1 and 0 <= tip[1] <= 1) or tip[1] < 0.35: fails.append('tip %s' % (tip,))
    if fist and fist[0] < 0.58: fails.append('fist x %.3f' % fist[0])
    return fails


def _seg_d(p, a, b):
    ab = b - a; t = max(0.0, min(1.0, (p - a).dot(ab) / max(1e-12, ab.dot(ab))))
    return (a + ab * t - p).length


def _box_d(p, H):  # signed distance to the palm box (hand frame)
    P = vc.RIG['palm']
    q = H.inverted() @ p
    d = [abs(q[i] - P['c'][i]) - P['size'][i] / 2 for i in range(3)]
    out = Vector([max(x, 0.0) for x in d]).length
    return out + min(max(d[0], d[1], d[2]), 0.0)


def _cyl_d(p, a, b, r):  # signed distance to a flat-ended cylinder
    ab = b - a; L = ab.length; u = ab / L
    t = (p - a).dot(u)
    dr = (p - (a + u * t)).length - r
    da = max(-t, t - L)
    return math.hypot(max(dr, 0.0), max(da, 0.0)) + min(max(dr, da), 0.0)


def _samples():
    """knife sample points per part, in the part's bone frame (model units, scaled)"""
    hs = []
    for z in (-HR * 0.9, 0.012, 0.03, 0.05, 0.07, 0.09, HL - 0.004):
        for y in (-HR * 0.95, 0.0, HR * 0.95):
            for x in (-SCL[1], SCL[1]):
                hs.append(Vector(sp((x, y, z))))
    bl = []
    for (u, v) in BLADE_OUTLINE[5:13]:
        for x in (-BT / 2, BT / 2):
            bl.append(Vector(sp((x, v, -u))))
    return {'Pivot_Safe': hs, 'Pivot_Bite': hs, 'Pivot_Blade': bl}


def clearance(W, parts=False):
    """min signed distance (m) of each knife part to the hand (fingers, thumb, palm box, wrist band, cuff)"""
    caps = []
    for n in vc.FINGERS:
        F = vc.FING[n]; r = F['r']
        tipp = W[n + '3'] @ Vector((0, 0, -F['len'][2] + r * 0.35))
        caps += [(W[n + '1'].to_translation(), W[n + '2'].to_translation(), r, n + '1'), (W[n + '2'].to_translation(), W[n + '3'].to_translation(), r, n + '2'),
                 (W[n + '3'].to_translation(), tipp, r * 0.9, n + '3')]
    T = vc.THUMB
    caps += [(W['Thumb1'].to_translation(), W['Thumb2'].to_translation(), T['r'] * 1.05, 'Thumb1'), (W['Thumb2'].to_translation(), W['ThumbTip'].to_translation(), T['r'], 'Thumb2')]
    H = W['Hand']; Fa = W['Forearm']; fo = vc.RIG['forearm']
    cyls = [(H @ Vector((0, -0.002, 0.016)), H @ Vector((0, -0.002, -0.012)), 0.036, 'band'),
            (Fa @ Vector((0, 0, -fo + 0.045)), Fa @ Vector((0, 0, -fo + 0.012)), 0.044, 'cuff'),
            (Fa @ Vector((0, 0, -fo + 0.035)), Fa @ Vector((0, 0, -fo * 0.5)), 0.042, 'sleeve')]
    out = {}
    for bone, pts in _samples().items():
        M = W[bone]; best = (9.0, '')
        for q in pts:
            pw = M @ q
            for a, b, r, nm in caps:
                d = _seg_d(pw, a, b) - r
                if d < best[0]: best = (d, nm)
            for a, b, r, nm in cyls:
                d = _cyl_d(pw, a, b, r)
                if d < best[0]: best = (d, nm)
            d = _box_d(pw, H)
            if d < best[0]: best = (d, 'palm')
        out[bone] = best if parts else best[0]
    return out


class Tools:
    """the built rig + measurement helpers (the --bf* options below; scratch scripts can import this module)"""
    def __init__(self):
        vc.K = sys.modules[__name__]
        vc.CHANNELS['ff'] = vc.RIG['forearmFollow']
        vc.add_channels(CHANNELS)
        self.arm, self.REST, self.order, self.PARENT, self.kit = vc.build()
        self.obs = [o for o in bpy.data.objects if o.type == 'MESH']
        self.knife_obs = [o for o in self.obs if o.name.startswith('Knife_')]
        self.sh = Shot()

    def pose(self, cname, t):
        clip = vc.A['clips'][cname]; base, tracks = vc.expand_keys(clip)
        return vc.solve(vc.pose_at(clip, base, tracks, t), clip['knife'])

    def measure_W(self, W, knife=True):
        vc.apply_pose(self.arm, W, self.PARENT)
        sh = self.sh
        al = sh.bbox(self.obs)
        kn = sh.bbox(self.knife_obs) if knife else None
        tip, fist = sh.proj(W['BF_Tip'].to_translation()), sh.proj(W['Hand'].to_translation())
        return {'all': al, 'knife': kn, 'tip': tip and [round(tip[0], 4), round(tip[1], 4)], 'fist': fist and [round(fist[0], 4), round(fist[1], 4)], 'fails': check(al, tip, fist)}

    def measure(self, cname, t):
        return self.measure_W(self.pose(cname, t))


def bf_tools():
    T_ = Tools()
    sh, measure = T_.sh, T_.measure

    if vc.OPT.get('bfprobe'):
        for spec in vc.OPT['bfprobe'].split(','):
            cn, _, tt = spec.partition('@')
            print('PROBE', spec, json.dumps(measure(cn, float(tt or 0))))
    if vc.OPT.get('bftl'):
        for cn in vc.OPT['bftl'].split(','):
            clip = vc.A['clips'][cn]; base, tracks = vc.expand_keys(clip)
            n = int(round(clip['dur'] * 60))
            off, tipmin, worst = [], (9.0, 0), None
            for i in range(n + 1):
                t = min(i / 60, clip['dur'] - 1e-4)
                W = vc.solve(vc.pose_at(clip, base, tracks, t), clip['knife'])
                tp = sh.proj(W['BF_Tip'].to_translation())
                if tp is None or not (0 <= tp[0] <= 1 and 0 <= tp[1] <= 1): off.append(round(t, 3))
                elif tp[1] < tipmin[0]: tipmin = (round(tp[1], 4), round(t, 3))
            box = {'top': (9, 0), 'left': (9, 0), 'area': (0, 0)}
            for i in range(int(clip['dur'] * 15) + 1):
                t = min(i / 15, clip['dur'] - 1e-4)
                m = measure(cn, t)
                if m['all']:
                    if m['all']['y0'] < box['top'][0]: box['top'] = (m['all']['y0'], round(t, 3))
                    if m['all']['x0'] < box['left'][0]: box['left'] = (m['all']['x0'], round(t, 3))
                    if m['all']['area'] > box['area'][0]: box['area'] = (m['all']['area'], round(t, 3))
            print('TL', cn, json.dumps({'tipOff': off[:12] + (['...%d' % len(off)] if len(off) > 12 else []), 'tipMinY': tipmin, **box}))
    if vc.OPT.get('bfclear'):
        names = list(vc.A['clips'].keys()) if vc.OPT['bfclear'] is True else vc.OPT['bfclear'].split(',')
        for cn in names:
            clip = vc.A['clips'][cn]; base, tracks = vc.expand_keys(clip)
            worst = {}
            bad = []
            for i in range(int(round(clip['dur'] * 120)) + 1):
                t = i / 120
                W = vc.solve(vc.pose_at(clip, base, tracks, t), clip['knife'])
                for k, (d, nm) in clearance(W, True).items():
                    if k not in worst or d < worst[k][0]: worst[k] = (d, t, nm)
                    if d < -0.002: bad.append((round(t, 3), k[6:], nm, round(d * 1000, 1)))
            print('CLEAR', cn, json.dumps({k: [round(v[0] * 1000, 1), round(v[1], 3), v[2]] for k, v in worst.items()}))
            if bad: print('CLEARBAD', cn, json.dumps(bad[:40]))


if __name__ == '__main__':
    if any(vc.OPT.get(k) for k in ('bfprobe', 'bftl', 'bfclear')):
        bf_tools()
    else:
        vc.run(sys.modules[__name__])
