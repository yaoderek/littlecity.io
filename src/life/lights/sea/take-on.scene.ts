// `?empire=new&ready=take-on`: a load taken on at Home's pier (Sea 16d). Chapter 4 (from the trader's scene), the
// first survivor town met and hailed, asking for apples; Home's orchard holding three loads; her pier standing at
// Home (built as the guide marks it when the world has none in reach: seed 12's Home has only a beach berth); the
// boat at the helm off its head (five columns, or further out where she has room to come round), her bow toward it. The pier wears "Take on 10 apples"; E: the plank
// lands on her deck, two of your people carry the crates down the pier into her.

import { defineScene, type SceneKit } from '@/app/ready/scene';
import { keyX, keyY, keyZ } from '@/core/grid';
import { headingOf, hullFits } from '@/empire/voyage/sailing';
import { solidOf } from '@/empire/voyage/voyage';
import { GOLD, metTown, offBerth, STANDING } from '../towns/join.scene';
import { EMPIRE_SIZE, type WorldTown } from '@/world/big/empire-world';
import { herPier, homeBerth } from './scenes';

/** How far from Home's berth a Dock already standing counts as her pier (columns). */
const PIER_REACH = 8;

/**
 * (Sea 16f) The boat off her pier's head, her bow toward it, where her hull can come round whichever way: five
 * columns out if there is room, else further out (seed 12: the pier stands up a creek four or five columns wide, and
 * five off its head she lies wedged between its banks, held up turning when E brings her in). None: `offBerth`'s.
 */
function offPier(kit: SceneKit, town: WorldTown): SceneKit['look'] {
  const { st, state } = kit;
  const atSea: number[] = [];
  for (const c of st.g.world.blocks.keys()) if (keyY(c) === 0) atSea.push(keyX(c) + keyZ(c) * EMPIRE_SIZE);
  const { solid } = solidOf(EMPIRE_SIZE, st.g.terrain.height, atSea);
  const bx = town.berth.x + 0.5, bz = town.berth.z + 0.5;
  const out = Math.atan2(bz - town.z, bx - town.x);
  const roomy = (x: number, z: number): boolean => {
    for (let h = 0; h < 360; h += 15) if (!hullFits(solid, x, z, h)) return false;
    return true;
  };
  for (let off = 5; off <= 10; off++)
    for (const turn of [0, 15, -15, 30, -30, 45, -45, 60, -60]) {
      const a = out + (turn * Math.PI) / 180;
      const x = bx + Math.cos(a) * off, z = bz + Math.sin(a) * off;
      if (!roomy(x, z)) continue;
      state.voyage = { x, z, heading: headingOf(bx - x, bz - z) };
      return { x: (x + bx) / 2, z: (z + bz) / 2, zoom: 2.4, on: 'boat' };
    }
  return offBerth(kit, town);
}

type Snap = Parameters<typeof metTown>[0] & { content: Record<string, Record<string, unknown>> };

export default defineScene({
  id: 'take-on',
  name: 'A load taken on at Home',
  sees: 'Chapter 4 at the helm, five columns or more off the head of her pier at Home (where she has room to come round), the first survivor town hailed and asking for apples, three loads of apples in stock. Her pier wears "Take on 10 apples"; E: the plank on her deck, the crates carried down the pier into her.',
  from: 'trader',
  make(kit) {
    const { st, seed, look } = kit;
    const town = st.g.plan.towns?.[0];
    if (!town) return look;
    // Her pier: a Dock of the world's within reach of Home's berth, else the run the guide marks, built (as the boat
    // scenes build it, Sea 16b). (Seed 12: the town's pier is laid nowhere near her berth, which is a beach.)
    const b = homeBerth(st, seed);
    let near: { x: number; z: number } | null = null;
    for (const [c, k] of st.b.world.blocks) {
      if (k.kind !== 'dock' || keyY(c) !== 0) continue;
      const x = keyX(c), z = keyZ(c);
      if (Math.hypot(x + 0.5 - b.x, z + 0.5 - b.z) <= PIER_REACH && (!near || Math.hypot(x - b.x, z - b.z) < Math.hypot(near.x - b.x, near.z - b.z))) near = { x, z };
    }
    const run = near ? null : herPier(st, seed);
    // WRITTEN: the town met and hailed, her apples not yet given; one orchard's three loads over what each keeps.
    const snap = st.e.snapshot() as unknown as Snap;
    snap.gold = GOLD;
    metTown(snap, town.id, STANDING, []);
    const orchard = st.e.producers().find((p) => p.kind === 'orchard') ?? st.e.producers()[0];
    const home = (snap.content['@home'] ??= {}) as { stock?: Record<string, Record<string, number>> };
    const stock = (home.stock ??= {});
    for (const r of Object.values(stock)) if ((r.apples ?? 0) > 10) r.apples = 10;
    if (orchard) stock[orchard.key] = { ...stock[orchard.key], apples: 13 };
    st.e = st.fresh(snap as unknown as Record<string, unknown>);
    st.look();
    // The boat off her pier's head (its last square, out on the water), with room to come round, her bow toward it.
    const head = run?.[run.length - 1] ?? near;
    if (!head) return look;
    const at = { ...town, berth: { x: head.x, z: head.z }, x: st.fire.x, z: st.fire.z } as WorldTown;
    return offPier(kit, at);
  },
  up: (lc) => void lc.sea?.takeHelm(),
});
