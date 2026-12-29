// `?empire=new&ready=last-drowned` (Fighting 52): the gate toward home is down and she is through it with her full late fleet,
// all ten outposts standing (`&broken=mirror-1,flak-2`: these are broken already; `&at=`, `&off=`: her bearing and columns from the ring's middle).
import { defineScene } from '@/app/ready/scene';
import { helmLookingOut } from '../../sea/missile/scenes/missile.scene';
import { asked, lastScene } from './late-fleet';

export default defineScene({
  id: 'last-drowned',
  name: 'The last battle: the drowned field',
  sees: 'At the helm of her ironclad inside the wall, her late fleet behind her, the gate toward home down. The tower’s light goes from mirror to mirror and sweeps the field: get behind a tall ruin. Lie still and the mortars find you. The three flak islands own the sky, the foundry sends out a warship every minute, and the prison’s ships fight for her once it is broken. The Missions count the ten outposts.',
  from: 'voyage',
  make: (kit) => lastScene(kit, 'last-drowned', { bearing: Number(asked('at')?.[0]) || 225, r: Number(asked('off')?.[0]) || 84 }, { toward: { bearing: 207, r: 66 }, broken: ['citadel-195', 'citadel-255', 'gate-home', ...(asked('broken') ?? [])] }),
  up: (lc) => helmLookingOut(lc, 20),
});
