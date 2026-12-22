// The market post (Home 18): `?empire=new&ready=market-post`. The chapter 2 town with a pier: the post's tag by the
// pier, gold and Blocks for it in hand and a good many over, so the price can be seen to lean both ways and drift home.

import { defineScene } from '@/app/ready/scene';
import { keyX, keyZ } from '@/core/grid';
import type { Stage } from '@/app/lights-ready';
import { EMPIRE_SIZE } from '@/world/big/empire-world';
import { beachKeepOff, postSpot } from '@/life/lights/home/market/spot';

/** A pier of three Docks out from the shore nearest the fire, where there is none yet. */
export function pier(st: Stage): void {
  if (st.e.producers().some((p) => p.kind === 'pier')) return;
  const h = st.g.terrain.height, size = EMPIRE_SIZE;
  const at = (x: number, z: number): number => h[x + z * size] ?? 0;
  let best: [number, number][] | null = null, bd = Infinity;
  for (let z = st.fire.z - 24; z <= st.fire.z + 24; z++)
    for (let x = st.fire.x - 24; x <= st.fire.x + 24; x++)
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
        if (at(x, z) !== 1) continue;
        const run = [1, 2, 3].map((i): [number, number] => [x + dx * i, z + dz * i]);
        // Open water all round the run, and past its end.
        if (!run.every(([a, b], i) => [-1, 0, 1].every((k) => (i === 0 && k !== 0) || at(a + dz * k, b + dx * k) === 0)) || at(x + dx * 5, z + dz * 5) !== 0) continue;
        if (run.some(([a, b]) => !st.field.clear(a, b))) continue;
        const d = Math.hypot(x - st.fire.x, z - st.fire.z);
        if (d < bd) [bd, best] = [d, run];
      }
  for (const [x, z] of best ?? []) st.b.block('dock', x, 0, z);
  st.look();
}

export default defineScene({
  id: 'market-post',
  name: 'The market post',
  sees: 'By the pier, the tag of the market post with its price: click it, and the stall goes up with its scales. Click the post: buy and sell Blocks, and watch the arrow and the scales tip as you do.',
  from: 'town',
  make({ st, look }) {
    pier(st);
    st.grant({ setGold: 1500, setBlocks: 60 });
    const { shape } = st.look();
    const c = postSpot(shape.world, shape.facts.terrain, st.e.producers(), null, beachKeepOff(st.g.terrain, st.g.plan.landing, st.seed));
    return c === null ? look : { x: keyX(c) + 0.5, z: keyZ(c) + 0.5, zoom: 3.4 };
  },
});
