#!/usr/bin/env python3
"""Rotate a photo about its centre by -roll (from pose_roll.py) so it lines up with a level game render.
usage: python3 -I deroll.py in.jpg roll_deg out.jpg"""
import sys, cv2
im = cv2.imread(sys.argv[1]); roll = float(sys.argv[2]); h, w = im.shape[:2]
M = cv2.getRotationMatrix2D((w / 2, h / 2), roll, 1.0)     # cv2: + angle = counter-clockwise; undoes a clockwise roll
cv2.imwrite(sys.argv[3], cv2.warpAffine(im, M, (w, h), borderMode=cv2.BORDER_CONSTANT))
