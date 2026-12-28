#!/usr/bin/env node
/* global process, console, window */
// Prepared scenes played by steps, a picture where asked (Sea 42), all in one browser, headless:
//
//   tools/turn.sh gpu node src/life/lights/sea/treasure/testing/seq.mjs treasure-x wait:1500 shot:x-1 key:KeyE wait:900 shot:x-2 + treasure-route goal:180,far …
//
//   wait:ms   shot:name[,x,y,w,h]   key:Code   down:Code   up:Code   mouse:x,y   click:x,y   wheel:n   eval:js   every:ms,n,name (n pictures ms apart)
//   hunt:s,name  sails the ink line with W, A and D to its X, at most s seconds, a picture (<name>-n) each 15 s
//   size:WxH before a scene's name sets the window (under 900 wide: a phone). `+` starts the next scene. Pictures: .context/sea-42/<name>.png
import fs from 'node:fs';
import path from 'node:path';
import { launchBrowser } from '../../../../../../tools/lib/browser.mjs';
import { ROOT, startServer } from '../../../../../../tools/lib/vite.mjs';

const out = path.resolve(ROOT, '.context/sea-42');
fs.mkdirSync(out, { recursive: true });

/** One hunt from the helm, by the player's own keys. */
async function hunt(page, most, name) {
  const held = new Set(), t0 = Date.now();
  const press = async (key, on) => {
    if (on === held.has(key)) return;
    await page.keyboard[on ? 'down' : 'up'](key);
    if (on) held.add(key);
    else held.delete(key);
  };
  let shots = 0, last;
  for (;;) {
    const t = (Date.now() - t0) / 1000;
    last = await page.evaluate(async () => {
      const { huntNow } = await import('/src/life/lights/sea/treasure/hunt.ts');
      const r = huntNow()?.route, b = window.__lc.sea.boat(), heading = window.__lc.sea.voyage.boat.heading;
      if (!r || !b) return null;
      let near = 0, d = Infinity;
      r.pts.forEach((p, i) => {
        const q = Math.hypot(p.x - b.x, p.z - b.z);
        if (q < d) [d, near] = [q, i];
      });
      const to = r.pts[Math.min(r.pts.length - 1, near + 9)], end = r.pts[r.pts.length - 1];
      const want = (Math.atan2(-(to.x - b.x), -(to.z - b.z)) * 180) / Math.PI;
      return { left: Math.hypot(end.x - b.x, end.z - b.z), turn: ((((want - heading) % 360) + 540) % 360) - 180, x: Math.round(b.x), z: Math.round(b.z) };
    });
    if (!last || last.left < 5 || t > most) break;
    await press('KeyW', Math.abs(last.turn) < 100);
    await press('KeyA', last.turn > 7);
    await press('KeyD', last.turn < -7);
    if (t > shots * 15) await page.screenshot({ path: path.join(out, `${name}-${shots++}.png`) });
    await page.waitForTimeout(90);
  }
  for (const key of [...held]) await press(key, false);
  console.log('   hunt', JSON.stringify(last), `${((Date.now() - t0) / 1000).toFixed(0)} s`);
}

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
      else if (k === 'hunt') await hunt(page, Number(n[0]), n[1]);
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
