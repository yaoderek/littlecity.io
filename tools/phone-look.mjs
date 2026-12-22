// The game on a phone, as pictures (Look 04): touch only, a coarse pointer, 2x.
//
//   tools/turn.sh gpu node tools/phone-look.mjs <out dir> <job> [<job> …]
//
// A job is `name:WxH:query[:seconds[:script]]`; `script` is a name in SCRIPTS below, run once the page is ready (real
// taps and drags through the browser's touch input). Each picture is <out dir>/<name>.png; beside it, on the console,
// the words on the screen (the count the test holds to) and any page error. One server and one browser for them all, two
// pages at a time; `seconds` counts from the scene being ready, so ask for as few as the picture needs.
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { launchBrowser } from './lib/browser.mjs';
import { startServer } from './lib/vite.mjs';
import { finger, smallTaps, wordsOn } from './phone/finger.mjs';
import { SCRIPTS } from './phone/scripts.mjs';

const [out, ...jobs] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const server = await startServer();
const browser = await launchBrowser();
try {
  const one = async (job) => {
    const [name, size, query, wait = '2', script] = job.split(':');
    const [width, height] = size.split('x').map(Number);
    const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e?.stack ?? e)));
    try {
      await page.goto(`${server.url}/?${query}`);
      await page.waitForFunction(() => !!window.__lc?.sea, null, { timeout: 90000 });
      await page.waitForFunction(() => !document.querySelector('.lc-loading'), null, { timeout: 90000 });
      await page.waitForTimeout(Number(wait) * 1000);
      const shot = (s = '') => page.screenshot({ path: path.join(out, `${name}${s && '-'}${s}.png`) });
      if (script) await SCRIPTS[script]({ page, touch: await finger(page), shot, size: { width, height } });
      await shot();
      const w = await page.evaluate(wordsOn);
      const small = await page.evaluate(smallTaps);
      console.log(`${name}: ${w.count} words: ${w.lines.join(' | ')}${small.length ? `\n  UNDER 44 px: ${small.join(' · ')}` : ''}${errors.length ? `\n  ERRORS ${errors.slice(0, 3).join('\n  ')}` : ''}`);
    } catch (e) {
      console.log(`${name}: FAILED ${String(e).split('\n')[0]} ${errors.slice(0, 2).join(' / ')}`);
      await page.screenshot({ path: path.join(out, `${name}-failed.png`) }).catch(() => {});
    }
    await ctx.close();
  };
  const queue = [...jobs];
  await Promise.all([0, 1].map(async () => {
    for (let job = queue.shift(); job; job = queue.shift()) await one(job);
  }));
} finally {
  await browser.close();
  await server.close();
}
