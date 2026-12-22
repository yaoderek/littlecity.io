// Raiders on a trade route (Home 18, part 2): `?empire=new&ready=route-raided`. Her harbour, a settlement with a pier on the
// beacon's island, two cogs and a frigate. One cog trades between the two with no escort, and a black sloop is out after her.
// WRITTEN: gold; the frigate; the cog halfway along her way; the raider's coming.

import { defineScene } from '@/app/ready/scene';
import { pierOf } from '@/app/lights-ready';
import { launchAll, settle, tellSea, tillDay } from '@/app/ready/harbour-town';
import { HOME } from '@/empire/lights/home/realm';

export default defineScene({
  id: 'route-raided',
  name: 'A trade route raided',
  sees: 'A cog on her way between two harbours of hers, and in half a minute a raider after her: “See” takes the view there. It lies alongside and takes her cargo. On a ship’s card, Trade: send the frigate with her as escort, and the next raider is driven off.',
  from: 'shipyard-town',
  make({ st, state }) {
    launchAll(st, state, ['cog', 'cog']);
    // WRITTEN: a frigate, as if from a bigger yard.
    const s = st.e.snapshot() as { ships: { id: number; kind: string; state: string; startedAt: number; yard: string; route: string | null }[]; nextShip: number };
    s.ships.push({ id: s.nextShip++, kind: 'frigate', state: 'idle', startedAt: 0, yard: s.ships[0]?.yard ?? '', route: null });
    st.e = st.fresh(s);
    tellSea(st);
    tillDay(st);
    const set = settle(st);
    st.grant({ setGold: 1500, setBlocks: 40 });
    tellSea(st);
    const cog = st.e.ships().find((x) => x.kind === 'cog');
    if (set && cog) st.e.realm.send(cog.id, HOME, set.town.id);
    // WRITTEN: the first raider comes thirty seconds from now, once she is out at sea.
    const w = st.e.snapshot() as { content: Record<string, unknown>; played: number };
    w.content['route-raid'] = { raider: null, next: st.play + 30, n: 0 };
    st.e = st.fresh(w);
    tellSea(st);
    const lying = st.e.ships().filter((x) => x.state === 'idle').map((x) => [x.id, 'quay']);
    state.ships = { lying: Object.fromEntries(lying) };
    return { ...pierOf(st), zoom: 2 };
  },
});
