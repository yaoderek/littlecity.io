#!/usr/bin/env node
/* global process, console, window, document, getComputedStyle, setTimeout, clearTimeout */
// Platform 13 by eye: the clickable tag, the hand, the passing line, in the BUILT game at 1440 × 900, into
// .context/platform-13/.
//
//   npm run -s build
//   tools/turn.sh gpu node src/life/lights/tag/testing/shots.mjs [--only quay,launch,storyteller,tide,gun,red-fort]
//
// It serves dist/ itself on port 5359 (vite preview) and stops it at the end. What each run reads is printed.

import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { launchBrowser } from '../../../../../tools/lib/browser.mjs';
import { parseArgs, ROOT } from '../../../../../tools/lib/vite.mjs';

const { flags } = parseArgs(process.argv.slice(2));
const only = flags.only ? String(flags.only).split(',') : null;
const outDir = path.resolve(ROOT, String(flags.out ?? '.context/platform-13'));
fs.mkdirSync(outDir, { recursive: true });
const PORT = Number(flags.port ?? 5359);
const shot = async (page, name) => {
  const file = path.join(outDir, `${name}.png`);
  await page.screenshot({ path: file });
  console.log('   picture', path.relative(ROOT, file));
};

/** The tags showing now: their ui, how, words and box. */
const tags = (page) =>
  page.evaluate(() =>
    [...document.querySelectorAll('.lc-act-tag')]
      .filter((b) => !b.hidden && b.getBoundingClientRect().width > 0)
      .map((b) => {
        const r = b.getBoundingClientRect();
        return { ui: b.dataset.ui, how: b.dataset.how, lacking: b.classList.contains('lc-sea-lacking'), words: b.querySelector('b')?.textContent ?? '', mark: !!b.querySelector('.lc-act-how'), x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) };
      }),
  );

/** The hand over the canvas: a grid of points, each read after the pointer moves there. */
async function hands(page, step = 24, box = [20, 60, 1420, 860]) {
  const out = [];
  for (let y = box[1]; y < box[3]; y += step)
    for (let x = box[0]; x < box[2]; x += step) {
      await page.mouse.move(x, y);
      const c = await page.evaluate(() => document.querySelector('canvas')?.style.cursor ?? '');
      if (c === 'pointer') out.push([x, y]);
    }
  return out;
}

/** Marks the points read as a hand (small rings) for the picture, then takes them away. */
const ring = (page, pts) =>
  page.evaluate((pts) => {
    const d = document.createElement('div');
    d.id = 'p13-rings';
    d.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:99999';
    for (const [x, y] of pts) {
      const s = document.createElement('div');
      s.style.cssText = `position:absolute;left:${x - 4}px;top:${y - 4}px;width:8px;height:8px;border-radius:50%;border:2px solid #d33`;
      d.appendChild(s);
    }
    document.body.appendChild(d);
  }, pts);
const unring = (page) => page.evaluate(() => document.getElementById('p13-rings')?.remove());

/** For `secs`: the said pills (`.lc-sea-pop`) and the passing lines seen, sampled every 250 ms. */
async function watch(page, secs, fire) {
  const pops = new Set();
  const passed = new Map();
  for (let k = 0; k < secs * 4; k++) {
    if (fire && k % 8 === 0) await page.mouse.click(fire[0], fire[1]);
    const r = await page.evaluate(() => ({
      pops: [...document.querySelectorAll('.lc-sea-pop')].map((e) => `${e.dataset.ui}:${e.textContent}`),
      pass: [...document.querySelectorAll('[data-ui="pass"]')].map((e) => e.textContent),
    }));
    r.pops.forEach((p) => pops.add(p));
    for (const p of r.pass) passed.set(p, (passed.get(p) ?? 0) + 1);
    await page.waitForTimeout(250);
  }
  return { pops: [...pops], passed: Object.fromEntries(passed) };
}

