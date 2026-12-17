// `?empire=new&ready=harbour-full` (World 12): the harbour home grown, seen from above. Chapter 3 with her boat mended
// at her pier, her fire built up to its last level, a shipyard of every tier built on the bay's shore by real edits
// (as a player builds it: Sea 24's `buildTier`), a ship of every kind built at it and launched (skiff, cog,
// pathfinder, frigate, galleon), lying in the bay; a bright late morning. The camera high over the bay: the C of the
// island round it, the mouth to the open sea, the yard and the fleet inside.
import { defineScene } from '@/app/ready/scene';
import { phaseAt, phaseOfPart } from '@/app/lights-ready';
import { herPier, tellSea } from '@/life/lights/sea/scenes';
import { buildTier } from '@/life/lights/ships/scenes/tiers';
import { SHIPS } from '@/empire/lights/sea/tuning';

const FLEET = ['skiff', 'cog', 'pathfinder', 'frigate', 'galleon'] as const;

export default defineScene({
  id: 'harbour-full',
  name: 'The harbour home, grown',
  sees: 'From above: the island’s C round its bay, the mouth open to the sea; on the bay’s shore a shipyard of every tier, and a ship of every kind built there riding in the bay.',
  from: 'voyage',
  make({ st, seed, look }) {
    tellSea(st);
    if (!st.e.boat.pier) herPier(st, seed);
    st.grant({ setGold: 20000, setBlocks: 120 });
    // Her fire built up to its last level (the rules' price): its light over the whole bay.
    while (st.feedFire());
    if (!buildTier(st, 5)) throw new Error('harbour-full: no place by the fire for a shipyard of every tier');
    st.look();
    // A ship of every kind on the yard's slip since long enough ago (WRITTEN: her price paid; the rules keep a ship
    // building as here), launched by the next tick.
    const yard = st.e.yards()[0];
    if (yard) {
      const s = st.e.snapshot() as { ships: { id: number; kind: string; state: string; startedAt: number; yard: string; route: null }[]; nextShip: number; gold: number };
      for (const kind of FLEET) {
        s.ships.push({ id: s.nextShip++, kind, state: 'building', startedAt: st.clock - (SHIPS[kind].minutes * 60 + 5) * 1000, yard: yard.key, route: null });
        s.gold -= SHIPS[kind].price;
      }
      st.e = st.fresh(s as unknown as Record<string, unknown>);
      st.look();
      st.tick(1);
    }
    // On to a bright late morning (WRITTEN: the hours between skipped, as an absence is), the ships at their berths.
    const morning = phaseOfPart('day') ?? 0, loop = 1 / ((phaseAt(1) - phaseAt(0) + 1) % 1);
    const skip = ((((morning - phaseAt(st.play)) % 1) + 1) % 1) * loop;
    st.play += skip;
    st.clock += skip * 1000;
    st.tick(1);
    st.grant({ setGold: 2000 });
    st.look();
    const bay = st.g.plan.landing.bay;
    return bay ? { x: bay.x + 0.5 - bay.out.x * 4, z: bay.z + 0.5 - bay.out.z * 4, zoom: Math.min(look.zoom, 0.75) } : look;
  },
});
