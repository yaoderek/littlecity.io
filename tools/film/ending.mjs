#!/usr/bin/env node
/* global performance, requestAnimationFrame */
// The game's ending (Look 12, src/life/lights/films/ending) in the game's own page, headless: from the scene `last-light`, E.
//
//   tools/turn.sh gpu node tools/film/ending.mjs [--at 0,4,8,12] [--size 844x390] [--label a] [--q off=40]     pictures at those seconds of it
//   tools/turn.sh alone node tools/film/ending.mjs --live [--skip 6]                                           played as it is: each frame's length
//
// Writes .context/film/ending/<label>/<second>.jpg. `--after`: a picture so many seconds after she has her hands back.
import fs from 'node:fs';
import path from 'node:path';
import { launchBrowser, openPage } from '../lib/browser.mjs';
import { parseArgs, ROOT, startServer } from '../lib/vite.mjs';

const { flags } = parseArgs(process.argv.slice(2));
const OUT = path.join(ROOT, '.context/film/ending', String(flags.label ?? 'a'));
fs.mkdirSync(OUT, { recursive: true });
const [width, height] = String(flags.size ?? '1440x900').split('x').map(Number), live = !!flags.live;
const at = String(flags.at ?? '0.5,3.6,7.4,10,11.2,13,14.5,16.5,20,24,28,33,36,39,43,47,51.5').split(',').map(Number);
const server = await startServer(), browser = await launchBrowser([]);
try {
  const { page, errors } = await openPage(browser, `${server.url}/?empire=new&seed=7&ready=last-light${live ? '' : '&filmAt=-9'}${flags.q ? `&${flags.q}` : ''}`, { width, height });
  await page.waitForFunction(() => window.__lc?.jobs?.frame?.active === 'helm' && !window.__lc.jobs.frame.gliding && document.querySelector('.lc-loading')?.dataset.state !== 'loading', null, { timeout: 120000 });
  await page.waitForTimeout(1500);
  await page.screenshot({ path: path.join(OUT, 'before.jpg'), type: 'jpeg', quality: 88 });
  await page.evaluate(() => {
    const log = (window.__log = []);
    let last = performance.now();
    const tick = () => {
      const n = performance.now(), f = window.__lcFilm.now();
      log.push([n - last, f?.t ?? null, f?.phase ?? null]);
      last = n;
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
  // `--profile`: where the page's time goes from the press to three seconds in.
  const cdp = flags.profile ? await page.context().newCDPSession(page) : null;
  if (cdp) {
    await cdp.send('Profiler.enable');
    await cdp.send('Profiler.setSamplingInterval', { interval: 1000 });
    await cdp.send('Profiler.start');
  }
  // `--trace`: the graphics process's long jobs from the press to four seconds on.
  if (flags.trace) await browser.startTracing(page, { categories: ['gpu', 'viz', 'toplevel', 'disabled-by-default-gpu.service', 'disabled-by-default-gpu.angle', 'devtools.timeline', 'blink.user_timing'] });
  await page.keyboard.press('e');
  await page.waitForFunction(() => window.__lcFilm.now()?.id === 'ending', null, { timeout: 8000 });
  if (cdp) {
    await page.waitForTimeout(3500);
    const { profile } = await cdp.send('Profiler.stop');
    fs.writeFileSync(path.join(OUT, 'start.cpuprofile'), JSON.stringify(profile));
  }
  if (flags.trace) {
    await page.waitForTimeout(4500);
    fs.writeFileSync(path.join(OUT, 'trace.json'), await browser.stopTracing());
  }
  if (live) {
    if (flags.skip) {
      await page.waitForFunction((t) => (window.__lcFilm.now()?.t ?? 99) >= t, Number(flags.skip), { timeout: 60000 });
      await page.keyboard.press('Enter');
    }
    await page.waitForFunction(() => !window.__lcFilm.now(), null, { timeout: 90000 });
  } else
    for (const t of at) {
      await page.evaluate((s) => window.__lcFilm.seek(s), t);
      await page.waitForFunction((s) => (window.__lcFilm.now()?.t ?? 1e9) >= s - 0.01, t, { timeout: 60000 });
      await page.waitForTimeout(350);
      await page.screenshot({ path: path.join(OUT, `${t.toFixed(1).padStart(5, '0')}.jpg`), type: 'jpeg', quality: 88 });
    }
  if (!live && flags.out) {
    await page.evaluate(() => window.__lcFilm.seek(null));
    await page.waitForFunction(() => !window.__lcFilm.now(), null, { timeout: 30000 });
  }
  if (live || flags.out) {
    await page.waitForTimeout(1000 * Number(flags.after ?? 1.5));
    await page.screenshot({ path: path.join(OUT, 'after.jpg'), type: 'jpeg', quality: 88 });
  }
  console.log(JSON.stringify(await page.evaluate(() => {
    const f = window.__log.filter((q) => q[1] !== null), l = f.map((q) => q[0]).sort((a, b) => a - b), p = (k) => +(l[Math.floor(l.length * k)] ?? 0).toFixed(1), b = window.__lc.sea?.voyage?.boat;
    return { frames: f.length, median: p(0.5), p95: p(0.95), p99: p(0.99), over34: l.filter((q) => q > 34).length, long: f.filter((q) => q[0] > 50).map((q) => `${q[0].toFixed(0)}ms@${q[1].toFixed(1)}`).slice(0, 24), her: b && [Math.round(b.x), Math.round(b.z)], job: window.__lc.jobs.frame.active, heap: Math.round((performance.memory?.usedJSHeapSize ?? 0) / 1e6) };
  })), 'errors', errors);
} finally {
  await browser.close();
  await server.close?.();
}
process.exit(0);
