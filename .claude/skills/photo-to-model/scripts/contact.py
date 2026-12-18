#!/usr/bin/env python3
"""Contact sheet of a building's reference images (labelled with file names) -> one jpg to view quickly.
  python3 -I contact.py <slug> [--cols 3] [--w 640]   -> research/buildings/<slug>/contact.jpg
"""
import glob, os, sys
import numpy as np
import cv2
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import RESEARCH
a = sys.argv; slug = a[1]; g = lambda k, d=None: a[a.index(k) + 1] if k in a else d
cols = int(g('--cols', '3')); W = int(g('--w', '640'))
d = os.path.join(RESEARCH, 'buildings', slug)
fs = sorted(f for f in glob.glob(os.path.join(d, 'mapillary', 'f*.jpg')) + glob.glob(os.path.join(d, 'refs', '*.jpg'))
            if not f.endswith(('_quad.jpg', '_rect.jpg', '_measure.jpg')))
tiles = []
for f in fs:
    im = cv2.imread(f)
    if im is None:
        continue
    im = cv2.resize(im, (W, int(W * 9 / 16)))
    cv2.putText(im, os.path.basename(f)[:40], (6, 22), cv2.FONT_HERSHEY_SIMPLEX, 0.6, (0, 0, 0), 3)
    cv2.putText(im, os.path.basename(f)[:40], (6, 22), cv2.FONT_HERSHEY_SIMPLEX, 0.6, (255, 255, 255), 1)
    tiles.append(im)
if not tiles:
    sys.exit('no images')
while len(tiles) % cols:
    tiles.append(np.zeros_like(tiles[0]))
rows = [cv2.hconcat(tiles[i:i + cols]) for i in range(0, len(tiles), cols)]
cv2.imwrite(os.path.join(d, 'contact.jpg'), cv2.vconcat(rows), [cv2.IMWRITE_JPEG_QUALITY, 80])
print(os.path.join(d, 'contact.jpg'), len(fs), 'images')
