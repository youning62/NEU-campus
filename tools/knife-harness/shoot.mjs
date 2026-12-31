// Knife harness shots / measurements / audio (Playwright, headless Chromium, file://).
//   node tools/knife-harness/shoot.mjs --page=.agent/kh/index.html --knife=karambit --out=DIR \
//        [--still=idle@0.5,inspect@1.2,inspect_return@0.1,draw@0.3] [--sheet=draw,inspect,inspect_return] [--fps=10]
//        [--timeline=draw,idle,inspect,inspect_return] [--audio=KB_deploy,KB_inspect] [--sound=whoosh,grip]
//        [--w=1280] [--h=720] [--cols=6] [--box=1] [--variant=rare] [--dpr=1]
// Writes PNGs, WAVs and DIR/report.json (composition per still, timeline worst values, audio peaks / stats).
// Run it under the machine lock: flock <scratchpad>/game.lock node tools/knife-harness/shoot.mjs ...
import { createRequire } from 'module';
import fs from 'fs';
import path from 'path';
const { chromium } = createRequire(import.meta.url)('/opt/node-tools/node_modules/playwright/index.js');
const arg = (k, d = null) => { const a = process.argv.find((x) => x.startsWith(`--${k}=`)); return a ? a.slice(k.length + 3) : d; };
const list = (k) => (arg(k) ? arg(k).split(',').filter(Boolean) : []);
const page0 = path.resolve(arg('page', '.agent/kh/index.html'));
const knife = arg('knife', 'm9'), out = path.resolve(arg('out', '.agent/kh-out')), variant = arg('variant', '');
const W = +arg('w', 1280), Hh = +arg('h', 720), fps = +arg('fps', 10), cols = +arg('cols', 6);
fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
const page = await browser.newPage({ viewport: { width: W, height: Hh } });
const errors = [], warns = [];
page.on('console', (m) => { const t = m.text(); if (/GL Driver|GPU stall|swiftshader|WebGL/i.test(t)) return; if (m.type() === 'error') errors.push(t); if (m.type() === 'warning') warns.push(t); });
page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
await page.goto(`file://${page0}?manual=1&mute=1&lock=0&knife=${knife}&box=${arg('box', '1')}&dpr=${arg('dpr', '1')}`);
await page.waitForFunction(() => window.KH && window.KH.ready, null, { timeout: 120000 });
const ok = await page.evaluate(() => window.KH.ready);
if (!ok) { console.error('knife modules failed to load', errors); process.exit(1); }
const report = { knife, page: page0, stills: {}, sheets: {}, timelines: {}, audio: {}, errors, warns };
const shot = async (file) => { const b64 = await page.evaluate(() => { const c = document.createElement('canvas'); const g = document.querySelector('canvas'); c.width = g.width; c.height = g.height; const x = c.getContext('2d'); x.drawImage(g, 0, 0); const o = document.querySelectorAll('canvas')[1]; if (o) x.drawImage(o, 0, 0, c.width, c.height); return c.toDataURL('image/png').split(',')[1]; }); fs.writeFileSync(file, Buffer.from(b64, 'base64')); };
for (const s of list('still')) {
  const [anim, t] = s.split('@');
  const st = await page.evaluate(([k, a, t, v]) => window.KH.pose(k, a, t, v), [knife, anim, +(t || 0), variant]);
  const m = await page.evaluate(() => window.KH.measure());
  const f = path.join(out, `${knife}-${anim}@${(+(t || 0)).toFixed(2)}.png`);
  await shot(f);
  report.stills[s] = { file: f, state: st, all: m?.all, knife: m?.knife, tip: m?.tip, fist: m?.fist, check: m?.check };
}
for (const anim of list('sheet')) {
  const file = path.join(out, `${knife}-sheet-${anim}${variant ? '-' + variant : ''}.png`);
  const b64 = await page.evaluate(async ([k, a, fps, cols, v]) => {
    const KH = window.KH, c = KH.CLIPS[`${{ m9: 'M9', butterfly: 'BF', karambit: 'KB' }[k]}_${a === 'draw' ? 'deploy' : a}${v ? '_' + v : ''}`] || KH.CLIPS[`${{ m9: 'M9', butterfly: 'BF', karambit: 'KB' }[k]}_${a === 'draw' ? 'deploy' : a}`];
    const times = []; for (let t = 0; t <= c.dur + 1e-6; t += 1 / fps) times.push(Math.min(t, c.dur - 1e-4));
    const g = document.querySelector('canvas'), o = document.querySelectorAll('canvas')[1];
    const tw = 320, th = Math.round(tw * g.height / g.width), rows = Math.ceil(times.length / cols);
    const sh = document.createElement('canvas'); sh.width = tw * cols; sh.height = (th + 16) * rows; const x = sh.getContext('2d');
    x.fillStyle = '#111'; x.fillRect(0, 0, sh.width, sh.height);
    times.forEach((t, i) => {
      KH.pose(k, a, t, v);
      const px = (i % cols) * tw, py = Math.floor(i / cols) * (th + 16);
      x.drawImage(g, px, py, tw, th); if (o) x.drawImage(o, px, py, tw, th);
      x.fillStyle = '#fff'; x.font = '12px monospace'; x.fillText(`${c.name} t=${t.toFixed(2)}`, px + 4, py + th + 12);
    });
    return sh.toDataURL('image/png').split(',')[1];
  }, [knife, anim, fps, cols, variant]);
  fs.writeFileSync(file, Buffer.from(b64, 'base64'));
  report.sheets[anim] = file;
}
for (const anim of list('timeline')) {
  const tl = await page.evaluate(([k, a, v]) => window.KH.timeline(k, a, { fps: 30, variant: v }), [knife, anim, variant]);
  report.timelines[anim] = { clip: tl.clip, dur: tl.dur, worst: tl.worst };
  fs.writeFileSync(path.join(out, `${knife}-timeline-${anim}.json`), JSON.stringify(tl, null, 1));
}
for (const clip of list('audio')) {
  const r = await page.evaluate((c) => window.KH.clipAudio(c), clip);
  const f = path.join(out, `${clip}.wav`); fs.writeFileSync(f, Buffer.from(r.wav, 'base64'));
  report.audio[clip] = { file: f, peak: +r.peak.toFixed(4), stats: r.stats };
}
for (const snd of list('sound')) {
  const key = { m9: 'M9', butterfly: 'BF', karambit: 'KB' }[knife];
  const r = await page.evaluate(([k, n]) => window.KH.soundAudio(k, n, { dur: 0.13 }), [key, snd]);
  const f = path.join(out, `${key}-${snd}.wav`); fs.writeFileSync(f, Buffer.from(r.wav, 'base64'));
  report.audio['sound:' + snd] = { file: f, peak: +r.peak.toFixed(4), stats: r.stats };
}
fs.writeFileSync(path.join(out, 'report.json'), JSON.stringify(report, null, 1));
console.log(JSON.stringify({ stills: Object.fromEntries(Object.entries(report.stills).map(([k, v]) => [k, { all: v.all, tip: v.tip, check: v.check }])), timelines: report.timelines, audio: Object.fromEntries(Object.entries(report.audio).map(([k, v]) => [k, v.peak])), errors: errors.length, warns: warns.length }, null, 1));
await browser.close();