const RUNS = {
  async quay(page) {
    await page.waitForTimeout(4000);
    const ts = await tags(page);
    console.log('   tags', JSON.stringify(ts));
    const t = ts.find((x) => x.words && !x.lacking) ?? ts[0];
    if (!t) return console.log('   no tag');
    await page.mouse.move(t.x, t.y);
    await page.waitForTimeout(400);
    console.log('   hovered', JSON.stringify(await page.evaluate(([x, y]) => {
      const b = document.elementFromPoint(x, y)?.closest('.lc-act-tag');
      const s = b ? getComputedStyle(b) : null;
      return s && { ui: b.dataset.ui, top: s.top, shadow: s.boxShadow, cursor: s.cursor };
    }, [t.x, t.y])));
    await shot(page, 'pier-tags');
  },
  async launch(page) {
    await page.waitForTimeout(4000);
    const ts = await tags(page);
    console.log('   tags', JSON.stringify(ts));
    const t = ts.find((x) => x.words && !x.lacking) ?? ts[0];
    if (t) {
      await page.mouse.move(t.x, t.y);
      await page.waitForTimeout(400);
      console.log('   hovered', JSON.stringify(await page.evaluate(([x, y]) => {
        const b = document.elementFromPoint(x, y)?.closest('.lc-act-tag');
        const s = b ? getComputedStyle(b) : null;
        return s && { ui: b.dataset.ui, top: s.top, shadow: s.boxShadow, cursor: s.cursor };
      }, [t.x, t.y])));
    }
    await shot(page, 'launch-tags');
    // At the helm: the ringed word wears E.
    await page.evaluate(() => void window.__lc.sea.takeHelm());
    await page.waitForTimeout(2500);
    console.log('   at the helm', JSON.stringify(await tags(page)));
  },
  async storyteller(page) {
    await page.waitForTimeout(Number(flags.wait ?? 4000));
    console.log('   he', JSON.stringify(await page.evaluate(() => window.__lc.storyteller?.debug?.() ?? null)));
    const pts = [...(await hands(page)), ...(await hands(page, 8, [760, 300, 1000, 460]))];
    console.log('   hand at', pts.length, 'points', JSON.stringify(pts.slice(0, 40)));
    await ring(page, pts);
    await shot(page, 'hand-storyteller');
    await unring(page);
  },
  async tide(page) {
    await page.waitForTimeout(4000);
    const pts = await hands(page);
    console.log('   hand at', pts.length, 'points', JSON.stringify(pts.slice(0, 40)));
    await ring(page, pts);
    await shot(page, 'hand-tide');
    await unring(page);
  },
  async gun(page) {
    await page.evaluate(() => void window.__lc.sea.takeHelm());
    await page.waitForTimeout(2500);
    // The circle on the hulk (off her starboard beam, bottom right): "Fire", E.
    // The look turned to the hulk off her starboard beam (a drag, a step at a time) until the circle rings it.
    const hulk = [720, 448];
    for (let k = 0; k < 10; k++) {
      await page.mouse.move(720, 500);
      await page.mouse.down();
      for (let j = 1; j <= 8; j++) {
        await page.mouse.move(720 + 10 * j, 500);
        await page.waitForTimeout(16);
      }
      await page.mouse.up();
      await page.waitForTimeout(600);
      const ts = await tags(page);
      if (ts.some((x) => x.ui === 'sea-act')) {
        console.log('   ringed after', (k + 1) * 80, 'px', JSON.stringify(ts));
        break;
      }
    }
    await page.keyboard.press('KeyE');
    await page.waitForTimeout(500);
    const ts = await tags(page);
    console.log('   fired, loading', JSON.stringify(ts));
    await shot(page, 'helm-lacking');
    await page.keyboard.press('KeyE');
    await page.waitForTimeout(350);
    await shot(page, 'passing');
    console.log('   E while loading', JSON.stringify(await watch(page, 1, null)));
    await page.keyboard.down('KeyW');
    const w = await watch(page, 30, hulk);
    await page.keyboard.up('KeyW');
    console.log('   30 s sailing and firing', JSON.stringify(w));
  },
  async beacon(page) {
    await page.waitForTimeout(2500);
    // Too poor to relight it (the act then lacks it).
    console.log('   gold', JSON.stringify(await page.evaluate(() => {
      // (The rules' own way to spend: blocks bought, one at a time, until the relight's 400 is out of reach.)
      const e = window.__lc.lights;
      const before = e.gold;
      for (let k = 0; k < 400 && e.gold >= 400; k++) e.buyBlocks(1);
      return { before, after: e.gold };
    })));
    await page.evaluate(() => void window.__lc.sea.takeHelm());
    await page.waitForTimeout(3000);
    const ts = await tags(page);
    console.log('   at the helm', JSON.stringify(ts));
    await shot(page, 'helm-lacking');
    await page.keyboard.press('KeyE');
    await page.waitForTimeout(350);
    await shot(page, 'passing');
    console.log('   after E', JSON.stringify(await watch(page, 1, null)));
  },
  async 'squads-fort'(page) {
    await page.evaluate(() => void window.__lc.sea.takeHelm());
    await page.waitForTimeout(3000);
    console.log('   at the helm', JSON.stringify(await tags(page)));
    console.log('   she lies', JSON.stringify(await page.evaluate(() => {
      const b = window.__lc.sea.voyage.boat;
      return { x: +b.x.toFixed(2), z: +b.z.toFixed(2), heading: +b.heading.toFixed(1) };
    })));
    await shot(page, 'helm-e');
  },
  async 'red-fort'(page) {
    await page.evaluate(() => void window.__lc.sea.takeHelm());
    await page.waitForTimeout(2500);
    // Away past the beacon's reach and back where she was: the guarded words come again, at the helm.
    const at = await page.evaluate(() => {
      const b = window.__lc.sea.voyage.boat;
      const was = { x: b.x, z: b.z, heading: b.heading };
      Object.assign(b, { x: b.x + 90, speed: 0 });
      return was;
    });
    await page.waitForTimeout(1500);
    const beach = flags.beach ? String(flags.beach).split(',').map(Number) : null;
    await page.evaluate(([at, beach]) => {
      const b = window.__lc.sea.voyage.boat;
      Object.assign(b, beach ? { x: beach[0], z: beach[1], heading: beach[2], speed: 0 } : { ...at, speed: 0 });
    }, [at, beach]);
    await page.waitForTimeout(2500);
    const ts = await tags(page);
    console.log('   at the helm', JSON.stringify(ts));
    const w0 = await watch(page, 3, null);
    console.log('   first 3 s', JSON.stringify(w0));
    const word = ts.find((x) => x.ui === 'sea-act');
    if (word?.lacking) {
      await shot(page, 'helm-lacking');
      await page.keyboard.press('KeyE');
      await page.waitForTimeout(500);
      await shot(page, 'passing');
      console.log('   after E', JSON.stringify(await watch(page, 1, null)));
    } else console.log('   the ringed word is not lacking here');
    await page.keyboard.down('KeyW');
    const w = await watch(page, 30, [720, 430]);
    await page.keyboard.up('KeyW');
    console.log('   30 s sailing and firing', JSON.stringify(w));
  },
};

