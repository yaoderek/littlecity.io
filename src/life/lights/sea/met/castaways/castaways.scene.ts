// The castaways' prepared scene: `?empire=new&ready=castaways`. The fitted first boat out on open water, her
// bow out to sea, the helm taken, and a raft with castaways on it 20 columns ahead.

import { defineScene } from '@/app/ready/scene';
import { contentOf } from '@/empire/lights/shared/content';
import { directionOf } from '@/empire/voyage/sailing';
import { EMPIRE_SIZE } from '@/world/big/empire-world';
import { fitted, seaSpot } from '../../scenes';
import deck from '../deck/deck.rules';

export const CASTAWAYS_SCENE = { ahead: 20, dark: 10 } as const;

export default defineScene({
  id: 'castaways',
  name: 'Castaways',
  sees: 'At the helm out at sea: a raft with two or three people on it, 20 columns ahead. Sail up to it: "Take them aboard". Back at the home pier, leave the helm: they come ashore as settlers and one points out a place not yet seen.',
  from: 'voyage',
  make({ st, state, seed, look }) {
    fitted(st);
    const at = seaSpot(st, seed, CASTAWAYS_SCENE.dark, 'out', 30);
    if (!at) return look;
    state.voyage = { x: at.x, z: at.z, heading: at.heading };
    const height = st.g.terrain.height;
    const water = (x: number, z: number): boolean => x >= 0 && z >= 0 && x < EMPIRE_SIZE && z < EMPIRE_SIZE && height[x + z * EMPIRE_SIZE] === 0;
    const [fx, fz] = directionOf(at.heading);
    for (const side of [0, 2, -2]) {
      const x = Math.floor(at.x + fx * CASTAWAYS_SCENE.ahead - fz * side) + 0.5;
      const z = Math.floor(at.z + fz * CASTAWAYS_SCENE.ahead + fx * side) + 0.5;
      if (!water(Math.floor(x), Math.floor(z))) continue;
      contentOf(st.e, deck)?.prepare('castaways', { x, z });
      break;
    }
    return { x: at.x, z: at.z, zoom: 2.4, on: 'boat' };
  },
  up: (lc) => void lc.sea?.takeHelm(),
});
