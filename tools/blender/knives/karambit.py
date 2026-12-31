"""Karambit viewmodel (original low-poly art): owned by the karambit knife module.

    blender -b --factory-startup -P tools/blender/knives/karambit.py -- [--clips=KB_deploy] [--preview=DIR] ...

Arm, glove, pose solver, bake and export come from vm_common.py (shared, read-only). This script only defines the knife:
its bones under 'Weapon', its sockets, how its bones follow the channels (solve_knife) and its mesh (build_knife).
Data: assets/modes/sniper/knives/karambit/anim.json (merged over arm-base.json).
Output: assets/modes/sniper/knives/karambit/karambit.glb (+ .blend).

Grip: reverse grip, the index finger hooked through the ring. The ring centre is the knife's pivot and sits exactly on
the IndexTip socket (ring error 0). The knife is planar: its plane is perpendicular to the ring axis, which runs along
the distal index phalanx, so a spin (channel 'spin', degrees, positive = right-handed about the finger toward its tip,
i.e. edge-leading = forward) turns the knife about the finger like a clock hand. The grip poses use spin ~8: the handle
runs from the ring toward the pinky side, through the curled fingers, and the claw hangs out below the fist.
The baked hold is the module's default 'forward_left' facing (in the idle view the claw curls forward-left of the fist,
edge toward the target). The 'right' facing is a runtime layer in karambit.js (whole-arm turn + a half turn of the
knife about its handle axis), with its numbers in anim.json 'facing'; nothing here bakes it.

Attacks (anim.json KB_light1 / KB_light2 / KB_heavy, grip channels fixed, so blade-finger clearance and ring error stay
as in idle): light1 = inward hook, palm toward the camera, the fist sweeps right -> left and the claw whips round to
lead with its curve; light2 = backhand rip, the fist rises upright and turns over (back of the hand to the camera),
then rips left -> right and up with the claw curling up on the right; heavy = the fist raised high with the claw up
(wind-up 0-0.29 s), a downward raking hook through the screen centre while punching forward (hit 0.34 s), a short
pull back and recovery. Keys with 'hand' + 'rot' are the authored poses; the 'rot'-only keys between some of them
follow the shortest turn (slerp) so the YXZ euler interpolation never flails near pitch 90 (fist upright).
"""
import os, sys, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import vm_common as vc
from vm_common import tr, rx, ry, rz, eul, D, sp, Matrix, Vector

KEY, ID = 'KB', 'karambit'
ANIM = os.path.join(vc.ROOT, 'assets', 'modes', 'sniper', 'knives', 'karambit', 'anim.json')
OUT_GLB = os.path.join('assets', 'modes', 'sniper', 'knives', 'karambit', 'karambit.glb')
vc.init(ANIM, KEY)

# extra easing kinds for this knife's keys (the shared table stops at cubic): 'oquint' = ease-out-quint (the deploy
# spin braking into the fist), 'iquint' = its mirror. Only this script's bake sees them; the runtime never reads keys.
_E_shared = vc.E
def _E_kb(kind, s):
    if kind == 'oquint': return 1 - (1 - s) ** 5
    if kind == 'iquint': return s ** 5
    return _E_shared(kind, s)
vc.E = _E_kb

SIDE = 1   # claw side of the knife frame (+1: the baked 'forward_left' hold)
GRIP_BASE = Matrix.Identity(4)

# ---- the knife model (metres before rig.knifeScale; ring centre = origin; x = ring axis / blade flats, y = toward the
# ring along the handle, -z = the claw's curl direction)
RING_R, RING_T = 0.0165, 0.0047           # ring centre-line radius, tube radius (hole 2.4 cm: a gloved finger fits)
HANDLE = (-0.0165, -0.083)                # handle y span (starts inside the ring's lower tube)
BOLSTER = (-0.083, -0.0915)
ARC_C, ARC_R = (0.045, -0.0905), 0.045    # claw centre-line: circular arc (u = -z, v = y) from angle 180 deg ...
ARC_END = 305.0                           # ... to the tip
BASE_W = 0.021                            # blade width at the bolster (tapers to the tip)
HANDLE_W = 0.017                          # handle width in the knife plane (slim: it sits inside the curled fingers)


def arc_pt(deg, off=0.0):
    a = math.radians(deg)
    r = ARC_R + off
    return (ARC_C[0] + r * math.cos(a), ARC_C[1] + r * math.sin(a))