const server = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort'], { cwd: ROOT, stdio: ['ignore', 'pipe', 'pipe'] });
await new Promise((resolve, reject) => {
  const timer = setTimeout(() => reject(new Error('preview did not start')), 30_000);
  server.stdout.on('data', (d) => {
    if (String(d).includes(String(PORT))) {
      clearTimeout(timer);
      resolve(null);
    }
  });
  server.on('exit', (c) => reject(new Error(`preview exited ${c}`)));
});
const browser = await launchBrowser();
let failed = false;
try {
  for (const [id, run] of Object.entries(RUNS)) {
    if (only && !only.includes(id)) continue;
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
    await page.goto(`http://localhost:${PORT}/?empire=new&ready=${id}&seed=${Number(flags.seed ?? 7)}`, { waitUntil: 'load' });
    await page.waitForFunction(() => window.__lc?.sea, null, { timeout: 120_000 });
    console.log(id);
    await run(page);
    if (errors.length) {
      failed = true;
      console.error(`page errors in ${id}:\n` + [...new Set(errors)].slice(0, 6).join('\n'));
    }
    await ctx.close();
  }
} catch (e) {
  failed = true;
  console.error(e);
} finally {
  await browser.close();
  server.kill('SIGTERM');
}
process.exit(failed ? 1 : 0);
