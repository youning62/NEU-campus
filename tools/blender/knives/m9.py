"""M9-type bayonet knife viewmodel (original low-poly art): owned by the M9 knife module.

    blender -b --factory-startup -P tools/blender/knives/m9.py -- [--clips=M9_deploy] [--preview=DIR] [--no-export] ...

Arm, glove, pose solver, bake and export come from vm_common.py (shared, read-only). This script only defines the knife:
its bones under 'Weapon', its sockets, how its bones follow the channels (solve_knife) and its mesh (build_knife).
Data: assets/modes/sniper/knives/m9/anim.json (merged over arm-base.json). Output: assets/modes/sniper/knives/m9/m9.glb.
"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import vm_common as vc
from vm_common import tr, rx, ry, eul, D, sp, rot3, knife_float, Matrix, Vector

KEY, ID = 'M9', 'm9'
ANIM = os.path.join(vc.ROOT, 'assets', 'modes', 'sniper', 'knives', 'm9', 'anim.json')
OUT_GLB = os.path.join('assets', 'modes', 'sniper', 'knives', 'm9', 'm9.glb')
vc.init(ANIM, KEY)

# knife frame in hand space before the grip adjustment: flats face the palm, tip -> thumb side, edge -> fingers
GRIP_BASE = rot3([(0, 1, 0), (0, 0, 1), (1, 0, 0)])
M9_PIVOT_Z = -0.042   # balance point, just behind the guard (model coordinates)
# (name, parent, bone length or 0, socket)
# M9_Ref: non-deforming reference socket at the wrist that keeps the IDLE hand orientation (camera space) whatever the
# hand does, so a foley metric can measure how far the hand has turned away from the grip pose (angle M9_Ref : Hand)
BONES = [('M9_Root', 'Weapon', 0, False), ('M9_BladeBase', 'M9_Root', 0, True), ('M9_Tip', 'M9_Root', 0, True),
         ('M9_Ref', 'Weapon', 0, True)]
SOCKETS = [
    ('M9_BladeBase', 'M9_Root', sp((0, 0.004, -0.06), (0, 0, M9_PIVOT_Z))),
    ('M9_Tip', 'M9_Root', sp((0, 0.006, -0.238), (0, 0, M9_PIVOT_Z))),
]
BLADE_PTS = ['M9_BladeBase', 'M9_Tip']
CHANNELS = {}  # extra channels (name: default) on top of vm_common.CHANNELS


REF_R = eul(vc.A['poses']['M9_idle']['rot'])


def solve_knife(W, p, Hm, Wp):
    W['M9_Root'] = knife_float(W, Wp, Hm, (0, 0, vc.S * M9_PIVOT_Z), p, p.get('flipAxis', vc.A['flipAxis'][KEY]))
    W['M9_Ref'] = tr(Hm.to_translation()) @ REF_R


def build_knife(kit):
    a = kit.MeshAcc(); o = (0, 0, M9_PIVOT_Z)

    def Kp(vf):  # model coordinates -> scaled, relative to the knife root pivot `o`
        Vs, Fs = vf
        return [sp(v, o) for v in Vs], Fs
    saw = []
    for i in range(6):
        x = 0.105 - i * 0.013
        saw += [(x, 0.0165), (x - 0.0065, 0.021)]
    pts = [(0, -0.014), (0.115, -0.0165), (0.158, -0.006), (0.182, 0.006), (0.14, 0.0165)] + saw + [(0.025, 0.0165), (0, 0.015)]
    a.add(Kp(kit.blade(pts, 0.005, edge={1, 2, 3}, u0=0.058, v0=0.004)), 'steel')
    a.add(Kp(kit.box((0, -0.004, -0.13), (0.0085, 0.006, 0.13))), 'steelDark')
    a.add(Kp(kit.rbox((0, 0.004, -0.052), (0.02, 0.07, 0.014), 0.003)), 'black')
    a.add(Kp(kit.cylinder((-0.011, 0.045, -0.052), (0.011, 0.045, -0.052), 0.0075, 0.0075, 6)), 'black')
    gr = kit.RIG['m9GripR']
    a.add(Kp(kit.cylinder((0, 0, -0.047), (0, 0, 0.043), gr * 1.03, gr * 0.97, 6)), 'olive')
    for i in range(4):
        z = -0.03 + i * 0.02
        a.add(Kp(kit.cylinder((0, 0, z - 0.003), (0, 0, z + 0.003), gr * 1.1, gr * 1.1, 6)), 'black')
    a.add(Kp(kit.rbox((0, 0.002, 0.051), (0.024, 0.029, 0.018), 0.004)), 'steelDark')
    kit.knife_obj('Knife_M9', a, 'M9_Root', ['steel', 'steelDark', 'black', 'olive'])


vc.run(sys.modules[__name__])
