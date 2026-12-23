// Raiders on a trade route (Home 18, part 2): `?empire=new&ready=route-raided`. Her harbour, a settlement with a pier on the
// beacon's island, two cogs and a frigate. One cog trades between the two with no escort; the view opens on her, out at sea,
// and a black sloop comes into it a few seconds later. WRITTEN: gold; the frigate; the cog part of the way along; the raider's coming.

import { defineScene } from '@/app/ready/scene';
import { pierOf } from '@/app/lights-ready';
import { launchAll, settle, tellSea, tillDay } from '@/app/ready/harbour-town';
import { contentOf } from '@/empire/lights/shared/content';
import { isTall } from '@/app/ready/fit';
import { tradersOf } from '../routes/route-raid.show';
import routeRaid from '../routes/route-raid.rules';
import { HOME } from '@/empire/lights/home/realm';

/** The view's middle, columns ahead of her: she sails into it, and is caught there. */
const AHEAD = 7;
/** How far along her way the cog is as it opens; seconds till the raider comes, and how many columns off. */
const UNDER = 0.55;
const COMES = 2;
const NEAR = 14;

export default defineScene({
  id: 'route-raided',
  name: 'A trade route raided',
  sees: 'A cog out at sea between two harbours of hers, and a raider’s black sails coming at her. It lies alongside and takes her cargo. Then on her card, Trade: send the frigate with her as escort; the next raider, once she sails again, is driven off.',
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
    // WRITTEN: the next raider as soon as she sails again, robbed by the first (`up`), her escort with her by then.
    const w = st.e.snapshot() as { content: Record<string, unknown>; played: number };
    w.content['route-raid'] = { raider: null, next: st.play + 90, n: 0 };
    st.e = st.fresh(w);
    tellSea(st);
    const lying = st.e.ships().filter((x) => x.state === 'idle').map((x) => [x.id, 'quay']);
    state.ships = { lying: Object.fromEntries(lying), ...(cog ? { under: { [cog.id]: UNDER } } : {}) };
    return { ...pierOf(st), zoom: 2 };
  },
  up({ view, lights }) {
    const raid = lights && contentOf(lights, routeRaid);
    if (!view || !lights || !raid) return;
    const from = performance.now();
    let seen = 0;
    // Once she is drawn under way: the view on her, then a raider a little way off, bearing down.
    const look = (): void => {
      const t = tradersOf(view.stage, lights).find((x) => x.sailing), now = performance.now();
      if (t && !seen) {
        seen = now;
        view.setCamera({ zoom: isTall() ? 1.7 : 3, target: [t.x + Math.sin(t.yaw) * AHEAD, 0.5, t.z + Math.cos(t.yaw) * AHEAD] });
      }
      if (t && now - seen > COMES * 1000 && raid.come(t, NEAR, t.yaw + 0.5)) return;
      if (now - from < 30_000) requestAnimationFrame(look);
    };
    look();
  },
});
