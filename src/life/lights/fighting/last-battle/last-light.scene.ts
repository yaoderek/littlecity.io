// `?empire=new&ready=last-light` (Look 12): the last ring is hers, every gun of it silent, and she lies in the lagoon at the tower's
// foot with her full late fleet: E lights it, and the game's ending plays (../../films/ending). `&at=`, `&off=`: her bearing and columns from its middle.
import { defineScene } from '@/app/ready/scene';
import { GATES, GENERATOR, OUTPOSTS } from '@/life/lights/wonders/great-lighthouse.plan';
import { helmLookingOut } from '../../sea/missile/scenes/missile.scene';
import { LAST_WORKS } from './last-guns';
import { asked, lastScene } from './late-fleet';

export default defineScene({
  id: 'last-light',
  name: 'The last battle: the light',
  sees: 'At the helm of her ironclad in the lagoon at the foot of the Great Lighthouse, the last gun of the ring silent: E lights it. The day goes down, the lamp takes, and one ring of light goes out over the walls and the whole chart, home to her own beach in the morning.',
  from: 'voyage',
  make: (kit) =>
    lastScene(kit, 'last-light', { bearing: Number(asked('at')?.[0]) || 200, r: Number(asked('off')?.[0]) || 34.5 }, {
      toward: { bearing: 230, r: 34 },
      won: true,
      broken: [...LAST_WORKS.map((w) => w.id), ...GATES.filter((g) => g.id === 'gate-home' || g.id === 'inner-west').map((g) => g.id), ...OUTPOSTS.map((o) => o.id), GENERATOR.id],
    }),
  up: (lc) => helmLookingOut(lc, 30),
});
