#!/usr/bin/env node
/* global setTimeout, performance */
// What a page holds in Safari's engine at an iPhone's size: the memory footprint of its web and graphics processes (the
// number iOS closes a page by), every second and a half from the start, in the BUILT game. macOS only.
//
//   tools/turn.sh gpu node tools/iphone-memory.mjs --dist dir [--url '?empire=new&seed=7'] [--seconds 40] [--port 5410] [--shot file.png]
//        [--parts] [--gc] [--eval file.js]
//
// --gc: a collection at the end, and what is left. --parts: at the end, what kinds of memory each process holds. --eval: a script put in the page before its own.
// Prints the footprint over time, its peak, and when the loader went.

/* global localStorage, navigator */
import { execFile, spawn } from 'node:child_process';
import fs from 'node:fs';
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
const browser = await webkit.launch();
try {
  const page = await (await browser.newContext({ ...devices['iPhone 14'] })).newPage();
  const errors = [];
  let crashed = false;
  page.on('pageerror', (e) => errors.push(String(e).slice(0, 160)));
  page.on('crash', () => (crashed = true));
  // (An iPhone tells a page of 4 cores.)
  await page.addInitScript(() => {
    localStorage.setItem('lc:welcomed', '1');
    Object.defineProperty(navigator, 'hardwareConcurrency', { get: () => 4 });
  });
  if (flags.eval) await page.addInitScript({ path: flags.eval });
  const t0 = performance.now();
  page.goto(`http://127.0.0.1:${port}/${query}${query.includes('?') ? '&' : '?'}quality=auto`).catch(() => {});
  const rows = [], peak = { all: 0 };
  let opened = null;
  while (performance.now() - t0 < seconds * 1000 && !crashed) {
    const mine = (await helpers()).filter((h) => !before.has(h.pid)), sum = { WebContent: 0, GPU: 0 };
    const { stdout } = mine.length ? await run('footprint', mine.flatMap((h) => ['-p', h.pid])).catch(() => ({ stdout: '' })) : { stdout: '' };
    for (const m of stdout.matchAll(/\[(\d+)\]:.*?Footprint:\s*([\d.]+) (KB|MB|GB)/g)) sum[mine.find((h) => h.pid === m[1]).kind] += Number(m[2]) * { KB: 1 / 1024, MB: 1, GB: 1024 }[m[3]];
    const t = (performance.now() - t0) / 1000;
    if (opened === null && (await Promise.race([page.evaluate(() => !!window.__lc && !document.querySelector('.lc-loading')).catch(() => false), new Promise((r) => setTimeout(() => r(false), 600))]))) opened = t;
    rows.push(`${t.toFixed(0)}s ${sum.WebContent.toFixed(0)}+${sum.GPU.toFixed(0)}`);
    peak.all = Math.max(peak.all, sum.WebContent);
    peak.gpu = Math.max(peak.gpu ?? 0, sum.GPU);
    peak.last = sum;
    await new Promise((r) => setTimeout(r, 900));
  }
  if (flags.gc && !crashed) {
    await page.requestGC();
    await new Promise((r) => setTimeout(r, 2500));
    const mine = (await helpers()).filter((h) => !before.has(h.pid));
    const { stdout } = await run('footprint', mine.flatMap((h) => ['-p', h.pid]));
    console.log(`  after a collection: ${[...stdout.matchAll(/\[(\d+)\]:.*?Footprint:\s*([\d.]+ \w+)/g)].map((m) => `${mine.find((h) => h.pid === m[1]).kind} ${m[2]}`).join(', ')}; workers ${page.workers().map((w) => path.basename(w.url()).replace(/-.*/, '')).join(', ')}`);
  }
  if (flags.eval) console.log(JSON.stringify(await page.evaluate(() => ({ live: window.__live?.(), gl: window.__gl?.() })), null, 1));
  if (flags.parts) {
    for (const h of (await helpers()).filter((x) => !before.has(x.pid))) {
      const { stdout } = await run('footprint', ['-p', h.pid]).catch(() => ({ stdout: '' }));
      const rowsOf = stdout.split('\n').filter((l) => /^\s*[\d.]+ (MB|GB)/.test(l)).slice(0, 14);
      console.log(`  ${h.kind}:\n${rowsOf.join('\n')}`);
    }
  }
  if (flags.shot && !crashed) await page.screenshot({ path: flags.shot });
  console.log(`[${flags.label ?? flags.dist}] ${query}: page + graphics, MB\n  ${rows.join('  ')}`);
  console.log(`  PEAK page ${peak.all.toFixed(0)} MB, graphics ${peak.gpu.toFixed(0)} MB; at the end ${peak.last.WebContent.toFixed(0)} + ${peak.last.GPU.toFixed(0)}; open at ${opened?.toFixed(1) ?? '?'} s${crashed ? '; THE PAGE CRASHED' : ''}; errors ${errors.length} ${errors.slice(0, 2).join(' | ')}`);
} finally {
  await browser.close();
  server.kill();
}
process.exit(0);
