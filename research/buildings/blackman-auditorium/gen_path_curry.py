"""Curry Student Center west-entrance forecourt (photo-fix round 2, owner photo 2): curved stepped granite stair in
front of the red "Curry / Student Center" canopy, stainless pipe rails, low granite-walled planter with rocks right of
the door, curbed bed with a pipe rail north of the forecourt.

Builds the `fix_path_curry_*` objects in assets/blender/core/site-core-paths.blend and writes
src/world/b/core/_site/curry-forecourt.json (walkable + colliders, read by site-core-paths.js).

usage: blender -b assets/blender/core/site-core-paths.blend --python research/buildings/blackman-auditorium/gen_path_curry.py

The world is flat (y = 0), so the sunken forecourt is shown the way it reads from the path: a fan of 4 shallow
descending treads (top 0.15 m at the path edge down to the forecourt at grade).
"""
import bpy, math, json, os, sys, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import gen_path as G

REPO = G.REPO
PLAN = os.path.join(REPO, 'src/world/b/core/_site/curry-forecourt.json')
rnd = random.Random(7)
STAIN = '#b4b8bc'; ROCK = ['#8e8b85', '#9d9a93', '#7f7c77']

# forecourt circle (photo 2 from ~(94,71.7): arc from bearing ~15 to ~123 deg, 3-6 m away)
C = (99.7, 69.5); R0 = 5.4; TREAD = 0.4; NT = 4; A0, A1 = 100.0, 215.0
# Curry local frame (curry-student-center.js): W(u, v)
O = (127.4, 113.5); TU = (0.8813619, -0.47244174); NV = (-0.47244174, -0.8813619)
W = lambda u, v: (O[0] + TU[0] * u + NV[0] * v, O[1] + TU[1] * u + NV[1] * v)


def P(r, a_deg, y):
    a = math.radians(a_deg); return (C[0] + r * math.cos(a), y, C[1] + r * math.sin(a))


