#!/usr/bin/env node
// A ship comes under a guarded place's guns: what becomes of her (Fighting 45; no browser).
//   node tools/arrive.mjs [--places star-fortress,sea-wall] [--boats first,skiff,frigate] [--ways lies,close,turns5,turns10,in] [--runs 3] [--seed 7]
import { loadModule, parseArgs } from './lib/vite.mjs';
const { flags } = parseArgs(process.argv.slice(2)), list = (v, d) => String(v ?? d).split(',');
const { mod, close } = await loadModule('/tools/arrive.main.ts');
await mod.arrive(Number(flags.seed ?? 7), list(flags.boats, 'first,skiff,frigate'), list(flags.ways, 'lies,close,turns5,turns10,in'), flags.places ? list(flags.places) : null, Number(flags.runs ?? 3), (l) => console.log(l));
await close();
process.exit(0);
