// Somebody seen working at every staffed producer (Stage 4), for the kinds the base town has nobody at.
// Owner: Work.
//
// The base town already shows the stall's vendor, the shopkeeper, the baker, the miller, the fisher, the
// mowers, the pickers, the smith and the band (src/life/town, L23's jobs). For the rest, while the rules
// staff it (`worker` a door), its worker comes out of her own door, walks over and works there. (Home 12) The
// rules staff every place now: her door is the nearest lived-in home of the place's town (by the walk, else
// along the grid), any home if none is lived in yet, else the place itself (a new town with no home yet):
//
//   paddock      the shepherd at the fence, watching the flock, now and then a wave
//   herb garden  bent over the beds with a basket
//   hives        tending the hives, a honey pot in hand
//   barn         a sack on the shoulder by the door
//   watermill    the miller's man by the door with a sack
//   greenhouse   bent over the beds with a basket
//   quay, port   a crate on the shoulder by the berth
//   inn          the innkeeper on the step, greeting
//
// Shut again (no worker), she walks home and goes in. Caps: 12 at once (6 on a phone, 2 at the rough
// levels), the ones nearest the middle of the view, none past WAKE.

import { CELL_H, keyX, keyY, keyZ, type CellKey } from '@/core/grid';
import { hash } from '@/core/rand';
import type { ProducerKind } from '@/empire/lights-api';
import { defineSystem, type LifeStage } from '@/life/api';
import type { PoseName } from '@/parts/people/pose';
import type { DressingPlan, ShapePlan } from '@/resolve/plan';
import { lifeFocus } from '../../focus';
import type { Load } from '../../people/errand';
import { empireOf, type Producer, type TownEmpire } from '../empire';
import type { Paths } from '../paths';
import { capFor } from '../view';
import { Walker } from '../walker';
import { WAKE } from './carry';
import { workSwitch } from './hooks';
import { pathsOf, syncPaths } from './paths';

/** How each kind is worked: two poses taken in turn, and what is in her hands. */
export const FIGURE: Partial<Record<ProducerKind, { poses: readonly [PoseName, PoseName]; load: Load | null }>> = {
  paddock: { poses: ['look', 'wave'], load: null },
  'herb-garden': { poses: ['tend', 'stand'], load: 'basket' },
  hives: { poses: ['tend', 'look'], load: 'jug' },
  barn: { poses: ['stand', 'tend'], load: 'sack' },
  watermill: { poses: ['stand', 'tend'], load: 'sack' },
  greenhouse: { poses: ['tend', 'stand'], load: 'basket' },
  quay: { poses: ['stand', 'look'], load: 'crate' },
  port: { poses: ['stand', 'look'], load: 'crate' },
  inn: { poses: ['wave', 'chat'], load: null },
};

/** Seconds between her two poses. */
const TURN = 6;
const READ_EVERY = 0.5;

interface Worker {
  key: string;
  kind: ProducerKind;
  w: Walker;
  home: CellKey;
  at: { x: number; y: number; z: number };
  phase: 'out' | 'work' | 'home' | 'gone';
  t: number;
}

interface State {
  stage: LifeStage;
  seed: number;
  empire: TownEmpire | null;
  paths: Paths;
  workers: Map<string, Worker>;
  spare: Walker[];
  again: number;
  seq: number;
}

/** The producers that get a figure: staffed (a door), of a kind in FIGURE, awake, nearest the view first, at most `cap`. */
export function figured(list: readonly Producer[], focus: { x: number; z: number } | null, cap: number): Producer[] {
  const d = (p: Producer): number => (focus ? Math.hypot(keyX(p.at) - focus.x, keyZ(p.at) - focus.z) : 0);
  return list
    .filter((p) => FIGURE[p.kind] && typeof p.worker === 'number')
    .filter((p) => d(p) <= WAKE)
    .sort((a, b) => d(a) - d(b) || (a.key < b.key ? -1 : 1))
    .slice(0, Math.max(0, cap));
}

