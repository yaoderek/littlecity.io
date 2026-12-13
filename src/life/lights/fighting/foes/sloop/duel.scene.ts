// The duel's prepared scenes: `?empire=new&ready=duel` and `?empire=new&ready=duel-lost`. Seed 7: the first boat
// fitted with her gun, out on open water, and the wreckers' sloop 14 columns off her bow, its home water round
// them both. The helm is not taken: take it and the sloop comes on. `duel-lost`: the same, three hits on her already.

import { defineScene, type FoundSceneDef } from '@/app/ready/scene';
import { contentOf } from '@/empire/lights/shared/content';
import { directionOf } from '@/empire/voyage/sailing';
import { EMPIRE_SIZE } from '@/world/big/empire-world';
import duel from '@/life/lights/fighting/duel/duel.rules';
import { homePier } from '@/life/lights/fighting/fleet/scenes';
import gun from '@/life/lights/sea/acts/gun.rules';
import { fitted, seaSpot } from '@/life/lights/sea/scenes';
import sloop from './sloop.rules';

export const DUEL_SCENE = { ahead: 14, dark: -8, home: 24, id: 'scene' } as const;

type Make = FoundSceneDef['make'];

/** The boat out, the sloop `ahead` columns off her bow; `hits` on her already. */
export const duelMake = (hits: number): Make =>
  function make({ st, state, seed, look }) {
    fitted(st);
    const pier = homePier(st, seed);
    contentOf(st.e, gun)?.fit({ ...pier, helm: false, berth: pier }); // (fitted at her pier, before she sails out)
    const at = seaSpot(st, seed, DUEL_SCENE.dark, 'out', DUEL_SCENE.ahead + 2);
    if (!at) return look;
    state.voyage = { x: at.x, z: at.z, heading: at.heading };
    if (hits > 0) contentOf(st.e, duel)?.wounded({ kind: 'first', ship: null }, hits);
    const height = st.g.terrain.height;
    const water = (x: number, z: number): boolean => x >= 0 && z >= 0 && x < EMPIRE_SIZE && z < EMPIRE_SIZE && height[x + z * EMPIRE_SIZE] === 0;
    const [fx, fz] = directionOf(at.heading);
    const x = at.x + fx * DUEL_SCENE.ahead, z = at.z + fz * DUEL_SCENE.ahead;
    const mid = { x: (at.x + x) / 2, z: (at.z + z) / 2 };
    if (water(Math.floor(x), Math.floor(z))) {
      // Its bow back toward her, its home round them both.
      contentOf(st.e, sloop)?.lay(DUEL_SCENE.id, x, z, (at.heading + 180) % 360, { ...mid, r: DUEL_SCENE.home });
    }
    return { x: mid.x, z: mid.z, zoom: 2.4, on: 'boat' };
  };

export default defineScene({
  id: 'duel',
  name: 'One ship against one ship',
  sees: 'The first boat out on open water with her gun fitted, the wreckers\' sloop 14 columns off her bow. Take the helm: it comes on, its ring drawn round her; turn hard to spoil it, lay your side to it and fire. Four hits cripple her, six beat the sloop; beaten, it strikes and "Take her" alongside makes it yours.',
  from: 'voyage',
  make: duelMake(0),
});
