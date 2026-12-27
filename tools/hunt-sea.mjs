#!/usr/bin/env node
// Is the sea of a new game sound? (Platform 37; no browser.)  node tools/hunt-sea.mjs --seeds 1,2,3 [--seconds 120 (0: only what lies still) | --boats first,ironclad [--every 6]]
/* global performance */
import { loadModule, parseArgs } from './lib/vite.mjs';

const { flags } = parseArgs(process.argv.slice(2));
const { mod, close } = await loadModule('/tools/hunt-sea.main.ts');
if (flags.at) { const [x, z] = String(flags.at).split(',').map(Number); await mod.map(Number(flags.seeds ?? 7), x, z, Number(flags.round ?? 14), (l) => console.log(l)); await close(); process.exit(0); }
for (const s of String(flags.seeds ?? 7).split(',')) {
  const t = performance.now();
  console.log(`── start ${s}`);
  try { if (flags.boats) await mod.boats(Number(s), String(flags.boats), Number(flags.every ?? 6), (l) => console.log(l)); else await mod.sea(Number(s), Number(flags.seconds ?? 120), (l) => console.log(l)); } catch (e) { console.log(`THREW ${String(e.stack).split('\n').slice(0, 6).join(' | ')}`); }
  console.log(`   (${((performance.now() - t) / 1000).toFixed(0)} s)`);
}
await close();
process.exit(0);