/** Where she works: beside the producer's place, a little to one side (seeded), on its ground. */
function spotOf(p: Producer): { x: number; y: number; z: number } {
  const a = ((hash(p.at, 'work-spot') % 628) / 100);
  return { x: keyX(p.at) + 0.5 + Math.cos(a) * 0.3, y: keyY(p.at) * CELL_H, z: keyZ(p.at) + 0.5 + Math.sin(a) * 0.3 };
}
const centre = (c: CellKey): { x: number; y: number; z: number } => ({ x: keyX(c) + 0.5, y: keyY(c) * CELL_H, z: keyZ(c) + 0.5 });

function read(st: State): void {
  const want = new Map(figured(st.empire!.producers(), lifeFocus(), capFor(12, 6, 2)).map((p) => [p.key, p] as const));
  for (const [k, wk] of st.workers) {
    if (want.has(k) || wk.phase === 'home' || wk.phase === 'gone') continue;
    wk.phase = 'home';
    wk.w.still = 'stand';
    wk.w.walk(st.paths.way({ x: wk.w.x, z: wk.w.z }, centre(wk.home)));
  }
  for (const [k, p] of want) {
    if (st.workers.has(k)) continue;
    const w = st.spare.pop() ?? new Walker(st.stage, st.seed + 6553 * ++st.seq, 0);
    const home = p.worker as CellKey;
    w.at(centre(home), 0);
    w.load = FIGURE[p.kind]!.load;
    w.still = 'stand';
    const at = spotOf(p);
    w.walk(st.paths.way(centre(home), at));
    st.workers.set(k, { key: k, kind: p.kind, w, home, at, phase: 'out', t: 0 });
  }
}

function step(st: State, dt: number, seconds: number): void {
  for (const [k, wk] of st.workers) {
    wk.t += dt;
    const fig = FIGURE[wk.kind]!;
    if (wk.phase === 'out' && wk.w.arrived) {
      wk.phase = 'work';
      wk.w.face(wk.at.x + 0.6, wk.at.z + 0.6);
    } else if (wk.phase === 'work') {
      const turn = Math.floor((seconds + (hash(st.seed, k) % 100) / 10) / TURN) % 2;
      wk.w.still = fig.poses[turn]!;
    } else if (wk.phase === 'home' && wk.w.arrived) wk.phase = 'gone';
    if (wk.phase === 'gone') {
      wk.w.hide();
      st.spare.push(wk.w);
      st.workers.delete(k);
      continue;
    }
    wk.w.update(dt);
  }
}

function detach(st: State): void {
  for (const wk of st.workers.values()) wk.w.release();
  for (const w of st.spare) w.release();
  st.workers.clear();
  st.spare = [];
}

const states = new WeakMap<LifeStage, State>();

/** Who is at work (tests). */
export function workersOn(stage: LifeStage): readonly { key: string; phase: string; pose: PoseName }[] {
  const st = states.get(stage);
  return st ? [...st.workers.values()].map((w) => ({ key: w.key, phase: w.phase, pose: w.w.still })) : [];
}

export default defineSystem<State>({
  id: 'lights.work.workers',
  order: 47,
  create(ctx) {
    const st: State = { stage: ctx.stage, seed: ctx.seed, empire: null, paths: pathsOf(ctx.stage), workers: new Map(), spare: [], again: 0, seq: 0 };
    states.set(ctx.stage, st);
    return st;
  },
  sync(st, next: { shape: ShapePlan; dressing: DressingPlan | null }) {
    syncPaths(st.stage, next.shape, next.dressing);
    st.again = 0;
  },
  update(st, dt, signals, ctx) {
    if (workSwitch.off) return;
    const empire = empireOf(ctx.stage);
    if (empire !== st.empire) {
      detach(st);
      st.empire = empire;
    }
    if (!empire) return;
    st.again -= dt;
    if (st.again <= 0) {
      st.again = READ_EVERY;
      read(st);
    }
    step(st, dt, signals.time.seconds);
  },
  dispose(st) {
    detach(st);
    states.delete(st.stage);
  },
});
