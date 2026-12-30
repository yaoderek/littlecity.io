// `?empire=new&ready=last-outside` (Fighting 55): her full late fleet off the walled city, on the side toward home, nothing of it broken
// (`&at=`, `&off=`: her bearing and columns from its middle; `&broken=tower-3,flak-1`: these are down already; `&fleet=galleon,galleon`: another fleet, as built).
import { defineScene } from '@/app/ready/scene';
import { helmLookingOut } from '../../sea/missile/scenes/missile.scene';
import { asked, lastScene } from './late-fleet';

export default defineScene({
  id: 'last-outside',
  name: 'The last battle: outside the walls',
  sees: 'At the helm of her ironclad with her whole late fleet, a mortar aboard, a carrier with its planes and a submarine with its missile, before the walled city, its shield up over the middle. The fleets of three nations come out round the walls one on the heels of another. Blast a hole anywhere, down to the water, and sail in; they follow her through it.',
  from: 'voyage',
  make: (kit) => lastScene(kit, 'last-outside', { bearing: Number(asked('at')?.[0]) || 232, r: Number(asked('off')?.[0]) || 132 }, { toward: { bearing: 225, r: 60 }, ...(asked('broken') ? { broken: asked('broken')! } : {}), ...(asked('fleet') ? { up: { hull: 0, guns: 0, sails: 0 } } : {}) }),
  up: (lc) => helmLookingOut(lc, 20),
});
