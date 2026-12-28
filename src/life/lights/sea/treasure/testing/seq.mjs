#!/usr/bin/env node
/* global process, console, window */
// Prepared scenes played by steps, a picture where asked (Sea 42), all in one browser, headless:
//
//   tools/turn.sh gpu node src/life/lights/sea/treasure/testing/seq.mjs treasure-x wait:1500 shot:x-1 key:KeyE wait:900 shot:x-2 + treasure-route goal:180,far …
//
//   wait:ms   shot:name[,x,y,w,h]   key:Code   down:Code   up:Code   mouse:x,y   click:x,y   wheel:n   eval:js   every:ms,n,name (n pictures ms apart)
//   size:WxH before a scene's name sets the window (under 900 wide: a phone). `+` starts the next scene. Pictures: .context/sea-42/<name>.png
import fs from 'node:fs';
import path from 'node:path';
import { launchBrowser } from '../../../../../../tools/lib/browser.mjs';
import { ROOT, startServer } from '../../../../../../tools/lib/vite.mjs';

const out = path.resolve(ROOT, '.context/sea-42');
fs.mkdirSync(out, { recursive: true });

const scenes = [[]];
for (const a of process.argv.slice(2)) if (a === '+') scenes.push([]);
else scenes[scenes.length - 1].push(a);
const server = await startServer(), browser = await launchBrowser();
let failed = false;
try {
  for (const steps of scenes) {
    let w = 1440, h = 900;
    if (steps[0].startsWith('size:')) [w, h] = steps.shift().slice(5).split('x').map(Number);
    const [scene, at] = steps.shift().split('@');
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, ...(w < 900 ? { hasTouch: true, isMobile: true } : {}) });
    await ctx.addInitScript(() => globalThis.localStorage.setItem('lc:welcomed', '1'));
    const page = await ctx.newPage();
    page.on('pageerror', (e) => console.log('   PAGE ERROR', String(e?.stack ?? e).split('\n').slice(0, 5).join(' | ')));
    page.on('console', (m) => m.type() === 'error' && console.log('   error:', m.text().slice(0, 400)));
    const t0 = Date.now();
    await page.goto(`${server.url}/?empire=new&ready=${scene}${at ? `&at=${at}` : ''}`, { waitUntil: 'load' });
    await page.waitForFunction(() => window.__lc?.sea, null, { timeout: 120_000 });
    console.log(`${scene}: up in ${((Date.now() - t0) / 1000).toFixed(1)} s`);
    for (const s of steps) {
      const i = s.indexOf(':'), k = s.slice(0, i), v = s.slice(i + 1);
      const n = v.split(',');
      if (k === 'wait') await page.waitForTimeout(Number(v));
      else if (k === 'shot') await page.screenshot({ path: path.join(out, `${n[0]}.png`), ...(n.length > 4 ? { clip: { x: +n[1], y: +n[2], width: +n[3], height: +n[4] } } : {}) });
      else if (k === 'every') for (let j = 0; j < Number(n[1]); j++) {
        const a = Date.now();
        await page.screenshot({ path: path.join(out, `${n[2]}-${j}.png`) });
        await page.waitForTimeout(Math.max(0, Number(n[0]) - (Date.now() - a)));
      }
      else if (k === 'key') await page.keyboard.press(v);
      else if (k === 'down') await page.keyboard.down(v);
      else if (k === 'up') await page.keyboard.up(v);
      else if (k === 'mouse') await page.mouse.move(+n[0], +n[1], { steps: 8 });
      else if (k === 'click') await page.mouse.click(+n[0], +n[1]);
      else if (k === 'wheel') await page.mouse.wheel(0, Number(v));
      else if (k === 'eval') console.log('  ', JSON.stringify(await page.evaluate(v)));
    }
    await ctx.close();
  }
} catch (e) {
  failed = true;
  console.error(e);
} finally {
  await browser.close();
  await server.close();
  process.exit(failed ? 1 : 0);
}
