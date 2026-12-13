// Fleet command's prepared scene: `?empire=new&ready=fleet-command` (order 06a asks for `fleet`; the old Battle
// scene still holds that name, src/app/ready/battle.ts). Chapter 6: three cogs moored 3 columns apart at the home
// pier, each with her gun, a squad aboard the first; a burnt hulk 15 columns out; two longships holding their water
// 30 columns out. Pick a cog, click the water, the hulk, a longship or a shore.

import { defineScene } from '@/app/ready/scene';
import { contentOf } from '@/empire/lights/shared/content';
import { directionOf } from '@/empire/voyage/sailing';
import hulk from '../foes/hulk/hulk.rules';
import longship from '../foes/longship/longship.rules';
import { abreast, FLEET_SCENE, homePier, oneSquadAboard, outward } from './scenes';

export default defineScene({
  id: 'fleet-command',
  name: 'Fleet command',
  sees: 'Chapter 6: three cogs moored 3 columns apart at the home pier, each with a gun, a squad aboard one; a burnt hulk 15 columns out and two longships holding 30 columns out. Pick ships and click: water to sail, a foe to fire, a shore to land.',
  from: 'fleet',
  make({ st, seed, look }) {
    oneSquadAboard(st);
    const home = homePier(st, seed);
    const h = outward(st, home.x, home.z, FLEET_SCENE.hulk - 2, FLEET_SCENE.longships + 2) ?? outward(st, home.x, home.z, 8, FLEET_SCENE.longships);
    if (h === null) return look;
    const [dx, dz] = directionOf(h);
    const [hk] = abreast(st, home.x + dx * FLEET_SCENE.hulk, home.z + dz * FLEET_SCENE.hulk, h, 1, 0);
    if (hk) contentOf(st.e, hulk)?.lay(hk.x, hk.z, (h + 70) % 360);
    const far = { x: home.x + dx * FLEET_SCENE.longships, z: home.z + dz * FLEET_SCENE.longships };
    const at = abreast(st, far.x, far.z, h, 2, FLEET_SCENE.apart * 2);
    // Holding: their home water is the water they lie in, well short of the pier.
    contentOf(st.e, longship)?.lay('fleet', at.map((p) => ({ ...p, heading: (h + 180) % 360 })), { x: far.x, z: far.z, r: 8 });
    return { ...look, x: home.x + dx * FLEET_SCENE.hulk * 0.8, z: home.z + dz * FLEET_SCENE.hulk * 0.8 };
  },
});
