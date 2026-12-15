// The Sealed Light with its cap broken: `?empire=new&ready=sealed-light-broken` (./sealed-light.scene.ts says all three).
import { defineScene } from '@/app/ready/scene';
import { setUp } from './sealed-light.scene';

export default defineScene({
  id: 'sealed-light-broken',
  name: 'The Sealed Light, broken open',
  sees: 'The Sealed Light (number 9) with its stone cap broken open: the seaward half of the dome fallen to the foot among rubble, the lantern room open to the sky. At the helm lying off it, her cogs astern with 5,200 gold: "Relight The Sealed Light · 4,000 gold". Relit, a Monument piece from the Grey Court.',
  from: 'fleet',
  make: (kit) => setUp(kit, 'broken'),
  up: (lc) => void lc.sea?.takeHelm(),
});
