// `?empire=new&ready=firecracker` (Fighting 44): the Firecracker off a lookout tower, two Red Sails brigs near. WRITTEN: her ship.
import { defineScene, type SceneKit } from '@/app/ready/scene';
import { contentOf } from '@/empire/lights/shared/content';
import { directionOf } from '@/empire/voyage/sailing';
import { helmScene } from '@/life/lights/fighting/foes/grey-navy/grey-patrol.scene';
import pairs, { PAIRS } from '@/life/lights/fighting/foes/red-pair/red-pair.rules';
import { openOf } from '@/life/lights/fighting/fleet/scenes';
import { spotOffTower } from '@/life/lights/fighting/towers/off-tower.scene';

/** She at its helm off the Needle's lookout, her bow to it; two brigs lie out on either side of the way in. */
export function offLookout(kit: SceneKit, id: string): SceneKit['look'] {
  const at = spotOffTower(kit, undefined, 32);
  if (!at) return kit.look;
  kit.state.seaWondersSeen = (kit.st.g.plan.wonders ?? []).map((w) => w.id);
  const r = helmScene(kit, id, ['firecracker'], at, at.tower, { hull: 1, guns: 0, sails: 1 });
  if (!r) return kit.look;
  at.lit();
  const { st } = kit, open = openOf(st), [fx, fz] = directionOf(r.her.heading), west = PAIRS.pairs.find((p) => p.id === 'west')!;
  const brig = (across: number): { x: number; z: number; heading: number } | null => {
    for (let far = 24; far > 12; far--) {
      const x = r.her.x + fx * far - fz * across, z = r.her.z + fz * far + fx * across;
      if (open(x, z)) return { x, z, heading: (r.her.heading + 180) % 360 };
    }
    return null;
  };
  contentOf(st.e, pairs)?.lay('west', { route: west.route.map(([x, z]) => ({ x, z })), cove: { x: west.cove[0], z: west.cove[1] }, brigs: [brig(-13), brig(13)].filter((b) => b !== null) });
  return r.look;
}

export default defineScene({
  id: 'firecracker',
  name: 'The Firecracker: rockets you fly, one after another',
  sees: 'By day at the helm of the Firecracker, red and gold, a lookout tower on its rock ahead and two Red Sails brigs near. Click: a rocket goes up out of the fan on her deck and WASD and the mouse fly it. Click again and it bursts; click once more and the next is off. Five tubes, each full again in eight seconds.',
  from: 'launch',
  make: (kit) => offLookout(kit, 'firecracker'),
  up: (lc) => void lc.sea?.takeHelm(),
});
