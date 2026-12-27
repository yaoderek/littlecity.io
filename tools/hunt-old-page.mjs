#!/usr/bin/env node
/* global setTimeout, indexedDB, atob */
// Old saves on the page itself (Platform 37): each written into the browser's own shelf as an older build wrote it (made by hunt-old-saves.mjs),
// opened as she would open it, played some seconds, left and opened again. Her pieces, the ground under them, ships and gold, side by side.
//   tools/turn.sh gpu node tools/hunt-old-page.mjs <folder> --only '^(2|7|10)-' [--seconds 12] [--shots .context/old-page]
import fs from 'node:fs';
import path from 'node:path';
import v8 from 'node:v8';
import zlib from 'node:zlib';
import { launchBrowser } from './lib/browser.mjs';
import { parseArgs, startServer } from './lib/vite.mjs';

const { flags, positional } = parseArgs(process.argv.slice(2)), folder = positional[0], wait = (ms) => new Promise((go) => setTimeout(go, ms));
if (flags.shots) fs.mkdirSync(String(flags.shots), { recursive: true });
const server = await startServer(), browser = await launchBrowser();
for (const f of fs.readdirSync(folder).filter((q) => q.endsWith('.save') && (!flags.only || new RegExp(flags.only).test(q)))) {
  const rec = v8.deserialize(zlib.gunzipSync(fs.readFileSync(path.join(folder, f)))), said = [], page = await (await browser.newContext({ viewport: { width: 1280, height: 800 } })).newPage();
  page.on('pageerror', (e) => said.push(`threw: ${String(e?.stack ?? e).split('\n').slice(0, 5).join(' | ')}`));
  page.on('console', (m) => m.type() === 'error' && said.push(`console: ${m.text().slice(0, 400)}`));
  await page.route('**/src/empire/lights/shared/content.ts*', async (r) => { const got = await r.fetch(), was = await got.text(); await r.fulfill({ response: got, body: was.replace(/(function installContent\([^)]*\)\s*\{)/, '$1 globalThis.__ctx = ctx;') }); });
  const base = rec.state.empire.baseSeq, laid = rec.state.empire.laid ?? [];
  const up = async () => { await page.goto(`${server.url}/?empire=1`, { waitUntil: 'load', timeout: 200000 }); await page.waitForFunction(() => window.__ctx && window.__lc?.lights && window.__lc.costs().length > 60, null, { timeout: 200000 }); };
  const is = () => page.evaluate(([from, lots]) => {
    const w = window.__lc.game.world, h = window.__lc.game.terrain.height, s = window.__ctx.s, size = Math.sqrt(h.length), hers = [];
    for (const [c, b] of w.blocks) if (b.seq >= from && !lots.some(([a, z]) => b.seq >= a && b.seq < z)) hers.push(`${c} ${b.kind} ${b.color} ${b.rot} ${b.ruin ?? 0}`);
    return { hers: hers.sort(), size, blocks: w.blocks.size, gold: s.gold, ships: s.ships.map((q) => `${q.id} ${q.kind}`).join(), says: [...document.querySelectorAll('[class*=toast],[class*=notice]')].map((e) => e.textContent).filter(Boolean).slice(0, 3) };
  }, [base, laid]);
  try {
    await page.route('**/blank-for-hunt', (r) => r.fulfill({ contentType: 'text/html', body: '<title>.</title>' }));
    await page.goto(`${server.url}/blank-for-hunt`);
    const { seen, ...rest } = rec;
    await page.evaluate(async ([r, b64]) => {
      const seenOf = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
      await new Promise((go, no) => { const o = indexedDB.open('little-city-lights', 1); o.onupgradeneeded = () => o.result.createObjectStore('empires', { keyPath: 'id' }); o.onerror = no; o.onsuccess = () => { const t = o.result.transaction('empires', 'readwrite'); t.objectStore('empires').put({ ...r, seen: seenOf }); t.oncomplete = () => { o.result.close(); go(); }; t.onerror = no; }; });
    }, [rest, globalThis.Buffer.from(seen).toString('base64')]);
    const was = rec.blocks.filter((b) => b[4] >= base && !laid.some(([a, z]) => b[4] >= a && b[4] < z)).map((b) => `${b[0]} ${b[1]} ${b[2]} ${b[3]} ${b[6] ?? 0}`).sort();
    await up();
    const a = await is();
    await wait(1500);
    if (flags.shots) await page.screenshot({ path: `${flags.shots}/${f.replace('.save', '')}-a.jpg`, type: 'jpeg', quality: 70 });
    await wait(Number(flags.seconds ?? 12) * 1000);
    const b = await is();
    await up();
    const c = await is();
    await wait(1500);
    if (flags.shots) await page.screenshot({ path: `${flags.shots}/${f.replace('.save', '')}-b.jpg`, type: 'jpeg', quality: 70 });
    const apart = (x, y) => { const s = new Set(y); return x.filter((q) => !s.has(q)); }, ships = rec.state.empire.ships.map((q) => `${q.id} ${q.kind}`).join();
    const lost = [...apart(was, a.hers), ...apart(b.hers, c.hers)], more = [...apart(a.hers, was), ...apart(c.hers, b.hers)];
    if (lost.length || more.length) said.push(`pieces lost ${lost.slice(0, 5)}, come ${more.slice(0, 5)}`);
    if (a.ships !== ships || b.ships !== c.ships) said.push(`ships ${ships} | ${a.ships} | ${b.ships} | ${c.ships}`);
    if (Math.abs(b.gold - c.gold) > 60 || a.gold < rec.state.empire.gold - 1) said.push('gold');
    console.log(`${said.length ? 'BAD ' : 'ok  '}${f}: her pieces ${was.length}, ${a.hers.length}, ${c.hers.length}; gold ${[rec.state.empire.gold, a.gold, b.gold, c.gold].map(Math.round).join(', ')}; ships ${c.ships || 'none'}; ${a.says.join(' / ')}`);
  } catch (e) { console.log(`did not run: ${f}: ${String(e).split('\n')[0]}`); }
  for (const s of new Set(said)) console.log(`   !! ${s}`);
  await page.context().close();
}
await browser.close();
await server.close();
process.exit(0);
