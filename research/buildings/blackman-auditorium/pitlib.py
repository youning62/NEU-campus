"""Sunken stairwells / forecourts below grade (owner feedback 2026-12-20): shared Blender-side builder.

A pit is an opening polygon at grade (game x,z) with a floor below 0. The engine cuts the ground there
(ctx.pits.add(poly), stencil) and walks the floor (ctx.walkable.addPit); the interior meshes built here are named
`pit_*` and carry the custom property pit = 1 (glTF extras -> userData.pit) so the ground cut never hides them.

Plan entries written for the JS side (see blackman-auditorium.js corridor() / site-core-paths.js):
  plan['pits']  : [{'mask': poly, 'walk': [{'kind': 'pit', 'poly', 'y'} | {'kind': 'pitstair', 'poly', 'o', 'a', 'rise',
                   'run', 'depth'} | {'kind': 'pitfan', 'poly', 'c', 'r0', 'tread', 'rise', 'depth'}]}]
  plan['coll']  : wall colliders (y0 = floor - 0.2, y1 = 0.25) + railings at grade (y0 = 0, y1 = 1.0)
"""
import math

COPE = 0.08        # coping / grade-stone top (site brick paving sits at 0.04)
COPE_W = 0.3


def area2(poly):
    return sum(poly[i][0] * poly[(i + 1) % len(poly)][1] - poly[(i + 1) % len(poly)][0] * poly[i][1] for i in range(len(poly))) / 2


def outward(poly, i):
    """unit outward normal (x,z) of edge i"""
    a, b = poly[i], poly[(i + 1) % len(poly)]
    dx, dz = b[0] - a[0], b[1] - a[1]; L = math.hypot(dx, dz) or 1e-9
    nx, nz = dz / L, -dx / L          # right-hand normal
    s = 1 if area2(poly) > 0 else -1
    # for a polygon with positive signed area (x,z), the right-hand normal points outward
    return (nx * s, nz * s)


def walls(mb, poly, depth, col, top=COPE, skip=(), pieces=None):
    """inner retaining walls from -depth to top along every edge (pieces: {edge: [(f0, f1), ...]} partial spans)"""
    n = len(poly)
    for i in range(n):
        if i in skip:
            continue
        a, b = poly[i], poly[(i + 1) % n]
        for (f0, f1) in (pieces or {}).get(i, [(0.0, 1.0)]):
            p0 = (a[0] + (b[0] - a[0]) * f0, a[1] + (b[1] - a[1]) * f0)
            p1 = (a[0] + (b[0] - a[0]) * f1, a[1] + (b[1] - a[1]) * f1)
            mb.face([(p0[0], -depth, p0[1]), (p1[0], -depth, p1[1]), (p1[0], top, p1[1]), (p0[0], top, p0[1])], col)


def floor(mb, poly, depth, col):
    mb.face([(p[0], -depth, p[1]) for p in poly], col)
    mb.face([(p[0], -depth, p[1]) for p in poly][::-1], col)


def coping(mb, poly, edges, col, w=COPE_W, top=COPE):
    """granite strip just outside the given edges, mitred at shared corners"""
    n = len(poly)
    for i in edges:
        a, b = poly[i], poly[(i + 1) % n]
        nx, nz = outward(poly, i)
        dx, dz = b[0] - a[0], b[1] - a[1]; L = math.hypot(dx, dz) or 1e-9
        ux, uz = dx / L, dz / L
        ea = w if (i - 1) % n in edges else 0.0
        eb = w if (i + 1) % n in edges else 0.0
        q = [(a[0], a[1]), (b[0], b[1]), (b[0] + nx * w + ux * eb, b[1] + nz * w + uz * eb), (a[0] + nx * w - ux * ea, a[1] + nz * w - uz * ea)]
        mb.box8([(p[0], top - 0.2, p[1]) for p in q] + [(p[0], top, p[1]) for p in q], col)


def pipe_rail(beam, mb, pts, col, h=0.95, mid=0.5, w=0.045, post=1.4, bal=None):
    """railing along pts = [(x, yGround, z), ...]: top rail at yGround + h, optional mid rail, posts (or balusters)"""
    for i in range(len(pts) - 1):
        (x0, g0, z0), (x1, g1, z1) = pts[i], pts[i + 1]
        beam(mb, (x0, g0 + h, z0), (x1, g1 + h, z1), w, col)
        if mid:
            beam(mb, (x0, g0 + mid, z0), (x1, g1 + mid, z1), w * 0.75, col)
        if bal:
            beam(mb, (x0, g0 + 0.1, z0), (x1, g1 + 0.1, z1), 0.03, col)
        L = math.hypot(x1 - x0, z1 - z0); step = bal or post
        k = max(1, int(round(L / step)))
        for j in range(k + (1 if i == len(pts) - 2 else 0)):
            f = j / k; x = x0 + (x1 - x0) * f; z = z0 + (z1 - z0) * f; g = g0 + (g1 - g0) * f
            ww = (0.05 if (not bal or j % max(1, int(post / bal)) == 0) else 0.018)
            beam(mb, (x, g, z), (x, g + h, z), ww, col)


def tag_pit(ob):
    ob['pit'] = 1
    return ob
