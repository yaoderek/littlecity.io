// The Red Fort stormed, by the rules: `?empire=new&ready=squads-fort` (order 09a; order 11: she leads). At the helm
// of her first boat off the Red Sails' fort, two cogs in her line: spears aboard each, ladders aboard one. Its
// garrison: 16 men behind a timber wall and a gate. E lands them on the beach below the gate and they storm it by
// themselves: two spears win four times in five (ground.sizing.test.ts), the ladders over the wall sooner.

import { defineScene } from '@/app/ready/scene';
import { contentOf } from '@/empire/lights/shared/content';
import { headingOf } from '@/empire/voyage/sailing';
import { standInFort } from '@/life/lights/battle/fort';
import fleet from '../fleet/fleet.rules';
import { abreast, astern, atTheHelm, homePier } from '../fleet/scenes';
import { groundOf, writeSquads } from './scenes';

export default defineScene({
  id: 'squads-fort',
  name: 'Squads against the Red Fort',
  sees: "At the helm off the Red Sails' fort, two cogs in her line: spears aboard each, ladders aboard one. Its 16 men stand behind a timber wall and a gate. E lands the squads on the beach and they storm the gate by themselves.",
  from: 'fleet',
  make(kit) {
    const { st, seed, look } = kit;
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
    const h = headingOf(site.beach.x - site.anchorage.x, site.beach.z - site.anchorage.z);
    const [me] = abreast(st, site.anchorage.x, site.anchorage.z, h, 1, 0);
    if (!me) return look;
    atTheHelm(kit, me.x, me.z, h);
    const f = contentOf(st.e, fleet);
    if (!f) return look;
    const spots = astern(st, me.x, me.z, h, 2);
    cogs.forEach((c, i) => spots[i] && f.lay(c.id, spots[i]!.x, spots[i]!.z, h));
    groundOf(st)?.lay('red-fort', site.beacon, 16, 'timber', { x: site.gate.x, z: site.gate.z });
    return { ...look, x: me.x, z: me.z, zoom: 2.6, on: 'boat' };
  },
  up: (lc) => void lc.sea?.takeHelm(),
});
