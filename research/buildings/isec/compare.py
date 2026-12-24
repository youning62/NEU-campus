"""Photo-vs-game compares for ISEC at SOLVED camera poses (site-photo-match pose_fit.py, match/<photo>-pose.json).
usage: SCRATCH=<dir> python3 -I research/buildings/isec/compare.py <build dir> [name ...]
The game is shot at the photo's own aspect ratio with the fitted hfov (vfov derived), feet y = eye - 1.68, --exact,
so the 50 % blend strip overlays directly."""
import os, sys, subprocess, json, math
import cv2
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..'))
sys.path.insert(0, os.path.join(ROOT, '.claude/skills/photo-to-model/scripts'))
from compare import compose
B = os.path.join(ROOT, 'research/buildings/isec')
SCR = os.environ.get('SCRATCH', '/tmp')
SHOTS = [  # name, ref photo (relative to B), Mapillary id, pose file (match/)
    ('f3-drum-s', 'mapillary/f3_1_1772213367373889.jpg', '1772213367373889', 'f3_1'),
    ('f5-drum-se-plaza', 'mapillary/f5_0_1846573333211189.jpg', '1846573333211189', 'f5_0'),
    ('f6-se-columbus', 'mapillary/f6_0_4752248721670961.jpg', '4752248721670961', 'f6_0'),
    # f7_2 / f8_2 (dash-cam, NE corner and service drive) did not solve consistently (match/notes.md): no compare
]
d = sys.argv[1]; want = sys.argv[2:]
os.makedirs(os.path.join(B, 'compare'), exist_ok=True)
for name, ref, mid, pf in SHOTS:
    if want and name not in want: continue
    P = json.load(open(os.path.join(B, 'match', pf + '-pose.json')))['pose']
    img = cv2.imread(os.path.join(B, ref)); h0, w0 = img.shape[:2]
    W = 1280; H = int(round(W * h0 / w0))
    vf = 2 * math.degrees(math.atan(math.tan(math.radians(P['hfov'] / 2)) * h0 / w0))
    pose = f"{P['x']:.2f},{P['eye'] - 1.68:.2f},{P['z']:.2f},{P['yaw']:.1f},{P['pitch']:.1f},{vf:.1f}"
    shot = os.path.join(SCR, f'isec-{name}.png')
    subprocess.run(['node', 'tools/shot.mjs', shot, pose, '13', str(W), str(H), '--dir=' + d, '--exact'], cwd=ROOT, check=True, stdout=subprocess.DEVNULL)
    out = compose(img, cv2.imread(shot), None, f'ISEC {name} | Mapillary {mid} (CC-BY-SA 4.0) | solved pose {pose} t=13')
    o = os.path.join(B, 'compare', f'compare-{name}-{mid}.png'); cv2.imwrite(o, out); print('wrote', o)
