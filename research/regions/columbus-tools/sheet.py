# usage: python3 -I research/regions/columbus-tools/sheet.py OUT.jpg COLS WIDTH img1 img2 ...   (contact sheet; read one image instead of many)
import sys, cv2, numpy as np, os
# usage: sheet.py out.jpg cols width img1 img2 ...
out, cols, W = sys.argv[1], int(sys.argv[2]), int(sys.argv[3])
ims = []
for f in sys.argv[4:]:
    im = cv2.imread(f)
    if im is None: continue
    h = int(im.shape[0] * W / im.shape[1]); im = cv2.resize(im, (W, h))
    cv2.putText(im, os.path.basename(f)[:40], (6, 22), cv2.FONT_HERSHEY_SIMPLEX, 0.6, (0,255,255), 2)
    ims.append(im)
H = max(i.shape[0] for i in ims)
ims = [cv2.copyMakeBorder(i, 0, H - i.shape[0], 0, 0, cv2.BORDER_CONSTANT) for i in ims]
while len(ims) % cols: ims.append(np.zeros_like(ims[0]))
rows = [np.hstack(ims[r*cols:(r+1)*cols]) for r in range(len(ims)//cols)]
cv2.imwrite(out, np.vstack(rows), [cv2.IMWRITE_JPEG_QUALITY, 80])
