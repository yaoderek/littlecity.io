// `?empire=new&ready=moor-in` (Sea 37, Derek 2026-12-22: "Moor animation is hella broken. First it escapes and then
// teleports the ship to the dock"). By day, at the helm of a cog of hers a few columns off a dock of hers, her bow
// toward it: E, and she sails in by herself, lies alongside, her ropes go over, and the view eases out to the town.

import { defineScene } from '@/app/ready/scene';
import { contentOf } from '@/empire/lights/shared/content';
import { headingOf, hullFits } from '@/empire/voyage/sailing';
import fleet from '@/life/lights/fighting/fleet/fleet.rules';
import { inTheDay } from '@/life/lights/fighting/day';
import { homeBerth } from '../scenes';
import { mooringSpots } from './moor-fleet.scene';

/** Columns further out than `mooringSpots` lays her off. */
const FURTHER = 1.5;

export default defineScene({
  id: 'moor-in',
  name: 'Mooring: she sails in',
  sees: 'By day: at the helm of her cog just off a dock, her bow toward it. E: her sails come down, she turns and slides alongside with a soft bump, two ropes go over, then the view eases out to the town and she lies still. W, S or steering gives her back.',
  from: 'fleet',
  make({ st, state, seed, look }) {
    inTheDay(state);
    const f = contentOf(st.e, fleet);
    const me = f?.ships().find((s) => s.kind === 'cog')?.ship as number | undefined;
    const spots = mooringSpots(st, seed);
    if (!f || me === undefined || !spots.length) return look;
    // (On open water further out, her bow in toward the dock.)
    const water = (x: number, z: number): boolean => st.g.terrain.height[Math.floor(x) + Math.floor(z) * st.g.plan.size] !== 0;
    let at: { x: number; z: number; heading: number } | null = null;
    let to = spots[0]!;
    for (const s of spots) {
      const dx = s.off.x - s.along.x, dz = s.off.z - s.along.z, n = Math.hypot(dx, dz) || 1;
      const p = { x: s.off.x + (dx / n) * FURTHER, z: s.off.z + (dz / n) * FURTHER, heading: headingOf(-dx, -dz) };
      if (!hullFits(water, p.x, p.z, p.heading)) continue;
      [at, to] = [p, s];
      break;
    }
    if (!at) return look;
    f.lay(me, at.x, at.z, at.heading);
    const berth = homeBerth(st, seed);
    state.voyage = { x: berth.x, z: berth.z, heading: berth.heading, craft: me, ships: { [String(me)]: at } };
    return { x: (at.x + to.dock.x) / 2, z: (at.z + to.dock.z) / 2, zoom: 2.6, on: 'boat' };
  },
  up: (lc) => void lc.sea?.takeHelm(),
});
