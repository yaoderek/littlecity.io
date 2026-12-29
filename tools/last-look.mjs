#!/usr/bin/env node
/* global requestAnimationFrame, performance, setInterval */
// (Fighting 52) The last battle in the game's own page, headless: pictures at set moments, and every frame's length.
// `--from`: the frames are counted from so many seconds on (what a scene draws as it opens left out).
// `--track`: a line of script read every two seconds (`@file`: from a file; `war`, `navy`, `plan`: the fleets' and the ring's modules). `--profile`: frames.cpuprofile beside the pictures (tools/profile-frames.mjs).
//   tools/turn.sh gpu node tools/last-look.mjs --ready last-wall [--q broken=citadel-195] --shots 1,4,8 [--do "__lc.lastBattle…@3;…@6"] [--keys w@20,-w@30] [--size 844x390] [--label a]
// `--do`: a line of script so many seconds in (`foes` is the foes' list module, `ctx` the Empire's context).
import fs from 'node:fs';
import path from 'node:path';
import { launchBrowser, openPage } from './lib/browser.mjs';
import { openCtx } from './angler-captain.mjs';
import { parseArgs, ROOT, startServer } from './lib/vite.mjs';

const { flags } = parseArgs(process.argv.slice(2));
const OUT = path.join(ROOT, '.context/tmp/last-look', String(flags.label ?? 'a'));
fs.mkdirSync(OUT, { recursive: true });
const shots = String(flags.shots ?? '2').split(',').map(Number), acts = String(flags.do ?? '').split(';').filter(Boolean).map((q) => { const i = q.lastIndexOf('@'); return [Number(q.slice(i + 1)), q.slice(0, i)]; });
const [width, height] = String(flags.size ?? '1440x900').split('x').map(Number), long = Number(flags.long ?? Math.max(...shots) + 0.5);
const server = await startServer(), browser = await launchBrowser([]);
try {
  const { page, errors } = await openPage(browser, `${server.url}/?empire=new&seed=7&ready=${flags.ready ?? 'last-wall'}${flags.q ? `&${flags.q}` : ''}`, { width, height, before: openCtx });
  await page.waitForFunction(() => window.__lc?.jobs?.frame?.active === 'helm' && !window.__lc.jobs.frame.gliding && document.querySelector('.lc-loading')?.dataset.state !== 'loading', null, { timeout: 170000 });
  await page.evaluate(async (act) => {
    window.foes = await import(/* @vite-ignore */ '/src/empire/lights/fighting/foes.ts');
    const log = (window.__log = { frames: [], t0: performance.now(), bad: [] }), left = [...act];
    let last = performance.now();
    const tick = () => {
      const n = performance.now(), t = (n - log.t0) / 1000;
      log.frames.push([n - last, t]);
      last = n;
      while (left.length && left[0][0] <= t) {
        try { (0, eval)(left.shift()[1]); } catch (e) { log.bad.push(String(e)); }
      }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }, acts);
  if (flags.track) await page.evaluate(async (expr) => {
    window.war = await import(/* @vite-ignore */ '/src/life/lights/fighting/foes/squadrons/squadrons.rules.ts');
    window.navy = await import(/* @vite-ignore */ '/src/life/lights/fighting/foes/grey-navy/grey-navy.rules.ts');
    window.plan = await import(/* @vite-ignore */ '/src/life/lights/wonders/great-lighthouse.plan.ts');
    window.__log.track = [];
    setInterval(() => {
      const t = +((performance.now() - window.__log.t0) / 1000).toFixed(1);
      try { window.__log.track.push([t, (0, eval)(expr)]); } catch (e) { window.__log.track.push([t, String(e)]); }
    }, 2000);
  }, String(flags.track).startsWith('@') ? fs.readFileSync(String(flags.track).slice(1), 'utf8') : String(flags.track));
  const keys = String(flags.keys ?? '').split(',').filter(Boolean).map((q) => { const [k, t] = q.split('@'); return [k, Number(t ?? 0)]; });
  const cdp = flags.profile ? await page.context().newCDPSession(page) : null;
  if (cdp) {
    await cdp.send('Profiler.enable');
    await cdp.send('Profiler.start');
  }
  const now = () => page.evaluate(() => (performance.now() - window.__log.t0) / 1000);
  for (const s of [...new Set([...shots, ...keys.map((k) => k[1]), long])].sort((a, b) => a - b)) {
    await page.waitForFunction((t) => (performance.now() - window.__log.t0) / 1000 >= t, s, { timeout: 200000 });
    for (const [k, t] of keys) if (t === s) await (k[0] === '-' ? page.keyboard.up(k.slice(1)) : page.keyboard.down(k));
    if (shots.includes(s)) await page.screenshot({ path: path.join(OUT, `${String(s).padStart(5, '0')}.jpg`), type: 'jpeg', quality: 88 });
  }
  if (cdp) fs.writeFileSync(path.join(OUT, 'frames.cpuprofile'), JSON.stringify((await cdp.send('Profiler.stop')).profile));
  const r = await page.evaluate((from) => {
    const f = window.__log.frames.slice(5).filter((x) => x[1] >= from), l = f.map((x) => x[0]).sort((a, b) => a - b), at = (q) => +l[Math.floor(l.length * q)].toFixed(1), b = window.__lc.lastBattle, g = window.__lc.wonderGuns;
    return {
      bad: window.__log.bad, median: at(0.5), p95: at(0.95), p99: at(0.99), longest: f.sort((a, c) => c[0] - a[0]).slice(0, 8).map((x) => `${x[0].toFixed(0)}ms@${x[1].toFixed(1)}`),
      there: b?.there, on: b?.on, act: b?.act, waves: b?.waves, gates: b?.gates().map((q) => [q.gate.id, q.taken, q.open, q.down]), told: b?.told.map((t) => [t.what, t.id, +t.at.toFixed(1)]), guns: g?.standing().filter((q) => q.wonder.startsWith('great-')).length,
      row: [...document.querySelectorAll('.lc-missions, .lc-mission')].slice(0, 1).map((e) => e.innerText), heap: Math.round((performance.memory?.usedJSHeapSize ?? 0) / 1e6),
    };
  }, Number(flags.from ?? 0));
  for (const x of (await page.evaluate(() => window.__log.track ?? []))) console.log(JSON.stringify(x));
  console.log(JSON.stringify(r, null, 1), 'errors', errors, 'at', await now());
} finally {
  await browser.close();
  await server.close?.();
}
process.exit(0);
