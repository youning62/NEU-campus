"""Repair r7 (from fields_ce_r6.py; NEW = box_fields_r7.py plans, + the koi garden KG: old 0, new L): exact OLD / NEW floor functions of the Curry east lane for box_warp_r6.py (the same priority as
site-curry-east.js height(): landing, ramps r1 / r2, well stair, well, dock, dock stair, podiums, stairs, then the field
-D in the core / r3 grid elsewhere). OLD = the pre-r6 plans (.agent/repair/backup/r6pre), NEW = the plans written by
box_fields_r6.py. region = lane mask / DS / EL / lobe, 1 m both ways."""
import json, os, math
_REPO = os.environ.get('REPO_ROOT', '/tmp/claude-0/s/457294319962/scratchpad/rb')
def _J(p): return json.load(open(os.path.join(_REPO, p)))
_B = '.agent/repair/backup/r6pre/'
_OP, _OR = _J(_B + 'src_world_b_core__site-curry-east_plan.json'), _J(_B + 'src_world_b_core__site-curry-east_r3.json')
_NP, _NR = _J('src/world/b/core/_site-curry-east/plan.json'), _J('src/world/b/core/_site-curry-east/r3.json')
def _pip(x, z, p):
    c = False
    for i in range(len(p)):
        ax, az = p[i]; bx, bz = p[i - 1]
        if (az > z) != (bz > z) and x < (bx - ax) * (z - az) / (bz - az) + ax: c = not c
    return c
def _segd(x, z, a, b):
    ex, ez = b[0] - a[0], b[1] - a[1]; L2 = ex * ex + ez * ez or 1e-9
    t = max(0, min(1, ((x - a[0]) * ex + (z - a[1]) * ez) / L2)); return math.hypot(x - a[0] - ex * t, z - a[1] - ez * t)
def _mk(P, R3):
    G, GX, GZ = R3['d'], R3['nx'], R3['nz']
    def gridY(x, z):
        i = (x - R3['x0']) / R3['c']; j = (z - R3['z0']) / R3['c']
        i = min(max(i, 0), GX - 1.001); j = min(max(j, 0), GZ - 1.001); i0, j0 = int(i), int(j); fi, fj = i - i0, j - j0; k = j0 * GX + i0
        return (G[k] * (1 - fi) * (1 - fj) + G[k + 1] * fi * (1 - fj) + G[k + GX] * (1 - fi) * fj + G[k + GX + 1] * fi * fj) / 1000
    def along(r, x, z):
        (ax, az), (bx, bz) = r['a'], r['b']; L = math.hypot(bx - ax, bz - az)
        t = max(0, min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / (L * L))); return r['y0'] + (r['y1'] - r['y0']) * t
    def stepY(s, x, z):
        d = (x - s['o'][0]) * s['a'][0] + (z - s['o'][1]) * s['a'][1]
        k = min(s['n'], max(0, math.ceil(d / s['run'] - 1e-6))); return s['y0'] - s['rise'] * k
    def h(x, z):
        if _pip(x, z, P['land']['poly']): return P['land']['y']
        if _pip(x, z, P['r1']['poly']): return along(P['r1'], x, z)
        if _pip(x, z, P['r2']['poly']): return along(P['r2'], x, z)
        if _pip(x, z, P['wellStair']['poly']): return stepY(P['wellStair'], x, z)
        if _pip(x, z, P['well']['poly']): return P['well']['y']
        if _pip(x, z, P['dock']['poly']): return P['dock']['y']
        if _pip(x, z, P['dockStair']['poly']): return stepY(P['dockStair'], x, z)
        for p in P['podiums']:
            if _pip(x, z, p['poly']): return p['y']
        for s in P['stairs']:
            if _pip(x, z, s['poly']): return stepY(s, x, z)
        return -P['D'] if _pip(x, z, P['core']) else gridY(x, z)
    return h
_old0 = _mk(_OP, _OR); _new0 = _mk(_NP, _NR)
_KG = _J('src/world/b/core/_site-curry-east/props.json')['walk']['kg']
def _inkg(x, z): return _pip(x, z, _KG['poly']) and not _pip(x, z, _OR['DS'])
def old(x, z): return 0.0 if _inkg(x, z) else _old0(x, z)
def new(x, z): return _KG['y'] if _inkg(x, z) else _new0(x, z)
_POLYS = [_OP['mask'], _OR['DS'], _OR['EL'], _OR['lobe'], _KG['poly']]
def region(x, z):
    for p in _POLYS:
        if _pip(x, z, p): return True
    for p in _POLYS:
        for i in range(len(p)):
            if _segd(x, z, p[i - 1], p[i]) < 1.0: return True
    return False
