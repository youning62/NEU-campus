"""Photo-vs-game compares for ISEC at the stored Mapillary poses.
usage: python3 -I research/buildings/isec/compare.py <build dir> [name ...]
Panos are re-projected by fetch_mapillary.py to 1280x720 game views (vfov 70); perspective (dash-cam) shots are 4:3
with hfov 66.5 -> shot at vfov 52 and 1024x768. --exact: feet y = camera height - 1.68 m eye (ground ~0 here)."""
import os, sys, subprocess, json
import cv2
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..'))
sys.path.insert(0, os.path.join(ROOT, '.claude/skills/photo-to-model/scripts'))
from compare import compose
B = os.path.join(ROOT, 'research/buildings/isec')
SCR = os.environ.get('SCRATCH', '/tmp')
# poses: Mapillary SfM/GPS poses from fetch_mapillary.py; dash-cam (persp) poses and f6_0 corrected by hand against the
# aerial (GPS put f8_2 / f9_0 inside the garage; f6_0 / f7_2 ~6-8 m too close)
SHOTS = [  # name, ref (relative to B), mapillary id, x, cam h, z, yaw, pitch, kind
    ('f2-drum-sw', 'mapillary/f2_0_1513821307467006.jpg', '1513821307467006', 184.54, 2.3, 312.04, 11.5, 8.8, 'pano'),
    ('f3-drum-s', 'mapillary/f3_1_1772213367373889.jpg', '1772213367373889', 191.96, 2.3, 305.62, 5.3, 11.2, 'pano'),
    ('f5-drum-se-plaza', 'mapillary/f5_0_1846573333211189.jpg', '1846573333211189', 201.43, 2.3, 297.96, 346.9, 11.8, 'pano'),
    ('f6-se-columbus', 'mapillary/f6_0_4752248721670961.jpg', '4752248721670961', 237.5, 2.3, 275.7, 38.0, 25.0, 'pano'),
    ('f6-se-columbus-far', 'mapillary/f6_2_768347023697958.jpg', '768347023697958', 261.87, 1.7, 253.47, 89.5, 3.5, 'persp'),
    ('f7-ne-corner', 'mapillary/f7_2_501062344575236.jpg', '501062344575236', 267.4, 1.7, 255.3, 68.4, 4.4, 'persp'),
    ('f7-ne-columbus', 'mapillary/f7_0_1850508149316314.jpg', '1850508149316314', 267.88, 2.3, 241.69, 90.3, 10.5, 'pano'),
    ('f8-f9-ne-service', 'refs/relax/f8_2_471943920691829.jpg', '471943920691829', 246.2, 1.7, 252.9, 46.4, 4.8, 'persp'),
    ('f9-f10-ne-drive', 'refs/relax/f9_0_346264650169573.jpg', '346264650169573', 234.4, 1.7, 238.8, 44.5, 4.5, 'persp'),
]
d = sys.argv[1]; want = sys.argv[2:]
os.makedirs(os.path.join(B, 'compare'), exist_ok=True)
for name, ref, mid, x, h, z, yw, pt, kind in SHOTS:
    if want and name not in want: continue
    vf, W, H = (70, 1280, 720) if kind == 'pano' else (52, 1024, 768)
    pose = f'{x},{h - 1.68:.2f},{z},{yw},{pt},{vf}'
    shot = os.path.join(SCR, f'isec-{name}.png')
    subprocess.run(['node', 'tools/shot.mjs', shot, pose, '13', str(W), str(H), '--dir=' + d, '--exact'], cwd=ROOT, check=True, stdout=subprocess.DEVNULL)
    img = compose(cv2.imread(os.path.join(B, ref)), cv2.imread(shot), None,
                  f'ISEC {name} | Mapillary {mid} (CC-BY-SA 4.0) | game pose {pose} t=13')
    out = os.path.join(B, 'compare', f'compare-{name}-{mid}.png'); cv2.imwrite(out, img); print('wrote', out)
