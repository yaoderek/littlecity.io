// `?empire=new&ready=fleet-target` (Fighting 17): her fleet's target picked with T. In the West Shallows' channel by
// day (the Red Sails pair's own scene, ../foes/red-pair/red-pair.scene.ts): she at the helm of her frigate, a galleon
// and a cog of hers astern (Hull and Guns upgraded once), a Red Sails pair 24 columns off her bow coming at her, and
// the pair's second brig picked as her fleet's target as the page comes up: the gold ring round it and the gold
// pennant over it, her ships leaving her line to close on it. The helm's crosshair stands at the screen's middle.

import { defineScene } from '@/app/ready/scene';
import type { Empire } from '@/empire/lights-api';
import { contentOf } from '@/empire/lights/shared/content';
import { helmScene } from '../foes/grey-navy/grey-patrol.scene';
import { layPairAhead, PAIR_SCENE } from '../foes/red-pair/red-pair.scene';
import fleet from '../fleet/fleet.rules';

/** The brig picked: the pair's second (the chart's `west` pair, slot 1). */
export const PICKED = 'red-pair-west-1';

export default defineScene({
  id: 'fleet-target',
  name: 'Her fleet’s target, picked with T',
  sees: 'At the helm of her frigate in the West Shallows’ channel by day, a galleon and a cog of hers astern; a Red Sails pair coming at her, the second brig wearing a gold ring and a small gold pennant: her fleet’s target. Her ships leave her line to close on it and fire on it first. The crosshair at the middle; T over another ship picks it.',
  from: 'launch',
  make(kit) {
    const r = helmScene(kit, 'red-pair', ['frigate', 'galleon', 'cog'], PAIR_SCENE.at, PAIR_SCENE.toward, { hull: 1, guns: 1, sails: 0 });
    if (!r) return kit.look;
    layPairAhead(kit, r.her, 24);
    return r.look;
  },
  up(lc) {
    lc.sea?.takeHelm();
    const e = (lc as unknown as { lights?: Empire | null }).lights;
    if (e) contentOf(e, fleet)?.focus(PICKED);
  },
});
