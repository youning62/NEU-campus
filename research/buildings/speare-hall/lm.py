# lm.py: write a pose_fit.py landmarks file from facade-frame landmarks (u along the facade, y up, w outward).
#   python3 -I research/buildings/speare-hall/lm.py <spec.py>  (spec defines OUT, IMAGE, GUESS, FIXED, FRAMES, LM, PROJECT)
# LM entries: (name, frame_key, u, y, w, px_u, px_v or None); PROJECT entries: (name, frame_key, u, y, w).
import json, math, runpy, sys


def frame(a, b):
    dx, dz = b[0] - a[0], b[1] - a[1]; L = math.hypot(dx, dz); tx, tz = dx / L, dz / L
    return lambda u, w=0.0: (a[0] + tx * u - tz * w, a[1] + tz * u + tx * w)


S = runpy.run_path(sys.argv[1])
F = {k: frame(*v) for k, v in S['FRAMES'].items()}
lms = []
for name, fk, u, y, w, pu, pv in S['LM']:
    x, z = F[fk](u, w); m = {'name': name, 'x': round(x, 3), 'z': round(z, 3), 'y': y, 'u': pu}
    if pv is not None: m['v'] = pv
    lms.append(m)
proj = []
for name, fk, u, y, w in S.get('PROJECT', []):
    x, z = F[fk](u, w); proj.append({'name': name, 'x': round(x, 3), 'z': round(z, 3), 'y': y})
json.dump({'image': S['IMAGE'], 'fixed': S.get('FIXED', {}), 'guess': S['GUESS'], 'landmarks': lms, 'project': proj},
          open(S['OUT'], 'w'), indent=1)
print('wrote', S['OUT'], len(lms), 'landmarks')
