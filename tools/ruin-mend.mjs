#!/usr/bin/env node
// Ruins mended in the game itself, by a real click (Home 35): its scene, the click, pictures as it goes up, by day; then at night.
//   tools/turn.sh gpu node tools/ruin-mend.mjs observatory watermill … [--n 14]      → .context/ruins/mend-<kind>-*.png
import fs from 'node:fs';
import path from 'node:path';
import { launchBrowser, openPage } from './lib/browser.mjs';
import { parseArgs, ROOT, startServer } from './lib/vite.mjs';

const { flags, positional } = parseArgs(process.argv.slice(2));
const kinds = positional.length ? positional : ['observatory'], out = path.join(ROOT, '.context/ruins'), n = Number(flags.n ?? 14);
fs.mkdirSync(out, { recursive: true });
const server = await startServer(), browser = await launchBrowser();
try {
  for (const kind of kinds) {
  const { page, errors } = await openPage(browser, `${server.url}/?empire=new&ready=ruin-${kind}`, { width: 1440, height: 900 });
  await page.waitForFunction(() => window.__lc?.game?.shape && window.__lc.view && window.__lc.lights, null, { timeout: 120_000 });
  const hold = (time) => page.evaluate((t) => (window.__lc.signals.hold(t), window.__lc.signals.holdWeather?.('clear'), window.__lc.signals.settleWeather?.()), time);
  await hold('day');
  await page.waitForTimeout(3500);
  const shot = (name) => page.screenshot({ path: path.join(out, `mend-${kind}-${name}.png`) });
  await shot('before');
  const [x, y] = await page.evaluate(() => {
    const v = window.__lc.view, t = v.getCamera().target;
    return v.worldToScreen([t[0], (t[1] ?? 0) + 1.5, t[2]]);
  });
  const seen = () => page.evaluate(() => { let n = 0; for (const b of window.__lc.field?.bytes ?? []) n += b > 0 ? 1 : 0; return n; });
  const before = await seen();
  const had = await page.evaluate(() => [window.__lc.lights.gold, window.__lc.lights.blocks]);
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.up();
  const t0 = Date.now(), at = [];
  for (let i = 0; i < n; i++) {
    at.push(Date.now() - t0);
    await shot(String(i).padStart(2, '0'));
  }
  console.log(kind, 'ms', at.join(' '), 'gold, blocks', had, await page.evaluate(() => [window.__lc.lights.gold, window.__lc.lights.blocks]));
  await page.waitForTimeout(2500);
  await shot('after');
  console.log('columns seen', before, await seen(), 'gold a second, Blocks a minute', await page.evaluate(() => [window.__lc.lights.rate, window.__lc.lights.blocksAMinute]));
  if (kind === 'sundial') {
    // Mended, a click on it turns the day.
    const phase = () => page.evaluate(() => window.__lc.signals.time.phase);
    await page.evaluate(() => window.__lc.signals.hold('run'));
    const was = await phase();
    await page.mouse.click(x, y);
    await page.waitForTimeout(3500);
    console.log('the day, before its click and after', was, await phase());
    await hold('day');
  }
  const cam = await page.evaluate(() => window.__lc.view.getCamera());
  await page.evaluate((c) => window.__lc.view.setCamera({ ...c, zoom: 0.35 }), cam);
  await page.waitForTimeout(1500);
  await shot('far');
  await page.evaluate((c) => window.__lc.view.setCamera(c), cam);
  await hold('night');
  await page.waitForTimeout(1500);
  await shot('night');
  if (errors.length) console.error(kind, errors.slice(0, 8).join('\n'));
  await page.close();
  }
} finally {
  await browser.close();
  await server.close();
}
