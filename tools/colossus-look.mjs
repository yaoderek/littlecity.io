#!/usr/bin/env node
// (Fighting 60) The Colossus's fight in the game's own page, headless: a list of moments, each a picture from the helm or from an eye of its own.
//   tools/turn.sh gpu node tools/colossus-look.mjs --plan plan.json [--ready colossus-fight] [--label a] [--size 1440x900]
// plan.json: [{ "wait": "<script, true when it is time>", "for": seconds more, "do": "<script>", "shot": "name", "eye": [x, y, z, atx, aty, atz, fov], "keys": "w,-a" }, …]
// (eye: columns and world units about the giant's middle; null: the helm's again). In a script: `k` its fight as it stands, `api` its rules', `boat` hers, `lc` the page's.
import fs from 'node:fs';
import path from 'node:path';
import { launchBrowser, openPage } from './lib/browser.mjs';
import { openCtx } from './angler-captain.mjs';
import { parseArgs, ROOT, startServer } from './lib/vite.mjs';

const { flags } = parseArgs(process.argv.slice(2)), OUT = path.join(ROOT, '.context/tmp/colossus-look', String(flags.label ?? 'a'));
fs.mkdirSync(OUT, { recursive: true });
/** The page's frames stop at the very moment asked for (`window.__stop`: a script, seconds more), so a picture is of that moment however long it takes. */
const stopper = () => {
  const raf = window.requestAnimationFrame.bind(window);
  const waiting = [];
  window.__go = () => { window.__held = false; for (const f of waiting.splice(0)) window.requestAnimationFrame(f); };
  window.requestAnimationFrame = (f) => {
    if (window.__held) return waiting.push(f);
    return raf((t) => {
      if (window.__held) return void waiting.push(f);
      f(t);
      const s = window.__stop;
      if (!s) return;
      if (s.from === undefined && (!s.when || window.__run(s.when))) s.from = t;
      if (s.from !== undefined && t - s.from >= s.more * 1000) [window.__held, window.__stop] = [true, null];
    });
  };
};
const plan = JSON.parse(fs.readFileSync(String(flags.plan), 'utf8')), [width, height] = String(flags.size ?? '1440x900').split('x').map(Number);
const server = await startServer(), browser = await launchBrowser();
try {
  const { page, errors } = await openPage(browser, `${server.url}/?empire=new&seed=7&ready=${flags.ready ?? 'colossus-fight'}${flags.q ? `&${flags.q}` : ''}`, { width, height, before: async (p) => { await openCtx(p); await p.addInitScript(stopper); } });
  await page.waitForFunction(() => window.__lc?.jobs?.frame?.active === 'helm' && !window.__lc.jobs.frame.gliding && window.__lc.colossus && document.querySelector('.lc-loading')?.dataset.state !== 'loading', null, { timeout: 170000 });
  await page.evaluate(() => {
    const lc = window.__lc, view = lc.view, was = view.setEyeCamera.bind(view);
    let eye = null;
    view.setEyeCamera = (p) => was(eye && p ? { ...p, ...eye } : p);
    window.__eye = (e) => {
      if (!e) return void (eye = null);
      const [x, y, z, tx, ty, tz, fov] = e, dx = tx - x, dy = ty - y, dz = tz - z;
      eye = { eye: [x + 388.5, y, z + 895.5], yaw: (Math.atan2(-dx, -dz) * 180) / Math.PI, pitch: (Math.atan2(dy, Math.hypot(dx, dz)) * 180) / Math.PI, fov: fov ?? 50 };
    };
    window.__run = (code) => new Function('k', 'api', 'boat', 'lc', 'ctx', /;|return/.test(code) ? code : `return (${code})`)(lc.colossus.now, lc.colossus, lc.sea.voyage.boat, lc, window.__ctx);
  });
  const t0 = Date.now();
  for (const s of plan) {
    if (s.do) await page.evaluate((c) => void window.__run(c), s.do);
    if (s.eye !== undefined) await page.evaluate((e) => window.__eye(e), s.eye);
    for (const q of (s.keys ?? '').split(',').filter(Boolean)) await (q[0] === '-' ? page.keyboard.up(q.slice(1)) : page.keyboard.down(q));
    if (s.wait || s.for) {
      await page.evaluate(([when, more]) => { window.__stop = { when, more }; window.__go(); }, [s.wait ?? '', s.for ?? 0]);
      await page.waitForFunction(() => window.__held, null, { timeout: (s.most ?? 40) * 1000, polling: 30 }).catch(() => console.log('never:', s.wait));
    }
    if (s.shot) {
      await page.screenshot({ path: path.join(OUT, `${s.shot}.jpg`), type: 'jpeg', quality: 88 });
      console.log(s.shot, ((Date.now() - t0) / 1000).toFixed(1), await page.evaluate(() => { const { phase, pt, signs } = window.__lc.colossus.now; return `${phase} ${pt.toFixed(2)}/${signs.toFixed(2)}`; }));
    }
    if (s.say) console.log(s.say, JSON.stringify(await page.evaluate((c) => window.__run(c), s.say)));
  }
  console.log('errors', errors.slice(0, 5).map((e) => e.slice(0, 500)));
} finally {
  await browser.close();
  await server.close?.();
}
process.exit(0);
