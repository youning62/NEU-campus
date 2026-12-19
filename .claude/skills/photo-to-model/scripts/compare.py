#!/usr/bin/env python3
"""Side-by-side comparison: reference photo vs in-game screenshot from the matching pose.

  python3 -I compare.py --ref research/buildings/ell-hall/mapillary/f2_0_x.jpg --game /tmp/.../shot.png \
         --out research/buildings/ell-hall/compare-f2.png [--ref-hfov 66] [--label "Ell Hall north facade"]
  python3 -I compare.py --slug ell-hall --img f2_0_x.jpg --dir .agent/ell-hall [--hours 15.5]
      -> runs `node tools/shot.mjs` itself at the pose stored in mapillary.json (1280x720, game vfov 70) and composes.
If the reference is a perspective photo with a narrower FOV (--ref-hfov, from mapillary.json 'hfov'), the centre of
the game shot is cropped to the same horizontal FOV before composing. Output: ref | game, plus a 50 % blend strip
underneath for alignment checks.
"""
import json, math, os, subprocess, sys
import numpy as np
import cv2
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import RESEARCH, ROOT

GAME_HFOV = 2 * math.degrees(math.atan(math.tan(math.radians(35)) * 16 / 9))


def compose(ref, game, ref_hfov=None, label=''):
    if ref_hfov and ref_hfov < GAME_HFOV - 1:
        Wg = game.shape[1]
        cw = int(Wg * math.tan(math.radians(ref_hfov / 2)) / math.tan(math.radians(GAME_HFOV / 2)))
        ch = int(cw * ref.shape[0] / ref.shape[1])
        if ch > game.shape[0]:
            # ref is taller than the game frame (e.g. 4:3): keep hfov match, crop the ref vertically instead of stretching
            ch = game.shape[0]
            rh = int(ref.shape[1] * ch / cw); ry = (ref.shape[0] - rh) // 2
            ref = ref[ry:ry + rh]
        cx, cy = game.shape[1] // 2, game.shape[0] // 2
        game = game[max(0, cy - ch // 2):cy + ch // 2, cx - cw // 2:cx + cw // 2]
    H = 540
    r = cv2.resize(ref, (int(ref.shape[1] * H / ref.shape[0]), H)); gm = cv2.resize(game, (r.shape[1], H))
    top = cv2.hconcat([r, gm])
    blend = cv2.addWeighted(r, 0.5, gm, 0.5, 0)
    blend = cv2.resize(blend, (blend.shape[1] // 2, H // 2))
    pad = np.zeros((H // 2, top.shape[1] - blend.shape[1], 3), np.uint8)
    out = cv2.vconcat([top, cv2.hconcat([blend, pad])])
    for t, x in [('REFERENCE', 10), ('GAME', r.shape[1] + 10)]:
        cv2.putText(out, t, (x, 30), cv2.FONT_HERSHEY_SIMPLEX, 0.9, (0, 0, 0), 4); cv2.putText(out, t, (x, 30), cv2.FONT_HERSHEY_SIMPLEX, 0.9, (255, 255, 255), 2)
    cv2.putText(out, label + '  (bottom: 50% blend)', (blend.shape[1] + 10, H + 30), cv2.FONT_HERSHEY_SIMPLEX, 0.6, (255, 255, 255), 1)
    return out


def main():
    a = sys.argv
    g = lambda k, d=None: a[a.index(k) + 1] if k in a else d
    if g('--slug'):
        d = os.path.join(RESEARCH, 'buildings', g('--slug'), 'mapillary')
        J = json.load(open(os.path.join(d, 'mapillary.json')))
        rec = next(r for r in J['images'] if r['file'] == g('--img'))
        shot = f"/tmp/claude-0/s/457294319962/scratchpad/cmp-{g('--slug')}-{rec['id']}.png"
        subprocess.run(['node', 'tools/shot.mjs', '--dir=' + g('--dir'), shot, rec['shot'], g('--hours', '15.5'), '1280', '720'], cwd=ROOT, check=True)
        ref = cv2.imread(os.path.join(d, rec['file'])); game = cv2.imread(shot)
        out = g('--out') or os.path.join(RESEARCH, 'buildings', g('--slug'), f"compare-f{rec['facade']}-{rec['id']}.png")
        img = compose(ref, game, None if rec['is_pano'] else rec.get('hfov'), f"{J.get('name')} facade {rec['facade']} — Mapillary {rec['id']} (CC-BY-SA)")
    else:
        ref = cv2.imread(g('--ref')); game = cv2.imread(g('--game')); out = g('--out')
        img = compose(ref, game, float(g('--ref-hfov')) if g('--ref-hfov') else None, g('--label', ''))
    cv2.imwrite(out, img); print('wrote', out)


if __name__ == '__main__':
    main()
