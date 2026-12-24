"""usage: python3 lm.py spec.json  -> writes <spec>.lm.json and runs pose_fit
spec: {"image":[W,H], "guess":{...}, "fixed":{...},
       "frames": {"name": {"a":[x,z], "b":[x,z], "n":[nx,nz]}},   # n = outward normal (unit-ish)
       "pts": [["label", "frame", u, d, y, px, py_or_null], ...],
       "xyz": [["label", x, y, z, px, py], ...]}"""
import json, sys, math, subprocess, os
s = json.load(open(sys.argv[1]))
L = []
for name, fr, u, d, y, px, py in s.get('pts', []):
    F = s['frames'][fr]; a, b = F['a'], F['b']
    l = math.dist(a, b); t = ((b[0]-a[0])/l, (b[1]-a[1])/l)
    n = F.get('n')
    if n is None: n = (-t[1], t[0])
    nl = math.hypot(*n); n = (n[0]/nl, n[1]/nl)
    m = {'name': name, 'x': a[0]+t[0]*u+n[0]*d, 'z': a[1]+t[1]*u+n[1]*d, 'y': y, 'u': px}
    if py is not None: m['v'] = py
    L.append(m)
for name, x, y, z, px, py in s.get('xyz', []):
    m = {'name': name, 'x': x, 'z': z, 'y': y, 'u': px}
    if py is not None: m['v'] = py
    L.append(m)
o = {'image': s['image'], 'guess': s['guess'], 'fixed': s.get('fixed', {}), 'landmarks': L}
p = sys.argv[1].replace('.json', '.lm.json')
json.dump(o, open(p, 'w'), indent=1)
subprocess.run(['python3', '-I', '.claude/skills/site-photo-match/scripts/pose_fit.py', p, '--out', sys.argv[1].replace('.json', '.fit.json')])
