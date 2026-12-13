// The gun's prepared scene: `?empire=new&ready=gun`. Seed 7: the first boat fitted with her gun, out on home's
// lit water, and a burnt longship adrift 9 columns off her beam, in reach and off her side. The helm is not
// taken: take it and the hulk wears the ring and "Fire".

import { defineScene } from '@/app/ready/scene';
import { contentOf } from '@/empire/lights/shared/content';
import { directionOf } from '@/empire/voyage/sailing';
import { EMPIRE_SIZE } from '@/world/big/empire-world';
import { homePier } from '@/life/lights/fighting/fleet/scenes';
import gun from '@/life/lights/sea/acts/gun.rules';
import { fitted, seaSpot } from '@/life/lights/sea/scenes';
import hulk from './hulk.rules';

export const GUN_SCENE = { beam: 9, dark: -8 } as const;

export default defineScene({
  id: 'gun',
  name: "The ship's gun",
  sees: 'The first boat out on lit water with her gun fitted, a burnt longship adrift 9 columns off her beam. Take the helm: the ring on the hulk, wide, draws tight in two seconds; "Fire" (click, E or Enter): the ball lands inside it. Three hits sink her; her timber floats, and sailed up to it is 4 Blocks.',
  from: 'voyage',
  make({ st, state, seed, look }) {
    fitted(st);
    const pier = homePier(st, seed);
    contentOf(st.e, gun)?.fit({ ...pier, helm: false, berth: pier }); // (fitted at her pier, before she sails out)
    const at = seaSpot(st, seed, GUN_SCENE.dark, 'out', 14);
    if (!at) return look;
    state.voyage = { x: at.x, z: at.z, heading: at.heading };
    const height = st.g.terrain.height;
    const water = (x: number, z: number): boolean => x >= 0 && z >= 0 && x < EMPIRE_SIZE && z < EMPIRE_SIZE && height[x + z * EMPIRE_SIZE] === 0;
    const open = (x: number, z: number): boolean => [-1, 0, 1].every((dz) => [-1, 0, 1].every((dx) => water(Math.floor(x) + dx, Math.floor(z) + dz)));
    const [fx, fz] = directionOf(at.heading);
    // Off her starboard beam, else her port beam.
    for (const side of [1, -1]) {
      const x = at.x - fz * side * GUN_SCENE.beam, z = at.z + fx * side * GUN_SCENE.beam;
      if (!open(x, z)) continue;
      contentOf(st.e, hulk)?.lay(x, z, (at.heading + 70) % 360);
      return { x: (at.x + x) / 2, z: (at.z + z) / 2, zoom: 2.4, on: 'boat' };
    }
    return { x: at.x, z: at.z, zoom: 2.4, on: 'boat' };
  },
});
