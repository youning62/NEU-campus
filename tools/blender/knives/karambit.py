"""Karambit viewmodel (original low-poly art): owned by the karambit knife module.

    blender -b --factory-startup -P tools/blender/knives/karambit.py -- [--clips=KB_deploy] [--preview=DIR] ...

Arm, glove, pose solver, bake and export come from vm_common.py (shared, read-only). This script only defines the knife:
its bones under 'Weapon', its sockets, how its bones follow the channels (solve_knife) and its mesh (build_knife).
Data: assets/modes/sniper/knives/karambit/anim.json (merged over arm-base.json).
Output: assets/modes/sniper/knives/karambit/karambit.glb.
"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import vm_common as vc
from vm_common import tr, rx, ry, eul, D, sp, Matrix, Vector

KEY, ID = 'KB', 'karambit'
ANIM = os.path.join(vc.ROOT, 'assets', 'modes', 'sniper', 'knives', 'karambit', 'anim.json')
OUT_GLB = os.path.join('assets', 'modes', 'sniper', 'knives', 'karambit', 'karambit.glb')
vc.init(ANIM, KEY)

GRIP_BASE = Matrix.Identity(4)
KB_RING = (0.0, 0.06, 0.0)                # ring centre (model coordinates) = the knife root pivot
BONES = [('Karambit_Root', 'Weapon', 0, False), ('KB_BladeBase', 'Karambit_Root', 0, True),
         ('KB_Mid', 'Karambit_Root', 0, True), ('KB_Tip', 'Karambit_Root', 0, True)]
SOCKETS = [
    ('KB_BladeBase', 'Karambit_Root', sp((0, -0.05, 0.0), KB_RING)),
    ('KB_Mid', 'Karambit_Root', sp((0, -0.12, -0.034), KB_RING)),
    ('KB_Tip', 'Karambit_Root', sp((0, -0.126, -0.092), KB_RING)),
]
BLADE_PTS = ['KB_BladeBase', 'KB_Mid', 'KB_Tip']
CHANNELS = {}  # extra channels (name: default) on top of vm_common.CHANNELS ('spin' is already there)


def solve_knife(W, p, Hm, Wp):
    # the ring centre IS the index tip socket; the knife turns about the ring axis (its local X), which lies along the
    # distal phalanx
    tip = W['IndexTip']
    R = tip.to_3x3().to_4x4() @ ry(D(90)) @ rx(D(p['spin'])) @ eul(p['wr'])
    W['Karambit_Root'] = tr(tip.to_translation()) @ R


def ring_error(W):  # bake check: ring centre vs index tip (m)
    return (W['Karambit_Root'].to_translation() - W['IndexTip'].to_translation()).length


def build_knife(kit):
    o = KB_RING
    a = kit.MeshAcc()

    def Kp(vf):  # model coordinates -> scaled, relative to the ring centre
        Vs, Fs = vf
        return [sp(v, o) for v in Vs], Fs
    kp = [(-0.012, -0.044), (-0.015, -0.072), (-0.006, -0.1), (0.018, -0.124), (0.055, -0.136), (0.094, -0.126), (0.062, -0.114), (0.036, -0.099), (0.02, -0.08), (0.013, -0.06), (0.013, -0.044)]
    a.add(Kp(kit.blade(kp, 0.0045, edge={5, 6, 7, 8, 9}, u0=0.0)), 'steel')
    a.add(Kp(kit.rbox((0, -0.002, 0.0), (0.015, 0.082, 0.022), 0.003)), 'red')
    a.add(Kp(kit.rbox((0, -0.042, 0.0), (0.017, 0.012, 0.026), 0.002)), 'black')
    a.add(Kp(kit.torus((0, 0.06, 0.0), (1, 0, 0), 0.022, 0.0065, 10, 5)), 'black')
    for i in range(3):
        a.add(Kp(kit.box((0, -0.025 + i * 0.022, 0), (0.016, 0.004, 0.023))), 'black')
    kit.knife_obj('Knife_KB', a, 'Karambit_Root', ['steel', 'red', 'black'])


vc.run(sys.modules[__name__])
