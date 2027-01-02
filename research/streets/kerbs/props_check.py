#!/usr/bin/env python3
"""Street props vs the rebuilt ground: which instances (trees, lamps, hydrants, signs, bins, ...) stand on surfaces the
region pass changed, in the roadway, on a ramp / flare / pad / apron, on a kerb line, or at the wrong height.
usage: python3 -I props_check.py <props.json> <surfaces.json> <base2.json> <out.json>
props.json: [[name, x, y, z], ...] (props_dump.mjs)"""
import sys, json, math
from collections import defaultdict
from shapely.geometry import Polygon, Point, LineString
from shapely.ops import unary_union
from shapely.strtree import STRtree

props = json.load(open(sys.argv[1])); S = json.load(open(sys.argv[2])); B = json.load(open(sys.argv[3])); OUT = sys.argv[4]
Y = dict(road=0.02, parking=0.02, grass=0.01, yard=0.15, plaza=0.05, path=0.05, brick=0.15, conc=0.15)

def ex(e): return Polygon(e['o'], e['h']).buffer(0)
CM = unary_union([ex(e) for e in S['cm']]) if isinstance(S['cm'], list) else None
new = []   # (geom, kind, y)
for k, lst in S['flat'].items():
    for e in lst: new.append((ex(e), k, Y.get(k, 0.15)))
for s in S['solid']:
    for e in s['e']: new.append((ex(e), 'solid:' + s['t'], None))
tree = STRtree([g for g, _, _ in new])
walls = [LineString([(w[0], w[1]), (w[3], w[4])]) for w in S['walls']]
wtree = STRtree(walls)

def bexl(ex_):
    o = ex_['outer']; hs = ex_.get('holes') or []
    return Polygon(o, hs).buffer(0)
base = []
for k in ('road', 'parking', 'sidewalk', 'sidewalkConc', 'plaza', 'path', 'grass', 'yard'):
    for e in B.get(k, []):
        try: base.append((bexl(e), k))
        except Exception: pass
btree = STRtree([g for g, _ in base])

def surf_new(p):
    best = None
    for i in tree.query(p):
        g, k, y = new[i]
        if g.contains(p): best = (k, y) if best is None or k.startswith('solid') else best
    return best
def surf_base(p):
    hits = [base[i][1] for i in btree.query(p) if base[i][0].contains(p)]
    order = ['yard', 'sidewalk', 'sidewalkConc', 'plaza', 'path', 'grass', 'parking', 'road']
    for k in order:
        if k in hits: return k
    return None

rows = []; by = defaultdict(lambda: defaultdict(int))
for row in props:
    nm, x, y, z = row[:4]; kind = row[4] if len(row) > 4 else 'i'
    if kind == 'm': nm = nm + ' [mesh %sx%s h%s]' % tuple(row[5:8])
    p = Point(x, z)
    if CM is not None and not CM.buffer(0.3).contains(p): continue
    sn = surf_new(p); sb = surf_base(p)
    dk = min((walls[i].distance(p) for i in wtree.query(p.buffer(0.6))), default=9)
    issue = []
    if sn is None: continue
    k, yn = sn
    if k in ('road', 'parking') and sb not in ('road', 'parking'): issue.append('now in the roadway (was %s)' % sb)
    if k.startswith('solid:') and any(t in k for t in ('ramp', 'flare', 'apron', 'pad')): issue.append('on a %s' % k[6:])
    if dk < 0.25 and not nm.lower().startswith(('tree', 'trunk')): issue.append('on the kerb line (%.2f m)' % dk)
    if yn is not None and abs(y - yn) > 0.06: issue.append('base y %.3f vs new surface %.2f (%s)' % (y, yn, k))
    by[nm][k] += 1
    if issue: rows.append(dict(name=nm, x=x, z=z, y=y, new=k, base=sb, kerb_d=round(dk, 2), issue='; '.join(issue)))
json.dump(dict(conflicts=rows, surfaces=by), open(OUT, 'w'), indent=1)
print('props in CM by surface:')
for nm, d in sorted(by.items()): print('  %-32s %s' % (nm[:32], dict(d)))
print('conflicts', len(rows))
for r in rows: print('  %-28s (%.1f, %.1f) y %.3f new %-18s base %-12s %s' % (r['name'][:28], r['x'], r['z'], r['y'], r['new'], r['base'], r['issue']))
