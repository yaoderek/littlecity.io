// `?empire=new&ready=last-wall` (World 24, Fighting 52): her full late fleet before the wall, at the gate toward home (`&at=`, `&off=`: her
// bearing and columns from the ring's middle; `&broken=citadel-195,citadel-255`: these are silenced already; a gate's id: it is down; `&fleet=galleon,galleon`: another fleet, as built).
import { defineScene } from '@/app/ready/scene';
import { helmLookingOut } from '../../sea/missile/scenes/missile.scene';
import { asked, lastScene } from './late-fleet';

export default defineScene({
  id: 'last-wall',
  name: 'The last battle: the wall',
  sees: 'At the helm of her ironclad with her whole late fleet, a mortar aboard, an aircraft carrier with its planes and a submarine with its missile, before the gate toward home. The wall’s guns wake, and the fleets of three nations come out round it one after another. A gate falls to her guns once its two citadels are silent, to a mortar’s shells, or to one bomb on the winch house on its crown.',
  from: 'voyage',
  make: (kit) => lastScene(kit, 'last-wall', { bearing: Number(asked('at')?.[0]) || 205, r: Number(asked('off')?.[0]) || 134 }, { toward: { bearing: 225, r: 95 }, broken: asked('broken'), ...(asked('fleet') ? { kinds: asked('fleet'), up: { hull: 0, guns: 0, sails: 0 } } : {}) }),
  up: (lc) => helmLookingOut(lc, 20),
});
