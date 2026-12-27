#!/usr/bin/env node
// Old saves in today's build (Platform 37), without a browser. Keep the older build beside this one (`git archive <commit>`
// into a folder of its own, node_modules linked), its LANDING read from the environment.
//   LANDING=7 node <old>/tools/hunt-old-saves.mjs make <folder> --scenes earning-town,turn-it --seeds 7,3   writes saves as it wrote them
//   node <old>/tools/hunt-old-saves.mjs open <folder> --as old        each opened by that build
//   node tools/hunt-old-saves.mjs open <folder> --as new [--against old] [--play 60]   by this one: laid beside, then played and opened again twice
import fs from 'node:fs';
import path from 'node:path';
import v8 from 'node:v8';
import zlib from 'node:zlib';
import { loadModule, parseArgs } from './lib/vite.mjs';

const { flags, positional } = parseArgs(process.argv.slice(2)), [mode, folder] = positional;
fs.mkdirSync(folder, { recursive: true });
const write = (f, x) => fs.writeFileSync(path.join(folder, f), zlib.gzipSync(v8.serialize(x), { level: 1 })), read = (f) => v8.deserialize(zlib.gunzipSync(fs.readFileSync(path.join(folder, f))));
const { mod, close } = await loadModule('/tools/hunt-old-saves.main.ts');
const few = (l) => `${l.length}${l.length ? `: ${l.slice(0, 4).join(' ; ')}` : ''}`;
const inMap = (a, b) => [...new Set([...a.keys(), ...b.keys()])].filter((k) => a.get(k) !== b.get(k)).map((k) => `${k % 1024 | 0} ${a.get(k)} -> ${b.get(k)}`);
const inList = (a, b) => { const out = []; for (let i = 0; i < Math.max(a?.length ?? 0, b?.length ?? 0); i++) if (a[i] !== b[i]) out.push(`${i % 1024},${(i / 1024) | 0} ${a[i]} -> ${b[i]}`); return out; };
const inTree = (a, b, at = '') => (typeof a !== 'object' || typeof b !== 'object' || !a || !b ? (Object.is(a, b) || (a ?? null) === (b ?? null) ? [] : [`${at} ${JSON.stringify(a)?.slice(0, 60)} -> ${JSON.stringify(b)?.slice(0, 60)}`]) : [...new Set([...Object.keys(a), ...Object.keys(b)])].flatMap((k) => inTree(a[k], b[k], `${at}.${k}`)));
const beside = (a, b, parts) => { for (const p of parts) { const d = a[p] instanceof Map ? inMap(a[p], b[p]) : ArrayBuffer.isView(a[p]) ? inList(a[p], b[p]) : inTree(a[p], b[p]); if (d.length) console.log(`   ${p.padEnd(9)} ${few(d)}`.slice(0, 420)); } };
if (mode === 'make')
  for (const scene of String(flags.scenes).split(',')) for (const seed of String(flags.seeds ?? 7).split(',')) {
    const f = `${process.env.LANDING ?? 'x'}-${scene}-${seed}.save`;
    try { const r = await mod.make(scene, Number(seed), Number(flags.play ?? 20)); write(f, r); console.log(`${f}: ${r.blocks.length} blocks, landing ${r.state.landing}, gold ${Math.round(r.state.empire.gold)}, ships ${r.state.empire.ships?.length}`); } catch (e) { console.log(`${f}: not made: ${String(e.stack).split('\n').slice(0, 3).join(' | ')}`); }
  }
else
  for (const f of fs.readdirSync(folder).filter((q) => q.endsWith('.save') && (!flags.only || new RegExp(flags.only).test(q))).sort()) {
    const rec = read(f);
    try {
      const is = await mod.open(rec);
      write(f.replace('.save', `.${flags.as}`), is);
      console.log(`${f}: landing ${is.landing}, hers ${is.hers.size}, gold ${Math.round(is.empire?.gold ?? 0)}, ships ${is.empire?.ships?.length ?? 0}${is.fresh ? ', BEGUN ANEW' : ''}${is.say.length ? `, says ${is.say}` : ''}`);
      if (flags.against) beside(read(f.replace('.save', `.${flags.against}`)), is, ['fresh', 'say', 'landing', 'height', 'material', 'shelf', 'blocks', 'floors', 'edges', 'land', 'hers', 'empire', 'voyage', 'seen', 'plan']);
      if (flags.play && !is.fresh) {
        const { told, kept } = await mod.again(rec, Number(flags.play));
        for (let i = 1; i < told.length; i++) { console.log(`  opened again, ${i}: gold ${Math.round(told[i - 1].empire.gold)} -> ${Math.round(told[i].empire.gold)}${kept.length > 2 ? `, kept ${kept}` : ''}`); beside(told[i - 1], told[i], ['fresh', 'say', 'landing', 'height', 'material', 'blocks', 'floors', 'edges', 'land', 'hers', 'voyage', 'plan']); const s = (t) => JSON.stringify(t.empire.ships.map((q) => [q.id, q.kind])); if (s(told[i - 1]) !== s(told[i])) console.log(`   ships ${s(told[i - 1])} -> ${s(told[i])}`); }
      }
    } catch (e) { console.log(`${f}: THREW ${String(e.stack).split('\n').slice(0, 5).join(' | ')}`); }
  }
await close();
process.exit(0);
