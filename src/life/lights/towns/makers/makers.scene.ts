// `?empire=new&ready=makers` (Sea 54): the two buildings of a trader's plans and a Smithy, each about to finish what it makes.
import { defineScene } from '@/app/ready/scene';
import { launchAll, metTowns, reachOut, tellSea, tillDay } from '@/app/ready/harbour-town';
import { keyX, keyZ } from '@/core/grid';
import { lotFor, setDown } from '@/app/ready/works-lots';

export default defineScene({
  id: 'makers',
  name: 'Buildings that make things for your ships',
  sees: 'The Fireworks workshop and the Chart house stand in the town, and a Smithy by them. Within twenty seconds each finishes what it makes, a line for each: a rocket and a kraken spear in your store, an area marked on your map. Rest the pointer on one: what it earns, what it makes and how many lie in store.',
  from: 'shipyard-town',
  make({ st, state }) {
    launchAll(st, state, ['cog', 'frigate']);
    tillDay(st);
    reachOut(st, 1, 2);
    metTowns(st, 2);
    tellSea(st);
    // WRITTEN: both plans bought of traders; what each is making, nearly done.
    const s = st.e.snapshot() as Record<string, unknown> & { content?: Record<string, unknown> };
    s.content = { ...s.content, stall: { at: {}, sold: [], plans: ['rocketworks', 'charthouse'] }, makers: { at: { rocketworks: 292, smithy: 466, charthouse: 582 }, first: [] } };
    st.e = st.fresh(s);
    for (const kind of ['rocketworks', 'charthouse'] as const) setDown(st, kind, st.fire);
    // A Smithy: a house of one storey, two long, against a short tower, on a free lot.
    const lot = lotFor(st, 'rocketworks', st.fire.x, st.fire.z);
    if (lot) {
      const at = [lot.house, ...lot.yard].map((c) => ({ x: keyX(c), z: keyZ(c) })), row = at.filter((c) => c.x === at[0]!.x).length === 3 ? at.filter((c) => c.x === at[0]!.x) : at.filter((c) => c.z === at[0]!.z);
      for (const [i, c] of row.entries()) st.b.stack(i < 2 ? 'house' : 'tower', c.x, c.z, { floors: i < 2 ? 1 : 2, w: 1, d: 1 });
      st.look();
    }
    st.grant({ setGold: 900, setBlocks: 60 });
    tellSea(st);
    return { ...st.fire, zoom: 2.6 };
  },
});
