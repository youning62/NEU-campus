#!/usr/bin/env python3
"""Undistort a Mapillary perspective photo with its camera_parameters [f, k1, k2] (OpenSfM perspective model:
f in units of max(W, H), radial k1/k2 on normalised coordinates) so pose fitting and compares use a pinhole frame.
usage: python3 -I undistort.py in.jpg f k1 k2 out.jpg     (prints the pinhole hfov)"""
import sys, math, cv2, numpy as np
im = cv2.imread(sys.argv[1]); f, k1, k2 = map(float, sys.argv[2:5]); h, w = im.shape[:2]
fp = f * max(w, h)
K = np.array([[fp, 0, w / 2], [0, fp, h / 2], [0, 0, 1]])
cv2.imwrite(sys.argv[5], cv2.undistort(im, K, np.array([k1, k2, 0, 0])))
print('hfov %.2f vfov %.2f' % (2 * math.degrees(math.atan(w / 2 / fp)), 2 * math.degrees(math.atan(h / 2 / fp))))
