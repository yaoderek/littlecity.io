#!/usr/bin/env node
/* global requestAnimationFrame, performance, setTimeout */
// (Fighting 50) The Angler as it is played: one of its scenes in the game's own page, headless, pictures at set moments and every
// frame's length with what it was doing.
//   tools/turn.sh gpu node tools/angler-play.mjs --ready angler --shots 0.5,2,4 [--next suck,flail] [--at night] [--do claim@3] [--label a] [--captain 0.9] [--mine 2]
// `--mine 2`: a mine goes off in its open mouth, so many seconds into its drinking.
// `--fire 2,9`: she clicks where the mouse is (`--aim 720,380`) twice a second between those seconds. `--keys w`: held from the start.
// `--phase bite:2,suck:3`: a picture so many seconds into the first of each phase. Pictures: .context/tmp/angler-play/<label>/.
import fs from 'node:fs';
import path from 'node:path';
import { launchBrowser, openPage } from './lib/browser.mjs';
import { captain, openCtx } from './angler-captain.mjs';
import { parseArgs, ROOT, startServer } from './lib/vite.mjs';

const { flags } = parseArgs(process.argv.slice(2));
const OUT = path.join(ROOT, '.context/tmp/angler-play', String(flags.label ?? 'a'));
fs.mkdirSync(OUT, { recursive: true });
// `--strip 0,24,0.5`: a picture every so many seconds from the first to the last.
const strip = flags.strip ? String(flags.strip).split(',').map(Number) : null;
const shots = strip ? Array.from({ length: Math.round((strip[1] - strip[0]) / strip[2]) + 1 }, (_, i) => +(strip[0] + i * strip[2]).toFixed(2)) : String(flags.shots ?? '').split(',').filter(Boolean).map(Number), phases = String(flags.phase ?? '').split(',').filter(Boolean).map((q) => q.split(':'));
const [width, height] = String(flags.size ?? '1440x900').split('x').map(Number), long = Number(flags.long ?? Math.max(12, ...shots.map((s) => s + 1)));
const server = await startServer();
const browser = await launchBrowser([]);
try {
  const born = Date.now();
  const { page, errors } = await openPage(browser, `${server.url}/?empire=new&seed=7&ready=${flags.ready ?? 'angler'}${flags.at ? `&at=${flags.at}` : ''}`, { width, height, before: flags.captain || flags.mine ? openCtx : null, ...(flags.video ? { recordVideo: { dir: OUT, size: { width, height } } } : {}) });
  await page.waitForFunction(() => window.__lc?.jobs?.frame?.active === 'helm' && !window.__lc.jobs.frame.gliding && document.querySelector('.lc-loading')?.dataset.state !== 'loading', null, { timeout: 170000 });
  await page.evaluate(async ({ next, act, mine }) => {
    const { blowFoe } = mine ? await import(/* @vite-ignore */ '/src/empire/lights/fighting/foes.ts') : {};
    const { appView } = await import(/* @vite-ignore */ '/src/life/lights/view.ts');
    let fed = false;
    const log = (window.__log = { frames: [], phases: [], told: [], t0: performance.now(), hull: [] });
    let last = performance.now(), was = '';
    const list = next, did = new Set();
    const tick = () => {
      const n = performance.now(), a = window.__lc.angler, k = a?.now, ph = k ? k.phase : a?.bait ? 'bait' : '-';
      log.frames.push([n - last, ph, k ? k.pt : 0, (n - log.t0) / 1000]);
      last = n;
      if (ph !== was) {
        log.phases.push([+((n - log.t0) / 1000).toFixed(1), ph]);
        was = ph;
        if (list.length && (ph === 'prowl' || ph === 'swim')) a.next(list.shift());
      }
      for (const t of a?.told ?? []) {
        if (did.has(t)) continue;
        did.add(t);
        log.told.push(`${t.what}${t.attack ? ':' + t.attack : ''}`);
      }
      if (mine && !fed && k?.phase === 'suck' && k.pt > mine) fed = !!blowFoe(window.__ctx, `angler-${k.n}-maw`, 6) || true;
      if (act && n - log.t0 > act * 1000 && a?.bait) a.claim();
      const eye = appView()?.getEyeCamera?.();
      if (eye && k) (log.eyes ??= []).push([+((n - log.t0) / 1000).toFixed(3), ph, ...eye.eye.map((v) => +v.toFixed(3)), +eye.yaw.toFixed(2), +eye.pitch.toFixed(2), +k.x.toFixed(3), +k.up.toFixed(3), +k.z.toFixed(3), +k.pitch.toFixed(4), +k.jaw.toFixed(3), +k.lure.y.toFixed(3), +k.lure.x.toFixed(3), +k.lure.z.toFixed(3), +k.gloom.toFixed(3)]);
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }, { next: String(flags.next ?? '').split(',').filter(Boolean), act: Number(flags.claim ?? 0), mine: Number(flags.mine ?? 0) });
  // --profile: what the slow frames were spent on.
  const cdp = flags.profile ? await page.context().newCDPSession(page) : null;
  let began = 0;
  if (cdp) {
    await cdp.send('Profiler.enable');
    await cdp.send('Profiler.setSamplingInterval', { interval: 500 });
    await cdp.send('Profiler.start');
    began = await page.evaluate(() => performance.now());
  }
  const t0 = Date.now(), now = () => (Date.now() - t0) / 1000, left = [...shots], want = [...phases];
  const keys = String(flags.keys ?? '').split(',').filter(Boolean);
  for (const k of keys) await page.keyboard.down(k);
  let over = false, pressed = !flags.e, fired = 0;
  const fire = flags.fire ? String(flags.fire).split(',').map(Number) : null, aim = String(flags.aim ?? '720,380').split(',').map(Number);
  if (fire) await page.mouse.move(aim[0], aim[1]);
  // `--e 2`: her own key, so many seconds in. `--video`: all of it at its true pace, <label>/play.webm (its first frame is the page's).
  if (flags.video) fs.writeFileSync(path.join(OUT, 'from.txt'), String((Date.now() - born) / 1000));
  const sails = flags.captain ? captain(page, Number(flags.captain), () => !over).catch((e) => console.log('CAPTAIN', String(e).slice(0, 400))) : null;
  while (now() < long && (left.length || want.length || flags.long)) {
    if (flags.captain && (await page.evaluate(() => { const g = window.__log.phases; return g.length > 3 && g.at(-1)[1] === '-'; }))) break;
    if (!pressed && now() >= Number(flags.e)) {
      pressed = true;
      await page.keyboard.press('e');
    }
    if (fire && now() >= fire[0] && now() <= fire[1] && now() - fired > 0.5) {
      fired = now();
      await page.mouse.click(aim[0], aim[1]);
    }
    if (left.length && now() >= left[0]) {
      const s = left.shift();
      await page.screenshot({ path: path.join(OUT, `t${s}.jpg`), type: 'jpeg', quality: 90 });
      continue;
    }
    if (want.length) {
      const k = await page.evaluate(() => { const g = window.__log, l = g.phases.at(-1); return l ? [l[1], (performance.now() - g.t0) / 1000 - l[0]] : null; });
      const i = k ? want.findIndex(([p, s]) => p === k[0] && k[1] >= Number(s)) : -1;
      if (i >= 0) {
        const [[p, s]] = want.splice(i, 1);
        await page.screenshot({ path: path.join(OUT, `${p}-${s}.jpg`), type: 'jpeg', quality: 90 });
        continue;
      }
    }
    await new Promise((r) => setTimeout(r, 40));
  }
  over = true;
  await sails;
  if (sails) {
    const h = await page.evaluate(() => window.__hulls ?? []);
    console.log(h.filter((_, i) => i % 4 === 0 || i === h.length - 1).map((q) => `${q.at}s angler ${q.angler}% of ${q.of} | ${q.where} | ${q.ships}`).join('\n'));
  }
  const log = await page.evaluate(() => window.__log);
  const slow = log.frames.filter((f) => f[0] > 33).map((f) => `${f[0].toFixed(0)}ms ${f[1]}+${f[2].toFixed(1)} @${f[3].toFixed(1)}`), all = log.frames.map((f) => f[0]).sort((a, b) => a - b);
  console.log(`frames ${all.length} median ${all[all.length >> 1].toFixed(1)} p99 ${all[Math.floor(all.length * 0.99)].toFixed(1)}; over 33 ms: ${slow.length}: ${slow.slice(0, 24).join(', ')}`);
  console.log(log.phases.map((p) => p.join(' ')).join(' | '));
  console.log(log.told.join(' '));
  if (cdp) {
    const { profile: pr } = await cdp.send('Profiler.stop'), nodes = new Map(pr.nodes.map((n) => [n.id, n])), up = new Map();
    for (const n of pr.nodes) for (const c of n.children ?? []) up.set(c, n.id);
    console.log(`PROFILE ${pr.samples.length} samples, ${pr.nodes.length} nodes, ${pr.startTime}..${pr.endTime}, began ${began}`);
    const start = await page.evaluate(() => window.__log.t0);
    for (const f of log.frames.filter((q) => q[0] > 33).slice(0, 8)) {
      const to = (start + f[3] * 1000 - began) * 1000 + pr.startTime, from = to - f[0] * 1000 - 4000, sum = new Map();
      let at = pr.startTime;
      pr.samples.forEach((id, i) => {
        at += pr.timeDeltas[i];
        if (at < from || at > to + 4000) return;
        const seen = new Set();
        for (let n = id; n !== undefined; n = up.get(n)) {
          const c = nodes.get(n).callFrame, k = `${c.functionName || '?'}@${c.url.split('/').pop().split('?')[0]}`;
          if (!seen.has(k)) sum.set(k, (sum.get(k) ?? 0) + pr.timeDeltas[i] / 1000);
          seen.add(k);
        }
      });
      console.log(`SLOW ${f[1]}+${f[2].toFixed(1)} ${f[0].toFixed(0)}ms: ` + [...sum].sort((a, b) => b[1] - a[1]).slice(1, 26).map(([k, v]) => `${k} ${v.toFixed(0)}`).join(', '));
    }
  }
  if (log.eyes) {
    // Nothing may leap: the most each thing moved in a second's worth of any one frame, and when.
    const what = ['eye x', 'eye y', 'eye z', 'yaw', 'pitch', 'its x', 'its up', 'its z', 'its nose', 'its jaw', 'lamp y', 'lamp x', 'lamp z', 'gloom'];
    console.log('LEAPS ' + what.map((w, i) => { let best = [0]; for (let j = 1; j < log.eyes.length; j++) { const a = log.eyes[j - 1], b = log.eyes[j], v = Math.abs(b[i + 2] - a[i + 2]) / Math.max(0.012, b[0] - a[0]); if (v > best[0] && b[1] !== 'snap') best = [v, b[0], b[1]]; } return `${w} ${best[0].toFixed(1)}/s @${best[1]} ${best[2]}`; }).join(' | '));
    fs.writeFileSync(path.join(OUT, 'eyes.json'), JSON.stringify(log.eyes));
  }
  if (errors.length) console.log('ERRORS', errors.slice(0, 5).join('\n').slice(0, 1200));
} finally {
  await browser.close();
  await server.close?.();
}
