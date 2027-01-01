// A tower of the walled city whose foot is shot away goes down, cap, gun and all (World 25, Derek 2026-12-29: "native blocks so you can
// actually feel like you're destroying something"). By the world's own rule (@/world/stands) stone holds on by the stone beside it, so a
// tower on three of its nine columns would stand cracked for ever: here what is left of that level goes too, and the rest comes down by
// that rule. So with the wall: a stub of it left standing in the water crumbles, for a bomb on its walk must open it as a ball at its foot
// does; and the row of houses on the quay behind goes with the piece of wall it leans on, or she would stick in the gap. Owner: World.

import { key, SIZE_X, type CellKey } from '@/core/grid';
import type { World } from '@/core/world';
import { defineSystem, type LifeStage } from '@/life/api';
import { mischiefOf } from '@/life/mischief/director';
import { ruinStage } from '@/world/damage';
import { CHART_SIZE } from '@/world/big/chart';
import { deltaBetween } from '@/world/delta';
import { ORIGIN } from '../great-lighthouse.plan';
import { WALLED } from './plan';
import { ALL_TOWERS, RINGS, type RingId, rowColumns, STANDS_ON, STUB, wallColumns } from './whole';

/** Seconds a tower stands on too little before it goes: seen to crack, then down. */
const CRACK = 0.45;

interface State {
  stage: LifeStage;
  world: World | null;
  /** Towers and stubs of wall about to go: what is left of the level that gave, and the seconds till it does. */
  going: { left: CellKey[]; in: number }[];
}

/** What still stands of a tower's lowest broken level, if that is too little to stand on; null: it stands, or is down already. */
export function givesWay(w: World, t: { x: number; z: number; ring: RingId }): CellKey[] | null {
  const x0 = ORIGIN.x + t.x - 1, z0 = ORIGIN.z + t.z - 1;
  for (let y = 0; y < RINGS[t.ring].gun; y++) {
    const left: CellKey[] = [];
    let had = 0;
    for (let i = 0; i < 9; i++) {
      const c = key(x0 + (i % 3), y, z0 + Math.floor(i / 3)), b = w.blocks.get(c);
      if (b?.kind !== 'marble') continue;
      had++;
      if (ruinStage(b.ruin) < 3) left.push(c);
    }
    // (Not a tower where a town of hers stands in its place, nor what an old save left of one.)
    if (had < 9) return null;
    if (left.length <= STANDS_ON) return left.length ? left : null;
  }
  return null;
}

/** What still stands of a column of the wall, if that is a stub; null: it stands, or is down already. */
export function stubOf(w: World, c: { x: number; z: number; ring: RingId }): CellKey[] | null {
  const left: CellKey[] = [];
  for (let y = 0; y < RINGS[c.ring].top; y++) {
    const cell = key(ORIGIN.x + c.x, y, ORIGIN.z + c.z), b = w.blocks.get(cell);
    if (b?.kind !== 'marble') return null;
    if (ruinStage(b.ruin) < 3) left.push(cell);
  }
  return left.length && left.length <= STUB ? left : null;
}
/** The quay under a house of the row, if the wall it leaned on is down; null: it stands, or is gone. */
export function rowOf(w: World, r: ReturnType<typeof rowColumns>[number]): CellKey[] | null {
  const foot = (c: { x: number; z: number }): CellKey => key(ORIGIN.x + c.x, 0, ORIGIN.z + c.z), b = w.blocks.get(foot(r.at));
  if (b?.kind !== 'marble' || ruinStage(b.ruin) === 3) return null;
  return r.on.every((c) => ruinStage(w.blocks.get(foot(c))?.ruin) === 3) ? [foot(r.at)] : null;
}
let columns: ReturnType<typeof wallColumns> | null = null;
let rows: ReturnType<typeof rowColumns> | null = null;

export default defineSystem<State>({
  id: 'lights.wonders.walled-city.towers',
  order: 45,
  create: (ctx) => ({ stage: ctx.stage, world: null, going: [] }),
  sync(st, next) {
    const w = next.shape.world;
    if (!WALLED || SIZE_X !== CHART_SIZE || w === st.world) return;
    const since = st.world && deltaBetween(st.world, w), marble = (c: CellKey): boolean => [st.world!, w].some((v) => v.blocks.get(c)?.kind === 'marble');
    if (since && !since.cells.some(marble)) return void (st.world = w);
    st.world = w;
    const was = new Map(st.going.map((g) => [g.left[0]!, g.in]));
    st.going = [...ALL_TOWERS.map((t) => givesWay(w, t)), ...(columns ??= wallColumns()).map((c) => stubOf(w, c)), ...(rows ??= rowColumns()).map((r) => rowOf(w, r))].flatMap((left) => (left ? [{ left, in: was.get(left[0]!) ?? CRACK }] : []));
  },
  update(st, dt) {
    if (!st.going.length) return;
    for (const g of st.going) if ((g.in -= dt) <= 0) for (const c of g.left) mischiefOf(st.stage).engine.applyDamage(c, 'blast', 3);
    st.going = st.going.filter((g) => g.in > 0);
  },
});
