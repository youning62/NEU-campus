"""build a pose_fit landmark json from facade-u landmarks (*_lm.py in research/buildings/{meserve,holmes,lake}-hall/match).
usage: python3 -I make_lm.py spec_lm.py out-lm.json"""
import json, math, sys
ns = {}; exec(open(sys.argv[1]).read(), ns)
def P(a, b, u):
    L = math.hypot(b[0]-a[0], b[1]-a[1]); return (a[0]+(b[0]-a[0])*u/L, a[1]+(b[1]-a[1])*u/L)
lms = []
for (name, fac, u, y, px, py) in ns['LM']:
    a, b = ns['F'][fac]; x, z = P(a, b, u)
    d = {'name': name, 'x': round(x, 3), 'z': round(z, 3), 'y': y, 'u': px}
    if py is not None: d['v'] = py
    lms.append(d)
json.dump({'image': ns['IMAGE'], 'free': ns.get('FREE', []), 'fixed': ns.get('FIXED', {}), 'guess': ns['GUESS'], 'landmarks': lms}, open(sys.argv[2], 'w'), indent=1)
