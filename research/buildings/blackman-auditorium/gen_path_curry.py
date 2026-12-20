"""Curry Student Center west-entrance forecourt (photo-fix rounds 2 + 4, owner photo 2): the forecourt in front of the
red "Curry / Student Center" canopy is SUNKEN (~0.85 m): a curved granite fan stair descends from the corridor to it
(convex toward the door), a short straight stair climbs out of its south end to the court under the cantilever,
stainless pipe rails round the opening and down the fan, a brick-walled planter with rocks right of the door, curbed
bed with shrubs north of the opening.

Builds `pit_curry_*` (the sunken interior, custom prop pit = 1 -> never cut by the ground stencil) and
`fix_path_curry_*` objects in assets/blender/core/site-core-paths.blend and writes
src/world/b/core/_site/curry-forecourt.json (pits / colliders / keep-outs, read by site-core-paths.js).
The Curry door itself (curry-student-center.js) sits at the forecourt floor (PIT = 0.85 there).

usage: blender -b assets/blender/core/site-core-paths.blend --python research/buildings/blackman-auditorium/gen_path_curry.py
"""
import bpy, math, json, os, sys, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import gen_path as G
import pitlib as PL

REPO = G.REPO
PLAN = os.path.join(REPO, 'src/world/b/core/_site/curry-forecourt.json')
rnd = random.Random(7)
STAIN = '#b4b8bc'; ROCK = ['#8e8b85', '#9d9a93', '#7f7c77']

# Curry local frame (curry-student-center.js): W(u, v), u east-ish (door face at u = 2.3), v north-ish
O = (127.4, 113.5); TU = (0.8813619, -0.47244174); NV = (-0.47244174, -0.8813619)
W = lambda u, v: (O[0] + TU[0] * u + NV[0] * v, O[1] + TU[1] * u + NV[1] * v)
D = 0.85; NR = 5; RISE = D / NR                     # forecourt depth (photo 2: 5 risers)
CF = (-7.0, 51.6); RT = 2.6; TREAD = 0.35           # fan centre (u, v), top radius, radial tread
TH0, TH1 = -62.0, 32.0                              # fan span (deg, 0 = +u toward the door at v 52)
RB = RT + (NR - 1) * TREAD                          # bottom radius (forecourt floor beyond)
SU0, SU1, SV_TOP = -1.9, 0.1, 44.6 - (NR - 1) * 0.3 # south stair out of the pit (to the cantilever court)


def F(u, v):
    p = W(u, v); return (round(p[0], 3), round(p[1], 3))


def fanp(r, th):
    a = math.radians(th); return (CF[0] + r * math.cos(a), CF[1] + r * math.sin(a))


def P3(uv, y):
    p = W(*uv); return (p[0], y, p[1])


