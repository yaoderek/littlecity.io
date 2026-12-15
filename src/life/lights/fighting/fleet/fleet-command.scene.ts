// Her fleet's prepared scene: `?empire=new&ready=fleet-command` (order 06a asks for `fleet`; the old Battle scene
// still holds that name, src/app/ready/battle.ts). Chapter 6 (order 11): at the helm of her first boat 12 columns
// out, her gun fitted, three cogs in her line astern, each with her gun, a squad aboard the first; a burnt hulk 15
// columns out; two longships holding their water 30 columns out. Sail: they follow; fire: they fire too.

import { defineScene } from '@/app/ready/scene';
import { contentOf } from '@/empire/lights/shared/content';
import { directionOf } from '@/empire/voyage/sailing';
import hulk from '../foes/hulk/hulk.rules';
import longship from '../foes/longship/longship.rules';
import fleet from './fleet.rules';
import { abreast, astern, atTheHelm, FLEET_SCENE, homePier, oneSquadAboard, outward } from './scenes';

export default defineScene({
  id: 'fleet-command',
  name: 'Fleet command',
  sees: 'Chapter 6: at the helm of her first boat 12 columns out, three cogs in her line astern, each with a gun, a squad aboard one; a burnt hulk 15 columns out and two longships holding 30 columns out. Sail and they follow; they fire by themselves, first at what she fires at.',
  from: 'fleet',
  make(kit) {
    const { st, seed, look } = kit;
    oneSquadAboard(st);
    const home = homePier(st, seed);
    const h = outward(st, home.x, home.z, FLEET_SCENE.hulk - 2, FLEET_SCENE.longships + 2) ?? outward(st, home.x, home.z, 8, FLEET_SCENE.longships);
    if (h === null) return look;
    const [dx, dz] = directionOf(h);
    // Her at the helm 12 columns out, the cogs in her line astern (between her and the pier, the last row 4 out:
    // nearer, the pier's head is in a cog's way and she cannot get off it).
    const [me] = abreast(st, home.x + dx * 12, home.z + dz * 12, h, 1, 0);
    if (!me) return look;
    atTheHelm(kit, me.x, me.z, h);
    const f = contentOf(st.e, fleet);
    const cogs = f?.ships().filter((s) => s.kind !== 'first') ?? [];
    const spots = astern(st, me.x, me.z, h, cogs.length, 3);
    cogs.forEach((s, i) => spots[i] && f!.lay(s.ship, spots[i]!.x, spots[i]!.z, h));
    // The hulk off to one side of her way out (12 columns), not across it: her ships sail past it to the longships.
    const hx = home.x + dx * FLEET_SCENE.hulk, hz = home.z + dz * FLEET_SCENE.hulk;
    const hk = [-12, 12, -7, 7, 0]
      .map((s) => ({ s, p: abreast(st, hx - dz * s, hz + dx * s, h, 1, 0)[0] }))
      .find(({ s, p }) => p && Math.hypot(p.x - (hx - dz * s), p.z - (hz + dx * s)) <= 2.5)?.p;
    if (hk) contentOf(st.e, hulk)?.lay(hk.x, hk.z, (h + 70) % 360);
    const far = { x: home.x + dx * FLEET_SCENE.longships, z: home.z + dz * FLEET_SCENE.longships };
    const at = abreast(st, far.x, far.z, h, 2, FLEET_SCENE.apart * 2);
    // Holding: their home water is the water they lie in, well short of the pier.
    contentOf(st.e, longship)?.lay('fleet', at.map((p) => ({ ...p, heading: (h + 180) % 360 })), { x: far.x, z: far.z, r: 8 });
    return { ...look, x: me.x, z: me.z, zoom: 2.6, on: 'boat' };
  },
  up: (lc) => void lc.sea?.takeHelm(),
});
