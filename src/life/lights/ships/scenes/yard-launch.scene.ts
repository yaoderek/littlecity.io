// `?empire=new&ready=yard-launch` (Sea 22): a pathfinder a few seconds from her launch. Chapter 5's shipyard of
// pieces (the yard this launch is drawn on: ../yard.system.ts), a pathfinder on its slip 18 seconds short of
// her time from the page's start (the world takes most of it to load) (her mast stepped; WRITTEN: a yard of pieces is found by the life's geometry, so the stage cannot order
// her through the rules; she is written in as the rules keep a ship building, at the key the life finds the yard
// by): she slides down the ways, splashes in, her name on a cream plate over her and "<name> · Take her helm?" at
// the bottom (E or a click takes it). The camera stays where it is.
import { defineScene } from '@/app/ready/scene';
import { findPieceYards } from '@/empire/lights/sea/yard';
import { SHIPS } from '@/empire/lights/sea/tuning';
import { EMPIRE_SIZE } from '@/world/big/empire-world';

export const LAUNCH_IN = 18;

export default defineScene({
  id: 'yard-launch',
  name: 'A pathfinder launched',
  sees: 'The shipyard with a pathfinder on the slip, mast stepped: a few seconds in she slides down the ways and splashes in, her name on a cream plate over her and “<name> · Take her helm?” at the bottom; E or a click on it takes her helm.',
  from: 'shipyard-town',
  make({ st, look }) {
    const height = st.g.terrain.height;
    const water = (x: number, z: number): boolean => x >= 0 && z >= 0 && x < EMPIRE_SIZE && z < EMPIRE_SIZE && height[x + z * EMPIRE_SIZE] === 0;
    const yard = findPieceYards(st.b.world, water)[0];
    if (!yard || yard.slip < SHIPS.pathfinder.slip) return look;
    // WRITTEN: her price paid (the gold left), and her on the slip since her time less LAUNCH_IN.
    st.grant({ setGold: 600 });
    const s = st.e.snapshot() as { ships: { id: number; kind: string; state: string; startedAt: number; yard: string; route: null }[]; nextShip: number };
    s.ships.push({ id: s.nextShip++, kind: 'pathfinder', state: 'building', startedAt: st.clock - (SHIPS.pathfinder.minutes * 60 - LAUNCH_IN) * 1000, yard: yard.key, route: null });
    st.e = st.fresh(s as unknown as Record<string, unknown>);
    st.look();
    return look;
  },
});
