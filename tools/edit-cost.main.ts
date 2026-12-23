// The Node half of `node tools/edit-cost.mjs` (Perf owner, docs/lights/requests/perf.md): what a house placed by
// the landing costs in a prepared Empire scene, part by part, without a browser. The scene is opened as the
// shell opens it (src/app/lights-ready.ts readyBoot, the game's district resolver, runLights), then a house is
// placed at free cells nearest the fire, one at a time, and each part the shell runs for an edit is timed:
//
//   resolve   the game's edit: canApply, applyEdit, the district resolver's update (the shape)
//   look      the shell's `update` after the edit: the lights, the field, the rules' see()
//   dress     the resolver's poll (the dressing), the frame after
//   dressed   the shell's `dressed`: the rules' see() with the dressing
//   mist      the view's mist field made again round what changed (mistFieldPatch, revealOf)
//
// Timed on this thread's CPU clock where Node has one (24 here and on the gate), so a busy machine does not
// move the numbers much; the page runs the same code about a third faster than Node does here.
// Life's sync and the drawing need the page (.context/perf/edit.mjs); these are the parts that can be timed
// here. Returns the medians and the worst of each part over the edits.

import { setMapSize, key } from '@/core/grid';
import type { Edit } from '@/core/world';
import { createGame } from '@/app/game';
import { readyBoot } from '@/app/lights-ready';
import { runLights, skyNow } from '@/app/lights';
import { mistField, mistFieldPatch, revealOf } from '@/render/mist';
import { layerEdits } from '@/world/over';
import { setBuildGate } from '@/world/world';
import { districtsDressed, districtsShaped } from '@/resolve/districts';

export const PARTS = ['resolve', 'look', 'dress', 'dressed', 'mist'] as const;
export type Part = (typeof PARTS)[number];

export interface SceneCost {
  scene: string;
  edits: number;
  /** ms per edit for each part, in order. */
  ms: Record<Part, number[]>;
  /** The edit and its frame: every part. */
  total: number[];
  /** (Platform 19) Districts whose shape was worked out, and dressed, for each edit. */
  shaped: number[];
  dressedN: number[];
}

const NOW = 1_800_000_000_000;

const thread = (process as { threadCpuUsage?: () => { user: number; system: number } }).threadCpuUsage?.bind(process);
/**
 * Milliseconds on this thread's CPU clock (process.threadCpuUsage): the work, without the turns other jobs on a
 * shared machine take meanwhile (tests/helpers/cost.ts). Wall time where Node has no thread clock.
 */
const clockMs = (): number => {
  if (!thread) return performance.now();
  const u = thread();
  return (u.user + u.system) / 1000;
};
/** True when the parts are timed on this thread's CPU clock. */
export const cpuClock = thread !== undefined;

/** Called once the warm-up edits are done, and after the last edit (a profiler, tools/edit-cost.mjs --prof). */
export interface Hooks {
  start?(scene: string): void;
  stop?(scene: string): void;
}

/**
 * (Platform 19) `land`: instead of houses, the Dig tool's dabs (a one-column brush) along a row of dry columns
 * beside the fire, one a dab, as a drag across the ground does.
 */
