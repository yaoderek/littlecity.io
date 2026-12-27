#!/usr/bin/env node
// Do raids work on the land of new games? (Platform 37; no browser.)  tools/turn.sh heavy node tools/hunt-raids.mjs --seeds 1,2,3 [--scene earning-town]
/* global performance */
import { loadModule, parseArgs } from './lib/vite.mjs';

const { flags } = parseArgs(process.argv.slice(2));
const { mod, close } = await loadModule('/tools/hunt-raids.main.ts');
for (const s of String(flags.seeds ?? 7).split(',')) {
  const t = performance.now();
  console.log(`── start ${s}`);
  try { await mod.raids(Number(s), String(flags.scene ?? 'earning-town'), (l) => console.log(l)); } catch (e) { console.log(`THREW ${String(e.stack).split('\n').slice(0, 6).join(' | ')}`); }
  console.log(`   (${((performance.now() - t) / 1000).toFixed(0)} s)`);
}
await close();
process.exit(0);
