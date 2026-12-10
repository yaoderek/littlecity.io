#!/usr/bin/env node
// node tools/edit-cost.mjs [scene,scene] [--edits 12] [--check] [--cpu-prof]
//
// What a house placed by the landing costs in Node in the prepared Empire scenes (default `town,chains`), part
// by part: the resolve, the shell's look after the edit (lights, field, the rules' see), the dressing, the
// rules' look at it, the mist field (tools/edit-cost.main.ts). With --check, fails (exit 1) when a part's
// median is over its budget (docs/lights/requests/perf.md: the edit and its frame at or under 20 ms in the page,
// of which these parts may take what BUDGET says, with a margin for a busy machine).

import { loadModule, parseArgs } from './lib/vite.mjs';

/** ms, medians, per part and for all of them (Perf owner, 2026-12-10). */
export const BUDGET = { resolve: 6, look: 3, dress: 6, dressed: 2, mist: 2, all: 16 };

const { flags, positional } = parseArgs(process.argv.slice(2));
const scenes = (positional[0] ?? 'town,chains').split(',');
const { mod, close } = await loadModule('/tools/edit-cost.main.ts');
let code = 0;
try {
  const out = mod.main(scenes, Number(flags.edits ?? 12), (l) => console.log(l));
  if (flags.check) {
    for (const r of out) {
      for (const [part, budget] of Object.entries(BUDGET)) {
        const m = mod.median(part === 'all' ? r.total : r.ms[part]);
        if (m > budget) {
          console.log(`OVER BUDGET: ${r.scene} ${part} ${m.toFixed(2)} ms (budget ${budget})`);
          code = 1;
        }
      }
    }
    if (!code) console.log('within budget');
  }
} catch (err) {
  console.error(err);
  code = 1;
} finally {
  await close();
}
process.stdout.write('', () => process.exit(code));
