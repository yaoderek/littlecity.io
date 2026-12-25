#!/usr/bin/env node
// All nine ruins side by side in the game itself, found and mended, by day and by night (Home 35).
//   tools/turn.sh gpu node tools/ruin-row.mjs      → .context/ruins/row-<scene>-<day|night>.png
import path from 'node:path';
import { launchBrowser, openPage } from './lib/browser.mjs';
import { ROOT, startServer } from './lib/vite.mjs';

const server = await startServer(), browser = await launchBrowser();
try {
  for (const scene of ['ruins', 'ruins-mended']) {
    const { page, errors } = await openPage(browser, `${server.url}/?empire=new&ready=${scene}`, { width: 1920, height: 1200 });
    await page.waitForFunction(() => window.__lc?.game?.shape && window.__lc.view && window.__lc.lights, null, { timeout: 120_000 });
    for (const time of ['day', 'night']) {
      await page.evaluate((t) => (window.__lc.signals.hold(t), window.__lc.signals.holdWeather?.('clear'), window.__lc.signals.settleWeather?.()), time);
      await page.waitForTimeout(time === 'day' ? 4000 : 1500);
      await page.screenshot({ path: path.join(ROOT, `.context/ruins/row-${scene}-${time}.png`) });
    }
    if (errors.length) console.error(scene, errors.slice(0, 6).join('\n'));
    await page.close();
  }
} finally {
  await browser.close();
  await server.close();
}
