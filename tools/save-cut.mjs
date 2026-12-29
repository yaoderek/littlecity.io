#!/usr/bin/env node
/* global setTimeout, indexedDB, IDBObjectStore, Worker, performance, fetch */
// (Platform 39) A town is never lost: plays a kept Empire in a BUILT game, cuts it off in the middle of a save (the whole browser
// killed, or the tab closed) so many ms after the save began, and looks at what the browser then has. Each time at least one whole
// copy must stand, and the game must open her town from it.
//   tools/turn.sh gpu node tools/save-cut.mjs --dist <dir> --save <record.json> [--cuts 0,20,60,...] [--how kill,close]
import { execSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { chromium } from 'playwright';
import { parseArgs, ROOT } from './lib/vite.mjs';

const { flags } = parseArgs(process.argv.slice(2));
const port = Number(flags.port ?? 5483), dist = path.resolve(ROOT, String(flags.dist ?? 'dist')), home = `http://127.0.0.1:${port}`;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const server = spawn('node', [path.join(ROOT, 'node_modules/.bin/vite'), 'preview', '--outDir', dist, '--port', String(port), '--strictPort', '--host', '127.0.0.1'], { cwd: ROOT, stdio: 'ignore' });
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lc-save-cut-'));
const open = async () => {
  const ctx = await chromium.launchPersistentContext(dir, { headless: true, viewport: { width: 900, height: 600 }, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
  await ctx.route('**/__save', (r) => r.fulfill({ contentType: 'text/html', body: '<!doctype html>' }));
  return ctx;
};
/** What stands in the database: each record's number of pieces, when it was written, whether what it has seen is whole. */
const shelf = (page) => page.evaluate(() => new Promise((ok, no) => {
  const o = indexedDB.open('little-city-lights', 1);
  o.onerror = () => no(o.error);
  o.onsuccess = () => {
    const all = o.result.transaction('empires').objectStore('empires').getAll();
    all.onerror = () => no(all.error);
    all.onsuccess = () => (o.result.close(), ok(all.result.map((r) => ({ id: r.id, blocks: r.blocks?.length ?? 0, saved: r.saved, seen: r.seen?.length === r.size * r.size, gold: !!r.state?.empire }))));
  };
}));
let bad = 0;
try {
  for (let i = 0; i < 100; i++) try { if ((await fetch(home)).ok) break; } catch { await wait(100); }
  let ctx = await open(), page = ctx.pages()[0] ?? (await ctx.newPage());
  await page.goto(`${home}/__save`);
  const pieces = await page.evaluate((json) => {
    const rec = JSON.parse(json, (_k, v) => (v?.__t ? new globalThis[v.__t](Uint8Array.from(v.b, (c) => c.charCodeAt(0)).buffer) : v?.__m ? new Map(v.__m) : v?.__s ? new Set(v.__s) : v));
    rec.saved = Date.now();
    return new Promise((ok, no) => { const o = indexedDB.open('little-city-lights', 1); o.onupgradeneeded = () => o.result.createObjectStore('empires', { keyPath: 'id' }); o.onsuccess = () => { const t = o.result.transaction('empires', 'readwrite'); t.objectStore('empires').put(rec); t.oncomplete = () => (o.result.close(), ok(rec.blocks.length)); t.onerror = () => no(t.error); }; });
  }, fs.readFileSync(String(flags.save), 'utf8'));
  console.log(`her town: ${pieces} pieces`);
  for (const how of String(flags.how ?? 'kill,close').split(','))
    for (const cut of String(flags.cuts ?? '0,15,40,80,150,300').split(',').map(Number)) {
      await ctx.addInitScript(() => {
        // (When a save begins: its worker is made, or with an older build the record is read back.)
        window.__saves = [];
        const mark = () => window.__saves.push(performance.now());
        const W = Worker, get = IDBObjectStore.prototype.get;
        window.Worker = class extends W { constructor(u, o) { super(u, o); if (/shelf/.test(String(u))) mark(); } };
        IDBObjectStore.prototype.get = function (k) { if (this.transaction.mode === 'readwrite') mark(); return get.call(this, k); };
      });
      await page.goto(`${home}/?empire=1&graphics=low`, { waitUntil: 'commit' });
      await page.waitForFunction(() => window.__lc?.lights && performance.getEntriesByName('lc:loader').length > 0, null, { timeout: 90000 });
      const stood = await page.evaluate(() => window.__lc.world().blocks.size);
      // (The first write is of the opening; the one after it, in play, is cut.)
      const n = await page.evaluate(() => window.__saves.length);
      await page.waitForFunction((n) => window.__saves.length > n, n, { timeout: 40000, polling: 5 });
      if (cut) await wait(cut);
      if (how === 'kill') {
        execSync(`pkill -9 -f -- '--user-data-dir=${dir}' || true`);
        await wait(400);
      } else await page.close({ runBeforeUnload: false });
      await ctx.close().catch(() => {});
      ctx = await open();
      page = ctx.pages()[0] ?? (await ctx.newPage());
      await page.goto(`${home}/__save`);
      const has = await shelf(page), whole = has.filter((r) => /^main(\.prev)?$/.test(r.id) && r.blocks > 0.98 * pieces && r.seen && r.gold);
      const ok = whole.length > 0 && whole.some((r) => r.id === 'main') && !has.some((r) => r.id.includes('.kept.'));
      if (!ok) bad++;
      const newest = Math.max(...has.map((r) => r.saved));
      console.log(`${ok ? 'ok  ' : 'LOST'} ${how} ${String(cut).padStart(3)} ms into a save: opened with ${stood} pieces; now ${has.map((r) => `${r.id} ${r.blocks} pieces${r.saved === newest ? '' : ` (${((newest - r.saved) / 1000).toFixed(0)} s older)`}`).join(', ')}`);
    }
  await ctx.close();
} finally {
  server.kill();
  fs.rmSync(dir, { recursive: true, force: true });
}
console.log(bad ? `${bad} LOST` : 'none lost');
process.exitCode = bad ? 1 : 0;
