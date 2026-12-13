// The Red Fort stormed, by the rules: `?empire=new&ready=squads-fort` (order 09a). Two cogs lie off the Red
// Sails' fort, picked: spears aboard each, ladders aboard one. Its garrison: 16 men behind a timber wall and a
// gate. `Land here` on the beach below the gate, then pick the squads and `Storm the gate`: two spears win four
// times in five (ground.sizing.test.ts), the ladders over the wall sooner.

import { defineScene } from '@/app/ready/scene';
import { contentOf } from '@/empire/lights/shared/content';
import { headingOf } from '@/empire/voyage/sailing';
import { standInFort } from '@/life/lights/battle/fort';
import fleet from '../fleet/fleet.rules';
import { abreast, homePier } from '../fleet/scenes';
import { groundOf, writeSquads } from './scenes';

export default defineScene({
  id: 'squads-fort',
  name: 'Squads against the Red Fort',
  sees: "Two cogs off the Red Sails' fort, picked: spears aboard each, ladders aboard one. Its 16 men stand behind a timber wall and a gate. Land them on the beach and storm the gate.",
  from: 'fleet',
  make({ st, seed, look }) {
    const site = standInFort(st.g.plan, st.g.terrain.height);
    if (!site) return look;
    const cogs = (st.e.snapshot() as { ships: { id: number; kind: string }[] }).ships.filter((x) => x.kind === 'cog').slice(0, 2);
    if (cogs.length < 2) return look;
    // WRITTEN: spears aboard each cog, ladders aboard the second.
    writeSquads(st, [
      { kind: 'spears', state: 'aboard', ship: cogs[0]!.id },
      { kind: 'spears', state: 'aboard', ship: cogs[1]!.id },
      { kind: 'ladders', state: 'aboard', ship: cogs[1]!.id },
    ]);
    homePier(st, seed);
    const f = contentOf(st.e, fleet);
    if (!f) return look;
    const h = headingOf(site.beach.x - site.anchorage.x, site.beach.z - site.anchorage.z);
    const spots = abreast(st, site.anchorage.x, site.anchorage.z, h, 2, 3);
    cogs.forEach((c, i) => spots[i] && f.lay(c.id, spots[i]!.x, spots[i]!.z, h));
    f.drop();
    for (const c of cogs) f.add(c.id);
    groundOf(st)?.lay('red-fort', site.beacon, 16, 'timber', { x: site.gate.x, z: site.gate.z });
    return { ...look, x: (site.anchorage.x + site.gate.x) / 2, z: (site.anchorage.z + site.gate.z) / 2 };
  },
});
