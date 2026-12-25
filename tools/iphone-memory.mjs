#!/usr/bin/env node
/* global setTimeout, performance, localStorage, navigator, XMLHttpRequest */
// What a page holds in Safari's engine at an iPhone's size: the memory footprint of its web and graphics processes (the
// number iOS closes a page by), every second and a half from the start, in the BUILT game. macOS only.
//
//   tools/turn.sh gpu node tools/iphone-memory.mjs --dist dir [--url '?empire=new&seed=7'] [--seconds 40] [--port 5410] [--shot file.png]
//        [--parts] [--gc] [--eval file.js] [--heap out.json] [--env A=1] [--native out.txt] [--then steps.mjs] [--after 5] [--hold w] [--every 900] [--marks] [--save record.json]
//
// --heap: a snapshot of what the page's scripts hold at the end, for tools/iphone-heap.mjs (build with --minify false for names).
// --native: macOS's own list of what the web process took (`heap -s`), useful with --env Malloc=1.
// --after: stop so many seconds after the loader went (at --seconds at the latest). --hold: a key held from then on (w: she sails).
// --then: a module whose default function gets { page, look } once settled: do a thing, `await look('what')` prints what is left
//   (with --env JSC_useDollarVM=1, `$vm.gc()` in the page or a worker collects all of it at once).
// --gc: a collection at the end, and what is left. --parts: at the end, what kinds of memory each process holds. --eval: a script put in the page before its own.
// Prints the footprint over time, its peak, and when the loader went.

/* global localStorage, navigator */
import { execFile, spawn } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { promisify } from 'node:util';
import { devices, webkit } from 'playwright';
import { parseArgs, ROOT } from './lib/vite.mjs';

