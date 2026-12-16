#!/usr/bin/env node
// node tools/edit-cost.mjs [scene,scene] [--edits 12] [--check] [--prof <dir>] [--alloc <dir>] [--land]
//
// (Platform 19) --land: the Dig tool's dabs along a row beside the fire instead of houses (`fresh` is a new game).
//
// What a house placed by the landing costs in Node in the prepared Empire scenes (default `town,chains`), part
// by part: the resolve, the shell's look after the edit (lights, field, the rules' see), the dressing, the
// rules' look at it, the mist field (tools/edit-cost.main.ts). With --check, fails (exit 1) when a part's
// median is over its budget (docs/lights/requests/perf.md: the edit and its frame at or under 20 ms in the page,
// of which these parts may take what BUDGET says, with a margin for a busy machine). With --prof, a CPU profile
// of the measured edits only (not the scene's making) is written to <dir>/<scene>.cpuprofile; with --alloc, a
// sampled allocation profile to <dir>/<scene>.heapprofile.

import fs from 'node:fs';
import inspector from 'node:inspector';
import path from 'node:path';
import { loadModule, parseArgs } from './lib/vite.mjs';

/**
 * Budgets, ms of CPU in Node, medians over the edits (Perf owner, 2026-12-10). The page runs the same code about
 * a third faster, so these hold the page's target (docs/lights/requests/perf.md): the edit's own parts (resolve,
 * look) within a 20 ms edit and its frame, the dressing alone in a frame of its own (handed on to the next,
 * src/app/main.ts), the rules' look at it in the frame after, with room for a busy machine.
 */
export const BUDGET = { resolve: 9, look: 6, dress: 36, dressed: 4, mist: 2, all: 52 };

const { flags, positional } = parseArgs(process.argv.slice(2));
const scenes = (positional[0] ?? 'town,chains').split(',');
const { mod, close } = await loadModule('/tools/edit-cost.main.ts');
let code = 0;
try {
  let hooks = {};
  if (flags.prof) {
    const session = new inspector.Session();
    session.connect();
    // (The in-process inspector answers at once, on this thread: each call is done before the next edit.)
    const post = (m, p, then) => session.post(m, p ?? {}, (e, r) => {
      if (e) throw e;
      then?.(r);
    });
    hooks = {
      start: () => {
        post('Profiler.enable');
        post('Profiler.setSamplingInterval', { interval: 200 });
        post('Profiler.start');
      },
      stop: (scene) =>
        post('Profiler.stop', {}, ({ profile }) => {
          fs.mkdirSync(String(flags.prof), { recursive: true });
          fs.writeFileSync(path.join(String(flags.prof), `${scene}.cpuprofile`), JSON.stringify(profile));
        }),
    };
  }
  if (flags.alloc) {
    // Where the measured edits allocate (sampled): written to <dir>/<scene>.heapprofile.
    const session = new inspector.Session();
    session.connect();
    const post = (m, p, then) => session.post(m, p ?? {}, (e, r) => {
      if (e) throw e;
      then?.(r);
    });
    hooks = {
      start: () => post('HeapProfiler.startSampling', { samplingInterval: 4096, includeObjectsCollectedByMajorGC: true, includeObjectsCollectedByMinorGC: true }),
      stop: (scene) =>
        post('HeapProfiler.stopSampling', {}, ({ profile }) => {
          fs.mkdirSync(String(flags.alloc), { recursive: true });
          fs.writeFileSync(path.join(String(flags.alloc), `${scene}.heapprofile`), JSON.stringify(profile));
        }),
    };
  }
  const out = mod.main(scenes, Number(flags.edits ?? 12), (l) => console.log(l), hooks, !!flags.land);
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
