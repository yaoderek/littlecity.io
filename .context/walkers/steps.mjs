#!/usr/bin/env node
/* global process, console, window, document */
// Walkers over steps in Empire (?empire=new&seed=N): finds a one-level step and a step of three or more
// near the landing's fire, sends a settler (and a carrier with a crate) over each on a straight line,
// and lays the frames out as timed strips, by day and at night. With --before, one walker is also sent
// the old way (the raw straight line, no hop, no clamp) to see the fault.
//
//   tools/turn.sh gpu node .context/walkers/steps.mjs [--seed 7] [--before] [--name steps]

import fs from 'node:fs';
import path from 'node:path';
import { launchBrowser } from '../../tools/lib/browser.mjs';
import { parseArgs, ROOT, startServer } from '../../tools/lib/vite.mjs';

const { flags } = parseArgs(process.argv.slice(2));
const seed = Number(flags.seed ?? 7);
const name = flags.name ?? 'steps';
const outDir = path.resolve(ROOT, '.context/walkers');
const FRAME = 1000 / 60;
const started = Date.now();

const server = await startServer();
const browser = await launchBrowser();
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
  await page.addStyleTag({ content: 'body > *:not(#town) { display: none !important; }' });
  await page.clock.pauseAt((await page.evaluate(() => Date.now())) + 500);
  const play = async (ms) => {
    for (let i = 0; i < Math.max(1, Math.round(ms / FRAME)); i++) await page.clock.runFor(FRAME);
  };
  await play(300);

  const faces = await page.evaluate(async ([seed]) => {
    const lc = window.__lc;
    const [{ useEmpire, setLanding }, { fakeEmpire }, { generateEmpireWorld }, grid] = await Promise.all([
      import('/src/life/lights/empire.ts'),
      import('/src/life/lights/testing/fake.ts'),
      import('/src/world/big/empire-world.ts'),
      import('/src/core/grid.ts'),
    ]);
    const plan = generateEmpireWorld(seed).plan;
    setLanding(lc.view.stage, plan.landing);
    useEmpire(lc.view.stage, fakeEmpire({ blocks: 8, people: 4, chapter: 1, happiness: 50 }));
    const H = (x, z) => (grid.inColumnBounds(x, z) ? lc.terrain().height[grid.columnIndex(x, z)] : 0);
    const free = (x, z) => H(x, z) > 0 && !lc.shape().kinds.has(grid.key(x, H(x, z), z));
    const f = plan.landing.fire;
    const find = (ok) => {
      for (let r = 2; r <= 90; r++) for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dz)) !== r) continue;
        const x = f.x + dx, z = f.z + dz;
        for (const [sx, sz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const lo = H(x, z), hi = H(x + sx, z + sz);
          // A run-up of two cells below and two above, the same heights, nothing built on them.
          if (!ok(hi - lo) || H(x - sx, z - sz) !== lo || H(x + 2 * sx, z + 2 * sz) !== hi) continue;
          if (![[x, z], [x - sx, z - sz], [x + sx, z + sz], [x + 2 * sx, z + 2 * sz]].every(([a, b]) => free(a, b))) continue;
          // Nothing higher either side of the way (a clear picture).
          return { x, z, sx, sz, lo, hi };
        }
      }
      return null;
    };
    // A face of three levels in the lit ground by the fire (the mist hides the world's own): a 3 × 3 patch
    // of flat ground raised three times (the 'land' edit), with flat ground in front to come at it from.
    let ladder = null;
    for (let r = 3; r <= 30 && !ladder; r++) for (let dz = -r; dz <= r && !ladder; dz++) for (let dx = -r; dx <= r && !ladder; dx++) {
      if (Math.max(Math.abs(dx), Math.abs(dz)) !== r) continue;
      const x0 = f.x + dx, z0 = f.z + dz, y = H(x0, z0);
      if (!(y > 0)) continue;
      let ok = true;
      for (let z = z0 - 1; z <= z0 + 6 && ok; z++) for (let x = x0 - 1; x <= x0 + 3 && ok; x++) ok = H(x, z) === y && free(x, z) && Math.hypot(x - f.x, z - f.z) > 2.5;
      if (!ok) continue;
      const up = [];
      for (let z = z0 + 3; z <= z0 + 5; z++) for (let x = x0; x <= x0 + 2; x++) up.push(grid.columnIndex(x, z));
      for (let k = 0; k < 3; k++) if (!lc.edit({ type: 'land', up, down: [] })) ok = false;
      if (ok && lc.terrain().height[grid.columnIndex(x0 + 1, z0 + 3)] === y + 3) ladder = { x: x0 + 1, z: z0 + 2, sx: 0, sz: 1, lo: y, hi: y + 3 };
    }
    return { hop: find((d) => d === 1), ladder, fire: f };
  }, [seed]);
  console.log('faces', JSON.stringify(faces));
  await play(1500);

  const frames = [];
  const shoot = async (label) => {
    const buf = await page.screenshot({ clip: { x: 720 - 190, y: 450 - 170, width: 380, height: 300 } });
    frames.push({ label, data: buf.toString('base64') });
  };

  /** Sends walkers across a face and takes a frame every `every` ms while near it. */
  const cross = async (face, part, { load = false, before = false, every = 66, label }) => {
    await page.evaluate(async ([face, part, load, before]) => {
      const lc = window.__lc;
      const [{ Walker }, { straight }, footing] = await Promise.all([import('/src/life/lights/walker.ts'), import('/src/life/lights/paths.ts'), import('/src/life/people/footing.ts')]);
      for (const w of window.__walkers ?? []) w.release();
      lc.signals.hold(part);
      const shape = lc.shape();
      const { x, z, sx, sz } = face;
      const a = { x: x + 0.5 - sx * 1.2 + sz * 0.1, z: z + 0.5 - sz * 1.2 + sx * 0.1 };
      const b = { x: x + 0.5 + sx * 2.1 + sz * 0.1, z: z + 0.5 + sz * 2.1 + sx * 0.1 };
      const w = new Walker(lc.view.stage, 11, load ? 2 : 1);
      if (load) w.load = 'crate';
      w.at({ ...a, y: face.lo * 0.8 }, Math.atan2(sx, sz));
      const line = straight(shape, a, b);
      if (before) {
        // The old way: the raw line, nothing clamped.
        footing.setGround(lc.view.stage, null);
        w.walk(line);
      } else {
        footing.setGround(lc.view.stage, lc.terrain().height);
        w.walk(line);
      }
      window.__walkers = [w];
      window.__face = face;
      const mid = { x: x + 0.5 + sx * 0.5, z: z + 0.5 + sz * 0.5 };
      // Looking along the face from the side a little, close in.
      // From the low side (the camera sits toward (sin yaw, cos yaw) from its target), a little along the face.
      const lowX = face.lo < face.hi ? -sx : sx, lowZ = face.lo < face.hi ? -sz : sz;
      const yaw = (Math.atan2(lowX, lowZ) * 180) / Math.PI + 35;
      lc.view.setCamera({ zoom: 11, yaw, target: [mid.x, (face.lo + face.hi) / 2, mid.z] });
      if (!window.__ticking) {
        window.__ticking = true;
        const tick = () => {
          for (const w of window.__walkers) w.update(1 / 60);
          window.requestAnimationFrame(tick);
        };
        window.requestAnimationFrame(tick);
      }
    }, [face, part, load, before]);
    await play(250);
    const total = await page.evaluate(() => window.__walkers[0].left / window.__walkers[0].pace);
    let t = 0, shots = 0;
    while (t < total * 1000 + 800 && shots < 14) {
      const near = await page.evaluate(() => {
        const w = window.__walkers[0], f = window.__face;
        const d = f.sx !== 0 ? w.x - (f.x + (f.sx > 0 ? 1 : 0)) : w.z - (f.z + (f.sz > 0 ? 1 : 0));
        return { d: d * (f.sx || f.sz), y: w.y, arrived: w.arrived };
      });
      if (near.d > -0.55 && near.d < 0.45) {
        await shoot(`${label} ${Math.round(t)} ms`);
        shots++;
        await play(every);
        t += every;
      } else {
        await play(50);
        t += 50;
      }
      if (near.arrived) break;
    }
  };

  if (faces.hop) {
    if (flags.before) await cross(faces.hop, 'day', { before: true, label: 'before, one level' });
    await cross(faces.hop, 'day', { label: 'hop, day' });
    await cross(faces.hop, 'night', { load: true, label: 'hop with a crate, night' });
  }
  if (faces.ladder) {
    if (flags.before) await cross(faces.ladder, 'day', { before: true, label: 'before, three levels', every: 120 });
    await cross(faces.ladder, 'day', { every: 180, label: 'ladder, day' });
    await cross({ ...faces.ladder, x: faces.ladder.x + faces.ladder.sx, z: faces.ladder.z + faces.ladder.sz, sx: -faces.ladder.sx, sz: -faces.ladder.sz, lo: faces.ladder.hi, hi: faces.ladder.lo }, 'night', { every: 180, load: true, label: 'down the ladder with a crate, night' });
  }

  // The strip.
  const cols = 7;
  const sheet = await ctx.newPage();
  const rows = Math.ceil(frames.length / cols);
  await sheet.setViewportSize({ width: cols * 386 + 6, height: rows * 322 + 6 });
  await sheet.setContent(
    `<body style="margin:0;background:#222;font:12px sans-serif;color:#eee;display:grid;grid-template-columns:repeat(${cols},380px);gap:6px;padding:6px">` +
      frames.map((f) => `<div><img src="data:image/png;base64,${f.data}" width=380 height=300><div>${f.label}</div></div>`).join('') +
      '</body>',
  );
  fs.mkdirSync(outDir, { recursive: true });
  const file = path.join(outDir, `${name}.png`);
  await sheet.screenshot({ path: file, fullPage: true });
  console.log(`${frames.length} frames: ${path.relative(ROOT, file)} (${((Date.now() - started) / 1000).toFixed(0)} s)`);
  if (errors.length) console.log('page errors:\n' + errors.slice(0, 8).join('\n'));
} finally {
  await browser.close();
  await server.close();
}
