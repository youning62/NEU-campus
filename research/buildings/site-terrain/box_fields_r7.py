"""Repair r7 (owner decision 2026-12-26: do NOT raise the Richards / Ell platform; lower the red box round Curry so the
Richards mural stair is 9 risers x 0.16 again -> L = 0.00 - 9 x 0.16 = -1.44, the whole box ONE flat level; where there is
a stair add risers, where there is none an extra-long, very gentle slope). Curry east lane part (site-curry-east):
  * OLD = the pre-r6 plans (.agent/repair/backup/r6pre: lane floor -1.30, the r3 grid outside the core);
  * NEW: core (north lane, red-awning court, east entrance forecourt) -1.44; the drive DS between the koi-pond garden and
    Robinson is the box's east lane: flat -1.44 all the way to its mouth on the east drive (z 84) - the slope back to
    grade is the long east-zone incline (site-sculpture-court.js EZ), not a short ramp in the lane; the ramps that leave
    the box elsewhere (Mugar / Dodge ramp r1 / r2, lane EL to the Science Quad, NE lobe) keep their 0 ends: depths x 1.44/1.30;
  * the koi-pond garden KG (between Curry's NE face and DS, owner shot 1: chairs / pond / lawn on a raised bed with a
    sawtooth retaining face) comes down to L: lawn flush with the walk, pond rim (coping) at L + 0.10, a shallow basin
    (bed L - 0.35); the DS-side retaining walls (r3 walls 0 and 2) and their colliders are gone.
-> _site-curry-east/plan.json, r3.json, props.json (pond, kg, colliders). Always rebuilt from the r6pre plans.
usage: python3 -I research/buildings/site-terrain/box_fields_r7.py"""
import json, os, math
import numpy as np
from matplotlib.path import Path
HERE = os.path.dirname(os.path.abspath(__file__)); REPO = os.path.abspath(os.path.join(HERE, '..', '..', '..'))
J = lambda p: json.load(open(os.path.join(REPO, p)))
def W_(p, d): json.dump(d, open(os.path.join(REPO, p), 'w'), separators=(',', ':'))
L = -1.44
B = '.agent/repair/backup/r6pre/src_world_b_core_'
CEp = 'src/world/b/core/_site-curry-east/plan.json'; R3p = 'src/world/b/core/_site-curry-east/r3.json'; PRp = 'src/world/b/core/_site-curry-east/props.json'
CE, R3, PR = J(B + '_site-curry-east_plan.json'), J(B + '_site-curry-east_r3.json'), J(B + '_site-curry-east_props.json')
D_OLD = 1.3; K = -L / D_OLD
KG = [[164.2, 55.4], [155.8, 59.7], [171.8, 89.7], [179.8, 84.0], [177.5, 80.0], [172.0, 70.0], [168.0, 62.5]]
G3 = np.array(R3['d'], float).reshape(R3['nz'], R3['nx']) / 1000.0
xs = R3['x0'] + np.arange(R3['nx']) * R3['c']; zs = R3['z0'] + np.arange(R3['nz']) * R3['c']
XX, ZZ = np.meshgrid(xs, zs); P = np.c_[XX.ravel(), ZZ.ravel()]
inp = lambda poly, r=0.0: Path(np.array(poly)).contains_points(P, radius=r).reshape(XX.shape)
core, ds, lobe = inp(CE['core']), inp(R3['DS'], 0.3), inp(R3['lobe'])
Gn = np.where(core, K * G3, K * G3)          # core cells are overridden by -D in the JS anyway
Gn = np.where(ds & ~core & ~lobe, L, Gn)
# r7b: the strip round DS's east edge / mouth (the box's east edge, the uncovered strip south of the mouth: now drawn at L by
# ez-drape) is L too, so the lane meets it flush (no 0.3-1.1 m rise at the grid edge, no plinth)
Gn = np.where(inp(R3['DS'], 2.0) & ~core & ~lobe, L, Gn)
R3['d_old'] = R3['d']; R3['d'] = [int(round(v * 1000)) for v in Gn.ravel()]
R3['walls'] = [w for i, w in enumerate(R3['walls']) if i not in (0, 2, 4)]       # DS-side retaining walls of the koi garden; r7b: DS east plinth
R3['note'] = 'repair r7 (box_fields_r7.py): depths x %.4f, DS flat %.2f to its mouth (the east-zone incline takes over); koi-garden walls gone; ' % (K, L) + R3['note']
W_(R3p, R3)
ks = lambda y: round(y * K, 4)
CE['D_old'] = D_OLD; CE['D'] = -L
for r in ('r1', 'r2'): CE[r]['y0'] = ks(CE[r]['y0']); CE[r]['y1'] = ks(CE[r]['y1'])
for r in ('land', 'well', 'dock'): CE[r]['y'] = ks(CE[r]['y'])
# r7b: the Dodge / Ell ramp (r1 + r2, 37.1 m from the platform at 0 down to L): ONE uniform grade (3.9 %) instead of
# 1.5 % + 5.5 % (owner: the ramp goes down to L at an ADA-gentle grade)
_l1 = math.dist(CE['r1']['a'], CE['r1']['b']); _l2 = math.dist(CE['r2']['a'], CE['r2']['b'])
CE['r1']['y1'] = CE['r2']['y0'] = round(L * _l1 / (_l1 + _l2), 4)
CE['land']['y'] = CE['r1']['y1']          # the turn landing between r1 and r2 at the junction height
for s in [CE['wellStair'], CE['dockStair']] + CE['stairs']: s['y0'] = ks(s['y0']); s['rise'] = round(s['rise'] * K, 4)
for p in CE['podiums']: p['y'] = ks(p['y'])
# r8 (owner: risers 0.15-0.17): Blackman's loading-dock stair and its NE-door stoop stair were 7 x 0.206 after the r7
# depth scale; now 9 x 0.16 (run 0.30), the two far corners pushed 0.6 m further out along the stair (into the lane)
def _more_risers(s, n=9):
    o, a, ext = s['o'], s['a'], (n - s['n']) * s['run']
    d = [(p[0] - o[0]) * a[0] + (p[1] - o[1]) * a[1] for p in s['poly']]
    far = max(d)
    s['poly'] = [[round(p[0] + a[0] * ext, 3), round(p[1] + a[1] * ext, 3)] if di > far - 0.05 else p for p, di in zip(s['poly'], d)]
    s['n'] = n; s['rise'] = round(-L / n, 4)
