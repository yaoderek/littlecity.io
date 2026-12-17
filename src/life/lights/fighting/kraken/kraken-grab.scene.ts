// A ship of her fleet held by the kraken, its prepared scene: `?empire=new&ready=kraken-grab`. As `kraken-fleet`, but
// her frigate at the helm and one cog of hers lying off her starboard bow, in front of her; the kraken dealt with its
// arms up, one of them already wrapped round the cog, squeezing ("It has one of your ships! Shoot that arm loose").
// Shoot that arm (its foot, or anywhere along it) and the cog is free; leave it, and the cog is dragged under.

import { defineScene } from '@/app/ready/scene';
import { contentOf } from '@/empire/lights/shared/content';
import { directionOf } from '@/empire/voyage/sailing';
import fleet from '../fleet/fleet.rules';
import kraken from './kraken.rules';
import { fleetAtSea } from './kraken-fleet.scene';

/** Where the cog lies: columns ahead of her bow, and to starboard. */
export const GRAB_SCENE = { ahead: 7, across: 3.5 } as const;

export default defineScene({
  id: 'kraken-grab',
  name: 'A ship of her fleet held by the kraken',
  sees: 'At the helm of her frigate out at sea by day, a cog of hers off her starboard bow wrapped in one of the kraken\'s arms, squeezed and turned helplessly ("It has one of your ships! Shoot that arm loose"); its other arms writhing round her, its head off her bow. Shoot that arm and the cog is free.',
  from: 'launch',
  make(kit) {
    const r = fleetAtSea(kit, ['frigate', 'cog'], { hull: 1, guns: 1, sails: 0 });
    if (!r) return kit.look;
    const [fx, fz] = directionOf(r.her.heading);
    const cog = r.ids[1];
    if (cog !== undefined) contentOf(kit.st.e, fleet)?.lay(cog, r.her.x + fx * GRAB_SCENE.ahead - fz * GRAB_SCENE.across, r.her.z + fz * GRAB_SCENE.ahead + fx * GRAB_SCENE.across, r.her.heading);
    contentOf(kit.st.e, kraken)?.prepareGrab();
    return r.look;
  },
  up: (lc) => void lc.sea?.takeHelm(),
});
