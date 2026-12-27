// `?empire=new&ready=firecracker-night` (Fighting 44): ./firecracker.scene.ts by night.
import { defineScene } from '@/app/ready/scene';
import { inThe } from '@/life/lights/fighting/day';
import { offLookout } from './firecracker.scene';

export default defineScene({
  id: 'firecracker-night',
  name: 'The Firecracker by night',
  sees: 'As the scene firecracker, by night: her paper lanterns lit, and each burst lighting the water, the brigs and the tower in its colours.',
  from: 'launch',
  make(kit) {
    const look = offLookout(kit, 'firecracker-night');
    inThe(kit.state, 'night', 0.12);
    return look;
  },
  up: (lc) => void lc.sea?.takeHelm(),
});
