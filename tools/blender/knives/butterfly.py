"""Butterfly knife viewmodel (original low-poly art): owned by the butterfly knife module.

    blender -b --factory-startup -P tools/blender/knives/butterfly.py -- [--clips=BF_deploy] [--preview=DIR] ...

Arm, glove, pose solver, bake and export come from vm_common.py (shared, read-only). This script only defines the knife:
its bones under 'Weapon', its sockets, how its bones follow the channels (solve_knife) and its mesh (build_knife).
Data: assets/modes/sniper/knives/butterfly/anim.json (merged over arm-base.json).
Output: assets/modes/sniper/knives/butterfly/butterfly.glb.
"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import vm_common as vc
from vm_common import tr, rx, ry, eul, D, sp, knife_float, Matrix, Vector

KEY, ID = 'BF', 'butterfly'
ANIM = os.path.join(vc.ROOT, 'assets', 'modes', 'sniper', 'knives', 'butterfly', 'anim.json')
OUT_GLB = os.path.join('assets', 'modes', 'sniper', 'knives', 'butterfly', 'butterfly.glb')
vc.init(ANIM, KEY)

GRIP_BASE = ry(D(90))                     # pins along the fingers, handles stack palm -> back of hand
BF_PIN_A = (0.0, -0.0055, -0.05)          # safe-handle pin (model coordinates)
BF_PIN_B = (0.0, 0.0055, -0.05)           # bite-handle pin
BONES = [('SafeHandle_Root', 'Weapon', 0, False), ('Blade', 'SafeHandle_Root', 0, False),
         ('BF_BladeBase', 'Blade', 0, True), ('BF_Tip', 'Blade', 0, True), ('BiteHandle', 'Blade', 0, False)]
SOCKETS = [
    ('BF_BladeBase', 'Blade', sp((0, 0, -0.06), BF_PIN_A)),
    ('BF_Tip', 'Blade', sp((0, -0.001, -0.156), BF_PIN_A)),
]
BITE_IN_BLADE = sp(BF_PIN_B, BF_PIN_A)    # pin B relative to pin A (blade frame, open)
BLADE_PTS = ['BF_BladeBase', 'BF_Tip']
CHANNELS = {}  # extra channels (name: default) on top of vm_common.CHANNELS ('blade', 'bite' are already there)


def solve_knife(W, p, Hm, Wp):
    root = knife_float(W, Wp, Hm, sp(BF_PIN_A), p, p.get('flipAxis', vc.A['flipAxis'][KEY]))
    W['SafeHandle_Root'] = root
    W['Blade'] = root @ rx(D(p['blade']))
    W['BiteHandle'] = W['Blade'] @ tr(BITE_IN_BLADE) @ rx(D(p['bite'] - p['blade']))


def build_knife(kit):
    o = BF_PIN_A
    a = kit.MeshAcc()

    def Kp(vf):  # model coordinates -> scaled, relative to pin A
        Vs, Fs = vf
        return [sp(v, o) for v in Vs], Fs
    a.add(Kp(kit.blade([(0, -0.0105), (0.075, -0.0105), (0.108, -0.001), (0.088, 0.0105), (0.012, 0.0105), (0, 0.008)], 0.004, edge={1, 2}, u0=0.054)), 'steel')
    a.add(Kp(kit.rbox((0, 0, -0.048), (0.006, 0.024, 0.014), 0.002)), 'steelDark')
    kit.knife_obj('Knife_BF_Blade', a, 'Blade', ['steel', 'steelDark'])

    def handle(ypin, mat, latch):
        h = kit.MeshAcc()

        def H(vf):  # handle meshes are authored relative to their own pin
            Vs, Fs = vf
            return [sp(v) for v in Vs], Fs
        L = kit.RIG['bfHandle']
        h.add(H(kit.box((0, 0.0036 if ypin > 0 else -0.0036, L / 2), (0.012, 0.0026, L))), mat)
        h.add(H(kit.rbox((0, 0, L - 0.004), (0.013, 0.0095, 0.012), 0.003)), mat)
        h.add(H(kit.box((0.005, 0, L / 2 + 0.002), (0.004, 0.0078, L - 0.008))), mat)
        h.add(H(kit.box((-0.005, 0, L / 2 + 0.002), (0.004, 0.0078, L - 0.008))), mat)
        h.add(H(kit.cylinder((-0.008, 0, 0), (0.008, 0, 0), 0.004, 0.004, 6)), 'gold')
        if latch: h.add(H(kit.box((0, 0.009, L - 0.006), (0.008, 0.005, 0.026))), 'gold')
        return h
    kit.knife_obj('Knife_BF_Safe', handle(BF_PIN_A[1], 'teal', False), 'SafeHandle_Root', ['teal', 'gold'])
    kit.knife_obj('Knife_BF_Bite', handle(BF_PIN_B[1], 'purple', True), 'BiteHandle', ['purple', 'gold'])


vc.run(sys.modules[__name__])
