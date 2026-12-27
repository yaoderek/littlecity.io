// `?empire=new&ready=firecracker-fleet` (Fighting 44): the Firecracker in her fleet, fighting by herself. WRITTEN: her ships, a
// Grey Court patrol ahead.
import { defineScene } from '@/app/ready/scene';
import { directionOf } from '@/empire/voyage/sailing';
import { helmScene, layPatrol } from '@/life/lights/fighting/foes/grey-navy/grey-patrol.scene';
import { seaSpot } from '@/life/lights/sea/scenes';

export default defineScene({
  id: 'firecracker-fleet',
  name: 'The Firecracker in the fleet, fighting by herself',
  sees: 'At the helm of her frigate by day, the Firecracker astern, three Grey Court frigates coming on. Sail at them: the Firecracker sends up rockets by herself, high arcs that burst in colours over what the fleet fights.',
  from: 'launch',
  make(kit) {
    const at = seaSpot(kit.st, kit.seed, 20, 'out', 26);
    if (!at) return kit.look;
    const [fx, fz] = directionOf(at.heading);
    const r = helmScene(kit, 'firecracker-fleet', ['frigate', 'firecracker'], at, { x: at.x + fx * 20, z: at.z + fz * 20 }, { hull: 2, guns: 1, sails: 1 });
    if (!r) return kit.look;
    layPatrol(kit, r.her, [
      { kind: 'frigate', across: 0, along: 0 },
      { kind: 'frigate', across: -7, along: -4 },
      { kind: 'frigate', across: 7, along: -5 },
    ], 27);
    return r.look;
  },
  up: (lc) => void lc.sea?.takeHelm(),
});
