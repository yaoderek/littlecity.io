#!/usr/bin/env node
// Do raids still come to one who sails a lot? (Platform 37; no browser, a minute.)  tools/turn.sh heavy node tools/hunt-away.mjs [--hours 4] [--seed 1]
import { loadModule, parseArgs } from './lib/vite.mjs';

const { flags } = parseArgs(process.argv.slice(2));
const { mod, close } = await loadModule('/tools/hunt-away.main.ts');
const hours = Number(flags.hours ?? 4), seed = Number(flags.seed ?? 1);
for (const ship of [false, true]) {
  for (const [out, home] of [[0, 30], [10, 10], [20, 5], [12, 3], [10, 2], [5, 1]]) console.log(mod.away({ out, home, hours, seed, ship }));
  console.log(mod.away({ out: 5, home: 0, hours, seed, ship, left: true }));
}
await close();
process.exit(0);
