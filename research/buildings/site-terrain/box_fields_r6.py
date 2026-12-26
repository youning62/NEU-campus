"""Repair r6 (owner, v5 aerial with the red box round Curry Student Center: "everything in the box is the same height, lower
than its surroundings; only the Snell-side rose plaza stays as it is; from Richards / Ell you come DOWN by the stair and the
ramp"): one level L = -0.53 (the Curry walk ring, 4 risers below the 0.07 plaza, court-28 / court-29) for every walk round
Curry; the canopy-door pocket (6 risers lower, court-25 / 26) is the only sub-level.
This script writes the new JSON plans (the warp's exact OLD / NEW height functions are fields_ce_r6.py / fields_ring_r6.py):
  ce  : Curry east lane (site-curry-east): the north lane behind Blackman / Curry, the red-awning court and the east
        entrance forecourt were -1.30 -> -0.53; the ramps that leave the box keep their 0 ends (Mugar / Dodge ramp r1 / r2,
        lane EL east of the entrance, NE lobe: depths x 0.53/1.30); the drive DS between the koi-pond lawn and Robinson is
        the box's east lane: flat -0.53, rising to 0 only within 5 m of its mouth on the east drive (x 183-188).
        -> _site-curry-east/plan.json (D, ramp / stair / dock / podium heights), r3.json (grid), props.json colliders.
  ring: Hayden / Blackman corridor (site-ell-ring + blackman-path stairs / stairwells): -1.44 -> -0.53, so the Richards
        (mural) stair and the Dodge ramp come DOWN into a level walk (it used to sit 0.91 below the ring).
        -> _site-ell-ring/plan.json, _site/blackman-path.json.
Idempotent per part (marker 'repair r6' in the plans). usage: python3 -I research/buildings/site-terrain/box_fields_r6.py"""
import json, os, sys, math, copy
import numpy as np
from matplotlib.path import Path
HERE = os.path.dirname(os.path.abspath(__file__)); REPO = os.path.abspath(os.path.join(HERE, '..', '..', '..'))
J = lambda p: json.load(open(os.path.join(REPO, p)))
def W_(p, d): json.dump(d, open(os.path.join(REPO, p), 'w'), separators=(',', ':'))
L = -0.53
def segd(P, a, b):
    a = np.array(a, float); b = np.array(b, float); e = b - a; L2 = max(e @ e, 1e-9)
    t = np.clip(((P - a) @ e) / L2, 0, 1); return np.hypot(*(P - a - np.outer(t, e)).T)
def inp(poly, pts, r=0.0): return Path(np.array(poly)).contains_points(pts, radius=r)

# ------------------------------------------------------------------ ce
CEp = 'src/world/b/core/_site-curry-east/plan.json'; R3p = 'src/world/b/core/_site-curry-east/r3.json'
PRp = 'src/world/b/core/_site-curry-east/props.json'
CE, R3, PR = J(CEp), J(R3p), J(PRp)
D_OLD = 1.3 if 'repair r6' not in CE.get('note', '') else CE['D_old']
K = -L / D_OLD
X0, Z0, C = 108.0, -20.0, 0.5; NX, NZ = int((212 - X0) / C) + 1, int((95 - Z0) / C) + 1
XX, ZZ = np.meshgrid(X0 + np.arange(NX) * C, Z0 + np.arange(NZ) * C); PTS = np.c_[XX.ravel(), ZZ.ravel()]
G3 = np.array(R3['d'], float).reshape(R3['nz'], R3['nx']) / 1000.0
if 'repair r6' in R3.get('note', ''): G3 = np.array(R3['d_old'], float).reshape(R3['nz'], R3['nx']) / 1000.0
def g3(x, z):
    i = np.clip((x - R3['x0']) / R3['c'], 0, R3['nx'] - 1.001); j = np.clip((z - R3['z0']) / R3['c'], 0, R3['nz'] - 1.001)
    i0 = i.astype(int); j0 = j.astype(int); fi = i - i0; fj = j - j0
    return G3[j0, i0] * (1 - fi) * (1 - fj) + G3[j0, i0 + 1] * fi * (1 - fj) + G3[j0 + 1, i0] * (1 - fi) * fj + G3[j0 + 1, i0 + 1] * fi * fj
