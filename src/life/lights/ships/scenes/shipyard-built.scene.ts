// `?empire=new&ready=shipyard-built` (Sea 34): a shipyard grown to level 3 with two ships of hers. Chapter 3, her boat
// mended at her pier, a yard of three tiers by real edits near the fire (./tiers.ts: the slip of four Docks, the small
// house behind it, the slip run out to six), a skiff and a cog built at it and launched (WRITTEN: on the slip since
// long enough ago, as harbour-full writes its fleet), 1,200 gold: the skiff, the cog and the pathfinder build there
// (the pathfinder 1,000 gold short), the frigate's tile locked with "Needs a dock along the shore" and "Show me", the
// galleon's "Needs shipyard level 5". No card open.
import { defineScene } from '@/app/ready/scene';
import { herPier, tellSea } from '@/life/lights/sea/scenes';
import { SHIPS } from '@/empire/lights/sea/tuning';
import { buildTier, siteLook } from './tiers';

const FLEET = ['skiff', 'cog'] as const;

export default defineScene({
  id: 'shipyard-built',
  name: 'A shipyard at level 3, two ships',
  sees: 'A shipyard of three tiers (slip of six Docks, a small house) with a skiff and a cog of hers lying off it, 1,200 gold, nothing open: click it for the skiff, cog and pathfinder to build, the frigate locked with “Show me”.',
  from: 'voyage',
  make({ st, seed, look }) {
    tellSea(st);
    if (!st.e.boat.pier) herPier(st, seed);
    st.grant({ setGold: 4000, setBlocks: 100 });
    const site = buildTier(st, 3);
    if (!site) throw new Error('shipyard-built: no place near home for a shipyard of three tiers');
    st.look();
    const yard = st.e.yards()[0];
    if (yard) {
      // WRITTEN: each ship's price paid and her time on the slip long past; the next tick launches her.
      const s = st.e.snapshot() as { ships: { id: number; kind: string; state: string; startedAt: number; yard: string; route: null }[]; nextShip: number; gold: number };
      for (const kind of FLEET) {
        s.ships.push({ id: s.nextShip++, kind, state: 'building', startedAt: st.clock - (SHIPS[kind].minutes * 60 + 5) * 1000, yard: yard.key, route: null });
        s.gold -= SHIPS[kind].price;
      }
      st.e = st.fresh(s as unknown as Record<string, unknown>);
      st.look();
      st.tick(1);
    }
    st.grant({ setGold: 1200, setBlocks: 60 });
    st.look();
    const at = siteLook(site, 1.5);
    return { x: at.x, z: at.z, zoom: Math.max(look.zoom, 2) };
  },
});
