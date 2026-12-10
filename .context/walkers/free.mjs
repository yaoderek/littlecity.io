#!/usr/bin/env node
/* global process, console, window */
// Free build, a hilly town (scenario people-town): the residents run for a while; every few frames every
// person's place is checked against the footing (src/life/people/footing.ts) in the page, and the first
// one seen hopping a step is followed for a timed strip.
//
//   tools/turn.sh gpu node .context/walkers/free.mjs [--scenario people-town] [--seconds 90]

import fs from 'node:fs';
import path from 'node:path';
import { launchBrowser } from '../../tools/lib/browser.mjs';
import { parseArgs, ROOT, startServer } from '../../tools/lib/vite.mjs';

const { flags } = parseArgs(process.argv.slice(2));
const scenario = flags.scenario ?? 'people-town';
const seconds = Number(flags.seconds ?? 90);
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
  await page.clock.install({ time: 0 });
  await page.goto(`${server.url}/?scenario=${scenario}`, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__lc !== undefined, null, { timeout: 120_000 });
  await page.addStyleTag({ content: 'body > *:not(#town) { display: none !important; }' });
  await page.clock.pauseAt((await page.evaluate(() => Date.now())) + 500);
  await page.evaluate(async () => {
    window.__footing = await import('/src/life/people/footing.ts');
    window.__lc.signals.hold('day');
    window.__check = () => {
      const crowd = window.__lc.people();
      const h = window.__lc.terrain().height, f = window.__footing, out = { x: 0, y: 0, z: 0 };
      const r = { bad: [], acts: {}, people: 0, hopper: null };
      for (const p of crowd?.people ?? []) {
        if (!p.visible || p.mode === 'thrown') continue;
        r.people++;
        if (f.footing(h, p.x, p.y, p.z, out)) r.bad.push(`${p.id} ${p.mode} (${p.x.toFixed(2)},${p.y.toFixed(2)},${p.z.toFixed(2)})`);
        const act = p.mode === 'walk' ? p.walk?.[p.at]?.act : undefined;
        if (act) {
          r.acts[act] = (r.acts[act] ?? 0) + 1;
          r.hopper ??= { x: p.x, y: p.y, z: p.z, act, id: p.id };
        }
      }
      return r;
    };
  });
  const bad = new Set();
  const acts = {};
  const frames = [];
  let follow = null, shots = 0, seen = 0;
  for (let t = 0; t < seconds * 1000; ) {
    const step = follow ? 66 : 200;
    await page.clock.runFor(step);
    t += step;
    const r = await page.evaluate(() => window.__check());
    seen = Math.max(seen, r.people);
    for (const b of r.bad) bad.add(b);
    for (const [k, v] of Object.entries(r.acts)) acts[k] = (acts[k] ?? 0) + v;
    if (!follow && r.hopper && frames.length === 0) {
      follow = r.hopper;
      await page.evaluate((h) => window.__lc.view.setCamera({ zoom: 9, target: [h.x, h.y / 0.8 + 0.3, h.z] }), follow);
      // Back a little: the strip starts just before the step.
    }
    if (follow && shots < 14) {
      const buf = await page.screenshot({ clip: { x: 720 - 190, y: 450 - 170, width: 380, height: 300 } });
      frames.push(buf.toString('base64'));
      shots++;
      if (shots >= 14) follow = null;
    }
  }
  console.log(`people seen ${seen}; over steps (person-frames): ${JSON.stringify(acts)}; footing broken: ${bad.size}`);
  for (const b of [...bad].slice(0, 10)) console.log('  ' + b);
  if (frames.length) {
    const sheet = await ctx.newPage();
    const cols = 7, rows = Math.ceil(frames.length / cols);
    await sheet.setViewportSize({ width: cols * 386 + 6, height: rows * 306 + 6 });
    await sheet.setContent(`<body style="margin:0;background:#222;display:grid;grid-template-columns:repeat(${cols},380px);gap:6px;padding:6px">` + frames.map((d) => `<img src="data:image/png;base64,${d}" width=380 height=300>`).join('') + '</body>');
    const file = path.join(ROOT, '.context/walkers', `free-${scenario}.png`);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    await sheet.screenshot({ path: file, fullPage: true });
    console.log(`strip: ${path.relative(ROOT, file)}`);
  }
  console.log(`${((Date.now() - started) / 1000).toFixed(0)} s`);
  if (errors.length) console.log('page errors:\n' + errors.slice(0, 8).join('\n'));
} finally {
  await browser.close();
  await server.close();
}
