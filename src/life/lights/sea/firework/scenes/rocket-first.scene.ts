// `?empire=new&ready=rocket-first` (Fighting 41): her first firework rocket. The West Shallows' channel by day, she at the helm
// of her first boat, its long gun fitted, a Red Sails brig coming up the channel. The rocket is the rules' own present.
import { defineScene } from '@/app/ready/scene';
import { contentOf } from '@/empire/lights/shared/content';
import pairs, { PAIRS } from '@/life/lights/fighting/foes/red-pair/red-pair.rules';
import { PAIR_SCENE } from '@/life/lights/fighting/foes/red-pair/red-pair.scene';
import { openOf } from '@/life/lights/fighting/fleet/scenes';
import { helmScene } from '@/life/lights/fighting/foes/grey-navy/grey-patrol.scene';
import { directionOf } from '@/empire/voyage/sailing';

export default defineScene({
  id: 'rocket-first',
  name: 'Her first firework rocket',
  sees: 'By day at the helm of her first boat; a Red Sails brig ahead. A line says the crew saved her a firework rocket, its button is bottom right. V: it hisses at her rail, goes up with a whistle, and WASD and the mouse fly it. Into the brig, or a click bursts it.',
  from: 'voyage',
  make(kit) {
    const r = helmScene(kit, 'rocket-first', [], PAIR_SCENE.at, PAIR_SCENE.toward, { hull: 0, guns: 0, sails: 0 });
    if (!r) return kit.look;
    const { st } = kit, open = openOf(st), [fx, fz] = directionOf(r.her.heading), west = PAIRS.pairs.find((p) => p.id === 'west')!;
    let far = 34;
    while (far > 16 && !open(r.her.x + fx * far, r.her.z + fz * far)) far--;
    contentOf(st.e, pairs)?.lay('west', {
      route: west.route.map(([x, z]) => ({ x, z })),
      cove: { x: west.cove[0], z: west.cove[1] },
      brigs: [{ x: r.her.x + fx * far, z: r.her.z + fz * far, heading: (r.her.heading + 180) % 360 }],
    });
    return r.look;
  },
  up: (lc) => void lc.sea?.takeHelm(),
});