const run = promisify(execFile);
// (One at a time: another run's pages would be counted as this one's.)
const LOCK = '/tmp/lc-iphone-memory';
for (;;) {
  try {
    fs.mkdirSync(LOCK);
    break;
  } catch {
    const pid = Number(fs.existsSync(`${LOCK}/pid`) ? fs.readFileSync(`${LOCK}/pid`, 'utf8') : 0);
    let alive = !pid;
    try {
      if (pid) alive = process.kill(pid, 0);
    } catch {
      alive = false;
    }
    if (!alive) fs.rmSync(LOCK, { recursive: true, force: true });
    await new Promise((r) => setTimeout(r, 700));
  }
}
fs.writeFileSync(`${LOCK}/pid`, String(process.pid));
process.on('exit', () => fs.rmSync(LOCK, { recursive: true, force: true }));
const { flags } = parseArgs(process.argv.slice(2));
const port = Number(flags.port ?? 5410), seconds = Number(flags.seconds ?? 40), query = String(flags.url ?? '?empire=new&seed=7');
const server = spawn('npx', ['vite', 'preview', '--outDir', path.resolve(ROOT, flags.dist ?? 'dist'), '--port', String(port), '--strictPort', '--host', '127.0.0.1'], { cwd: ROOT, stdio: ['ignore', 'pipe', 'inherit'] });
await new Promise((ok, no) => {
  server.stdout.on('data', (d) => String(d).includes(String(port)) && ok());
  server.on('exit', (c) => no(new Error(`preview exited ${c}`)));
});
/** The playwright WebKit processes that hold pages and draw them, by the browser that started them being ours. */
const helpers = async () => (await run('ps', ['-Ao', 'pid=,comm='])).stdout.split('\n').map((l) => /^\s*(\d+)\s+(.*webkit-\d+.*WebKit\.(WebContent|GPU).*)$/.exec(l)).filter(Boolean).map((m) => ({ pid: m[1], kind: m[3] }));
const before = new Set((await helpers()).map((h) => h.pid));
// (--env A=1,B=2: for the web process itself, e.g. Malloc=1 so that macOS's `heap` sees what WebKit takes, JSC_logGC=1.)
const env = Object.fromEntries(String(flags.env ?? '').split(',').filter(Boolean).flatMap((x) => { const [k, v] = x.split('='); return [[k, v], [`__XPC_${k}`, v]]; }));
const browser = await webkit.launch({ env: { ...process.env, ...env } });
try {
  const context = await browser.newContext({ ...devices['iPhone 14'] });
  let page = await context.newPage();
  if (flags.save) {
    // (--save: an Empire kept in this browser, from a file (JSON of its record), so `?empire=1` opens it as a player's.)
    await page.route('**/__save', (r) => r.fulfill({ contentType: 'text/html', body: '<!doctype html>' }));
    await page.goto(`http://127.0.0.1:${port}/__save`);
    await page.evaluate((json) => {
      const rec = JSON.parse(json, (_k, v) => (v?.__t ? new globalThis[v.__t](Uint8Array.from(v.b, (c) => c.charCodeAt(0)).buffer) : v?.__m ? new Map(v.__m) : v?.__s ? new Set(v.__s) : v));
      return new Promise((ok, no) => {
        const o = globalThis.indexedDB.open('little-city-lights', 1);
        o.onupgradeneeded = () => o.result.createObjectStore('empires', { keyPath: 'id' });
        o.onsuccess = () => {
          const t = o.result.transaction('empires', 'readwrite');
          t.objectStore('empires').put(rec);
          t.oncomplete = () => (o.result.close(), ok());
          t.onerror = () => no(t.error);
        };
      });
    }, fs.readFileSync(flags.save, 'utf8'));
    // (By a page of its own, whose process is ended: the record's text, 9 MB and its copies, is not the game's.)
    const first = (await helpers()).filter((h) => !before.has(h.pid) && h.kind === 'WebContent');
    page = await context.newPage();
    for (const h of first) process.kill(Number(h.pid));
  }
  const errors = [];
  let crashed = false;
  page.on('pageerror', (e) => errors.push(String(e).slice(0, 160)));
  page.on('crash', () => (crashed = true));
  // (An iPhone tells a page of 4 cores.)
  await page.addInitScript(() => {
    localStorage.setItem('lc:welcomed', '1');
    Object.defineProperty(navigator, 'hardwareConcurrency', { get: () => 4 });
  });
  if (flags.marks) {
    // (--marks, with --env JSC_useDollarVM=1: the page stands still at each of its start marks while it is collected and
    // measured, so what each part of the opening leaves is told apart.)
    const port2 = port + 40;
    http.createServer(async (q, a) => {
      const mine = (await helpers()).filter((h) => !before.has(h.pid));
      const { stdout } = await run('footprint', mine.flatMap((h) => ['-p', h.pid])).catch(() => ({ stdout: '' }));
      const of = Object.fromEntries([...stdout.matchAll(/\[(\d+)\]:.*?Footprint:\s*([\d.]+ \w+)/g)].map((m) => [mine.find((h) => h.pid === m[1])?.kind, m[2]]));
      console.log(`  ${decodeURIComponent(q.url.slice(1)).padEnd(46)} page ${of.WebContent}, graphics ${of.GPU}`);
      a.writeHead(200, { 'Access-Control-Allow-Origin': '*' }).end('ok');
    }).listen(port2, '127.0.0.1').unref();
    await page.addInitScript((port2) => {
      const mark = performance.mark.bind(performance);
      performance.mark = (name, ...a) => {
        const out = mark(name, ...a), t = performance.now() | 0;
        globalThis.$vm?.gc();
        const x = new XMLHttpRequest();
        x.open('GET', `http://127.0.0.1:${port2}/${encodeURIComponent(`${name} ${t} ms`)}`, false);
        x.send();
        return out;
      };
    }, port2);
  }
  if (flags.eval) await page.addInitScript({ path: flags.eval });
  const t0 = performance.now();
  page.goto(`http://127.0.0.1:${port}/${query}${query.includes('?') ? '&' : '?'}quality=auto`).catch(() => {});
  const rows = [], peak = { all: 0 };
  let opened = null, held = false;
  const after = Number(flags.after ?? Infinity);
  while (performance.now() - t0 < seconds * 1000 && !(opened !== null && performance.now() - t0 > (opened + after) * 1000) && !crashed) {
    const mine = (await helpers()).filter((h) => !before.has(h.pid)), sum = { WebContent: 0, GPU: 0 };
    const { stdout } = mine.length ? await run('footprint', mine.flatMap((h) => ['-p', h.pid])).catch(() => ({ stdout: '' })) : { stdout: '' };
    for (const m of stdout.matchAll(/\[(\d+)\]:.*?Footprint:\s*([\d.]+) (KB|MB|GB)/g)) sum[mine.find((h) => h.pid === m[1]).kind] += Number(m[2]) * { KB: 1 / 1024, MB: 1, GB: 1024 }[m[3]];
    const t = (performance.now() - t0) / 1000;
    if (opened === null && (await Promise.race([page.evaluate(() => !!window.__lc && !document.querySelector('.lc-loading')).catch(() => false), new Promise((r) => setTimeout(() => r(false), 600))]))) opened = t;
    if (flags.hold && opened !== null && !held && t > opened + 1) {
      held = true;
      await page.keyboard.down(String(flags.hold));
    }
    rows.push(`${t.toFixed(0)}s ${sum.WebContent.toFixed(0)}+${sum.GPU.toFixed(0)}`);
    peak.all = Math.max(peak.all, sum.WebContent);
    peak.gpu = Math.max(peak.gpu ?? 0, sum.GPU);
    if (sum.WebContent + sum.GPU > (peak.both ?? 0)) [peak.both, peak.at, peak.what] = [sum.WebContent + sum.GPU, t, stdout];
    peak.last = sum;
    await new Promise((r) => setTimeout(r, Number(flags.every ?? 900)));
  }
  if (flags.parts && peak.what) {
    // (What the two processes held at the peak, by macOS's kinds, 12 MB and more.)
    console.log(`  AT THE PEAK, ${peak.at.toFixed(1)} s:`);
    for (const l of peak.what.split('\n')) if (/Footprint:/.test(l) || (/^\s*[\d.]+ (MB|GB)/.test(l) && (parseFloat(l) >= 12 || /GB/.test(l)))) console.log(`   ${l.trim()}`);
  }
  if (flags.gc && !crashed) {
    await page.requestGC();
    await new Promise((r) => setTimeout(r, 2500));
    const mine = (await helpers()).filter((h) => !before.has(h.pid));
    const { stdout } = await run('footprint', mine.flatMap((h) => ['-p', h.pid]));
    console.log(`  after a collection: ${[...stdout.matchAll(/\[(\d+)\]:.*?Footprint:\s*([\d.]+ \w+)/g)].map((m) => `${mine.find((h) => h.pid === m[1]).kind} ${m[2]}`).join(', ')}; workers ${page.workers().map((w) => path.basename(w.url()).replace(/-.*/, '')).join(', ')}`);
  }
  if (flags.then && !crashed) {
    const look = async (what) => {
      await new Promise((r) => setTimeout(r, 1500));
      const { stdout } = await run('footprint', (await helpers()).filter((h) => !before.has(h.pid)).flatMap((h) => ['-p', h.pid]));
      console.log(`  ${what}: ${[...stdout.matchAll(/Footprint:\s*([\d.]+ \w+)/g)].map((m) => m[1]).join(' + ')}`);
    };
    await (await import(path.resolve(flags.then))).default({ page, look });
  }
  if (flags.heap && !crashed) {
    // (The inspector's own snapshot, by playwright's inner page: tools/iphone-heap.mjs reads it.)
    const session = browser._connection.toImpl(page).delegate._session;
    await session.send('Heap.enable');
    const { snapshotData } = await session.send('Heap.snapshot');
    fs.writeFileSync(flags.heap, snapshotData);
  }
  if (flags.eval) console.log(JSON.stringify(await page.evaluate(() => ({ live: window.__live?.(), gl: window.__gl?.() })), null, 1));
  if (flags.parts) {
    for (const h of (await helpers()).filter((x) => !before.has(x.pid))) {
      const { stdout } = await run('footprint', ['-p', h.pid]).catch(() => ({ stdout: '' }));
      const rowsOf = stdout.split('\n').filter((l) => /^\s*[\d.]+ (MB|GB)/.test(l)).slice(0, 14);
      console.log(`  ${h.kind}:\n${rowsOf.join('\n')}`);
    }
  }
  if (flags.native) {
    const web = (await helpers()).find((h) => !before.has(h.pid) && h.kind === 'WebContent');
    const { stdout } = await run('heap', ['-s', web.pid], { maxBuffer: 1 << 28 }).catch((e) => ({ stdout: e.stdout ?? String(e) }));
    fs.writeFileSync(flags.native, stdout);
    // (With --env MallocStackLogging=lite as well: who asked for it.)
    if (/MallocStackLogging/.test(flags.env ?? '')) fs.writeFileSync(`${flags.native}.calls`, (await run('malloc_history', [web.pid, '-callTree', '-chargeSystemLibraries'], { maxBuffer: 1 << 29, timeout: 60_000 }).catch((e) => ({ stdout: `${e.stdout ?? ''}${e.stderr ?? e}` }))).stdout);
  }
  if (flags.shot && !crashed) await page.screenshot({ path: flags.shot });
  console.log(`[${flags.label ?? flags.dist}] ${query}: page + graphics, MB\n  ${rows.join('  ')}`);
  console.log(`  PEAK page ${peak.all.toFixed(0)} MB, graphics ${peak.gpu.toFixed(0)} MB, together ${peak.both.toFixed(0)}; at the end ${peak.last.WebContent.toFixed(0)} + ${peak.last.GPU.toFixed(0)}; open at ${opened?.toFixed(1) ?? '?'} s${crashed ? '; THE PAGE CRASHED' : ''}; errors ${errors.length} ${errors.slice(0, 2).join(' | ')}`);
} finally {
  await browser.close();
  server.kill();
}
process.exit(0);
