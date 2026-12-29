#!/usr/bin/env node
/* global performance, setTimeout */
// (Fighting 52) A real save of the last battle, headless: the scene kept as a played Empire is, things of the ring broken by her guns' own
// strikes, the page left, and the game opened again from what the shelf holds.
//   tools/turn.sh gpu node tools/last-reload.mjs [--ready last-drowned] [--break mirror-1,flak-1] [--gates inner-west] [--label reload]
import fs from 'node:fs';
import path from 'node:path';
import { openCtx } from './angler-captain.mjs';
import { launchBrowser, openPage } from './lib/browser.mjs';
import { parseArgs, ROOT, startServer } from './lib/vite.mjs';

const { flags } = parseArgs(process.argv.slice(2)), OUT = path.join(ROOT, '.context/tmp/last-look', String(flags.label ?? 'reload'));
fs.mkdirSync(OUT, { recursive: true });
const wait = (page, s) => page.evaluate((ms) => new Promise((r) => { const t = performance.now(), i = () => (performance.now() - t > ms ? r() : setTimeout(i, 100)); i(); }), s * 1000);
const say = (page) => page.evaluate(async (ids) => {
  const { cellsOf } = await import(/* @vite-ignore */ '/src/life/lights/fighting/last-battle/things.ts'), b = window.__lc.lastBattle, w = window.__ctx.world, bag = window.__lc.lights.snapshot().content['last-battle'];
  const at = window.__lc.lights.ships().map((s) => `${s.kind}:${s.state}`);
  return { act: b?.act, broken: bag.broken.length, posts: b?.posts(), hurt: bag.hurt, stands: Object.fromEntries(ids.map((i) => [i, cellsOf(w, i).length])), again: b && { guns: b.again().guns.length, things: b.again().things }, guns: window.__lc.wonderGuns?.standing().filter((q) => q.wonder.startsWith('great-')).length, falls: window.__lc.lastFall?.map((c) => [c.of.id, c.phase]), ships: at, view: window.__lc.jobs?.frame?.active, gold: Math.round(window.__lc.lights.gold), blow: window.__lc.mischief && { blowing: window.__lc.mischief.blowing, fly: window.__lc.mischief.engine.flying, under: window.__lc.mischief.engine.undermining, hold: window.__lc.mischief.holdEdits, gap: window.__lc.mischief.editGap } };
}, String(flags.break ?? 'mirror-1,flak-1').split(',').concat('gate-home', 'mirror-2', 'inner-west'));
let kept = false;
const server = await startServer(), browser = await launchBrowser([]);
try {
  const { page, errors } = await openPage(browser, `${server.url}/?empire=new&seed=7&ready=${flags.ready ?? 'last-drowned'}${flags.q ? `&${flags.q}` : ''}`, {
    width: 1440, height: 900,
    before: async (p) => {
      await openCtx(p);
      await p.route('**/src/app/main.ts*', async (r) => {
        const got = await r.fetch();
        await r.fulfill({ response: got, body: `import { openShelf as __open } from '/src/app/shelf.ts';\nglobalThis.__shelf = await __open();\n${await got.text()}` });
      });
      await p.route('**/src/app/lights-ready.ts*', async (r) => {
        const got = await r.fetch(), was = await got.text();
        await r.fulfill({ response: got, body: was.replace(/say,\s*keeps: false,\s*fresh: false,\s*shelf: null/, () => { kept = true; return 'say, keeps: true, fresh: false, shelf: globalThis.__shelf'; }) });
      });
    },
  });
  const up = () => page.waitForFunction(() => window.__lc?.jobs?.frame && window.__lc.lights && document.querySelector('.lc-loading')?.dataset.state !== 'loading', null, { timeout: 170000 });
  await up();
  await wait(page, 5);
  await page.evaluate(async ({ ids }) => {
    const { strikeFoe } = await import(/* @vite-ignore */ '/src/empire/lights/fighting/foes.ts'), hit = (id, n) => { for (let i = 0; i < n; i++) strikeFoe(window.__ctx, id); };
    for (const id of ids) {
      hit(`last-field-${id}`, 400);
      for (const g of window.__lc.wonderGuns.all.filter((q) => q.wonder === `great-lighthouse-${id}`)) hit(g.id, 80);
    }
    hit('last-field-mirror-2', 40);
  }, { ids: String(flags.break ?? 'mirror-1,flak-1').split(',') });
  await wait(page, 12);
  await page.screenshot({ path: path.join(OUT, 'before.jpg'), type: 'jpeg', quality: 88 });
  if (!kept) throw new Error('the scene was not kept: src/app/lights-ready.ts has changed');
  console.log('before', JSON.stringify(await say(page)));
  // (Mid-fall too: one more struck down as the page is left.)
  if (flags.last) await page.evaluate(async (id) => { const { strikeFoe } = await import(/* @vite-ignore */ '/src/empire/lights/fighting/foes.ts'); for (let i = 0; i < 400; i++) strikeFoe(window.__ctx, `last-field-${id}`); }, String(flags.last));
  await page.goto(`${server.url}/?empire=1`);
  await up();
  await wait(page, 6);
  console.log('after ', JSON.stringify(await say(page)));
  await page.screenshot({ path: path.join(OUT, 'after.jpg'), type: 'jpeg', quality: 88 });
  for (const [i, act] of String(flags.then ?? '').split(';').filter(Boolean).entries()) {
    await page.evaluate(act);
    await wait(page, 9);
    console.log('then  ', JSON.stringify(await say(page)));
    await page.screenshot({ path: path.join(OUT, `then${i}.jpg`), type: 'jpeg', quality: 88 });
  }
  console.log('errors', errors);
} finally {
  await browser.close();
  await server.close?.();
}
process.exit(0);
