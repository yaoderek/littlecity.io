// The Quarry (Home 19b): `?empire=new&ready=quarry`. The chapter 2 town, then three of them bought and laid as the build bar
// lays them, side by side along one rock face at their three levels, and the gold in hand for one more to place.

import { fitView, isTall } from '@/app/ready/fit';
import { defineScene } from '@/app/ready/scene';
import { layWorks, lotFor } from '@/app/ready/works-lots';
import { key } from '@/core/grid';
import { beachKeepOff } from '@/life/lights/home/market/spot';
import { EMPIRE_SIZE } from '@/world/big/empire-world';
import { applyEdit, canApply } from '@/world/world';

/** The face's length and the bare ground before and under it, in columns. */
const WIDE = 9, DEEP = 5, ROCK = 2;
let round: [number, number, number][] = [];

export default defineScene({
  id: 'quarry',
  name: 'The Quarry',
  sees: 'By the town: three Quarries along a rock face at levels 1, 2 and 3 (a gantry, then the treadwheel crane). Click one for its card. Pick the Quarry on the build bar and place it at the rock: it turns to the face by itself, and costs gold.',
  from: 'town',
  make({ st }) {
    st.grant({ gold: 20000, blocks: 200 });
    while (st.feedFire());
    st.look();
    // WRITTEN: the lit land has no long rock face, so one is raised (the land tools do it in play), along the north of the nearest open ground, its trees felled.
    const beach = beachKeepOff(st.g.terrain, st.g.plan.landing, st.seed);
    const at = ((): { x: number; z: number; h: number } => {
      const near: [number, number][] = [];
      for (let dz = -26; dz <= 26; dz++) for (let dx = -26; dx <= 26; dx++) near.push([Math.floor(st.fire.x) + dx, Math.floor(st.fire.z) + dz]);
      near.sort((a, b) => Math.hypot(a[0] + WIDE / 2 - st.fire.x, a[1] + DEEP / 2 - st.fire.z) - Math.hypot(b[0] + WIDE / 2 - st.fire.x, b[1] + DEEP / 2 - st.fire.z));
      // (Clear of the town's houses if there is such a place, so none hides it.)
      const beside = (x: number, z: number): boolean => {
        for (let i = -3; i < WIDE + 4; i++) for (let k = -2; k < DEEP + 4; k++) if (st.b.onTerrain(x + i, z + k) > st.b.ground(x + i, z + k) && st.b.world.blocks.get(key(x + i, st.b.ground(x + i, z + k), z + k))?.kind !== 'tree') return true;
        return false;
      };
      for (const alone of [true, false]) for (const [x, z] of near) {
        const h = st.b.ground(x, z);
        let bare = h > 0;
        for (let i = 0; i < WIDE && bare; i++)
          for (let k = 0; k < DEEP && bare; k++)
            bare = st.b.ground(x + i, z + k) === h && (st.b.world.blocks.get(key(x + i, h, z + k))?.kind ?? 'tree') === 'tree' && !st.b.world.floors.has(key(x + i, h, z + k)) &&
              st.field.clear(x + i, z + k) && !beach.some((o) => Math.hypot(x + i + 0.5 - o.x, z + k + 0.5 - o.z) < o.r + 1) && Math.hypot(x + i + 0.5 - st.fire.x, z + k + 0.5 - st.fire.z) > 3;
        if (bare && !(alone && beside(x, z))) return { x, z, h };
      }
      throw new Error('quarry: no bare ground for its rock');
    })();
    for (let i = 0; i < WIDE; i++)
      for (let k = 0; k < DEEP; k++) {
        const cell = key(at.x + i, at.h, at.z + k);
        if (st.b.world.blocks.has(cell)) st.b.world = applyEdit(st.b.world, st.g.terrain, { type: 'eraseBlock', cell });
      }
    const up = Array.from({ length: WIDE * ROCK }, (_, i) => at.x + (i % WIDE) + (at.z + Math.floor(i / WIDE)) * EMPIRE_SIZE);
    for (let i = 0; i < 3; i++) {
      const e = { type: 'land', up, down: [] } as const;
      if (canApply(st.b.world, st.g.terrain, e).ok) st.b.world = applyEdit(st.b.world, st.g.terrain, e);
    }
    st.look();
    const pts: [number, number][] = [];
    for (const level of [1, 2, 3]) {
      const x = at.x + 1 + (level - 1) * 3, lot = lotFor(st, 'quarry', x, at.z + ROCK, { reach: 0 });
      if (!lot) throw new Error('quarry: it does not go at the face');
      const k = layWorks(st, lot);
      for (let l = 1; l < level; l++) st.e.growWork(k);
      pts.push([x, at.z + ROCK]);
    }
    st.tick(65);
    st.grant({ setGold: st.e.specials().find((x) => x.piece === 'quarry')!.price + 200, setBlocks: 30 });
    round = pts.flatMap(([x, z]) => [[x - 1, 0.6, z + 2.5], [x + 2, 0.6, z + 2.5], [x + 0.5, 4.4, z]] as [number, number, number][]);
    return { x: at.x + 4.5, z: at.z + ROCK + 1, zoom: 3 };
  },
  up({ view }) {
    if (view && isTall()) fitView(view, round, { left: 14, right: 62, top: 76, bottom: 230 });
  },
});
