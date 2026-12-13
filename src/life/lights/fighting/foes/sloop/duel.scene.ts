// The duel's prepared scenes: `?empire=new&ready=duel` and `?empire=new&ready=duel-lost`. Seed 7: the first boat
// fitted with her gun, out on open water, and the wreckers' sloop 14 columns off her bow, its home water round
// them both. The helm is not taken: take it and the sloop comes on. `duel-lost`: the same, three hits on her already.
// The hulk is laid far off (`awayFrom`: out of every reach of home's berth, her and the sloop), so none comes by her
// first tick, wherever she is then, and leaving the helm at home moors her.

import { defineScene, type FoundSceneDef } from '@/app/ready/scene';
import { contentOf } from '@/empire/lights/shared/content';
import { directionOf } from '@/empire/voyage/sailing';
import { EMPIRE_SIZE } from '@/world/big/empire-world';
import duel from '@/life/lights/fighting/duel/duel.rules';
import { homePier } from '@/life/lights/fighting/fleet/scenes';
import gun from '@/life/lights/sea/acts/gun.rules';
import { fitted, homeBerth, seaSpot } from '@/life/lights/sea/scenes';
import hulk from '../hulk/hulk.rules';
import sloop from './sloop.rules';

export const DUEL_SCENE = { ahead: 14, dark: -8, home: 24, id: 'scene', hulkOff: 30 } as const;

/**
 * Open water (two columns clear all round) at least `off` columns from every one of `from`, the nearest such to
 * the first of them; looked for on rings round it out to 80 columns. Null: none.
 */
export function awayFrom(water: (x: number, z: number) => boolean, from: readonly { x: number; z: number }[], off: number): { x: number; z: number } | null {
  const open = (x: number, z: number): boolean => {
    for (let dz = -2; dz <= 2; dz++) for (let dx = -2; dx <= 2; dx++) if (!water(Math.floor(x) + dx, Math.floor(z) + dz)) return false;
    return true;
  };
  const o = from[0]!;
  for (let r = off; r <= 80; r += 2)
    for (let a = 0; a < 360; a += 5) {
      const x = Math.floor(o.x + Math.cos((a * Math.PI) / 180) * r) + 0.5, z = Math.floor(o.z + Math.sin((a * Math.PI) / 180) * r) + 0.5;
      if (open(x, z) && from.every((p) => Math.hypot(p.x - x, p.z - z) >= off)) return { x, z };
    }
  return null;
}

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
    // The hulk far off, out of every reach (a hulk comes only when none is afloat).
    const hk = contentOf(st.e, hulk);
    if (hk && !hk.at) {
      const off = awayFrom(water, [homeBerth(st, seed), pier, at, { x, z }], DUEL_SCENE.hulkOff);
      if (off) hk.lay(off.x, off.z);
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
