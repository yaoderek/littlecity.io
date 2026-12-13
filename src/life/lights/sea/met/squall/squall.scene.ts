// The squall's prepared scene: `?empire=new&ready=squall`. The fitted first boat in dark water, her bow out
// into the open sea, the helm taken, and a squall 22 columns off her bow (a little to one side), closing across
// her course.

import { defineScene } from '@/app/ready/scene';
import { contentOf } from '@/empire/lights/shared/content';
import { directionOf } from '@/empire/voyage/sailing';
import { EMPIRE_SIZE } from '@/world/big/empire-world';
import { fitted, seaSpot } from '../../scenes';
import deck from '../deck/deck.rules';

/** Columns ahead and to the side of her bow where the squall is dealt (about 22 off). */
export const SQUALL_SCENE = { ahead: 20, side: 9, dark: 15 } as const;

export default defineScene({
  id: 'squall',
  name: 'A squall',
  sees: 'At the helm in dark water, bow out to sea: a squall about 22 columns off her bow, crossing toward her course. Sail on: under it she rides low, her sight closes, she is set sideways; it passes astern, sometimes leaving a spar (+2 blocks).',
  from: 'voyage',
  make({ st, state, seed, look }) {
    fitted(st);
    const at = seaSpot(st, seed, SQUALL_SCENE.dark, 'out', 30);
    if (!at) return look;
    state.voyage = { x: at.x, z: at.z, heading: at.heading };
    const height = st.g.terrain.height;
    const water = (x: number, z: number): boolean => x >= 0 && z >= 0 && x < EMPIRE_SIZE && z < EMPIRE_SIZE && height[x + z * EMPIRE_SIZE] === 0;
    const [fx, fz] = directionOf(at.heading);
    for (const side of [SQUALL_SCENE.side, -SQUALL_SCENE.side, 0]) {
      const x = Math.floor(at.x + fx * SQUALL_SCENE.ahead - fz * side) + 0.5;
      const z = Math.floor(at.z + fz * SQUALL_SCENE.ahead + fx * side) + 0.5;
      if (!water(Math.floor(x), Math.floor(z))) continue;
      contentOf(st.e, deck)?.prepare('squall', { x, z });
      break;
    }
    return { x: at.x, z: at.z, zoom: 2.4, on: 'boat' };
  },
  up: (lc) => void lc.sea?.takeHelm(),
});