core = inp(CE['core'], PTS); mask = inp(CE['mask'], PTS); ds = inp(R3['DS'], PTS); el = inp(R3['EL'], PTS); lobe = inp(R3['lobe'], PTS)
OLD = np.where(core, -D_OLD, g3(PTS[:, 0], PTS[:, 1]))
NEW = np.where(core, L, K * OLD)
MOUTH = [(182.6, 84.0), (188.2, 84.0)]
dm = segd(PTS, *MOUTH)
# only the drive's own lane (east of the line SIDE) climbs to the mouth; the walk lane along DS's west side (x < ~182, the
# sculpture court's main path continues it) stays level; a low edge + collider on SIDE (r3.json walls, kind 'plinth')
SIDE = [(182.3, 84.0), (180.8, 79.0)]
_sx, _sz = SIDE[1][0] - SIDE[0][0], SIDE[1][1] - SIDE[0][1]
side = (PTS[:, 0] - SIDE[0][0]) * (-_sz) + (PTS[:, 1] - SIDE[0][1]) * _sx   # > 0 east of the line (verified below)
if (185 - SIDE[0][0]) * (-_sz) + (82 - SIDE[0][1]) * _sx < 0: side = -side
dsn = np.where((side > 0) & (PTS[:, 1] > SIDE[1][1] - 1.0), L * np.minimum(1.0, dm / 5.0), L)
NEW = np.where(ds & ~core & ~lobe, dsn, NEW)
OLD = OLD.reshape(NZ, NX); NEW = NEW.reshape(NZ, NX)
# the r3 grid's own extent: outside the lane / ramps the r3 field was extended by nearest value; keep NEW = K * OLD there
def ce_at(Gr, x, z):
    i = min(max((x - X0) / C, 0), NX - 1.001); j = min(max((z - Z0) / C, 0), NZ - 1.001); i0, j0 = int(i), int(j); fi, fj = i - i0, j - j0
    return float(Gr[j0, i0] * (1 - fi) * (1 - fj) + Gr[j0, i0 + 1] * fi * (1 - fj) + Gr[j0 + 1, i0] * (1 - fi) * fj + Gr[j0 + 1, i0 + 1] * fi * fj)
if 'repair r6' not in CE.get('note', ''):
    # new r3 grid (same lattice): NEW sampled
    xs = R3['x0'] + np.arange(R3['nx']) * R3['c']; zs = R3['z0'] + np.arange(R3['nz']) * R3['c']
    Gn = np.array([[ce_at(NEW, x, z) if not Path(np.array(CE['core'])).contains_point((x, z)) else K * G3[j, i]
                    for i, x in enumerate(xs)] for j, z in enumerate(zs)])
    R3['d_old'] = R3['d']; R3['d'] = [int(round(v * 1000)) for v in Gn.ravel()]
    R3['walls'].append([[list(SIDE[0]), list(SIDE[1])], 'plinth'])
    R3['note'] = 'repair r6 (box_fields_r6.py): depths x %.4f, DS flat %.2f with a 5 m ramp to its east-drive mouth; ' % (K, L) + R3['note']
    W_(R3p, R3)
    ks = lambda y: round(y * K, 4)
    CE['D_old'] = D_OLD; CE['D'] = -L
    for r in ('r1', 'r2'): CE[r]['y0'] = ks(CE[r]['y0']); CE[r]['y1'] = ks(CE[r]['y1'])
    for r in ('land', 'well', 'dock'): CE[r]['y'] = ks(CE[r]['y'])
    for s in [CE['wellStair'], CE['dockStair']] + CE['stairs']: s['y0'] = ks(s['y0']); s['rise'] = round(s['rise'] * K, 4)
    for p in CE['podiums']: p['y'] = ks(p['y'])
    CE['apron']['y'] = ks(CE['apron']['y'])
    CE['note'] = 'repair r6: lane floor -%.2f (was -%.2f), every depth x %.4f (box_fields_r6.py)' % (-L, D_OLD, K)
    W_(CEp, CE)
    for c in PR['colliders']:
        g = c.get('circle') or (c.get('poly') or c.get('line'))
        x, z = (g[0], g[1]) if c.get('circle') else (sum(q[0] for q in g) / len(g), sum(q[1] for q in g) / len(g))
        d = ce_at(NEW, x, z) - ce_at(OLD, x, z)
        if abs(d) < 1e-3: continue
        y0, y1 = c['y']
        c['y'] = [round(y0 + d, 3) if -2.9 < y0 < 0 else y0, round(y1 + d, 3) if y1 < 0 else y1]
    pd = PR['walk']['pond']
    PR['note_r6'] = 'repair r6: colliders below grade moved with the lane floor (box_fields_r6.py)'
    W_(PRp, PR)
    print('ce: plans updated, K %.4f' % K)
