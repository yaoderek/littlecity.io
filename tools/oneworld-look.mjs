/* global performance, requestAnimationFrame */
// One world (docs/empire/requests/oneworld.md): opens the big-world debug address, takes pictures and
// prints numbers. Through tools/turn.sh gpu only.
//
//   tools/turn.sh gpu node tools/oneworld-look.mjs [--q "size=256&seed=5&towns=4"] [--phone] [--edits 30] [--label x]
//
// Pictures go to .context/oneworld/shots/. Prints: page load to first town, an edit's time in the page
// (game.edit, shape + geometry), the frame after it (the dressing landing), frame times at four zooms,
// people, blocks, JS heap.
import fs from 'node:fs';
import path from 'node:path';
import { launchBrowser, openPage } from './lib/browser.mjs';
import { parseArgs, ROOT, startServer } from './lib/vite.mjs';

const { flags } = parseArgs(process.argv.slice(2));
const q = flags.q ?? 'size=256&seed=5&towns=4';
const phone = !!flags.phone;
const label = flags.label ?? (phone ? 'phone' : 'desk');
const edits = Number(flags.edits ?? 30);
const OUT = path.join(ROOT, '.context/oneworld/shots');
fs.mkdirSync(OUT, { recursive: true });

const server = await startServer();
const browser = await launchBrowser();
const med = (xs) => (xs.length ? [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)] : NaN);
const max = (xs) => (xs.length ? Math.max(...xs) : NaN);
try {
  const t0 = Date.now();
  const opts = phone ? { width: 390, height: 844, scale: 3, isMobile: true, hasTouch: true } : { width: 1440, height: 900, scale: 1 };
  const { page, errors } = await openPage(browser, `${server.url}/?${q}`, opts);
  if (phone) {
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  }
  await page.waitForFunction(() => window.__lc?.game?.shape, null, { timeout: 180000 });
  // First drawn frame after the town exists.
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  const loadMs = Date.now() - t0;
  await page.waitForTimeout(2500);
  const info = await page.evaluate(() => {
    const lc = window.__lc;
    const w = lc.world();
    return { blocks: w.blocks.size, floors: w.floors.size, structures: lc.shape().structures.size, people: lc.people?.()?.people?.length ?? null };
  });
  console.log(`one world ${q} [${label}]: load to first town ${loadMs} ms; ${info.blocks} blocks, ${info.floors} floors, ${info.structures} structures, ${info.people} people`);
  await page.screenshot({ path: path.join(OUT, `${label}-home.png`) });

  // Frame times: requestAnimationFrame gaps over two seconds.
  const frames = async () =>
    page.evaluate(
      () =>
        new Promise((r) => {
          const gaps = [];
          let last = performance.now();
          const end = last + 2000;
          const step = (t) => {
            gaps.push(t - last);
            last = t;
            if (t < end) requestAnimationFrame(step);
            else r(gaps);
          };
          requestAnimationFrame(step);
        }),
    );

  // Edits: a house put down and taken up again beside the first town's square, timed in the page.
  const editRes = await page.evaluate(async (n) => {
    const lc = window.__lc;
    const g = lc.game;
    const t = lc.terrain();
    const size = Math.round(Math.sqrt(t.height.length));
    // A free grass column near the middle of the first town (the most blocks).
    const cols = new Map();
    for (const c of lc.world().blocks.keys()) {
      const x = (c & 63) | ((c >> 12) & 0xc0), z = ((c >> 6) & 63) | ((c >> 14) & 0xc0);
      cols.set(x + z * size, 1);
    }
    const key = (x, y, z) => (x & 63) | ((z & 63) << 6) | (y << 12) | ((x >> 6) << 18) | ((z >> 6) << 20);
    const spots = [];
    for (let i = 0; i < t.height.length && spots.length < 400; i += 7) {
      const x = i % size, z = Math.floor(i / size);
      if (t.height[i] < 1 || t.material[i] !== 2 || cols.has(i)) continue;
      // beside a built column, on land open to the player
      if (!(cols.has(i + 1) || cols.has(i - 1) || cols.has(i + size) || cols.has(i - size))) continue;
      const cell = key(x, t.height[i], z);
      if (!g.can({ type: 'placeBlock', cell, kind: 'house', color: 'auto', from: null }).ok) continue;
      spots.push(cell);
    }
    const times = [];
    const after = [];
    for (let k = 0; k < n && k < spots.length; k++) {
      const cell = spots[k];
      const a = performance.now();
      const ok = g.edit({ type: 'placeBlock', cell, kind: 'house', color: 'auto', from: null }).ok;
      const b = performance.now();
      // The longest frame in the 0.8 s after it (the dressing lands a frame or two later).
      let last = performance.now(), worst = 0;
      const end = last + 800;
      await new Promise((r) => {
        const step = (tt) => {
          worst = Math.max(worst, tt - last);
          last = tt;
          if (tt < end) requestAnimationFrame(step);
          else r();
        };
        requestAnimationFrame(step);
      });
      after.push(worst);
      if (ok) times.push(b - a);
      g.edit({ type: 'eraseBlock', cell });
      await new Promise((r) => requestAnimationFrame(r));
    }
    return { times, after };
  }, edits);
  console.log(`  an edit (game.edit): median ${med(editRes.times).toFixed(1)} ms, worst ${max(editRes.times).toFixed(1)} ms over ${editRes.times.length}`);
  // The ghost while hovering: game.preview of a house on 40 spots.
  const ghost = await page.evaluate(() => {
    const lc = window.__lc, g = lc.game, t = lc.terrain(), size = Math.round(Math.sqrt(t.height.length));
    const key = (x, y, z) => (x & 63) | ((z & 63) << 6) | (y << 12) | ((x >> 6) << 18) | ((z >> 6) << 20);
    const times = [];
    for (let i = 0, n = 0; i < t.height.length && n < 40; i += 13) {
      if (t.height[i] < 1 || t.material[i] !== 2) continue;
      const cell = key(i % size, t.height[i], Math.floor(i / size));
      const e = { type: 'placeBlock', cell, kind: 'house', color: 'auto', from: null };
      if (!g.can(e).ok) continue;
      // The world with the piece, as the ghost works it out.
      const w = g.world;
      const blocks = new Map(w.blocks);
      blocks.set(cell, { kind: 'house', color: 0, rot: 0, seq: w.nextSeq });
      const a = performance.now();
      g.preview({ ...w, blocks, nextSeq: w.nextSeq + 1 });
      times.push(performance.now() - a);
      n++;
    }
    return times;
  });
  console.log(`  the ghost (game.preview while hovering): median ${med(ghost).toFixed(1)} ms, worst ${max(ghost).toFixed(1)} ms over ${ghost.length}`);
  console.log(`  the longest frame in 0.8 s after it: median ${med(editRes.after).toFixed(1)} ms, worst ${max(editRes.after).toFixed(1)} ms`);

  // --heap: what the page holds after loading, by where it was allocated (a sampling heap profile over a reload).
  if (flags.heap) {
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('HeapProfiler.enable');
    await cdp.send('HeapProfiler.startSampling', { samplingInterval: 65536 });
    await page.reload({ waitUntil: 'load' });
    await page.waitForFunction(() => window.__lc?.game?.shape, null, { timeout: 180000 });
    await page.waitForTimeout(4000);
    await cdp.send('HeapProfiler.collectGarbage');
    const { profile } = await cdp.send('HeapProfiler.stopSampling');
    const by = new Map();
    let total = 0;
    const walk = (n) => {
      const cf = n.callFrame;
      const k = `${cf.functionName || '(anon)'} ${(cf.url.split('/src/')[1] ?? cf.url.split('/').pop()).split('?')[0]}:${cf.lineNumber + 1}`;
      by.set(k, (by.get(k) ?? 0) + n.selfSize);
      total += n.selfSize;
      for (const c of n.children) walk(c);
    };
    walk(profile.head);
    console.log(`  heap held after load: ${(total / 1e6).toFixed(0)} MB sampled; by allocation site:`);
    for (const [k, v] of [...by].sort((a, b) => b[1] - a[1]).slice(0, 20)) console.log(`    ${(v / 1e6).toFixed(1).padStart(7)} MB  ${k}`);
  }

  // --profile: where one edit's time goes, the edit and the 0.8 s after it (self time by function).
  if (flags.profile) {
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Profiler.enable');
    await cdp.send('Profiler.setSamplingInterval', { interval: 200 });
    await cdp.send('Profiler.start');
    await page.evaluate(async () => {
      const lc = window.__lc, g = lc.game, t = lc.terrain(), size = Math.round(Math.sqrt(t.height.length));
      const key = (x, y, z) => (x & 63) | ((z & 63) << 6) | (y << 12) | ((x >> 6) << 18) | ((z >> 6) << 20);
      for (let i = 0, n = 0; i < t.height.length && n < 3; i += 11) {
        if (t.height[i] < 1 || t.material[i] !== 2) continue;
        const e = { type: 'placeBlock', cell: key(i % size, t.height[i], Math.floor(i / size)), kind: 'house', color: 'auto', from: null };
        if (!g.edit(e).ok) continue;
        n++;
        await new Promise((r) => globalThis.setTimeout(r, 800));
      }
    });
    const { profile } = await cdp.send('Profiler.stop');
    const byId = new Map(profile.nodes.map((n) => [n.id, n]));
    const self = new Map();
    let total = 0;
    for (let i = 0; i < profile.samples.length; i++) {
      const n = byId.get(profile.samples[i]);
      const cf = n.callFrame;
      if (cf.functionName === '(idle)' || cf.functionName === '(program)') continue;
      const k = `${cf.functionName || '(anon)'} ${(cf.url.split('/src/')[1] ?? cf.url.split('/').pop()).split('?')[0]}:${cf.lineNumber + 1}`;
      const dt = profile.timeDeltas[i] ?? 0;
      self.set(k, (self.get(k) ?? 0) + dt);
      total += dt;
    }
    console.log(`  profile of three edits and 0.8 s after each (busy ${(total / 3000).toFixed(0)} ms an edit), self time:`);
    for (const [k, v] of [...self].sort((a, b) => b[1] - a[1]).slice(0, 22)) console.log(`    ${((v / total) * 100).toFixed(1).padStart(5)}%  ${k}`);
  }

  // Frame times at four zooms: a doorway, the town, a landmass, the whole world.
  for (const [name, zoom] of [
    ['doorway', 6],
    ['town', 1.6],
    ['landmass', 0.8],
    ['world', 0.05],
  ]) {
    await page.evaluate((z) => {
      const v = window.__lc.view;
      const c = v.getCamera();
      v.setCamera({ ...c, zoom: z });
    }, zoom);
    await page.waitForTimeout(1200);
    const g = await frames();
    const heap = await page.evaluate(() => (performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1e6) : null));
    const costs = await page.evaluate(() => window.__lc.costs());
    const lifeMs = costs.map((c) => c[0]), drawMs = costs.map((c) => c[1]);
    console.log(`  zoom ${name} (${zoom}): frame median ${med(g).toFixed(1)} ms, worst ${max(g).toFixed(1)} ms; life ${med(lifeMs).toFixed(1)} ms (worst ${max(lifeMs).toFixed(1)}), drawing CPU ${med(drawMs).toFixed(1)} ms; heap ${heap} MB`);
    await page.screenshot({ path: path.join(OUT, `${label}-${name}.png`) });
  }
  // Panning with the keys (Empire's map controls): D held for two seconds.
  await page.evaluate(() => window.__lc.view.setCamera({ ...window.__lc.view.getCamera(), zoom: 1.6 }));
  await page.waitForTimeout(600);
  const before = await page.evaluate(() => window.__lc.view.getCamera().target);
  await page.mouse.move(720, 450);
  await page.keyboard.down('d');
  await page.waitForTimeout(2000);
  await page.keyboard.up('d');
  await page.waitForTimeout(800);
  const after = await page.evaluate(() => window.__lc.view.getCamera().target);
  console.log(`  pan (D held 2 s): target moved ${Math.hypot(after[0] - before[0], after[2] - before[2]).toFixed(1)} columns`);
  await page.screenshot({ path: path.join(OUT, `${label}-panned.png`) });
  // Fly mode: F, then forward for three seconds.
  await page.keyboard.press('f');
  await page.waitForTimeout(1500);
  await page.keyboard.down('w');
  const fg = await frames();
  await page.waitForTimeout(1500);
  await page.keyboard.up('w');
  console.log(`  fly (F, W held): frame median ${med(fg).toFixed(1)} ms, worst ${max(fg).toFixed(1)} ms`);
  await page.screenshot({ path: path.join(OUT, `${label}-fly.png`) });
  await page.keyboard.press('Escape');
  if (errors.length) console.log(`  page errors (${errors.length}):\n    ` + errors.slice(0, 8).join('\n    ').slice(0, 3000));
  await page.context().close();
} finally {
  await browser.close();
  await server.close();
}
