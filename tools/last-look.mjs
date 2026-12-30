#!/usr/bin/env node
/* global requestAnimationFrame, performance, setInterval */
// (Fighting 52) The last battle in the game's own page, headless: pictures at set moments, and every frame's length.
// `--from`: the frames are counted from so many seconds on (what a scene draws as it opens left out).
// `--track`: a line of script read every two seconds (`@file`: from a file; `war`, `navy`, `plan`: the fleets' and the ring's modules). `--profile`: frames.cpuprofile beside the pictures (tools/profile-frames.mjs).
//   tools/turn.sh gpu node tools/last-look.mjs --ready last-outside [--q broken=citadel-195] --shots 1,4,8 [--do "__lc.lastBattle…@3;…@6"] [--keys w@20,-w@30] [--size 844x390] [--label a]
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
// `--pilot`: a file of script run once, with `--track`'s modules (a hand at the helm).
// `--calls`: what each long frame spent in calls to the card, by call, and how much was sent to it in it and just before.
const watchCalls = async (page) => {
  await page.route('**/src/render/card-pool.ts*', async (r) => {
    const got = await r.fetch();
    await r.fulfill({ response: got, body: (await got.text()).replace(/(putPacked\(key, hash, packed, slot\) \{)/, '$1 globalThis.__put?.(key, packed.count, this.capacity);') });
  });
  await page.addInitScript(() => {
  const P = window.WebGL2RenderingContext.prototype, c = (window.__calls = { now: {}, sent: 0, n: 0, big: [] });
  Error.stackTraceLimit = 60;
  const ids = new WeakMap();
  let id = 0;
  const whence = (a) => {
    const b = a.find((q) => q?.buffer), of = b ? (ids.get(b) ?? (ids.set(b, ++id), id)) : 0;
    return `data ${of} ${a.slice(1, 6).filter((q) => typeof q === 'number').join(',')} ${(new Error().stack ?? '').split('\n').slice(2).filter((q) => !q.includes('node_modules')).map((q) => q.trim().replace(/https?:\/\/[^/]+\/(src\/)?/, '').replace(/\?[^:]*/, '')).slice(0, 7).join(' < ')}`;
  };
  const puts = (window.__puts = {});
  window.__put = (key, n, room) => {
    const at = Math.floor((window.performance.now() - (window.__log?.t0 ?? 0)) / 500) / 2, who = (new Error().stack ?? '').split('\n').slice(2).filter((q) => !/node_modules|render\//.test(q)).map((q) => q.trim().replace(/https?:\/\/[^/]+\/(src\/)?/, '').replace(/\?[^:]*/, '')).slice(0, 4).join(' < ') + ` room ${(room / 1e6).toFixed(1)}M`;
    if (!window.__log) return;
    const put = ((puts[at] ??= {})[who] ??= [0, 0]);
    put[0]++;
    put[1] += n;
  };
  for (const k of Object.getOwnPropertyNames(P)) {
    let f;
    try { f = P[k]; } catch { continue; }
    if (typeof f !== 'function') continue;
    P[k] = function (...a) {
      const t = window.performance.now(), r = f.apply(this, a), d = window.performance.now() - t;
      if (d > 0.05) c.now[k] = (c.now[k] ?? 0) + d;
      const size = a.reduce((m, q) => m + (q?.byteLength ?? 0), 0) + (k === 'bufferData' && typeof a[1] === 'number' ? a[1] : 0) + (/texStorage|texImage|renderbufferStorage/.test(k) ? 1 : 0);
      if (size) c.sent += size;
      if (d > 40 || (size > 4e6 && k !== 'texSubImage2D')) c.big.push([k, Math.round(d), size, whence(a), window.performance.now()]);
      return r;
    };
  }
});
};
// `--live`: what is still held at the end, after a collection, and which functions made it (by their nearest file).
let heapCdp = null;
const sample = async (p) => {
  heapCdp = await p.context().newCDPSession(p);
  await heapCdp.send('HeapProfiler.enable');
  await heapCdp.send('HeapProfiler.startSampling', { samplingInterval: 262144 });
};
const server = await startServer(), browser = await launchBrowser([]);
try {
  const { page, errors } = await openPage(browser, `${server.url}/?empire=new&seed=7&ready=${flags.ready ?? 'last-outside'}${flags.q ? `&${flags.q}` : ''}`, { width, height, before: async (p) => { await openCtx(p); if (flags.calls) await watchCalls(p); if (flags.live) await sample(p); } });
  await page.waitForFunction(() => window.__lc?.jobs?.frame?.active === 'helm' && !window.__lc.jobs.frame.gliding && document.querySelector('.lc-loading')?.dataset.state !== 'loading', null, { timeout: 170000 });
  await page.evaluate(async (act) => {
    window.foes = await import(/* @vite-ignore */ '/src/empire/lights/fighting/foes.ts');
    const log = (window.__log = { frames: [], t0: performance.now(), bad: [] }), left = [...act];
    let last = performance.now();
    const tick = () => {
      const n = performance.now(), t = (n - log.t0) / 1000;
      const c = window.__calls;
      if (c) {
        if (n - last > 90) (log.long ??= []).push([+t.toFixed(1), Math.round(n - last), Object.fromEntries(Object.entries(c.now).filter((q) => q[1] > 2).map((q) => [q[0], Math.round(q[1])])), 'sent now', c.sent, 'before', (log.sent ?? []).slice(-6)]);
        (log.sent ??= []).push(c.sent);
        [c.now, c.sent] = [{}, 0];
      }
      log.frames.push([n - last, t]);
      last = n;
      while (left.length && left[0][0] <= t) {
        try { (0, eval)(left.shift()[1]); } catch (e) { log.bad.push(String(e)); }
      }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }, acts);
  if (flags.track && flags.pilot) await page.evaluate((code) => { window.setTimeout(() => (0, eval)(code), 500); }, fs.readFileSync(String(flags.pilot), 'utf8'));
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
  if (heapCdp) {
    await heapCdp.send('HeapProfiler.collectGarbage');
    const { usedSize, backingStorageSize } = await heapCdp.send('Runtime.getHeapUsage'), { profile } = await heapCdp.send('HeapProfiler.stopSampling');
    fs.writeFileSync(path.join(OUT, 'live.heapprofile'), JSON.stringify(profile));
    console.log('live MB', Math.round(usedSize / 1e6), 'buffers', Math.round((backingStorageSize ?? 0) / 1e6));
  }
  const r = await page.evaluate((from) => {
    const f = window.__log.frames.slice(5).filter((x) => x[1] >= from), l = f.map((x) => x[0]).sort((a, b) => a - b), at = (q) => +l[Math.floor(l.length * q)].toFixed(1), b = window.__lc.lastBattle, g = window.__lc.wonderGuns;
    return {
      bad: window.__log.bad, median: at(0.5), p95: at(0.95), p99: at(0.99), longest: f.sort((a, c) => c[0] - a[0]).slice(0, 8).map((x) => `${x[0].toFixed(0)}ms@${x[1].toFixed(1)}`),
      there: b?.there, on: b?.on, act: b?.act, waves: b?.waves, gates: b?.gates().map((q) => [q.gate.id, q.taken, q.open, q.down]), told: b?.told.map((t) => [t.what, t.id, +t.at.toFixed(1)]), guns: g?.standing().filter((q) => q.wonder.startsWith('great-')).length,
      row: [...document.querySelectorAll('.lc-missions, .lc-mission')].slice(0, 1).map((e) => e.innerText), heap: Math.round((performance.memory?.usedJSHeapSize ?? 0) / 1e6),
    };
  }, Number(flags.from ?? 0));
  for (const x of (await page.evaluate(() => window.__log.track ?? []))) console.log(JSON.stringify(x));
  if (flags.calls) console.log((await page.evaluate(() => [...Object.entries(Object.values(window.__puts).reduce((a, w) => { for (const [k, v] of Object.entries(w)) { const q = k.replace(/ room.*/, ''); if (!q.includes('main.ts')) a[q] = (a[q] ?? 0) + v[1]; } return a; }, {})).sort((a, b) => b[1] - a[1]).slice(0, 14).map((q) => `all ${q[1]} ${q[0]}`), ...Object.entries(window.__puts).flatMap(([t, w]) => Object.entries(w).filter((q) => q[1][1] > 20000).map((q) => `put ${t} ${q[1]} ${q[0]}`)), ...(window.__log.long ?? []).map((q) => JSON.stringify(q)), ...window.__calls.big.filter((q) => q[4] > window.__log.t0).map((q) => `${((q.pop() - window.__log.t0) / 1000).toFixed(1)} ${q.join(' ')}`)])).join('\n'));
  console.log(JSON.stringify(r, null, 1), 'errors', errors, 'at', await now());
} finally {
  await browser.close();
  await server.close?.();
}
process.exit(0);
