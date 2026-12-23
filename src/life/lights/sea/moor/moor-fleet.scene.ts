// `?empire=new&ready=moor-fleet` (Sea 35, Derek 2026-12-20: "when you go towards any shore with a dock, you can click
// E to moor the boat … If it's an unmoored boat, then if it's within some distance of your boat, it will come to your
// boat's aid and join your fleet"). Chapter 6, the fleet scene's town and cogs, by day: at the helm of her first cog a
// few columns off a dock of hers, the ring and the word "Moor" on the water beside it; her second cog moored at
// another of her docks (she stays); her third lying unmoored out on the water (she comes and joins her line). E: she
// sails in alongside by herself and is moored there, and the view eases out to the town.

import { defineScene, type SceneKit } from '@/app/ready/scene';
import { keyX, keyY, keyZ } from '@/core/grid';
import { contentOf } from '@/empire/lights/shared/content';
import { headingOf, hullFits, hullOf } from '@/empire/voyage/sailing';
import { solidOf } from '@/empire/voyage/voyage';
import { EMPIRE_SIZE } from '@/world/big/empire-world';
import fleet from '@/life/lights/fighting/fleet/fleet.rules';
import { homeBerth } from '../scenes';

type Pose = { x: number; z: number; heading: number };

/** Columns: her cog off her dock, the docks apart, the third cog out on the water, how far from home docks are looked for. */
export const MOOR_FLEET = { off: 4.5, apart: 6, out: 12, near: 90 } as const;

/**
 * Her docks near home (a block at the water's level over the water), and for each the poses a cog lies at alongside it (as the
 * voyage lays them: parallel to its open side, her beam off it) and lies off it in open water `off` columns out.
 */
export function mooringSpots(st: SceneKit['st'], seed: number): { dock: { x: number; z: number }; along: Pose; off: Pose }[] {
  const h = st.g.terrain.height, blocks = st.g.world.blocks;
  const atSea: number[] = [];
  const docks: { x: number; z: number }[] = [];
  // (What the voyage takes for a dock: any block at the water's level over the water: a pier's, a quay's, a Dock.)
  for (const c of blocks.keys()) {
    if (keyY(c) !== 0) continue;
    atSea.push(keyX(c) + keyZ(c) * EMPIRE_SIZE);
    if (h[keyX(c) + keyZ(c) * EMPIRE_SIZE] === 0) docks.push({ x: keyX(c), z: keyZ(c) });
  }
  const { solid } = solidOf(EMPIRE_SIZE, h, atSea, st.g.plan.finds.filter((f) => f.kind === 'wreck'));
  const berth = homeBerth(st, seed);
  const [, beam] = hullOf('cog');
  const out: { dock: { x: number; z: number }; along: Pose; off: Pose }[] = [];
  const water = (x: number, z: number): boolean => !solid(x + 0.5, z + 0.5);
  for (const d of docks.sort((a, b) => Math.hypot(a.x - berth.x, a.z - berth.z) - Math.hypot(b.x - berth.x, b.z - berth.z))) {
    if (Math.hypot(d.x - berth.x, d.z - berth.z) > MOOR_FLEET.near) break;
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      if (!water(d.x + dx, d.z + dz)) continue;
      const k = 0.5 + beam / 2 + 0.15;
      const along: Pose = { x: d.x + 0.5 + dx * k, z: d.z + 0.5 + dz * k, heading: headingOf(-dz, dx) };
      const off: Pose = { x: d.x + 0.5 + dx * (k + MOOR_FLEET.off), z: d.z + 0.5 + dz * (k + MOOR_FLEET.off), heading: headingOf(-dz, dx) };
      if (hullFits(solid, along.x, along.z, along.heading) && hullFits(solid, off.x, off.z, off.heading)) out.push({ dock: { x: d.x + 0.5, z: d.z + 0.5 }, along, off });
    }
  }
  return out;
}

export default defineScene({
  id: 'moor-fleet',
  name: 'Mooring and her fleet',
  sees: 'By day: at the helm of her cog a few columns off a dock of hers, the word "Moor" on the water beside it; a second cog moored at another of her docks, a third lying unmoored on the water, which comes to join her. E: she comes alongside and is moored.',
  from: 'fleet',
  make({ st, state, seed, look }) {
    const f = contentOf(st.e, fleet);
    const cogs = f?.ships().filter((s) => s.kind !== 'first').map((s) => s.ship as number) ?? [];
    const spots = mooringSpots(st, seed);
    const mine = spots[0];
    const other = spots.find((s) => Math.hypot(s.dock.x - (mine?.dock.x ?? 0), s.dock.z - (mine?.dock.z ?? 0)) >= MOOR_FLEET.apart);
    if (!f || cogs.length < 3 || !mine || !other) return look;
    const [me, moored, loose] = cogs as [number, number, number];
    f.tie(moored, other.along.x, other.along.z, other.along.heading);
    const dx = mine.off.x - mine.along.x, dz = mine.off.z - mine.along.z, n = Math.hypot(dx, dz) || 1;
    f.lay(loose, mine.off.x + (dx / n) * MOOR_FLEET.out, mine.off.z + (dz / n) * MOOR_FLEET.out, mine.off.heading);
    f.lay(me, mine.off.x, mine.off.z, mine.off.heading);
    const berth = homeBerth(st, seed);
    state.voyage = { x: berth.x, z: berth.z, heading: berth.heading, craft: me, ships: { [String(me)]: { x: mine.off.x, z: mine.off.z, heading: mine.off.heading } } };
    return { x: (mine.off.x + mine.dock.x) / 2, z: (mine.off.z + mine.dock.z) / 2, zoom: 2.6, on: 'boat' };
  },
  up: (lc) => void lc.sea?.takeHelm(),
});
