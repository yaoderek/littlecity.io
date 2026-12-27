// The sea's steady work (Home 38): `?empire=new&ready=sea-work`. The chapter 5 town with a frigate, two towns met and three
// lighthouses lit (WRITTEN), her frigate at the helm off the home pier; the merchant's boat lies off it with a load.
import { defineScene } from '@/app/ready/scene';
import { launchAll, metTowns, reachOut, tillDay } from '@/app/ready/harbour-town';
import { headingOf } from '@/empire/voyage/sailing';
import { pierOf } from '@/app/lights-ready';
import { EMPIRE_SIZE } from '@/world/big/empire-world';

export default defineScene({
  id: 'sea-work',
  name: 'Work at sea',
  sees: 'At the helm of a frigate off home. The Missions name a merchant’s cargo and a raider with a price on it, and the small chart shows both. Sail to the merchant’s boat and press E: the load is aboard; carry it to the place named, E again, and it pays; a load for home waits there. Sink the raider: its price is paid at once. Barrels and crates lie on the way: sail through them. Each comes again some minutes later.',
  from: 'shipyard-town',
  make({ st, state, look }) {
    const ids = launchAll(st, state, ['cog', 'frigate']);
    const ship = ids[ids.length - 1];
    tillDay(st);
    reachOut(st, 0, 3);
    metTowns(st, 2);
    st.grant({ setGold: 900, setBlocks: 60 });
    // Open water off the pier, her bow toward where the merchant lies.
    const pier = pierOf(st), height = st.g.terrain.height;
    const open = (x: number, z: number): boolean => [-5, 0, 5].every((a) => [-5, 0, 5].every((b) => height[Math.floor(x + a) + Math.floor(z + b) * EMPIRE_SIZE] === 0));
    const at = [30, 26, 34, 22, 38].flatMap((r) => Array.from({ length: 24 }, (_, i) => ({ x: pier.x + Math.sin((i * Math.PI) / 12) * r, z: pier.z + Math.cos((i * Math.PI) / 12) * r }))).find((p) => open(p.x, p.z) && open((p.x + pier.x) / 2, (p.z + pier.z) / 2));
    if (!at || ship === undefined) return look;
    const heading = headingOf(pier.x - at.x, pier.z - at.z);
    state.voyage = { craft: ship, ships: { [String(ship)]: { x: at.x, z: at.z, heading } } };
    state.ships = { lying: Object.fromEntries(st.e.ships().filter((s) => s.id !== ship).map((s) => [s.id, 'quay'])) };
    return { x: at.x, z: at.z, zoom: 2.4, on: 'boat' };
  },
  up: (lc) => void lc.sea?.takeHelm(),
});
