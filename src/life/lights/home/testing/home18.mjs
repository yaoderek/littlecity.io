#!/usr/bin/env node
/* global process, console, window, document, setTimeout, clearTimeout */
// (Home 18) The middle game's scenes in the BUILT game, with pictures.
//
//   tools/turn.sh gpu node src/life/lights/home/testing/home18.mjs --dist .context/tmp/dist --out .context/home-18
//        --plan plan.json [--port 5418] [--phone]
//
// plan.json: [{ "scene": "works", "seed": 7, "name": "works", "wait": 5000, "cam": {"zoom": 5}, "do": [["click", x, y], ["shot", "a"], …] }]
//   do: ["click", x, y] ["move", x, y] ["key", "Escape"] ["wait", ms] ["tap", selector] ["eval", js] ["shot", name] ["cam", pose] ["look", x, y, zoom] ["until", js, ms]

import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { launchBrowser } from '../../../../../tools/lib/browser.mjs';
import { parseArgs, ROOT } from '../../../../../tools/lib/vite.mjs';

const { flags } = parseArgs(process.argv.slice(2));
const dist = path.resolve(ROOT, String(flags.dist ?? '.context/tmp/dist'));
const port = Number(flags.port ?? 5418);
const outDir = path.resolve(ROOT, String(flags.out ?? '.context/home-18'));
const plan = JSON.parse(fs.readFileSync(path.resolve(ROOT, String(flags.plan)), 'utf8'));
fs.mkdirSync(outDir, { recursive: true });

const server = spawn('npx', ['vite', 'preview', '--outDir', dist, '--port', String(port), '--strictPort', '--host', '127.0.0.1'], { cwd: ROOT, stdio: ['ignore', 'pipe', 'pipe'] });
await new Promise((resolve, reject) => {
  const t = setTimeout(() => reject(new Error('preview did not start')), 30000);
  server.stdout.on('data', (d) => {
    if (String(d).includes(String(port))) {
      clearTimeout(t);
      resolve();
    }
  });
  server.on('exit', (c) => reject(new Error(`preview exited ${c}`)));
});

const browser = await launchBrowser();
const phone = !!flags.phone;
const errors = [];
try {
  for (const s of plan) {
    const ctx = await browser.newContext(phone ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true } : { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
    await ctx.addInitScript(() => {
      try {
        window.localStorage.setItem('lc:welcomed', '1');
      } catch {
        // no storage
      }
    });
    const page = await ctx.newPage();
    page.on('pageerror', (e) => errors.push(`${s.scene}: ${String(e?.stack ?? e)}`));
    page.on('console', (m) => m.type() === 'error' && errors.push(`${s.scene}: ${m.text()}`));
    await page.goto(`http://127.0.0.1:${port}/?empire=new&ready=${s.scene}&seed=${s.seed ?? 7}${s.lang ? `&lang=${s.lang}` : ''}`, { waitUntil: 'load' });
    await page.waitForFunction(() => window.__lc?.view && !document.querySelector('.lc-loading'), null, { timeout: 45_000 }).catch(() => errors.push(`${s.scene}: not ready`));
    await page.waitForTimeout(s.wait ?? 5000);
    const cam = (pose) => page.evaluate((p) => window.__lc.view.setCamera(p), pose);
    if (s.cam) {
      await cam(s.cam);
      await page.waitForTimeout(1200);
    }
    const shot = async (name) => {
      const file = path.join(outDir, `${name}${phone ? '-phone' : ''}.png`);
      await page.screenshot({ path: file });
      console.log(`picture ${path.relative(ROOT, file)}`);
    };
    for (const [what, ...a] of s.do ?? [['shot', s.name ?? s.scene]]) {
      if (what === 'click') await page.mouse.click(a[0], a[1]);
      else if (what === 'touch') await page.touchscreen.tap(a[0], a[1]);
      else if (what === 'move') await page.mouse.move(a[0], a[1], { steps: 4 });
      // ["at", js, "move" | "click" | "right"]: at the canvas pixel [x, y] the page answers.
      else if (what === 'at') {
        const p = await page.evaluate(a[0]).catch((e) => (errors.push(`${s.scene}: at: ${e}`), null));
        if (p) await page.mouse.move(p[0], p[1], { steps: 4 });
        if (p && a[1] !== 'move') await page.mouse.click(p[0], p[1], { button: a[1] === 'right' ? 'right' : 'left' });
      } else if (what === 'key') await page.keyboard.press(a[0]);
      else if (what === 'wait') await page.waitForTimeout(a[0]);
      else if (what === 'tap') await page.locator(a[0]).first()[phone ? 'tap' : 'click']({ timeout: 1200 }).catch((e) => errors.push(`${s.scene}: tap ${a[0]}: ${String(e).slice(0, 200)}`));
      else if (what === 'eval') console.log(JSON.stringify(await page.evaluate(a[0]).catch((e) => `eval failed ${e}`)));
      else if (what === 'until') await page.waitForFunction(a[0], null, { timeout: a[1] ?? 60_000, polling: 100 }).catch(() => errors.push(`${s.scene}: never ${a[0]}`));
      else if (what === 'cam') await cam(a[0]);
      // The ground under a pixel comes to the middle, at a zoom.
      else if (what === 'look')
        await page.evaluate(([x, y, zoom]) => {
          const v = window.__lc.view, r = v.screenToRay(x, y), k = (0.6 - r.origin[1]) / r.dir[1];
          v.setCamera({ zoom, target: [r.origin[0] + r.dir[0] * k, 0.6, r.origin[2] + r.dir[2] * k] });
        }, a);
      else if (what === 'shot') await shot(a[0]);
    }
    await ctx.close();
  }
} finally {
  if (errors.length) console.log(`errors:\n${[...new Set(errors)].slice(0, 12).join('\n')}`);
  await browser.close();
  server.kill();
}
