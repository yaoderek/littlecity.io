#!/usr/bin/env node
// The hunt (Platform 37): plays the Empire's rules at random, headless, and says what broke. No browser.
//   tools/turn.sh heavy node tools/hunt.mjs town hard-fight --seed 1 --runs 3 --seconds 300 [--wild]
import { performance } from 'node:perf_hooks';
import { loadModule, parseArgs } from './lib/vite.mjs';

const { flags, positional } = parseArgs(process.argv.slice(2));
const { mod, close } = await loadModule('/tools/hunt.main.ts');
const err = console.error;
console.error = (...a) => err('  console:', ...a.map((x) => String(x?.stack ?? x).slice(0, 300)));
const all = new Map();
for (const scene of positional.length ? positional : ['town'])
  for (let i = 0; i < Number(flags.runs ?? 1); i++) {
    const seed = Number(flags.seed ?? 1) + i, t = performance.now();
    try {
      const r = await mod.hunt({ scene, seed, seconds: Number(flags.seconds ?? 240), wild: !!flags.wild });
      console.log(`${scene} seed ${seed}: ${r.found.length} found, gold ${r.gold}, played ${r.played}, ${((performance.now() - t) / 1000).toFixed(1)} s`);
      for (const f of r.found) {
        const id = `${f.kind}: ${f.what}`.replace(/\d+(\.\d+)?/g, '#').slice(0, 170);
        if (all.has(id)) continue;
        all.set(id, 1);
        console.log(`  ${f.kind} at ${f.at}: ${f.what.slice(0, 700)}\n     after ${f.last.join(', ').slice(0, 300)}`);
      }
    } catch (e) {
      console.log(`${scene} seed ${seed}: did not run: ${e.stack?.split('\n').slice(0, 6).join('\n')}`);
    }
  }
await close();
process.exit(0);
