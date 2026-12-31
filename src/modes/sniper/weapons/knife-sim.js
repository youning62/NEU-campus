// 狙击对局 Sniper Duel — knife state machine (gameplay side, fixed 60 Hz, host-authoritative).
//
// States: draw (= the clip "deploy") -> idle, inspect, light1 / light2 (alternating), heavy, plus a cancel (R) that
// is just a blend back to idle. Clip lengths, hit events and flip windows come from knife-anim.json; the clip time
// advances at tune timeScale x actor animSpeed (x flipSpeed inside flip windows), so the visual, the foley and the
// gameplay hit stay in step whatever the tuning. The viewmodel only watches (idx, anim, variant, seq, t): any
// change of seq starts a cross-fade from the current pose, using blendKind to pick the blend time.
//
// Cancel rules: a deploy can be interrupted at any moment (F inspect, R cancel, a switch, an attack); an inspect
// can be restarted by F, cancelled by R, switched away from or attacked out of; an attack can be cancelled by R
// only after its hit frame (so R never shortens the attack cooldown).
import { CLIPS, TUNE, clipName, advanceClip, hitTime, rollRare, rng32 } from '../knife-anim.js';

export function createKnifeSim({ KNIFE, rand = rng32(0x6b6e6966) } = {}) {
  const s = {
    idx: 0, anim: 'draw', variant: '', seq: 0, t: 0, blendKind: 'switch',
    lightSide: 0, cool: 0, hitPending: null, swings: 0, hits: 0,
    /** current clip name, e.g. 'BF_deploy_rare' */
    get clip() { return clipName(s.idx, s.anim, s.variant); },
    /** draw knife i. fresh: no switch delay (spawn); otherwise the clip waits blend.switch while the old one stows */
    equip(i, fresh = false) {
      s.idx = i;
      s.variant = i === 1 && rollRare(rand) ? 'rare' : '';
      start('draw', fresh ? 0 : -TUNE.blend.switch, 'switch');
      s.cool = 0; s.hitPending = null;
    },
    attack(heavy) {
      if (s.cool > 0) return false;
      const A = heavy ? KNIFE.heavy : KNIFE.light;
      const name = heavy ? 'heavy' : (s.lightSide++ % 2 ? 'light2' : 'light1');
      s.variant = '';
      start(name, 0, 'attack');
      s.cool = A.next; s.hitPending = { at: hitTime(s.clip) || A.hitAt, heavy }; s.swings++;
      return true;
    },
    /** F: from idle / deploy starts the inspect; during an inspect restarts it (blend from the current pose) */
    inspect() {
      if (s.anim !== 'idle' && s.anim !== 'draw' && s.anim !== 'inspect') return false;
      const restart = s.anim === 'inspect';
      s.variant = s.idx === 1 && rollRare(rand) ? 'rare' : '';
      start('inspect', 0, restart ? 'restart' : 'inspect');
      return true;
    },
    /** R with a knife: deploy / inspect / a finished swing blend straight back to idle */
    cancel() {
      if (s.anim === 'idle') return false;
      if ((s.anim === 'heavy' || s.anim.startsWith('light')) && s.hitPending) return false;
      s.variant = ''; start('idle', 0, 'cancel');
      return true;
    },
    step(h, events, animSpeed = 1) {
      if (s.cool > 0) s.cool = Math.max(0, s.cool - h * animSpeed);
      const c = CLIPS[s.clip];
      s.t = advanceClip(c, s.t, h, animSpeed);
      if (s.hitPending && s.t >= s.hitPending.at) { events?.push(s.hitPending.heavy ? 'melee-heavy' : 'melee-light'); s.hitPending = null; }
      if (!c.loop && s.t >= c.dur) { s.variant = ''; start('idle', 0, 'end'); }
    },
  };
  function start(anim, t0, kind) { s.anim = anim; s.t = t0; s.seq++; s.blendKind = kind; }
  return s;
}
