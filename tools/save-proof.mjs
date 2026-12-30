#!/usr/bin/env node
/* global setTimeout, indexedDB, document */
// (Home 43) No town is ever lost: two builds of the page share one browser's shelf, each opening what the other saved.
//   tools/turn.sh gpu node tools/save-proof.mjs --old <v220's build> --new <this one's>
//   1  the old build saves; the new one opens it: the same pieces
//   2  the new one lays a house, waits for its save; the old build opens it: the house is there, all else the same
//   3  the new one lays houses and the page is closed 40, 300, 700 ms after the last: it is there; so with the tab only hidden
//   4  closed at every moment of a save under way: the record is whole, and never without what was saved before
// Both are served at one address (one shelf), one after the other. Prints ok or what was lost; ends with 1 if anything was.
import { spawn } from 'node:child_process';
import path from 'node:path';
import { launchBrowser } from './lib/browser.mjs';
import { parseArgs, ROOT } from './lib/vite.mjs';

const { flags } = parseArgs(process.argv.slice(2)), wait = (ms) => new Promise((go) => setTimeout(go, ms));
const port = Number(flags.port ?? 5491), base = `http://127.0.0.1:${port}/`;
let server = null, bad = 0;
const serve = async (dir) => {
  server?.kill();
  await wait(300);
  server = spawn(path.join(ROOT, 'node_modules/.bin/vite'), ['preview', '--outDir', path.resolve(ROOT, String(dir)), '--port', String(port), '--strictPort', '--host', '127.0.0.1'], { cwd: ROOT, stdio: 'ignore' });
  for (let i = 0; i < 40; i++) { try { await fetch(base); return; } catch { await wait(150); } }
};
process.on('exit', () => server?.kill());
const browser = await launchBrowser(), ctx = await browser.newContext({ viewport: { width: 960, height: 600 } });
const say = (ok, what) => { if (!ok) bad++; console.log(`${ok ? 'ok  ' : 'LOST'} ${what}`); };
const open = async () => {
  const page = await ctx.newPage();
  page.on('pageerror', (e) => say(false, `page error: ${e}`));
  await page.goto(`${base}?empire=1&seed=7&graphics=low`, { waitUntil: 'commit' });
  await page.waitForFunction(() => window.__lc?.lights && window.__lc.ui, null, { timeout: 120000 });
  return page;
};
/** The town on the page: how many pieces, and a sum of what each is. */
const town = (page) => page.evaluate(() => {
  const w = window.__lc.world();
  let h = 0;
  for (const [c, b] of w.blocks) h = (h + Math.imul(c ^ (b.seq * 31) ^ (b.color * 7 + b.rot), 2654435761) + b.kind.length) | 0;
  for (const [c, f] of w.floors) h = (h + Math.imul(c, 40503) + f.length) | 0;
  return { blocks: w.blocks.size, floors: w.floors.size, h, next: w.nextSeq };
});
/** Lays a house by the fire; its cell. */
const lay = (page) => page.evaluate(() => {
  const lc = window.__lc, f = lc.view.getCamera().target, t = lc.terrain().height, N = Math.sqrt(t.length);
  for (let r = 2; r < 30; r++) for (let a = 0; a < 40; a++) {
    const x = Math.floor(f[0] + r * Math.cos(a)), z = Math.floor(f[2] + r * Math.sin(a)), y = t[x + z * N];
    if (!y) continue;
    const cell = window.__key(x, y, z);
    if (lc.edit({ type: 'placeBlock', cell, kind: 'house', color: 'auto', from: null })) return cell;
  }
  return null;
});
/** The record on the shelf, by its key: whole? how many pieces? */
const shelf = (page, id = 'main') => page.evaluate((id) => new Promise((ok) => {
  const o = indexedDB.open('little-city-lights', 1);
  o.onsuccess = () => { const g = o.result.transaction('empires').objectStore('empires').get(id); g.onsuccess = () => { const r = g.result; o.result.close(); ok(r ? { keys: Object.keys(r).sort().join(), v: r.v, blocks: r.blocks.length, last: r.blocks.at(-1), seq: r.nextSeq } : null); }; };
}), id);
// (src/core/grid.ts `key`.)
await ctx.addInitScript(() => { window.__key = (x, y, z) => (x & 63) | ((z & 63) << 6) | (y << 12) | (((x >> 6) & 3) << 18) | (((z >> 6) & 3) << 20) | (((x >> 8) & 1) << 22) | (((z >> 8) & 1) << 23) | ((x >> 9) << 24) | ((z >> 9) << 25); });
const plain = async () => { const p = await ctx.newPage(); await p.route('**/__shelf', (r) => r.fulfill({ contentType: 'text/html', body: '<!doctype html>' })); await p.goto(`${base}__shelf`); return p; };
const same = (a, b) => a.blocks === b.blocks && a.floors === b.floors && a.h === b.h;
try {
  await serve(flags.old);
  let p = await open();
  await wait(2500);
  await lay(p); await wait(4000);
  const one = await town(p);
  await p.close({ runBeforeUnload: false });
  p = await plain(); const wasShelf = await shelf(p); await p.close();
  await serve(flags.new);
  p = await open();
  say(same(one, await town(p)), `saved by the old build, opened by the new: ${one.blocks} blocks, ${one.floors} floors`);
  await wait(1500);
  const cell = await lay(p); await wait(5000);
  const two = await town(p);
  const nowShelf = await shelf(p), prev = await shelf(p, 'main.prev');
  say(cell !== null && nowShelf?.blocks === two.blocks, `the new build's own save, by its worker: ${nowShelf?.blocks} blocks`);
  say(nowShelf?.keys === wasShelf?.keys && nowShelf?.v === wasShelf?.v, `the record is of the same shape: ${nowShelf?.keys}`);
  say(!!prev, `the one before is kept beside it: ${prev?.blocks} blocks`);
  await p.close();
  await serve(flags.old);
  p = await open();
  say(same(two, await town(p)), `saved by the new build, opened by the old: ${two.blocks} blocks`);
  await p.close();
  await serve(flags.new);
  for (const [ms, how] of [[40, 'closed'], [300, 'closed'], [700, 'closed'], [1010, 'closed'], [1030, 'closed'], [1060, 'closed'], [1120, 'closed'], [1200, 'closed'], [1400, 'closed'], [120, 'left']]) {
    p = await open();
    await wait(1200);
    const c = await lay(p), t = await town(p);
    await wait(ms);
    if (how === 'left') await p.goto('about:blank'); else await p.close({ runBeforeUnload: true });
    await wait(1500);
    const q = await plain(), s = await shelf(q);
    say(c !== null && s?.blocks === t.blocks && s.seq === t.next, `${how} ${ms} ms after a house: ${s?.blocks} of ${t.blocks} blocks`);
    await q.close();
    if (!p.isClosed()) await p.close();
  }
} finally {
  await browser.close();
}
process.exit(bad ? 1 : 0);
