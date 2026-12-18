#!/usr/bin/env python3
"""Measure a rectified facade image (from rectify.py) -> facade-spec JSON draft (+ debug overlay).

Usage:
  python3 -I measure.py --rect research/buildings/ell-hall/mapillary/f2_0_..._rect.jpg [--floors N] [--bays N]
         [--ignore-below 1.5] [--out research/buildings/ell-hall/facade-f2.json]
Pass --floors / --bays when you have COUNTED them on the photo (strongly recommended: trees, people and glare
fool the automatic periodicity search). Measured quantities:
  - floor lines (horizontal-edge row profile, autocorrelation period, phase fit) -> floor_h list
  - bay grid (vertical-edge column profile) -> bay width, first bay offset
  - window mask (pixels darker/bluer than the wall cluster) -> window width, sill & head heights per typical floor
  - colours: k-means (Lab) on the facade -> wall, trim (lightest large cluster), glass/frame (darkest) as hex
The output follows the facade-spec schema in SKILL.md / src/world/lib/facadeKit.js; REVIEW AND EDIT IT
(materials, entrances, cornices, signage are judgement calls — add them by hand from the photos).
"""
import json, math, os, sys
import numpy as np
import cv2


def autoperiod(sig, lo, hi):
    s = sig - sig.mean()
    ac = np.correlate(s, s, 'full')[len(s) - 1:]
    ac /= ac[0] + 1e-9
    lo, hi = int(lo), min(int(hi), len(ac) - 1)
    if hi <= lo + 1:
        return None, 0
    k = lo + int(np.argmax(ac[lo:hi]))
    return k, float(ac[k])


def best_phase(sig, period):
    sc = [sig[p::period].sum() for p in range(period)]
    return int(np.argmax(sc))


def hexc(c):
    return '#%02x%02x%02x' % tuple(int(v) for v in c[::-1])


