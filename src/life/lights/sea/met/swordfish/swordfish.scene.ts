// `?empire=new&ready=swordfish` (Sea 36): her first boat with its first gun, at the helm by day on open water not far from home:
// a school of swordfish bursts out ahead of her and flashes past her bow.
import { defineScene } from '@/app/ready/scene';
import { contentOf } from '@/empire/lights/shared/content';
import { helmScene } from '../../../fighting/foes/grey-navy/grey-patrol.scene';
import deck from '../deck/deck.rules';

export default defineScene({
  id: 'swordfish',
  name: 'Swordfish',
  sees: 'At the helm of her first boat, its long gun fitted: a school of swordfish bursts from the sea and flashes past her bow, then rings her, fins cutting the water. One at a time turns nose on, its lane drawn on the sea, and darts: turn out of the lane, or shoot it (click). One ball each, and a coin.',
  from: 'voyage',
  make(kit) {
    const r = helmScene(kit, 'swordfish', [], { x: 508, z: 566 }, { x: 440, z: 640 }, { hull: 0, guns: 0, sails: 0 });
    if (!r) return kit.look;
    contentOf(kit.st.e, deck)?.prepare('swordfish');
    return r.look;
  },
  up: (lc) => void lc.sea?.takeHelm(),
});