def main():
    coll = bpy.data.collections.get('fix_path_curry') or bpy.data.collections.new('fix_path_curry')
    if coll.name not in bpy.context.scene.collection.children:
        root = bpy.data.objects.get('b-core-site-core-paths')
        (root.users_collection[0] if root else bpy.context.scene.collection).children.link(coll)
    for ob in list(coll.objects):
        bpy.data.objects.remove(ob, do_unlink=True)

    def mat(name, base=None, rough=0.85, metal=0.0, vc=False):
        m = bpy.data.materials.get(name) or bpy.data.materials.new(name)
        m.use_nodes = True; nt = m.node_tree; nt.nodes.clear()
        out = nt.nodes.new('ShaderNodeOutputMaterial'); bs = nt.nodes.new('ShaderNodeBsdfPrincipled')
        nt.links.new(bs.outputs[0], out.inputs[0])
        bs.inputs['Roughness'].default_value = rough; bs.inputs['Metallic'].default_value = metal
        if vc:
            ca = nt.nodes.new('ShaderNodeVertexColor'); ca.layer_name = 'Col'; nt.links.new(ca.outputs[0], bs.inputs['Base Color'])
        else:
            bs.inputs['Base Color'].default_value = G.lin(base)
        return m

    M_VC = mat('fix_path_curry-vc', vc=True, rough=0.85)
    M_ST = mat('fix_path_curry-steel', base='#c4c8cc', rough=0.35, metal=0.8)
    vc, st = G.MB(), G.MB()
    plan = {'walk': [], 'coll': [], 'ko': [], 'koTrees': []}

    # ---- curved stepped stair: NT rings, outer top 0.15 at the path edge, each tread 0.4 m, descending inward
    seg = 24
    for k in range(NT):
        ro, ri = R0 - k * TREAD, R0 - (k + 1) * TREAD
        y = 0.15 - k * (0.15 / NT)
        for j in range(seg):
            a, b = A0 + (A1 - A0) * j / seg, A0 + (A1 - A0) * (j + 1) / seg
            vc.box8([P(ri, a, 0), P(ro, a, 0), P(ro, b, 0), P(ri, b, 0), P(ri, a, y), P(ro, a, y), P(ro, b, y), P(ri, b, y)],
                    G.GRANITE, {'top': '#b3b1ab' if k % 2 else '#aaa8a2'})
            # nosing line (slightly darker) on each tread edge
            vc.box8([P(ro - 0.05, a, y), P(ro, a, y), P(ro, b, y), P(ro - 0.05, b, y),
                     P(ro - 0.05, a, y + 0.005), P(ro, a, y + 0.005), P(ro, b, y + 0.005), P(ro - 0.05, b, y + 0.005)], '#8c8a85')
    ring = [list(map(lambda v: round(v, 3), (P(R0, A0 + (A1 - A0) * j / seg, 0)[0], P(R0, A0 + (A1 - A0) * j / seg, 0)[2]))) for j in range(seg + 1)]
    ring += [list(map(lambda v: round(v, 3), (P(R0 - NT * TREAD, A1 - (A1 - A0) * j / seg, 0)[0], P(R0 - NT * TREAD, A1 - (A1 - A0) * j / seg, 0)[2]))) for j in range(seg + 1)]
    plan['walk'].append({'kind': 'fan', 'poly': ring, 'c': list(C), 'r0': R0, 'tread': TREAD, 'n': NT, 'top': 0.15})
    plan['ko'].append(ring)

    # ---- stainless pipe handrails down the fan (radial), posts at both ends
    for a in (122.0, 158.0, 196.0):
        p0, p1 = P(R0 + 0.3, a, 0.0), P(R0 - NT * TREAD - 0.3, a, 0.0)
        G.beam(st, (p0[0], 0.15 + 0.9, p0[2]), (p1[0], 0.9, p1[2]), 0.045, STAIN)
        G.beam(st, (p0[0], 0.15 + 0.45, p0[2]), (p1[0], 0.45, p1[2]), 0.035, STAIN)
        for (q, y0) in ((p0, 0.15), (p1, 0.0)):
            G.beam(st, (q[0], y0, q[2]), (q[0], y0 + 0.92, q[2]), 0.05, STAIN)
        plan['coll'].append({'pts': [[round(p0[0], 2), round(p0[2], 2)], [round(p1[0], 2), round(p1[2], 2)]], 'y0': 0, 'y1': 1.0})

    # ---- low granite-walled planter with rocks + shrubs right of the door (photo 2 right)
    pl = [W(0.3, 44.6), W(2.2, 44.6), W(2.2, 49.3), W(0.3, 49.3)]
    n = len(pl)
    for i in range(n):
        a, b = pl[i], pl[(i + 1) % n]
        F = G.Frame(a, (b[0] - a[0], b[1] - a[1]))
        L = math.hypot(b[0] - a[0], b[1] - a[1])
        F.box(vc, -0.15, L + 0.15, -0.15, 0.15, 0, 0.55, G.GRANITE, {'top': '#b3b1ab'})
    vc.face([(q[0], 0.45, q[1]) for q in pl][::-1], G.MULCH)
    vc.face([(q[0], 0.45, q[1]) for q in pl], G.MULCH)
    cx = sum(q[0] for q in pl) / 4; cz = sum(q[1] for q in pl) / 4
    for k in range(5):
        x, z = cx + rnd.uniform(-0.6, 0.6), cz + rnd.uniform(-1.8, 1.8)
        G.blob(vc, x, z, rnd.uniform(0.25, 0.45), rnd.uniform(0.25, 0.4), ROCK[k % 3], y=0.4, seg=6)
    for k in range(7):
        x, z = cx + rnd.uniform(-0.5, 0.5), cz + rnd.uniform(-2.0, 2.0)
        G.blob(vc, x, z, rnd.uniform(0.3, 0.55), rnd.uniform(0.4, 0.9), G.LEAF[k % 4], y=0.45)
    plan['coll'].append({'pts': [list(map(lambda v: round(v, 2), q)) for q in pl + [pl[0]]], 'y0': 0, 'y1': 0.55})
    plan['ko'].append([list(map(lambda v: round(v, 2), q)) for q in pl])

    # ---- curbed bed with shrubs north of the forecourt + a pipe rail on its south-east edge (photo 2 centre-right)
    bd = [(96.0, 65.9), (98.2, 63.0), (101.2, 63.4), (101.0, 65.2), (98.6, 66.9)]
    G.bed(vc, [list(p) for p in bd])
    for k in range(9):
        t = rnd.random(); u = rnd.random() * (1 - t)
        x = bd[0][0] + (bd[2][0] - bd[0][0]) * t + (bd[4][0] - bd[0][0]) * u * 0.9
        z = bd[0][1] + (bd[2][1] - bd[0][1]) * t + (bd[4][1] - bd[0][1]) * u * 0.9
        G.blob(vc, x, z, rnd.uniform(0.35, 0.8), rnd.uniform(0.4, 1.2), G.RHODO[k % 2] if k % 3 else G.LEAF[k % 4], y=0.12)
    a, b = (98.4, 67.2), (101.2, 65.4)
    for y in (0.45, 0.9):
        G.beam(st, (a[0], y, a[1]), (b[0], y, b[1]), 0.045, STAIN)
    for q in (a, b, ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)):
        G.beam(st, (q[0], 0, q[1]), (q[0], 0.92, q[1]), 0.05, STAIN)
    plan['coll'].append({'pts': [list(a), list(b)], 'y0': 0, 'y1': 1.0})
    plan['koTrees'].append([list(p) for p in bd])

    vc.build('fix_path_curry_vc', M_VC, coll)
    st.build('fix_path_curry_steel', M_ST, coll)
    with open(PLAN, 'w') as f:
        json.dump(plan, f, separators=(',', ':'))
    bpy.ops.wm.save_mainfile()
    print('fix_path_curry: wrote', PLAN)


main()
