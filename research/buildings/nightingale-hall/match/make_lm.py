"""Write pose_fit landmark files from photo observations given as (arc bay, jamb side, height) -> pixel, using the
model layout in lm.py (so the files follow any layout change). usage: python3 -I make_lm.py"""
import json, os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import lm
def jamb(b, side, w=2.2):
    s0, s1 = lm.arc_bay(b); c = (s0 + s1) / 2
    return lm.at(c + w / 2 if side == 'S' else c - w / 2)
OBS = {
 'f6_0': dict(guess=[-57.45, 174.27, 123.5, 25], obs=[
    (3, 'S', 5.9, 617, 322), (3, 'N', 5.9, 723, 320), (3, 'S', 9.4, 630, 140), (3, 'N', 9.4, 722, 135),
    (2, 'S', 5.9, 842, 306), (2, 'N', 5.9, 1005, 302), (4, 'N', 5.9, 515, 345),
    (3, 'S', 4.0, 580, 430), (3, 'N', 4.0, 728, 425)]),
 'f4_0': dict(guess=[-52.95, 206.6, 90.7, 25], obs=[
    (12, 'S', 5.9, 575, 320), (12, 'N', 5.9, 690, 318), (12, 'S', 9.4, 582, 143), (12, 'N', 9.4, 668, 143),
    (11, 'S', 9.4, 727, 143), (11, 'N', 9.4, 835, 141), (10, 'S', 9.4, 872, 145), (10, 'N', 9.4, 990, 145)],
    extra=[{"name": "SE corner at F3 sill", "x": -61.2, "z": 212.9, "y": 9.4, "u": 497},
           {"name": "SE corner at F2 sill", "x": -61.2, "z": 212.9, "y": 5.9, "u": 475}]),
}
for k, d in OBS.items():
    L = []
    for b, side, y, u, v in d['obs']:
        x, z = jamb(b, side)
        L.append({"name": f"bay{b} {side} jamb y{y}", "x": round(x, 3), "z": round(z, 3), "y": y, "u": u, "v": v})
    L += d.get('extra', [])
    g = d['guess']
    json.dump({"image": [1280, 720], "fixed": {"hfov": 102.08, "eye": 2.3},
               "guess": {"x": g[0], "z": g[1], "eye": 2.3, "yaw": g[2], "pitch": g[3], "hfov": 102.08},
               "landmarks": L}, open(os.path.join(HERE, f'{k}-lm.json'), 'w'), indent=1)
    print('wrote', k)
