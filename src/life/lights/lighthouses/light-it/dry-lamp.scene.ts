// The old ready link `?empire=new&ready=dry-lamp` (the carried price, gone in Slice 01) opens the plain one: ./light-it.scene.ts.

import { defineScene } from '@/app/ready/scene';
import { lightIt } from './light-it.scene';

export default defineScene({
  id: 'dry-lamp',
  name: 'Light it (old link)',
  sees: 'The old link of the carried price: opens Light it, her first boat off number 2 with the tag "Light it · 600 gold".',
  from: 'voyage',
  make: lightIt,
  up: (lc) => void lc.sea?.takeHelm(),
});
