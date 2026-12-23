"""Joint pose of one Mapillary panorama from several of its re-projected views (fetch_mapillary.py game-camera views,
vfov 70, 1280x720). Shared x, z (eye fixed); each view keeps its stored yaw/pitch plus one common yaw/pitch offset.
usage: python3 -I joint_fit.py view1.json view2.json ...   (pose_fit.py landmark files; their guess = stored shot pose)"""
import json, sys, os
import numpy as np
from scipy.optimize import least_squares
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', '..', '.claude', 'skills', 'site-photo-match', 'scripts'))
from pose_fit import project

views = [json.load(open(f)) for f in sys.argv[1:]]
g = views[0]['guess']; eye = views[0].get('fixed', {}).get('eye', 2.3); hf = 102.45


def res(p):
    x, z, dy, dp = p
    r = []
    for v in views:
        W, H = v['image']
        for L in v['landmarks']:
            u, vv, ok = project([x, z, eye, v['guess']['yaw'] + dy, v['guess']['pitch'] + dp, hf], W, H, L['x'], L['y'], L['z'])
            if not ok: r += [500, 500]; continue
            r += [u - L['u'], (vv - L['v']) if 'v' in L else 0]
    return r


s = least_squares(res, [g['x'], g['z'], 0, 0])
x, z, dy, dp = s.x
r = np.array(res(s.x)).reshape(-1, 2)
k = 0
for v, f in zip(views, sys.argv[1:]):
    print(os.path.basename(f), 'cam', f"{x:.2f},{eye - 1.68:.2f},{z:.2f},{v['guess']['yaw'] + dy:.1f},{v['guess']['pitch'] + dp:.1f},70")
    for L in v['landmarks']:
        print(f"   {L['name'][:44]:44s} du {r[k][0]:+5.0f} dv {r[k][1]:+5.0f}"); k += 1
print(f'x {x:.2f} z {z:.2f} dyaw {dy:+.1f} dpitch {dp:+.1f}  rms {np.sqrt((r ** 2).sum(1).mean()):.1f} px = {np.sqrt((r ** 2).sum(1).mean()) / 12.8:.2f} %')
