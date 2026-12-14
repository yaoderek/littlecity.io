// `?empire=new&ready=take-on`: a load taken on at Home's pier (Sea 16d). Chapter 4 (from the trader's scene), the
// first survivor town met and hailed, asking for apples; Home's orchard holding three loads; her pier standing at
// Home (built as the guide marks it when the world has none in reach: seed 12's Home has only a beach berth); the
// boat at the helm five columns off its head, her bow toward it. The pier wears "Take on 10 apples"; E: the plank
// lands on her deck, two of your people carry the crates down the pier into her.

import { defineScene } from '@/app/ready/scene';
import { keyX, keyY, keyZ } from '@/core/grid';
import { GOLD, metTown, offBerth, STANDING } from '../towns/join.scene';
import type { WorldTown } from '@/world/big/empire-world';
import { herPier, homeBerth } from './scenes';

/** How far from Home's berth a Dock already standing counts as her pier (columns). */
const PIER_REACH = 8;

type Snap = Parameters<typeof metTown>[0] & { content: Record<string, Record<string, unknown>> };

export default defineScene({
  id: 'take-on',
  name: 'A load taken on at Home',
  sees: 'Chapter 4 at the helm, five columns off the head of her pier at Home, the first survivor town hailed and asking for apples, three loads of apples in stock. Her pier wears "Take on 10 apples"; E: the plank on her deck, the crates carried down the pier into her.',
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
    // The boat off her pier's head (its last square, out on the water), her bow toward it; else off Home's berth.
    const head = run?.[run.length - 1] ?? near;
    if (!head) return look;
    const at = { ...town, berth: { x: head.x, z: head.z }, x: st.fire.x, z: st.fire.z } as WorldTown;
    return offBerth(kit, at);
  },
  up: (lc) => void lc.sea?.takeHelm(),
});
