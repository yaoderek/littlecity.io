#!/usr/bin/env node
// (Platform 31) The near sea made in a worker is the very world the page makes itself: a new Empire opened twice on the
// BUILT game, once with workers and once without, and its world compared (blocks, floors, edges, heights, grounds, plan).
//   tools/turn.sh gpu node tools/near-same.mjs --dist <dist> [--seeds 7,12,99]
import { spawn } from 'node:child_process';
import path from 'node:path';
import { launchBrowser } from './lib/browser.mjs';
import { parseArgs, ROOT } from './lib/vite.mjs';

const { flags } = parseArgs(process.argv.slice(2));
const dist = path.resolve(ROOT, flags.dist ?? 'dist');
const port = Number(flags.port ?? 5395);
const server = spawn('npx', ['vite', 'preview', '--outDir', dist, '--port', String(port), '--strictPort', '--host', '127.0.0.1'], { cwd: ROOT, stdio: ['ignore', 'pipe', 'pipe'] });
await new Promise((r) => server.stdout.on('data', (d) => String(d).includes(String(port)) && r()));
const browser = await launchBrowser();
let bad = 0;
try {
  for (const seed of String(flags.seeds ?? '7,12,99').split(',')) {
    const prints = [];
    for (const workers of [true, false]) {
      const ctx = await browser.newContext({ viewport: { width: 800, height: 600 } });
      await ctx.addInitScript((w) => {
        window.localStorage.setItem('lc:welcomed', '1');
        if (!w) window.Worker = undefined;
      }, workers);
      const page = await ctx.newPage();
      await page.goto(`http://127.0.0.1:${port}/?empire=new&seed=${seed}`);
      await page.waitForFunction(() => window.__lc?.world, null, { timeout: 60000 });
      prints.push(
        await page.evaluate(() => {
          let h = 2166136261;
          const mix = (v) => (h = Math.imul(h ^ (v | 0), 16777619));
          const w = window.__lc.world(), t = window.__lc.terrain();
          for (const [k, b] of [...w.blocks].sort((a, b) => a[0] - b[0])) {
            mix(k);
            for (const c of JSON.stringify(b)) mix(c.charCodeAt(0));
          }
          for (const k of [...w.floors.keys()].sort((a, b) => a - b)) mix(k);
          for (const k of [...w.edges.keys()].sort((a, b) => a - b)) mix(k);
          for (let i = 0; i < t.height.length; i++) mix(t.height[i] * 7 + t.material[i]);
          return `${w.blocks.size} blocks, ${h >>> 0}`;
        }),
      );
      await ctx.close();
    }
    const same = prints[0] === prints[1];
    if (!same) bad++;
    console.log(`seed ${seed}: worker ${prints[0]} | page ${prints[1]} ${same ? 'SAME' : 'DIFFERENT'}`);
  }
} finally {
  await browser.close();
  server.kill();
}
process.exit(bad ? 1 : 0);