for s in [CE['dockStair']] + CE['stairs']:
    if s['n'] < 9: _more_risers(s)
CE['apron']['y'] = ks(CE['apron']['y'])
CE['note'] = 'repair r7: lane floor -%.2f (was -%.2f), every depth x %.4f (box_fields_r7.py)' % (-L, D_OLD, K)
W_(CEp, CE)
def gat(Gr, x, z):
    i = min(max((x - R3['x0']) / R3['c'], 0), R3['nx'] - 1.001); j = min(max((z - R3['z0']) / R3['c'], 0), R3['nz'] - 1.001)
    i0, j0 = int(i), int(j); fi, fj = i - i0, j - j0
    return float(Gr[j0, i0] * (1 - fi) * (1 - fj) + Gr[j0, i0 + 1] * fi * (1 - fj) + Gr[j0 + 1, i0] * (1 - fi) * fj + Gr[j0 + 1, i0 + 1] * fi * fj)
pipk = Path(np.array(KG))
for c in PR['colliders']:
    g = c.get('circle') or (c.get('poly') or c.get('line'))
    x, z = (g[0], g[1]) if c.get('circle') else (sum(q[0] for q in g) / len(g), sum(q[1] for q in g) / len(g))
    y0, y1 = c['y']
    if pipk.contains_point((x, z)): c['y'] = [round(y0 + L, 3), round(y1 + L, 3)]; continue
    inc = Path(np.array(CE['core'])).contains_point((x, z))
    d = (L + D_OLD) if inc else gat(Gn, x, z) - gat(G3, x, z)
    if abs(d) < 1e-3: continue
    c['y'] = [round(y0 + d, 3) if -2.9 < y0 < 0 else y0, round(y1 + d, 3) if y1 < 0 else y1]
pd = PR['walk']['pond']
pd['yBed'] = round(L - 0.35, 3); pd['yCope'] = round(L + 0.10, 3)
PR['walk']['kg'] = {'poly': KG, 'y': L}
PR.pop('note_r6', None)
PR['note_r7'] = 'repair r7: koi garden kg flush at L (pond rim L+0.10, bed L-0.35); colliders moved with the floor (box_fields_r7.py)'
W_(PRp, PR)
print('ce r7: K %.4f' % K)
