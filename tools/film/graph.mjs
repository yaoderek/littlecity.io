#!/usr/bin/env node
// The opening film's movement, graphed (Look 08): the eye's speed, turn and lens; her place and size on the page; the arms' tips; the waves.
// No browser. Writes <out>.json and draws <out>.png (python3 with matplotlib).
//   node tools/film/graph.mjs --out .context/film/graph [--diff frames.json] [--title "before"]
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { loadModule, parseArgs, ROOT } from '../lib/vite.mjs';
const { flags } = parseArgs(process.argv.slice(2)), out = path.resolve(ROOT, String(flags.out ?? '.context/film/graph'));
fs.mkdirSync(path.dirname(out), { recursive: true });
const { mod, close } = await loadModule('/tools/film/graph.main.ts');
fs.writeFileSync(`${out}.json`, JSON.stringify(mod.sampled()));
await close();
console.log(execFileSync('python3', [path.join(ROOT, 'tools/film/graph.py'), out, String(flags.title ?? ''), String(flags.diff ?? '')], { encoding: 'utf8' }));
process.exit(0);
