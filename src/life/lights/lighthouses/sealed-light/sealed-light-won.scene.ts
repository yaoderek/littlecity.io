// The Sealed Light relit: `?empire=new&ready=sealed-light-won` (./sealed-light.scene.ts says all three).
import { defineScene } from '@/app/ready/scene';
import { setUp } from './sealed-light.scene';

export default defineScene({
  id: 'sealed-light-won',
  name: 'The Sealed Light, relit',
  sees: 'The Sealed Light (number 9) broken open and relit, its fire burning in the open lantern room; its gift given, a Monument piece from the Grey Court, hers to build. At the helm of a cog lying off it.',
  from: 'fleet',
  make: (kit) => setUp(kit, 'won'),
});