export function measure(scene: string, edits = 12, warm = 3, hooks: Hooks = {}, land = false): SceneCost {
  const boot = readyBoot(new URLSearchParams(`empire=new&ready=${scene}`), NOW, []);
  let clock = NOW + 300;
  // (Platform 33) As the page does once its world is made (src/app/main.ts): edits are laid over, not copied.
  layerEdits(true);
  const game = createGame({ world: boot.world, terrain: boot.terrain }, { show: () => {} });
  const run = runLights(boot, game.world, game.shape, () => {}, () => clock);
  const first = game.poll();
  if (first) run.dressed(game.world, first.shape, first.dressing);
  let phase = (boot.state.sky as { phase: number } | undefined)?.phase ?? 0.3;
  for (let i = 0; i < 8; i++) {
    clock += 250;
    phase = (phase + 0.25 / 480) % 1;
    const k = skyNow(phase);
    run.empire.sky(k.part, k.progress);
    run.frame(0.25);
  }
  // The view's mist, as setMist keeps it.
  const size = run.field.size;
  let mistBytes = run.field.bytes.slice();
  let mistNow = mistField(size, mistBytes);
  let mistLights = run.lights.map((l) => ({ ...l }));

  // Free cells nearest the fire where a house may go, each with room round it.
  const fire = boot.plan.landing.fire;
  const height = boot.terrain.height;
  const cand: { x: number; z: number; h: number; d: number }[] = [];
  for (let dz = -14; dz <= 14; dz++)
    for (let dx = -14; dx <= 14; dx++) {
      const x = Math.round(fire.x) + dx, z = Math.round(fire.z) + dz;
      const h = height[x + z * size]!;
      if (h) cand.push({ x, z, h, d: Math.hypot(dx, dz) });
    }
  cand.sort((a, b) => a.d - b.d);
  const used: [number, number][] = [];
  const digs = cand.filter((c) => c.h >= 2);
  let dug = 0;
  const next = (): Edit | null => {
    if (land) {
      for (; dug < digs.length; dug++) {
        const c = digs[dug]!;
        const e: Edit = { type: 'land', up: [], down: [c.x + c.z * size] };
        if (!game.can(e).ok) continue;
        dug++;
        return e;
      }
      return null;
    }
    for (const c of cand) {
      if (used.some((u) => Math.abs(u[0] - c.x) <= 1 && Math.abs(u[1] - c.z) <= 1)) continue;
      const e: Edit = { type: 'placeBlock', cell: key(c.x, c.h, c.z), kind: 'house', color: 'auto', from: null };
      if (!game.can(e).ok) continue;
      used.push([c.x, c.z]);
      return e;
    }
    return null;
  };

  const ms: Record<Part, number[]> = { resolve: [], look: [], dress: [], dressed: [], mist: [] };
  const total: number[] = [];
  const shaped: number[] = [], dressedN: number[] = [];
  for (let i = 0; i < edits + warm; i++) {
    const e = next();
    if (!e) break;
    if (i === warm) hooks.start?.(scene);
    const s0 = districtsShaped(), d0 = districtsDressed();
    const t0 = clockMs();
    const ok = game.edit(e).ok;
    const t1 = clockMs();
    if (!ok) throw new Error('the edit was refused');
    run.update(game.world, game.shape);
    const t2 = clockMs();
    const ready = game.poll();
    const t3 = clockMs();
    if (ready) run.dressed(game.world, ready.shape, ready.dressing);
    const t4 = clockMs();
    const f = run.field;
    if (f.version >= 0) {
      const bytes = f.bytes;
      mistNow = mistFieldPatch(size, bytes, mistBytes, mistNow);
      revealOf(size, mistBytes, bytes, mistLights, run.lights);
      mistBytes = bytes.slice();
      mistLights = run.lights.map((l) => ({ ...l }));
    }
    const t5 = clockMs();
    clock += 700;
    run.frame(0.016);
    if (i < warm) continue;
    ms.resolve.push(t1 - t0);
    ms.look.push(t2 - t1);
    ms.dress.push(t3 - t2);
    ms.dressed.push(t4 - t3);
    ms.mist.push(t5 - t4);
    total.push(t5 - t0);
    shaped.push(districtsShaped() - s0);
    dressedN.push(districtsDressed() - d0);
  }
  hooks.stop?.(scene);
  run.dispose();
  setBuildGate(null);
  setMapSize(48);
  return { scene, edits: total.length, ms, total, shaped, dressedN };
}

export const median = (xs: readonly number[]): number => (xs.length ? [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)]! : NaN);

export function main(scenes: readonly string[], edits: number, log: (line: string) => void, hooks: Hooks = {}, land = false): SceneCost[] {
  const out: SceneCost[] = [];
  for (const s of scenes) {
    const r = measure(s, edits, 3, hooks, land);
    out.push(r);
    log(`${s} (${r.edits} ${land ? 'dabs of Dig' : 'houses'} by the landing): median / worst ms${cpuClock ? ' of CPU' : ''}; districts shaped ${r.shaped.join(',')}, dressed ${r.dressedN.join(',')}`);
    for (const p of PARTS) log(`  ${p.padEnd(8)} ${median(r.ms[p]).toFixed(2).padStart(7)} / ${Math.max(...r.ms[p]).toFixed(2)}`);
    log(`  ${'all'.padEnd(8)} ${median(r.total).toFixed(2).padStart(7)} / ${Math.max(...r.total).toFixed(2)}`);
  }
  return out;
}
