"""zone 'shell' (prefix G_): ground-floor shell — floor slabs, perimeter walls (inset from the exterior), ceilings,
entrance vestibules, partitions between rooms, colliders. STARTER VERSION written by the Curry lead to validate the
pipeline; owned by the shell specialist from here on (see research/interiors/curry-student-center/zone-shell.md)."""

def inset(poly, d):
    """Offset a rectilinear CCW plan polygon inward by d (edges are axis-aligned in plan)."""
    n = len(poly); lines = []
    for i in range(n):
        (u0, v0), (u1, v1) = poly[i], poly[(i + 1) % n]
        du, dv = u1 - u0, v1 - v0; L = (du * du + dv * dv) ** 0.5
        nu, nv = -dv / L, du / L
        lines.append(((u0 + nu * d, v0 + nv * d), (du, dv)))
    out = []
    for i in range(n):
        (p, a), (q, b) = lines[i - 1], lines[i]
        den = a[0] * b[1] - a[1] * b[0]
        if abs(den) < 1e-9: out.append(q); continue
        t = ((q[0] - p[0]) * b[1] - (q[1] - p[1]) * b[0]) / den
        out.append((p[0] + a[0] * t, p[1] + a[1] * t))
    return out

def wall_run(G, M, name, a, b, y0, y1, t, gaps):
    """Wall of thickness t on the inner side of plan segment a->b (CCW outline), with gaps [(s0, s1, head_y)] along it."""
    (u0, v0), (u1, v1) = a, b
    du, dv = u1 - u0, v1 - v0; L = (du * du + dv * dv) ** 0.5
    ex, ev = du / L, dv / L; nu, nv = -ev, ex
    cuts = [(0.0, 0.0, None)] + sorted(gaps) + [(L, L, None)]
    k = 0
    for (s_prev0, s_prev1, _), (s0, s1, head) in zip(cuts, cuts[1:]):
        if s0 - s_prev1 > 0.05:
            pa, pb = (u0 + ex * s_prev1, v0 + ev * s_prev1), (u0 + ex * s0, v0 + ev * s0)
            G.useg(f'G_{name}_{k}', M['wall_paint'], pa, pb, t, y0, y1)
            G.useg(f'COL_G_{name}_{k}', None, pa, pb, t, y0, y1); k += 1
        if head is not None and s1 > s0:
            G.useg(f'G_{name}_head{k}', M['wall_paint'], (u0 + ex * s0, v0 + ev * s0), (u0 + ex * s1, v0 + ev * s1), t, head, y1)

def build(bk, G, M):
    P = G.PLAN; d = P['shell']['inset']['d']; t = P['shell']['wall_t']
    FL, CL = G.Y('upper'), G.Y('ceiling')
    main = inset(P['shell']['main_outline']['poly'], d)
    # floor slab (visible) + walkable, ceiling
    G.uprism('G_floor_main', M['floor_tile'], main, FL - 0.1, FL)
    for k, (a0, a1, b0, b1) in enumerate(P['shell']['walk_rects']):
        G.ubox(f'WALK_G_floor_{k}', None, a0, a1, FL - 0.1, FL, b0, b1)
    G.uprism('G_ceiling_main', M['ceiling'], main, CL, CL + 0.05)
    # perimeter walls with door gaps
    doors = [dd for dd in P['doors'] if dd['id'] in ('south', 'southwest', 'nw_court', 'nw_canopy')]
    n = len(main)
    for i in range(n):
        a, b = main[i], main[(i + 1) % n]
        du, dv = b[0] - a[0], b[1] - a[1]; L = (du * du + dv * dv) ** 0.5
        gaps = []
        for dd in doors:
            iu = dd.get('inner_u', dd['u']) + (d if dd['n'][0] < 0 else 0)
            iv = dd['v'] + (d if dd['n'][1] < 0 else 0)
            # project the door centre onto this edge; accept if within 0.6 m of the line
            s = ((iu - a[0]) * du + (iv - a[1]) * dv) / L
            off = abs((iu - a[0]) * (-dv) + (iv - a[1]) * du) / L
            if off < 0.6 and 0 < s < L:
                w = dd['w'] + 0.4
                gaps.append((s - w / 2, s + w / 2, FL + dd['h'] + 0.2))
        wall_run(G, M, f'perim{i}', a, b, FL, CL, t, gaps)
    # downlights on a 3 m grid (visual only), inside the main block bbox, skipped later by specialists if needed
    us = [p[0] for p in main]; vs = [p[1] for p in main]
    pip = G.pip
    u = min(us) + 1.5
    k = 0
    while u < max(us) - 1:
        v = min(vs) + 1.5
        while v < max(vs) - 1:
            if pip(u, v, main):
                G.ubox(f'G_light_{k}', M['light'], u - 0.3, u + 0.3, CL - 0.02, CL, v - 0.3, v + 0.3); k += 1
            v += 3.0
        u += 3.0