def main():
    coll = bpy.data.collections.get('fix_path_curry') or bpy.data.collections.new('fix_path_curry')
    if coll.name not in bpy.context.scene.collection.children and not any(coll.name in c.children for c in bpy.data.collections):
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
    vc, st = G.MB(), G.MB()          # at grade (bed)
    pv, ps = G.MB(), G.MB()          # pit interior
    plan = {'pits': [], 'coll': [], 'ko': [], 'koTrees': []}
    GR = '#b0aea8'; FLOOR = '#a3685a'; WALL = '#b3afa6'

    # ---- opening outline (u, v): fan top arc, fan south edge, floor, south stair, planter line, door wall, north edge
    NA = 16
    arc = [fanp(RT, TH1 - (TH1 - TH0) * j / NA) for j in range(NA + 1)]          # +32 -> -62 at the top radius
    uv = arc + [fanp(RB, TH0), (SU0, 44.6), (SU0, SV_TOP), (SU1, SV_TOP), (SU1, 44.6), (2.3, 44.6), (2.3, 54.4),
                (-3.3, 54.4), fanp(RB, TH1)]
    ol = [F(*q) for q in uv]
    n = len(ol)
    iArc = set(range(NA))                                     # fan top edges (entry)
    iFanS, iDiag, iS0, iStairTop, iS1, iPl, iDoor, iN, iN2, iFanN = NA, NA + 1, NA + 2, NA + 3, NA + 4, NA + 5, NA + 6, NA + 7, NA + 8, NA + 9
    assert iFanN == n - 1
    # door wall: open where the doors are (v 50.3..53.7); the planter fills v 44.6..49.3
    PL.walls(pv, ol, D, WALL, pieces={iDoor: [(0.0, (50.3 - 44.6) / 9.8), ((53.7 - 44.6) / 9.8, 1.0)]})
    PL.floor(pv, ol, D, FLOOR)
    PL.coping(pv, ol, sorted(iArc | {iFanS, iDiag, iS0, iStairTop, iS1, iN, iN2, iFanN}), GR)
    entry = iArc | {iStairTop}
    for i in range(n):
        if i not in entry:
            plan['coll'].append({'pts': [list(ol[i]), list(ol[(i + 1) % n])], 'y0': round(-D - 0.2, 2), 'y1': 0.25})

    # ---- fan treads (concentric, convex toward the door), darker nosing on each
    seg = 18
    for j in range(1, NR):
        r0, r1 = RT + (j - 1) * TREAD, RT + j * TREAD; y = -j * RISE
        for q in range(seg):
            a, b = TH0 + (TH1 - TH0) * q / seg, TH0 + (TH1 - TH0) * (q + 1) / seg
            c = [fanp(r0, a), fanp(r1, a), fanp(r1, b), fanp(r0, b)]
            pv.box8([P3(p, -D) for p in c] + [P3(p, y) for p in c], G.GRANITE, {'top': '#b3b1ab' if j % 2 else '#aaa8a2'})
            c2 = [fanp(r0, a), fanp(r0 + 0.05, a), fanp(r0 + 0.05, b), fanp(r0, b)]
            pv.box8([P3(p, y) for p in c2] + [P3(p, y + 0.004) for p in c2], '#8c8a85')
    # ---- south stair (climbs out toward the court under the cantilever)
    for j in range(1, NR):
        v0, v1 = SV_TOP + (j - 1) * 0.3, SV_TOP + j * 0.3
        c = [(SU0, v0), (SU1, v0), (SU1, v1), (SU0, v1)]
        pv.box8([P3(p, -D) for p in c] + [P3(p, -j * RISE) for p in c], G.GRANITE, {'top': '#b3b1ab'})

    # ---- walkable: the fan function covers the whole opening (floor beyond RB), the south stair overlaps it
    plan['pits'].append({'mask': [list(p) for p in ol], 'walk': [
        {'kind': 'pitfan', 'poly': [list(p) for p in ol], 'c': list(F(*CF)), 'r0': RT, 'tread': TREAD, 'rise': round(RISE, 4), 'depth': D},
        {'kind': 'pitstair', 'poly': [list(F(SU0, SV_TOP)), list(F(SU1, SV_TOP)), list(F(SU1, 44.62)), list(F(SU0, 44.62))],
         'o': list(F(0, SV_TOP)), 'a': [NV[0], NV[1]], 'rise': round(RISE, 4), 'run': 0.3, 'depth': D}]})
    plan['ko'].append([list(p) for p in ol])

    # ---- stainless pipe rails: round the opening at grade, down the fan (two handrails), along the south stair
    def rail(pts_uvy, mid=0.5):
        PL.pipe_rail(G.beam, ps, [P3(q[:2], q[2]) for q in pts_uvy], STAIN, h=0.92, mid=mid, w=0.045, post=1.6)
    def grade_rail(pts_uv):
        rail([(q[0], q[1], PL.COPE) for q in pts_uv])
        plan['coll'].append({'pts': [list(F(*q)) for q in pts_uv], 'y0': 0.0, 'y1': 1.0})
    # fan sides: guard at grade beside each radial edge, continuing round the opening
    def shift(uvp, i, d=0.15):
        nx, nz = PL.outward(ol, i)
        x, z = W(*uvp); x += nx * d; z += nz * d
        # back to (u, v)
        du, dv = x - O[0], z - O[1]
        return (du * TU[0] + dv * TU[1], du * NV[0] + dv * NV[1])
    grade_rail([shift(fanp(RT - 0.2, TH0), iFanS), shift(fanp(RB, TH0), iFanS), shift((SU0, 44.6), iDiag), shift((SU0, SV_TOP + 0.2), iS0)])
    grade_rail([shift((SU1, SV_TOP + 0.2), iS1), shift((SU1, 44.6), iS1)])
    grade_rail([shift((2.2, 54.4), iN), shift((-3.3, 54.4), iN), shift(fanp(RB, TH1), iN2), shift(fanp(RT - 0.2, TH1), iFanN)])
    # handrails down the fan (photo 2: stainless, mid rail), on posts at the top and bottom
    for th in (-34.0, 6.0):
        pts = [(*fanp(RT - 0.35, th), 0.04)] + [(*fanp(RT + (j - 0.5) * TREAD, th), -j * RISE) for j in range(1, NR)] + [(*fanp(RB + 0.4, th), -D)]
        rail([pts[0], pts[1], pts[-2], pts[-1]], mid=0.45)
        plan['coll'].append({'pts': [list(F(*pts[1][:2])), list(F(*pts[-2][:2]))], 'y0': -D, 'y1': 0.6})

    # ---- brick-walled planter right of the door (photo 2: red brick, granite cap, rocks + shrubs + a small tree)
    pl = [(0.3, 44.6), (2.3, 44.6), (2.3, 49.3), (0.3, 49.3)]
    plw = [F(*q) for q in pl]
    for i in range(4):
        a, b = plw[i], plw[(i + 1) % 4]
        Fr = G.Frame(a, (b[0] - a[0], b[1] - a[1]))
        L = math.hypot(b[0] - a[0], b[1] - a[1])
        Fr.box(pv, -0.12, L + 0.12, -0.12, 0.12, -D, 0.22, G.BRICK)
        Fr.box(pv, -0.15, L + 0.15, -0.15, 0.15, 0.22, 0.3, GR)
    pv.face([(q[0], 0.18, q[1]) for q in plw][::-1], G.MULCH)
    pv.face([(q[0], 0.18, q[1]) for q in plw], G.MULCH)
    cu, cv = 1.3, 46.95
    for k in range(5):
        x, z = W(cu + rnd.uniform(-0.5, 0.5), cv + rnd.uniform(-1.8, 1.8))
        G.blob(pv, x, z, rnd.uniform(0.25, 0.45), rnd.uniform(0.25, 0.4), ROCK[k % 3], y=0.15, seg=6)
    for k in range(7):
        x, z = W(cu + rnd.uniform(-0.45, 0.45), cv + rnd.uniform(-2.0, 2.0))
        G.blob(pv, x, z, rnd.uniform(0.3, 0.55), rnd.uniform(0.4, 0.9), G.LEAF[k % 4], y=0.18)
    plan['coll'].append({'pts': [list(q) for q in plw + [plw[0]]], 'y0': -D - 0.2, 'y1': 0.6})

    # ---- curbed bed with shrubs north of the opening (photo 2 left of the door); its rail now guards the opening
    bd = [(96.0, 65.9), (98.2, 63.0), (101.2, 63.4), (101.0, 65.2), (98.6, 66.9)]
    G.bed(vc, [list(p) for p in bd])
    for k in range(9):
        t = rnd.random(); u = rnd.random() * (1 - t)
        x = bd[0][0] + (bd[2][0] - bd[0][0]) * t + (bd[4][0] - bd[0][0]) * u * 0.9
        z = bd[0][1] + (bd[2][1] - bd[0][1]) * t + (bd[4][1] - bd[0][1]) * u * 0.9
        G.blob(vc, x, z, rnd.uniform(0.35, 0.8), rnd.uniform(0.4, 1.2), G.RHODO[k % 2] if k % 3 else G.LEAF[k % 4], y=0.12)
    plan['koTrees'].append([list(p) for p in bd])

    for (mb, nm, M) in ((pv, 'pit_curry_vc', M_VC), (ps, 'pit_curry_steel', M_ST)):
        PL.tag_pit(mb.build(nm, M, coll))
    vc.build('fix_path_curry_vc', M_VC, coll)
    if st.f:
        st.build('fix_path_curry_steel', M_ST, coll)
    G.ring_shift(plan)          # ring QA: the forecourt keeps its 0.85 m below the (now sunken) corridor
    with open(PLAN, 'w') as f:
        json.dump(plan, f, separators=(',', ':'))
    bpy.ops.wm.save_mainfile()
    print('fix_path_curry: wrote', PLAN)


main()
