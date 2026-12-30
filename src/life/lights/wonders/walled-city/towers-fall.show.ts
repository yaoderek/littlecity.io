// A tower of the walled city whose foot is shot away goes down, cap, gun and all (World 25, Derek 2026-12-29: "native blocks so you can
// actually feel like you're destroying something"). By the world's own rule (@/world/stands) stone holds on by the stone beside it, so a
// tower on three of its nine columns would stand cracked for ever: here what is left of that level goes too, and the rest comes down by
// that rule. Owner: World.

import { key, SIZE_X, type CellKey } from '@/core/grid';
import type { World } from '@/core/world';
import { defineSystem, type LifeStage } from '@/life/api';
import { mischiefOf } from '@/life/mischief/director';
import { ruinStage } from '@/world/damage';
import { CHART_SIZE } from '@/world/big/chart';
import { ORIGIN } from '../great-lighthouse.plan';
import { STANDS_ON, TOWERS, WALL, WALLED } from './plan';

/** Seconds a tower stands on too little before it goes: seen to crack, then down. */
const CRACK = 0.45;

interface State {
  stage: LifeStage;
  world: World | null;
  /** Towers about to go: what is left of the level that gave, and the seconds till it does. */
  going: { left: CellKey[]; in: number }[];
}

/** What still stands of a tower's lowest broken level, if that is too little to stand on; null: it stands, or is down already. */
export function givesWay(w: World, t: { x: number; z: number }): CellKey[] | null {
  const x0 = ORIGIN.x + t.x - 1, z0 = ORIGIN.z + t.z - 1;
  for (let y = 0; y < WALL.gun; y++) {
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

export default defineSystem<State>({
  id: 'lights.wonders.walled-city.towers',
  order: 45,
  create: (ctx) => ({ stage: ctx.stage, world: null, going: [] }),
  sync(st, next) {
    const w = next.shape.world;
    if (!WALLED || SIZE_X !== CHART_SIZE || w === st.world) return;
    // (Broken before she came: it lies as the save has it.)
    st.world = w;
    st.going = TOWERS.flatMap((t, i) => {
      const left = givesWay(w, t);
      return left ? [{ left, in: st.going.find((g) => g.left[0] === left[0])?.in ?? CRACK + (i % 3) * 0.05 }] : [];
    });
  },
  update(st, dt) {
    if (!st.going.length) return;
    for (const g of st.going) if ((g.in -= dt) <= 0) for (const c of g.left) mischiefOf(st.stage).engine.applyDamage(c, 'blast', 3);
    st.going = st.going.filter((g) => g.in > 0);
  },
});
