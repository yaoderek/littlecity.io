/* global setTimeout */
// What a page's process is made of, printed (tools/memory-fights.mjs, tools/memory-battle.mjs): macOS's list of what is really touched, each
// worker's own heap before and after a collection, and what the browser's allocators were asked for.
import { execFileSync } from 'node:child_process';

export async function partsOf(browser, ctx, page, footprint) {
  const procs = (await (await browser.newBrowserCDPSession()).send('SystemInfo.getProcessInfo')).processInfo;
  const own = await ctx.newCDPSession(page), worlds = new Map(), waits = new Map();
  let asked = 0;
  const tell = (sessionId, method) => new Promise((r) => { const id = ++asked; waits.set(id, r); own.send('Target.sendMessageToTarget', { sessionId, message: JSON.stringify({ id, method, params: {} }) }).catch(() => r(null)); setTimeout(() => r(null), 8000); });
  own.on('Target.attachedToTarget', (e) => worlds.set(e.sessionId, e.targetInfo.url.split('/').pop().replace(/-.*/, '')));
  own.on('Target.detachedFromTarget', (e) => worlds.delete(e.sessionId));
  own.on('Target.receivedMessageFromTarget', (e) => { const m = JSON.parse(e.message); waits.get(m.id)?.(m.result); waits.delete(m.id); });
  await own.send('Target.setAutoAttach', { autoAttach: true, waitForDebuggerOnStart: false, flatten: false });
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
  return parts;
}
