"""Repair r6: exact OLD / NEW floor functions of the Hayden / Blackman corridor for box_warp_r6.py: the blackman-path stairs
and landings (blackman-auditorium.js formula), site-ell-ring's stoops, else the corridor floor (-1.44 -> -0.53).
OLD = the pre-r6 plans (.agent/repair/backup/r6pre), NEW = the plans written by box_fields_r6.py."""
import json, os, math
_REPO = os.environ.get('REPO_ROOT', '/tmp/claude-0/s/457294319962/scratchpad/rb')
def _J(p): return json.load(open(os.path.join(_REPO, p)))
_B = '.agent/repair/backup/r6pre/'
_OB, _ORG = _J(_B + 'src_world_b_core__site_blackman-path.json'), _J(_B + 'src_world_b_core__site-ell-ring_plan.json')
_NB, _NRG = _J('src/world/b/core/_site/blackman-path.json'), _J('src/world/b/core/_site-ell-ring/plan.json')
def _pip(x, z, p):
    c = False
    for i in range(len(p)):
        ax, az = p[i]; bx, bz = p[i - 1]
        if (az > z) != (bz > z) and x < (bx - ax) * (z - az) / (bz - az) + ax: c = not c
    return c
def _segd(x, z, a, b):
    ex, ez = b[0] - a[0], b[1] - a[1]; L2 = ex * ex + ez * ez or 1e-9
    t = max(0, min(1, ((x - a[0]) * ex + (z - a[1]) * ez) / L2)); return math.hypot(x - a[0] - ex * t, z - a[1] - ez * t)
def _mk(BP, RG):
    floor = -RG['D']
    def h(x, z):
        for w in BP['walk']:
            if w.get('y0') is None or not _pip(x, z, w['poly']): continue
            b = w['y0']
            if w['kind'] == 'flat': return b + w['y']
            if w['kind'] == 'stair':
                d = (x - w['o'][0]) * w['a'][0] + (z - w['o'][1]) * w['a'][1]
                return b + min(w['top'], max(0, math.ceil(d / w['run']) * w['rise']))
        for s in RG['stoops']:
            if not _pip(x, z, s['poly']): continue
            d = (x - s['o'][0]) * s['n'][0] + (z - s['o'][1]) * s['n'][1]
            if d <= s['land']: return s['top']
            return max(s['floor'], s['top'] - math.ceil((d - s['land']) / s['run'] - 1e-6) * s['rise'])
        return floor
    return h
old = _mk(_OB, _ORG); new = _mk(_NB, _NRG)
_POLYS = [_ORG['mask']] + [w['poly'] for w in _OB['walk'] if 'poly' in w] + [p['mask'] for p in _OB['pits']]
def region(x, z):
    for p in _POLYS:
        if _pip(x, z, p): return True
    for p in _POLYS:
        for i in range(len(p)):
            if _segd(x, z, p[i - 1], p[i]) < 1.0: return True
    return False
