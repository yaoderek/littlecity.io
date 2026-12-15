// `?empire=new&ready=frigate-duel` (Sea 22): a frigate against a galleon-class foe. Chapter 5's yard of docks, a
// frigate of hers lying idle (WRITTEN: its slip is 6, hers wants 8), at her helm in open water; a man-o'-war
// (src/life/lights/fighting/foes/warship/) 16 columns off her bow, its bow toward her, its home water round them
// both. Her gun not fitted to the first boat matters not: the frigate's own broadsides fire (F, or by themselves).
import { defineScene } from '@/app/ready/scene';
import { contentOf } from '@/empire/lights/shared/content';
import { directionOf } from '@/empire/voyage/sailing';
import { EMPIRE_SIZE } from '@/world/big/empire-world';
import warship from '@/life/lights/fighting/foes/warship/warship.rules';
import { homeBerth, seaSpot } from '@/life/lights/sea/scenes';
import { clearSlip, writtenShip } from './yard-kit';

const AHEAD = 16;

export default defineScene({
  id: 'frigate-duel',
  name: 'A frigate against a man-o’-war',
  sees: 'At the helm of a frigate (low, dark, two gun decks) in open water, a man-o’-war (a galleon-class foe, oxblood and white) 16 columns off her bow coming on; turn your side to it and fire: she turns faster and reloads sooner.',
  from: 'launch',
  make({ st, state, seed, look }) {
    clearSlip(st);
    const id = writtenShip(st, 'frigate');
    const at = seaSpot(st, seed, -6, 'out', AHEAD + 6);
    if (id === null || !at) return look;
    const berth = homeBerth(st, seed);
    state.voyage = { x: berth.x, z: berth.z, heading: berth.heading, craft: id, ships: { [id]: { x: at.x, z: at.z, heading: at.heading } } };
    const height = st.g.terrain.height;
    const water = (x: number, z: number): boolean => x >= 0 && z >= 0 && x < EMPIRE_SIZE && z < EMPIRE_SIZE && height[x + z * EMPIRE_SIZE] === 0;
    const [fx, fz] = directionOf(at.heading);
    const x = at.x + fx * AHEAD, z = at.z + fz * AHEAD;
    const mid = { x: (at.x + x) / 2, z: (at.z + z) / 2 };
    if (water(Math.floor(x), Math.floor(z))) contentOf(st.e, warship)?.lay('duel', x, z, (at.heading + 180) % 360, { ...mid, r: 30 });
    return { x: mid.x, z: mid.z, zoom: 2.4, on: 'boat' };
  },
  up: (lc) => void lc.sea?.takeHelm(),
});
