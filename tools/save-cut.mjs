#!/usr/bin/env node
/* global setTimeout, indexedDB, IDBObjectStore, Worker, performance, fetch */
// (Platform 39) A town is never lost: plays a kept Empire in a BUILT game, cuts it off in the middle of a save (the whole browser
// killed, or the tab closed) at a step of the save, or so many ms after it, and looks at what the browser then has. Each time at least one whole
// copy must stand, and the game must open her town from it.
//   tools/turn.sh gpu node tools/save-cut.mjs --dist <dir> --save <record.json> [--cuts copying+20,copied,writing+5,...] [--how kill,close]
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
/** What stands in the database: each record's number of pieces and a sum over every one of them (cell, kind, colour, turn, order, style, ruin), how many are hers, when it was written, whether what it has seen is whole. */
const shelf = (page) => page.evaluate(() => new Promise((ok, no) => {
  const o = indexedDB.open('little-city-lights', 1);
  o.onerror = () => no(o.error);
  o.onsuccess = () => {
    const all = o.result.transaction('empires').objectStore('empires').getAll();
    all.onerror = () => no(all.error);
    all.onsuccess = () => (o.result.close(), ok(all.result.map((r) => ({ id: r.id, sum: [...(r.blocks ?? [])].sort((p, q) => p[0] - q[0]).reduce((h, b) => { for (const c of `${b};`) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; return h; }, 2166136261), own: r.blocks?.filter((b) => b[4] >= (r.state?.empire?.baseSeq ?? 0)).length ?? 0, blocks: r.blocks?.length ?? 0, saved: r.saved, seen: r.seen?.length === r.size * r.size, gold: !!r.state?.empire }))));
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
  // (An old record is laid anew as it opens: what the build makes of it, opened and left once, is what must never be lost.)
  await page.goto(`${home}/?empire=1&graphics=low`, { waitUntil: 'commit' });
  await page.waitForFunction(() => window.__lc?.lights && performance.getEntriesByName('lc:loader').length > 0, null, { timeout: 90000 });
  await wait(4000);
  await page.goto(`${home}/__save`);
  const first = await shelf(page), town = first.find((r) => r.id === 'main');
  console.log(`the record given: ${pieces} pieces. Opened once: ${first.map((r) => `${r.id} ${r.blocks} pieces, ${r.own} hers, sum ${r.sum}`).join('; ')}`);
  for (const how of String(flags.how ?? 'kill,close').split(','))
    for (const cut of String(flags.cuts ?? 'copying,copying+15,copying+40,copied,writing,writing+4,writing+10,written').split(',').filter((c) => c !== 'none')) {
      const told = [], heard = [];
      await ctx.exposeBinding('__step', (_src, what) => { told.push([performance.now(), what]); for (const f of [...heard]) f(what); });
      await ctx.addInitScript(() => {
        // (Each step of a save, as it comes: the older copy begun by its worker, made; the new record handed over, written.)
        const W = Worker, put = IDBObjectStore.prototype.put;
        window.Worker = class extends W { constructor(u, o) { super(u, o); if (/shelf/.test(String(u))) { window.__step('copying'); this.addEventListener('message', () => window.__step('copied')); } } };
        IDBObjectStore.prototype.put = function (v, k) { const r = put.call(this, v, k); if (v?.id === 'main') { window.__step('writing'); this.transaction.addEventListener('complete', () => window.__step('written')); } return r; };
      });
      await page.goto(`${home}/?empire=1&graphics=low`, { waitUntil: 'commit' });
      await page.waitForFunction(() => window.__lc?.lights && performance.getEntriesByName('lc:loader').length > 0, null, { timeout: 90000 });
      const stood = await page.evaluate(() => window.__lc.world().blocks.size);
      // (The first save is of the opening; the one after it, in play, is cut: at a step, and so many ms after it.)
      for (const till = performance.now() + 20000; !told.some(([, w]) => w === 'written') && performance.now() < till; ) await wait(20);
      await wait(1500);
      const pids = execSync(`pgrep -f -- '--user-data-dir=${dir}' || true`).toString().split('\n').filter(Boolean).map(Number), [step, ms = '0'] = cut.split('+');
      told.length = 0;
      await new Promise((go) => heard.push((what) => { if (what === step) go(); }));
      if (Number(ms)) await wait(Number(ms));
      const at = performance.now(), last = told.at(-1)[1];
      if (how === 'kill') {
        for (const pid of pids) try { process.kill(pid, 'SIGKILL'); } catch { /* gone */ }
        await wait(500);
      } else await page.close({ runBeforeUnload: false });
      const steps = told.filter(([t]) => t <= at).map(([t, w]) => `${w} ${(t - told[0][0]).toFixed(0)}`).join(', ');
      await ctx.close().catch(() => {});
      ctx = await open();
      page = ctx.pages()[0] ?? (await ctx.newPage());
      await page.goto(`${home}/__save`);
      const has = await shelf(page), whole = has.filter((r) => /^main(\.prev)?$/.test(r.id) && r.sum === town.sum && r.seen && r.gold);
      const ok = whole.length > 0 && whole.some((r) => r.id === 'main') && !has.some((r) => r.id.includes('.kept.'));
      if (!ok) bad++;
      const newest = Math.max(...has.map((r) => r.saved));
      console.log(`${ok ? 'ok  ' : 'LOST'} ${how} at ${cut} (${steps} ms; cut at ${(at - told[0][0]).toFixed(0)}, last heard ${last}): opened with ${stood} pieces; now ${has.map((r) => `${r.id} ${r.blocks} pieces${r.sum === town.sum ? '' : ' (NOT THE SAME)'}${r.saved === newest ? '' : ` (${((newest - r.saved) / 1000).toFixed(0)} s older)`}`).join(', ')}`);
    }
  await ctx.close();
} finally {
  server.kill();
  fs.rmSync(dir, { recursive: true, force: true });
}
console.log(bad ? `${bad} LOST` : 'none lost');
process.exitCode = bad ? 1 : 0;