def main():
    a = sys.argv
    g = lambda k, d=None: a[a.index(k) + 1] if k in a else d
    rp = g('--rect'); img = cv2.imread(rp)
    meta = json.load(open(rp.replace('_rect.jpg', '_rect.json'))) if os.path.exists(rp.replace('_rect.jpg', '_rect.json')) else {}
    ppm = float(g('--ppm', meta.get('ppm', 40)))
    H, W = img.shape[:2]; h_m, w_m = H / ppm, W / ppm
    ign = float(g('--ignore-below', '1.5'))  # metres at the bottom often hidden by hedges/cars
    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY).astype(np.float32)
    gray = cv2.GaussianBlur(gray, (0, 0), 1.2)
    gy = np.abs(cv2.Sobel(gray, cv2.CV_32F, 0, 1, ksize=3)); gx = np.abs(cv2.Sobel(gray, cv2.CV_32F, 1, 0, ksize=3))
    row = np.median(gy, 1)  # median across x is robust to trees
    col = np.median(gx[: int(H - ign * ppm)], 0)
    res = dict(source=meta.get('src', os.path.basename(rp)), width=round(w_m, 2), height=round(h_m, 2))
    # floors
    nf = g('--floors')
    if nf:
        fh = h_m / int(nf); per = int(fh * ppm)
    else:
        per, conf = autoperiod(row, 2.7 * ppm, 5.5 * ppm)
        fh = per / ppm if per else 3.6
        res['floor_conf'] = round(conf, 2)
    ph = best_phase(row, max(per, 1))
    lines = sorted(set(round((H - y) / ppm, 2) for y in range(ph, H, max(per, 1))))
    res['floor_h_typ'] = round(fh, 2)
    res['floor_lines_y'] = lines
    res['floors_est'] = int(round(h_m / fh))
    # bays
    nb = g('--bays')
    if nb:
        bw = w_m / int(nb); bper = int(bw * ppm)
    else:
        bper, bconf = autoperiod(col, 1.2 * ppm, 8.0 * ppm)
        bw = bper / ppm if bper else 3.0
        res['bay_conf'] = round(bconf, 2)
    bph = best_phase(col, max(bper, 1))
    res['bays'] = dict(width=round(bw, 3), count=int(round(w_m / bw)), first_edge_x=round(bph / ppm, 2))
    # colours (k-means in Lab, upper 80 % of facade)
    sub = img[: int(H * 0.8)].reshape(-1, 3).astype(np.float32)
    sub = sub[np.random.default_rng(0).choice(len(sub), min(len(sub), 60000), replace=False)]
    lab = cv2.cvtColor(sub.reshape(-1, 1, 3).astype(np.uint8), cv2.COLOR_BGR2LAB).reshape(-1, 3).astype(np.float32)
    K = 4
    _, lbl, cen = cv2.kmeans(lab, K, None, (cv2.TERM_CRITERIA_EPS + cv2.TERM_CRITERIA_MAX_ITER, 50, 0.5), 4, cv2.KMEANS_PP_CENTERS)
    lbl = lbl.ravel(); cnt = np.bincount(lbl, minlength=K)
    bgr = [np.median(sub[lbl == k], 0) for k in range(K)]
    order = np.argsort(-cnt)
    wall = order[0]
    dark = min(range(K), key=lambda k: cen[k][0])
    light = max(range(K), key=lambda k: cen[k][0])
    res['colors'] = dict(wall=hexc(bgr[wall]), darkest=hexc(bgr[dark]), lightest=hexc(bgr[light]),
                         clusters=[dict(hex=hexc(bgr[k]), share=round(cnt[k] / cnt.sum(), 3)) for k in order])
    # window mask: pixels much darker than wall (L) -> per-floor vertical profile within one period
    L = cv2.cvtColor(img, cv2.COLOR_BGR2LAB)[..., 0].astype(np.float32)
    wallL = float(cen[wall][0])
    mask = (L < wallL - 25).astype(np.float32)
    top = int(ppm * 0.5); bot = int(H - ign * ppm)
    if per > 4 and bot - top > per:
        prof = np.zeros(per)
        nrow = 0
        for y0 in range(ph, bot - per, per):
            prof += mask[y0:y0 + per].mean(1); nrow += 1
        if nrow:
            prof /= nrow
            on = np.where(prof > max(0.15, prof.max() * 0.5))[0]
            if len(on):
                # rows measured from the floor line BELOW (image y grows downward)
                head = (per - on.min()) / ppm; sill = (per - on.max()) / ppm
                res['window'] = dict(sill=round(sill, 2), head=round(head, 2))
    if bper > 4:
        cprof = np.zeros(bper); n = 0
        for x0 in range(bph, W - bper, bper):
            cprof += mask[top:bot, x0:x0 + bper].mean(0); n += 1
        if n:
            cprof /= n
            on = np.where(cprof > max(0.15, cprof.max() * 0.5))[0]
            if len(on):
                res.setdefault('window', {})['w'] = round((on.max() - on.min()) / ppm, 2)
                res['window']['x_in_bay'] = round(on.min() / ppm, 2)
    res['wall'] = dict(material='TODO brick|limestone|precast|glass|metal', color=res['colors']['wall'])
    res['notes'] = 'AUTO DRAFT from measure.py — verify floors/bays by counting on the photo; add bands, cornice, entrances, signage.'
    # debug overlay
    dbg = img.copy()
    for yv in lines:
        y = int(H - yv * ppm); cv2.line(dbg, (0, y), (W, y), (0, 0, 255), 1)
    for x in range(bph, W, max(bper, 1)):
        cv2.line(dbg, (x, 0), (x, H), (255, 0, 0), 1)
    m8 = (mask * 255).astype(np.uint8)
    dbg[m8 > 0] = (dbg[m8 > 0] * 0.6 + np.array([0, 255, 255]) * 0.4).astype(np.uint8)
    cv2.imwrite(rp.replace('_rect.jpg', '_measure.jpg'), dbg)
    out = g('--out') or rp.replace('_rect.jpg', '_facade.json')
    json.dump(res, open(out, 'w'), indent=1)
    print(json.dumps(res, indent=1)); print('wrote', out)


if __name__ == '__main__':
    main()
