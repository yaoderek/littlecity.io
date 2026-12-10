#!/usr/bin/env node
/* global process, console, window */
// One short look at what the town of "The lights went out" draws (src/life/lights), in the real app at
// 1440×900 with its clock taken over: `?empire=new&seed=N`, a fake empire for the town alone
// (useEmpire: the retired lattice systems stay asleep), the landing from the world's plan, then one
// unit's little script and a few frames laid out as a contact sheet.
//
//   tools/turn.sh gpu node src/life/lights/testing/look.mjs landfall [--seed 7] [--zoom 4] [--frames 4]
//
// Output: .context/lights-1-town/<unit>.png (and <unit>-<i>.png for each frame).

import fs from 'node:fs';
import path from 'node:path';
import { launchBrowser } from '../../../../tools/lib/browser.mjs';
import { parseArgs, ROOT, startServer } from '../../../../tools/lib/vite.mjs';

const { flags, positional } = parseArgs(process.argv.slice(2));
const unit = positional[0] ?? 'landfall';
const seed = Number(flags.seed ?? 7);
const outDir = path.resolve(ROOT, '.context/lights-1-town');
const FRAME = 1000 / 60;

const server = await startServer();
const browser = await launchBrowser();
let failed = false;
try {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  await ctx.addInitScript(() => {
    try {
      globalThis.localStorage.setItem('lc:welcomed', '1');
    } catch {
      /* no storage */
    }
  });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e?.stack ?? e)));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  await page.clock.install({ time: 0 });
  await page.goto(`${server.url}/?empire=new&seed=${seed}`, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__lc !== undefined, null, { timeout: 120_000 });
  if (!flags.ui) await page.addStyleTag({ content: 'body > *:not(#town) { display: none !important; }' });
  await page.clock.pauseAt((await page.evaluate(() => Date.now())) + 500);
  const play = async (ms) => {
    const n = Math.max(0, Math.round(ms / FRAME));
    for (let i = 0; i < n; i++) await page.clock.runFor(FRAME);
  };
  await play(200);
  // The fake empire, the landing, the camera on the fire.
  const landing = await page.evaluate(async ([seed, zoom]) => {
    const lc = window.__lc;
    const [{ useEmpire, setLanding }, { fakeEmpire }, { generateEmpireWorld }] = await Promise.all([
      import('/src/life/lights/empire.ts'),
      import('/src/life/lights/testing/fake.ts'),
      import('/src/world/big/empire-world.ts'),
    ]);
    const plan = generateEmpireWorld(seed).plan;
    const e = fakeEmpire({ blocks: 8, people: 4, chapter: 1, happiness: 50 });
    window.__fake = e;
    window.__landing = plan.landing;
    setLanding(lc.view.stage, plan.landing);
    useEmpire(lc.view.stage, e);
    const grid = await import('/src/core/grid.ts');
    window.__grid = grid;
    /** Places a piece on flat ground `from`–`to` columns from the fire (the n-th such column); returns its cell. */
    window.__place = (kind, from = 2, to = 7, n = 0) => {
      const h = lc.terrain().height, H = (x, z) => h[grid.columnIndex(x, z)];
      const f = plan.landing.fire;
      let seen = 0;
      for (let r = from; r <= to; r++) for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dz)) !== r) continue;
        const x = f.x + dx, z = f.z + dz, y0 = H(x, z);
        if (!(y0 > 0) || ![[1, 0], [-1, 0], [0, 1], [0, -1]].every(([a, b]) => H(x + a, z + b) === y0)) continue;
        const cell = grid.key(x, y0, z);
        if (lc.shape().kinds.has(cell)) continue;
        if (seen++ < n) continue;
        if (lc.edit({ type: 'placeBlock', cell, kind, color: 'auto', from: null })) return cell;
      }
      return null;
    };
    const f = plan.landing.fire, c = plan.landing.cove;
    lc.view.setCamera({ zoom, target: [(f.x + c.x) / 2 + 0.5, 1, (f.z + c.z) / 2 + 0.5] });
    lc.signals.hold('dusk');
    return plan.landing;
  }, [seed, Number(flags.zoom ?? 4)]);
  console.log(`landing: fire ${landing.fire.x},${landing.fire.z} cove ${landing.cove.x},${landing.cove.z}`);

  const shots = [];
  const shot = async (label) => {
    const file = path.join(outDir, `${unit}-${shots.length}.png`);
    fs.mkdirSync(outDir, { recursive: true });
    await page.screenshot({ path: file });
    shots.push({ file, label });
    console.log(`  ${label}: ${path.relative(ROOT, file)}`);
  };
  /** Runs code in the page with the debug handle, the fake and the landing. */
  const act = (fn, arg) => page.evaluate(fn, arg);

  const scripts = {
    async gold() {
      await act(() => window.__lc.signals.hold('day'));
      const cells = await act(() => [window.__place('house', 2, 6, 0), window.__place('stall', 2, 6, 3), window.__place('house', 3, 7, 6)]);
      await play(1500);
      await act((cells) => {
        for (const c of cells) if (c !== null) window.__fake.emit('earned', { at: c, gold: 5 });
      }, cells);
      await play(500);
      await shot('a coin rising from the house');
      await play(1600);
      await shot('the next coin rising, the first flying to the count');
      await act(() => window.__lc.view.setCamera({ zoom: 1.8 }));
      await act((cells) => window.__fake.emit('earned', { at: cells[1], gold: 5 }), cells);
      await play(2600);
      await act((cells) => window.__fake.emit('earned', { at: cells[1], gold: 5 }), cells);
      await play(600);
      await shot('from the whole clearing');
    },
    async settlers() {
      await act(() => {
        window.__lc.signals.hold('day');
        window.__fake.chapter = 2;
        window.__place('house', 2, 6, 0);
        window.__place('house', 3, 7, 4);
        window.__lc.view.setCamera({ zoom: 2.6 });
      });
      await play(1500);
      await act(() => window.__fake.emit('settlers', { n: 4 }));
      await play(13000);
      await shot('a skiff coming in out of the mist');
      await play(8000);
      await shot('stepping off with their bundles');
      await play(9000);
      await shot('walking to the homes; the skiff going back');
    },
    async landfall() {
      await act(() => window.__lc.signals.hold('day'));
      await play(1500);
      await shot('ashore by day');
      // The first house by the fire; a block spent from the pile.
      await act(async () => {
        const { key, columnIndex } = await import('/src/core/grid.ts');
        const lc = window.__lc, f = window.__landing.fire;
        const h = lc.terrain().height;
        // A column of the fire's own ground, three or four away from it, not by the water.
        const H = (x, z) => h[columnIndex(x, z)];
        const fy = H(f.x, f.z);
        let at = null;
        const ring = [];
        for (let r = 2; r <= 7; r++) for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) if (Math.max(Math.abs(dx), Math.abs(dz)) === r) ring.push([dx, dz]);
        for (const [dx, dz] of ring) {
          const x = f.x + dx, z = f.z + dz;
          const y0 = H(x, z);
          const ok = y0 > 0 && [[1, 0], [-1, 0], [0, 1], [0, -1]].every(([a, b]) => H(x + a, z + b) === y0);
          if (ok) { at = [x, z, y0]; break; }
        }
        if (!at) throw new Error(`no ground: fy ${fy} len ${h.length} near ${[-2,-1,0,1,2].map((d) => H(f.x + d, f.z)).join(',')}`);
        const cell = key(at[0], at[2], at[1]);
        lc.edit({ type: 'placeBlock', cell, kind: 'house', color: 'auto', from: null });
        window.__fake.blocks = 7;
        window.__fake.homes = 1;
        lc.signals.emit('blockLanded', cell);
      });
      await play(5000);
      await shot('carrying bundles to the house');
      await act(() => window.__lc.signals.hold('night'));
      await play(30000);
      await shot('round the fire at night');
    },
  };
  const script = scripts[unit];
  if (!script) throw new Error(`no look for '${unit}'`);
  await script();
  if (errors.length) {
    console.log('page errors:');
    for (const e of errors.slice(0, 8)) console.log('  ', e.split('\n').slice(0, 3).join(' | '));
  }
} catch (err) {
  failed = true;
  console.error(err);
} finally {
  await browser.close();
  await server.close();
}
process.exit(failed ? 1 : 0);
