// `?empire=new&ready=harbour-full` (World 12): the harbour home grown, seen from above. Chapter 3 with her boat mended
// at her pier, her fire built up to its last level, a shipyard of every tier built on the bay's shore by real edits (as a player builds it: Sea 24's
// `buildTier`), and a ship of every kind built at it and launched (the rules' own calls, paid for: skiff, cog,
// pathfinder, frigate, galleon), lying in the bay; played on to a bright late morning. The camera high over the bay: the C of the island round it, the
// mouth to the open sea, the yard and the fleet inside.
import { defineScene } from '@/app/ready/scene';
// eslint-disable-next-line no-restricted-imports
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
    const yard = st.e.yards()[0];
    if (yard)
      for (const kind of FLEET) {
        const was = new Set(st.e.ships().map((s) => s.id));
        if (!st.e.buildShip(yard.key, kind)) continue;
        const id = st.e.ships().find((s) => !was.has(s.id))?.id;
        for (let i = 0; i < SHIPS[kind].minutes * 60 + 30 && st.e.ships().find((s) => s.id === id)?.state === 'building'; i++) st.tick(1);
      }
    // Played on into the late morning: the ships come to their berths, the day is bright.
    const morning = phaseOfPart('day') ?? 0;
    for (let i = 0; i < 200 && (i < 12 || Math.abs(phaseAt(st.play) - morning) > 0.02); i++) st.tick(5);
    st.grant({ setGold: 2000 });
    st.look();
    const bay = st.g.plan.landing.bay;
    return bay ? { x: bay.x + 0.5 - bay.out.x * 4, z: bay.z + 0.5 - bay.out.z * 4, zoom: Math.min(look.zoom, 0.75) } : look;
  },
});
