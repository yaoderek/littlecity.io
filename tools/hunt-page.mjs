#!/usr/bin/env node
/* global performance, setTimeout, Event, requestAnimationFrame */
// The hunt on the page (Platform 37): opens prepared scenes in the built game, headless, and does anything in them. Serve
// the build first (`npx vite build`, `npx vite preview --port 5437 --strictPort`).
//   tools/turn.sh gpu node tools/hunt-page.mjs kraken storm … [--url http://127.0.0.1:5437] [--seed 1] [--seconds 6]
//        [--shots .context/hunt] [--with resize,hide,lose]
// For each: does it come up, does it still draw at the end, what the console says, does her gold stay a number.
import { mkdirSync } from 'node:fs';
import { launchBrowser, openPage } from './lib/browser.mjs';
import { parseArgs } from './lib/vite.mjs';

const { flags, positional } = parseArgs(process.argv.slice(2));
const url = String(flags.url ?? 'http://127.0.0.1:5437'), seconds = Number(flags.seconds ?? 6), also = String(flags.with ?? '').split(',').filter(Boolean);
if (flags.shots) mkdirSync(String(flags.shots), { recursive: true });
let seed = Number(flags.seed ?? 1) * 7919;
const r = () => ((seed = (seed * 48271) % 2147483647) / 2147483647);
const pick = (l) => l[Math.floor(r() * l.length)];
const KEYS = ['w', 'w', 'w', 'a', 'd', 's', 'e', 'e', ' ', 'l', 'v', 'm', 'h', 'r', 'c', 'f', 'q', 'x', 'g', 'b', 't', 'Escape', 'Tab', 'Enter', '1', '2', '3', 'Control+z', 'Control+Shift+z'];
const wait = (ms) => new Promise((go) => setTimeout(go, ms));
const browser = await launchBrowser();
for (const scene of positional) {
  const said = [], did = [];
  const at = performance.now();
  let page;
  try {
    const opened = await openPage(browser, 'about:blank', { width: 1280, height: 800 });
    page = opened.page;
    page.on('pageerror', (e) => said.push(`threw: ${String(e?.stack ?? e).split('\n').slice(0, 5).join(' | ')}`));
    page.on('console', (m) => m.type() === 'error' && said.push(`console: ${m.text().slice(0, 400)}`));
    await page.addInitScript(() => {
      window.__frames = 0;
      const step = () => { window.__frames++; requestAnimationFrame(step); };
      requestAnimationFrame(step);
    });
    await page.goto(`${url}/?empire=new&seed=7&ready=${scene}`, { waitUntil: 'load' });
    await page.waitForFunction(() => window.__lc?.lights && window.__lc.costs().length > 5, null, { timeout: 150000 });
    const up = performance.now() - at;
    await wait(1500);
    if (flags.shots) await page.screenshot({ path: `${flags.shots}/${scene}-0.jpg`, type: 'jpeg', quality: 60 });
    const end = performance.now() + seconds * 1000;
    while (performance.now() < end) {
      const what = r();
      if (what < 0.6) { const k = pick(KEYS); did.push(k); if (k.length === 1) { await page.keyboard.down(k); await wait(60 + r() * 400); await page.keyboard.up(k); } else await page.keyboard.press(k); }
      else { const x = 60 + r() * 1160, y = 60 + r() * 680; await page.mouse.move(x, y); if (r() < 0.6) { did.push(`click ${x | 0},${y | 0}`); await page.mouse.click(x, y, { button: r() < 0.15 ? 'right' : 'left' }); } }
      if (also.includes('resize') && r() < 0.1) { const width = 300 + Math.floor(r() * 1400), height = 300 + Math.floor(r() * 800); did.push(`resize ${width}x${height}`); await page.setViewportSize({ width, height }); }
      if (also.includes('hide') && r() < 0.1) { did.push('hide'); await page.evaluate(() => { for (const v of ['hidden', 'visible']) { Object.defineProperty(document, 'visibilityState', { value: v, configurable: true }); Object.defineProperty(document, 'hidden', { value: v === 'hidden', configurable: true }); document.dispatchEvent(new Event('visibilitychange')); } }); }
      await wait(40 + r() * 160);
      // (`--steps`: a small picture of every step, to find where a picture went wrong.)
      if (flags.steps && flags.shots) await page.screenshot({ path: `${flags.shots}/${scene}-s${String(did.length).padStart(3, '0')}.jpg`, type: 'jpeg', quality: 25 });
    }
    if (also.includes('lose')) {
      if (flags.shots) await page.screenshot({ path: `${flags.shots}/${scene}-before-lose.jpg`, type: 'jpeg', quality: 60 });
      did.push('lose');
      await page.evaluate(() => { const c = window.__lc.view.canvas, x = (c.getContext('webgl2')).getExtension('WEBGL_lose_context'); window.__x = x; x.loseContext(); });
      await wait(800);
      await page.evaluate(() => window.__x.restoreContext());
      await wait(3000);
    }
    // Is it still drawn? (`costs` holds the last 240 frames: put a mark in and see it go.)
    const live = await page.evaluate(async () => {
      const lc = window.__lc, was = JSON.stringify(lc.costs().slice(-3)), f = window.__frames;
      await new Promise((go) => setTimeout(go, 1200));
      return { same: JSON.stringify(lc.costs().slice(-3)) === was, frames: window.__frames - f, gold: lc.lights?.gold, blocks: lc.lights?.blocks };
    });
    if (live.same && live.frames > 5) said.push('STOPPED: the game draws no more');
    if (!(live.gold >= 0) || !Number.isFinite(live.blocks)) said.push(`NUMBERS: gold ${live.gold}, Blocks ${live.blocks}`);
    if (flags.shots) await page.screenshot({ path: `${flags.shots}/${scene}-1.jpg`, type: 'jpeg', quality: 60 });
    console.log(`${said.length ? 'BAD ' : 'ok  '} ${scene}: up in ${(up / 1000).toFixed(1)} s, ${live.frames} frames in 1.2 s, gold ${Math.round(live.gold)}${said.length || flags.tell ? `\n     did ${did.slice(flags.tell ? 0 : -14).join(', ')}` : ''}`);
  } catch (e) {
    said.push(`${/Timeout/.test(String(e)) ? 'SLOW, not judged' : 'NOT UP'}: ${String(e).split('\n')[0].slice(0, 300)}`);
    console.log(`BAD  ${scene}`);
  }
  for (const s of new Set(said)) console.log(`     ${s}`);
  await page?.context().close().catch(() => undefined);
}
await browser.close();
