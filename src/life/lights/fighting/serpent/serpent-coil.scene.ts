// `?empire=new&ready=serpent-coil` (Fighting 24): the serpent's coil. As `serpent`, but it is up already and the ring round her is
// the next thing it does.
import { defineScene } from '@/app/ready/scene';
import { atSea } from './serpent.scene';

export default defineScene({
  id: 'serpent-coil',
  name: "The serpent's coil",
  sees: 'At the helm of her cog, the serpent circling: in a second it swims a ring round her. One gap is left in it, foam chevrons pointing out: steer (A and D) out through it. Stay inside and it closes on her: she is held and squeezed until three balls strike it.',
  from: 'voyage',
  make: (kit) => atSea(kit, 'coil'),
  up: (lc) => void lc.sea?.takeHelm(),
});
