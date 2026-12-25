#!/usr/bin/env node
// A ruin mended in the game itself, by a real click (Home 35): its scene, the click, pictures as it goes up, by day; then at night.
//   tools/turn.sh gpu node tools/ruin-mend.mjs observatory [--n 14]      → .context/ruins/mend-<kind>-*.png
import fs from 'node:fs';
import path from 'node:path';
import { launchBrowser, openPage } from './lib/browser.mjs';
import { parseArgs, ROOT, startServer } from './lib/vite.mjs';

const { flags, positional } = parseArgs(process.argv.slice(2));
const kind = positional[0] ?? 'observatory', out = path.join(ROOT, '.context/ruins'), n = Number(flags.n ?? 14);
fs.mkdirSync(out, { recursive: true });
const server = await startServer(), browser = await launchBrowser();
try {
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
  console.log('ms', at.join(' '), 'gold, blocks', had, await page.evaluate(() => [window.__lc.lights.gold, window.__lc.lights.blocks]));
  await page.waitForTimeout(2500);
  await shot('after');
  console.log('columns seen', before, await seen());
  const cam = await page.evaluate(() => window.__lc.view.getCamera());
  await page.evaluate((c) => window.__lc.view.setCamera({ ...c, zoom: 0.35 }), cam);
  await page.waitForTimeout(1500);
  await shot('far');
  await page.evaluate((c) => window.__lc.view.setCamera(c), cam);
  await hold('night');
  await page.waitForTimeout(1500);
  await shot('night');
  if (errors.length) console.error(errors.slice(0, 8).join('\n'));
} finally {
  await browser.close();
  await server.close();
}
