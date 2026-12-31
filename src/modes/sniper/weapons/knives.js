// 狙击对局 Sniper Duel — the three knives: gameplay numbers and names. Real-world knife types, original models:
//
//   0  M9 型刺刀 "Bayonet"  : clip-point blade with a saw back, cross guard, ribbed grip
//   1  蝴蝶刀 "Butterfly"   : spear blade, two channel handles on pins at the tang (safe + bite handle)
//   2  爪刀 "Karambit"      : claw blade, short grip with a finger ring
//
// Each first-person knife is its own module (src/modes/sniper/knives/<knife>.js, contract in knives/contract.js):
// model, arm, rig and every clip (deploy, inspect, inspect return, rare butterfly variants, light / heavy) are built
// headless in Blender by tools/blender/knives/<knife>.py into assets/modes/sniper/knives/<id>/<id>.glb; timings,
// foley events and tuning live next to it in anim.json; the knife state machine is weapons/knife-sim.js. Hit timing comes from the clips' 'hit' events (hitAt below is the fallback).
export const KNIFE = {
  light: { dmg: 38, back: 90, range: 1.95, cone: Math.cos(0.7), hitAt: 0.1, dur: 0.42, next: 0.36 },
  heavy: { dmg: 65, back: 180, range: 1.65, cone: Math.cos(0.5), hitAt: 0.34, dur: 0.95, next: 0.9 },
};
export const KNIFE_NAMES = ['M9 刺刀 Bayonet', '蝴蝶刀 Butterfly', '爪刀 Karambit'];
