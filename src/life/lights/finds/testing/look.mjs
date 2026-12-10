#!/usr/bin/env node
/* global process, console, window, document */
// One short look at the finds (src/life/lights/finds, src/ui/lights/finds.ts) in the real app at 1440×900
// with its clock taken over: `?empire=new&seed=N`, the real rules, the finds of the world's plan. The mist
// over each find is opened (pencil or colour) by handing the view a mask of our own, the boat stands in
// where the Voyage owner's will lie, and a few frames of each find are taken.
//
//   tools/turn.sh gpu node src/life/lights/finds/testing/look.mjs [--seed 7] [--only wreck,ruin,beacon,timber,ui]
//
// Output: .context/lights-2-finds/<name>.png

import fs from 'node:fs';
import path from 'node:path';
import { launchBrowser } from '../../../../../tools/lib/browser.mjs';
import { parseArgs, ROOT, startServer } from '../../../../../tools/lib/vite.mjs';

const { flags } = parseArgs(process.argv.slice(2));
const seed = Number(flags.seed ?? 7);
const only = flags.only ? new Set(String(flags.only).split(',')) : null;
const outDir = path.resolve(ROOT, flags.out ?? '.context/lights-2-finds');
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
  await page.waitForFunction(() => window.__lc?.ui?.lights?.finds, null, { timeout: 120_000 });
  await page.clock.pauseAt((await page.evaluate(() => Date.now())) + 500);
  const play = async (ms) => {
    const n = Math.max(0, Math.round(ms / FRAME));
    for (let i = 0; i < n; i++) await page.clock.runFor(FRAME);
  };
  await play(300);
  const act = (fn, arg) => page.evaluate(fn, arg);
  const finds = await act(async () => {
    const lc = window.__lc;
    const F = await import('/src/life/lights/finds/finds.ts');
    const W = await import('/src/world/world.ts');
    const G = await import('/src/core/grid.ts');
    const D = await import('/src/world/damage.ts');
    const host = F.findsOf(lc.view.stage);
    // The mist as we open it: the field's own bytes, with our openings laid over them.
    const open = new Map();
    let version = 1e6;
    const boat = { at: null };
    // Forced: done in the look though the rules would want more first (a beacon relit without the gold, a
    // ruin mended though the field is not clear there).
    const forced = new Set();
    const rules = {
      ...host.rules,
      status: (id) => (forced.has(id) ? { found: true, done: true } : host.rules.status(id)),
      mend: (id) => host.rules.mend(id) || (forced.add(id), true),
    };
    F.useFinds(lc.view.stage, { ...host, rules, mist: (x, z) => open.get(`${x},${z}`) ?? host.mist(x, z), boat: () => boat.at });
    const size = 256;
    // The shell hands the view the field's mist whenever a mark is added: kept (its lights and marks), with
    // our openings laid over it, so the view never closes back in between pictures.
    const realSetMist = lc.view.setMist.bind(lc.view);
    let shell = null;
    lc.view.setMist = (m) => {
      if (m && m.mine) realSetMist(m);
      else {
        shell = m;
        window.__f?.apply();
      }
    };
    window.__f = {
      F, W, G, D, boat, forced,
      open(x, z, r, v) {
        for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) if (Math.hypot(dx, dz) <= r) open.set(`${x + dx},${z + dz}`, v);
        window.__f.apply();
      },
      apply() {
        const bytes = new Uint8Array(size * size);
        for (const [k, v] of open) {
          const [x, z] = k.split(',').map(Number);
          if (x >= 0 && z >= 0 && x < size && z < size) bytes[x + z * size] = v;
        }
        if (shell) for (let i = 0; i < bytes.length; i++) bytes[i] = Math.max(bytes[i], shell.bytes[i]);
        // The landing's clearing stays clear as the field has it.
        for (let z = 0; z < size; z++) for (let x = 0; x < size; x++) bytes[x + z * size] = Math.max(bytes[x + z * size], host.mist(x, z));
        realSetMist({ ...(shell ?? {}), size, bytes, version: ++version, mine: true });
      },
      look(x, z, zoom, level = 1) {
        lc.view.setCamera({ zoom, target: [x + 0.5, level, z + 0.5], yaw: 35, pitch: 35 });
      },
    };
    return host.finds.map((f) => ({ ...f }));
  });
  console.log(`finds: ${finds.map((f) => `${f.id}(${f.kind})`).join(' ')}`);
  const shot = async (name) => {
    // (The shell hands the view the field's mist again when a mark is added: ours laid back over it.)

    fs.mkdirSync(outDir, { recursive: true });
    const file = path.join(outDir, `${name}.png`);
    await page.screenshot({ path: file });
    console.log(`  ${path.relative(ROOT, file)}`);
  };
  const want = (k) => !only || only.has(k);
  const first = (kind, not) => finds.find((f) => f.kind === kind && f.id !== not);

  const wreck = first('wreck');
  if (want('wreck') && wreck) {
    await act((f) => {
      window.__lc.signals.hold('day');
      window.__f.look(f.x, f.z, 4.2, 0.6);
      window.__f.open(f.x, f.z, 9, 1);
    }, wreck);
    await play(1500);
    await shot('wreck-1-pencil');
    await act((f) => window.__f.open(f.x, f.z, 9, 2), wreck);
    await play(1200);
    await act((f) => (window.__f.boat.at = { x: f.x + 2, z: f.z + 2 }), wreck);
    await play(800);
    console.log('pills', await act(async () => {
      const { findBubbles } = await import('/src/life/lights/finds/finds.system.ts');
      return JSON.stringify({ bubbles: findBubbles(window.__lc.view.stage), dom: document.querySelectorAll('[data-ui=find-bubble]').length, kept: !!document.querySelector('.lc-finds') });
    }));
    await shot('wreck-2-colour-bubble');
    await act(async (f) => {
      const { tapBubble } = await import('/src/life/lights/finds/finds.system.ts');
      tapBubble(window.__lc.view.stage, f.id);
    }, wreck);
    await play(3200);
    await shot('wreck-3-rowing-out');
    await play(5500);
    await shot('wreck-4-crates-back');
    await play(2400);
    await shot('wreck-5-paid-picked-clean');
  }

  const ruin = finds.find((f) => f.kind === 'ruin' && f.id !== 'hut');
  if (want('ruin') && ruin) {
    // The old empire's blocks are the generator's; where a find has none, a few here, ruined.
    await act((f) => {
      const { W, G, D } = window.__f;
      const lc = window.__lc;
      const h = lc.terrain().height;
      const H = (x, z) => h[G.columnIndex(x, z)];
      const put = [];
      if (!f.cells?.length) W.withoutBuildGate(() => {
        for (const [dx, dz, kind] of [[0, 0, 'marble'], [1, 0, 'marble'], [0, 1, 'marble'], [3, -1, 'house'], [-2, 2, 'tower']]) {
          const x = f.x + dx, z = f.z + dz, y = H(x, z);
          if (!(y > 0)) continue;
          const cell = G.key(x, y, z);
          if (lc.edit({ type: 'placeBlock', cell, kind, color: 'auto', from: null })) put.push(cell);
        }
        for (const cell of put) lc.edit({ type: 'setRuin', cell, ruin: D.packRuin({ stage: 2, cause: 'blast' }) });
      });
      lc.signals.hold('day');
      window.__f.look(f.x, f.z, 3.6, 1);
      window.__f.open(f.x, f.z, 10, 1);
    }, ruin);
    await play(2500);
    await shot('ruin-1-pencil');
    await act((f) => window.__f.open(f.x, f.z, 10, 2), ruin);
    await play(1500);
    await shot('ruin-2-colour-mend-bubble');
    await act(async (f) => {
      const { tapBubble } = await import('/src/life/lights/finds/finds.system.ts');
      tapBubble(window.__lc.view.stage, f.id);
    }, ruin);
    await play(9000);
    await shot('ruin-3-mending');
  }

  const beacon = first('beacon');
  if (want('beacon') && beacon) {
    await act((f) => {
      window.__lc.signals.hold('day');
      window.__f.look(f.x, f.z, 3.4, 4.5);
      window.__f.open(f.x, f.z, 10, 2);
    }, beacon);
    await play(1500);
    await shot('beacon-1-dead-day');
    await act((f) => window.__f.forced.add(f.id), beacon);
    await play(800);
    await shot('beacon-2-spark');
    await play(900);
    await shot('beacon-3-growing');
    await play(700);
    await shot('beacon-4-flare-gulls-up');
    await play(2500);
    await shot('beacon-5-lit-day');
    await act(() => window.__lc.signals.hold('night'));
    await play(3000);
    await act((f) => window.__f.look(f.x, f.z, 2.4, 3.5), beacon);
    await play(1500);
    await shot('beacon-6-lit-night');
  }

  const shoal = first('shoal');
  if (want('shoal') && shoal) {
    await act((f) => {
      window.__lc.signals.hold('day');
      window.__f.look(f.x, f.z, 4.4, 0.6);
      window.__f.open(f.x, f.z, 7, 2);
    }, shoal);
    await play(2400);
    await shot('shoal-1');
  }
  const bottle = first('fragment');
  if (want('shoal') && bottle) {
    await act((f) => {
      window.__f.look(f.x, f.z, 5, 0.6);
      window.__f.open(f.x, f.z, 7, 2);
      window.__f.boat.at = { x: f.x + 3, z: f.z + 1 };
    }, bottle);
    await play(2000);
    await shot('bottle-1-with-pill');
    await act(() => (window.__f.boat.at = null));
  }

  const timber = first('timber');
  if (want('timber') && timber) {
    await act((f) => {
      window.__lc.signals.hold('day');
      window.__f.look(f.x, f.z, 4, 1);
      window.__f.open(f.x, f.z, 8, 2);
    }, timber);
    await play(1500);
    await shot('timber-1-stand');
  }

  if (want('ui')) {
    const w2 = finds.find((f) => f.kind === 'wreck' && f.id !== wreck?.id) ?? wreck;
    await act((f) => {
      window.__lc.signals.hold('day');
      window.__f.boat.at = null;
      window.__f.look(f.x, f.z, 3.4, 0.6);
      window.__f.open(f.x, f.z, 8, 1);
    }, w2);
    await play(1400);
    await shot('ui-1-found-tag');
    await act((f) => window.__lc.ui.lights.finds.open(f.id), w2);
    await play(300);
    await shot('ui-2-card');
    await act(() => {
      window.__lc.ui.lights.finds.close();
      window.__lc.view.setCamera({ zoom: 0.2 });
    });
    await play(2500);
    await shot('ui-3-map-pins');
  }

  const dbg = await act(() => ({ finds: (window.__lc.ui.lights.finds.debug()), empire: window.__lc.lights.finds() }));
  console.log(JSON.stringify(dbg));
  if (errors.length) {
    console.log(`errors:\n${errors.slice(0, 8).join('\n')}`);
    failed = true;
  }
} finally {
  await browser.close();
  await server.close();
}
process.exit(failed ? 1 : 0);
