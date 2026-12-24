#!/usr/bin/env python3
"""Shoot game frames only from the poses written in match/plan.json (site-photo-match rule).

usage: python3 -I research/buildings/site-hurtig-robinson/match/shoot.py --dir <build dir> --out <png dir> [pose ...]
       (no pose names = all poses). Poses with "exact": true (pose_fit solutions)
       are shot with shot.mjs --exact, which keeps the fitted feet height. Files are written as <out>/game-<pose>.png. Shots run one at a time.
"""
import json, os, subprocess, sys

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, '..', '..', '..', '..'))
P = json.load(open(os.path.join(HERE, 'plan.json')))['poses']
a = sys.argv[1:]
bdir = a[a.index('--dir') + 1]; out = a[a.index('--out') + 1]
names = [x for i, x in enumerate(a) if not x.startswith('--') and a[i - 1] not in ('--dir', '--out')] or list(P)
for n in names:
    ps = P[n]; cam = ','.join(str(v) for v in ps['cam']); w, h = ps['size']
    png = os.path.join(out, 'game-%s.png' % n)
    cmd = ['node', 'tools/shot.mjs', png, cam, str(ps['hour']), str(w), str(h), '--dir=' + bdir] + (['--exact'] if ps.get('exact') else [])
    print(' '.join(cmd), flush=True)
    r = subprocess.run(cmd, cwd=REPO, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, timeout=600)
    print('  ->', png, 'ok' if os.path.exists(png) and r.returncode == 0 else 'FAILED (rc %d)' % r.returncode, flush=True)
