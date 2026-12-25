// `?empire=new&ready=fight-from-town` (Fighting 32): she stands in her town while her fleet fights off it. Her frigate and
// two cogs of hers lie off her pier with a Red Sails pair on them, nobody at a helm: the fight goes on, its mark
// stands at the screen's edge toward it.
import { defineScene } from '@/app/ready/scene';
import { directionOf } from '@/empire/voyage/sailing';
import { homePier, outward } from '../fleet/scenes';
import { helmScene } from '../foes/grey-navy/grey-patrol.scene';
import { layPairAhead } from '../foes/red-pair/red-pair.scene';

/** How far off her pier they fight (columns): out of the view of her town, out of its harbour. */
const OFF = 46;

export default defineScene({
  id: 'fight-from-town',
  name: 'Her fleet fights off her town, nobody at the helm',
  sees: 'Her town by day. Off it, out of the view, her frigate and two cogs are in a fight with a Red Sails pair by themselves: the red mark at the edge points to it, her ships’ hulls under it. A click takes the view there, the next takes the helm, in the same fight.',
  from: 'launch',
  make(kit) {
    const pier = homePier(kit.st, kit.seed), town = kit.look;
    const way = outward(kit.st, pier.x, pier.z, 6, OFF + 24) ?? outward(kit.st, pier.x, pier.z, 6, OFF) ?? 0;
    const [dx, dz] = directionOf(way);
    const at = { x: pier.x + dx * OFF, z: pier.z + dz * OFF }, toward = { x: at.x + dx * 30, z: at.z + dz * 30 };
    const r = helmScene(kit, 'fight-from-town', ['frigate', 'cog', 'cog'], at, toward, { hull: 2, guns: 1, sails: 1 });
    if (r) layPairAhead(kit, r.her, 14);
    return { ...town, x: pier.x - dx * 6, z: pier.z - dz * 6, zoom: 2.2, on: undefined };
  },
});
