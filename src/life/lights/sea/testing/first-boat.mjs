#!/usr/bin/env node
/* global process, console, window, document */
// One short look at the first boat's steps (Sea 16) in the BUILT game at 1440×900, against a preview already
// up (`npx vite build && npx vite preview --port 5326 --strictPort`). A scene and a list of things to do:
//
//   tools/turn.sh gpu node src/life/lights/sea/testing/first-boat.mjs --ready boat-pier \
//     --do 'wait:6000;shot:pier-asked;click:[data-ui="sea-repair"];wait:700;shot:pier-click'
//
// wait:<ms>  shot:<name>  click:<selector>  at:<x>,<y> (a click there)  eval:<js, its value printed>  said (prints
// what is on the screen).
// Output: .context/sea-16/<name>.png

import fs from 'node:fs';
import path from 'node:path';
import { launchBrowser } from '../../../../../tools/lib/browser.mjs';
import { parseArgs, ROOT } from '../../../../../tools/lib/vite.mjs';

const { flags } = parseArgs(process.argv.slice(2));
const outDir = path.resolve(ROOT, `.context/${flags.out ?? 'sea-16'}`);
fs.mkdirSync(outDir, { recursive: true });
const url = `http://localhost:${flags.port ?? 5326}/?empire=new&ready=${flags.ready ?? 'boat-pier'}${flags.seed ? `&seed=${flags.seed}` : ''}`;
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
  const t0 = Date.now();
  const at = () => ((Date.now() - t0) / 1000).toFixed(1);
  await page.goto(url, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__lc?.sea, null, { timeout: 120_000 });
  console.log(`${flags.ready}: up in ${at()} s`);
  const said = () =>
    page.evaluate(() => {
      const seen = (n) => !n.closest('[hidden]') && n.getBoundingClientRect().width > 1;
      const txt = (sel) => [...document.querySelectorAll(sel)].filter(seen).map((n) => `${n.dataset.ui ?? n.className}: ${n.textContent.trim()}`);
      const e = window.__lc.empire;
      return {
        note: txt('.lc-tutor-note'),
        goal: txt('[data-ui="goal-line"]').concat([...document.querySelectorAll('[data-ui="goal-line"] [data-guide], [data-guide]')].map((n) => `guide: ${n.dataset.guide}`)),
        sea: txt('.lc-sea-bubble'),
        told: txt('.lc-toast, [data-ui="toast"], .lc-tell'),
        ring: [...document.querySelectorAll('.lc-tutor-ring, .lc-tutor-point, .lc-tutor-ghost')].filter(seen).map((n) => n.getAttribute('class')),
        steps: e?.boatSteps?.().map((s) => `${s.step}:${s.done ? 'done' : (s.stop ?? 'now')}${s.short ? `(${s.short})` : ''}`).join(' '),
        gold: e?.gold,
      };
    });
  for (const raw of String(flags.do ?? 'wait:6000;shot:look').split(';')) {
    const i = raw.indexOf(':');
    const [what, arg] = i < 0 ? [raw.trim(), ''] : [raw.slice(0, i).trim(), raw.slice(i + 1)];
    if (what === 'wait') await page.waitForTimeout(Number(arg));
    else if (what === 'shot') {
      await page.screenshot({ path: path.join(outDir, `${arg}.png`) });
      console.log(`[${at()} s] ${arg}.png`, JSON.stringify(await said()));
    } else if (what === 'click') {
      const n = page.locator(arg).first();
      if (await n.isVisible().catch(() => false)) await n.click({ timeout: 4000 }).catch((e) => console.log(`click ${arg}: ${String(e).split('\n')[0]}`));
      else console.log(`[${at()} s] click ${arg}: not on the screen`);
    } else if (what === 'at') {
      const [x, y] = arg.split(',').map(Number);
      await page.mouse.click(x, y);
      console.log(`[${at()} s] at ${x},${y}`);
    } else if (what === 'eval') console.log(`[${at()} s] eval`, JSON.stringify(await page.evaluate(arg)));
    else if (what === 'said') console.log(`[${at()} s]`, JSON.stringify(await said()));
  }
  if (errors.length) {
    failed = true;
    console.log('errors:', errors.slice(0, 6).join('\n'));
  }
} finally {
  await browser.close();
}
process.exit(failed ? 1 : 0);
