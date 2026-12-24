#!/usr/bin/env node
/* global process, console, window, document, setTimeout */
// (Home 30) The build bar's Buildings, all to be reached and read: pictures at three screens, and each piece measured.
//
//   tools/turn.sh gpu node src/life/lights/home/testing/bar.mjs --dist .context/tmp/dist --out .context/home-30b [--scene one-way] [--lang de]

import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { launchBrowser } from '../../../../../tools/lib/browser.mjs';
import { parseArgs, ROOT } from '../../../../../tools/lib/vite.mjs';

const { flags } = parseArgs(process.argv.slice(2));
const port = Number(flags.port ?? 5419), out = path.resolve(ROOT, String(flags.out ?? '.context/home-30b'));
fs.mkdirSync(out, { recursive: true });
const server = spawn(path.join(ROOT, 'node_modules/.bin/vite'), ['preview', '--outDir', path.resolve(ROOT, String(flags.dist ?? '.context/tmp/dist')), '--port', String(port), '--strictPort', '--host', '127.0.0.1'], { cwd: ROOT, stdio: ['ignore', 'pipe', 'pipe'] });
process.on('exit', () => server.kill());
await new Promise((r) => server.stdout.on('data', (d) => String(d).includes(String(port)) && r()));
const browser = await launchBrowser();
const SIZES = [['1440', 1440, 900], ['1280', 1280, 720], ['phone', 390, 844], ['phone-side', 844, 390]];
try {
  await Promise.all(SIZES.filter(([n]) => !flags.only || String(flags.only).split(',').includes(n)).map(async ([name, width, height]) => {
    const phone = name.startsWith('phone');
    const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: phone ? 2 : 1, ...(phone ? { hasTouch: true, isMobile: true } : {}) });
    await ctx.addInitScript(() => window.localStorage.setItem('lc:welcomed', '1'));
    const page = await ctx.newPage(), errors = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    await page.goto(`http://127.0.0.1:${port}/?empire=new&seed=7&ready=${flags.scene ?? 'one-way'}${flags.lang ? `&lang=${flags.lang}` : ''}`);
    await page.waitForFunction(() => window.__lc?.view && !document.querySelector('.lc-loading'), null, { timeout: 90000 });
    await page.waitForTimeout(5000);
    const quick = { timeout: 8000 };
    const tab = page.locator('[role="tab"][data-drawer="buildings"]').first();
    await (phone ? tab.tap(quick) : tab.click(quick)).catch((e) => errors.push(String(e).slice(0, 1500)));
    await page.waitForTimeout(800);
    // The last two come with the first Brickworks and Market post: built here as a hand would, so the bar is at its fullest.
    for (const [id, brings] of flags.full ? [['brickworks', 'factory'], ['marketpost', 'greatmarket']] : []) {
      const has = () => page.locator(`.lc-tray .lc-item[data-item="${brings}"]`).count();
      const b = page.locator(`.lc-tray .lc-item[data-item="${id}"]`).first();
      await b.scrollIntoViewIfNeeded();
      await (phone ? b.tap() : b.click());
      for (const [fx, fy] of [[0.62, 0.45], [0.55, 0.35], [0.7, 0.5], [0.35, 0.62], [0.3, 0.3], [0.5, 0.28], [0.75, 0.35], [0.2, 0.55], [0.45, 0.42], [0.65, 0.6]]) {
        if (await has()) break;
        if (phone) await page.touchscreen.tap(width * fx, height * fy);
        else await page.mouse.click(width * fx, height * fy);
        await page.waitForTimeout(1500);
      }
      if (!(await has())) errors.push(`${brings} never came`);
    }
    await page.evaluate(() => document.querySelector('.lc-tray .lc-row').scrollTo({ left: 0 }));
    const read = () => page.evaluate(() => {
      const row = [...document.querySelectorAll('.lc-tray .lc-row')].find((r) => r.getBoundingClientRect().width > 1 && r.querySelector('.lc-item'));
      const b = row.getBoundingClientRect(), card = row.closest('.lc-tray-card').getBoundingClientRect();
      return {
        row: [b.left, b.width].map(Math.round), scroll: [row.scrollLeft, row.scrollWidth, row.clientWidth].map(Math.round), card: [card.left, card.right].map(Math.round), page: window.innerWidth,
        items: [...row.querySelectorAll('.lc-item')].map((n) => {
          const r = n.getBoundingClientRect(), l = n.querySelector('.lc-btn-label');
          return `${n.dataset.item} ${Math.round(r.width)}${r.left >= b.left - 1 && r.right <= b.right + 1 ? '' : ' OUT'}${l && l.scrollWidth > l.clientWidth + 1 ? ' CUT' : ''} "${l?.textContent ?? ''}"`;
        }),
      };
    });
    await page.screenshot({ path: path.join(out, `bar-${flags.label ?? ''}${name}${flags.lang ? `-${flags.lang}` : ''}.png`) });
    const first = await read();
    console.log(name, `row ${first.row} card ${first.card} of ${first.page}, scroll ${first.scroll}, ${first.items.length} pieces; out of sight or cut: ${first.items.filter((i) => / OUT| CUT/.test(i)).join(' | ') || 'none'}`);
    // As a hand reaches the rest: the wheel over the row, a finger drawn along it.
    const r = (await read()).row, y = await page.evaluate(() => { const n = [...document.querySelectorAll('.lc-tray .lc-item')].find((q) => q.getBoundingClientRect().width > 1).getBoundingClientRect(); return n.top + n.height / 2; });
    if (phone) {
      const cdp = await ctx.newCDPSession(page);
      await cdp.send('Input.synthesizeScrollGesture', { x: r[0] + r[1] * 0.8, y, xDistance: -900, yDistance: 0, gestureSourceType: 'touch', speed: 1600 });
    } else {
      await page.mouse.move(r[0] + r[1] / 2, y);
      await page.mouse.wheel(0, 900);
    }
    await page.waitForTimeout(700);
    await page.screenshot({ path: path.join(out, `bar-${flags.label ?? ''}${name}-end${flags.lang ? `-${flags.lang}` : ''}.png`) });
    // A finger has no hover: what a picked piece is, said by the bar.
    if (phone && flags.pick) {
      const b = page.locator(`.lc-tray .lc-item[data-item="${flags.pick}"]`).first();
      await b.scrollIntoViewIfNeeded().catch(() => {});
      await b.tap().catch((e) => errors.push(String(e).slice(0, 200)));
      await page.waitForTimeout(700);
      await page.screenshot({ path: path.join(out, `bar-${flags.label ?? ''}${name}-pick${flags.lang ? `-${flags.lang}` : ''}.png`) });
    }
    const end = await read();
    console.log(name, 'end', end.scroll, end.items.filter((i) => !i.includes('OUT')).join(' | '));
    if (errors.length) console.log(name, 'ERRORS', errors.join('\n'));
    await ctx.close();
  }));
} finally {
  await browser.close();
  server.kill();
  setTimeout(() => process.exit(0), 200);
}
