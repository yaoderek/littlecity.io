// `?empire=new&ready=moor-crowded` (Sea 37). By day, the home pier with her other ships moored along it: at the helm of
// a cog of hers just off it. E: she sails in to the room that is left, clear of every hull.

import { defineScene } from '@/app/ready/scene';
import { contentOf } from '@/empire/lights/shared/content';
import { deepestIn, headingOf, HULL, hullOf, type HullBox } from '@/empire/voyage/sailing';
import fleet from '@/life/lights/fighting/fleet/fleet.rules';
import { inTheDay } from '@/life/lights/fighting/day';
import { homeBerth } from '../scenes';
import { mooringSpots } from './moor-fleet.scene';

/** Her others are moored within so many columns of the dock she is off; so far apart. */
const NEAR = 9, APART = 0.5;

export default defineScene({
  id: 'moor-crowded',
  name: 'Mooring: a crowded pier',
  sees: 'By day: at the helm of her cog off the home pier, her other ships moored along it. E: she sails in to the room that is left and lies there, touching none of them.',
  from: 'fleet',
  make({ st, state, seed, look }) {
    inTheDay(state);
    const f = contentOf(st.e, fleet);
    const cogs = f?.ships().filter((s) => s.kind === 'cog').map((s) => s.ship as number) ?? [];
    const spots = mooringSpots(st, seed);
    if (!f || cogs.length < 3) return look;
    const berth = homeBerth(st, seed);
    const [long, beam] = hullOf('cog');
    const box = (p: { x: number; z: number; heading: number }): HullBox => ({ ...p, long: long + APART, beam: beam + APART });
    const taken: HullBox[] = [{ x: berth.x, z: berth.z, heading: berth.heading, long: HULL[0], beam: HULL[1] }];
    const free = spots.filter((s) => deepestIn(box(s.along), taken) <= 0);
    // The spot she is to have: one with room for two others by it, and her own water off it.
    for (const mine of free) {
      const by: HullBox[] = [...taken, box(mine.along), box(mine.off)];
      const others: typeof spots = [];
      for (const s of free) {
        if (others.length === 2) break;
        if (Math.hypot(s.dock.x - mine.dock.x, s.dock.z - mine.dock.z) > NEAR || deepestIn(box(s.along), by) > 0) continue;
        others.push(s);
        by.push(box(s.along));
      }
      if (others.length < 2) continue;
      const [me, ...rest] = cogs as [number, number, number];
      rest.slice(0, 2).forEach((c, i) => f.tie(c, others[i]!.along.x, others[i]!.along.z, others[i]!.along.heading));
      const at = { ...mine.off, heading: headingOf(mine.along.x - mine.off.x, mine.along.z - mine.off.z) };
      f.lay(me, at.x, at.z, at.heading);
      state.voyage = { x: berth.x, z: berth.z, heading: berth.heading, craft: me, ships: { [String(me)]: at } };
      return { x: (at.x + mine.dock.x) / 2, z: (at.z + mine.dock.z) / 2, zoom: 2.6, on: 'boat' };
    }
    return look;
  },
  up: (lc) => void lc.sea?.takeHelm(),
});