def claw_outline():
    """(u, v) outline: spine (outer arc) from the bolster to the tip, then the edge (inner arc) back. Returns the
    points and the indices of the sharpened edge vertices."""
    n = 9
    spine, edge = [], []
    for i in range(n):
        k = i / (n - 1)
        deg = 180 + (ARC_END - 180) * k
        w = BASE_W * (1 - k) ** 0.85 + 0.0012 * k
        spine.append(arc_pt(deg, w * 0.55))
        edge.append(arc_pt(deg, -w * 0.45))
    tip = arc_pt(ARC_END + 6, 0.0)
    pts = spine + [tip] + edge[::-1]
    edge_idx = set(range(n - 1, len(pts) - 2))   # tip + inner arc; the two points next to the bolster stay blunt
    return pts, edge_idx


TIP_UV = arc_pt(ARC_END + 6, 0.0)
MID_UV = arc_pt(250.0, 0.0)
BONES = [('Karambit_Root', 'Weapon', 0, False), ('KB_BladeBase', 'Karambit_Root', 0, True),
         ('KB_Mid', 'Karambit_Root', 0, True), ('KB_Tip', 'Karambit_Root', 0, True)]
SOCKETS = [
    ('KB_BladeBase', 'Karambit_Root', sp((0, BOLSTER[1] - 0.002, 0.0))),
    ('KB_Mid', 'Karambit_Root', sp((0, MID_UV[1], -MID_UV[0]))),
    ('KB_Tip', 'Karambit_Root', sp((0, TIP_UV[1], -TIP_UV[0]))),
]
BLADE_PTS = ['KB_BladeBase', 'KB_Mid', 'KB_Tip']
CHANNELS = {}  # 'spin' (degrees about the finger) and 'wr' (extra knife rotation, own frame) come from vm_common


def knife_axes(spin_deg, side):
    """knife frame in the IndexTip frame (columns X, Y, Z). The IndexTip's -Z runs along the distal phalanx toward
    the fingertip, +X is its pinky side, -Y its pad side. spin turns the handle about that axis (right-handed about
    the fingertip direction); spin = 0: the handle points from the ring toward +X (into the fist)."""
    s = math.radians(spin_deg)
    c, si = math.cos(s), math.sin(s)
    X = Vector((0.0, 0.0, -1.0 * side))
    Y = Vector((-c, si, 0.0))               # from the handle toward the ring = minus the handle direction
    Z = X.cross(Y)
    M = Matrix.Identity(4)
    for col, v in enumerate((X, Y, Z)):
        for r in range(3):
            M[r][col] = v[r]
    return M


def solve_knife(W, p, Hm, Wp):
    tip = W['IndexTip']
    R = tip.to_3x3().to_4x4() @ knife_axes(p['spin'], SIDE) @ eul(p['wr'])
    W['Karambit_Root'] = tr(tip.to_translation()) @ R


def ring_error(W):  # bake check: ring centre vs index tip (m)
    return (W['Karambit_Root'].to_translation() - W['IndexTip'].to_translation()).length


def build_knife(kit):
    a = kit.MeshAcc()

    def Kp(vf):  # model coordinates -> scaled (the ring centre is the origin)
        Vs, Fs = vf
        return [sp(v) for v in Vs], Fs
    # ring (black polymer, a little thicker where it meets the handle)
    a.add(Kp(kit.torus((0, 0, 0), (1, 0, 0), RING_R, RING_T, 14, 6)), 'black')
    a.add(Kp(kit.rbox((0, -RING_R - 0.001, 0.0), (0.0112, 0.010, 0.0150), 0.002)), 'black')
    # handle: black liner with red scales on both flats, two finger grooves on the claw side
    hy0, hy1 = HANDLE
    hc, hl = (hy0 + hy1) / 2, hy0 - hy1
    a.add(Kp(kit.rbox((0, hc, 0.0), (0.0098, hl, HANDLE_W), 0.0018)), 'black')
    for sx in (-1, 1):
        a.add(Kp(kit.rbox((sx * 0.0041, hc - 0.002, 0.0006), (0.0042, hl - 0.012, HANDLE_W - 0.002), 0.0014)), 'red')
    for gy in (-0.040, -0.058):
        a.add(Kp(kit.box((0, gy, -HANDLE_W / 2), (0.0102, 0.0045, 0.0022))), 'black')
    # bolster
    by0, by1 = BOLSTER
    a.add(Kp(kit.rbox((0, (by0 + by1) / 2, 0.0), (0.0150, by0 - by1, 0.0236), 0.0016)), 'black')
    # the claw (hawkbill blade): flat extrusion with a sharpened inner edge
    pts, edge_idx = claw_outline()
    a.add(Kp(kit.blade(pts, 0.0042, edge=edge_idx)), 'steel')
    kit.knife_obj('Knife_KB', a, 'Karambit_Root', ['steel', 'red', 'black'])


vc.run(sys.modules[__name__])
