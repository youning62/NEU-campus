"""zoom.py <img> <out> x0,y0[,w,h,s] ... : gridded zoom tiles (10 px grid, 50 px bright) for reading landmark pixels."""
import sys, cv2, numpy as np
im = cv2.imread(sys.argv[1]); tiles = []
for spec in sys.argv[3:]:
    v = [int(t) for t in spec.split(',')]; x0, y0 = v[:2]; w, h, s = (v[2:] + [120, 120, 3][len(v) - 2:])[:3]
    c = cv2.resize(im[y0:y0 + h, x0:x0 + w], None, fx=s, fy=s, interpolation=cv2.INTER_NEAREST)
    for k in range(0, w, 10): cv2.line(c, (k * s, 0), (k * s, h * s), (0, 255, 255) if (x0 + k) % 50 == 0 else (0, 110, 110), 1)
    for k in range(0, h, 10): cv2.line(c, (0, k * s), (w * s, k * s), (0, 255, 255) if (y0 + k) % 50 == 0 else (0, 110, 110), 1)
    cv2.putText(c, f'{x0},{y0}', (3, 14), 0, 0.5, (0, 0, 255), 1); tiles.append(c)
H = max(t.shape[0] for t in tiles)
cv2.imwrite(sys.argv[2], np.hstack([np.pad(t, ((0, H - t.shape[0]), (0, 4), (0, 0))) for t in tiles]))
