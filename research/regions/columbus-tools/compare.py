#!/usr/bin/env python3
"""Side-by-side comparison image: reference photo | in-game screenshot (same height), with captions.
Usage: python3 -I compare.py REF.jpg SHOT.png OUT.png ["caption ref"] ["caption game"]
Both are scaled to 540 px high. Use the Mapillary `shot` pose from research/buildings/<slug>/mapillary/mapillary.json
(vfov 70, 16:9) for the game screenshot so the views match:  node tools/shot.mjs --dir=.agent/<slug> SHOT.png "<shot>" 15.5 960 540
"""
import sys, cv2, numpy as np
ref, shot, out = sys.argv[1:4]
cr = sys.argv[4] if len(sys.argv) > 4 else 'reference'
cg = sys.argv[5] if len(sys.argv) > 5 else 'in-game'
H = 540
def load(f):
    im = cv2.imread(f)
    if im is None: sys.exit('cannot read ' + f)
    return cv2.resize(im, (int(im.shape[1] * H / im.shape[0]), H), interpolation=cv2.INTER_AREA)
a, b = load(ref), load(shot)
for im, c in ((a, cr), (b, cg)):
    cv2.rectangle(im, (0, 0), (min(im.shape[1], 12 + 11 * len(c)), 30), (0, 0, 0), -1)
    cv2.putText(im, c, (6, 21), cv2.FONT_HERSHEY_SIMPLEX, 0.6, (255, 255, 255), 1, cv2.LINE_AA)
sep = np.full((H, 6, 3), 255, np.uint8)
cv2.imwrite(out, np.hstack([a, sep, b]))
print('wrote', out)
