#!/usr/bin/env node
// Do raids still come to one who sails a lot? (Platform 37; no browser, a minute.)
//   tools/turn.sh heavy node tools/hunt-away.mjs [--hours 4] [--seeds 1,2,3,4] [--paces 0.3333,0.5]
import { loadModule, parseArgs } from './lib/vite.mjs';

const { flags } = parseArgs(process.argv.slice(2));
const { mod, close } = await loadModule('/tools/hunt-away.main.ts');
const hours = Number(flags.hours ?? 4), seeds = String(flags.seeds ?? '1,2,3,4').split(',').map(Number), paces = String(flags.paces ?? '0.3333').split(',').map(Number);
const span = (l) => { const f = (n) => (Number.isFinite(n) ? String(Math.round(n)) : 'never'), a = Math.min(...l), b = Math.max(...l); return f(a) === f(b) ? f(a) : `${f(a)}-${f(b)}`; };
for (const pace of paces) {
  console.log(`── the clock at ${pace} while she is away; ${hours} h, starts ${seeds.join()}`);
  for (const [out, home, left] of [[0, 30], [10, 10], [20, 5], [12, 3], [10, 2], [5, 1], [5, 0, true]]) {
    const all = seeds.flatMap((seed) => [false, true].map((ship) => mod.away({ out, home, hours, seed, ship, left, pace }))), of = (k) => span(all.map((w) => w[k]));
    console.log(`${left ? 'left at sea' : out ? `${out} / ${home}` : 'always home'}`.padEnd(12), `first ${of('first')} min; ${of('raids')} raids (turned back ${of('back')}) in ${of('homes')} homecomings, in the very next one ${of('running')} times; soonest ${of('soonest')} s after she is back; begun while away ${of('struckOut')}`);
  }
}
await close();
process.exit(0);
