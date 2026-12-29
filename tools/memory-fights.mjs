#!/usr/bin/env node
/* global setTimeout, localStorage, performance */
// (Platform 39) Fight after fight in one page, never loaded again: does what it holds level off? In a BUILT game, headless Chromium.
//   tools/turn.sh gpu node --import ./tools/lib/no-copies.mjs tools/memory-fights.mjs --dist <dir> [--minutes 60] [--phone] [--fight 50] [--gone 25] [--shots dir] [--parts] [--mute] [--snap file [--at 1,4]]
// --parts: after each round, what the page's process is made of too: macOS's list, each worker's own, and the browser's allocators.
// A round: the Angler, the Sirens, the kraken, the Harpooners' pack, each brought up by its own rules' `prepare`, fought, then left far behind.
// After each: the two processes' footprints (macOS's own number); after each round, after a collection, what lives.
import { execFileSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { launchBrowser } from './lib/browser.mjs';
import { parseArgs, ROOT } from './lib/vite.mjs';

const { flags } = parseArgs(process.argv.slice(2)), port = Number(flags.port ?? 5496), wait = (ms) => new Promise((r) => setTimeout(r, ms)), from = Date.now();
const server = spawn(path.join(ROOT, 'node_modules/.bin/vite'), ['preview', '--outDir', path.resolve(String(flags.dist)), '--port', String(port), '--strictPort', '--host', '127.0.0.1'], { cwd: ROOT, stdio: 'ignore' });
process.on('exit', () => server.kill());
await wait(900);
const footprint = (pid) => {
  try {
    const m = /phys_footprint: ([\d.]+) (KB|MB|GB)/.exec(execFileSync('footprint', ['-p', String(pid)], { stdio: ['ignore', 'pipe', 'ignore'] }).toString());
    return Math.round(Number(m[1]) * { KB: 1 / 1024, MB: 1, GB: 1024 }[m[2]]);
  } catch { return NaN; }
};
const browser = await launchBrowser();
try {
  const ctx = await browser.newContext(flags.phone ? { viewport: { width: 844, height: 390 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true } : { viewport: { width: 2560, height: 1440 } });
  const page = await ctx.newPage(), { width, height } = page.viewportSize(), threw = new Map();
  page.on('pageerror', (e) => { const s = String(e).slice(0, 200); threw.set(s, (threw.get(s) ?? 0) + 1); });
  page.on('crash', () => { console.log('THE PAGE CRASHED'); process.exit(1); });
  await page.addInitScript(() => localStorage.setItem('lc:welcomed', '1'));
  if (flags.mute) await page.addInitScript(() => { delete window.AudioContext; delete window.webkitAudioContext; });
  await page.addInitScript(() => { const h = (window.__heard = { files: 0, mb: 0 }), was = window.fetch; window.fetch = async (...a) => { const r = await was(...a); if (/\.mp3/.test(String(a[0]))) { h.files++; h.mb += Number(r.headers.get('content-length') ?? 0) / 1048576; } return r; }; });
  await page.goto(`http://127.0.0.1:${port}/?empire=new&seed=7&opening=0&ready=angler-bait${flags.phone ? '&quality=auto' : '&graphics=high'}`, { waitUntil: 'commit' });
  await page.waitForFunction(() => window.__lc?.lights && window.__lc.costs().length > 30 && document.querySelector('.lc-loading')?.dataset.state !== 'loading', null, { timeout: 90000, polling: 100 });
  const cdp = await ctx.newCDPSession(page), procs = (await (await browser.newBrowserCDPSession()).send('SystemInfo.getProcessInfo')).processInfo;
  const gpu = procs.find((p) => p.type === 'GPU').id, web = () => Math.max(...procs.filter((p) => p.type === 'renderer').map((p) => footprint(p.id)));
  await cdp.send('Performance.enable');
  const live = async () => {
    for (let i = 0; i < 2; i++) await cdp.send('HeapProfiler.collectGarbage');
    const u = await cdp.send('Runtime.getHeapUsage'), m = Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((x) => [x.name, x.value]));
    const v = await page.evaluate(() => { const s = window.__lc.view.stats(); return s.gpu?.bytes ?? 0; });
    return `${Math.round(u.usedSize / 1048576)} objects, ${Math.round((u.backingStorageSize ?? 0) / 1048576)} arrays, ${Math.round(v / 1048576)} on the card by the view's count, ${m.Nodes} nodes, ${m.JSEventListeners} listeners`;
  };
  const own = await ctx.newCDPSession(page), worlds = new Map(), waits = new Map();
  let asked = 0;
  const tell = (sessionId, method) => new Promise((r) => { const id = ++asked; waits.set(id, r); own.send('Target.sendMessageToTarget', { sessionId, message: JSON.stringify({ id, method, params: {} }) }).catch(() => r(null)); setTimeout(() => r(null), 8000); });
  if (flags.parts) {
    own.on('Target.attachedToTarget', (e) => worlds.set(e.sessionId, e.targetInfo.url.split('/').pop().replace(/-.*/, '')));
    own.on('Target.detachedFromTarget', (e) => worlds.delete(e.sessionId));
    own.on('Target.receivedMessageFromTarget', (e) => { const m = JSON.parse(e.message); waits.get(m.id)?.(m.result); waits.delete(m.id); });
    await own.send('Target.setAutoAttach', { autoAttach: true, waitForDebuggerOnStart: false, flatten: false });
  }
  const bcdp = await browser.newBrowserCDPSession();
  /** What the page's process is made of. */
  const parts = async () => {
    const out = [], unit = { B: 1 / 1048576, KB: 1 / 1024, MB: 1, GB: 1024 };
    for (const [k, n] of worlds) { const a = await tell(k, 'Runtime.getHeapUsage'); await tell(k, 'HeapProfiler.collectGarbage'); const b = await tell(k, 'Runtime.getHeapUsage'), mb = (v) => Math.round((v ?? 0) / 1048576); out.push(`${n} ${mb(a?.usedSize)}+${mb(a?.backingStorageSize)} -> ${mb(b?.usedSize)}+${mb(b?.backingStorageSize)}`); }
    console.log(`       workers (objects+arrays, then collected): ${out.join(', ')}`);
    const pid = procs.filter((p) => p.type === 'renderer').map((p) => [p.id, footprint(p.id)]).sort((a, b) => b[1] - a[1])[0][0];
    let real;
    try { real = execFileSync('footprint', [String(pid)], { maxBuffer: 1 << 26, stdio: ['ignore', 'pipe', 'ignore'] }).toString(); } catch (e) { real = String(e.stdout ?? ''); }
    const rows = real.split('\n').map((l) => /^\s*([\d.]+) (B|KB|MB|GB)\s+([\d.]+) (B|KB|MB|GB)\s+([\d.]+) (B|KB|MB|GB)\s+(\d+)\s+(.+?)\s*$/.exec(l)).filter(Boolean).map((m) => [Number(m[1]) * unit[m[2]], m[8], m[7]]).sort((a, b) => b[0] - a[0]);
    console.log(`       really touched: ${rows.filter(([mb]) => mb > 3).map(([mb, what, n]) => `${what} ${mb.toFixed(0)} (${n})`).join(', ')}`);
    const ev = [], take = (e) => ev.push(...e.value);
    bcdp.on('Tracing.dataCollected', take);
    await bcdp.send('Tracing.start', { transferMode: 'ReportEvents', traceConfig: { includedCategories: ['disabled-by-default-memory-infra'], excludedCategories: ['*'], memoryDumpConfig: { triggers: [] } } });
    await bcdp.send('Tracing.requestMemoryDump', { deterministic: false, levelOfDetail: 'detailed' });
    const done = new Promise((r) => bcdp.once('Tracing.tracingComplete', r));
    await bcdp.send('Tracing.end'); await done; bcdp.off('Tracing.dataCollected', take);
    const all = Object.assign({}, ...ev.filter((e) => (e.ph === 'v' || e.ph === 'V') && e.pid === pid).map((e) => e.args.dumps.allocators ?? {}));
    const size = (a) => parseInt(a?.attrs?.size?.value ?? '0', 16) / 1048576, sums = Object.entries(all).filter(([k, a]) => k.split('/').length <= 3 && size(a) > 6 && !k.startsWith('global')).map(([k, a]) => [k.replace(/0x[0-9a-f]+/g, 'x'), size(a)]).sort((a, b) => b[1] - a[1]).slice(0, 26);
    console.log(`       sounds fetched: ${await page.evaluate(() => `${window.__heard.files} files, ${window.__heard.mb.toFixed(1)} MB`)}`);
    console.log(`       asked for: ${sums.map(([k, n]) => `${k} ${n.toFixed(0)}`).join(', ')}`);
  };
  const say = (s) => console.log(`${((Date.now() - from) / 60000).toFixed(1).padStart(5)} min  ${s}`);
  const put = (x, z) => page.evaluate(([x, z]) => { const lc = window.__lc; if (lc.jobs.frame.active !== 'helm') lc.sea.takeHelm(); const b = lc.sea.voyage.boat; b.x = x; b.z = z; b.speed = 0; }, [x, z]);
  await wait(6000);
  await page.evaluate(() => window.__lc.sea.takeHelm());
  await wait(4000);
  const start = await page.evaluate(() => { const b = window.__lc.sea.voyage.boat; return [b.x, b.z]; });
  // Each where its own scene lies: the open sea, the Sirens' far south, the Harpooners' water.
  const FIGHTS = {
    angler: { at: start, up: () => { const a = window.__lc.angler; if (a.bait) { const b = window.__lc.sea.voyage.boat; b.x = a.bait.x + 14; b.z = a.bait.z; a.claim(); } else a.prepare('turn'); }, on: () => !!window.__lc.angler.now },
    sirens: { at: [412, 775], up: () => { const b = window.__lc.sea.voyage.boat, h = (b.heading * Math.PI) / 180; window.__lc.sirens.prepare('fight', b.x - Math.sin(h) * 33, b.z - Math.cos(h) * 33); }, on: () => !!window.__lc.sirens.now },
    kraken: { at: start, up: () => { const b = window.__lc.sea.voyage.boat; window.__lc.kraken.prepareHalf(); return window.__lc.deck.prepare('kraken', { x: b.x, z: b.z }); }, on: () => !!window.__lc.kraken.now },
    pack: { at: [508, 566], up: () => { const b = window.__lc.sea.voyage.boat; window.__lc.harpooners.prepare('pack'); return window.__lc.deck.prepare('harpooners', { x: b.x, z: b.z }); }, on: () => !!window.__lc.harpooners.hunt },
  };
  say(`at sea        page ${web()}  card ${footprint(gpu)}  lives: ${await live()}`);
  if (flags.parts) await parts();
  for (let round = 1; (Date.now() - from) / 60000 < Number(flags.minutes ?? 60); round++) {
    for (const [name, f] of Object.entries(FIGHTS)) {
      await put(...f.at);
      await wait(5000);
      const up = await page.evaluate(`(() => { try { (${f.up})(); return 'up'; } catch (e) { return 'NOT UP: ' + e; } })()`);
      let on = 0, looks = 0, most = [0, 0];
      await page.mouse.move(width / 2, height * 0.42);
      await page.keyboard.down('w');
      for (let t = 0, n = 0; t < Number(flags.fight ?? 50); t++, n++) {
        await page.keyboard[n % 4 < 2 ? 'down' : 'up'](n % 8 < 4 ? 'a' : 'd');
        await page.mouse.click(width / 2 + ((n * 97) % 300) - 150, height * 0.42);
        looks++; if (await page.evaluate(`(${f.on})()`)) on++; else if (!on && n % 8 === 7) await page.evaluate(`(() => { try { (${f.up})(); } catch { /* asked again */ } })()`);
        if (n % 10 === 5) most = [Math.max(most[0], web()), Math.max(most[1], footprint(gpu))];
        if (flags.shots && round === 1 && n === 15) await page.screenshot({ path: path.join(String(flags.shots), `fights-${name}${flags.phone ? '-phone' : ''}.png`), timeout: 60000 }).catch(() => {});
        await wait(900);
      }
      for (const k of ['w', 'a', 'd']) await page.keyboard.up(k);
      await put(start[0], start[1] > 400 ? start[1] - 330 : start[1] + 330);
      await wait(Number(flags.gone ?? 25) * 1000);
      for (let k = 0; k < 12 && (await page.evaluate(`(${f.on})()`)); k++) await wait(5000);
      const still = await page.evaluate(`(${f.on})()`), state = await page.evaluate(() => `${window.__lc.jobs.frame.active} of ${window.__lc.sea.voyage.craft?.kind}`);
      say(`${String(round).padStart(2)} ${name.padEnd(7)} in it page ${most[0]}  card ${most[1]} | gone: page ${web()}  card ${footprint(gpu)}   (${up}, on in ${on} of ${looks} looks${still ? ', STILL ON' : ''}, ${state})`);
    }
    say(`round ${round} over  lives: ${await live()} | then page ${web()}  card ${footprint(gpu)}`);
    if (flags.parts) await parts();
    if (flags.snap && String(flags.at ?? '1,4').split(',').includes(String(round))) {
      const out = fs.openSync(`${flags.snap}-${round}.heapsnapshot`, 'w'), take = ({ chunk }) => fs.writeSync(out, chunk);
      cdp.on('HeapProfiler.addHeapSnapshotChunk', take); await cdp.send('HeapProfiler.takeHeapSnapshot', { reportProgress: false }); cdp.off('HeapProfiler.addHeapSnapshotChunk', take); fs.closeSync(out);
      say(`snapshot ${round}; performance entries ${await page.evaluate(() => performance.getEntries().length)}`);
    }
  }
  for (const [s, n] of threw) console.log(`THREW ${n} times: ${s}`);
} finally { await browser.close().catch(() => {}); server.kill(); }
process.exit(0);