for nm, p in (('core 150,30', (150, 30)), ('door 164.5,46', (164.5, 46)), ('DS mid 176,72', (176, 72)), ('DS end 182,83.5', (182, 83.5)),
              ('DS 179,82', (179, 82)), ('EL mid 192,47', (192, 47)), ('NE end 182,24', (182, 24)), ('r2 mid 137,8', (137, 8))):
    print('ce %-16s old %.2f new %.2f' % (nm, ce_at(OLD, *p), ce_at(NEW, *p)))

# ------------------------------------------------------------------ ring (corridor)
RGp = 'src/world/b/core/_site-ell-ring/plan.json'; BPp = 'src/world/b/core/_site/blackman-path.json'
RG, BP = J(RGp), J(BPp)
R_OLD = -1.44
DR = L - R_OLD
if 'repair r6' not in RG.get('note', ''):
    RG['note'] = 'repair r6: corridor floor %.2f (was %.2f): level with the Curry walk ring (box_fields_r6.py)' % (L, R_OLD)
    RG['D_old'] = RG['D']; RG['D'] = -L
    for s in RG['stoops']:
        # stoop from the door (top, kept) down to the raised floor: same riser count, shorter risers
        s['rise'] = round((s['top'] - L) / s['nr'], 4); s['floor'] = L
    for t in RG['trees']: t['y'] = round(t['y'] + DR, 3)
    W_(RGp, RG)
    for w in BP['walk']:
        if w.get('y0') is None: continue
        top_abs = w['y0'] + (w['top'] if w['kind'] == 'stair' else w.get('y', 0))
        if w['kind'] == 'stair':
            n = w.get('n') or int(round(w['top'] / w['rise']))
            w['n'] = n; w['top'] = round(top_abs - L, 4); w['rise'] = round(w['top'] / n, 4)
        elif w['kind'] == 'flat': w['y'] = round(top_abs - L, 4)
        w['y0'] = L
    for p in BP['pits']:
        for w in p['walk']:
            if 'base' in w: w['base'] = L
    for c in BP['coll']:
        if c['y0'] < -0.01 or c['y1'] < -0.01:
            if c['y1'] <= 0.3: c['y0'] = round(c['y0'] + DR, 3); c['y1'] = round(c['y1'] + DR, 3)
            else: c['y0'] = round(c['y0'] + DR, 3) if c['y0'] < -0.01 else c['y0']
    BP['note_r6'] = 'repair r6: corridor at %.2f (box_fields_r6.py): stairs keep their tops and riser counts, stairwells move with the floor' % L
    W_(BPp, BP)
    print('ring: plans updated, +%.2f' % DR)
